import { Link } from 'react-router-dom'
import { PREMIUM_PRICE, TRIAL_DAYS } from '../data/plans'
import { useUserStore } from '../stores/userStore'

function PremiumRequired() {
  const pending = useUserStore((state) => state.user.premiumPending)

  if (pending) {
    return (
      <main className="premium-required-page">
        <section className="premium-required" role="status">
          <h1>Estamos conferindo a sua assinatura</h1>
          <p>Assim que confirmarmos no Mercado Pago, o Don Italiano é liberado para você.</p>
          <button type="button" className="premium-required-cta" onClick={() => window.location.reload()}>
            Já liberou? Atualizar
          </button>
          <Link className="premium-required-link" to="/plans">
            Ainda não concluí o pagamento
          </Link>
        </section>
      </main>
    )
  }

  return (
    <main className="premium-required-page">
      <section className="premium-required" role="alert">
        <h1>Opa! O Don Italiano agora é pago</h1>
        <p>
          Entramos em uma nova fase, e o Don agora é só para assinantes: {PREMIUM_PRICE} por mês, com{' '}
          {TRIAL_DAYS} dias de teste para você começar sem pagar nada.
        </p>
        <p>Já estudava com a gente? O seu progresso está salvo: é só assinar e continuar de onde parou.</p>
        <Link className="premium-required-cta" to="/plans">
          Começar os {TRIAL_DAYS} dias de teste
        </Link>
      </section>
    </main>
  )
}

export default PremiumRequired
