import type { AwardStats } from '../../../shared/awards';
import { logError } from '../logger';
import { db } from './connection';

export async function getAwardStats(userId: string): Promise<AwardStats | null> {
  try {
    const result = await db.execute({
      sql: `
        SELECT
          u.rated_games AS rated_games,
          u.wins AS wins,
          u.rating AS rating,
          (
            SELECT COUNT(*)
            FROM puzzle_progress pp
            WHERE pp.user_id = u.id AND pp.completed_at IS NOT NULL
          ) AS puzzles_solved,
          (
            SELECT COUNT(*)
            FROM daily_puzzle_completions dpc
            WHERE dpc.user_id = u.id
          ) AS daily_puzzles_solved,
          COALESCE(
            (SELECT ds.longest_streak FROM daily_streak ds WHERE ds.user_id = u.id),
            0
          ) AS longest_streak
        FROM users u
        WHERE u.id = ?
      `,
      args: [userId],
    });
    const row = result.rows[0];
    if (!row) return null;
    return {
      ratedGames: Math.max(0, Number(row.rated_games ?? 0)),
      wins: Math.max(0, Number(row.wins ?? 0)),
      puzzlesSolved: Math.max(0, Number(row.puzzles_solved ?? 0)),
      dailyPuzzlesSolved: Math.max(0, Number(row.daily_puzzles_solved ?? 0)),
      longestStreak: Math.max(0, Number(row.longest_streak ?? 0)),
      rating: Math.max(0, Number(row.rating ?? 0)),
    };
  } catch (err) {
    logError('database_get_award_stats_failed', err, { userId });
    return null;
  }
}
