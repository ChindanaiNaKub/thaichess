import type { Row } from '@libsql/client';
import { DAILY_STREAK_GRACE_DAYS, type DailyStreakRecordLike } from '../../../shared/dailyStreak';
import { logError } from '../logger';
import { db, withDatabaseWriteLock, type SqlExecutor } from './connection';

export interface DailyStreakRecord extends DailyStreakRecordLike {
  userId: string;
  updatedAt: number | null;
}

export interface DailyPuzzleCompletion {
  day: string;
  puzzleId: number;
}

function rowToDailyStreakRecord(row: Row): DailyStreakRecord {
  const lastDay = typeof row.last_day === 'string' && row.last_day.length > 0 ? row.last_day : null;
  return {
    userId: String(row.user_id),
    currentStreak: Math.max(0, Number(row.current_streak ?? 0)),
    longestStreak: Math.max(0, Number(row.longest_streak ?? 0)),
    lastDay,
    hidden: Number(row.hidden ?? 0) === 1,
    updatedAt: row.updated_at === null || row.updated_at === undefined ? null : Number(row.updated_at),
  };
}

export async function getDailyStreakRecord(userId: string): Promise<DailyStreakRecord | null> {
  try {
    const result = await db.execute({
      sql: `
        SELECT user_id, current_streak, longest_streak, last_day, hidden, updated_at
        FROM daily_streak
        WHERE user_id = ?
      `,
      args: [userId],
    });
    const row = result.rows[0];
    return row ? rowToDailyStreakRecord(row) : null;
  } catch (err) {
    logError('database_get_daily_streak_failed', err, { userId });
    return null;
  }
}

/**
 * Records one qualifying day for a user. Idempotent per day, and forgiving of up
 * to DAILY_STREAK_GRACE_DAYS missed days: the streak keeps its count instead of
 * resetting. A longer gap starts a fresh streak at 1.
 */
const QUALIFY_DAILY_STREAK_SQL = `
  INSERT INTO daily_streak (user_id, current_streak, longest_streak, last_day, hidden, updated_at)
  VALUES (?, 1, 1, ?, 0, unixepoch())
  ON CONFLICT(user_id) DO UPDATE SET
    current_streak = CASE
      WHEN excluded.last_day > COALESCE(daily_streak.last_day, '')
        AND CAST(ROUND(julianday(excluded.last_day) - julianday(daily_streak.last_day)) AS INTEGER) <= ?
        THEN daily_streak.current_streak + 1
      WHEN excluded.last_day > COALESCE(daily_streak.last_day, '')
        THEN 1
      ELSE daily_streak.current_streak
    END,
    longest_streak = CASE
      WHEN excluded.last_day > COALESCE(daily_streak.last_day, '')
        AND CAST(ROUND(julianday(excluded.last_day) - julianday(daily_streak.last_day)) AS INTEGER) <= ?
        THEN MAX(daily_streak.longest_streak, daily_streak.current_streak + 1)
      WHEN excluded.last_day > COALESCE(daily_streak.last_day, '')
        THEN MAX(daily_streak.longest_streak, 1)
      ELSE MAX(daily_streak.longest_streak, daily_streak.current_streak)
    END,
    last_day = CASE
      WHEN excluded.last_day > COALESCE(daily_streak.last_day, '') THEN excluded.last_day
      ELSE daily_streak.last_day
    END,
    updated_at = unixepoch()
`;

async function getDailyStreakRecordFromExecutor(executor: SqlExecutor, userId: string): Promise<DailyStreakRecord | null> {
  const result = await executor.execute({
    sql: `
      SELECT user_id, current_streak, longest_streak, last_day, hidden, updated_at
      FROM daily_streak
      WHERE user_id = ?
    `,
    args: [userId],
  });
  const row = result.rows[0];
  return row ? rowToDailyStreakRecord(row) : null;
}

export async function qualifyDailyStreak(userId: string, day: string): Promise<DailyStreakRecord | null> {
  try {
    await db.execute({
      sql: QUALIFY_DAILY_STREAK_SQL,
      args: [userId, day, DAILY_STREAK_GRACE_DAYS, DAILY_STREAK_GRACE_DAYS],
    });
    return await getDailyStreakRecord(userId);
  } catch (err) {
    logError('database_qualify_daily_streak_failed', err, { userId, day });
    return null;
  }
}

export function completeDailyPuzzle(
  userId: string,
  day: string,
  puzzleId: number,
): Promise<{ alreadyCompleted: boolean; record: DailyStreakRecord } | null> {
  return withDatabaseWriteLock(async () => {
    let transaction: Awaited<ReturnType<typeof db.transaction>> | null = null;
    try {
      transaction = await db.transaction('write');
      const insertResult = await transaction.execute({
        sql: `
          INSERT OR IGNORE INTO daily_puzzle_completions (user_id, day, puzzle_id)
          VALUES (?, ?, ?)
        `,
        args: [userId, day, puzzleId],
      });
      const alreadyCompleted = Number(insertResult.rowsAffected ?? 0) === 0;
      await transaction.execute({
        sql: QUALIFY_DAILY_STREAK_SQL,
        args: [userId, day, DAILY_STREAK_GRACE_DAYS, DAILY_STREAK_GRACE_DAYS],
      });
      const record = await getDailyStreakRecordFromExecutor(transaction, userId);
      if (!record) {
        await transaction.rollback();
        return null;
      }
      await transaction.commit();
      return { alreadyCompleted, record };
    } catch (err) {
      if (transaction && !transaction.closed) {
        await transaction.rollback().catch(() => undefined);
      }
      logError('database_complete_daily_puzzle_failed', err, { userId, day, puzzleId });
      return null;
    } finally {
      transaction?.close();
    }
  });
}

export async function setDailyStreakHidden(userId: string, hidden: boolean): Promise<DailyStreakRecord | null> {
  try {
    await db.execute({
      sql: `
        INSERT INTO daily_streak (user_id, current_streak, longest_streak, last_day, hidden, updated_at)
        VALUES (?, 0, 0, NULL, ?, unixepoch())
        ON CONFLICT(user_id) DO UPDATE SET
          hidden = excluded.hidden,
          updated_at = unixepoch()
      `,
      args: [userId, hidden ? 1 : 0],
    });
    return await getDailyStreakRecord(userId);
  } catch (err) {
    logError('database_set_daily_streak_visibility_failed', err, { userId, hidden });
    return null;
  }
}

export async function markDailyPuzzleSolved(
  userId: string,
  day: string,
  puzzleId: number,
): Promise<{ alreadyCompleted: boolean }> {
  try {
    const result = await db.execute({
      sql: `
        INSERT OR IGNORE INTO daily_puzzle_completions (user_id, day, puzzle_id)
        VALUES (?, ?, ?)
      `,
      args: [userId, day, puzzleId],
    });
    return { alreadyCompleted: Number(result.rowsAffected ?? 0) === 0 };
  } catch (err) {
    logError('database_mark_daily_puzzle_solved_failed', err, { userId, day, puzzleId });
    return { alreadyCompleted: false };
  }
}

export async function getDailyPuzzleCompletions(
  userId: string,
  fromDay: string,
  toDay: string,
): Promise<DailyPuzzleCompletion[]> {
  try {
    const result = await db.execute({
      sql: `
        SELECT day, puzzle_id
        FROM daily_puzzle_completions
        WHERE user_id = ? AND day >= ? AND day <= ?
        ORDER BY day ASC
      `,
      args: [userId, fromDay, toDay],
    });
    return result.rows.map(row => ({
      day: String(row.day),
      puzzleId: Number(row.puzzle_id),
    }));
  } catch (err) {
    logError('database_get_daily_puzzle_completions_failed', err, { userId, fromDay, toDay });
    return [];
  }
}
