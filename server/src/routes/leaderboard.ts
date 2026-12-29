import { Router } from 'express';
import {
  getActivePlayers,
  getLeaderboard,
  getLeaderboardCount,
  getStats,
  pingDatabase,
} from '../database';
import type { MonitoringStore } from '../monitoring';
import type { GameManager } from '../gameManager';
import { logError } from '../logger';
import { normalizeLeaderboardLimit, normalizeLeaderboardPage } from '../leaderboardPagination';
import { timingSafeEqual } from 'crypto';
import { isTimePace } from '../../../shared/timePace';
import { asyncRoute } from './asyncRoute';

export type StartupState = 'starting' | 'ready' | 'error';

export interface LeaderboardRouterDeps {
  monitoring: MonitoringStore;
  getStartupState: () => StartupState;
  getStartupError: () => string | null;
  gameManager?: GameManager;
  getActiveSocketCount?: () => number;
}

export function createLeaderboardRouter(deps: LeaderboardRouterDeps): Router {
  const { monitoring, getStartupState } = deps;
  const router = Router();

  router.get('/api/leaderboard', asyncRoute(async (req, res) => {
    const rawPace = req.query.pace;
    const pace = rawPace === undefined ? null : typeof rawPace === 'string' && isTimePace(rawPace) ? rawPace : undefined;
    if (pace === undefined) {
      res.status(400).json({ error: 'Invalid pace' });
      return;
    }

    const page = normalizeLeaderboardPage(req.query.page as string | undefined);
    const limit = normalizeLeaderboardLimit(req.query.limit as string | undefined);
    const [players, total, activePlayers] = await Promise.all([
      getLeaderboard(limit, page * limit, pace),
      getLeaderboardCount(pace),
      getActivePlayers(5),
    ]);
    res.json({ players, total, page, limit, active_players: activePlayers });
  }));

  router.get('/api/stats', asyncRoute(async (_req, res) => {
    const stats = await getStats();
    res.json(stats);
  }));

  router.get('/api/metrics', (req, res) => {
    const metricsToken = process.env.METRICS_TOKEN?.trim();
    const providedToken = req.get('x-metrics-token') || req.query.token;
    const remoteAddress = req.ip || req.socket.remoteAddress || '';
    const loopback = remoteAddress === '127.0.0.1' || remoteAddress === '::1' || remoteAddress === '::ffff:127.0.0.1';
    const tokenOk = Boolean(metricsToken)
      && typeof providedToken === 'string'
      && providedToken.length === metricsToken!.length
      && timingSafeEqual(Buffer.from(providedToken), Buffer.from(metricsToken!));
    if (!loopback && !tokenOk) {
      res.status(404).json({ error: 'Not found' });
      return;
    }

    if (deps.gameManager) {
      const counts = deps.gameManager.getGameCounts();
      monitoring.setActiveGames(counts.waiting + counts.playing);
    }
    if (deps.getActiveSocketCount) {
      monitoring.setActiveSocketConnections(deps.getActiveSocketCount());
    }

    res.set('Content-Type', 'text/plain');
    res.send(monitoring.getPrometheusMetrics());
  });

  // Single health check — previously duplicated in index.ts; keep the live handler
  // (database connectivity check). The unreachable second handler was removed.
  router.get('/api/health', asyncRoute(async (_req, res) => {
    const health = {
      status: 'ok' as 'ok' | 'error',
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
      startupState: getStartupState(),
      dependencies: {
        database: 'unknown' as 'ok' | 'error',
      },
    };

    try {
      // Cheap connectivity check — a full-table aggregate here made every
      // health probe scan the games table.
      await pingDatabase();
      health.dependencies.database = 'ok';
    } catch (error) {
      health.dependencies.database = 'error';
      health.status = 'error';
      logError('health_check_database_failed', error);
    }

    const statusCode = health.status === 'ok' ? 200 : 503;
    res.status(statusCode).json(health);
  }));

  return router;
}
