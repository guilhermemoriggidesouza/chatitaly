import { AnimatePresence, motion } from 'motion/react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useEffect, useRef, useState } from 'react'
import { voiceService } from '../services/voiceService'
import { isTranslatorSupported, translateToPtBr } from '../services/translator'
import { useDonStore } from '../stores/donStore'
import { useRecordingStore } from '../stores/recordingStore'
import { useAchievementStore } from '../stores/achievementStore'

const DON_IMAGE_SRC = '/don-italiano.png'

// Botão de feedback: abre o WhatsApp do responsável. Ajuste se o número mudar
// (só dígitos, com DDI — ex.: 55 = Brasil).
const FEEDBACK_WHATSAPP = '5519984544889'
const FEEDBACK_TEXT = 'Olá! Quero deixar minha opinião sobre o YourLesson IA:'
const FEEDBACK_URL = `https://wa.me/${FEEDBACK_WHATSAPP}?text=${encodeURIComponent(FEEDBACK_TEXT)}`

function DonItaliano({
  children,
}) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const isFunnel = pathname === '/' || pathname.startsWith('/comece')
  const [message, setMessage] = useState()
  const donEvent = useDonStore((state) => state.donEvent)
  const resetDonEvent = useDonStore((state) => state.resetDonEvent)
  const triggerRecording = useRecordingStore((state) => state.triggerRecording)
  const achievement = useAchievementStore((state) => state.achievement)
  const clearAchievement = useAchievementStore((state) => state.clearAchievement)
  const [isOpen, setIsOpen] = useState(false)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [audioUrl, setAudioUrl] = useState('')
  const audioElRef = useRef(null)
  const [translation, setTranslation] = useState(null)
  const [showTranslation, setShowTranslation] = useState(false)
  // 'idle' | 'loading' | 'ready' | 'error' | 'unsupported'
  const [translationState, setTranslationState] = useState('idle')
  const translatorSupported = isTranslatorSupported()

  const handleTranslate = async (event) => {
    event.stopPropagation()
    if (translationState === 'loading') return

    if (translation) {
      setShowTranslation((visible) => !visible)
      return
    }

    setTranslationState('loading')
    try {
      const translated = await translateToPtBr(message)
      if (translated) {
        setTranslation(translated)
        setShowTranslation(true)
        setTranslationState('ready')
      } else {
        setTranslationState('unsupported')
      }
    } catch {
      setTranslationState('error')
    }
  }

  const stopAudio = () => {
    voiceService.stopSpeaking()
    const el = audioElRef.current
    if (el) {
      el.pause()
      el.currentTime = 0
    }
    setIsSpeaking(false)
  }

  const closeDonModal = () => {
    setIsOpen(false)
    stopAudio()
  }

  // Se veio `audio` (TTS do servidor / Kokoro), toca o arquivo; senão usa o
  // speechSynthesis do navegador.
  const speakMessage = (text, audio) => {
    stopAudio()

    if (audio) {
      const el = new Audio(audio)
      audioElRef.current = el
      el.onplay = () => setIsSpeaking(true)
      el.onended = () => setIsSpeaking(false)
      el.onerror = () => {
        setIsSpeaking(false)
        // fallback pro TTS do navegador se o arquivo falhar
        voiceService.speakItalian(text, {
          onStart: () => setIsSpeaking(true),
          onEnd: () => setIsSpeaking(false),
          onError: () => setIsSpeaking(false),
        })
      }
      el.play().catch(() => el.onerror())
      return
    }

    voiceService.speakItalian(text, {
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
    })
  }

  useEffect(() => {
    if (!donEvent.toListen && !donEvent.lessonId) {
      return
    }

    setMessage(donEvent.toListen)
    setAudioUrl(donEvent.audio || '')
    setTranslation(null)
    setShowTranslation(false)
    setTranslationState('idle')
    setIsOpen(true)
    speakMessage(donEvent.toListen, donEvent.audio)
    resetDonEvent()
  }, [donEvent, speakMessage, resetDonEvent])

  return (
    <>
      {children}

      <AnimatePresence>
        {isOpen && (
          <motion.div
            className="don-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            onClick={closeDonModal}
          >
            <motion.div
              className="don-guide"
              initial={{ opacity: 0, y: -30 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              onClick={closeDonModal}
            >
              <button
                type="button"
                className="don-close"
                onClick={(event) => {
                  event.stopPropagation()
                  closeDonModal()
                }}
                aria-label="Fechar guia"
              >
                ×
              </button>

              <img className="don-image" src={DON_IMAGE_SRC} alt="Don Italiano" />
              <div className="don-response-actions">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.p
                    key={showTranslation ? 'pt' : 'it'}
                    className={`don-message ${showTranslation ? 'is-translation' : ''}`}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                  >
                    {showTranslation && translation ? translation : message}
                  </motion.p>
                </AnimatePresence>

                {translatorSupported && (
                  <button
                    type="button"
                    className="don-translate-button"
                    onClick={handleTranslate}
                    disabled={translationState === 'loading' || translationState === 'unsupported'}
                  >
                    {translationState === 'loading'
                      ? 'Traduzindo...'
                      : translationState === 'error'
                        ? 'Tentar traduzir de novo'
                        : translationState === 'unsupported'
                          ? 'Tradução indisponível'
                          : showTranslation
                            ? 'Ver original'
                            : 'Traduzir para PT-BR'}
                  </button>
                )}

                <button
                  type="button"
                  className="don-lesson-button"
                  onClick={(event) => {
                    event.stopPropagation()
                    triggerRecording({
                      toListen: message,
                      lessonId: donEvent.lessonId,
                    })
                    closeDonModal()
                    navigate('/your-time')
                  }}
                >
                  Responder
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {achievement && (
          <motion.div
            className="achievement-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            onClick={clearAchievement}
          >
            <motion.div
              className="achievement-card"
              initial={{ opacity: 0, y: -24, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.98 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              onClick={(event) => event.stopPropagation()}
            >
              {achievement.kind === 'conversation' ? (
                <p className="achievement-text">
                  Parabéns, você concluiu o tema <strong>{achievement.theme}</strong>!
                  Escolha o próximo tema na lista.
                </p>
              ) : (
                <p className="achievement-text">
                  Parabéns, você concluiu o tema atual!!
                  agora vamos falar de: <strong>{achievement.newTheme}</strong>
                </p>
              )}
              <button type="button" className="achievement-button" onClick={clearAchievement}>
                Continuar
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="floating-actions">
        {message && (
          <button
            type="button"
            className="floating-replay"
            onClick={() => {
              setIsOpen(true)
              speakMessage(message, audioUrl)
            }}
          >
            {isSpeaking ? 'Escutando...' : 'Escutar novamente'}
          </button>
        )}

        {!isFunnel && (
          <a
            className="floating-feedback"
            href={FEEDBACK_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            Deixar opinião
          </a>
        )}
      </div>
    </>
  )
}

export default DonItaliano
