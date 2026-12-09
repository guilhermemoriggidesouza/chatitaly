import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import LoadingSpinner from '../components/LoadingSpinner'
import PremiumRequired from '../components/PremiumRequired'
import LessonTutorial from '../components/LessonTutorial'
import RoutineSettings from '../components/RoutineSettings'
import { getRoutineStatus, markTutorialSeen, startRoutine } from '../infra/httpClient'
import { useRoutineStore } from '../stores/routineStore'
import { useUserStore } from '../stores/userStore'
import { goToRoutineScreen } from '../services/routineNavigation'
import { currentPlayableIndex, playableIndexes, ROUTINE_MEDALS, routineInProgress } from '../services/routine'

const WEEK_LABELS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']
const SETTINGS_TAB = 'configuracao'
const STATUS_RETRIES = 2

function RoutineBoard() {
  const today = useRoutineStore((state) => state.today)
  const scoreboard = useRoutineStore((state) => state.scoreboard)
  const playerOpen = useRoutineStore((state) => state.playerOpen)
  const user = useUserStore((state) => state.user)
  const navigate = useNavigate()
  const [starting, setStarting] = useState(false)
  const [error, setError] = useState('')

  const handleStart = async () => {
    setStarting(true)
    setError('')
    try {
      const data = await startRoutine()
      const store = useRoutineStore.getState()
      store.setStatus(data)
      store.openPlayer(data.today)
      await goToRoutineScreen({ plan: data.today, index: currentPlayableIndex(data.today), navigate, user })
    } catch (startError) {
      setError(startError.message)
    } finally {
      setStarting(false)
    }
  }

  const streak = scoreboard?.streak ?? 0
  const doneToday = Boolean(scoreboard?.doneToday)
  const inProgress = !doneToday && routineInProgress(today) && (today?.index ?? 0) > 0
  const indexes = playableIndexes(today)
  const position = inProgress ? indexes.indexOf(currentPlayableIndex(today)) + 1 : 0

  return (
    <div className="routine-board">
      <section className="routine-score" aria-label="Seu placar">
        <div className="routine-streak">
          <span className="routine-flame" aria-hidden="true">
            🔥
          </span>
          <div>
            <strong>{streak}</strong>
            <span>{streak === 1 ? 'dia seguido' : 'dias seguidos'}</span>
          </div>
        </div>
        <div className="routine-total">
          <strong>{scoreboard?.total ?? 0}</strong>
          <span>{scoreboard?.total === 1 ? 'rotina feita' : 'rotinas feitas'}</span>
        </div>
        <ol className="routine-week" aria-label="Esta semana">
          {(scoreboard?.week ?? []).map((day, index) => (
            <li
              key={day.date}
              className={`routine-week-day ${day.done ? 'is-done' : ''} ${day.isToday ? 'is-today' : ''}`}
              aria-label={`${WEEK_LABELS[index]}: ${day.done ? 'feita' : 'não feita'}`}
            >
              <span className="routine-week-mark" aria-hidden="true">
                {day.done ? '✓' : ''}
              </span>
              <small aria-hidden="true">{WEEK_LABELS[index]}</small>
            </li>
          ))}
        </ol>
      </section>

      <section className="routine-action">
        {doneToday ? (
          <p className="routine-done" role="status">
            <strong>Rotina de hoje concluída ✓</strong>
            <span>Volte amanhã</span>
          </p>
        ) : (
          <>
            <button type="button" className="routine-primary" onClick={handleStart} disabled={starting}>
              {starting ? (
                <LoadingSpinner size={18} color="currentColor" />
              ) : inProgress || playerOpen ? (
                'Continuar rotina'
              ) : (
                'Iniciar rotina'
              )}
            </button>
            {inProgress && (
              <small className="routine-action-note">
                Etapa {position} de {indexes.length}
              </small>
            )}
            {starting && !inProgress && (
              <small className="routine-action-note">O Don está preparando a sua rotina de hoje...</small>
            )}
          </>
        )}
        {error && (
          <p className="routine-error" role="alert">
            {error}
          </p>
        )}
      </section>

      <section className="routine-medals" aria-labelledby="routine-medals-title">
        <h2 id="routine-medals-title">Medalhas</h2>
        <ul>
          {(scoreboard?.medals ?? []).map((medal) => {
            const info = ROUTINE_MEDALS[medal.days]
            return (
              <li key={medal.days} className={`routine-medal ${medal.achieved ? 'is-achieved' : ''}`}>
                <span className="routine-medal-icon" aria-hidden="true">
                  {medal.achieved ? info?.icon : '🔒'}
                </span>
                <strong>{info?.title ?? `${medal.days} dias seguidos`}</strong>
                <small>{medal.achieved ? 'Conquistada' : 'Bloqueada'}</small>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}

export default function RoutinePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = searchParams.get('aba') === SETTINGS_TAB ? SETTINGS_TAB : 'rotina'
  const [loading, setLoading] = useState(true)
  const [locked, setLocked] = useState(false)
  const [error, setError] = useState('')
  const lock = useCallback(() => setLocked(true), [])
  const user = useUserStore((state) => state.user)
  const setTutorialSeen = useUserStore((state) => state.setTutorialSeen)
  const playerOpen = useRoutineStore((state) => state.playerOpen)
  const tutorialOpen = Boolean(user.userId && user.premium && !user.tutorialSeen && !playerOpen && !locked)

  const closeTutorial = () => {
    if (user.tutorialSeen) return
    setTutorialSeen()
    markTutorialSeen(user.userId).catch(() => {})
  }

  useEffect(() => {
    if (tab === SETTINGS_TAB) return undefined
    let cancelled = false
    const load = (attempt) =>
      getRoutineStatus().catch((loadError) => {
        if (cancelled || loadError.code === 'premium_required' || attempt >= STATUS_RETRIES) throw loadError
        return new Promise((resolve) => setTimeout(resolve, 1500)).then(() => load(attempt + 1))
      })
    load(0)
      .then((data) => {
        if (!cancelled) useRoutineStore.getState().setStatus(data)
      })
      .catch((loadError) => {
        if (cancelled) return
        if (loadError.code === 'premium_required') setLocked(true)
        else if (loadError instanceof TypeError) setError('Não foi possível carregar a sua rotina. Tente de novo em instantes.')
        else setError(loadError.message)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [tab])

  const selectTab = (next) => {
    if (next !== SETTINGS_TAB && tab === SETTINGS_TAB) {
      setLoading(true)
      setError('')
    }
    setSearchParams(next === SETTINGS_TAB ? { aba: SETTINGS_TAB } : {}, { replace: true })
  }

  if (locked) {
    return (
      <PremiumRequired
        title="Sua rotina diária é do Premium"
        text="Escolha o que praticar todo dia e receba o aviso do Don no WhatsApp ou no celular. No plano gratuito, você estuda o primeiro capítulo de cada nível."
      >
        <Link className="premium-required-link" to="/lesson-time">
          Ir para o primeiro capítulo
        </Link>
      </PremiumRequired>
    )
  }

  return (
    <main className="routine-page">
      {tutorialOpen && <LessonTutorial onClose={closeTutorial} />}
      <header className="routine-header">
        <span className="lesson-badge">Assinantes</span>
        <h1>Rotina</h1>
        <p>Um pouco de italiano todo dia, no seu horário. O Don te avisa e você segue as etapas.</p>
      </header>

      <div className="routine-tabs" role="tablist" aria-label="Rotina">
        <button
          type="button"
          role="tab"
          id="routine-tab-board"
          aria-selected={tab !== SETTINGS_TAB}
          aria-controls="routine-panel"
          className={`routine-tab ${tab !== SETTINGS_TAB ? 'is-active' : ''}`}
          onClick={() => selectTab('rotina')}
        >
          Rotina
        </button>
        <button
          type="button"
          role="tab"
          id="routine-tab-settings"
          aria-selected={tab === SETTINGS_TAB}
          aria-controls="routine-panel"
          className={`routine-tab ${tab === SETTINGS_TAB ? 'is-active' : ''}`}
          onClick={() => selectTab(SETTINGS_TAB)}
        >
          Configuração
        </button>
      </div>

      <div
        id="routine-panel"
        role="tabpanel"
        aria-labelledby={tab === SETTINGS_TAB ? 'routine-tab-settings' : 'routine-tab-board'}
      >
        {tab === SETTINGS_TAB ? (
          <RoutineSettings onLocked={lock} />
        ) : loading ? (
          <div className="routine-loading">
            <LoadingSpinner size={32} color="var(--red-vivid)" />
          </div>
        ) : error ? (
          <p className="routine-error" role="alert">
            {error}
          </p>
        ) : (
          <RoutineBoard />
        )}
      </div>
    </main>
  )
}
