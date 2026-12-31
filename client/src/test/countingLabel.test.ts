import { describe, expect, it } from 'vitest';
import { getCountingLabel, getCountingMovesLeft } from '../lib/countingLabel';
import type { CountingState } from '@shared/types';

const t = (key: string, params?: Record<string, string | number>) =>
  params ? `${key}:${Object.values(params).join(',')}` : key;

function countingState(overrides: Partial<CountingState>): CountingState {
  return {
    type: 'board_honor',
    active: false,
    countingColor: 'white',
    strongerColor: 'white',
    currentCount: 2,
    limit: 4,
    startCount: undefined,
    finalAttackPending: false,
    ...overrides,
  };
}

describe('countingLabel', () => {
  it('describes an available counting challenge', () => {
    const label = getCountingLabel(t, countingState({ active: false }));
    expect(label).toContain('game.counting_available');
    expect(label).toContain('game.counting_board_honor');
    expect(label).toContain('common.white');
  });

  it('describes an active count and limit', () => {
    const label = getCountingLabel(t, countingState({ active: true }));
    expect(label).toContain('game.counting_status');
    expect(label).toContain('2,4');
  });

  it('describes a pending final attack', () => {
    const label = getCountingLabel(t, countingState({ active: true, finalAttackPending: true }));
    expect(label).toContain('game.counting_final');
  });

  it('counts the moves left in an active count', () => {
    expect(getCountingMovesLeft(countingState({ active: true, currentCount: 2, limit: 16 }))).toBe(14);
    expect(getCountingMovesLeft(countingState({ active: true, currentCount: 16, limit: 16 }))).toBe(0);
    expect(getCountingMovesLeft(countingState({
      active: true,
      currentCount: 16,
      limit: 16,
      finalAttackPending: true,
    }))).toBe(0);
    expect(getCountingMovesLeft(countingState({ active: false, currentCount: 3, limit: 16 }))).toBe(16);
  });

  it('shows federation board-honor plies as moves', () => {
    const federation = countingState({ active: true, currentCount: 1, limit: 128 });
    expect(getCountingMovesLeft(federation)).toBe(64);
    expect(getCountingLabel(t, federation)).toContain('1,64');
  });
});
