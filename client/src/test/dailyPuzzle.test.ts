import { describe, expect, it } from 'vitest';
import { getDailyPuzzleForDay } from '../lib/dailyPuzzle';

describe('getDailyPuzzleForDay', () => {
  it('returns the same shipped puzzle for the same day', () => {
    const first = getDailyPuzzleForDay('2026-12-28');
    const second = getDailyPuzzleForDay('2026-12-28');
    expect(first).not.toBeNull();
    expect(first?.id).toBe(second?.id);
  });

  it('returns a puzzle from the shipped pool', () => {
    const puzzle = getDailyPuzzleForDay('2026-12-29');
    expect(puzzle?.solution.length).toBeGreaterThan(0);
  });
});
