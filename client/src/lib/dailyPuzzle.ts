import { pickDailyPuzzleId } from '@shared/dailyPuzzle';
import type { DailyStreakSummary } from '@shared/dailyStreak';
import { PUZZLES, type Puzzle } from '@shared/puzzlesRuntime';
import { readLocalStorage, writeLocalStorage } from './safeStorage';

const DAILY_PUZZLE_POOL_IDS: readonly number[] = PUZZLES
  .map(puzzle => puzzle.id)
  .sort((a, b) => a - b);

export function getDailyPuzzleForDay(day: string): Puzzle | null {
  const puzzleId = pickDailyPuzzleId(day, DAILY_PUZZLE_POOL_IDS);
  if (puzzleId === null) return null;
  return PUZZLES.find(puzzle => puzzle.id === puzzleId) ?? null;
}

export async function fetchDailyPuzzleCompletions(from: string, to: string): Promise<string[]> {
  try {
    const response = await fetch(`/api/daily-puzzle/completions?from=${from}&to=${to}`);
    if (!response.ok) return [];
    const data = await response.json() as { completedDays?: { day: string; puzzleId: number }[] };
    return (data.completedDays ?? []).map(entry => entry.day);
  } catch {
    return [];
  }
}

export type CompleteDailyPuzzleResult = {
  ok: boolean;
  alreadyCompleted: boolean;
  streak: DailyStreakSummary;
} | null;

export async function completeDailyPuzzleForDay(
  day: string,
  puzzleId: number,
): Promise<CompleteDailyPuzzleResult> {
  try {
    const response = await fetch('/api/daily-puzzle/complete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ day, puzzleId }),
    });
    if (!response.ok) return null;
    return await response.json() as CompleteDailyPuzzleResult;
  } catch {
    return null;
  }
}

const DAILY_PUZZLE_DONE_PREFIX = 'dailyPuzzleDone:';

export function markDailyPuzzleDone(day: string): void {
  writeLocalStorage(`${DAILY_PUZZLE_DONE_PREFIX}${day}`, '1');
}

export function isDailyPuzzleDone(day: string): boolean {
  return readLocalStorage(`${DAILY_PUZZLE_DONE_PREFIX}${day}`) === '1';
}
