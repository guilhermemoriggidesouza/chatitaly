import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '@clerk/react'
import { sendChat, transcribeAudio } from '../infra/httpClient'
import { audioRecorder } from '../services/audioRecorder'
import { getOnboardingContent, ONBOARDING_STEPS } from '../data/onboarding'
import LoadingSpinner from '../components/LoadingSpinner'

const DON_IMAGE = '/don-italiano.webp'
const FALLBACK_DESTINATION = '/rotina'
const STEPS_WITH_CHAT = ['writing', 'conversation']

const safeDestination = (value) =>
  value && value.startsWith('/') && !value.startsWith('//') ? value : FALLBACK_DESTINATION

const formatTime = (total) => `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`

function DonSays({ children }) {
  return (
    <div className="onb-don-bubble">{children}</div>
  )
}

function OnboardingChat({ userId, opener, placeholder, lang, payload, mode = 'text', onReply }) {
  const isVoice = mode === 'voice'
  const [messages, setMessages] = useState([{ role: 'system', content: opener }])
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [recording, setRecording] = useState(false)
  const [transcribing, setTranscribing] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [error, setError] = useState('')
  const listRef = useRef(null)

  useEffect(() => {
    listRef.current?.lastElementChild?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [messages, sending])

  useEffect(
    () => () => {
      if (audioRecorder.isRecording()) audioRecorder.stop()
    },
    []
  )

  useEffect(() => {
    if (!recording) return undefined
    const timer = setInterval(() => setSeconds((current) => current + 1), 1000)
    return () => clearInterval(timer)
  }, [recording])

  const submit = async (text) => {
    const history = [...messages, { role: 'user', content: text }]
    setMessages(history)
    setError('')
    setSending(true)
    try {
      const response = await sendChat({
        userId,
        newMessage: text,
        inputMode: isVoice ? 'audio' : 'text',
        history,
        ...payload,
      })
      const reply = response.finalResponse?.response
      if (!reply) throw new Error('empty reply')
      setMessages([...history, { role: 'system', content: reply }])
      onReply()
    } catch {
      setMessages(messages)
      if (!isVoice) setDraft(text)
      setError(isVoice ? 'Não consegui corrigir agora. Grave de novo.' : 'Não consegui corrigir agora. Tente enviar de novo.')
    } finally {
      setSending(false)
    }
  }

  const sendDraft = (event) => {
    event.preventDefault()
    const text = draft.trim()
    if (!text || sending) return
    setDraft('')
    submit(text)
  }

  const toggleRecording = async () => {
    if (transcribing || sending) return
    if (!recording) {
      try {
        await audioRecorder.start()
        setSeconds(0)
        setRecording(true)
        setError('')
      } catch {
        setError('Não foi possível acessar o microfone. Libere o microfone no navegador e tente de novo.')
      }
      return
    }
    setRecording(false)
    setTranscribing(true)
    let text = ''
    try {
      const wav = await audioRecorder.stopAsWav()
      const lastDonMessage = [...messages].reverse().find((message) => message.role !== 'user')?.content || ''
      text = wav?.size ? await transcribeAudio(wav, lastDonMessage) : ''
      if (!text) setError('Não consegui entender o áudio. Grave de novo.')
    } catch {
      setError('Não consegui transcrever agora. Grave de novo.')
    } finally {
      setTranscribing(false)
    }
    if (text) submit(text)
  }

  const micLabel = transcribing ? 'Transcrevendo...' : recording ? 'Parar e enviar' : 'Gravar'

  return (
    <div className="onb-chat">
      <ol className="onb-chat-list" ref={listRef} aria-live="polite">
        {messages.map((message, index) => (
          <li
            key={index}
            className={`onb-msg ${message.role === 'user' ? 'is-user' : 'is-don'}`}
            lang={message.role === 'user' ? lang : undefined}
          >
            {message.content}
          </li>
        ))}
        {sending && (
          <li className="onb-msg is-don is-typing">
            <LoadingSpinner size={18} color="var(--red-vivid)" />
            <span>O Don está corrigindo...</span>
          </li>
        )}
      </ol>

      {isVoice ? (
        <div className="onb-voice">
          {recording && (
            <div className="onb-recording" role="status">
              <span className="onb-recording-dot" aria-hidden="true" />
              <span className="onb-recording-bars" aria-hidden="true">
                <span />
                <span />
                <span />
                <span />
                <span />
              </span>
              <strong>Gravando</strong>
              <span className="onb-recording-time">{formatTime(seconds)}</span>
            </div>
          )}
          {transcribing && (
            <div className="onb-recording is-transcribing" role="status">
              <LoadingSpinner size={18} color="var(--red-vivid)" />
              <span>Transcrevendo sua fala...</span>
            </div>
          )}
          <button
            type="button"
            className={`onb-primary onb-record ${recording ? 'is-recording' : ''}`}
            onClick={toggleRecording}
            disabled={sending || transcribing}
            aria-pressed={recording}
          >
            {micLabel}
          </button>
        </div>
      ) : (
        <form className="onb-chat-form" onSubmit={sendDraft}>
          <textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={placeholder}
            lang={lang}
            rows={2}
            aria-label="Sua resposta"
          />
          <button type="submit" className="onb-primary" disabled={!draft.trim() || sending}>
            Enviar
          </button>
        </form>
      )}
      {error && (
        <p className="onb-error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

function VerbStep({ verb, lang }) {
  return (
    <>
      <DonSays>
        <p>
          Primeiro, um verbo: <strong lang={lang}>{verb.infinitive}</strong> ({verb.translation}). {verb.note}
        </p>
      </DonSays>
      <article className="onb-card">
        <header className="onb-card-header">
          <h2 lang={lang}>{verb.infinitive}</h2>
          <span className="onb-tense">{verb.tense}</span>
        </header>
        <ul className="onb-conjugations">
          {verb.conjugations.map((item) => (
            <li key={item.pronoun}>
              <span lang={lang}>
                {item.pronoun} <strong className="onb-highlight">{item.form}</strong>
              </span>
              <small>{item.translation}</small>
            </li>
          ))}
        </ul>
        <h3>Exemplos</h3>
        <ul className="onb-examples">
          {verb.examples.map((example) => (
            <li key={example.italian}>
              <span lang={lang}>{example.italian}</span>
              <small>{example.portuguese}</small>
            </li>
          ))}
        </ul>
      </article>
    </>
  )
}

function WritingStep({ content, userId, onReply }) {
  const { verb, writing, lang } = content
  return (
    <>
      <ul className="onb-chips" aria-label={`Formas de ${verb.infinitive}`}>
        {verb.conjugations.map((item) => (
          <li key={item.pronoun} lang={lang}>
            {item.pronoun} <strong className="onb-highlight">{item.form}</strong>
          </li>
        ))}
      </ul>
      <OnboardingChat
        userId={userId}
        opener={writing.opener}
        placeholder={writing.placeholder}
        lang={lang}
        payload={{
          verbPractice: {
            verbs: [{ infinitive: verb.infinitive, translation: verb.translation, examples: verb.examples }],
          },
        }}
        onReply={onReply}
      />
    </>
  )
}

function LessonStep({ lesson, lang }) {
  return (
    <>
      <DonSays>
        <p>Agora, uma lição curta. Leia com calma: na próxima etapa você vai usar essas frases comigo.</p>
      </DonSays>
      <article className="onb-card">
        <header className="onb-card-header">
          <h2 lang={lang}>{lesson.title}</h2>
          <span className="onb-tense">{lesson.subtitle}</span>
        </header>
        <p>{lesson.intro}</p>
        <ul className="onb-examples">
          {lesson.phrases.map((phrase) => (
            <li key={phrase.text}>
              <span lang={lang}>{phrase.text}</span>
              <small>{phrase.translation}</small>
            </li>
          ))}
        </ul>
        <p className="onb-tip">
          <strong>Dica:</strong> {lesson.tip}
        </p>
      </article>
    </>
  )
}

function ConversationStep({ content, userId, onReply }) {
  const { lesson, conversation, lang } = content
  return (
    <OnboardingChat
      userId={userId}
      opener={conversation.opener}
      lang={lang}
      mode="voice"
      payload={{ lessonPractice: { title: lesson.title, goal: lesson.goal, phrases: lesson.phrases } }}
      onReply={onReply}
    />
  )
}

export default function OnboardingPage() {
  const { userId } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const destination = safeDestination(searchParams.get('depois'))
  const content = getOnboardingContent()
  const [phase, setPhase] = useState('welcome')
  const [stepIndex, setStepIndex] = useState(0)
  const [replied, setReplied] = useState({})
  const headingRef = useRef(null)

  useEffect(() => {
    window.scrollTo({ top: 0 })
    headingRef.current?.focus()
  }, [phase, stepIndex])

  const finish = () => navigate(destination, { replace: true })
  const step = ONBOARDING_STEPS[stepIndex]
  const isLastStep = stepIndex === ONBOARDING_STEPS.length - 1
  const needsReply = STEPS_WITH_CHAT.includes(step.key) && !replied[step.key]
  const markReplied = () => setReplied((current) => ({ ...current, [step.key]: true }))
  const goNext = () => (isLastStep ? setPhase('done') : setStepIndex(stepIndex + 1))

  if (phase === 'welcome') {
    return (
      <main className="onb-page onb-centered">
        <img src={DON_IMAGE} alt="O Don, seu tutor" className="onb-don-hero" />
        <h1 ref={headingRef} tabIndex={-1} className="onb-visually-hidden">
          Primeira prática
        </h1>
        <DonSays>
          <p>Vamos fazer uma primeira prática juntos para você me conhecer?</p>
        </DonSays>
        <div className="onb-actions">
          <button type="button" className="onb-primary" onClick={() => setPhase('intro')}>
            Vamos
          </button>
          <button type="button" className="onb-link" onClick={finish}>
            Agora não
          </button>
        </div>
      </main>
    )
  }

  if (phase === 'intro') {
    return (
      <main className="onb-page">
        <h1 ref={headingRef} tabIndex={-1}>
          Como vai ser
        </h1>
        <DonSays>
          <p>Que bom! A nossa prática tem 4 etapas:</p>
          <ol className="onb-step-list">
            {ONBOARDING_STEPS.map((item) => (
              <li key={item.key}>
                <strong>{item.title}</strong>
                <small>{item.skill}</small>
              </li>
            ))}
          </ol>
          <p>
            Assim a gente pratica quase todas as habilidades que você precisa para desenvolver ou aprimorar uma nova
            língua.
          </p>
        </DonSays>
        <div className="onb-actions">
          <button type="button" className="onb-primary" onClick={() => setPhase('steps')}>
            Começar
          </button>
        </div>
      </main>
    )
  }

  if (phase === 'done') {
    return (
      <main className="onb-page onb-centered">
        <img src={DON_IMAGE} alt="O Don, seu tutor" className="onb-don-hero" />
        <h1 ref={headingRef} tabIndex={-1}>
          Bravissimo!
        </h1>
        <DonSays>
          <p>
            Você praticou vocabulário, escrita, leitura e fala na sua primeira prática. A sua rotina diária segue esse
            mesmo caminho: um pouco de cada etapa, todo dia, no seu horário.
          </p>
        </DonSays>
        <div className="onb-actions">
          <button type="button" className="onb-primary" onClick={finish}>
            {destination === FALLBACK_DESTINATION ? 'Ir para a minha rotina' : 'Continuar'}
          </button>
        </div>
      </main>
    )
  }

  return (
    <main className="onb-page">
      <header className="onb-step-header">
        <span className="onb-progress-label">
          Etapa {stepIndex + 1} de {ONBOARDING_STEPS.length} · {step.skill}
        </span>
        <div
          className="onb-progress"
          role="progressbar"
          aria-valuemin={1}
          aria-valuemax={ONBOARDING_STEPS.length}
          aria-valuenow={stepIndex + 1}
          aria-label="Progresso da prática"
        >
          <span style={{ width: `${((stepIndex + 1) / ONBOARDING_STEPS.length) * 100}%` }} />
        </div>
        <h1 ref={headingRef} tabIndex={-1}>
          {step.title}
        </h1>
      </header>

      {step.key === 'verb' && <VerbStep verb={content.verb} lang={content.lang} />}
      {step.key === 'writing' && <WritingStep content={content} userId={userId} onReply={markReplied} />}
      {step.key === 'lesson' && <LessonStep lesson={content.lesson} lang={content.lang} />}
      {step.key === 'conversation' && <ConversationStep content={content} userId={userId} onReply={markReplied} />}

      <footer className="onb-footer">
        {needsReply && <p className="onb-hint">Envie uma resposta para o Don corrigir e siga.</p>}
        <div className="onb-actions is-row">
          {stepIndex > 0 && (
            <button type="button" className="onb-secondary" onClick={() => setStepIndex(stepIndex - 1)}>
              Voltar
            </button>
          )}
          <button type="button" className="onb-primary" onClick={goNext} disabled={needsReply}>
            {isLastStep ? 'Concluir' : 'Próxima etapa'}
          </button>
        </div>
      </footer>
    </main>
  )
}
