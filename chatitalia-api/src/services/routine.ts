import { whatsSchedule as scheduleConfig } from '../config';
import { mongoDb } from '../infra/mongodb';
import {
  Routine,
  RoutinePlan,
  RoutineScreen,
  RoutineStep,
  RoutineStepType,
  RoutineVerb,
  WhatsSchedule,
} from '../infra/models/user';
import { wahaService } from '../infra/waha';
import logger from '../logger';
import { sendPushToUser } from './push';
import { appendToConversation } from './whatsapp-conversation';
import {
  DEFAULT_WHATS_TIMEZONE,
  getVerbExamples,
  isDue,
  localNow,
  pickNextVerb,
  VERB_TENSES,
} from './whatsapp-schedule';

const DAY_MS = 24 * 60 * 60 * 1000;

export const ROUTINE_STEP_TYPES: RoutineStepType[] = ['verbs', 'lesson'];
export const ROUTINE_MEDALS = [3, 7, 30];
export const ROUTINE_MESSAGE = 'Hora da sua rotina com o Don! 🇮🇹';
export const routineUrl = () => `${scheduleConfig.appUrl}/rotina`;

export const DEFAULT_ROUTINE_STEPS: RoutineStep[] = ROUTINE_STEP_TYPES.map((type) => ({ type, enabled: true }));

const LEGACY_STEP_GROUP: Record<string, RoutineStepType> = {
  verbs: 'verbs',
  verbsSpeaking: 'verbs',
  verbRegular: 'verbs',
  verbIrregular: 'verbs',
  lesson: 'lesson',
  lessonReading: 'lesson',
  lessonSpeaking: 'lesson',
};

const isCurrentSteps = (steps: any[] = []) =>
  steps.length === ROUTINE_STEP_TYPES.length && steps.every((step) => ROUTINE_STEP_TYPES.includes(step?.type));

const isCurrentPlan = (plan: any) => (plan?.screens ?? []).every((screen: any) => ROUTINE_STEP_TYPES.includes(screen?.type));

function migrateSteps(steps: any[] = []): RoutineStep[] {
  const result: RoutineStep[] = [];
  for (const step of steps) {
    const type = LEGACY_STEP_GROUP[step?.type];
    if (!type) continue;
    const existing = result.find((item) => item.type === type);
    if (existing) existing.enabled = existing.enabled || Boolean(step.enabled);
    else result.push({ type, enabled: Boolean(step.enabled) });
  }
  if (!result.some((step) => step.enabled)) return DEFAULT_ROUTINE_STEPS;
  for (const type of ROUTINE_STEP_TYPES) {
    if (!result.some((step) => step.type === type)) result.push({ type, enabled: false });
  }
  return result;
}

function migratePlan(plan: RoutinePlan): RoutinePlan {
  const screens: RoutineScreen[] = [];
  const mapped: number[] = [];
  for (const screen of plan.screens as any[]) {
    const type = LEGACY_STEP_GROUP[screen?.type];
    let position = type ? screens.findIndex((item) => item.type === type) : -1;
    if (type && position === -1) {
      if (type === 'verbs') {
        const verb = screen.verb ?? plan.verbs?.[0]?.infinitive;
        if (verb) screens.push({ type, verb });
      } else {
        const { lessonId, lessonTitle, themeId, theme } = screen;
        screens.push({ type, lessonId, lessonTitle, themeId, theme });
      }
      position = screens.length - 1;
    }
    mapped.push(position >= 0 ? position : Math.max(0, screens.length - 1));
  }
  const index = Math.min(mapped[plan.index ?? 0] ?? 0, Math.max(0, screens.length - 1));
  return { ...plan, screens, index };
}

export async function migrateLegacyRoutine(user: any) {
  const update: Record<string, any> = {};
  if (user.routine && !isCurrentSteps(user.routine.steps)) {
    user.routine = { ...user.routine, steps: migrateSteps(user.routine.steps) };
    update.routine = user.routine;
  }
  if (user.routineToday && !isCurrentPlan(user.routineToday)) {
    user.routineToday = migratePlan(user.routineToday);
    update.routineToday = user.routineToday;
  }
  if (!Object.keys(update).length) return;
  await mongoDb.updateOne('users', { userId: user.userId }, { $set: update });
  logger.info({ userId: user.userId }, 'Rotina convertida para as etapas de verbo e lição');
}

export function defaultRoutine(user: any): Routine {
  return {
    steps: DEFAULT_ROUTINE_STEPS,
    channels: { whatsapp: Boolean(user?.whatsConfig?.phone), push: false },
    weekDays: [1, 2, 3, 4, 5],
    hour: '08:00',
    timezone: user?.whatsConfig?.timezone || DEFAULT_WHATS_TIMEZONE,
  };
}

function routineFromWhatsConfig(user: any): Routine {
  const configs: WhatsSchedule[] = user.whatsConfig.configs;
  const weekDays = [...new Set(configs.flatMap((config) => config.weekDays ?? []))].sort((a, b) => a - b);
  const hour = configs.map((config) => config.hour).filter(Boolean).sort()[0] || '08:00';
  return {
    steps: DEFAULT_ROUTINE_STEPS,
    channels: { whatsapp: true, push: false },
    weekDays: weekDays.length ? weekDays : [1, 2, 3, 4, 5],
    hour,
    timezone: user.whatsConfig.timezone || DEFAULT_WHATS_TIMEZONE,
  };
}

export async function ensureRoutine(user: any): Promise<{ routine: Routine; saved: boolean }> {
  if (user.routine) return { routine: user.routine, saved: true };
  if (!user.whatsConfig?.configs?.length) return { routine: defaultRoutine(user), saved: false };

  const routine = routineFromWhatsConfig(user);
  const lastSent = Object.values(user.whatsLastSent ?? {}).filter(Boolean).sort().pop() as string | undefined;
  const result = await mongoDb.updateOne(
    'users',
    { userId: user.userId, routine: { $exists: false } },
    { $set: { routine, ...(lastSent ? { routineLastNotified: lastSent } : {}) } },
  );
  if (result.modifiedCount === 0) {
    const fresh = await mongoDb.findOne('users', { userId: user.userId });
    if (fresh?.routine) return { routine: fresh.routine, saved: true };
  }
  user.routine = routine;
  if (lastSent) user.routineLastNotified = lastSent;
  logger.info({ userId: user.userId }, 'Rotina criada a partir da configuração do WhatsApp');
  return { routine, saved: true };
}

export function routineTimezone(user: any): string {
  return user.routine?.timezone || user.whatsConfig?.timezone || DEFAULT_WHATS_TIMEZONE;
}

export function todayKey(timezone: string, date: Date = new Date()): string {
  return localNow(timezone, date)?.dateKey ?? localNow(DEFAULT_WHATS_TIMEZONE, date)!.dateKey;
}

function shiftDay(dateKey: string, days: number): string {
  return new Date(Date.parse(`${dateKey}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

function bestStreak(days: string[]): number {
  let best = 0;
  let run = 0;
  let previous = '';
  for (const day of days) {
    run = previous && shiftDay(previous, 1) === day ? run + 1 : 1;
    best = Math.max(best, run);
    previous = day;
  }
  return best;
}

export function buildScoreboard(routineDays: string[] = [], today: string) {
  const days = [...new Set(routineDays)].sort();
  const done = new Set(days);

  let cursor = done.has(today) ? today : shiftDay(today, -1);
  let streak = 0;
  while (done.has(cursor)) {
    streak += 1;
    cursor = shiftDay(cursor, -1);
  }

  const weekday = new Date(`${today}T00:00:00Z`).getUTCDay();
  const monday = shiftDay(today, -((weekday + 6) % 7));
  const week = Array.from({ length: 7 }, (_, offset) => {
    const date = shiftDay(monday, offset);
    return { date, done: done.has(date), isToday: date === today };
  });

  const best = bestStreak(days);
  return {
    streak,
    bestStreak: best,
    total: days.length,
    doneToday: done.has(today),
    week,
    medals: ROUTINE_MEDALS.map((days) => ({ days, achieved: best >= days })),
  };
}

async function nextLessonTheme(user: any) {
  const bookLessons = (await mongoDb.find<any[]>('lessons', { bookId: user.bookId }))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const userLessons = new Map<string, any>((user.lessons ?? []).map((lesson: any) => [lesson.lessonId, lesson]));
  const candidates = bookLessons.filter((lesson) => userLessons.has(lesson.lessonId));
  const ordered = [
    ...candidates.filter((lesson) => !userLessons.get(lesson.lessonId)?.finalConsiderations),
    ...candidates.filter((lesson) => userLessons.get(lesson.lessonId)?.finalConsiderations),
  ];

  for (const lesson of ordered) {
    const themes = (await mongoDb.find<any[]>('themes', { lessonId: lesson.lessonId })).filter((theme) => theme.theme);
    if (!themes.length) continue;
    const doneIds: string[] = userLessons.get(lesson.lessonId)?.themeIds ?? [];
    const theme = themes.find((item) => !doneIds.includes(item.themeId)) ?? themes[0];
    return { lessonId: lesson.lessonId, lessonTitle: lesson.title, themeId: theme.themeId, theme: theme.theme };
  }
  return null;
}

async function toRoutineVerb(verb: any): Promise<RoutineVerb> {
  const examples = await getVerbExamples(verb).catch((error: any) => {
    logger.warn({ infinitive: verb.infinitive, error: error.message }, 'Rotina: frases de exemplo do verbo falharam');
    return null;
  });
  return {
    infinitive: String(verb.infinitive),
    translation: String(verb.translation ?? ''),
    irregular: Boolean(verb.irregular),
    examples: examples ? VERB_TENSES.map(({ key }) => examples[key]).filter((item) => item?.italian) : [],
  };
}

async function pickDailyVerbs(user: any): Promise<{ verbs: RoutineVerb[]; readVerbs?: string[] }> {
  const next = await pickNextVerb(user.whatsReadVerbs);
  if (!next) return { verbs: [] };
  return { verbs: [await toRoutineVerb(next.verb)], readVerbs: next.readVerbs };
}

export async function buildRoutinePlan(user: any, routine: Routine, dateKey: string) {
  const enabled = routine.steps.filter((step) => step.enabled).map((step) => step.type);
  const { verbs, readVerbs } = enabled.includes('verbs') ? await pickDailyVerbs(user) : { verbs: [], readVerbs: undefined };
  const lesson = enabled.includes('lesson') ? await nextLessonTheme(user) : null;

  const screens: RoutineScreen[] = [];
  for (const type of enabled) {
    if (type === 'verbs') {
      for (const verb of verbs) screens.push({ type: 'verbs', verb: verb.infinitive });
    } else if (lesson) {
      screens.push({ type: 'lesson', ...lesson });
    }
  }

  const plan: RoutinePlan = { date: dateKey, verbs, screens, index: 0, startedAt: new Date().toISOString() };
  return { plan, readVerbs };
}

async function sendRoutineWhatsApp(user: any, dateKey: string) {
  const chatId = await wahaService.findChatId(user.whatsConfig.phone);
  if (!chatId) throw new Error('phone is not on WhatsApp');
  const text = `${ROUTINE_MESSAGE}\n\n${routineUrl()}`;
  await wahaService.sendText(chatId, text);
  await appendToConversation(user.userId, dateKey, [{ role: 'assistant', content: text }]);
}

const randomPause = () => new Promise((resolve) => setTimeout(resolve, 1500 + Math.random() * 2500));

export async function runRoutineTick(date: Date = new Date()): Promise<{ sent: number; failed: number }> {
  const users = await mongoDb.find<any[]>('users', {
    premium: true,
    $or: [{ routine: { $exists: true } }, { 'whatsConfig.configs.0': { $exists: true } }],
  });

  let sent = 0;
  let failed = 0;
  for (const user of users) {
    try {
      const { routine } = await ensureRoutine(user);
      const schedule: WhatsSchedule = { type: 'verbs', weekDays: routine.weekDays, hour: routine.hour };
      if (!isDue(schedule, routine.timezone, user.routineLastNotified, date)) continue;

      const dateKey = localNow(routine.timezone, date)!.dateKey;
      if ((user.routineDays ?? []).includes(dateKey)) continue;

      const useWhatsApp = Boolean(routine.channels?.whatsapp && user.whatsConfig?.phone);
      const usePush = Boolean(routine.channels?.push && user.pushSubscriptions?.length);
      if (!useWhatsApp && !usePush) continue;

      const claim = await mongoDb.updateOne(
        'users',
        { userId: user.userId, routineLastNotified: { $ne: dateKey } },
        { $set: { routineLastNotified: dateKey } },
      );
      if (claim.modifiedCount === 0) continue;

      let delivered = false;
      if (useWhatsApp) {
        try {
          await sendRoutineWhatsApp(user, dateKey);
          delivered = true;
        } catch (error: any) {
          logger.warn({ userId: user.userId, error: error.message }, 'Aviso da rotina no WhatsApp falhou');
        }
      }
      if (usePush) {
        try {
          const count = await sendPushToUser(user, { title: 'Don Italiano', body: ROUTINE_MESSAGE, url: routineUrl() });
          delivered = delivered || count > 0;
        } catch (error: any) {
          logger.warn({ userId: user.userId, error: error.message }, 'Aviso da rotina por notificação falhou');
        }
      }

      if (!delivered) {
        failed++;
        await mongoDb.updateOne(
          'users',
          { userId: user.userId, routineLastNotified: dateKey },
          { $unset: { routineLastNotified: '' } },
        );
        continue;
      }

      sent++;
      logger.info({ userId: user.userId, whatsapp: useWhatsApp, push: usePush }, 'Aviso da rotina enviado');
      if (useWhatsApp) await randomPause();
    } catch (error: any) {
      failed++;
      logger.error({ userId: user.userId, error: error.message }, 'Falha no aviso da rotina');
    }
  }

  return { sent, failed };
}
