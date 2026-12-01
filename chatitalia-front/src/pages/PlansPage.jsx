import PlanFeatureList from '../components/PlanFeatureList'
import { PAID_FEATURES, PREMIUM_PRICE, PREMIUM_PRICE_VALUE, TRIAL_DAYS } from '../data/plans'
import { trackEvent } from '../services/analytics'

const CHECKOUT_URL = import.meta.env.VITE_MERCADO_PAGO_URL || ''

export default function PlansPage() {
  const goToCheckout = () => {
    trackEvent('InitiateCheckout', { value: PREMIUM_PRICE_VALUE, currency: 'BRL' })
    setTimeout(() => {
      window.location.href = CHECKOUT_URL
    }, 300)
  }

  return (
    <main className="plans-page">
      <header className="plans-header">
        <span className="lesson-badge">Assinatura</span>
        <h1>Estude com o Don Italiano</h1>
        <p>
          Uma assinatura só: as lições e a conversa no site, e o verbo e a pergunta do dia no seu WhatsApp. Os
          primeiros {TRIAL_DAYS} dias são de teste.
        </p>
      </header>

      <div className="sp-offer">
        <section
          className={`plans-card is-featured ${CHECKOUT_URL ? 'is-clickable' : ''}`}
          onClick={(event) => CHECKOUT_URL && !isOwnControl(event) && goToCheckout()}
        >
          <span className="plans-promo">{TRIAL_DAYS} dias grátis</span>
          <h2>Don Italiano</h2>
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

function isOwnControl(event) {
  return Boolean(event.target.closest('a, button'))
}
