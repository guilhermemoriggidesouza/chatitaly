import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@clerk/react'
import LoadingSpinner from '../components/LoadingSpinner'
import { enablePremium, getUser } from '../infra/httpClient'
import { PREMIUM_PRICE_VALUE } from '../data/plans'
import { trackEvent } from '../services/analytics'
import { useUserStore } from '../stores/userStore'

const SUPPORT_WHATSAPP = '5519984544889'
const SUPPORT_URL = `https://wa.me/${SUPPORT_WHATSAPP}`

export default function EnablePremiumPage() {
  const { userId } = useAuth()
  const setUser = useUserStore((state) => state.setUser)
  const [status, setStatus] = useState('loading')

  useEffect(() => {
    if (!userId) return
    let cancelled = false

    async function requestAccess() {
      try {
        const result = await enablePremium(userId)
        if (!result?.alreadyRequested) {
          trackEvent('StartTrial', { value: PREMIUM_PRICE_VALUE, currency: 'BRL', predicted_ltv: PREMIUM_PRICE_VALUE })
        }
        const user = await getUser(userId).catch(() => null)
        if (cancelled) return
        if (user) setUser(user)
        setStatus(result?.premium ? 'active' : 'pending')
      } catch {
        if (!cancelled) setStatus('error')
      }
    }
    requestAccess()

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

  return (
    <main className="thanks-page">
      <section className="thanks-card">
        {status === 'error' && (
          <>
            <h1>Não conseguimos registrar sua assinatura</h1>
            <p>Me chame no WhatsApp que eu resolvo para você.</p>
          </>
        )}
        {status === 'pending' && (
          <>
            <h1>Obrigado! Estamos conferindo sua assinatura</h1>
            <p>Assim que confirmarmos no Mercado Pago, o Don Italiano é liberado para você.</p>
          </>
        )}
        {status === 'active' && (
          <>
            <svg className="thanks-check" viewBox="0 0 96 96" role="img" aria-label="Assinatura confirmada">
              <circle cx="48" cy="48" r="46" />
              <path d="M28 50l14 14 27-30" />
            </svg>
            <h1>Sua assinatura está ativa!</h1>
            <p>
              O Don já está liberado: <Link to="/lesson-time">ir para as lições</Link> ou{' '}
              <Link to="/whatsapp">escolher os horários do WhatsApp</Link>.
            </p>
          </>
        )}

        <a className="thanks-whatsapp" href={SUPPORT_URL} target="_blank" rel="noopener noreferrer">
          Falar no WhatsApp
        </a>
      </section>
    </main>
  )
}
