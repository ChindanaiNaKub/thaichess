import { describe, expect, it } from 'vitest';
import { getCountingLabel, getCountingMovesLeft, type CountingLabelState } from '../lib/countingLabel';
import type { Board, CountingState } from '@shared/types';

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

function emptyBoard(): Board {
  return Array.from({ length: 8 }, () => Array<null>(8).fill(null));
}

/** White Bia on row 2 blocked by a black Bia on row 3: neither can move. */
function frozenBiaBoard(): Board {
  const board = emptyBoard();
  board[0][0] = { type: 'K', color: 'white' };
  board[2][0] = { type: 'P', color: 'white' };
  board[3][0] = { type: 'P', color: 'black' };
  board[7][7] = { type: 'K', color: 'black' };
  return board;
}

function labelState(
  counting: CountingState | null,
  overrides: Partial<CountingLabelState> = {},
): CountingLabelState {
  return {
    board: emptyBoard(),
    turn: 'white',
    whiteTime: 300_000,
    blackTime: 300_000,
    counting,
    gameOver: false,
    rulesProfile: 'federation-2569',
    ...overrides,
  };
}

describe('countingLabel', () => {
  it('describes an available counting challenge', () => {
    const label = getCountingLabel(t, labelState(countingState({ active: false })));
    expect(label).toContain('game.counting_available');
    expect(label).toContain('game.counting_board_honor');
    expect(label).toContain('common.white');
  });

  it('describes an active count and limit', () => {
    const label = getCountingLabel(t, labelState(countingState({ active: true })));
    expect(label).toContain('game.counting_status');
    expect(label).toContain('2,4');
  });

  it('describes a pending final attack', () => {
    const label = getCountingLabel(t, labelState(countingState({ active: true, finalAttackPending: true })));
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
    expect(getCountingLabel(t, labelState(federation))).toContain('1,64');
  });

  it('offers the special board-honor request under five minutes with frozen Bia', () => {
    const state = labelState(null, {
      board: frozenBiaBoard(),
      turn: 'black',
      blackTime: 299_000,
    });
    expect(getCountingLabel(t, state)).toBe('game.counting_special_available');
  });

  it('hides the special request with a full clock, movable Bia, or no Bia at all', () => {
    expect(getCountingLabel(t, labelState(null, { board: frozenBiaBoard(), turn: 'black' }))).toBeNull();

    const movable = frozenBiaBoard();
    movable[3][0] = null;
    expect(getCountingLabel(t, labelState(null, { board: movable, turn: 'black', blackTime: 1_000 }))).toBeNull();

    expect(getCountingLabel(t, labelState(null))).toBeNull();

    const legacy = labelState(null, {
      board: frozenBiaBoard(),
      turn: 'black',
      blackTime: 1_000,
      rulesProfile: 'legacy-playok',
    });
    expect(getCountingLabel(t, legacy)).toBeNull();
  });
});
