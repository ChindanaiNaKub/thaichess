import { Router, type RequestHandler } from 'express';
import {
  isValidDayKey,
  summarizeDailyStreak,
  toDayKeyInTimeZone,
} from '../../../shared/dailyStreak';
import {
  DailyStreakVisibilitySchema,
  QualifyDailyStreakSchema,
} from '../../../shared/validation';
import {
  getDailyStreakRecord,
  qualifyDailyStreak,
  setDailyStreakHidden,
} from '../database';
import { requireUser } from './authGuards';

export interface DailyHabitsRouterDeps {
  requireTrustedWriteOriginMiddleware: RequestHandler;
}

function resolveRequestedDay(value: unknown): string | null {
  if (value === undefined || value === null || value === '') {
    return toDayKeyInTimeZone(new Date());
  }
  return isValidDayKey(value) ? value : null;
}

export function createDailyHabitsRouter(deps: DailyHabitsRouterDeps): Router {
  const { requireTrustedWriteOriginMiddleware } = deps;
  const router = Router();

  router.get('/api/streak', async (req, res) => {
    const user = await requireUser(req, res);
    if (!user) return;

    const day = resolveRequestedDay(req.query.day);
    if (!day) {
      res.status(400).json({ error: 'day must be a valid YYYY-MM-DD date.' });
      return;
    }

    const record = await getDailyStreakRecord(user.id);
    res.json(summarizeDailyStreak(record, day));
  });

  router.post('/api/streak/qualify', requireTrustedWriteOriginMiddleware, async (req, res) => {
    const user = await requireUser(req, res);
    if (!user) return;

    const parseResult = QualifyDailyStreakSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({ error: parseResult.error.issues[0]?.message ?? 'Invalid streak qualification payload.' });
      return;
    }

    const { day } = parseResult.data;
    const record = await qualifyDailyStreak(user.id, day);
    if (!record) {
      res.status(500).json({ error: 'Could not record the streak day.' });
      return;
    }

    res.json(summarizeDailyStreak(record, day));
  });

  router.post('/api/streak/visibility', requireTrustedWriteOriginMiddleware, async (req, res) => {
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
  });

  return router;
}
