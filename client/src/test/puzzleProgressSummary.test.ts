import { describe, expect, it } from 'vitest';
import {
  getPuzzleProgressSummary,
  normalizePuzzleProgressRecords,
} from '../lib/puzzleProgressSummary';
import { PUZZLES } from '@shared/puzzlesRuntime';

const firstPuzzle = PUZZLES[0]!;
const secondPuzzle = PUZZLES[1]!;

describe('puzzleProgressSummary', () => {
  it('drops invalid records and merges duplicate puzzle ids', () => {
    const normalized = normalizePuzzleProgressRecords([
      { puzzleId: 0, lastPlayedAt: 10, completedAt: null, attempts: 1, successes: 0, failures: 0 },
      { puzzleId: firstPuzzle.id, lastPlayedAt: 100, completedAt: null, attempts: 2, successes: 1, failures: 1 },
      { puzzleId: firstPuzzle.id, lastPlayedAt: 200, completedAt: 250, attempts: 1, successes: 1, failures: 0 },
    ]);

    expect(normalized).toHaveLength(1);
    expect(normalized[0]).toMatchObject({
      puzzleId: firstPuzzle.id,
      lastPlayedAt: 200,
      completedAt: 250,
      attempts: 3,
      successes: 2,
      failures: 1,
    });
  });

  it('summarizes an empty progress list', () => {
    const summary = getPuzzleProgressSummary([]);
    expect(summary.completedCount).toBe(0);
    expect(summary.percentComplete).toBe(0);
    expect(summary.attemptCount).toBe(0);
    expect(summary.successRate).toBe(0);
    expect(summary.nextPuzzle).not.toBeNull();
    expect(summary.lastPlayed).toBeNull();
  });

  it('counts completed puzzles and derives a favorite theme', () => {
    const summary = getPuzzleProgressSummary([
      {
        puzzleId: firstPuzzle.id,
        lastPlayedAt: 300,
        completedAt: 320,
        attempts: 1,
        successes: 1,
        failures: 0,
      },
      {
        puzzleId: secondPuzzle.id,
        lastPlayedAt: 100,
        completedAt: 120,
        attempts: 2,
        successes: 1,
        failures: 1,
      },
    ]);

    expect(summary.completedCount).toBe(2);
    expect(summary.successRate).toBe(67);
    expect(summary.lastPlayed?.puzzle.id).toBe(firstPuzzle.id);
    expect(summary.recentCompleted[0]?.puzzle.id).toBe(firstPuzzle.id);
    expect(summary.nextPuzzle?.id).not.toBe(firstPuzzle.id);
  });
});
