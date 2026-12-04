import { useEffect, useRef } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import LoadingSpinner from './LoadingSpinner'

function LessonSummaryModal({ open, title, content, loading, onClose }) {
  const dialogRef = useRef(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={dialogRef}
      className="tense-guide lesson-summary"
      aria-labelledby="lesson-summary-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose()
      }}
    >
      <div className="tense-guide-content">
        <header className="tense-guide-header">
          <h2 id="lesson-summary-title">Resumo do capítulo: {title}</h2>
          <button type="button" className="tense-guide-close" aria-label="Fechar" onClick={onClose}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </header>

        <div className="tense-guide-body markdown-lesson lesson-summary-body">
          {content ? (
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
          ) : loading ? (
            <p className="lesson-pending lesson-loading">
              <LoadingSpinner size={18} color="currentColor" />
              Carregando o capítulo...
            </p>
          ) : (
            <p className="lesson-pending">Este capítulo ainda está sendo preparado.</p>
          )}
        </div>
      </div>
    </dialog>
  )
}

export default LessonSummaryModal
