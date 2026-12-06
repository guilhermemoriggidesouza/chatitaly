import { useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '@clerk/react'
import { Audience, CorrectionDemo, FunnelFaq, MeetDon, RoutineShowcase, WhatsAppSection } from '../components/FunnelSections'
import PlanFeatureList from '../components/PlanFeatureList'
import SiteFooter from '../components/SiteFooter'
import { COMPANY } from '../data/company'
import { FREE_FEATURES, PAID_FEATURES, PREMIUM_PRICE, TRIAL_DAYS } from '../data/plans'
import { trackStep } from '../services/analytics'

function isOwnControl(event) {
  return Boolean(event.target.closest('a, button'))
}

function LandingPage() {
  const { isSignedIn } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    trackStep('landing_view')
  }, [])

  useEffect(() => {
    if (location.hash) document.querySelector(location.hash)?.scrollIntoView({ behavior: 'smooth' })
  }, [location.hash])

  const primaryCta = isSignedIn
    ? { to: '/rotina', label: 'Ir para a rotina' }
    : { to: '/sign-up', label: 'Montar minha rotina' }
  const subscribeTo = isSignedIn ? '/plans' : '/sign-up?redirect=/plans'
  const trialLabel = `Testar ${TRIAL_DAYS} dias grátis`
  const trackTrialClick = () => trackStep('trial_cta_click')

  return (
    <div className="lp fn">
      <header className="fn-header">
        <Link to="/" className="lp-brand lp-brand-link">
          <img src="/logo-yourlessonia.webp" alt="" aria-hidden="true" />
          <span>{COMPANY.brand}</span>
        </Link>
        <Link to={isSignedIn ? '/rotina' : '/sign-in'} className="fn-header-link">
          {isSignedIn ? 'Entrar no app' : 'Entrar'}
        </Link>
      </header>

      <main>
        <section className="fn-hero">
          <div className="fn-hero-copy">
            <p className="fn-social-proof">
              <img src="/don-italiano-avatar.webp" alt="" aria-hidden="true" width="40" height="40" />
              <span>
                Hoje, <strong>+30 pessoas</strong> já escolheram aprender italiano com o Don
              </span>
            </p>
            <p className="fn-new-badge">
              <span>Novo</span>
              Rotina de estudos com o Don
            </p>
            <h1>
              Sua rotina diária de <span>italiano.</span>
            </h1>
            <p className="fn-lead">{COMPANY.pitch}</p>
            <div className="fn-ctas">
              <Link to={subscribeTo} className="lp-btn lp-btn-primary" onClick={trackTrialClick}>{trialLabel}</Link>
              <a href="#rotina" className="lp-btn lp-btn-ghost">Ver como é a rotina</a>
            </div>
            <p className="fn-note">Os primeiros {TRIAL_DAYS} dias são grátis. Depois, {PREMIUM_PRICE}/mês.</p>
          </div>
          <CorrectionDemo />
        </section>

        <MeetDon />
        <RoutineShowcase>
          <Link to={primaryCta.to} className="lp-btn lp-btn-primary fn-routine-cta">{primaryCta.label}</Link>
        </RoutineShowcase>
        <WhatsAppSection>
          <Link to={subscribeTo} className="lp-btn lp-btn-primary">Testar {TRIAL_DAYS} dias grátis</Link>
        </WhatsAppSection>
        <Audience />

        <section className="fn-section" id="planos">
          <h2>Comece grátis</h2>
          <div className="plans-grid fn-plans">
            <section className="plans-card">
              <h3>Gratuito</h3>
              <p className="plans-price">
                <strong>R$ 0</strong>
              </p>
              <p className="plans-note">Para conhecer o curso, sem cartão.</p>
              <PlanFeatureList items={FREE_FEATURES} />
              <Link to={primaryCta.to} className="lp-btn lp-btn-primary lp-plans-cta">{primaryCta.label}</Link>
            </section>

            <section
              className="plans-card is-featured is-clickable"
              onClick={(event) => !isOwnControl(event) && navigate(subscribeTo)}
            >
              <span className="plans-promo">{TRIAL_DAYS} dias grátis</span>
              <h3>Premium: rotina e curso completo</h3>
              <p className="plans-price">
                <strong>{PREMIUM_PRICE}</strong>
                <span>/mês</span>
              </p>
              <p className="plans-note">A rotina diária e todas as lições. Os primeiros {TRIAL_DAYS} dias são grátis.</p>
              <PlanFeatureList items={PAID_FEATURES} />
              <Link to={subscribeTo} className="lp-btn lp-btn-ghost lp-plans-cta">
                Testar {TRIAL_DAYS} dias grátis
              </Link>
            </section>
          </div>
        </section>

        <FunnelFaq />

        <section className="fn-final">
          <h2>Sua primeira conversa em italiano começa hoje.</h2>
          <Link to={primaryCta.to} className="lp-btn lp-btn-primary">{primaryCta.label}</Link>
        </section>
      </main>

      <SiteFooter />

      <div className="fn-sticky-cta">
        <Link to={subscribeTo} className="lp-btn lp-btn-primary" onClick={trackTrialClick}>{trialLabel}</Link>
      </div>
    </div>
  )
}

export default LandingPage
