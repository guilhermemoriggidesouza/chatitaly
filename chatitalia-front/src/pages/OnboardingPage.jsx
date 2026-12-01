import { useState } from 'react'
import { Link } from 'react-router-dom'
import { getUser, saveOnboarding } from '../infra/httpClient'
import { MOTIVATIONS, OTHER_MOTIVATION } from '../data/motivations'
import { isPhoneComplete, maskPhone, PHONE_PREFIX } from '../services/phoneMask'
import { useUserStore } from '../stores/userStore'

const SUPPORT_URL = 'https://wa.me/5519984544889'

function OnboardingPage({ userId }) {
  const setUser = useUserStore((state) => state.setUser)
  const [phone, setPhone] = useState(PHONE_PREFIX)
  const [consent, setConsent] = useState(false)
  const [motivations, setMotivations] = useState([])
  const [other, setOther] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const toggle = (id) =>
    setMotivations((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]))

  const choseOther = motivations.includes(OTHER_MOTIVATION)

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!isPhoneComplete(phone)) return setError('Informe o seu WhatsApp com DDD.')
    if (!motivations.length) return setError('Marque pelo menos um motivo.')
    if (choseOther && !other.trim()) return setError('Conte qual é o outro motivo.')
    if (!consent) return setError('Marque que aceita ser contatado por este número.')

    setSaving(true)
    setError('')
    try {
      await saveOnboarding(userId, {
        motivations,
        motivationOther: other,
        phone,
        consent,
      })
      setUser(await getUser(userId))
    } catch (err) {
      setError(err.message)
      setSaving(false)
    }
  }

  return (
    <main className="thanks-page">
      <section className="thanks-card">
        <h1>Falta pouco para começar</h1>
        <p>É pelo seu WhatsApp que o Don e a nossa equipe falam com você.</p>

        <form className="thanks-setup" onSubmit={handleSubmit} noValidate>
          <label className="thanks-setup-field">
            <span>Celular com WhatsApp</span>
            <input
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={phone}
              onChange={(event) => setPhone(maskPhone(event.target.value, phone))}
              placeholder="+55 (11) 99999-9999"
            />
          </label>

          <fieldset className="onboarding-motivations">
            <legend>Por que você quer usar o Don Italiano?</legend>
            <small>Pode marcar mais de um.</small>
            {MOTIVATIONS.map(({ id, label }) => (
              <label key={id} className="onboarding-option">
                <input type="checkbox" checked={motivations.includes(id)} onChange={() => toggle(id)} />
                <span>{label}</span>
              </label>
            ))}
          </fieldset>

          {choseOther && (
            <label className="thanks-setup-field">
              <span>Qual?</span>
              <input type="text" maxLength={200} value={other} onChange={(event) => setOther(event.target.value)} />
            </label>
          )}

          <label className="phone-consent">
            <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} />
            <span>
              Aceito receber contato do YourLesson IA neste número. Li os{' '}
              <Link to="/termos" target="_blank">termos</Link> e a{' '}
              <Link to="/privacidade" target="_blank">política de privacidade</Link>.
            </span>
          </label>

          {error && <p className="thanks-setup-error" role="alert">{error}</p>}
          <button type="submit" className="thanks-setup-save" disabled={saving}>
            {saving ? 'Salvando...' : 'Continuar'}
          </button>
          <a className="thanks-setup-link" href={SUPPORT_URL} target="_blank" rel="noopener noreferrer">
            Preciso de ajuda
          </a>
        </form>
      </section>
    </main>
  )
}

export default OnboardingPage
