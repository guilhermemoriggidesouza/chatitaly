import { useEffect, useLayoutEffect, useRef, useState } from 'react'

const PAD = 8
const TOP = 88

const STEPS = [
  {
    target: '.lesson-level-buttons',
    title: 'Os níveis',
    body: <p>Escolha o seu nível aqui. Pode trocar quando quiser: o progresso de cada um fica salvo.</p>,
  },
  {
    target: '.lesson-list',
    title: 'O capítulo',
    body: (
      <p>
        Cada capítulo é dividido em lições curtas. No fim das lições, o botão “Resumo do capítulo” mostra o
        capítulo inteiro. O primeiro capítulo de cada nível é grátis; os outros são do Premium.
      </p>
    ),
  },
  {
    target: '.lesson-topics',
    title: 'As lições',
    body: (
      <p>
        Toque numa lição para ler a explicação e depois em <strong>“Conversar sobre a lição”</strong>. O Don
        treina essa lição com você, e o seu progresso conta.
      </p>
    ),
  },
  {
    title: 'Seu momento',
    body: (
      <>
        <img className="tutorial-shot" src="/screenshots/seu-momento.png" alt="Tela Seu momento, com o botão de gravar" />
        <p>Aqui você grava a sua fala, confere o texto e envia. O Don corrige e continua a conversa.</p>
        <p className="tutorial-warning">
          <strong>Atenção:</strong> entrando direto pelo menu, é conversa livre (só no Premium). Você{' '}
          <strong>não treina as lições e nada conta no progresso</strong>. Para contar, comece sempre por
          “Conversar sobre a lição”.
        </p>
      </>
    ),
  },
]

function LessonTutorial({ onClose }) {
  const dialogRef = useRef(null)
  const cardRef = useRef(null)
  const titleRef = useRef(null)
  const [index, setIndex] = useState(0)
  const [spot, setSpot] = useState(null)

  const step = STEPS[index]
  const isLast = index === STEPS.length - 1

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog.open) dialog.showModal()
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = overflow
    }
  }, [])

  useLayoutEffect(() => {
    titleRef.current?.focus()
    cardRef.current.scrollTop = 0
    const target = step.target ? document.querySelector(step.target) : null

    const measure = () => {
      if (!target?.isConnected) return setSpot(null)
      const rect = target.getBoundingClientRect()
      const card = cardRef.current.getBoundingClientRect()
      const isSheet = card.left <= 0
      const limit = isSheet ? card.top - PAD * 2 : window.innerHeight - PAD * 2
      const top = Math.max(rect.top - PAD, PAD)
      const left = Math.max(rect.left - PAD, PAD)
      return setSpot({
        top,
        left,
        width: Math.min(rect.right + PAD, window.innerWidth - PAD) - left,
        height: Math.max(Math.min(rect.bottom + PAD, limit) - top, 0),
      })
    }

    if (target) window.scrollBy({ top: target.getBoundingClientRect().top - TOP, behavior: 'instant' })
    measure()
    const timer = setInterval(measure, 200)
    window.addEventListener('resize', measure)
    return () => {
      clearInterval(timer)
      window.removeEventListener('resize', measure)
    }
  }, [step])

  return (
    <dialog
      ref={dialogRef}
      className="tutorial"
      aria-labelledby="tutorial-title"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
    >
      {step.target && spot ? (
        <div className="tutorial-spot" style={spot} aria-hidden="true" />
      ) : (
        <div className="tutorial-dim" aria-hidden="true" />
      )}

      <section className={`tutorial-card ${step.target ? '' : 'is-centered'}`} ref={cardRef}>
        <span className="tutorial-count">
          {index + 1} de {STEPS.length}
        </span>
        <h2 id="tutorial-title" ref={titleRef} tabIndex={-1}>{step.title}</h2>
        {step.body}

        <div className="tutorial-actions">
          {index > 0 && (
            <button type="button" className="tutorial-secondary" onClick={() => setIndex(index - 1)}>
              Voltar
            </button>
          )}
          {!isLast && (
            <button type="button" className="tutorial-secondary" onClick={onClose}>
              Pular
            </button>
          )}
          <button
            type="button"
            className="tutorial-primary"
            onClick={isLast ? onClose : () => setIndex(index + 1)}
          >
            {isLast ? 'Concluir' : 'Próximo'}
          </button>
        </div>
      </section>
    </dialog>
  )
}

export default LessonTutorial
