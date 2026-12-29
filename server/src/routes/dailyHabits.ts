import { Router, type RequestHandler } from 'express';
import {
  addDaysToDayKey,
  countDaysBetweenDayKeys,
  isValidDayKey,
  summarizeDailyStreak,
  toDayKeyInTimeZone,
  type DailyStreakSummary,
} from '../../../shared/dailyStreak';
import {
  DailyPuzzleCompleteSchema,
  DailyStreakVisibilitySchema,
  QualifyDailyStreakSchema,
  StreakReminderSettingsSchema,
} from '../../../shared/validation';
import {
  advanceFriendStreaksForUser,
  getDailyPuzzleCompletions,
  getDailyStreakRecord,
  getDefaultStreakReminderSettings,
  getStreakReminderRecord,
  markDailyPuzzleSolved,
  qualifyDailyStreak,
  setDailyStreakHidden,
  setStreakReminderSettings,
} from '../database';
import { requireUser } from './authGuards';
import { asyncRoute } from './asyncRoute';

export interface DailyHabitsRouterDeps {
  requireTrustedWriteOriginMiddleware: RequestHandler;
}

const MAX_COMPLETION_RANGE_DAYS = 60;

function resolveRequestedDay(value: unknown): string | null {
  if (value === undefined || value === null || value === '') {
    return toDayKeyInTimeZone(new Date());
  }
  return isValidDayKey(value) ? value : null;
}

export function createDailyHabitsRouter(deps: DailyHabitsRouterDeps): Router {
  const { requireTrustedWriteOriginMiddleware } = deps;
  const router = Router();

  router.get('/api/streak', asyncRoute(async (req, res) => {
    const user = await requireUser(req, res);
    if (!user) return;

    const day = resolveRequestedDay(req.query.day);
    if (!day) {
      res.status(400).json({ error: 'day must be a valid YYYY-MM-DD date.' });
      return;
    }

    const record = await getDailyStreakRecord(user.id);
    res.json(summarizeDailyStreak(record, day));
  }));

  router.post('/api/streak/qualify', requireTrustedWriteOriginMiddleware, asyncRoute(async (req, res) => {
    const user = await requireUser(req, res);
    if (!user) return;

    const parseResult = QualifyDailyStreakSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({ error: parseResult.error.issues[0]?.message ?? 'Invalid streak qualification payload.' });
      return;
    }

    const { day } = parseResult.data;
    const record = await qualifyDailyStreak(user.id, day);
    if (record) {
      await advanceFriendStreaksForUser(user.id, day);
    }
    if (!record) {
      res.status(500).json({ error: 'Could not record the streak day.' });
      return;
    }

    res.json(summarizeDailyStreak(record, day));
  }));

  router.post('/api/streak/visibility', requireTrustedWriteOriginMiddleware, asyncRoute(async (req, res) => {
    const user = await requireUser(req, res);
    if (!user) return;

    const parseResult = DailyStreakVisibilitySchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({ error: 'hidden must be a boolean.' });
      return;
    }

    const record = await setDailyStreakHidden(user.id, parseResult.data.hidden);
    if (!record) {
      res.status(500).json({ error: 'Could not update the streak setting.' });
      return;
    }

    res.json({ ok: true, hidden: record.hidden });
  }));

  router.get('/api/daily-puzzle/completions', asyncRoute(async (req, res) => {
    const user = await requireUser(req, res);
    if (!user) return;

    const toDay = resolveRequestedDay(req.query.to);
    const fromDay = isValidDayKey(req.query.from) ? req.query.from : toDay ? addDaysToDayKey(toDay, -6) : null;
    if (!toDay || !fromDay) {
      res.status(400).json({ error: 'from and to must be valid YYYY-MM-DD dates.' });
      return;
    }

    const range = countDaysBetweenDayKeys(fromDay, toDay);
    if (range < 0 || range >= MAX_COMPLETION_RANGE_DAYS) {
      res.status(400).json({ error: 'Requested range must be at most 60 days and end on or after the start date.' });
      return;
    }

    const completedDays = await getDailyPuzzleCompletions(user.id, fromDay, toDay);
    res.json({ from: fromDay, to: toDay, completedDays });
  }));

  router.post('/api/daily-puzzle/complete', requireTrustedWriteOriginMiddleware, asyncRoute(async (req, res) => {
    const user = await requireUser(req, res);
    if (!user) return;

    const parseResult = DailyPuzzleCompleteSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({ error: parseResult.error.issues[0]?.message ?? 'Invalid daily puzzle payload.' });
      return;
    }

    const { day, puzzleId } = parseResult.data;
    const completion = await markDailyPuzzleSolved(user.id, day, puzzleId);
    const record = await qualifyDailyStreak(user.id, day);
    if (record) {
      await advanceFriendStreaksForUser(user.id, day);
    }
    if (!record) {
      res.status(500).json({ error: 'Could not record the daily puzzle.' });
      return;
    }

    const streak: DailyStreakSummary = summarizeDailyStreak(record, day);
    res.json({ ok: true, alreadyCompleted: completion.alreadyCompleted, streak });
  }));

  router.get('/api/streak/reminder', asyncRoute(async (req, res) => {
    const user = await requireUser(req, res);
    if (!user) return;

    const record = await getStreakReminderRecord(user.id);
    res.json(record
      ? { enabled: record.enabled, hour: record.hour, timezoneOffsetMinutes: record.timezoneOffsetMinutes }
      : getDefaultStreakReminderSettings());
  }));

  router.post('/api/streak/reminder', requireTrustedWriteOriginMiddleware, asyncRoute(async (req, res) => {
    const user = await requireUser(req, res);
    if (!user) return;

    const parseResult = StreakReminderSettingsSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({ error: parseResult.error.issues[0]?.message ?? 'Invalid reminder settings.' });
      return;
    }

    const record = await setStreakReminderSettings(user.id, parseResult.data);
    if (!record) {
      res.status(500).json({ error: 'Could not save reminder settings.' });
      return;
    }
    res.json({ enabled: record.enabled, hour: record.hour, timezoneOffsetMinutes: record.timezoneOffsetMinutes });
  }));

  return router;
}
