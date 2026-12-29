import express from 'express';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createCoordinateTrainingRouter } from '../routes/coordinateTraining';

const databaseMocks = vi.hoisted(() => ({
  getCoordinateTrainingStats: vi.fn(),
  upsertCoordinateTrainingStats: vi.fn(),
}));

const authMocks = vi.hoisted(() => ({
  getAuthenticatedUser: vi.fn(),
  clearSessionCookie: vi.fn(),
}));

vi.mock('../database', () => databaseMocks);

vi.mock('../auth', () => ({
  getAuthenticatedUser: authMocks.getAuthenticatedUser,
  clearSessionCookie: authMocks.clearSessionCookie,
  hasAdminMfaAccess: vi.fn(() => false),
}));

const user = { id: 'user-1', role: 'user' };
const stats = {
  bestFindSquareTimedScore: 14,
  bestNameSquareTimedScore: 9,
  roundsPlayed: 3,
  totalCorrect: 30,
  totalWrong: 4,
  updatedAt: 100,
};

describe('coordinate training routes', () => {
  let server: ReturnType<express.Express['listen']>;
  let baseUrl = '';

  beforeEach(async () => {
    authMocks.getAuthenticatedUser.mockResolvedValue(user);
    databaseMocks.getCoordinateTrainingStats.mockResolvedValue(stats);
    databaseMocks.upsertCoordinateTrainingStats.mockResolvedValue(stats);

    const app = express();
    app.use(express.json());
    app.use(createCoordinateTrainingRouter({
      requireTrustedWriteOriginMiddleware: (_req, _res, next) => next(),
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

  it('returns 401 for guests', async () => {
    authMocks.getAuthenticatedUser.mockResolvedValue(null);
    const response = await fetch(`${baseUrl}/api/coordinate-training/stats`);
    expect(response.status).toBe(401);
  });

  it('round-trips signed-in stats', async () => {
    const getResponse = await fetch(`${baseUrl}/api/coordinate-training/stats`);
    expect(getResponse.status).toBe(200);
    expect(await getResponse.json()).toEqual(stats);

    const putResponse = await fetch(`${baseUrl}/api/coordinate-training/stats`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(stats),
    });
    expect(putResponse.status).toBe(200);
    expect(databaseMocks.upsertCoordinateTrainingStats).toHaveBeenCalledWith('user-1', stats);
  });

  it('rejects invalid payloads', async () => {
    const response = await fetch(`${baseUrl}/api/coordinate-training/stats`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...stats, bestFindSquareTimedScore: 201 }),
    });
    expect(response.status).toBe(400);
    expect(databaseMocks.upsertCoordinateTrainingStats).not.toHaveBeenCalled();
  });
});
