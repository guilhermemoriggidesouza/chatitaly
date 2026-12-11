import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useDonStore } from '../stores/donStore'
import { useMessageStore } from '../stores/messageStore'
import { useRecordingStore } from '../stores/recordingStore'
import { useUserStore } from '../stores/userStore'
import { audioRecorder } from '../services/audioRecorder'
import PremiumDialog from '../components/PremiumDialog'
import PremiumRequired from '../components/PremiumRequired'
import LoadingSpinner from '../components/LoadingSpinner'
import httpClient from '../infra/httpClient'
import { useContextChatStore } from '../stores/contextChatStore'
import { useAchievementStore } from '../stores/achievementStore'
import { sentencesFor, useRoutineStore, VERB_SENTENCES_REQUIRED } from '../stores/routineStore'
import { toVerbPractice } from '../services/conversation'
import { completeRoutineNow, finishRoutineScreen, isLastRoutineScreen } from '../services/routineNavigation'
import { canSpeak, speakItalian, stopSpeaking } from '../services/speech'

const bars = [26, 60, 18, 82, 36, 94, 44, 66, 24, 88, 52, 70, 28, 78, 40, 58]

function YourTimePage() {
  const donStore = useDonStore()
  const pushUserMessage = useMessageStore((state) => state.pushUserMessage)
  const pushSystemMessage = useMessageStore((state) => state.pushSystemMessage)
  const clearMessages = useMessageStore((state) => state.clearMessages)
  const recordingRequest = useRecordingStore((state) => state.recordingRequest)
  const resetRecordingRequest = useRecordingStore((state) => state.resetRecordingRequest)
  const user = useUserStore((state) => state.user)
  const [searchParams] = useSearchParams()
  const isTextMode = searchParams.get('modo') === 'texto'
  const [isRecording, setIsRecording] = useState(false)
  const [isTranscribing, setIsTranscribing] = useState(false)
  const [savedTranscript, setSavedTranscript] = useState('')
  const [isEditing, setIsEditing] = useState(false)
  const [status, setStatus] = useState(isTextMode ? 'Escreva sua resposta em italiano.' : 'Pronto para gravar')
  const [isRequesting, setIsRequesting] = useState(false)
  const [pulseHeights, setPulseHeights] = useState(bars)
  const [lessonProgress, setLessonProgress] = useState(null)
  const [textReply, setTextReply] = useState('')
  const [isSpeaking, setIsSpeaking] = useState(false)
  const routineToday = useRoutineStore((state) => state.today)
  const verbSentences = useRoutineStore((state) => state.verbSentences)
  const routineTalkThemeId = useRoutineStore((state) => {
    const screen = state.playerOpen ? state.today?.screens?.[state.viewIndex ?? state.today?.index] : null
    return screen?.type === 'lesson' && !isTextMode ? screen.themeId : ''
  })
  const sentencesSent = routineToday?.date ? sentencesFor(verbSentences, routineToday.date) : 0
  const contextChatStore = useContextChatStore()
  const currentLessonId = contextChatStore.context.lessonId
  const navigate = useNavigate()
  const [showPremium, setShowPremium] = useState(false)
  const freeChatLocked = Boolean(user.userId) && !user.premium && !currentLessonId
  const verbPractice =
    contextChatStore.context.verbPractice ||
    (isTextMode && routineToday?.verbs?.length ? toVerbPractice(routineToday.verbs) : undefined)

  const loadLessonProgress = async (lessonId) => {
    if (!lessonId) {
      setLessonProgress(null)
      return
    }
    try {
      const response = await httpClient.getUserLessons()
      const lesson = (response.lessons || []).find((item) => item.lessonId === lessonId)
      setLessonProgress(lesson || null)
    } catch {
      // silencioso: a barra some se não conseguir carregar
    }
  }

  // Equalizador animado enquanto grava.
  useEffect(() => {
    if (!isRecording) {
      setPulseHeights(bars)
      return undefined
    }

    const interval = setInterval(() => {
      setPulseHeights((previous) =>
        previous.map((height, index) => {
          const base = bars[index] ?? 26
          const variance = Math.random() * 54 + 8
          return Math.min(120, base + variance)
        })
      )
    }, 180)

    return () => clearInterval(interval)
  }, [isRecording])

  useEffect(() => {
    loadLessonProgress(currentLessonId)
  }, [currentLessonId])

  useEffect(() => stopSpeaking, [])

  const stopListening = () => {
    stopSpeaking()
    setIsSpeaking(false)
  }

  const toggleListening = () => {
    if (isSpeaking) {
      stopListening()
      return
    }
    setIsSpeaking(true)
    speakItalian(savedTranscript, () => setIsSpeaking(false))
  }

  const startRecording = async () => {
    if (isRecording || isTranscribing) return
    stopListening()
    try {
      await audioRecorder.start()
      setIsEditing(false)
      setIsRecording(true)
      setStatus('Gravando... fale à vontade e clique em "Parar" quando terminar.')
    } catch {
      setStatus('Não foi possível acessar o microfone.')
    }
  }

  const stopRecording = async () => {
    if (!isRecording) return
    setIsRecording(false)
    setIsTranscribing(true)
    setStatus('Transcrevendo sua fala...')

    try {
      const wav = await audioRecorder.stopAsWav()
      if (!wav || !wav.size) {
        setStatus('Não gravou áudio. Tente de novo.')
        return
      }

      const lastDonMessage = [...useMessageStore.getState().messages]
        .reverse()
        .find((message) => message.role !== 'user')?.content
      const text = await httpClient.transcribeAudio(wav, lastDonMessage || '')

      if (text) {
        setSavedTranscript(text)
        setIsEditing(true)
        setStatus('Revise ou edite sua fala e clique em "Enviar resposta".')
      } else {
        setStatus('Não consegui entender o áudio. Tente gravar de novo.')
      }
    } catch (err) {
      console.error('[rec] erro ao transcrever', err)
      setStatus('Não consegui transcrever agora. Tente gravar de novo.')
    } finally {
      setIsTranscribing(false)
    }
  }

  const toggleRecording = () => {
    if (isTranscribing) return
    if (isRecording) {
      stopRecording()
    } else {
      startRecording()
    }
  }

  // Vindo do botão "Responder" do Don: já abre gravando.
  useEffect(() => {
    if (!recordingRequest.toListen && !recordingRequest.lessonId) {
      return
    }
    resetRecordingRequest()
    if (freeChatLocked || isTextMode) return
    startRecording()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recordingRequest, resetRecordingRequest])

  const sendResponse = async () => {
    const newMessage = (savedTranscript || '').trim()
    if (!newMessage) {
      setStatus('Nada para enviar.')
      return
    }

    const { messages } = useMessageStore.getState()
    const history = [
      ...messages,
      {
        role: 'user',
        content: newMessage,
      },
    ]

    stopListening()
    pushUserMessage(newMessage)

    try {
      setIsRequesting(true)
      const response = await httpClient.sendChat({
        userId: user.userId,
        lesson: contextChatStore.context.lessonTitle,
        lessonId: contextChatStore.context.lessonId,
        themeId: contextChatStore.context.themeId,
        theme: contextChatStore.context.theme,
        verbPractice,
        newMessage,
        inputMode: isTextMode ? 'text' : 'audio',
        history,
      })

      const completedLessonId =
        contextChatStore.context.lessonId || response.current?.lessonId

      const routineState = useRoutineStore.getState()
      const routineIndex = routineState.playerOpen ? routineState.viewIndex ?? routineState.today?.index : null
      const routineScreen = routineIndex == null ? null : routineState.today?.screens?.[routineIndex]
      if (
        routineScreen?.type === 'lesson' &&
        !isTextMode &&
        ['theme_completed', 'lesson_completed'].includes(response.plannerLogic)
      ) {
        routineState.markLessonTalkDone(routineState.today.date)
        clearMessages()
        try {
          await finishRoutineScreen({ index: routineIndex, navigate, user })
        } catch {
          setStatus('Lição concluída! Toque em Avançar ou Concluir na barra da rotina.')
        }
        return
      }

      // Só redireciona para a tela de lições se REALMENTE havia uma lição em
      // andamento. Sem lição (conversa livre / sem tema), segue no chat.
      if (response.plannerLogic === 'lesson_completed' && completedLessonId) {
        navigate(`/lesson-time?lessonId=${encodeURIComponent(completedLessonId)}`)
        return
      }

      const previousThemeId = contextChatStore.context.themeId

      // O back já manda o texto pronto (pergunta ou "Agora é a sua vez" no fim).
      const messageStr = response.finalResponse.response || ''
      contextChatStore.setContext({
        lessonId: response.current.lessonId,
        lessonTitle: response.current.lesson,
        themeId: response.current.themeId,
        theme: response.current.theme,
        ...(verbPractice ? { verbPractice } : {}),
      })
      if (isTextMode) {
        setTextReply(messageStr)
        if (routineToday?.date) {
          routineState.countVerbSentence(routineToday.date)
          const sent = sentencesFor(useRoutineStore.getState().verbSentences, routineToday.date)
          if (
            routineScreen?.type === 'verbs' &&
            sent >= VERB_SENTENCES_REQUIRED &&
            isLastRoutineScreen(routineState.today, routineIndex)
          ) {
            completeRoutineNow().catch(() => {})
          }
        }
      } else {
        donStore.triggerDon({
          toListen: messageStr,
          lessonId: 'mock-lesson',
          audio: response.donAudio || '',
        })
      }

      // Atualiza a barra de progresso (o backend pode ter marcado um tema como feito).
      loadLessonProgress(response.current?.lessonId || currentLessonId)

      // Tema concluído: modal de parabéns por cima do Don Italiano.
      if (
        response.plannerLogic === 'theme_completed'
      ) {
        useAchievementStore.getState().showThemeCompleted(response.current?.theme)
        clearMessages()
      }
      
      pushSystemMessage(messageStr)


      setSavedTranscript('')
      setIsEditing(false)
      setStatus('Resposta enviada')
    } catch (err) {
      if (err.code === 'premium_required') {
        useMessageStore.setState({ messages })
        setShowPremium(true)
        return
      }
      console.error(err)
      alert('Ocorreu um erro, tente novamente mais tarde')
    } finally {
      setIsRequesting(false)
    }
  }

  const blockClipboard = (event) => {
    event.preventDefault()
    setStatus('Digite sua resposta, sem colar 😉')
  }

  if (freeChatLocked) {
    return (
      <PremiumRequired
        title="A conversa livre é do Premium"
        text="No plano gratuito, você conversa só sobre o primeiro capítulo de cada nível."
      >
        <Link className="premium-required-link" to="/lesson-time">
          Ir para o primeiro capítulo
        </Link>
      </PremiumRequired>
    )
  }

  return (
    <main className="page-shell">
      {showPremium && (
        <PremiumDialog title="Continue no Premium" onClose={() => setShowPremium(false)}>
          O primeiro capítulo de cada nível é grátis. Com o Premium, você libera os outros e a conversa livre.
        </PremiumDialog>
      )}
      <div className="center-stack">
        {lessonProgress?.themesTotal > 0 && (
          <section className="lesson-themes" aria-label="Lições do capítulo">
            <div className="lesson-themes-head">
              <h2>Lições do capítulo</h2>
              <strong>
                {lessonProgress.themesDoneCount}/{lessonProgress.themesTotal} lições
              </strong>
            </div>
            <div
              className="lesson-progress-bar"
              role="progressbar"
              aria-label="Progresso nas lições do capítulo"
              aria-valuemin={0}
              aria-valuemax={lessonProgress.themesTotal}
              aria-valuenow={lessonProgress.themesDoneCount}
            >
              <div
                className="lesson-progress-fill"
                style={{ width: `${Math.round((lessonProgress.progress || 0) * 100)}%` }}
              />
            </div>
            <ol className="lesson-themes-list">
              {(lessonProgress.themes || []).map((theme, index) => {
                if (routineTalkThemeId && theme.themeId !== routineTalkThemeId) return null
                const isDone = (lessonProgress.themesDone || []).some((item) => item.themeId === theme.themeId)
                const isCurrent = theme.themeId === contextChatStore.context.themeId
                return (
                  <li
                    key={theme.themeId}
                    className={`lesson-themes-item ${isDone ? 'is-done' : ''} ${isCurrent ? 'is-current' : ''}`}
                    aria-current={isCurrent ? 'true' : undefined}
                  >
                    <span className="lesson-themes-index" aria-hidden="true">
                      {isDone ? '✓' : String(index + 1).padStart(2, '0')}
                    </span>
                    <span className="lesson-themes-title">{theme.theme}</span>
                    {isCurrent && <span className="lesson-themes-badge">Falando agora</span>}
                  </li>
                )
              })}
            </ol>
          </section>
        )}

        {!isTextMode && <div
          className={`equalizer ${isRecording ? 'is-recording is-speaking' : ''}`}
          aria-label="Equalizador de áudio"
        >
          {pulseHeights.map((height, index) => (
            <span
              key={index}
              className="bar"
              style={{ height: `${height}px` }}
            />
          ))}
        </div>}

        {isTextMode && verbPractice?.verbs?.length > 0 && (
          <section className="verb-practice" aria-label="Exemplos do verbo">
            {verbPractice.verbs.map((verb) => (
              <div key={verb.infinitive} className="verb-practice-verb">
                <h2 lang="it">{verb.infinitive}</h2>
                {verb.translation && <p className="verb-practice-translation">{verb.translation}</p>}
                <ul className="verb-practice-examples">
                  {(verb.examples || []).map((example) => (
                    <li key={example.italian}>
                      <strong lang="it">{example.italian}</strong>
                      <span>{example.portuguese}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <p className="verb-practice-turn">
              Agora é a sua vez! Monte uma frase usando o verbo{' '}
              <strong lang="it">{verbPractice.verbs.map((verb) => verb.infinitive).join(' e ')}</strong>.
            </p>
            {routineToday?.date && (
              <p className={`verb-practice-goal ${sentencesSent >= VERB_SENTENCES_REQUIRED ? 'is-done' : ''}`}>
                {sentencesSent >= VERB_SENTENCES_REQUIRED
                  ? 'Pronto! Toque em Concluir para seguir.'
                  : `Faça no mínimo ${VERB_SENTENCES_REQUIRED} interações para seguir (${sentencesSent}/${VERB_SENTENCES_REQUIRED})`}
              </p>
            )}
          </section>
        )}

        {isTextMode && textReply && (
          <section className="verb-practice-reply" aria-live="polite">
            <span>Don Italiano</span>
            <p>{textReply}</p>
          </section>
        )}

        {!isTextMode && <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          {!isRequesting && !isTextMode &&
            <button
              type="button"
              className={`record-button ${isTranscribing ? 'is-loading' : ''}`}
              onClick={toggleRecording}
              disabled={isRequesting || isTranscribing}
            >
              {isTranscribing
                ? 'Transcrevendo...'
                : isRecording
                  ? 'Parar gravação'
                  : 'Iniciar gravação'}
            </button>
          }

          {isEditing && <button
            type="button"
            className="record-button"
            onClick={sendResponse}
            disabled={isRequesting || isRecording || isTranscribing}
          >
            {isRequesting ? <LoadingSpinner size={18} /> : 'Enviar resposta'}
          </button>}
        </div>}

        {!isTextMode && donStore.toListen ? (
          <p className="don-prompt">Don Italiano: {donStore.toListen}</p>
        ) : null}

        <div className="transcript-block">
          <p className="status-text">{status}</p>
          {isTextMode ? (
            <>
            <textarea
              className="transcript-edit"
              value={savedTranscript}
              onChange={(event) => setSavedTranscript(event.target.value)}
              onPaste={blockClipboard}
              onCopy={blockClipboard}
              onCut={blockClipboard}
              onDrop={blockClipboard}
              onContextMenu={blockClipboard}
              disabled={isRequesting}
              rows={3}
              autoComplete="off"
              aria-label="Escreva sua resposta"
              placeholder="Escreva sua resposta em italiano..."
            />
            <button
              type="button"
              className="record-button"
              onClick={sendResponse}
              disabled={isRequesting || !savedTranscript.trim()}
            >
              {isRequesting ? <LoadingSpinner size={18} /> : 'Enviar texto'}
            </button>
            </>
          ) : isEditing && !isRecording && !isTranscribing ? (
            <div className="transcript-edit-wrap">
              <textarea
                className="transcript-edit"
                value={savedTranscript}
                onChange={(event) => setSavedTranscript(event.target.value)}
                disabled={isRequesting}
                rows={3}
                aria-label="Edite sua fala antes de enviar"
                placeholder="Edite sua fala antes de enviar..."
              />
              {canSpeak() && (
                <button
                  type="button"
                  className={`transcript-listen ${isSpeaking ? 'is-speaking' : ''}`}
                  onClick={toggleListening}
                  disabled={isRequesting || !savedTranscript.trim()}
                  aria-label={isSpeaking ? 'Parar a pronúncia' : 'Ouvir a pronúncia em italiano'}
                  title={isSpeaking ? 'Parar' : 'Ouvir a pronúncia'}
                >
                  <span aria-hidden="true">{isSpeaking ? '■' : '🔊'}</span>
                </button>
              )}
            </div>
          ) : isTranscribing ? (
            <p className="transcript-text"><LoadingSpinner size={18} /> Transcrevendo...</p>
          ) : (
            <p className="transcript-text">Sua fala aparecerá aqui...</p>
          )}
        </div>
        {!isTextMode && (
          <div className="pep-talk">
            <h2>Não tenha medo de errar, tenha medo de nunca tentar!</h2>
            <p>
              Tente formular a frase o mais complexa possível, não tenha medo dos erros, o Don está aqui
              para ajudá-lo, os erros são parte do aprendizado.
            </p>
          </div>
        )}
      </div>
    </main>
  )
}

export default YourTimePage
