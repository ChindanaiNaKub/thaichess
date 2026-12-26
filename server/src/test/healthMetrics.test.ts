import express from 'express';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createLeaderboardRouter } from '../routes/leaderboard';
import { MonitoringStore } from '../monitoring';
import { GameManager } from '../gameManager';

describe('health and metrics exposure', () => {
  let server: ReturnType<express.Express['listen']>;
  let baseUrl = '';
  const originalToken = process.env.METRICS_TOKEN;

  beforeEach(async () => {
    delete process.env.METRICS_TOKEN;
    const gameManager = new GameManager();
    gameManager.createGame({ initial: 300, increment: 0 });
    const app = express();
    app.use(createLeaderboardRouter({
      monitoring: new MonitoringStore(),
      getStartupState: () => 'ready',
      getStartupError: () => 'secret-startup-error',
      gameManager,
      getActiveSocketCount: () => 2,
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
    if (originalToken === undefined) delete process.env.METRICS_TOKEN;
    else process.env.METRICS_TOKEN = originalToken;
    if (!server) return;
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  });

  it('omits startup errors and database stats from public health', async () => {
    const response = await fetch(`${baseUrl}/api/health`);
    const payload = await response.json() as Record<string, unknown>;

    expect([200, 503]).toContain(response.status);
    expect(payload).not.toHaveProperty('startupError');
    expect(payload).not.toHaveProperty('databaseStats');
  });

  it('serves metrics on loopback and counts waiting rooms as active games', async () => {
    const response = await fetch(`${baseUrl}/api/metrics`);
    const body = await response.text();

    expect(response.status).toBe(200);
    expect(body).toContain('thaichess_active_games 1');
    expect(body).toContain('thaichess_socket_active_connections 2');
  });
});
