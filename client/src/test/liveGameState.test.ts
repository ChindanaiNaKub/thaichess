import { describe, expect, it } from 'vitest';
import { applyMoveUpdate } from '../lib/liveGameState';
import type { ClientMoveGameState, Move } from '@shared/types';

const move: Move = { from: { row: 0, col: 0 }, to: { row: 0, col: 1 } };
const nextMove: Move = { from: { row: 1, col: 0 }, to: { row: 1, col: 1 } };

function moveState(): ClientMoveGameState {
  return {
    board: [],
    turn: 'black',
    moveHistory: [],
    lastMove: move,
    isCheck: false,
    isCheckmate: false,
    isStalemate: false,
    isDraw: false,
    gameOver: false,
    winner: null,
    resultReason: null,
    counting: null,
    whiteTime: 1000,
    blackTime: 1000,
    lastMoveTime: 0,
    moveCount: 1,
  } as unknown as ClientMoveGameState;
}

describe('applyMoveUpdate', () => {
  it('starts history on the first move', () => {
    const next = applyMoveUpdate(null, moveState(), move);
    expect(next.moveHistory).toEqual([move]);
  });

  it('appends moves to existing history', () => {
    const prev = { ...moveState(), moveHistory: [move] };
    const next = applyMoveUpdate(prev, moveState(), nextMove);
    expect(next.moveHistory).toEqual([move, nextMove]);
    expect(next.moveCount).toBe(1);
  });
});
