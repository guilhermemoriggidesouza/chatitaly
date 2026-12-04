import { COMPANY } from '../data/company'
import { AUDIENCE, CORRECTION_EXAMPLE, FAQ, HOW_IT_WORKS, WHATSAPP_POINTS } from '../data/funnel'
import { PREMIUM_PRICE, TRIAL_DAYS } from '../data/plans'
import WhatsAppIcon from './WhatsAppIcon'
import { WhatsAppSampleChat } from './WhatsAppShowcase'

export function CorrectionDemo() {
  return (
    <figure className="fn-demo" aria-label="Exemplo de correção">
      <div className="fn-demo-said">
        <span className="fn-demo-label">Você fala</span>
        <span className="fn-demo-wave" aria-hidden="true">
          {[10, 20, 14, 28, 18, 32, 22, 12, 26, 16, 30, 20, 12, 24, 14].map((height, index) => (
            <i key={index} style={{ height }} />
          ))}
        </span>
        <p>“{CORRECTION_EXAMPLE.said}”</p>
      </div>
      <div className="fn-demo-right">
        <span className="fn-demo-label">A correção chega na hora</span>
        <p>“{CORRECTION_EXAMPLE.right}”</p>
        <small>{CORRECTION_EXAMPLE.why}</small>
      </div>
    </figure>
  )
}

export function MeetDon() {
  return (
    <section className="fn-section fn-don" id="don">
      <img className="fn-don-img" src="/don-italiano.webp" alt="Don Italiano" width="600" height="988" loading="lazy" />
      <div className="fn-don-copy">
        <h2>Conheça o Don Italiano</h2>
        <p className="fn-don-quote">
          O seu professor de italiano: corrige, explica e puxa o assunto, sempre no seu nível.
        </p>
        <p className="fn-don-text">
          Ele conversa com você no app e no WhatsApp, baseado em livros consolidados de ensino de italiano.
        </p>
      </div>
    </section>
  )
}

export function HowItWorks() {
  return (
    <section className="fn-section" id="como-funciona">
      <h2>Como funciona</h2>
      <div className="fn-how">
        <ol className="fn-steps">
          {HOW_IT_WORKS.map((step, index) => (
            <li key={step.title}>
              <span className="fn-step-number" aria-hidden="true">{index + 1}</span>
              <div>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
        <figure className="fn-shot">
          <img
            src="/screenshots/seu-momento.png"
            alt="Tela do YourLesson IA com a lição, o tema, o progresso e o botão de gravar"
            width="780"
            height="840"
            loading="lazy"
          />
        </figure>
      </div>
    </section>
  )
}

export function WhatsAppButton() {
  return (
    <a href="#whatsapp" className="lp-btn lp-btn-ghost">
      <WhatsAppIcon className="lp-btn-whatsapp-icon" />
      Ver no WhatsApp
    </a>
  )
}

export function WhatsAppSection({ children }) {
  return (
    <section className="fn-section fn-whatsapp" id="whatsapp">
      <div className="fn-how">
        <div>
          <span className="fn-whatsapp-tag">
            <WhatsAppIcon />
            Também no WhatsApp
          </span>
          <h2>Seu italiano do dia chega no WhatsApp</h2>
          <ul className="fn-whatsapp-points">
            {WHATSAPP_POINTS.map((point) => (
              <li key={point.title}>
                <h3>{point.title}</h3>
                <p>{point.text}</p>
              </li>
            ))}
          </ul>
          {children}
          <p className="fn-note">
            No plano Premium: {TRIAL_DAYS} dias grátis, depois {PREMIUM_PRICE} por mês.
          </p>
        </div>
        <WhatsAppSampleChat name={COMPANY.product} image="/favicon-96.webp" />
      </div>
    </section>
  )
}

export function Audience() {
  return (
    <section className="fn-section fn-section-soft">
      <h2>É para você?</h2>
      <ul className="fn-cards">
        {AUDIENCE.map((item) => (
          <li key={item.title}>
            <h3>{item.title}</h3>
            <p>{item.text}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function FunnelFaq() {
  return (
    <section className="fn-section">
      <h2>Perguntas frequentes</h2>
      <div className="fn-faq">
        {FAQ.map((item) => (
          <details key={item.question}>
            <summary>{item.question}</summary>
            <p>{item.answer}</p>
          </details>
        ))}
      </div>
    </section>
  )
}
