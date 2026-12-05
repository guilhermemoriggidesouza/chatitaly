import { COMPANY } from '../data/company'
import { AUDIENCE, CORRECTION_EXAMPLE, FAQ, HOW_IT_WORKS, ROUTINE_STEPS, WHATSAPP_POINTS } from '../data/funnel'
import { PREMIUM_PRICE, TRIAL_DAYS } from '../data/plans'
import WhatsAppIcon from './WhatsAppIcon'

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

const WEEK = [
  { day: 'S', done: true },
  { day: 'T', done: true },
  { day: 'Q', done: true },
  { day: 'Q', done: true },
  { day: 'S', done: true },
  { day: 'S', done: false },
  { day: 'D', done: false },
]

export function RoutineShowcase({ children }) {
  return (
    <section className="fn-section fn-routine" id="rotina">
      <span className="fn-routine-tag">Nosso jeito de estudar</span>
      <h2>Um pouco de italiano todo dia, do seu jeito</h2>
      <p className="fn-routine-lead">
        Você monta a sua rotina uma vez. Todo dia, no seu horário, o Don te avisa e você segue as etapas, uma depois
        da outra.
      </p>
      <div className="fn-routine-grid">
        <ol className="fn-routine-steps">
          {ROUTINE_STEPS.map((step, index) => (
            <li key={step.title}>
              <span className="fn-routine-icon" aria-hidden="true">{step.icon}</span>
              <div>
                <small>Etapa {index + 1}</small>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
        <figure className="fn-routine-preview" aria-label="Exemplo do placar e do player da rotina">
          <div className="fn-routine-score">
            <div>
              <strong>🔥 5 dias</strong>
              <span>de sequência</span>
            </div>
            <ul className="fn-routine-week">
              {WEEK.map((item, index) => (
                <li key={index} className={item.done ? 'is-done' : ''}>
                  <span>{item.day}</span>
                  <b aria-hidden="true">{item.done ? '✓' : ''}</b>
                </li>
              ))}
            </ul>
            <p className="fn-routine-medals">
              <span>🥉 3 dias</span>
              <span className="is-locked">🥈 7 dias</span>
              <span className="is-locked">🥇 30 dias</span>
            </p>
          </div>
          <div className="fn-routine-player" aria-hidden="true">
            <div className="fn-routine-player-info">
              <small>Escrita com o verbo</small>
              <strong lang="it">andare</strong>
              <span className="fn-routine-player-bar">
                <i />
              </span>
            </div>
            <span className="fn-routine-player-next">Concluir</span>
          </div>
        </figure>
      </div>
      <p className="fn-routine-close">Constância é o que faz você aprender. A rotina cuida disso por você.</p>
      {children}
    </section>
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
            Don no WhatsApp
          </span>
          <h2>O Don te avisa na hora da rotina e tira suas dúvidas</h2>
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
        <div className="wa-chat" aria-label={`Exemplo de aviso de ${COMPANY.product}`}>
          <div className="wa-chat-header">
            <img src="/favicon-96.webp" alt="" aria-hidden="true" />
            <div>
              <strong>{COMPANY.product}</strong>
              <small>online</small>
            </div>
          </div>
          <div className="wa-chat-body">
            <p className="wa-bubble wa-bubble-in">Hora da sua rotina com o Don! 🇮🇹</p>
            <p className="wa-bubble wa-bubble-in">donitaliano.yourlesson.online/rotina</p>
            <p className="wa-bubble wa-bubble-out">Don, como se diz &quot;estou com saudade&quot; em italiano?</p>
            <p className="wa-bubble wa-bubble-in">Si dice &quot;mi manchi&quot; 🇮🇹 Literalmente: &quot;você me falta&quot;.</p>
          </div>
        </div>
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
