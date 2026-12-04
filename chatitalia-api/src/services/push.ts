import webpush from 'web-push';
import { push as pushConfig, whatsSchedule } from '../config';
import { mongoDb } from '../infra/mongodb';
import { PushSubscriptionData } from '../infra/models/user';
import logger from '../logger';

const DAY_MS = 24 * 60 * 60 * 1000;
const ACTIVITY_THROTTLE_MS = 60 * 60 * 1000;

let configured = false;
function ensureConfigured() {
  if (configured) return true;
  if (!pushConfig.publicKey || !pushConfig.privateKey) return false;
  webpush.setVapidDetails(pushConfig.subject, pushConfig.publicKey, pushConfig.privateKey);
  configured = true;
  return true;
}

export type PushPayload = { title: string; body: string; url: string };

export async function markActive(userId: string) {
  if (!userId) return;
  const now = new Date();
  const threshold = new Date(now.getTime() - ACTIVITY_THROTTLE_MS).toISOString();
  try {
    await mongoDb.updateOne(
      'users',
      { userId, $or: [{ lastActiveAt: { $exists: false } }, { lastActiveAt: { $lt: threshold } }] },
      { $set: { lastActiveAt: now.toISOString() } },
    );
  } catch (error: any) {
    logger.warn({ userId, error: error.message }, 'Falha ao marcar atividade');
  }
}

export function isValidSubscription(value: any): value is PushSubscriptionData {
  return Boolean(
    value &&
      typeof value.endpoint === 'string' &&
      value.endpoint.startsWith('https://') &&
      typeof value.keys?.p256dh === 'string' &&
      typeof value.keys?.auth === 'string',
  );
}

export async function saveSubscription(userId: string, subscription: PushSubscriptionData) {
  const user = await mongoDb.findOne('users', { userId });
  if (!user) return false;
  const clean: PushSubscriptionData = {
    endpoint: subscription.endpoint,
    expirationTime: subscription.expirationTime ?? null,
    keys: { p256dh: subscription.keys.p256dh, auth: subscription.keys.auth },
  };
  const others = (user.pushSubscriptions ?? []).filter((item: PushSubscriptionData) => item.endpoint !== clean.endpoint);
  await mongoDb.updateOne(
    'users',
    { userId },
    { $set: { pushSubscriptions: [...others, clean].slice(-5), lastActiveAt: new Date().toISOString() } },
  );
  return true;
}

export async function removeSubscription(userId: string, endpoint: string) {
  const user = await mongoDb.findOne('users', { userId });
  if (!user) return;
  const remaining = (user.pushSubscriptions ?? []).filter((item: PushSubscriptionData) => item.endpoint !== endpoint);
  await mongoDb.updateOne('users', { userId }, { $set: { pushSubscriptions: remaining } });
}

export async function sendPushToUser(user: any, payload: PushPayload) {
  if (!ensureConfigured()) throw new Error('VAPID keys ausentes');
  const subscriptions: PushSubscriptionData[] = user.pushSubscriptions ?? [];
  let delivered = 0;
  for (const subscription of subscriptions) {
    try {
      await webpush.sendNotification(subscription, JSON.stringify(payload), { TTL: 7 * 24 * 60 * 60 });
      delivered += 1;
    } catch (error: any) {
      if (error?.statusCode === 404 || error?.statusCode === 410) {
        await removeSubscription(user.userId, subscription.endpoint);
      } else {
        logger.warn({ userId: user.userId, status: error?.statusCode, error: error?.message }, 'Falha no push');
      }
    }
  }
  return delivered;
}

export async function runInactivityPush(date: Date = new Date()) {
  const cutoff = new Date(date.getTime() - pushConfig.inactivityDays * DAY_MS).toISOString();
  const users = await mongoDb.find<any[]>('users', {
    'pushSubscriptions.0': { $exists: true },
    lastActiveAt: { $lte: cutoff },
  });

  let sent = 0;
  for (const user of users) {
    if (user.inactivityPushAt && user.inactivityPushAt >= user.lastActiveAt) continue;
    const days = Math.floor((date.getTime() - new Date(user.lastActiveAt).getTime()) / DAY_MS);
    const delivered = await sendPushToUser(user, {
      title: 'Don Italiano',
      body: `Opa, você está há ${days} dias sem acessar o Don Italiano. Continue seus estudos por aqui!`,
      url: `${whatsSchedule.appUrl}/lesson-time`,
    });
    if (delivered) {
      await mongoDb.updateOne('users', { userId: user.userId }, { $set: { inactivityPushAt: date.toISOString() } });
      sent += 1;
    }
  }
  return { checked: users.length, sent };
}
