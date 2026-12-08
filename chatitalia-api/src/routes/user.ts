import { getFreeLessonId } from '../services/lesson-access'
import express, { Request, Response } from 'express';
import { clerkClient, getAuth } from '@clerk/express';
import { Webhook } from 'svix';
import { mongoDb } from '../infra/mongodb';
import { normalizePhone } from '../infra/waha';
import { Lesson } from '../infra/models/lesson';
import { Lesson as lessonUser, WhatsConfig } from '../infra/models/user';
import { DEFAULT_WHATS_CONFIGS, DEFAULT_WHATS_TIMEZONE } from '../services/whatsapp-schedule';
import { requireAuth, requireSelf } from '../middleware/auth';
import logger from '../logger';
import { addAdminNotification } from '../queue/queues/whatsapp';
import { levelsForBook } from '../data/book-levels'
import { markActive } from '../services/push';
import { giftPremiumFields, GIFT_GRANTED_BY, sendGiftEmail } from '../services/premium-gift';

const router = express.Router();

// E-mail principal de um usuário no formato do webhook do Clerk (snake_case).
function primaryEmailFromWebhook(data: any): string | undefined {
    const emails: any[] = data?.email_addresses ?? []
    const primary = emails.find((item) => item.id === data?.primary_email_address_id) ?? emails[0]
    return primary?.email_address?.toLowerCase() || undefined
}

// Webhook do Clerk (eventos `user.created` e `user.updated`). Não tem sessão
// de usuário: a autenticidade é garantida pela assinatura Svix, verificada abaixo.
router.post('/create', async (req: Request, res: Response) => {
    const secret = process.env.CLERK_WEBHOOK_SECRET
    if (!secret) {
        logger.error('CLERK_WEBHOOK_SECRET não configurado; recusando webhook.')
        res.status(500).send({ error: 'webhook not configured' })
        return
    }

    const payload = (req as any).rawBody
        ? (req as any).rawBody.toString('utf8')
        : JSON.stringify(req.body)

    let evt: any
    try {
        evt = new Webhook(secret).verify(payload, {
            'svix-id': req.header('svix-id') ?? '',
            'svix-timestamp': req.header('svix-timestamp') ?? '',
            'svix-signature': req.header('svix-signature') ?? '',
        })
    } catch (err: any) {
        logger.warn({ err: err?.message }, 'Webhook do Clerk com assinatura inválida')
        res.status(401).send({ error: 'invalid signature' })
        return
    }

    // Aluno trocou o e-mail no Clerk: atualiza a cópia na nossa base.
    if (evt.type === 'user.updated') {
        const email = primaryEmailFromWebhook(evt.data)
        if (email) await mongoDb.updateOne('users', { userId: evt.data.id }, { $set: { email } })
        res.status(200).send({ updated: Boolean(email) })
        return
    }

    if (evt.type !== 'user.created') {
        res.status(200).send({ ignored: evt.type })
        return
    }

    const data = evt.data
    const email = primaryEmailFromWebhook(data)

    const existing = await mongoDb.findOne('users', { userId: data.id })
    if (existing) {
        // 2xx para o Clerk não ficar reenviando o webhook.
        res.status(200).send({ message: 'user already saved' })
        return
    }

    // Livro inicial = o primeiro livro cadastrado NESTE banco (o de nível A1).
    // Nunca um id fixo no código: o id muda de um ambiente pro outro e o
    // usuário nasceria sem nenhuma lição.
    const books = await mongoDb.find<any[]>('books', {})
    const [firstBook] = books
        .slice()
        .sort((a, b) => String(a.createdAt ?? '').localeCompare(String(b.createdAt ?? '')))
    if (!firstBook) {
        logger.error({ userId: data.id }, 'Nenhum livro cadastrado: usuário criado sem lições')
    }
    const bookId = firstBook?.bookId

    const lessons = bookId ? await mongoDb.find<Lesson[]>('lessons', { bookId }) : []

    const clerkPhone = (data.phone_numbers ?? []).find((item: any) => item.id === data.primary_phone_number_id)
        ?? data.phone_numbers?.[0]
    const phone = normalizePhone(clerkPhone?.phone_number)
    const whatsConfig: WhatsConfig | undefined = phone
        ? { phone, timezone: DEFAULT_WHATS_TIMEZONE, configs: null }
        : undefined

    await mongoDb.insertOne('users', {
        userId: data.id,
        level: `A1`,
        name: `${data.first_name ?? ''} ${data.last_name ?? ''}`.trim(),
        ...(email ? { email } : {}),
        bookId: bookId,
        lessons: lessons.map(lesson => ({ name: lesson.title, lessonId: lesson.lessonId, themeIds: [] } as lessonUser)),
        ...giftPremiumFields(whatsConfig),
    })
    res.status(201).send({ success: true })

    if (email) {
        sendGiftEmail(email, `${data.first_name ?? ''}`.trim()).catch((error: any) => {
            logger.error({ userId: data.id, error: error.message }, 'Presente premium: falha ao enviar o e-mail do presente')
        })
    }

})
// Lições do usuário autenticado (com o progresso dele). O markdown de cada
// lição não vem aqui — é buscado sob demanda em GET /pdf/lessons/:lessonId.
router.get('/lessons', requireAuth(), async (req: Request, res: Response) => {
    try {
        const { userId } = getAuth(req)
        const user = await mongoDb.findOne('users', { userId })

        if (!user) {
            res.status(404).json({ error: 'user not found' })
            return
        }

        const userLessonsById: Record<string, any> = Object.fromEntries(
            (user.lessons ?? []).map((lesson: any) => [lesson.lessonId, lesson])
        )
        const userLessonIds = Object.keys(userLessonsById)

        const lessons = await mongoDb.find<any[]>('lessons', {
            bookId: user.bookId,
            lessonId: { $in: userLessonIds },
        })
        // Ordena pela `order` da collection `lessons` (fonte da verdade). A
        // ordem do array `user.lessons` pode estar errada em usuários antigos.
        const orderedLessons = [...lessons].sort(
            (a: any, b: any) => (a.order ?? 0) - (b.order ?? 0)
        )

        // Todos os temas das lições do usuário, agrupados por lição.
        const allThemes = await mongoDb.find<any[]>('themes', {
            lessonId: { $in: lessons.map((lesson: any) => lesson.lessonId) },
        })
        const themesByLesson: Record<string, { themeId: string; theme: string; description: string }[]> = {}
        for (const theme of allThemes) {
            ;(themesByLesson[theme.lessonId] ??= []).push({
                themeId: theme.themeId,
                theme: theme.theme,
                description: theme.description ?? '',
            })
        }

        const freeLessonId = user.premium ? undefined : await getFreeLessonId(user.bookId)

        const lessonsWithProgress = orderedLessons.map((lesson: any) => {
            const { lessonContent, ...rest } = lesson // `rest` já carrega `order`
            const userLesson = userLessonsById[lesson.lessonId]
            const finalConsiderations = userLesson?.finalConsiderations ?? null

            const locked = !user.premium && lesson.lessonId !== freeLessonId
            const themes = (themesByLesson[lesson.lessonId] ?? []).map((theme) =>
                locked ? { ...theme, description: '' } : theme
            )
            const doneThemeIds: string[] = userLesson?.themeIds ?? []
            const themesDone = themes.filter((theme) => doneThemeIds.includes(theme.themeId))
            const themesRemaining = themes.filter((theme) => !doneThemeIds.includes(theme.themeId))

            return {
                ...rest,
                locked,
                finalConsiderations,
                done: Boolean(finalConsiderations),
                themes,
                themesTotal: themes.length,
                themesDone,
                themesRemaining,
                themesDoneCount: themesDone.length,
                progress: themes.length ? themesDone.length / themes.length : 0,
            }
        })

        res.status(200).json({
            bookId: user.bookId,
            lessonsCount: lessonsWithProgress.length,
            lessons: lessonsWithProgress,
        })
    } catch (error: any) {
        logger.error({ error: error.message }, 'Error retrieving user lessons')
        res.status(500).json({ error: 'Error retrieving user lessons', detail: error.message })
    }
})

router.get('/:userId', requireAuth(), requireSelf('userId', 'params'), async (req: Request, res: Response) => {
    const user = await mongoDb.findOne('users', {
        userId: req.params.userId,
    })
    if (!user) {
        res.status(404).json({ error: 'user not found' })
        return
    }
    markActive(user.userId)
    res.json(user)
})

// Refazer lição: limpa as considerações finais e o progresso de temas
// da lição para aquele usuário, deixando-a disponível para ser refeita.
router.post('/:userId/lessons/:lessonId/reset', requireAuth(), requireSelf('userId', 'params'), async (req: Request, res: Response) => {
    const { userId, lessonId } = req.params

    const result = await mongoDb.updateOne('users',
        {
            userId,
            'lessons.lessonId': lessonId,
        },
        {
            $set: { 'lessons.$.themeIds': [] },
            $unset: { 'lessons.$.finalConsiderations': '' },
        }
    )

    if (result.matchedCount === 0) {
        res.status(404).send({ message: 'lesson not found for user' })
        return
    }

    res.status(200).send({ userId, lessonId, reset: true })
})

// Troca o livro (nível) do usuário. O progresso dos outros níveis fica salvo
// em `user.lessons`: só entram as lições do livro novo que ainda não estão lá.
// Voltar pra um nível já estudado mostra o progresso de antes.
router.post('/:userId/book', requireAuth(), requireSelf('userId', 'params'), async (req: Request, res: Response) => {
    const { userId } = req.params
    const bookId = String(req.body?.bookId ?? '')

    if (!bookId) {
        res.status(400).send({ message: 'bookId is required' })
        return
    }

    const book = await mongoDb.findOne('books', { bookId })
    if (!book) {
        res.status(404).send({ message: 'book not found' })
        return
    }

    const lessons = await mongoDb.find<Lesson[]>('lessons', { bookId })
    // Um livro por nível: trocar de livro também troca o nível do aluno (é o
    // nível que define a complexidade do Don e a referência do CELI).
    const [level] = await levelsForBook(bookId)

    const user = await mongoDb.findOne('users', { userId })
    if (!user) {
        res.status(404).send({ message: 'user not found' })
        return
    }
    const known = new Set((user.lessons ?? []).map((lesson: any) => lesson.lessonId))
    const newLessons = lessons
        .filter(lesson => !known.has(lesson.lessonId))
        .map(lesson => ({ name: lesson.title, lessonId: lesson.lessonId, themeIds: [] } as lessonUser))

    const result = await mongoDb.updateOne('users',
        { userId },
        {
            $set: { bookId, ...(level ? { level } : {}) },
            ...(newLessons.length ? { $push: { lessons: { $each: newLessons } } } : {}),
        }
    )

    if (result.matchedCount === 0) {
        res.status(404).send({ message: 'user not found' })
        return
    }

    res.status(200).send({ userId, bookId, lessonsCount: lessons.length })
})

router.post('/:userId/tutorial', requireAuth(), requireSelf('userId', 'params'), async (req: Request, res: Response) => {
    const { userId } = req.params
    await mongoDb.updateOne('users', { userId }, { $set: { tutorialSeenAt: new Date().toISOString() } })
    res.status(200).send({ seen: true })
})

// Ativa o premium do usuário e avisa o admin no WhatsApp com o e-mail dele.
// É o que a página /enable-premium chama quando o aluno volta do
// pagamento. A assinatura NÃO é conferida aqui: o admin confere no Mercado
// Pago e, se não bater, remove `premium` do usuário no banco.
router.post('/:userId/premium', requireAuth(), requireSelf('userId', 'params'), async (req: Request, res: Response) => {
    const { userId } = req.params

    const user = await mongoDb.findOne('users', { userId })
    if (!user) {
        res.status(404).send({ message: 'user not found' })
        return
    }

    // Quem ainda não tinha envios configurados já ganha o padrão (seg a sex,
    // verbo às 8:00 e pergunta às 8:30). Sem celular salvo, o agendador
    // espera ele informar o número.
    const whatsConfig: WhatsConfig | undefined = user.whatsConfig?.configs?.length
        ? undefined
        : {
            phone: user.whatsConfig?.phone ?? '',
            timezone: user.whatsConfig?.timezone || DEFAULT_WHATS_TIMEZONE,
            configs: DEFAULT_WHATS_CONFIGS,
        }

    // Só quem estava sem premium é atualizado — e só essa chamada avisa o
    // admin. Recarregar a página (ou chamada duplicada) não manda de novo.
    const result = await mongoDb.updateOne(
        'users',
        { userId, $or: [{ premium: { $ne: true } }, { premiumGrantedBy: GIFT_GRANTED_BY }] },
        {
            $set: { premium: true, premiumEnabledAt: new Date().toISOString(), ...(whatsConfig ? { whatsConfig } : {}) },
            $unset: { premiumExpiresAt: '', premiumGrantedBy: '' },
        },
    )
    if (result.modifiedCount === 0) {
        res.status(200).send({ premium: true, alreadyActive: true })
        return
    }

    // O aviso é enfileirado e quem envia é o worker (é ele que fala com o
    // WAHA). Se o Clerk ou o Redis falharem, o premium já está ativo — fica no log.
    try {
        const clerkUser = await clerkClient.users.getUser(userId)
        const email = clerkUser.primaryEmailAddress?.emailAddress ?? clerkUser.emailAddresses[0]?.emailAddress ?? 'sem e-mail'
        await addAdminNotification([
            '*Nova assinatura ativada*',
            `E-mail: ${email}`,
            `Nome: ${user.name || '—'}`,
            `userId: ${userId}`,
            '',
            'Confira a assinatura no Mercado Pago.',
        ].join('\n'))
    } catch (error: any) {
        logger.error({ userId, error: error.message }, 'Aviso de assinatura ativada não foi enfileirado')
    }

    res.status(200).send({ premium: true })
})

// Motivos aceitos no cancelamento (os mesmos da tela).
const CANCEL_REASONS = [
    'Está caro para mim',
    'Não tenho tempo para estudar agora',
    'Não usei o suficiente',
    'As mensagens no WhatsApp não me ajudaram',
    'Encontrei outra forma de estudar',
    'Tive problemas técnicos',
    'Outro motivo',
]

// O aluno pede o cancelamento da assinatura (página Cancelar assinatura).
// Registra o pedido e avisa o admin no WhatsApp; a cobrança é cancelada à
// mão no Mercado Pago, e o premium continua até lá.
router.post('/:userId/premium/cancel', requireAuth(), requireSelf('userId', 'params'), async (req: Request, res: Response) => {
    const { userId } = req.params
    const reason = String(req.body?.reason ?? '')
    const comment = String(req.body?.comment ?? '').trim().slice(0, 500)
    if (!CANCEL_REASONS.includes(reason)) {
        res.status(400).send({ message: 'invalid reason' })
        return
    }

    const user = await mongoDb.findOne('users', { userId })
    if (!user) {
        res.status(404).send({ message: 'user not found' })
        return
    }
    if (!user.premium) {
        res.status(400).send({ message: 'no active subscription' })
        return
    }

    // Só o primeiro pedido é registrado e avisa o admin.
    const premiumCancelRequest = { reason, ...(comment ? { comment } : {}), at: new Date().toISOString() }
    const result = await mongoDb.updateOne(
        'users',
        { userId, premiumCancelRequest: { $exists: false } },
        { $set: { premiumCancelRequest } },
    )
    if (result.modifiedCount === 0) {
        res.status(200).send({ requested: true, alreadyRequested: true })
        return
    }

    try {
        const clerkUser = await clerkClient.users.getUser(userId)
        const email = clerkUser.primaryEmailAddress?.emailAddress ?? clerkUser.emailAddresses[0]?.emailAddress ?? 'sem e-mail'
        await addAdminNotification([
            '*Assinatura cancelada*',
            `Nome: ${user.name || '—'}`,
            `E-mail: ${email}`,
            `userId: ${userId}`,
            `Motivo: ${reason}`,
            ...(comment ? [`Comentário: ${comment}`] : []),
            '',
            'Cancele a cobrança no Mercado Pago e tire o premium do usuário:',
            `npm run user:clean:prod -- ${userId} --apply`,
        ].join('\n'))
    } catch (error: any) {
        logger.error({ userId, error: error.message }, 'Aviso de cancelamento não foi enfileirado')
    }

    res.status(200).send({ requested: true })
})

export default router;
