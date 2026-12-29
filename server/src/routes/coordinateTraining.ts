import { Router, type RequestHandler } from 'express';
import { CoordinateTrainingStatsSchema } from '../../../shared/validation';
import {
  getCoordinateTrainingStats,
  upsertCoordinateTrainingStats,
} from '../database';
import { requireUser } from './authGuards';
import { asyncRoute } from './asyncRoute';

const EMPTY_STATS = {
  bestFindSquareTimedScore: 0,
  bestNameSquareTimedScore: 0,
  roundsPlayed: 0,
  totalCorrect: 0,
  totalWrong: 0,
  updatedAt: 0,
};

export interface CoordinateTrainingRouterDeps {
  requireTrustedWriteOriginMiddleware: RequestHandler;
}

export function createCoordinateTrainingRouter(deps: CoordinateTrainingRouterDeps): Router {
  const { requireTrustedWriteOriginMiddleware } = deps;
  const router = Router();

  router.get('/api/coordinate-training/stats', asyncRoute(async (req, res) => {
    const user = await requireUser(req, res);
    if (!user) return;
    const stats = await getCoordinateTrainingStats(user.id);
    res.json(stats ?? EMPTY_STATS);
  }));

  router.put('/api/coordinate-training/stats', requireTrustedWriteOriginMiddleware, asyncRoute(async (req, res) => {
    const user = await requireUser(req, res);
    if (!user) return;

    const parseResult = CoordinateTrainingStatsSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({ error: parseResult.error.issues[0]?.message ?? 'Invalid coordinate training stats.' });
      return;
    }

    const saved = await upsertCoordinateTrainingStats(user.id, parseResult.data);
    if (!saved) {
      res.status(500).json({ error: 'Could not save coordinate training stats.' });
      return;
    }
    res.json(saved);
  }));

  return router;
}
