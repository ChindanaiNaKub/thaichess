import { readLocalStorage, writeLocalStorage } from './safeStorage';

const DAILY_PUZZLE_DONE_PREFIX = 'dailyPuzzleDone:';

export function markDailyPuzzleDone(day: string): void {
  writeLocalStorage(`${DAILY_PUZZLE_DONE_PREFIX}${day}`, '1');
}

export function isDailyPuzzleDone(day: string): boolean {
  return readLocalStorage(`${DAILY_PUZZLE_DONE_PREFIX}${day}`) === '1';
}
