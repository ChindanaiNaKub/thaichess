import express from 'express';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createAnalysisRouter } from '../routes/analysis';
import { GameManager } from '../gameManager';
import type { TimeControl } from '../../../shared/types';

vi.mock('../database', () => ({
  recordFairPlayEvent: vi.fn(async () => ({ event: null, caseId: null })),
}));

vi.mock('../auth', () => ({
  clearSessionCookie: vi.fn(),
  getAuthenticatedUser: vi.fn(async () => null),
  hasAdminMfaAccess: vi.fn(() => false),
  getAuthenticatedPlayer: vi.fn(async () => ({ user: null, guestPlayerId: 'guest_fairplay' })),
}));

vi.mock('../engineGateway', () => ({
  analyzeGameWithEngine: vi.fn(),
  analyzePositionWithEngine: vi.fn(),
  getBotMoveWithEngine: vi.fn(),
}));

const timeControl: TimeControl = { initial: 300, increment: 0 };

describe('analysis fair-play gate for guests', () => {
  let server: ReturnType<express.Express['listen']>;
  let baseUrl = '';

  beforeEach(async () => {
    const gameManager = new GameManager();
    gameManager.startMatchedGame(timeControl, {
      white: { socketId: 'white-socket', playerId: 'guest_fairplay', userId: null, displayName: 'Guest', rating: null },
      black: { socketId: 'black-socket', playerId: 'other-player', userId: null, displayName: 'Other', rating: null },
      rated: true,
    });

    const passThrough: express.RequestHandler = (_req, _res, next) => next();
    const app = express();
    app.use(express.json());
    app.use(createAnalysisRouter({
      gameManager,
      analysisLimiter: passThrough,
      gameReviewLimiter: passThrough,
      positionAnalysisLimiter: passThrough,
      botMoveLimiter: passThrough,
    }));

    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const address = server.address();
        if (!address || typeof address === 'string') {
          throw new Error('Expected test server to listen on a port');
        }
        baseUrl = `http://127.0.0.1:${address.port}`;
        resolve();
      });
    });
  });

  afterEach(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  });

  it('blocks a guest in an active rated game from engine requests', async () => {
    const response = await fetch(`${baseUrl}/api/bot/move`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({}),
    });

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({
      error: 'Fair play restriction: analysis is disabled during active rated games.',
    });
  });
});
