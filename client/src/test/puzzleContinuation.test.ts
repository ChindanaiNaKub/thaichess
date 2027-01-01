import { describe, expect, it } from 'vitest';

import { PUZZLES, type Puzzle } from '@shared/puzzlesRuntime';
import {
  getPuzzleCategoryProgress,
  getPuzzleContinueTarget,
  getPuzzleNextCategoryTarget,
  readPuzzleAutoContinue,
  writePuzzleAutoContinue,
} from '../lib/puzzleContinuation';

function puzzleFixture(id: number, theme: string, difficultyScore?: number): Puzzle {
  const base = PUZZLES[0] as Puzzle;
  return {
    ...base,
    id,
    theme,
    difficultyScore: difficultyScore ?? base.difficultyScore,
  } as Puzzle;
}

const pool: Puzzle[] = [
  puzzleFixture(1, 'Pin'),
  puzzleFixture(2, 'Pin'),
  puzzleFixture(3, 'Fork'),
  puzzleFixture(4, 'MateIn1'),
];

describe('puzzleContinuation', () => {
  it('keeps the player inside the current category while it still has unsolved puzzles', () => {
    const target = getPuzzleContinueTarget(pool[0], new Set([1]), pool);

    expect(target).toMatchObject({ reason: 'same-category', categoryId: 'pin' });
    expect(target?.puzzle.id).toBe(2);
  });

  it('moves to a new category once the current one is cleared', () => {
    const target = getPuzzleContinueTarget(pool[1], new Set([1, 2]), pool);

    expect(target).toMatchObject({ reason: 'next-category', categoryId: 'fork' });
    expect(target?.puzzle.id).toBe(3);
  });

  it('wraps around to an unsolved puzzle from an earlier category instead of dead-ending', () => {
    const target = getPuzzleContinueTarget(pool[3], new Set([4]), pool);

    expect(target).toMatchObject({ reason: 'next-category', categoryId: 'pin' });
    expect(target?.puzzle.id).toBe(1);
  });

  it('falls back to reviewing solved puzzles when everything is cleared', () => {
    const solvedEverything = new Set(pool.map(puzzle => puzzle.id));
    const target = getPuzzleContinueTarget(pool[3], solvedEverything, pool);

    expect(target).toMatchObject({ reason: 'review' });
    expect(target?.puzzle.id).toBe(1);
  });

  it('never offers a continue target when the pool has only the current puzzle', () => {
    expect(getPuzzleContinueTarget(pool[0], new Set(), [pool[0]])).toBeNull();
  });

  it('points at the first unsolved puzzle of another category', () => {
    const target = getPuzzleNextCategoryTarget(pool[1], new Set([1]), pool);

    expect(target).toMatchObject({ reason: 'next-category', categoryId: 'fork' });
    expect(target?.puzzle.id).toBe(3);
  });

  it('reports solved counts per category and which puzzle comes next', () => {
    const progress = getPuzzleCategoryProgress(new Set([1]), pool);
    const pin = progress.find(entry => entry.id === 'pin');
    const fork = progress.find(entry => entry.id === 'fork');

    expect(pin).toMatchObject({ total: 2, solved: 1 });
    expect(pin?.nextPuzzle?.id).toBe(2);
    expect(fork?.nextPuzzle?.id).toBe(3);
    expect(progress.find(entry => entry.id === 'mate')?.nextPuzzle?.id).toBe(4);
  });

  it('walks a category from the easiest unsolved puzzle instead of array order', () => {
    const scored: Puzzle[] = [
      puzzleFixture(11, 'MateIn3', 2140),
      puzzleFixture(12, 'MateIn1', 1000),
      puzzleFixture(13, 'MateIn2', 1380),
    ];

    const first = getPuzzleContinueTarget(scored[1], new Set([12]), scored);
    expect(first?.puzzle.id).toBe(13);

    const second = getPuzzleContinueTarget(scored[2], new Set([12, 13]), scored);
    expect(second?.puzzle.id).toBe(11);
  });

  it('offers the easiest unsolved puzzle of the next category', () => {
    const scored: Puzzle[] = [
      puzzleFixture(21, 'Pin', 1200),
      puzzleFixture(22, 'Fork', 1900),
      puzzleFixture(23, 'Fork', 1250),
    ];

    const target = getPuzzleNextCategoryTarget(scored[0], new Set([21]), scored);
    expect(target?.categoryId).toBe('fork');
    expect(target?.puzzle.id).toBe(23);
  });

  it('stores the auto-advance preference', () => {
    writePuzzleAutoContinue(true);
    expect(readPuzzleAutoContinue()).toBe(true);

    writePuzzleAutoContinue(false);
    expect(readPuzzleAutoContinue()).toBe(false);
  });
});
