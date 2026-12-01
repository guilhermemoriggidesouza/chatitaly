import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useUser } from '@clerk/react'
import { applyConsent, getConsent, saveConsent, trackEvent } from '../services/analytics'

const NEW_ACCOUNT_MS = 10 * 60 * 1000
const registrationKey = (userId) => `meta-registration-${userId}`

const alreadyTracked = (userId) => {
  try {
    return localStorage.getItem(registrationKey(userId)) === '1'
  } catch {
    return true
  }
}

const markTracked = (userId) => {
  try {
    localStorage.setItem(registrationKey(userId), '1')
  } catch {
  }
}

function CookieConsent() {
  const [consent, setConsent] = useState(getConsent)
  const location = useLocation()
  const { user } = useUser()
  const lastPath = useRef(null)

  const accepted = consent === 'accepted'

  useEffect(() => {
    if (lastPath.current !== null && lastPath.current !== location.pathname) trackEvent('PageView')
    lastPath.current = location.pathname
  }, [location.pathname])

  useEffect(() => {
    if (!accepted || !user?.id || !user.createdAt) return
    if (Date.now() - new Date(user.createdAt).getTime() > NEW_ACCOUNT_MS) return
    if (alreadyTracked(user.id)) return
    markTracked(user.id)
    trackEvent('CompleteRegistration')
  }, [accepted, user])

  if (consent || location.pathname.startsWith('/verbs/card')) return null

  const choose = (value) => {
    saveConsent(value)
    applyConsent(value)
    setConsent(value)
  }

  return (
    <div className="cookie-consent" role="region" aria-label="Aviso de cookies">
      <p>
        Usamos cookies para entender como o site é usado, melhorar a sua experiência e medir os nossos anúncios.{' '}
        <Link to="/privacidade">Saiba mais</Link>
      </p>
      <div className="cookie-consent-actions">
        <button type="button" className="cookie-consent-reject" onClick={() => choose('rejected')}>
          Recusar
        </button>
        <button type="button" className="cookie-consent-accept" onClick={() => choose('accepted')}>
          Aceitar
        </button>
      </div>
    </div>
  )
}

export default CookieConsent
