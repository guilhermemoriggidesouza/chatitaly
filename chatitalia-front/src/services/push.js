import { getPushPublicKey, savePushSubscription } from '../infra/httpClient'

const SW_URL = '/sw.js'

export const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent)

export const isStandalone = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true

export const isPushSupported = () =>
  'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

export const pushPermission = () => (isPushSupported() ? Notification.permission : 'unsupported')

const toUint8Array = (base64) => {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4)
  const raw = atob((base64 + padding).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(raw, (char) => char.charCodeAt(0))
}

export async function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return null
  try {
    return await navigator.serviceWorker.register(SW_URL)
  } catch {
    return null
  }
}

export async function hasPushSubscription() {
  if (!isPushSupported()) return false
  const registration = await navigator.serviceWorker.getRegistration(SW_URL)
  const subscription = await registration?.pushManager.getSubscription()
  return Boolean(subscription)
}

export async function enablePush() {
  if (!isPushSupported()) throw new Error('Seu navegador não aceita notificações.')
  const permission = await Notification.requestPermission()
  if (permission !== 'granted') return false

  const registration = (await registerServiceWorker()) || (await navigator.serviceWorker.ready)
  await navigator.serviceWorker.ready
  const existing = await registration.pushManager.getSubscription()
  const subscription =
    existing ||
    (await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: toUint8Array(await getPushPublicKey()),
    }))

  await savePushSubscription(subscription.toJSON())
  return true
}

export async function syncPushSubscription() {
  if (pushPermission() !== 'granted') return
  const registration = await registerServiceWorker()
  const subscription = await registration?.pushManager.getSubscription()
  if (subscription) await savePushSubscription(subscription.toJSON()).catch(() => {})
}
