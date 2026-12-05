export type ThemeConsideration = {
    themeId?: string,
    theme?: string,
    considerations: string
}

export type Lesson = {
    name: string,
    lessonId: string,
    finalConsiderations?: string,
    themeIds: string[],
    // Uma nota curta por tema concluído; a final da lição é o resumo de todas.
    themeConsiderations?: ThemeConsideration[]
}

export type WhatsSchedule = {
    // 'verbs' = verbo do dia; 'lesson' = pergunta do dia sobre o tema que o
    // aluno está estudando.
    type: 'verbs' | 'lesson',
    // Dias da semana: 0 = domingo ... 6 = sábado.
    weekDays: number[],
    // Horário em que a mensagem será enviada, "HH:mm".
    hour: string
}

export type WhatsConfig = {
    phone: string,
    // Fuso horário do aluno (IANA, ex.: America/Sao_Paulo). O `hour` de cada
    // agendamento é nesse fuso.
    timezone: string,
    configs: WhatsSchedule[] | null,
}

export type User = {
    userId: string,
    // E-mail principal do Clerk. Salvo no cadastro e no `user.updated` do
    // webhook; usuários antigos: npm run users:sync-emails.
    email?: string,
    level: string,
    lessons: Lesson[],
    whatsConfig?: WhatsConfig | null,
    // Dia local (YYYY-MM-DD) do último envio agendado de cada tipo. Fica fora
    // do whatsConfig pra não ser apagado quando o aluno salva a configuração.
    whatsLastSent?: Partial<Record<WhatsSchedule['type'], string>>,
    // Verbos do dia que o aluno já recebeu (infinitivos). O próximo envio é o
    // primeiro da ordem dos verbos que ainda não está aqui; quando ele já
    // recebeu todos, a lista recomeça.
    whatsReadVerbs?: string[],
    premium?: boolean,
    tutorialSeenAt?: string,
    // Último teste de envio pedido na tela Configurar WhatsApp (ISO). Limita
    // a um teste por minuto.
    whatsTestAt?: string,
    premiumEnabledAt?: string,
    // Pedido de cancelamento feito pelo aluno (página Cancelar assinatura).
    // O premium continua até o admin cancelar a cobrança no Mercado Pago e
    // tirar o `premium` do usuário.
    premiumCancelRequest?: { reason: string, comment?: string, at: string }
    lastActiveAt?: string,
    pushSubscriptions?: PushSubscriptionData[],
    inactivityPushAt?: string,
    routine?: Routine,
    routineToday?: RoutinePlan | null,
    routineDays?: string[],
    routineLastNotified?: string
}

export type RoutineStepType = 'verbs' | 'verbsSpeaking' | 'lessonReading' | 'lessonSpeaking' | 'quiz'

export type RoutineStep = {
    type: RoutineStepType,
    enabled: boolean
}

export type Routine = {
    steps: RoutineStep[],
    channels: { whatsapp: boolean, push: boolean },
    weekDays: number[],
    hour: string,
    timezone: string
}

export type RoutineScreenType = 'verbRegular' | 'verbIrregular' | 'verbsSpeaking' | 'lessonReading' | 'lessonSpeaking' | 'quiz'

export type RoutineScreen = {
    type: RoutineScreenType,
    verb?: string,
    lessonId?: string,
    lessonTitle?: string,
    themeId?: string,
    theme?: string
}

export type RoutineVerb = {
    infinitive: string,
    translation: string,
    irregular: boolean,
    examples: { italian: string, portuguese: string }[]
}

export type RoutinePlan = {
    date: string,
    verbs: RoutineVerb[],
    screens: RoutineScreen[],
    index: number,
    startedAt: string,
    completedAt?: string
}

export type PushSubscriptionData = {
    endpoint: string,
    expirationTime?: number | null,
    keys: { p256dh: string, auth: string }
}