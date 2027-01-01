import { Router, type RequestHandler } from 'express';
import type { AuthUser } from '../database';
import { getSharedGameReview, recordFairPlayEvent, saveSharedGameReview } from '../database';
import { getAuthenticatedPlayer, getAuthenticatedUser } from '../auth';
import { analyzeGameWithEngine, analyzePositionWithEngine, getBotMoveWithEngine } from '../engineGateway';
import type { GameManager } from '../gameManager';
import { logError, logWarn } from '../logger';
import { analyzeGameWithPositionEngine } from '../../../shared/analysis';
import { analysisPositionHash, deserializeAnalysisPosition, type PositionAnalysisResult } from '../../../shared/engineAdapter';
import { buildReviewPositionSnapshots, DEFAULT_BULK_REVIEW_MOVETIME_MS } from '../../../shared/gameAnalysisCache';
import type { Move } from '../../../shared/types';
import {
  AnalyzeGameSchema,
  AnalyzePositionSchema,
  BotMoveSchema,
  LookupGameReviewCacheSchema,
  SaveGameReviewCacheSchema,
} from '../../../shared/validation';
import { requireUser } from './authGuards';
import { asyncRoute } from './asyncRoute';

export interface AnalysisRouterDeps {
  gameManager: GameManager;
  analysisLimiter: RequestHandler;
  gameReviewLimiter: RequestHandler;
  positionAnalysisLimiter: RequestHandler;
  botMoveLimiter?: RequestHandler;
  requireTrustedWriteOriginMiddleware?: RequestHandler;
}

async function enforceAnalysisFairPlayPolicy(
  gameManager: GameManager,
  req: Parameters<RequestHandler>[0],
  res: Parameters<RequestHandler>[1],
  user?: AuthUser | null,
) {
  const analysisUser = user ?? await getAuthenticatedUser(req);
  const guestPlayerId = analysisUser ? null : (await getAuthenticatedPlayer(req))?.guestPlayerId ?? null;
  const playerId = analysisUser?.id ?? guestPlayerId;
  if (!playerId) return false;

  const activeGameId = gameManager.getBlockingPlayerGame(playerId);
  if (!activeGameId) return false;

  const room = gameManager.getGame(activeGameId);
  if (!room || room.status !== 'playing' || !room.rated) return false;

  if (analysisUser) {
    await recordFairPlayEvent({
      userId: analysisUser.id,
      type: 'analysis_blocked',
      gameId: activeGameId,
      metadata: {
        path: req.path,
        method: req.method,
        ip: req.ip,
      },
    });
  }

  logWarn('fair_play_analysis_blocked', {
    userId: analysisUser?.id ?? null,
    guestPlayerId,
    gameId: activeGameId,
    path: req.path,
    ip: req.ip,
  });
  res.status(403).json({ error: 'Fair play restriction: analysis is disabled during active rated games.' });
  return true;
}

export function createAnalysisRouter(deps: AnalysisRouterDeps): Router {
  const { gameManager, analysisLimiter, gameReviewLimiter, positionAnalysisLimiter } = deps;
  const botMoveLimiter = deps.botMoveLimiter ?? analysisLimiter;
  const requireTrustedWriteOriginMiddleware = deps.requireTrustedWriteOriginMiddleware
    ?? ((_req, _res, next) => next());
  const router = Router();

  router.post('/api/analysis/game', analysisLimiter, gameReviewLimiter, asyncRoute(async (req, res) => {
    const user = await requireUser(req, res);
    if (!user) return;
    if (await enforceAnalysisFairPlayPolicy(gameManager, req, res, user)) return;

    const parseResult = AnalyzeGameSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({ error: 'Invalid analysis request.' });
      return;
    }

    const { analysisId, moves, depth, movetimeMs, rulesProfile } = parseResult.data;
    try {
      const analysis = await analyzeGameWithEngine(moves as Move[], { analysisId, depth, movetimeMs, rulesProfile });
      res.json({ analysis });
    } catch (error) {
      logError('analysis_game_failed', error, {
        moveCount: moves.length,
        depth: depth ?? null,
        movetimeMs: movetimeMs ?? null,
        ip: req.ip,
      });
      res.status(503).json({ error: 'Analysis failed. Please try again later.' });
    }
  }));

  router.post('/api/analysis/game/cache/lookup', asyncRoute(async (req, res) => {
    const parseResult = LookupGameReviewCacheSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({ error: 'Invalid review cache lookup.' });
      return;
    }
    if (await enforceAnalysisFairPlayPolicy(gameManager, req, res)) return;

    const { moves, movetimeMs } = parseResult.data;
    const rulesProfile = parseResult.data.rulesProfile ?? 'legacy-playok';
    const replay = buildReviewPositionSnapshots(moves as Move[], rulesProfile);
    if (replay.moves.length !== moves.length) {
      res.json({ analysis: null });
      return;
    }

    const analysis = await getSharedGameReview({
      moves: replay.moves,
      rulesProfile,
      movetimeMs: movetimeMs ?? DEFAULT_BULK_REVIEW_MOVETIME_MS,
    });
    res.json({ analysis: analysis ?? null });
  }));

  router.post('/api/analysis/game/cache', requireTrustedWriteOriginMiddleware, analysisLimiter, asyncRoute(async (req, res) => {
    const user = await requireUser(req, res);
    if (!user) return;
    if (await enforceAnalysisFairPlayPolicy(gameManager, req, res, user)) return;

    const parseResult = SaveGameReviewCacheSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({ error: 'Invalid review cache payload.' });
      return;
    }

    const { analysisId, moves, positions } = parseResult.data;
    const rulesProfile = parseResult.data.rulesProfile ?? 'legacy-playok';
    const movetimeMs = parseResult.data.movetimeMs ?? DEFAULT_BULK_REVIEW_MOVETIME_MS;
    const replay = buildReviewPositionSnapshots(moves as Move[], rulesProfile);
    if (replay.moves.length !== moves.length || replay.snapshots.length !== positions.length) {
      res.status(400).json({ error: 'Moves must form a legal game sequence.' });
      return;
    }

    const positionMap = new Map<string, PositionAnalysisResult>();
    for (let index = 0; index < replay.snapshots.length; index += 1) {
      const item = positions[index];
      positionMap.set(analysisPositionHash(replay.snapshots[index]), {
        evaluation: item.evaluation,
        mate: item.mate ?? null,
        bestMove: item.bestMove,
        principalVariation: item.principalVariation ?? [],
        stats: item.stats ?? { source: 'local' },
      });
    }

    // Derived fields are rebuilt on server so client math cannot inject arbitrary classifications or summaries.
    const fallbackPosition: PositionAnalysisResult = {
      evaluation: 0,
      mate: null,
      bestMove: null,
      principalVariation: [],
      stats: { source: 'local' },
    };
    const analysis = await analyzeGameWithPositionEngine(
      replay.moves,
      snapshot => Promise.resolve(positionMap.get(analysisPositionHash(snapshot)) ?? fallbackPosition),
      undefined,
      { label: 'Browser Fairy-Stockfish', source: 'local', confidence: 'authoritative' },
      rulesProfile,
    );

    await saveSharedGameReview({
      gameId: analysisId ?? null,
      moves: replay.moves,
      rulesProfile,
      movetimeMs,
      analysis,
    });

    res.json({ ok: true });
  }));

  router.post('/api/analysis/game/stream', analysisLimiter, gameReviewLimiter, asyncRoute(async (req, res) => {
    const user = await requireUser(req, res);
    if (!user) return;
    if (await enforceAnalysisFairPlayPolicy(gameManager, req, res, user)) return;

    const parseResult = AnalyzeGameSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({ error: 'Invalid analysis request.' });
      return;
    }
    const { analysisId, moves, depth, movetimeMs, rulesProfile } = parseResult.data;

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    let closed = false;
    req.on('close', () => {
      closed = true;
    });

    const writeEvent = (event: 'progress' | 'result' | 'error', payload: unknown) => {
      if (closed) return;
      res.write(`event: ${event}\n`);
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    };

    try {
      const analysis = await analyzeGameWithEngine(
        moves as Move[],
        { analysisId, depth, movetimeMs, rulesProfile },
        progress => writeEvent('progress', { progress }),
      );
      writeEvent('result', { analysis });
      res.end();
    } catch (error) {
      logError('analysis_game_stream_failed', error, {
        moveCount: moves.length,
        depth: depth ?? null,
        movetimeMs: movetimeMs ?? null,
        ip: req.ip,
      });
      writeEvent('error', {
        message: 'Analysis failed. Please try again later.',
      });
      res.end();
    }
  }));

  router.post('/api/analysis/position', analysisLimiter, positionAnalysisLimiter, asyncRoute(async (req, res) => {
    const user = await requireUser(req, res);
    if (!user) return;
    if (await enforceAnalysisFairPlayPolicy(gameManager, req, res, user)) return;

    const parseResult = AnalyzePositionSchema.safeParse(req.body);
    if (!parseResult.success) {
      const flattened = parseResult.error.flatten();
      const positionError = flattened.fieldErrors.position?.[0];
      const formError = flattened.formErrors[0];
      const errorMessage = positionError || formError || 'Valid position is required.';
      res.status(400).json({ error: errorMessage });
      return;
    }

    const { position, counting, depth, movetimeMs, nodes, multipv } = parseResult.data;
    const snapshot = deserializeAnalysisPosition(position, counting);

    if (!snapshot) {
      res.status(400).json({ error: 'Valid position is required.' });
      return;
    }

    const analysis = await analyzePositionWithEngine(snapshot, {
      depth,
      movetimeMs,
      nodes,
    }, multipv);

    res.json(analysis);
  }));

  router.post('/api/bot/move', requireTrustedWriteOriginMiddleware, botMoveLimiter, asyncRoute(async (req, res) => {
    const player = await getAuthenticatedPlayer(req);
    if (!player) {
      res.status(401).json({ error: 'Sign in or start a guest session before requesting a bot move.' });
      return;
    }
    if (await enforceAnalysisFairPlayPolicy(gameManager, req, res)) return;

    const parseResult = BotMoveSchema.safeParse(req.body);
    if (!parseResult.success) {
      const flattened = parseResult.error.flatten();
      const positionError = flattened.fieldErrors.position?.[0];
      const formError = flattened.formErrors[0];
      const errorMessage = positionError || formError || 'Valid position is required.';
      res.status(400).json({ error: errorMessage });
      return;
    }

    const { position, counting, level, botId } = parseResult.data;
    const snapshot = deserializeAnalysisPosition(position, counting);

    if (!snapshot) {
      res.status(400).json({ error: 'Valid position is required.' });
      return;
    }

    try {
      const result = await getBotMoveWithEngine(snapshot, level, botId);
      res.json(result);
    } catch (error) {
      res.status(503).json({
        error: error instanceof Error ? error.message : 'Bot engine is unavailable.',
      });
    }
  }));

  return router;
}
