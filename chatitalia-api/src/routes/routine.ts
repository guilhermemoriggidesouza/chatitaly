import express, { Request, Response } from 'express';
import { getAuth } from '@clerk/express';
import { mongoDb } from '../infra/mongodb';
import { Routine, RoutinePlan, RoutineStep, RoutineStepType } from '../infra/models/user';
import { requireAuth } from '../middleware/auth';
import { normalizePhone, phoneVariants } from '../infra/waha';
import {
  buildRoutinePlan,
  buildScoreboard,
  ensureRoutine,
  IMPLEMENTED_STEP_TYPES,
  ROUTINE_MEDALS,
  ROUTINE_STEP_TYPES,
  routineTimezone,
  todayKey,
} from '../services/routine';

const router = express.Router();

const HOUR_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

function isValidTimezone(timezone: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: timezone });
    return true;
  } catch {
    return false;
  }
}

async function loadPremiumUser(req: Request, res: Response) {
  const { userId } = getAuth(req);
  const user = await mongoDb.findOne('users', { userId });
  if (!user) {
    res.status(404).json({ error: 'user not found' });
    return null;
  }
  if (!user.premium) {
    res.status(403).json({ error: 'premium required' });
    return null;
  }
  return user;
}

function parseSteps(raw: any): RoutineStep[] | undefined {
  if (!Array.isArray(raw) || raw.length !== ROUTINE_STEP_TYPES.length) return undefined;
  const steps: RoutineStep[] = [];
  for (const item of raw) {
    const type = item?.type as RoutineStepType;
    if (!ROUTINE_STEP_TYPES.includes(type) || steps.some((step) => step.type === type)) return undefined;
    steps.push({ type, enabled: IMPLEMENTED_STEP_TYPES.includes(type) && Boolean(item?.enabled) });
  }
  return steps;
}

function todayPlan(user: any, dateKey: string): RoutinePlan | null {
  return user.routineToday?.date === dateKey ? user.routineToday : null;
}

function statusPayload(user: any) {
  const dateKey = todayKey(routineTimezone(user));
  return {
    today: todayPlan(user, dateKey),
    scoreboard: buildScoreboard(user.routineDays, dateKey),
  };
}

router.get('/config', requireAuth(), async (req: Request, res: Response) => {
  const user = await loadPremiumUser(req, res);
  if (!user) return;
  const { routine, saved } = await ensureRoutine(user);
  res.json({ routine, saved, phone: user.whatsConfig?.phone ?? '' });
});

router.put('/config', requireAuth(), async (req: Request, res: Response) => {
  const user = await loadPremiumUser(req, res);
  if (!user) return;

  const steps = parseSteps(req.body?.steps);
  if (!steps || !steps.some((step) => step.enabled)) {
    res.status(400).json({ error: 'invalid steps' });
    return;
  }

  const whatsapp = Boolean(req.body?.channels?.whatsapp);
  const push = Boolean(req.body?.channels?.push);

  const weekDays: number[] = Array.isArray(req.body?.weekDays)
    ? [...new Set<number>(req.body.weekDays.map(Number))].sort((a, b) => a - b)
    : [];
  if (!weekDays.length || weekDays.some((day) => !Number.isInteger(day) || day < 0 || day > 6)) {
    res.status(400).json({ error: 'invalid weekDays' });
    return;
  }

  const hour = String(req.body?.hour ?? '');
  if (!HOUR_PATTERN.test(hour)) {
    res.status(400).json({ error: 'invalid hour' });
    return;
  }

  const timezone = String(req.body?.timezone ?? '');
  if (!timezone || !isValidTimezone(timezone)) {
    res.status(400).json({ error: 'invalid timezone' });
    return;
  }

  let phone = user.whatsConfig?.phone ?? '';
  if (whatsapp) {
    phone = normalizePhone(req.body?.phone) ?? '';
    if (!phone) {
      res.status(400).json({ error: 'invalid phone' });
      return;
    }
    const owner = await mongoDb.findOne('users', {
      'whatsConfig.phone': { $in: phoneVariants(phone) },
      userId: { $ne: user.userId },
    });
    if (owner) {
      res.status(409).json({ error: 'phone already in use' });
      return;
    }
  }

  const routine: Routine = { steps, channels: { whatsapp, push }, weekDays, hour, timezone };
  const whatsConfig = { phone, timezone, configs: user.whatsConfig?.configs ?? null };
  await mongoDb.updateOne('users', { userId: user.userId }, { $set: { routine, whatsConfig } });

  res.json({ routine, saved: true, phone });
});

router.get('/status', requireAuth(), async (req: Request, res: Response) => {
  const user = await loadPremiumUser(req, res);
  if (!user) return;
  await ensureRoutine(user);
  res.json(statusPayload(user));
});

router.post('/today', requireAuth(), async (req: Request, res: Response) => {
  const user = await loadPremiumUser(req, res);
  if (!user) return;

  const { routine } = await ensureRoutine(user);
  const dateKey = todayKey(routine.timezone);
  const existing = todayPlan(user, dateKey);
  if (existing) {
    res.json({ today: existing, scoreboard: buildScoreboard(user.routineDays, dateKey) });
    return;
  }

  const { plan, readVerbs } = await buildRoutinePlan(user, routine, dateKey);
  if (!plan.screens.length) {
    res.status(422).json({ error: 'nothing to do' });
    return;
  }

  const result = await mongoDb.updateOne(
    'users',
    { userId: user.userId, 'routineToday.date': { $ne: dateKey } },
    { $set: { routineToday: plan, ...(readVerbs ? { whatsReadVerbs: readVerbs } : {}) } },
  );
  const fresh = result.modifiedCount === 0 ? await mongoDb.findOne('users', { userId: user.userId }) : null;
  const today = fresh ? todayPlan(fresh, dateKey) ?? plan : plan;

  res.json({ today, scoreboard: buildScoreboard(user.routineDays, dateKey) });
});

router.post('/today/advance', requireAuth(), async (req: Request, res: Response) => {
  const user = await loadPremiumUser(req, res);
  if (!user) return;

  const dateKey = todayKey(routineTimezone(user));
  const plan = todayPlan(user, dateKey);
  if (!plan) {
    res.status(404).json({ error: 'no routine today' });
    return;
  }

  const index = Number(req.body?.index);
  if (!Number.isInteger(index) || index < 0 || index >= plan.screens.length) {
    res.status(400).json({ error: 'invalid index' });
    return;
  }

  await mongoDb.updateOne(
    'users',
    { userId: user.userId, 'routineToday.date': dateKey },
    { $max: { 'routineToday.index': index } },
  );
  res.json({ today: { ...plan, index: Math.max(plan.index ?? 0, index) } });
});

router.post('/today/complete', requireAuth(), async (req: Request, res: Response) => {
  const user = await loadPremiumUser(req, res);
  if (!user) return;

  const dateKey = todayKey(routineTimezone(user));
  const plan = todayPlan(user, dateKey);
  if (!plan) {
    res.status(404).json({ error: 'no routine today' });
    return;
  }

  const before = buildScoreboard(user.routineDays, dateKey);
  const completedAt = plan.completedAt ?? new Date().toISOString();
  const result = await mongoDb.updateOne(
    'users',
    { userId: user.userId, routineDays: { $ne: dateKey } },
    {
      $addToSet: { routineDays: dateKey },
      $set: { 'routineToday.completedAt': completedAt, 'routineToday.index': plan.screens.length - 1 },
    },
  );

  const routineDays = result.modifiedCount ? [...(user.routineDays ?? []), dateKey] : user.routineDays ?? [];
  const scoreboard = buildScoreboard(routineDays, dateKey);
  const newMedal = ROUTINE_MEDALS.find((days) => before.bestStreak < days && scoreboard.bestStreak >= days) ?? null;

  res.json({
    today: { ...plan, completedAt, index: plan.screens.length - 1 },
    scoreboard,
    newMedal,
    alreadyCompleted: result.modifiedCount === 0,
  });
});

export default router;
