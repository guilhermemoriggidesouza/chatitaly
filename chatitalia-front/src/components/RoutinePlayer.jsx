import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { advanceRoutine, completeRoutine, getRoutineStatus } from '../infra/httpClient'
import { readOpenRoutineDate, sentencesFor, useRoutineStore, VERB_SENTENCES_REQUIRED } from '../stores/routineStore'
import { useUserStore } from '../stores/userStore'
import { currentPlayableIndex, playableIndexes, ROUTINE_MEDALS, ROUTINE_TABS, routineTabFor, screenInfo } from '../services/routine'
import { goToRoutineScreen } from '../services/routineNavigation'
import LoadingSpinner from './LoadingSpinner'

const CONFETTI = Array.from({ length: 36 }, (_, index) => ({
  '--i': index,
  '--x': `${(index * 37) % 100}%`,
  '--d': `${((index * 53) % 36) * 0.06}s`,
  '--t': `${2.2 + (index % 5) * 0.3}s`,
}))

function RoutineCelebration() {
  const celebration = useRoutineStore((state) => state.celebration)
  const clearCelebration = useRoutineStore((state) => state.clearCelebration)
  const dialogRef = useRef(null)
  const navigate = useNavigate()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (celebration && !dialog.open) dialog.showModal()
    if (!celebration && dialog.open) dialog.close()
  }, [celebration])

  const close = () => {
    clearCelebration()
    navigate('/rotina')
  }

  const medal = celebration?.newMedal ? ROUTINE_MEDALS[celebration.newMedal] : null
  const streak = celebration?.streak ?? 0

  return (
    <dialog
      ref={dialogRef}
      className="routine-celebration"
      aria-labelledby="routine-celebration-title"
      onCancel={(event) => {
        event.preventDefault()
        close()
      }}
    >
      {celebration && (
        <div className="routine-confetti" aria-hidden="true">
          {CONFETTI.map((style) => (
            <span key={style['--i']} style={style} />
          ))}
        </div>
      )}
      <div className="routine-celebration-content">
        <img className="routine-celebration-don" src="/don-italiano.webp" alt="" aria-hidden="true" />
        <h2 id="routine-celebration-title">Bravissimo! Rotina concluída</h2>
        <p className="routine-celebration-streak">
          <span aria-hidden="true">🔥</span> {streak} {streak === 1 ? 'dia seguido' : 'dias seguidos'}
        </p>
        {medal ? (
          <p className="routine-celebration-medal">
            <span aria-hidden="true">{medal.icon}</span> Nova medalha: {medal.title}
          </p>
        ) : (
          <p>Volte amanhã para manter a sua sequência.</p>
        )}
        <button type="button" className="routine-primary" onClick={close}>
          Ver minha rotina
        </button>
      </div>
    </dialog>
  )
}

function RoutinePlayer() {
  const navigate = useNavigate()
  const location = useLocation()
  const user = useUserStore((state) => state.user)
  const today = useRoutineStore((state) => state.today)
  const playerOpen = useRoutineStore((state) => state.playerOpen)
  const verbSentences = useRoutineStore((state) => state.verbSentences)
  const lessonTalkDate = useRoutineStore((state) => state.lessonTalkDate)
  const viewIndex = useRoutineStore((state) => state.viewIndex)
  const barRef = useRef(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!user.premium) return
    const openDate = readOpenRoutineDate()
    if (!openDate) return
    let cancelled = false
    getRoutineStatus()
      .then((data) => {
        if (cancelled) return
        const store = useRoutineStore.getState()
        store.setStatus(data)
        if (data.today?.date === openDate && !data.today.completedAt) store.openPlayer(data.today)
        else store.closePlayer()
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [user.premium])

  useEffect(() => {
    if (!playerOpen) return undefined
    const root = document.documentElement
    const bar = barRef.current
    const update = () => root.style.setProperty('--routine-player-space', `${bar?.offsetHeight || 0}px`)
    update()
    document.body.classList.add('has-routine-player')
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null
    if (observer && bar) observer.observe(bar)
    return () => {
      observer?.disconnect()
      document.body.classList.remove('has-routine-player')
      root.style.removeProperty('--routine-player-space')
    }
  }, [playerOpen])

  const run = async (task) => {
    setBusy(true)
    setError('')
    try {
      await task()
    } catch (taskError) {
      setError(taskError.message || 'Algo deu errado. Tente de novo.')
    } finally {
      setBusy(false)
    }
  }

  if (!playerOpen || !today) return <RoutineCelebration />

  const indexes = playableIndexes(today)
  const reached = currentPlayableIndex(today)
  const current = indexes.includes(viewIndex) && viewIndex < reached ? viewIndex : reached
  const atFrontier = current === reached
  const position = indexes.indexOf(current) + 1
  const nextIndex = indexes.find((index) => index > current)
  const isLast = nextIndex === undefined
  const previousIndex = [...indexes].reverse().find((index) => index < current)
  const screenType = today.screens[current]?.type
  const info = screenInfo(today.screens[current])
  const tabs = ROUTINE_TABS[screenType] ?? []
  const activeTab = routineTabFor(location)
  const sentencesSent = sentencesFor(verbSentences, today.date)
  const needsSentences = atFrontier && screenType === 'verbs' && sentencesSent < VERB_SENTENCES_REQUIRED
  const needsLessonTalk = atFrontier && screenType === 'lesson' && lessonTalkDate !== today.date

  const handleTab = (tab) =>
    run(async () => {
      if (tab === activeTab) return
      await goToRoutineScreen({ plan: today, index: current, navigate, user, tab })
    })

  const handleBack = () =>
    run(async () => {
      if (previousIndex === undefined) return
      useRoutineStore.getState().setViewIndex(previousIndex)
      await goToRoutineScreen({ plan: today, index: previousIndex, navigate, user })
    })

  const handleNext = () =>
    run(async () => {
      const store = useRoutineStore.getState()
      if (isLast) {
        const data = await completeRoutine()
        store.setStatus({ today: data.today, scoreboard: data.scoreboard })
        store.closePlayer()
        store.celebrate({ streak: data.scoreboard?.streak ?? 0, newMedal: data.newMedal })
        return
      }
      if (nextIndex <= reached) {
        store.setViewIndex(nextIndex === reached ? null : nextIndex)
        await goToRoutineScreen({ plan: today, index: nextIndex, navigate, user })
        return
      }
      const data = await advanceRoutine(nextIndex)
      store.setStatus({ today: data.today })
      store.setViewIndex(null)
      await goToRoutineScreen({ plan: data.today, index: nextIndex, navigate, user })
    })

  return (
    <>
      <RoutineCelebration />
      <section className="routine-player" ref={barRef} aria-label="Rotina em andamento">
        {tabs.length > 0 && (
          <div className="routine-tabs routine-player-tabs" role="tablist" aria-label={info.title}>
            {tabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.key}
                className={`routine-tab ${activeTab === tab.key ? 'is-active' : ''}`}
                onClick={() => handleTab(tab.key)}
                disabled={busy}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}
        <div className="routine-player-inner">
          <div className="routine-player-info">
            <span className="routine-player-step">{info.title}</span>
            <strong className="routine-player-detail" lang="it">
              {info.detail}
            </strong>
            <div className="routine-player-progress">
              <div
                className="routine-player-bar"
                role="progressbar"
                aria-label="Progresso da rotina"
                aria-valuemin={0}
                aria-valuemax={indexes.length}
                aria-valuenow={position}
              >
                <span style={{ width: `${indexes.length ? (position / indexes.length) * 100 : 0}%` }} />
              </div>
              <small>
                {position} de {indexes.length}
              </small>
            </div>
            {needsSentences && (
              <small className="routine-player-hint">
                Na aba Digitação, faça no mínimo {VERB_SENTENCES_REQUIRED} interações para seguir ({sentencesSent}/{VERB_SENTENCES_REQUIRED})
              </small>
            )}
            {needsLessonTalk && (
              <small className="routine-player-hint">Na aba Fala, converse com o Don até concluir a lição para seguir</small>
            )}
            {error && (
              <small className="routine-player-error" role="alert">
                {error}
              </small>
            )}
          </div>
          <button
            type="button"
            className="routine-player-close routine-player-back"
            onClick={handleBack}
            aria-label="Voltar para a etapa anterior"
            disabled={busy || previousIndex === undefined}
          >
            ‹
          </button>
          <button type="button" className="routine-player-next" onClick={handleNext} disabled={busy || needsSentences || needsLessonTalk}>
            {busy ? <LoadingSpinner size={18} color="currentColor" /> : isLast ? 'Concluir' : 'Avançar'}
          </button>
          <button
            type="button"
            className="routine-player-close"
            onClick={() => {
              useRoutineStore.getState().closePlayer()
              navigate('/rotina')
            }}
            aria-label="Sair da rotina"
            disabled={busy}
          >
            ✕
          </button>
        </div>
      </section>
    </>
  )
}

export default RoutinePlayer
