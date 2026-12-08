import { Link, Navigate } from 'react-router-dom'
import { SignUp, useAuth } from '@clerk/react'
import { Audience, CorrectionDemo, FunnelFaq, HowItWorks, MeetDon, WhatsAppButton, WhatsAppSection } from '../components/FunnelSections'
import LoadingSpinner from '../components/LoadingSpinner'
import { COMPANY } from '../data/company'
import { TRIAL_DAYS } from '../data/plans'

const AFTER_SIGNUP = '/onboarding'
const AFTER_LOGIN = '/rotina'

function StartPage() {
  const { isLoaded, isSignedIn } = useAuth()

  if (isSignedIn) return <Navigate to={AFTER_LOGIN} replace />

  return (
    <div className="lp fn">
      <header className="fn-header">
        <Link to="/" className="lp-brand lp-brand-link">
          <img src="/logo-yourlessonia.webp" alt="" aria-hidden="true" />
          <span>{COMPANY.brand}</span>
        </Link>
        <Link to={`/sign-in?redirect=${AFTER_LOGIN}`} className="fn-header-link">Entrar</Link>
      </header>

      <main>
        <section className="fn-hero fn-hero-start">
          <div className="fn-hero-copy">
            <h1>
              Aprenda italiano <span>falando.</span>
            </h1>
            <p className="fn-lead">{COMPANY.pitch}</p>
            <div className="fn-ctas">
              <a href="#cadastro" className="lp-btn lp-btn-primary fn-only-mobile">Começar grátis</a>
              <WhatsAppButton />
            </div>
            <p className="fn-note">Primeira lição de cada nível grátis, sem cartão.</p>
            <CorrectionDemo />
          </div>

          <div className="fn-form" id="cadastro">
            {isLoaded ? (
              <SignUp
                routing="path"
                path="/comece"
                signInUrl={`/sign-in?redirect=${AFTER_LOGIN}`}
                forceRedirectUrl={AFTER_SIGNUP}
              />
            ) : (
              <div className="start-loading">
                <LoadingSpinner size={32} color="var(--red-vivid)" />
              </div>
            )}
            <p className="fn-legal">
              Ao criar a conta, você aceita os <Link to="/termos">Termos de uso</Link> e a{' '}
              <Link to="/privacidade">Política de privacidade</Link>.
            </p>
          </div>
        </section>

        <MeetDon />
        <HowItWorks />
        <WhatsAppSection>
          <Link to="/sign-up?redirect=/plans" className="lp-btn lp-btn-primary">Testar {TRIAL_DAYS} dias grátis</Link>
        </WhatsAppSection>
        <Audience />
        <FunnelFaq />

        <section className="fn-final">
          <h2>Sua primeira conversa em italiano começa hoje.</h2>
          <a href="#cadastro" className="lp-btn lp-btn-primary">Começar grátis</a>
        </section>
      </main>
    </div>
  )
}

export default StartPage
