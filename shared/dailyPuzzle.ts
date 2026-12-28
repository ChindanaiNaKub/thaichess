import { dayKeyToDayNumber, isValidDayKey } from './dailyStreak';

export const DAILY_PUZZLE_HEARTS = 5;
const DAILY_PUZZLE_EPOCH_DAY_NUMBER = dayKeyToDayNumber('2026-01-01');

export function getDailyPuzzleNumber(dayKey: string): number {
  return dayKeyToDayNumber(dayKey) - DAILY_PUZZLE_EPOCH_DAY_NUMBER + 1;
}

function hashDayKey(dayKey: string): number {
  let hash = 2166136261;
  for (let index = 0; index < dayKey.length; index += 1) {
    hash ^= dayKey.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * Picks the puzzle for a calendar day. Deterministic and shared: every visitor
 * asking for the same day gets the same puzzle, and the pool order must be stable
 * (sorted ascending by puzzle id) so the pick never shifts between requests.
 */
export function pickDailyPuzzleId(dayKey: string, sortedPuzzleIds: readonly number[]): number | null {
  if (!isValidDayKey(dayKey) || sortedPuzzleIds.length === 0) return null;
  return sortedPuzzleIds[hashDayKey(dayKey) % sortedPuzzleIds.length] ?? null;
}
