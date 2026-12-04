import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDonStore } from '../stores/donStore'
import { useMessageStore } from '../stores/messageStore'
import { useRecordingStore } from '../stores/recordingStore'
import { useUserStore } from '../stores/userStore'
import { audioRecorder } from '../services/audioRecorder'
import PremiumDialog from '../components/PremiumDialog'
import LoadingSpinner from '../components/LoadingSpinner'
import httpClient from '../infra/httpClient'
import { useContextChatStore } from '../stores/contextChatStore'
import { useAchievementStore } from '../stores/achievementStore'

const bars = [26, 60, 18, 82, 36, 94, 44, 66, 24, 88, 52, 70, 28, 78, 40, 58]

const MIN_WORDS = 5

const countWords = (text) => (text || '').trim().split(/\s+/).filter(Boolean).length

function YourTimePage() {
  const donStore = useDonStore()
  const pushUserMessage = useMessageStore((state) => state.pushUserMessage)
  const pushSystemMessage = useMessageStore((state) => state.pushSystemMessage)
  const clearMessages = useMessageStore((state) => state.clearMessages)
  const recordingRequest = useRecordingStore((state) => state.recordingRequest)
  const resetRecordingRequest = useRecordingStore((state) => state.resetRecordingRequest)
  const user = useUserStore((state) => state.user)
  const [isRecording, setIsRecording] = useState(false)
  const [isTranscribing, setIsTranscribing] = useState(false)
  const [savedTranscript, setSavedTranscript] = useState('')
  const [isEditing, setIsEditing] = useState(false)
  const [status, setStatus] = useState('Pronto para gravar')
  const [isRequesting, setIsRequesting] = useState(false)
  const [pulseHeights, setPulseHeights] = useState(bars)
  const [themesData, setThemesData] = useState(null)
  const [selectedLevel, setSelectedLevel] = useState(null)
  const [startingThemeId, setStartingThemeId] = useState(null)
  const contextChatStore = useContextChatStore()
  const currentLessonId = contextChatStore.context.lessonId
  const activeConversationThemeId =
    contextChatStore.context.themeKind === 'conversation' ? contextChatStore.context.themeId : undefined
  const [showThemeList, setShowThemeList] = useState(!activeConversationThemeId)
  const navigate = useNavigate()
  const [showPremium, setShowPremium] = useState(false)
  const freeChatLocked =
    Boolean(user.userId) && !user.premium && !currentLessonId && !activeConversationThemeId

  const loadThemes = async (level) => {
    try {
      const response = await httpClient.getConversationThemes(level)
      setThemesData(response)
      setSelectedLevel(response.level)
    } catch {
      setThemesData(null)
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
    if (!user.userId) return
    loadThemes(selectedLevel || undefined)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.userId])

  const changeLevel = (level) => {
    if (level === selectedLevel) return
    setSelectedLevel(level)
    loadThemes(level)
  }

  const startTheme = async (theme) => {
    if (theme.locked) {
      setShowPremium(true)
      return
    }
    const newMessage = `Parliamo del tema: ${theme.titleIt}.`
    try {
      setStartingThemeId(theme.themeId)
      clearMessages()
      pushUserMessage(newMessage)
      const response = await httpClient.sendChat({
        userId: user.userId,
        level: theme.level,
        themeId: theme.themeId,
        theme: theme.title,
        themeKind: 'conversation',
        newMessage,
        history: [{ role: 'user', content: newMessage }],
      })
      const messageStr = response.finalResponse?.response || ''
      contextChatStore.setContext({
        lessonId: undefined,
        lessonTitle: undefined,
        themeId: theme.themeId,
        theme: theme.title,
        themeKind: 'conversation',
      })
      clearMessages()
      pushSystemMessage(messageStr)
      donStore.triggerDon({
        toListen: messageStr,
        lessonId: theme.themeId,
        audio: response.donAudio || '',
      })
      setShowThemeList(false)
      setSavedTranscript('')
      setIsEditing(false)
      setStatus('Pronto para gravar')
    } catch (err) {
      clearMessages()
      if (err.code === 'premium_required') {
        setShowPremium(true)
        return
      }
      console.error(err)
      alert('Ocorreu um erro, tente novamente mais tarde')
    } finally {
      setStartingThemeId(null)
    }
  }

  const startRecording = async () => {
    if (isRecording || isTranscribing) return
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
    if (freeChatLocked) return
    startRecording()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recordingRequest, resetRecordingRequest])

  const sendResponse = async () => {
    const newMessage = (savedTranscript || '').trim()
    if (!newMessage) {
      setStatus('Nada para enviar.')
      return
    }

    const words = countWords(newMessage)
    if (words < MIN_WORDS) {
      setStatus(`Formule uma frase maior: mínimo de ${MIN_WORDS} palavras (você tem ${words}).`)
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

    pushUserMessage(newMessage)

    try {
      setIsRequesting(true)
      const response = await httpClient.sendChat({
        userId: user.userId,
        lesson: contextChatStore.context.lessonTitle,
        lessonId: contextChatStore.context.lessonId,
        themeId: contextChatStore.context.themeId,
        theme: contextChatStore.context.theme,
        themeKind: contextChatStore.context.themeKind,
        newMessage,
        inputMode: 'audio',
        history,
      })

      const completedLessonId =
        contextChatStore.context.lessonId || response.current?.lessonId

      // Só redireciona para a tela de lições se REALMENTE havia uma lição em
      // andamento. Sem lição (conversa livre / sem tema), segue no chat.
      if (response.plannerLogic === 'lesson_completed' && completedLessonId) {
        navigate(`/lesson-time?lessonId=${encodeURIComponent(completedLessonId)}`)
        return
      }

      // O back já manda o texto pronto (pergunta ou "Agora é a sua vez" no fim).
      const messageStr = response.finalResponse.response || ''
      donStore.triggerDon({
        toListen: messageStr,
        lessonId: 'mock-lesson',
        audio: response.donAudio || '',
      })

      if (response.plannerLogic === 'conversation_theme_completed') {
        useAchievementStore.getState().showConversationThemeCompleted(contextChatStore.context.theme)
        contextChatStore.setContext({
          lessonId: undefined,
          lessonTitle: undefined,
          themeId: undefined,
          theme: undefined,
          themeKind: undefined,
        })
        clearMessages()
        pushSystemMessage(messageStr)
        setShowThemeList(true)
        loadThemes(selectedLevel || undefined)
        setSavedTranscript('')
        setIsEditing(false)
        setStatus('Tema concluído! Escolha o próximo.')
        return
      }

      contextChatStore.setContext({
        lessonId: response.current.lessonId,
        lessonTitle: response.current.lesson,
        themeId: response.current.themeId,
        theme: response.current.theme,
        themeKind: contextChatStore.context.themeKind,
      })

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

  const wordCount = countWords(savedTranscript)
  const meetsMinWords = wordCount >= MIN_WORDS

  const premiumDialog = showPremium && (
    <PremiumDialog title="Continue no Premium" onClose={() => setShowPremium(false)}>
      O primeiro tema de cada nível é grátis. Com o Premium, você libera todos os temas e a conversa livre.
    </PremiumDialog>
  )

  const themesPanel = themesData && (
    <section className="conversation-themes" aria-label="Temas de conversa">
      <div className="conversation-themes-head">
        <h2>Temas de conversa</h2>
        {activeConversationThemeId && (
          <button
            type="button"
            className="conversation-themes-toggle"
            onClick={() => setShowThemeList((visible) => !visible)}
            aria-expanded={showThemeList}
          >
            {showThemeList ? 'Esconder temas' : 'Trocar tema'}
          </button>
        )}
      </div>

      <div className="conversation-themes-progress">
        <div
          className="lesson-progress-bar"
          role="progressbar"
          aria-label={`Progresso nos temas do ${themesData.level}`}
          aria-valuemin={0}
          aria-valuemax={themesData.total}
          aria-valuenow={themesData.doneCount}
        >
          <div
            className="lesson-progress-fill"
            style={{ width: `${Math.round((themesData.progress || 0) * 100)}%` }}
          />
        </div>
        <strong>
          {themesData.doneCount}/{themesData.total} temas do {themesData.level}
        </strong>
      </div>

      {showThemeList && (
        <>
          <div className="conversation-levels" role="group" aria-label="Nível">
            {(themesData.levels || []).map((level) => (
              <button
                key={level}
                type="button"
                className={`conversation-level ${level === themesData.level ? 'is-active' : ''}`}
                aria-pressed={level === themesData.level}
                onClick={() => changeLevel(level)}
              >
                {level}
              </button>
            ))}
          </div>

          <ul className="conversation-theme-list">
            {(themesData.themes || []).map((theme) => (
              <li key={theme.themeId}>
                <button
                  type="button"
                  className={`conversation-theme ${theme.themeId === activeConversationThemeId ? 'is-active' : ''} ${theme.done ? 'is-done' : ''} ${theme.locked ? 'is-locked' : ''}`}
                  onClick={() => startTheme(theme)}
                  disabled={Boolean(startingThemeId)}
                  aria-label={`${theme.title}${theme.done ? ', concluído' : ''}${theme.locked ? ', Premium' : ''}`}
                >
                  <span className="conversation-theme-index" aria-hidden="true">
                    {theme.done ? '✓' : String(theme.order).padStart(2, '0')}
                  </span>
                  <span className="conversation-theme-title">
                    {theme.title}
                    <small>{theme.titleIt}</small>
                  </span>
                  {theme.locked && <span className="conversation-theme-badge">Premium</span>}
                  {startingThemeId === theme.themeId && <LoadingSpinner size={18} />}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )

  if (freeChatLocked) {
    return (
      <main className="page-shell">
        {premiumDialog}
        <div className="center-stack">
          {themesPanel}
          <p className="conversation-themes-note">
            No plano gratuito, você conversa sobre o primeiro tema de cada nível. Escolha um tema para começar.
          </p>
        </div>
      </main>
    )
  }

  return (
    <main className="page-shell">
      {premiumDialog}
      <div className="center-stack">
        {themesPanel}

        {(contextChatStore.context.lessonTitle || contextChatStore.context.theme) && (
          <aside className="learning-context" aria-label="Contexto da conversa">
            {contextChatStore.context.lessonTitle && (
              <div>
                <span>Lição</span>
                <strong>{contextChatStore.context.lessonTitle}</strong>
              </div>
            )}
            {contextChatStore.context.theme && (
              <div>
                <span>Tema</span>
                <strong>{contextChatStore.context.theme}</strong>
              </div>
            )}
          </aside>
        )}

        <div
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
        </div>

        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          {!isRequesting &&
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
            disabled={isRequesting || isRecording || isTranscribing || !meetsMinWords}
          >
            {isRequesting ? <LoadingSpinner size={18} /> : 'Enviar resposta'}
          </button>}
        </div>

        {donStore.toListen ? (
          <p className="don-prompt">Don Italiano: {donStore.toListen}</p>
        ) : null}

        <div className="transcript-block">
          <p className="status-text">{status}</p>
          {isEditing && !isRecording && !isTranscribing ? (
            <>
              <textarea
                className="transcript-edit"
                value={savedTranscript}
                onChange={(event) => setSavedTranscript(event.target.value)}
                disabled={isRequesting}
                rows={3}
                aria-label="Edite sua fala antes de enviar"
                placeholder="Edite sua fala antes de enviar..."
              />
              <p className={`transcript-hint ${meetsMinWords ? '' : 'is-short'}`}>
                {meetsMinWords
                  ? `${wordCount} palavras — pode enviar.`
                  : `Frase de no mínimo ${MIN_WORDS} palavras (você tem ${wordCount}). Capriche, sem medo dos erros.`}
              </p>
            </>
          ) : isTranscribing ? (
            <p className="transcript-text"><LoadingSpinner size={18} /> Transcrevendo...</p>
          ) : (
            <p className="transcript-text">Sua fala aparecerá aqui...</p>
          )}
        </div>
        <div className="pep-talk">
          <h2>Não tenha medo de errar, tenha medo de nunca tentar!</h2>
          <p>
            Tente formular a frase o mais complexa possível, não tenha medo dos erros, o Don está aqui
            para ajudá-lo, os erros são parte do aprendizado.
          </p>
        </div>
      </div>
    </main>
  )
}

export default YourTimePage
