import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useUserStore } from '../stores/userStore'
import { enablePush, isIos, isPushSupported, isStandalone, pushPermission, syncPushSubscription } from '../services/push'

const HIDDEN_ON = ['/plans', '/enable-premium', '/don-no-whatsapp', '/onboarding']
const DISMISSED_AT_KEY = 'push-invite-dismissed-at'
const HIDE_FOR_MS = 7 * 24 * 60 * 60 * 1000

const wasDismissed = () => {
  try {
    const dismissedAt = Number(localStorage.getItem(DISMISSED_AT_KEY))
    return Boolean(dismissedAt) && Date.now() - dismissedAt < HIDE_FOR_MS
  } catch {
    return false
  }
}

const inviteMode = () => {
  if (isPushSupported()) return pushPermission() === 'default' ? 'enable' : null
  if (isIos() && !isStandalone()) return 'install'
  return null
}

function PushInvite({ children }) {
  const user = useUserStore((state) => state.user)
  const location = useLocation()
  const dialogRef = useRef(null)
  const [dismissed, setDismissed] = useState(wasDismissed)
  const [mode] = useState(inviteMode)
  const [isEnabling, setIsEnabling] = useState(false)
  const [error, setError] = useState('')

  const shouldShow =
    Boolean(user?.userId) && user.tutorialSeen && Boolean(mode) && !dismissed && !HIDDEN_ON.includes(location.pathname)

  useEffect(() => {
    if (user?.userId) syncPushSubscription()
  }, [user?.userId])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (shouldShow && !dialog.open) dialog.showModal()
    if (!shouldShow && dialog.open) dialog.close()
  }, [shouldShow])

  const dismiss = () => {
    setDismissed(true)
    try {
      localStorage.setItem(DISMISSED_AT_KEY, String(Date.now()))
    } catch {
      setError('')
    }
  }

  const activate = async () => {
    setIsEnabling(true)
    setError('')
    try {
      await enablePush()
      dismiss()
    } catch (enableError) {
      setError(enableError.message || 'Não foi possível ativar as notificações.')
    } finally {
      setIsEnabling(false)
    }
  }

  return (
    <>
      {children}

      <dialog
        ref={dialogRef}
        className="wa-invite"
        aria-labelledby="push-invite-title"
        onClose={dismiss}
        onClick={(event) => {
          if (event.target === dialogRef.current) dismiss()
        }}
      >
        <div className="wa-invite-content">
          <img className="push-invite-don" src="/don-italiano.webp" alt="" aria-hidden="true" />
          <span className="wa-invite-badge">Lembrete do Don</span>
          <h2 id="push-invite-title">Quer que o Don te avise?</h2>
          {mode === 'install' ? (
            <p>
              Se você ficar 15 dias sem estudar, o Don te manda um lembrete no celular. No iPhone, primeiro adicione o
              Don à tela de início: toque em <strong>Compartilhar</strong> e depois em{' '}
              <strong>Adicionar à Tela de Início</strong>. Abra o Don por lá e ative as notificações.
            </p>
          ) : (
            <p>
              Ative as notificações e, se você ficar 15 dias sem estudar, o Don te manda um lembrete no celular para
              você voltar às lições. Só isso, sem spam.
            </p>
          )}
          {error && <p className="push-invite-error">{error}</p>}
          <div className="wa-invite-actions">
            {mode === 'install' ? (
              <button type="button" className="wa-invite-primary" onClick={dismiss}>
                Entendi
              </button>
            ) : (
              <>
                <button type="button" className="wa-invite-primary" onClick={activate} disabled={isEnabling}>
                  {isEnabling ? 'Ativando...' : 'Ativar notificações'}
                </button>
                <button type="button" className="wa-invite-secondary" onClick={dismiss}>
                  Agora não
                </button>
              </>
            )}
          </div>
        </div>
      </dialog>
    </>
  )
}

export default PushInvite
