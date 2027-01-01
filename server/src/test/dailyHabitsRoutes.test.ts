import express from 'express';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDailyHabitsRouter } from '../routes/dailyHabits';

const databaseMocks = vi.hoisted(() => ({
  getDailyStreakRecord: vi.fn(),
  qualifyDailyStreak: vi.fn(),
  setDailyStreakHidden: vi.fn(),
  markDailyPuzzleSolved: vi.fn(),
  completeDailyPuzzle: vi.fn(),
  getDailyPuzzleCompletions: vi.fn(),
  advanceFriendStreaksForUser: vi.fn(),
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

describe('daily habits routes', () => {
  let server: ReturnType<express.Express['listen']>;
  let baseUrl = '';

  beforeEach(async () => {
    authMocks.getAuthenticatedUser.mockResolvedValue(user);
    databaseMocks.getDailyStreakRecord.mockResolvedValue({
      userId: 'user-1',
      currentStreak: 4,
      longestStreak: 6,
      lastDay: '2026-12-27',
      hidden: false,
      updatedAt: 0,
    });
    databaseMocks.qualifyDailyStreak.mockResolvedValue({
      userId: 'user-1',
      currentStreak: 5,
      longestStreak: 6,
      lastDay: '2026-12-28',
      hidden: false,
      updatedAt: 0,
    });
    databaseMocks.setDailyStreakHidden.mockResolvedValue({
      userId: 'user-1',
      currentStreak: 5,
      longestStreak: 6,
      lastDay: '2026-12-28',
      hidden: true,
      updatedAt: 0,
    });
    databaseMocks.markDailyPuzzleSolved.mockResolvedValue({ alreadyCompleted: false });
    databaseMocks.completeDailyPuzzle.mockResolvedValue({
      alreadyCompleted: false,
      record: {
        userId: 'user-1',
        currentStreak: 5,
        longestStreak: 6,
        lastDay: '2026-12-28',
        hidden: false,
        updatedAt: 0,
      },
    });
    databaseMocks.getDailyPuzzleCompletions.mockResolvedValue([]);

    const app = express();
    app.use(express.json());
    app.use(createDailyHabitsRouter({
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

  it('rejects an invalid day key and requires authentication', async () => {
    const invalid = await fetch(`${baseUrl}/api/streak?day=2026-02-30`);
    expect(invalid.status).toBe(400);

    authMocks.getAuthenticatedUser.mockResolvedValue(null);
    const unauthenticated = await fetch(`${baseUrl}/api/streak?day=2026-12-28`);
    expect(unauthenticated.status).toBe(401);
  });

  it('summarizes the signed-in user streak for the requested day', async () => {
    const response = await fetch(`${baseUrl}/api/streak?day=2026-12-28`);
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body).toMatchObject({
      currentStreak: 4,
      state: 'active',
      qualifiedToday: false,
      nextMilestone: 7,
    });
  });

  it('qualifies a day, validates the payload, and rejects bad actions', async () => {
    const badDay = await fetch(`${baseUrl}/api/streak/qualify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ day: '2026-12-28', action: 'teleport' }),
    });
    expect(badDay.status).toBe(400);

    const response = await fetch(`${baseUrl}/api/streak/qualify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ day: '2026-12-28', action: 'puzzle' }),
    });
    expect(response.status).toBe(200);
    expect(databaseMocks.qualifyDailyStreak).toHaveBeenCalledWith('user-1', '2026-12-28');
    expect(await response.json()).toMatchObject({ currentStreak: 5, qualifiedToday: true });
  });

  it('toggles the streak visibility', async () => {
    const response = await fetch(`${baseUrl}/api/streak/visibility`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ hidden: true }),
    });
    expect(response.status).toBe(200);
    expect(databaseMocks.setDailyStreakHidden).toHaveBeenCalledWith('user-1', true);
    expect(await response.json()).toEqual({ ok: true, hidden: true });
  });

  it('records a daily puzzle completion and returns the updated streak', async () => {
    const response = await fetch(`${baseUrl}/api/daily-puzzle/complete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ day: '2026-12-28', puzzleId: 42 }),
    });
    expect(response.status).toBe(200);
    expect(databaseMocks.completeDailyPuzzle).toHaveBeenCalledWith('user-1', '2026-12-28', 42);
    expect(databaseMocks.advanceFriendStreaksForUser).toHaveBeenCalledWith('user-1', '2026-12-28');
    expect(await response.json()).toMatchObject({
      ok: true,
      alreadyCompleted: false,
      streak: { currentStreak: 5, qualifiedToday: true },
    });
  });

  it('defaults the completion window to the last seven days and enforces widening limits', async () => {
    const response = await fetch(`${baseUrl}/api/daily-puzzle/completions?to=2026-12-28`);
    expect(response.status).toBe(200);
    expect(databaseMocks.getDailyPuzzleCompletions).toHaveBeenCalledWith('user-1', '2026-12-22', '2026-12-28');

    const tooWide = await fetch(`${baseUrl}/api/daily-puzzle/completions?from=2026-01-01&to=2026-12-28`);
    expect(tooWide.status).toBe(400);
  });
});
