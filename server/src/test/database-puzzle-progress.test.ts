import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

describe('database puzzle progress persistence', () => {
  let tempDir: string;
  const originalTursoDatabaseUrl = process.env.TURSO_DATABASE_URL;
  const originalTursoAuthToken = process.env.TURSO_AUTH_TOKEN;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'thaichess-puzzle-progress-'));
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

  it('merges and deduplicates completed puzzle ids per user', async () => {
    const database = await import('../database');

    await database.initDatabase();
    await database.upsertUserByEmail({
      id: 'player-1',
      email: 'player1@example.com',
      role: 'user',
    });

    expect(await database.getCompletedPuzzleIdsForUser('player-1')).toEqual([]);

    expect(await database.markPuzzleCompleted('player-1', 10)).toMatchObject([
      { puzzleId: 10 },
    ]);
    expect(await database.markPuzzleCompleted('player-1', 10)).toMatchObject([
      { puzzleId: 10 },
    ]);
    expect(await database.mergeCompletedPuzzles('player-1', [8, 10, 12, 12])).toEqual([8, 10, 12]);
  });

  it('tracks last played and completed timestamps per puzzle', async () => {
    const database = await import('../database');

    await database.initDatabase();
    await database.upsertUserByEmail({
      id: 'player-progress',
      email: 'progress@example.com',
      role: 'user',
    });

    let progress = await database.markPuzzlePlayed('player-progress', 5001);
    expect(progress).toHaveLength(1);
    expect(progress[0]).toMatchObject({
      puzzleId: 5001,
      completedAt: null,
      attempts: 0,
      successes: 0,
      failures: 0,
    });
    expect(progress[0].lastPlayedAt).toBeGreaterThan(0);

    progress = await database.markPuzzleCompleted('player-progress', 5001);
    expect(progress[0]?.puzzleId).toBe(5001);
    expect(progress[0]?.completedAt).not.toBeNull();
    expect(progress[0]?.lastPlayedAt).toBeGreaterThan(0);
    expect(progress[0]).toMatchObject({
      attempts: 1,
      successes: 1,
      failures: 0,
    });

    const merged = await database.mergePuzzleProgress('player-progress', [
      { puzzleId: 12, lastPlayedAt: 120, completedAt: null, attempts: 1, successes: 0, failures: 1 },
      { puzzleId: 10, lastPlayedAt: 150, completedAt: 150, attempts: 1, successes: 1, failures: 0 },
      { puzzleId: 12, lastPlayedAt: 200, completedAt: null, attempts: 1, successes: 0, failures: 1 },
    ]);

    expect(merged.map((record) => record.puzzleId)).toEqual([5001, 12, 10]);
    expect(await database.getCompletedPuzzleIdsForUser('player-progress')).toEqual([10, 5001]);
    expect(merged.find((record) => record.puzzleId === 12)).toMatchObject({
      attempts: 2,
      successes: 0,
      failures: 2,
    });
  });

  it('tracks failed puzzle attempts without marking completion', async () => {
    const database = await import('../database');

    await database.initDatabase();
    await database.upsertUserByEmail({
      id: 'player-attempts',
      email: 'attempts@example.com',
      role: 'user',
    });

    const progress = await database.markPuzzleAttempt('player-attempts', 77, false);
    expect(progress).toHaveLength(1);
    expect(progress[0]).toMatchObject({
      puzzleId: 77,
      completedAt: null,
      attempts: 1,
      successes: 0,
      failures: 1,
    });
  });

  it('keeps progress isolated between users', async () => {
    const database = await import('../database');

    await database.initDatabase();
    await Promise.all([
      database.upsertUserByEmail({
        id: 'player-a',
        email: 'playera@example.com',
        role: 'user',
      }),
      database.upsertUserByEmail({
        id: 'player-b',
        email: 'playerb@example.com',
        role: 'user',
      }),
    ]);

    await database.mergeCompletedPuzzles('player-a', [1, 6, 8]);
    await database.mergeCompletedPuzzles('player-b', [5001]);

    expect(await database.getCompletedPuzzleIdsForUser('player-a')).toEqual([1, 6, 8]);
    expect(await database.getCompletedPuzzleIdsForUser('player-b')).toEqual([5001]);
  });

  it('aggregates solve statistics per puzzle across users for difficulty calibration', async () => {
    const database = await import('../database');

    await database.initDatabase();
    await Promise.all([
      database.upsertUserByEmail({
        id: 'player-stats-a',
        email: 'statsa@example.com',
        role: 'user',
      }),
      database.upsertUserByEmail({
        id: 'player-stats-b',
        email: 'statsb@example.com',
        role: 'user',
      }),
    ]);

    await database.markPuzzleCompleted('player-stats-a', 9006);
    await database.markPuzzleAttempt('player-stats-a', 9006, false);
    await database.markPuzzleAttempt('player-stats-b', 9006, false);
    await database.markPuzzleCompleted('player-stats-b', 9006);
    await database.markPuzzleCompleted('player-stats-b', 9010);

    expect(await database.getPuzzleSolveStatistics()).toEqual([
      { puzzleId: 9006, attempts: 4, successes: 2, failures: 2 },
      { puzzleId: 9010, attempts: 1, successes: 1, failures: 0 },
    ]);
  });
});
