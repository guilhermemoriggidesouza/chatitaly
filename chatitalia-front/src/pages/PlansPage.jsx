import PlanFeatureList from '../components/PlanFeatureList'
import { FREE_FEATURES, PAID_FEATURES, PREMIUM_PRICE, PREMIUM_PRICE_VALUE, TRIAL_DAYS } from '../data/plans'
import { useEffect } from 'react'
import { trackEvent, trackStep } from '../services/analytics'

// Link de pagamento da assinatura no Mercado Pago. Vem do ambiente
// (VITE_MERCADO_PAGO_URL); enquanto não estiver definido, o botão fica
// desabilitado.
const CHECKOUT_URL = import.meta.env.VITE_MERCADO_PAGO_URL || ''

export default function PlansPage() {
  // Conversão dos anúncios: começo do checkout. A ida pro Mercado Pago espera
  // um instante pra requisição do Pixel sair antes de a página trocar.
  useEffect(() => {
    trackStep('plans_view')
  }, [])

  const goToCheckout = () => {
    trackEvent('InitiateCheckout', { value: PREMIUM_PRICE_VALUE, currency: 'BRL' })
    trackStep('checkout_click')
    setTimeout(() => {
      window.location.href = CHECKOUT_URL
    }, 300)
  }

  return (
    <main className="plans-page">
      <header className="plans-header">
        <span className="lesson-badge">Planos</span>
        <h1>Libere o curso completo</h1>
        <p>
          A primeira lição de cada nível é grátis. Com o Premium, você libera todas as outras, conversa livremente
          com o Don e pratica no WhatsApp com a pergunta e o verbo do dia.
        </p>
      </header>

      <div className="plans-grid">
        <section className="plans-card">
          <h2>Gratuito</h2>
          <p className="plans-price">
            <strong>R$ 0</strong>
          </p>
          <p className="plans-note">Para conhecer o curso.</p>
          <PlanFeatureList items={FREE_FEATURES} />
        </section>

        <section
          className={`plans-card is-featured ${CHECKOUT_URL ? 'is-clickable' : ''}`}
          onClick={(event) => CHECKOUT_URL && !isOwnControl(event) && goToCheckout()}
        >
          <span className="plans-promo">{TRIAL_DAYS} dias grátis</span>
          <h2>Premium</h2>
          <p className="plans-price">
            <strong>{PREMIUM_PRICE}</strong>
            <span>/mês</span>
          </p>
          <p className="plans-note">Os primeiros {TRIAL_DAYS} dias são por nossa conta.</p>
          <PlanFeatureList items={PAID_FEATURES} />
          <button type="button" className="plans-cta" onClick={goToCheckout} disabled={!CHECKOUT_URL}>
            Começar {TRIAL_DAYS} dias grátis
          </button>
        </section>
      </div>
    </main>
  )
}

// Clique em qualquer parte do card da promoção = clicar no botão. Clique no
// próprio botão/link já é tratado por ele (não dispara duas vezes).
function isOwnControl(event) {
  return Boolean(event.target.closest('a, button'))
}
