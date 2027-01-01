import express from 'express';
import type { Client } from '@libsql/client';
import { createClient } from '@libsql/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { analyzeGameWithPositionEngine, type GameAnalysis } from '../../../shared/analysis';
import { createInitialGameState, makeMove } from '../../../shared/engine';
import { buildReviewPositionSnapshots, DEFAULT_BULK_REVIEW_MOVETIME_MS } from '../../../shared/gameAnalysisCache';
import type { Move } from '../../../shared/types';

const authHolder = vi.hoisted(() => ({
  user: null as { id: string; email: string; username?: string | null } | null,
}));

const libsqlHolder = vi.hoisted(() => ({
  execute: null as null | ((statement: unknown) => Promise<unknown>),
}));

vi.mock('../auth', () => ({
  clearSessionCookie: vi.fn(),
  getAuthenticatedUser: vi.fn(async () => authHolder.user),
  getAuthenticatedPlayer: vi.fn(async () => null),
  hasAdminMfaAccess: vi.fn(() => false),
}));

vi.mock('../database/connection', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../database/connection')>();
  return {
    ...actual,
    db: {
      execute: (statement: unknown) => {
        if (!libsqlHolder.execute) throw new Error('test database client not ready');
        return libsqlHolder.execute(statement);
      },
    },
  };
});

vi.mock('../engineGateway', () => ({
  analyzeGameWithEngine: vi.fn(),
  analyzePositionWithEngine: vi.fn(),
  getBotMoveWithEngine: vi.fn(),
}));

import { getSharedGameReview, saveSharedGameReview } from '../database/analysisCache';
import { createAnalysisRouter } from '../routes/analysis';
import { GameManager } from '../gameManager';

let client: Client;

beforeEach(async () => {
  authHolder.user = { id: 'user-1', email: 'u@example.com', username: null };
  client = createClient({ url: ':memory:' });
  libsqlHolder.execute = (statement: unknown) => client.execute(statement as Parameters<Client['execute']>[0]);
  await client.execute(`
    CREATE TABLE game_analyses (
      cache_key TEXT PRIMARY KEY,
      game_id TEXT,
      moves_hash TEXT NOT NULL,
      movetime_ms INTEGER,
      depth INTEGER,
      engine_label TEXT NOT NULL,
      engine_source TEXT NOT NULL,
      analysis_json TEXT NOT NULL,
      created_at INTEGER DEFAULT (unixepoch()),
      updated_at INTEGER DEFAULT (unixepoch())
    )
  `);
  await client.execute('CREATE INDEX IF NOT EXISTS idx_game_analyses_game_id ON game_analyses(game_id, updated_at DESC)');
  await client.execute('CREATE INDEX IF NOT EXISTS idx_game_analyses_moves_hash ON game_analyses(moves_hash, updated_at DESC)');
});

function sampleMoves(targetCount: number): Move[] {
  let state = createInitialGameState(0, 0, 'legacy-playok');
  const squares: Array<{ row: number; col: number }> = [];
  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 8; col += 1) squares.push({ row, col });
  }

  const moves: Move[] = [];
  for (let i = 0; i < targetCount; i += 1) {
    let found: { move: Move; state: ReturnType<typeof createInitialGameState> } | null = null;
    const offset = (i * 13) % squares.length;
    const toOffset = (offset + 19 + i) % squares.length;

    for (let a = 0; a < squares.length && !found; a += 1) {
      const from = squares[(offset + a) % squares.length];
      for (let b = 0; b < squares.length; b += 1) {
        const to = squares[(toOffset + b) % squares.length];
        const next = makeMove(state, from, to);
        if (next) {
          found = { move: { from, to }, state: next };
          break;
        }
      }
    }

    if (!found) break;
    moves.push(found.move);
    state = found.state;
  }
  return moves;
}

async function buildSampleAnalysis(moves: Move[], principalVariationCount = 3): Promise<GameAnalysis> {
  const pv: string[] = Array.from({ length: principalVariationCount }, (_, i) => (
    ['b1c3', 'g1f3', 'c6c5', 'b8d7', 'd6d5', 'f6g4', 'a2e1', 'g5h4', 'f3g7', 'h7h5', 'c6b4', 'c7g7'][i] ?? 'b1c3'
  ));
  return analyzeGameWithPositionEngine(moves, (snapshot) => {
    const text = JSON.stringify(snapshot.board) + snapshot.turn;
    let h = 17;
    for (let i = 0; i < text.length; i += 1) h = (h * 31 + text.charCodeAt(i)) % 4000;
    const score = ((h - 2000) % 900) * (snapshot.turn === 'black' ? -1 : 1);
    return Promise.resolve({
      evaluation: score * (snapshot.turn === 'black' ? -1 : 1), // white POV normalized below
      bestMove: snapshot.turn === 'white' ? { from: { row: 2, col: 0 }, to: { row: 3, col: 0 } } : null,
      principalVariation: pv,
      stats: { source: 'local', depth: 12 },
    });
  },
  undefined,
  { label: 'Browser Fairy-Stockfish', source: 'local', confidence: 'authoritative' });
}

function createTestApp() {
  const app = express();
  app.use('/api/analysis/game/cache', (req, res, next) => {
    if (req.path === '/') {
      express.json({ limit: '256kb' })(req, res, next);
      return;
    }
    next();
  });
  app.use(express.json({ limit: '32kb' }));

  const passThrough: express.RequestHandler = (_req, _res, next) => next();
  app.use(createAnalysisRouter({
    gameManager: new GameManager(),
    analysisLimiter: passThrough,
    gameReviewLimiter: passThrough,
    positionAnalysisLimiter: passThrough,
    botMoveLimiter: passThrough,
  }));

  return app;
}

async function withServer<T>(app: express.Express, fn: (baseUrl: string) => Promise<T>): Promise<T> {
  const server = app.listen(0, '127.0.0.1');
  await new Promise<void>(resolve => {
    if (server.listening) resolve();
    else server.once('listening', () => resolve());
  });
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('invalid server address');
  try {
    return await fn(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise<void>((resolve, reject) => server.close(err => (err ? reject(err) : resolve())));
  }
}

describe('shared game review cache DB helpers', () => {
  it('round-trips reviews by exact moves and keeps first write immutable', async () => {
    const moves = sampleMoves(8);
    const first = await buildSampleAnalysis(moves);
    // Slightly altered bestMove copy simulates an independent second run.
    const second: GameAnalysis = { ...first, whiteAccuracy: 99, moves: first.moves.map(m => ({ ...m, evalAfter: m.evalAfter + 3 })) };

    await saveSharedGameReview({ moves, gameId: 'game-a', rulesProfile: 'legacy-playok', movetimeMs: 200, analysis: first });
    await saveSharedGameReview({ moves, gameId: 'game-b', rulesProfile: 'legacy-playok', movetimeMs: 200, analysis: second });

    const found = await getSharedGameReview({ moves, rulesProfile: 'legacy-playok' });
    expect(found).not.toBeNull();
    expect(found!.whiteAccuracy).toBe(first.whiteAccuracy);
    expect(found!.moves.map(m => m.evalAfter)).toEqual(first.moves.map(m => m.evalAfter));
  });

  it('separates rules profiles and reuses cached review across budgets using at most one row', async () => {
    const moves = sampleMoves(6);
    const analysis = await buildSampleAnalysis(moves);
    await saveSharedGameReview({ moves, rulesProfile: 'legacy-playok', movetimeMs: 150, analysis });
    await saveSharedGameReview({ moves, rulesProfile: 'legacy-playok', movetimeMs: 600, analysis });

    expect(await getSharedGameReview({ moves, rulesProfile: 'legacy-playok' })).not.toBeNull();
    expect(await getSharedGameReview({ moves, rulesProfile: 'federation-2569' })).toBeNull();

    const countResult = await client.execute('SELECT COUNT(*) AS c FROM game_analyses');
    expect(Number(countResult.rows[0].c)).toBe(1);
  });

  it('uses the moves_hash index only on shared cache lookup SQL (bounded Turso row scans)', async () => {
    await client.execute({
      sql: 'INSERT INTO game_analyses (cache_key, moves_hash, engine_label, engine_source, analysis_json) VALUES (?, ?, ?, ?, ?)',
      args: ['game-review:v1:legacy-playok:0-deadbeef', '0-deadbeef', 'Browser', 'local', '{"moves":[],"evaluations":[]}'],
    });
    const suffix = ':legacy-playok:0-deadbeef';
    const plan = await client.execute({
      sql: `
        EXPLAIN QUERY PLAN
        SELECT cache_key, analysis_json FROM game_analyses
        WHERE moves_hash = ? AND substr(cache_key, -?) = ? LIMIT 1
      `,
      args: ['0-deadbeef', suffix.length, suffix],
    });
    const planText = plan.rows.map(row => Object.values(row).join(' ')).join(' | ');
    expect(planText).toContain('idx_game_analyses_moves_hash');
    expect(planText).toContain('moves_hash=?');
  });
});

describe('shared game review cache routes', () => {
  it('serves shared lookups to unauthenticated users and returns null analysis for illegal moves', async () => {
    const moves = sampleMoves(6);
    authHolder.user = null;
    const analysis = await buildSampleAnalysis(moves);
    await saveSharedGameReview({ moves, movetimeMs: DEFAULT_BULK_REVIEW_MOVETIME_MS, analysis });

    await withServer(createTestApp(), async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/analysis/game/cache/lookup`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ moves, movetimeMs: 200 }),
      });
      expect(res.status).toBe(200);
      const lookupBody = await res.json() as { analysis?: { moves: unknown[] } | null };
      expect(lookupBody.analysis?.moves).toHaveLength(moves.length);

      const illegalRes = await fetch(`${baseUrl}/api/analysis/game/cache/lookup`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ moves: [{ from: { row: 0, col: 0 }, to: { row: 7, col: 7 } }] }),
      });
      expect(illegalRes.status).toBe(200);
      const illegalBody = await illegalRes.json() as { analysis?: unknown };
      expect(illegalBody.analysis).toBeNull();

      const badSchema = await fetch(`${baseUrl}/api/analysis/game/cache/lookup`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{}',
      });
      expect(badSchema.status).toBe(400);
    });
  });

  it('requires authentication to write and rejects illegal moves', async () => {
    const moves = sampleMoves(3);
    authHolder.user = null;

    await withServer(createTestApp(), async (baseUrl) => {
      const unauth = await fetch(`${baseUrl}/api/analysis/game/cache`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ moves, positions: [{ evaluation: 0, bestMove: null }].concat(moves.map(() => ({ evaluation: 0, bestMove: null }))) }),
      });
      expect(unauth.status).toBe(401);

      authHolder.user = { id: 'u1', email: 'u1@example.com', username: null };
      const illegal = await fetch(`${baseUrl}/api/analysis/game/cache`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          moves: [{ from: { row: 0, col: 0 }, to: { row: 7, col: 7 } }],
          positions: [{ evaluation: 0, bestMove: null }, { evaluation: 0, bestMove: null }],
          movetimeMs: 200,
        }),
      });
      expect(illegal.status).toBe(400);

      // Positions count mismatch with `moves.length + 1` is a Zod rejection.
      const mismatch = await fetch(`${baseUrl}/api/analysis/game/cache`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ moves, positions: [{ evaluation: 0, bestMove: null }], movetimeMs: 200 }),
      });
      expect(mismatch.status).toBe(400);
    });
  });

  it('accepts payloads above global 32kb limit and rebuilds derived summary server-side', async () => {
    const workingMoves = sampleMoves(230);
    const { snapshots } = buildReviewPositionSnapshots(workingMoves);
    const uciPool = ['b1c3', 'g1f3', 'c6c5', 'b8d7', 'd6d5', 'f6g4', 'a3e4', 'g5h4', 'f3g5', 'h7h5', 'c6b4', 'c7g5'];
    const positions = snapshots.map((_, i) => ({
      evaluation: (i * 37) % 300 - 50,
      mate: null,
      bestMove: i % 5 === 0 ? null : { from: { row: 2, col: 0 }, to: { row: 3, col: 0 } },
      principalVariation: Array.from({ length: 12 }, (_, k) => uciPool[(i + k) % uciPool.length]),
      stats: { source: 'local' as const, depth: 12 },
    }));
    const payloadString = JSON.stringify({
      moves: workingMoves.map(m => ({
        from: m.from,
        to: m.to,
        ...(m.promotion ? { promotion: m.promotion } : {}),
      })),
      positions,
      movetimeMs: 200,
    });
    expect(payloadString.length).toBeGreaterThan(32 * 1024);

    authHolder.user = { id: 'u-save', email: 'save@example.com', username: null };

    await withServer(createTestApp(), async (baseUrl) => {
      const saveRes = await fetch(`${baseUrl}/api/analysis/game/cache`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: payloadString,
      });
      expect(saveRes.status).toBe(200);
      expect(await saveRes.json()).toEqual({ ok: true });

      const lookupRes = await fetch(`${baseUrl}/api/analysis/game/cache/lookup`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ moves: workingMoves, movetimeMs: 200 }),
      });
      expect(lookupRes.status).toBe(200);
      const { analysis } = await lookupRes.json() as { analysis: GameAnalysis };
      expect(analysis.moves).toHaveLength(workingMoves.length);

      const countWhite = Object.values(analysis.summary.white).reduce((a, b) => a + b, 0);
      const countBlack = Object.values(analysis.summary.black).reduce((a, b) => a + b, 0);
      const whiteCount = workingMoves.filter((_, i) => i % 2 === 0).length;
      const blackCount = workingMoves.length - whiteCount;
      expect(countWhite).toBe(whiteCount);
      expect(countBlack).toBe(blackCount);
      expect(analysis.whiteAccuracy).toBeGreaterThan(0);
    });
  });
});
