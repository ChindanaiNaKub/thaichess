import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

describe('database award stats', () => {
  let tempDir: string;
  const originalTursoDatabaseUrl = process.env.TURSO_DATABASE_URL;
  const originalTursoAuthToken = process.env.TURSO_AUTH_TOKEN;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'thaichess-awards-'));
    process.env.DATA_DIR = tempDir;
    process.env.TURSO_DATABASE_URL = '';
    process.env.TURSO_AUTH_TOKEN = '';
  });

  afterEach(() => {
    vi.resetModules();
    delete process.env.DATA_DIR;
    if (originalTursoDatabaseUrl === undefined) {
      delete process.env.TURSO_DATABASE_URL;
    } else {
      process.env.TURSO_DATABASE_URL = originalTursoDatabaseUrl;
    }
    if (originalTursoAuthToken === undefined) {
      delete process.env.TURSO_AUTH_TOKEN;
    } else {
      process.env.TURSO_AUTH_TOKEN = originalTursoAuthToken;
    }
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('returns zeroed or base stats for a brand new account', async () => {
    const database = await import('../database');
    await database.initDatabase();
    await database.upsertUserByEmail({ id: 'award-new', email: 'awardnew@example.com', role: 'user' });

    const stats = await database.getAwardStats('award-new');
    expect(stats).toMatchObject({
      ratedGames: 0,
      wins: 0,
      puzzlesSolved: 0,
      dailyPuzzlesSolved: 0,
      longestStreak: 0,
      rating: 500,
    });
  });

  it('aggregates games, puzzles, daily puzzles, and the best streak', async () => {
    const database = await import('../database');
    await database.initDatabase();
    await database.upsertUserByEmail({ id: 'award-1', email: 'award1@example.com', role: 'user' });

    await database.qualifyDailyStreak('award-1', '2026-12-01');
    await database.qualifyDailyStreak('award-1', '2026-12-02');
    await database.qualifyDailyStreak('award-1', '2026-12-03');
    await database.qualifyDailyStreak('award-1', '2026-12-10');

    await database.markPuzzleCompleted('award-1', 11);
    await database.markPuzzleCompleted('award-1', 12);
    await database.markDailyPuzzleSolved('award-1', '2026-12-01', 11);

    const { db } = await import('../database/connection');
    await db.execute({
      sql: 'UPDATE users SET rated_games = 1, wins = 1, rating = 524 WHERE id = ?',
      args: ['award-1'],
    });

    const stats = await database.getAwardStats('award-1');
    expect(stats).toMatchObject({
      ratedGames: 1,
      wins: 1,
      puzzlesSolved: 2,
      dailyPuzzlesSolved: 1,
      longestStreak: 3,
      rating: 524,
    });
  });

  it('returns null for an unknown user', async () => {
    const database = await import('../database');
    await database.initDatabase();
    expect(await database.getAwardStats('missing-user')).toBeNull();
  });
});
