import { Link } from 'react-router-dom'

// Aviso mostrado quando um usuário não assinante entra num recurso premium.
function PremiumRequired({
  title = 'Recurso para assinantes',
  text = 'Para entrar neste recurso, você precisa virar assinante.',
  children,
}) {
  return (
    <main className="premium-required-page">
      <section className="premium-required" role="alert">
        <h1>{title}</h1>
        <p>{text}</p>
        <Link className="premium-required-cta" to="/plans">
          Ver assinatura
        </Link>
        {children}
      </section>
    </main>
  )
}

export default PremiumRequired
