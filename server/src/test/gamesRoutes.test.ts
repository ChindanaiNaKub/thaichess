import express from 'express';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createGamesRouter } from '../routes/games';
import { GameManager } from '../gameManager';

interface ValidationErrorResponse {
  error: string;
  details: Record<string, string[] | undefined>;
}

const databaseMocks = vi.hoisted(() => ({
  getGame: vi.fn(),
  getRecentGames: vi.fn(),
  getGameCount: vi.fn(),
  getBotPerformanceStats: vi.fn(),
  searchGames: vi.fn(),
  getOpeningStats: vi.fn(),
  getPositionGames: vi.fn(),
  saveCompletedGame: vi.fn(),
}));

vi.mock('../database', () => ({
  getGame: databaseMocks.getGame,
  getRecentGames: databaseMocks.getRecentGames,
  getGameCount: databaseMocks.getGameCount,
  getBotPerformanceStats: databaseMocks.getBotPerformanceStats,
  searchGames: databaseMocks.searchGames,
  getOpeningStats: databaseMocks.getOpeningStats,
  getPositionGames: databaseMocks.getPositionGames,
  saveCompletedGame: databaseMocks.saveCompletedGame,
}));

vi.mock('../auth', () => ({
  getAuthenticatedUser: vi.fn(async () => null),
  getAuthenticatedPlayer: vi.fn(async () => null),
}));

describe('games routes query validation', () => {
  let server: ReturnType<express.Express['listen']>;
  let baseUrl = '';

  beforeEach(async () => {
    databaseMocks.searchGames.mockResolvedValue({ games: [], total: 0 });
    databaseMocks.getOpeningStats.mockResolvedValue({ positionHash: 'abc', totalGames: 0, moves: [] });
    databaseMocks.getPositionGames.mockResolvedValue({ games: [], total: 0 });
    databaseMocks.getRecentGames.mockResolvedValue([]);
    databaseMocks.getGameCount.mockResolvedValue(0);
    databaseMocks.getBotPerformanceStats.mockResolvedValue({ bots: [] });

    const app = express();
    app.use(express.json());
    app.use(createGamesRouter({
      gameManager: {
        getGame: () => null,
        getPublicLiveGames: () => [],
      } as never,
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
    vi.clearAllMocks();
    await new Promise<void>((resolve, reject) => {
      server.close((error) => {
        if (error) {
          reject(error);
          return;
        }
        resolve();
      });
    });
  });

  it('rejects oversized JSON bodies', async () => {
    const app = express();
    app.use(express.json({ limit: '32kb' }));
    app.post('/api/echo', (req, res) => {
      res.json({ size: JSON.stringify(req.body).length });
    });
    app.use((error: { status?: number }, _req: express.Request, res: express.Response, next: express.NextFunction) => {
      if (error.status === 413) {
        res.status(413).json({ error: 'Payload too large' });
        return;
      }
      next(error);
    });

    const bodyServer = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
      const listening = app.listen(0, '127.0.0.1', () => resolve(listening));
    });
    const address = bodyServer.address();
    if (!address || typeof address === 'string') {
      throw new Error('Expected test server to listen on a port');
    }

    try {
      const response = await fetch(`http://127.0.0.1:${address.port}/api/echo`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ blob: 'x'.repeat(40_000) }),
      });
      expect(response.status).toBe(413);
    } finally {
      await new Promise<void>((resolve, reject) => {
        bodyServer.close((error) => (error ? reject(error) : resolve()));
      });
    }
  });

  it('rejects unauthenticated bot and local game saves', async () => {
    const botResponse = await fetch(`${baseUrl}/api/games/bot`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    const localResponse = await fetch(`${baseUrl}/api/games/local`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });

    expect(botResponse.status).toBe(401);
    expect(localResponse.status).toBe(401);
    expect(databaseMocks.saveCompletedGame).not.toHaveBeenCalled();
  });

  it('rejects invalid game search query parameters with 400', async () => {
    const response = await fetch(`${baseUrl}/api/games/search?gameMode=blitz`);
    const payload = await response.json() as ValidationErrorResponse;

    expect(response.status).toBe(400);
    expect(payload.error).toBe('Invalid game search query');
    expect(payload.details.gameMode).toBeTruthy();
    expect(databaseMocks.searchGames).not.toHaveBeenCalled();
  });

  it('coerces valid opening explorer queries before hitting the database', async () => {
    const statsResponse = await fetch(`${baseUrl}/api/openings/stats?position=hash-123`);
    expect(statsResponse.status).toBe(200);
    expect(databaseMocks.getOpeningStats).toHaveBeenCalledWith('hash-123');

    const gamesResponse = await fetch(`${baseUrl}/api/openings/games?position=hash-123&move=e2e4&page=1&limit=5`);
    expect(gamesResponse.status).toBe(200);
    expect(databaseMocks.getPositionGames).toHaveBeenCalledWith('hash-123', 'e2e4', 5, 5);
  });

  it('hides live private rooms from unauthenticated GET /api/game/:id', async () => {
    const gameManager = new GameManager();
    const room = gameManager.createGame({ initial: 300, increment: 0 }, { gameMode: 'private' });

    const app = express();
    app.use(createGamesRouter({ gameManager }));
    const liveServer = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
      const listening = app.listen(0, '127.0.0.1', () => resolve(listening));
    });
    const address = liveServer.address();
    if (!address || typeof address === 'string') {
      throw new Error('Expected test server to listen on a port');
    }

    try {
      const liveResponse = await fetch(`http://127.0.0.1:${address.port}/api/game/${room.id}`);
      expect(liveResponse.status).toBe(404);

      room.status = 'finished';
      const finishedResponse = await fetch(`http://127.0.0.1:${address.port}/api/game/${room.id}`);
      const finishedPayload = await finishedResponse.json() as { id: string; status: string; moves: unknown[] };
      expect(finishedResponse.status).toBe(200);
      expect(finishedPayload).toMatchObject({ id: room.id, status: 'finished' });
    } finally {
      await new Promise<void>((resolve, reject) => {
        liveServer.close((error) => (error ? reject(error) : resolve()));
      });
    }
  });

  it('loads recent games without move payloads unless full data is requested', async () => {
    const response = await fetch(`${baseUrl}/api/games/recent?page=0&limit=20&filter=all`);
    expect(response.status).toBe(200);
    expect(databaseMocks.getRecentGames).toHaveBeenCalledWith(20, 0, 'all', { includeMoves: false });

    const full = await fetch(`${baseUrl}/api/games/recent?page=0&limit=20&filter=all&include=full`);
    expect(full.status).toBe(200);
    expect(databaseMocks.getRecentGames).toHaveBeenCalledWith(20, 0, 'all', { includeMoves: true });
  });

  it('rejects one-character player searches before querying the database', async () => {
    const response = await fetch(`${baseUrl}/api/games/search?player=a`);
    const payload = await response.json() as ValidationErrorResponse;

    expect(response.status).toBe(400);
    expect(payload.error).toBe('Invalid game search query');
    expect(payload.details.player).toBeTruthy();
    expect(databaseMocks.searchGames).not.toHaveBeenCalled();
  });
});
