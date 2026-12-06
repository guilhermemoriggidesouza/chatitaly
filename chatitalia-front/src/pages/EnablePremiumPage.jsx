import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@clerk/react'
import LoadingSpinner from '../components/LoadingSpinner'
import { enablePremium, getUser } from '../infra/httpClient'
import { PREMIUM_PRICE_VALUE } from '../data/plans'
import { trackEvent, trackStep } from '../services/analytics'
import { useUserStore } from '../stores/userStore'

// WhatsApp de contato pra dúvidas (só dígitos, com DDI).
const SUPPORT_WHATSAPP = '5519984544889'
const SUPPORT_URL = `https://wa.me/${SUPPORT_WHATSAPP}`

const ROUTINE_PREVIEW = [
  { icon: '📘', label: 'Verbo do dia' },
  { icon: '✍️', label: 'Escrita: prática dos verbos' },
  { icon: '📖', label: 'Leitura da lição' },
  { icon: '🎙️', label: 'Fala: prática da lição' },
]

// Página pra onde o aluno volta depois de assinar: pede pra API ativar o
// premium (o que também avisa o admin no WhatsApp e já deixa os envios
// padrão configurados), agradece e pede o celular, se ainda não tiver.
export default function EnablePremiumPage() {
  const { userId } = useAuth()
  const setUser = useUserStore((state) => state.setUser)
  const [status, setStatus] = useState('loading') // 'loading' | 'done' | 'error'

  useEffect(() => {
    if (!userId) return
    let cancelled = false

    async function activate() {
      try {
        const result = await enablePremium(userId)
        // Conversão dos anúncios: começo da assinatura (14 dias grátis). Só
        // na ativação, não quando a página é recarregada.
        if (!result?.alreadyActive) {
          trackEvent('StartTrial', { value: PREMIUM_PRICE_VALUE, currency: 'BRL', predicted_ltv: PREMIUM_PRICE_VALUE })
          trackStep('premium_enabled')
        }
        // Atualiza o usuário da sessão: libera os recursos premium na hora.
        const user = await getUser(userId)
        if (cancelled) return
        if (user) setUser(user)
        setStatus('done')
      } catch {
        if (!cancelled) setStatus('error')
      }
    }
    activate()

    return () => {
      cancelled = true
    }
  }, [userId, setUser])

  if (status === 'loading') {
    return (
      <main className="thanks-page">
        <LoadingSpinner size={32} color="var(--green-italia)" />
      </main>
    )
  }

  const failed = status === 'error'

  if (failed) {
    return (
      <main className="thanks-page">
        <section className="thanks-card">
          <h1>Não conseguimos ativar sua assinatura</h1>
          <p>Me chame no WhatsApp que eu resolvo para você.</p>
          <a className="thanks-routine-cta" href={SUPPORT_URL} target="_blank" rel="noopener noreferrer">
            Falar no WhatsApp
          </a>
        </section>
      </main>
    )
  }

  return (
    <main className="thanks-page">
      <section className="thanks-card">
        <img className="thanks-don" src="/don-italiano.webp" alt="" aria-hidden="true" />
        <span className="thanks-badge">Premium ativo ✓</span>
        <h1>Bem-vindo ao Premium! Agora monte sua rotina</h1>
        <p>
          Escolha o que você quer praticar todo dia (verbos, leitura e fala), em que ordem, e quando o Don te avisa,
          no WhatsApp ou no celular.
        </p>
        <ol className="thanks-routine-preview" aria-label="Exemplo de rotina">
          {ROUTINE_PREVIEW.map((step) => (
            <li key={step.label}>
              <span aria-hidden="true">{step.icon}</span>
              {step.label}
            </li>
          ))}
        </ol>
        <p className="thanks-streak">🔥 Faça todo dia e veja sua sequência crescer</p>
        <Link className="thanks-routine-cta" to="/rotina?aba=configuracao">
          Montar minha rotina
        </Link>
        <Link className="thanks-later" to="/lesson-time">
          Depois, ir para os capítulos
        </Link>
        <p className="thanks-support">
          Dúvidas?{' '}
          <a href={SUPPORT_URL} target="_blank" rel="noopener noreferrer">
            Me chame no WhatsApp
          </a>
        </p>
      </section>
    </main>
  )
}
