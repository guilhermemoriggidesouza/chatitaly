const CONSENT_KEY = 'cookie-consent'

export const getConsent = () => {
  try {
    return localStorage.getItem(CONSENT_KEY)
  } catch {
    return null
  }
}

export const saveConsent = (value) => {
  try {
    localStorage.setItem(CONSENT_KEY, value)
  } catch {
  }
}

export function applyConsent(value) {
  const granted = value === 'accepted'
  const state = granted ? 'granted' : 'denied'
  try {
    window.clarity?.('consentv2', { ad_Storage: state, analytics_Storage: state })
    window.fbq?.('consent', granted ? 'grant' : 'revoke')
  } catch {
  }
}

export function trackEvent(name, params) {
  if (typeof window.fbq !== 'function') return
  try {
    if (params) window.fbq('track', name, params)
    else window.fbq('track', name)
  } catch {
  }
}

export function reportError(error, where) {
  console.error(`[${where}]`, error)
  try {
    window.clarity?.('event', 'react_error')
    window.clarity?.('set', 'react_error', `${where}: ${error?.message || error}`.slice(0, 200))
  } catch {
  }
}
