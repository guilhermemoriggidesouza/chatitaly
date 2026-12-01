import { AsYouType } from 'libphonenumber-js/min'

export const PHONE_PREFIX = '+55 '

export const maskPhone = (value, previous = '') => {
  const raw = String(value ?? '')
  let digits = raw.replace(/\D/g, '')
  if (raw.length < previous.length && digits === previous.replace(/\D/g, '')) {
    digits = digits.slice(0, -1)
  }

  digits = digits.slice(0, 15)
  if (!digits) return ''
  if (!digits.startsWith('55')) return new AsYouType().input(`+${digits}`)

  const local = digits.slice(2, 13)
  if (!local) return '+55'
  if (local.length <= 2) return `+55 (${local}`
  if (local.length <= 6) return `+55 (${local.slice(0, 2)}) ${local.slice(2)}`
  if (local.length <= 10) return `+55 (${local.slice(0, 2)}) ${local.slice(2, 6)}-${local.slice(6)}`
  return `+55 (${local.slice(0, 2)}) ${local.slice(2, 7)}-${local.slice(7)}`
}

export const formatSavedPhone = (phone) => maskPhone(String(phone ?? '')) || PHONE_PREFIX

export const isPhoneComplete = (value) => String(value ?? '').replace(/\D/g, '').length >= 11
