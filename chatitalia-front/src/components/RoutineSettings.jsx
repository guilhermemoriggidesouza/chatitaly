import { useEffect, useState } from 'react'
import LoadingSpinner from './LoadingSpinner'
import { getRoutineConfig, saveRoutineConfig, sendWhatsTest } from '../infra/httpClient'
import { formatSavedPhone, isPhoneComplete, maskPhone, PHONE_PREFIX } from '../services/phoneMask'
import { enablePush, isIos, isPushSupported, isStandalone } from '../services/push'
import { ROUTINE_STEPS } from '../services/routine'

const WEEKDAYS = [
  { value: 1, short: 'Seg', label: 'Segunda' },
  { value: 2, short: 'Ter', label: 'Terça' },
  { value: 3, short: 'Qua', label: 'Quarta' },
  { value: 4, short: 'Qui', label: 'Quinta' },
  { value: 5, short: 'Sex', label: 'Sexta' },
  { value: 6, short: 'Sáb', label: 'Sábado' },
  { value: 0, short: 'Dom', label: 'Domingo' },
]

const browserTimezone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Sao_Paulo'
  } catch {
    return 'America/Sao_Paulo'
  }
}

const timezoneLabel = (timezone) => {
  try {
    const offset = new Intl.DateTimeFormat('pt-BR', { timeZone: timezone, timeZoneName: 'shortOffset' })
      .formatToParts(new Date())
      .find((part) => part.type === 'timeZoneName')?.value
    return offset ? `${timezone} (${offset})` : timezone
  } catch {
    return timezone
  }
}

const BRAZIL_TIMEZONES = [
  'America/Sao_Paulo',
  'America/Manaus',
  'America/Cuiaba',
  'America/Belem',
  'America/Fortaleza',
  'America/Recife',
  'America/Bahia',
  'America/Porto_Velho',
  'America/Rio_Branco',
  'America/Noronha',
]
const allTimezones = () => {
  try {
    return Intl.supportedValuesOf('timeZone')
  } catch {
    return []
  }
}
const TIMEZONES = [...new Set([...BRAZIL_TIMEZONES, browserTimezone(), ...allTimezones()])]

const HOUR_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/

const maskHour = (value, previous = '') => {
  let digits = value.replace(/\D/g, '').slice(0, 4)
  if (value.length < previous.length && digits === previous.replace(/\D/g, '')) {
    digits = digits.slice(0, 1) + digits.slice(2)
  }
  return digits.length > 2 ? `${digits.slice(0, 2)}:${digits.slice(2)}` : digits
}

const pushUnavailableText = () =>
  isIos() && !isStandalone()
    ? 'No iPhone, adicione o Don à tela de início (Compartilhar > Adicionar à Tela de Início) e abra por lá para ativar as notificações.'
    : 'Este navegador não aceita notificações.'

export default function RoutineSettings({ onLocked }) {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [steps, setSteps] = useState([])
  const [channels, setChannels] = useState({ whatsapp: false, push: false })
  const [phone, setPhone] = useState(PHONE_PREFIX)
  const [savedPhone, setSavedPhone] = useState('')
  const [weekDays, setWeekDays] = useState([])
  const [hour, setHour] = useState('')
  const [timezone, setTimezone] = useState(browserTimezone)
  const [testing, setTesting] = useState(false)
  const [testFeedback, setTestFeedback] = useState(null)
  const [pushFeedback, setPushFeedback] = useState('')
  const [enablingPush, setEnablingPush] = useState(false)
  const [feedback, setFeedback] = useState(null)

  const fillFrom = (data) => {
    const routine = data.routine
    setSteps(routine.steps)
    setChannels({ whatsapp: Boolean(routine.channels?.whatsapp), push: Boolean(routine.channels?.push) })
    setPhone(formatSavedPhone(data.phone))
    setSavedPhone(data.phone || '')
    setWeekDays(routine.weekDays ?? [])
    setHour(routine.hour ?? '')
    setTimezone(data.saved ? routine.timezone : browserTimezone())
  }

  useEffect(() => {
    let cancelled = false
    getRoutineConfig()
      .then((data) => {
        if (!cancelled) fillFrom(data)
      })
      .catch((err) => {
        if (cancelled) return
        if (err.code === 'premium_required') onLocked?.()
        else setFeedback({ type: 'error', text: err.message })
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [onLocked])

  const toggleStep = (type) => {
    setSteps((current) => current.map((step) => (step.type === type ? { ...step, enabled: !step.enabled } : step)))
  }

  const moveStep = (index, offset) => {
    setSteps((current) => {
      const target = index + offset
      if (target < 0 || target >= current.length) return current
      const next = [...current]
      ;[next[index], next[target]] = [next[target], next[index]]
      return next
    })
  }

  const toggleDay = (day) => {
    setWeekDays((current) => (current.includes(day) ? current.filter((item) => item !== day) : [...current, day]))
  }

  const togglePush = async (checked) => {
    setPushFeedback('')
    if (!checked) {
      setChannels((current) => ({ ...current, push: false }))
      return
    }
    if (!isPushSupported()) {
      setPushFeedback(pushUnavailableText())
      return
    }
    setEnablingPush(true)
    try {
      const granted = await enablePush()
      if (granted) setChannels((current) => ({ ...current, push: true }))
      else setPushFeedback('Permita as notificações no navegador para receber o aviso.')
    } catch (err) {
      setPushFeedback(err.message || 'Não foi possível ativar as notificações.')
    } finally {
      setEnablingPush(false)
    }
  }

  const handleTest = async () => {
    setTesting(true)
    setTestFeedback(null)
    try {
      await sendWhatsTest()
      setTestFeedback({ type: 'success', text: 'Mensagem enviada! Confira o seu WhatsApp em alguns segundos.' })
    } catch (err) {
      setTestFeedback({ type: 'error', text: err.message })
    } finally {
      setTesting(false)
    }
  }

  const handleSave = async (event) => {
    event.preventDefault()

    if (!steps.some((step) => step.enabled)) {
      setFeedback({ type: 'error', text: 'Marque pelo menos uma etapa.' })
      return
    }
    if (channels.whatsapp && !isPhoneComplete(phone)) {
      setFeedback({ type: 'error', text: 'Informe o número com DDD.' })
      return
    }
    if (!weekDays.length) {
      setFeedback({ type: 'error', text: 'Escolha pelo menos um dia.' })
      return
    }
    if (!HOUR_PATTERN.test(hour)) {
      setFeedback({ type: 'error', text: 'Informe um horário válido, como 08:30.' })
      return
    }

    setSaving(true)
    setFeedback(null)
    try {
      const data = await saveRoutineConfig({ steps, channels, phone, weekDays, hour, timezone })
      fillFrom(data)
      setFeedback({ type: 'success', text: 'Configuração salva.' })
    } catch (err) {
      setFeedback({ type: 'error', text: err.message })
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="routine-loading">
        <LoadingSpinner size={32} color="var(--red-vivid)" />
      </div>
    )
  }

  return (
    <form className="configure-whatsapp-form routine-settings" onSubmit={handleSave}>
      <fieldset className="configure-whatsapp-field">
        <legend>Etapas da rotina</legend>
        <ol className="routine-steps">
          {steps.map((step, index) => {
            const info = ROUTINE_STEPS[step.type]
            if (!info) return null
            return (
              <li key={step.type} className={`routine-step ${info.soon ? 'is-soon' : ''}`}>
                <label className="routine-check">
                  <input
                    type="checkbox"
                    checked={step.enabled}
                    disabled={info.soon}
                    onChange={() => toggleStep(step.type)}
                  />
                  <span className="routine-check-box" aria-hidden="true" />
                  <span className="routine-check-text">
                    <strong>
                      {info.title}
                      {info.soon && <span className="routine-soon">Em breve</span>}
                    </strong>
                    <small>{info.description}</small>
                  </span>
                </label>
                <div className="routine-step-order">
                  <button
                    type="button"
                    className="routine-arrow"
                    onClick={() => moveStep(index, -1)}
                    disabled={index === 0}
                    aria-label={`Subir ${info.title}`}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="routine-arrow"
                    onClick={() => moveStep(index, 1)}
                    disabled={index === steps.length - 1}
                    aria-label={`Descer ${info.title}`}
                  >
                    ↓
                  </button>
                </div>
              </li>
            )
          })}
        </ol>
      </fieldset>

      <fieldset className="configure-whatsapp-field routine-section">
        <legend>Como o Don te avisa</legend>
        <label className="routine-check">
          <input
            type="checkbox"
            checked={channels.whatsapp}
            onChange={(event) => setChannels((current) => ({ ...current, whatsapp: event.target.checked }))}
          />
          <span className="routine-check-box" aria-hidden="true" />
          <span className="routine-check-text">
            <strong>WhatsApp</strong>
            <small>Uma mensagem com o link da rotina.</small>
          </span>
        </label>

        {channels.whatsapp && (
          <label className="configure-whatsapp-field routine-phone">
            <span>Seu WhatsApp</span>
            <input
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={phone}
              onChange={(event) => setPhone(maskPhone(event.target.value, phone))}
              placeholder="+55 (11) 99999-9999"
            />
            <small>Com DDD. Fora do Brasil, troque o 55 pelo código do país.</small>
            <button
              type="button"
              className="configure-whatsapp-test"
              onClick={handleTest}
              disabled={!savedPhone || testing}
              title={savedPhone ? undefined : 'Salve o seu número para testar'}
            >
              {testing ? 'Enviando...' : 'Testar envio'}
            </button>
            {testFeedback && (
              <small className={`configure-whatsapp-test-feedback is-${testFeedback.type}`} role="status">
                {testFeedback.text}
              </small>
            )}
          </label>
        )}

        <label className="routine-check">
          <input
            type="checkbox"
            checked={channels.push}
            disabled={enablingPush}
            onChange={(event) => togglePush(event.target.checked)}
          />
          <span className="routine-check-box" aria-hidden="true" />
          <span className="routine-check-text">
            <strong>Notificação no celular</strong>
            <small>{enablingPush ? 'Ativando as notificações...' : 'Um aviso que abre a rotina com um toque.'}</small>
          </span>
        </label>
        {pushFeedback && (
          <small className="routine-push-feedback" role="status">
            {pushFeedback}
          </small>
        )}
      </fieldset>

      <fieldset className="configure-whatsapp-field routine-section">
        <legend>Dias da semana</legend>
        <div className="configure-whatsapp-days">
          {WEEKDAYS.map((day) => (
            <button
              key={day.value}
              type="button"
              className={`configure-whatsapp-day ${weekDays.includes(day.value) ? 'is-active' : ''}`}
              aria-pressed={weekDays.includes(day.value)}
              aria-label={day.label}
              onClick={() => toggleDay(day.value)}
            >
              {day.short}
            </button>
          ))}
        </div>
      </fieldset>

      <label className="configure-whatsapp-field">
        <span>Horário</span>
        <input
          type="text"
          inputMode="numeric"
          className="configure-whatsapp-hour"
          value={hour}
          onChange={(event) => setHour(maskHour(event.target.value, hour))}
          onFocus={(event) => event.target.select()}
          placeholder="08:30"
        />
      </label>

      <label className="configure-whatsapp-field">
        <span>Seu fuso horário</span>
        <select value={timezone} onChange={(event) => setTimezone(event.target.value)}>
          {TIMEZONES.map((zone) => (
            <option key={zone} value={zone}>
              {timezoneLabel(zone)}
            </option>
          ))}
        </select>
        <small>O horário acima vale nesse fuso.</small>
      </label>

      {feedback && (
        <p className={`configure-whatsapp-feedback is-${feedback.type}`} role="status">
          {feedback.text}
        </p>
      )}

      <button type="submit" className="configure-whatsapp-save" disabled={saving}>
        {saving ? 'Salvando...' : 'Salvar'}
      </button>
    </form>
  )
}
