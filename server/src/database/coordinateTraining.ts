import type { Row } from '@libsql/client';
import type { CoordinateTrainingStats } from '../../../shared/coordinateTraining';
import { logError } from '../logger';
import { db } from './connection';

const BEST_SCORE_CAP = 200;
const TOTAL_CAP = 1_000_000;

function clampInt(value: unknown, max: number): number {
  const number = typeof value === 'number' ? value : Number(value);
  if (!Number.isInteger(number) || number < 0) return 0;
  return Math.min(max, number);
}

function rowToStats(row: Row): CoordinateTrainingStats {
  return {
    bestFindSquareTimedScore: clampInt(row.best_find_square_timed_score, BEST_SCORE_CAP),
    bestNameSquareTimedScore: clampInt(row.best_name_square_timed_score, BEST_SCORE_CAP),
    roundsPlayed: clampInt(row.rounds_played, TOTAL_CAP),
    totalCorrect: clampInt(row.total_correct, TOTAL_CAP),
    totalWrong: clampInt(row.total_wrong, TOTAL_CAP),
    updatedAt: clampInt(row.updated_at, Number.MAX_SAFE_INTEGER),
  };
}

export async function getCoordinateTrainingStats(userId: string): Promise<CoordinateTrainingStats | null> {
  try {
    const result = await db.execute({
      sql: `
        SELECT best_find_square_timed_score, best_name_square_timed_score,
               rounds_played, total_correct, total_wrong, updated_at
        FROM coordinate_training_stats
        WHERE user_id = ?
      `,
      args: [userId],
    });
    const row = result.rows[0];
    return row ? rowToStats(row) : null;
  } catch (err) {
    logError('database_get_coordinate_training_stats_failed', err, { userId });
    return null;
  }
}

export async function upsertCoordinateTrainingStats(
  userId: string,
  stats: CoordinateTrainingStats,
): Promise<CoordinateTrainingStats | null> {
  try {
    await db.execute({
      sql: `
        INSERT INTO coordinate_training_stats (
          user_id, best_find_square_timed_score, best_name_square_timed_score,
          rounds_played, total_correct, total_wrong, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(user_id) DO UPDATE SET
          best_find_square_timed_score = excluded.best_find_square_timed_score,
          best_name_square_timed_score = excluded.best_name_square_timed_score,
          rounds_played = excluded.rounds_played,
          total_correct = excluded.total_correct,
          total_wrong = excluded.total_wrong,
          updated_at = excluded.updated_at
      `,
      args: [
        userId,
        stats.bestFindSquareTimedScore,
        stats.bestNameSquareTimedScore,
        stats.roundsPlayed,
        stats.totalCorrect,
        stats.totalWrong,
        stats.updatedAt,
      ],
    });
    return getCoordinateTrainingStats(userId);
  } catch (err) {
    logError('database_upsert_coordinate_training_stats_failed', err, { userId });
    return null;
  }
}
