import express from 'express';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createLeaderboardRouter } from '../routes/leaderboard';
import { MonitoringStore } from '../monitoring';

const databaseMocks = vi.hoisted(() => ({
  getLeaderboard: vi.fn(),
  getLeaderboardCount: vi.fn(),
  getActivePlayers: vi.fn(),
  getStats: vi.fn(),
  pingDatabase: vi.fn(),
}));

vi.mock('../database', () => databaseMocks);

describe('leaderboard route pace filter', () => {
  let server: ReturnType<express.Express['listen']>;
  let baseUrl = '';

  beforeEach(async () => {
    vi.clearAllMocks();
    databaseMocks.getLeaderboard.mockResolvedValue([]);
    databaseMocks.getLeaderboardCount.mockResolvedValue(0);
    databaseMocks.getActivePlayers.mockResolvedValue([]);

    const app = express();
    app.use(createLeaderboardRouter({
      monitoring: new MonitoringStore(),
      getStartupState: () => 'ready',
      getStartupError: () => null,
    }));

    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const address = server.address();
        if (!address || typeof address === 'string') throw new Error('Expected test server');
        baseUrl = `http://127.0.0.1:${address.port}`;
        resolve();
      });
    });
  });

  afterEach(async () => {
    if (!server) return;
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  });

  it('rejects unknown paces with 400', async () => {
    const response = await fetch(`${baseUrl}/api/leaderboard?pace=hyperbullet`);

    expect(response.status).toBe(400);
    expect(databaseMocks.getLeaderboard).not.toHaveBeenCalled();
  });

  it('forwards a valid pace to both leaderboard queries', async () => {
    const response = await fetch(`${baseUrl}/api/leaderboard?pace=blitz&page=1&limit=25`);

    expect(response.status).toBe(200);
    expect(databaseMocks.getLeaderboard).toHaveBeenCalledWith(25, 25, 'blitz');
    expect(databaseMocks.getLeaderboardCount).toHaveBeenCalledWith('blitz');
    expect(databaseMocks.getLeaderboardCount).not.toHaveBeenCalledWith(null);
  });
});
