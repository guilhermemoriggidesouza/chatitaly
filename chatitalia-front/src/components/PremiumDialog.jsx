import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { TRIAL_DAYS } from '../data/plans'

function PremiumDialog({ title, children, onClose }) {
  const dialogRef = useRef(null)
  const navigate = useNavigate()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog.open) dialog.showModal()
  }, [])

  return (
    <dialog
      ref={dialogRef}
      className="wa-invite premium-dialog"
      aria-labelledby="premium-dialog-title"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose()
      }}
    >
      <div className="wa-invite-content">
        <span className="wa-invite-badge">{TRIAL_DAYS} dias grátis</span>
        <h2 id="premium-dialog-title">{title}</h2>
        <p>{children}</p>
        <div className="wa-invite-actions">
          <button type="button" className="wa-invite-primary" onClick={() => navigate('/plans')}>
            Testar {TRIAL_DAYS} dias grátis
          </button>
          <button type="button" className="wa-invite-secondary" onClick={onClose}>
            Agora não
          </button>
        </div>
      </div>
    </dialog>
  )
}

export default PremiumDialog
