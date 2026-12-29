import { beforeEach, describe, expect, it } from 'vitest';
import {
  pickRandomPuzzleId,
  readRandomPuzzleHistory,
  rememberRandomPuzzleVisit,
  writeRandomPuzzleHistory,
} from '../lib/randomPuzzles';

beforeEach(() => {
  window.sessionStorage.clear();
});

describe('randomPuzzles history', () => {
  it('ignores malformed stored history', () => {
    window.sessionStorage.setItem('thaichess-random-puzzle-history', '{"bad":true}');
    expect(readRandomPuzzleHistory()).toEqual([]);
    window.sessionStorage.setItem('thaichess-random-puzzle-history', '[1,"x",2]');
    expect(readRandomPuzzleHistory()).toEqual([1, 2]);
  });

  it('moves revisited puzzles to the end of history', () => {
    writeRandomPuzzleHistory([1, 2, 3]);
    rememberRandomPuzzleVisit(1, 3);
    expect(readRandomPuzzleHistory()).toEqual([2, 3, 1]);
    rememberRandomPuzzleVisit(4, 3);
    expect(readRandomPuzzleHistory()).toEqual([3, 1, 4]);
  });

  it('ignores non-positive history limits', () => {
    writeRandomPuzzleHistory([1, 2]);
    rememberRandomPuzzleVisit(3, 0);
    expect(readRandomPuzzleHistory()).toEqual([1, 2]);
  });

  it('returns null when no puzzles exist', () => {
    expect(pickRandomPuzzleId([])).toBeNull();
  });

  it('avoids the current puzzle when another exists', () => {
    const puzzles = [
      { id: 1, origin: 'curated-manual' as const },
      { id: 2, origin: 'curated-manual' as const },
    ];
    for (let index = 0; index < 20; index += 1) {
      expect(pickRandomPuzzleId(puzzles, 1)).toBe(2);
    }
  });

  it('falls back to the only puzzle when nothing else is available', () => {
    expect(pickRandomPuzzleId([{ id: 7, origin: 'curated-manual' as const }], 7)).toBe(7);
  });
});
