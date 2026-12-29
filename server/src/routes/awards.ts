import { Router } from 'express';
import { evaluateAwards } from '../../../shared/awards';
import { getAwardStats } from '../database';
import { requireUser } from './authGuards';
import { asyncRoute } from './asyncRoute';

export function createAwardsRouter(): Router {
  const router = Router();

  router.get('/api/awards', asyncRoute(async (req, res) => {
    const user = await requireUser(req, res);
    if (!user) return;

    const stats = await getAwardStats(user.id);
    if (!stats) {
      res.status(500).json({ error: 'Could not load award progress.' });
      return;
    }

    res.json({ stats, awards: evaluateAwards(stats) });
  }));

  return router;
}
