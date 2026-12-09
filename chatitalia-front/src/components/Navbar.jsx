import { useEffect, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { useUserStore } from '../stores/userStore'
import { COMPANY } from '../data/company'
import ProfileMenu from './ProfileMenu'

const NAV_LINKS = [
  { to: '/rotina', label: 'Rotina', premium: true },
  { to: '/lesson-time', label: 'Capítulos' },
  { to: '/your-time', label: 'Seu momento' },
  { to: '/verbs', label: 'Verbos', premium: true },
]

// Cadeado ao lado dos recursos de assinante, pra quem ainda não assina.
function LockIcon() {
  return (
    <svg className="navbar-lock" viewBox="0 0 24 24" width="14" height="14" role="img" aria-label="Só para assinantes">
      <rect x="5" y="11" width="14" height="9" rx="2" fill="currentColor" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

function Navbar() {
  const [isOpen, setIsOpen] = useState(false)
  const isPremium = useUserStore((state) => state.user.premium)

  const closeMenu = () => setIsOpen(false)

  // Trava o scroll do body enquanto o drawer mobile estiver aberto.
  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [isOpen])

  return (
    <>
      <header className="navbar">
        <div className="navbar-inner">
          <NavLink to="/rotina" className="navbar-brand" onClick={closeMenu}>
            <img className="navbar-logo" src="/logo-yourlessonia.webp" alt="" aria-hidden="true" />
            <span>{COMPANY.brand}</span>
          </NavLink>

          <nav className="navbar-links" aria-label="Navegação principal">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) => `navbar-link ${isActive ? 'is-active' : ''}`}
              >
                {link.label}
                {link.premium && !isPremium && <LockIcon />}
              </NavLink>
            ))}
          </nav>

          <div className="navbar-actions">
            <ProfileMenu onOpen={closeMenu} />
            <button
              type="button"
              className="navbar-toggle"
              aria-label={isOpen ? 'Fechar menu' : 'Abrir menu'}
              aria-expanded={isOpen}
              onClick={() => setIsOpen((open) => !open)}
            >
              <span className={`navbar-toggle-bar ${isOpen ? 'is-open' : ''}`} />
              <span className={`navbar-toggle-bar ${isOpen ? 'is-open' : ''}`} />
              <span className={`navbar-toggle-bar ${isOpen ? 'is-open' : ''}`} />
            </button>
          </div>
        </div>

        <div className={`navbar-drawer ${isOpen ? 'is-open' : ''}`}>
          <nav className="navbar-drawer-links" aria-label="Navegação móvel">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                onClick={closeMenu}
                className={({ isActive }) => `navbar-drawer-link ${isActive ? 'is-active' : ''}`}
              >
                {link.label}
                {link.premium && !isPremium && <LockIcon />}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      {isOpen && (
        <button
          type="button"
          className="navbar-backdrop"
          aria-label="Fechar menu"
          onClick={closeMenu}
        />
      )}
    </>
  )
}

export default Navbar
