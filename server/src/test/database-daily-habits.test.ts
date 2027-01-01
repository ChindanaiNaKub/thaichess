import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

describe('database daily streak and daily puzzle persistence', () => {
  let tempDir: string;
  const originalTursoDatabaseUrl = process.env.TURSO_DATABASE_URL;
  const originalTursoAuthToken = process.env.TURSO_AUTH_TOKEN;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'thaichess-daily-habits-'));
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

  it('starts a streak at one and is idempotent within the same day', async () => {
    const database = await import('../database');
    await database.initDatabase();
    await database.upsertUserByEmail({ id: 'streak-1', email: 'streak1@example.com', role: 'user' });

    const first = await database.qualifyDailyStreak('streak-1', '2026-12-01');
    expect(first).toMatchObject({ currentStreak: 1, longestStreak: 1, lastDay: '2026-12-01' });

    const again = await database.qualifyDailyStreak('streak-1', '2026-12-01');
    expect(again).toMatchObject({ currentStreak: 1, longestStreak: 1, lastDay: '2026-12-01' });
  });

  it('increments on consecutive days and keeps the longest streak', async () => {
    const database = await import('../database');
    await database.initDatabase();
    await database.upsertUserByEmail({ id: 'streak-2', email: 'streak2@example.com', role: 'user' });

    await database.qualifyDailyStreak('streak-2', '2026-12-01');
    await database.qualifyDailyStreak('streak-2', '2026-12-02');
    const third = await database.qualifyDailyStreak('streak-2', '2026-12-03');
    expect(third).toMatchObject({ currentStreak: 3, longestStreak: 3, lastDay: '2026-12-03' });

    const restarted = await database.qualifyDailyStreak('streak-2', '2026-12-10');
    expect(restarted).toMatchObject({ currentStreak: 1, longestStreak: 3, lastDay: '2026-12-10' });
  });

  it('keeps the streak alive across a two-day grace window', async () => {
    const database = await import('../database');
    await database.initDatabase();
    await database.upsertUserByEmail({ id: 'streak-3', email: 'streak3@example.com', role: 'user' });

    await database.qualifyDailyStreak('streak-3', '2026-12-01');
    await database.qualifyDailyStreak('streak-3', '2026-12-02');
    const afterOneMissedDay = await database.qualifyDailyStreak('streak-3', '2026-12-04');
    expect(afterOneMissedDay).toMatchObject({ currentStreak: 3, longestStreak: 3, lastDay: '2026-12-04' });
  });

  it('ignores backdated days without losing the latest streak', async () => {
    const database = await import('../database');
    await database.initDatabase();
    await database.upsertUserByEmail({ id: 'streak-4', email: 'streak4@example.com', role: 'user' });

    await database.qualifyDailyStreak('streak-4', '2026-12-05');
    const backdated = await database.qualifyDailyStreak('streak-4', '2026-12-03');
    expect(backdated).toMatchObject({ currentStreak: 1, longestStreak: 1, lastDay: '2026-12-05' });
  });

  it('stores the visibility preference without resetting progress', async () => {
    const database = await import('../database');
    await database.initDatabase();
    await database.upsertUserByEmail({ id: 'streak-5', email: 'streak5@example.com', role: 'user' });

    await database.qualifyDailyStreak('streak-5', '2026-12-01');
    const hidden = await database.setDailyStreakHidden('streak-5', true);
    expect(hidden).toMatchObject({ hidden: true, currentStreak: 1, lastDay: '2026-12-01' });

    const visible = await database.setDailyStreakHidden('streak-5', false);
    expect(visible).toMatchObject({ hidden: false, currentStreak: 1 });
  });

  it('records a daily puzzle completion and streak day atomically once per day', async () => {
    const database = await import('../database');
    await database.initDatabase();
    await database.upsertUserByEmail({ id: 'puzzle-atomic', email: 'puzzle-atomic@example.com', role: 'user' });

    const [first, second] = await Promise.all([
      database.completeDailyPuzzle('puzzle-atomic', '2026-12-01', 42),
      database.completeDailyPuzzle('puzzle-atomic', '2026-12-01', 42),
    ]);
    expect(first).not.toBeNull();
    expect(second).not.toBeNull();
    expect([first!.alreadyCompleted, second!.alreadyCompleted].sort()).toEqual([false, true]);
    expect(first!.record).toMatchObject({ currentStreak: 1, lastDay: '2026-12-01' });
    expect(await database.getDailyPuzzleCompletions('puzzle-atomic', '2026-12-01', '2026-12-01')).toEqual([
      { day: '2026-12-01', puzzleId: 42 },
    ]);
  });

  it('records daily puzzle completions once per day and lists them by range', async () => {
    const database = await import('../database');
    await database.initDatabase();
    await database.upsertUserByEmail({ id: 'puzzle-1', email: 'puzzle1@example.com', role: 'user' });

    const first = await database.markDailyPuzzleSolved('puzzle-1', '2026-12-01', 42);
    expect(first.alreadyCompleted).toBe(false);
    const repeat = await database.markDailyPuzzleSolved('puzzle-1', '2026-12-01', 42);
    expect(repeat.alreadyCompleted).toBe(true);

    await database.markDailyPuzzleSolved('puzzle-1', '2026-12-03', 43);
    await database.markDailyPuzzleSolved('puzzle-1', '2026-12-09', 44);

    expect(await database.getDailyPuzzleCompletions('puzzle-1', '2026-12-01', '2026-12-07')).toEqual([
      { day: '2026-12-01', puzzleId: 42 },
      { day: '2026-12-03', puzzleId: 43 },
    ]);
  });
});
