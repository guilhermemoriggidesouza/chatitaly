import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import SiteFooter from './SiteFooter'
import { COMPANY } from '../data/company'

function LegalPage({ title, updated = true, children }) {
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [title])

  return (
    <div className="legal-shell">
      <header className="lp-header">
        <Link to="/" className="lp-brand">
          <img src="/logo-yourlessonia.png" alt="" aria-hidden="true" />
          <span>{COMPANY.brand}</span>
        </Link>
      </header>

      <main className="legal-page">
        <h1>{title}</h1>
        {updated && <p className="legal-updated">Última atualização: {COMPANY.lastUpdated}</p>}
        {children}
      </main>

      <SiteFooter />
    </div>
  )
}

export default LegalPage
