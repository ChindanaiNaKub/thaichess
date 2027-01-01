import { describe, expect, it } from 'vitest';

import { PUZZLES, type Puzzle } from '@shared/puzzlesRuntime';
import {
  filterPuzzlesByStrategy,
  getPuzzleStrategyId,
  getPuzzleStrategySummaries,
} from '../lib/puzzleStrategies';

describe('puzzleStrategies', () => {
  it('maps puzzle themes onto training strategies', () => {
    expect(getPuzzleStrategyId('Pin')).toBe('pin');
    expect(getPuzzleStrategyId('Fork')).toBe('fork');
    expect(getPuzzleStrategyId('DoubleAttack')).toBe('fork');
    expect(getPuzzleStrategyId('Discovery')).toBe('discovery');
    expect(getPuzzleStrategyId('TrappedPiece')).toBe('trap');
    expect(getPuzzleStrategyId('Promotion')).toBe('promotion');
    expect(getPuzzleStrategyId('MateIn2')).toBe('mate');
    expect(getPuzzleStrategyId('WinBeforeCountExpires')).toBe('counting');
    expect(getPuzzleStrategyId('SaveTheDraw')).toBe('defense');
    expect(getPuzzleStrategyId('SomeFutureTheme')).toBe('mixed');
  });

  it('summarises live puzzles per strategy with solved counts', () => {
    const summaries = getPuzzleStrategySummaries(new Set());
    const total = summaries.reduce((sum, summary) => sum + summary.count, 0);

    expect(total).toBe(PUZZLES.length);
    expect(summaries.every(summary => summary.solved === 0)).toBe(true);
    expect(summaries.length).toBeGreaterThan(1);
  });

  it('counts solved puzzles inside each strategy summary', () => {
    const firstPuzzle = PUZZLES[0];
    const summaries = getPuzzleStrategySummaries(new Set([firstPuzzle.id]));
    const strategyId = getPuzzleStrategyId(firstPuzzle.theme);
    const summary = summaries.find(entry => entry.id === strategyId);

    expect(summary?.solved).toBe(1);
  });

  it('filters a puzzle list down to one strategy', () => {
    const puzzles = PUZZLES as Puzzle[];
    const pinPuzzles = filterPuzzlesByStrategy(puzzles, 'pin');

    expect(pinPuzzles.every(puzzle => getPuzzleStrategyId(puzzle.theme) === 'pin')).toBe(true);
    expect(filterPuzzlesByStrategy(puzzles, 'all')).toHaveLength(puzzles.length);
  });
});
