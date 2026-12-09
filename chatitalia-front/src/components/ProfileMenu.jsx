import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useClerk, useUser } from '@clerk/react'
import { getBooks, switchUserBook } from '../infra/httpClient'
import { useUserStore } from '../stores/userStore'

const initialsFor = (account) => {
  const name = account?.fullName || [account?.firstName, account?.lastName].filter(Boolean).join(' ')
  const words = (name || '').trim().split(/\s+/).filter(Boolean)
  if (words.length > 1) return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase()
  const base = words[0] || account?.primaryEmailAddress?.emailAddress || ''
  return base.slice(0, 2).toUpperCase()
}

function ProfileAvatar({ account, size = 'small' }) {
  return (
    <span className={`profile-avatar is-${size}`} aria-hidden="true">
      {account?.hasImage ? <img src={account.imageUrl} alt="" /> : initialsFor(account)}
    </span>
  )
}

function ProfileMenu({ onOpen }) {
  const { user: account } = useUser()
  const { signOut } = useClerk()
  const user = useUserStore((state) => state.user)
  const setBookId = useUserStore((state) => state.setBookId)
  const dialogRef = useRef(null)
  const [open, setOpen] = useState(false)
  const [books, setBooks] = useState([])
  const [switchingBookId, setSwitchingBookId] = useState(null)
  const [feedback, setFeedback] = useState(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  useEffect(() => {
    if (!open || !user.userId) return undefined
    let cancelled = false
    getBooks()
      .then((data) => {
        if (!cancelled) setBooks(data.books || [])
      })
      .catch(() => {
        if (!cancelled) setBooks([])
      })
    return () => {
      cancelled = true
    }
  }, [open, user.userId])

  const openMenu = () => {
    onOpen?.()
    setFeedback(null)
    setOpen(true)
  }

  const closeMenu = () => setOpen(false)

  const switchBook = async (book) => {
    if (!user.userId || switchingBookId || book.bookId === user.bookId) return
    setSwitchingBookId(book.bookId)
    setFeedback(null)
    try {
      await switchUserBook(user.userId, book.bookId)
      setBookId(book.bookId)
      setFeedback({ type: 'success', text: `Nível trocado para ${book.label}. O progresso de cada nível fica salvo.` })
    } catch (switchError) {
      setFeedback({ type: 'error', text: switchError.message || 'Não foi possível trocar de nível.' })
    } finally {
      setSwitchingBookId(null)
    }
  }

  const email = account?.primaryEmailAddress?.emailAddress || ''
  const name = account?.fullName || account?.firstName || email

  return (
    <>
      <button type="button" className="navbar-profile" onClick={openMenu} aria-label="Abrir o seu perfil">
        <ProfileAvatar account={account} />
      </button>

      <dialog
        ref={dialogRef}
        className="wa-invite profile-dialog"
        aria-labelledby="profile-dialog-title"
        onCancel={(event) => {
          event.preventDefault()
          closeMenu()
        }}
        onClick={(event) => {
          if (event.target === dialogRef.current) closeMenu()
        }}
      >
        {open && (
          <div className="profile-content">
            <header className="profile-header">
              <ProfileAvatar account={account} size="large" />
              <div className="profile-identity">
                <h2 id="profile-dialog-title">{name}</h2>
                {email && email !== name && <p>{email}</p>}
              </div>
            </header>

            <section className="profile-section" aria-labelledby="profile-level-title">
              <h3 id="profile-level-title">Nível</h3>
              <p>Pode trocar quando quiser: o progresso de cada nível fica salvo.</p>
              <div className="profile-levels" role="group" aria-label="Escolher o nível">
                {books.map((book) => {
                  const isCurrent = book.bookId === user.bookId
                  return (
                    <button
                      type="button"
                      key={book.bookId}
                      className={`profile-level ${isCurrent ? 'is-active' : ''}`}
                      onClick={() => switchBook(book)}
                      disabled={isCurrent || Boolean(switchingBookId)}
                      aria-pressed={isCurrent}
                    >
                      {switchingBookId === book.bookId ? 'Trocando...' : book.label}
                    </button>
                  )
                })}
              </div>
              {feedback && (
                <p className={`profile-feedback is-${feedback.type}`} role="status">
                  {feedback.text}
                </p>
              )}
            </section>

            <div className="profile-actions">
              {user.premium && (
                <Link className="profile-action" to="/cancel-subscription" onClick={closeMenu}>
                  Cancelar assinatura
                </Link>
              )}
              <button
                type="button"
                className="profile-action"
                onClick={() => {
                  closeMenu()
                  signOut()
                }}
              >
                Sair
              </button>
              <button type="button" className="profile-close" onClick={closeMenu}>
                Fechar
              </button>
            </div>
          </div>
        )}
      </dialog>
    </>
  )
}

export default ProfileMenu
