import { describe, expect, it } from 'vitest';
import { deserializeBoardPosition } from '@shared/engineAdapter';
import { createInitialGameState, makeMove } from '@shared/engine';
import { getFederationCountingState, getFederationPositionKey } from '@shared/federationRules';
import type { Board, CountingState, GameState, PieceColor } from '@shared/types';

function board(fen: string): Board {
  const parsed = deserializeBoardPosition(fen);
  if (!parsed) throw new Error(`bad board ${fen}`);
  return parsed;
}

function stateFromBoard(fen: string, turn: PieceColor, counting?: CountingState): GameState {
  const b = board(fen);
  const base = createInitialGameState(0, 0, 'federation-2569');
  return {
    ...base,
    board: b,
    turn,
    counting: counting ?? getFederationCountingState(b, turn),
    repetitionKeys: [getFederationPositionKey(b, turn)],
  };
}

describe('federation-2569 engine integration', () => {
  it('T5 starts board honor at equal material', () => {
    const state = stateFromBoard('4k3/r7/8/8/8/8/R7/3K4', 'white');
    expect(state.counting).toMatchObject({
      type: 'board_honor',
      active: true,
      limit: 128,
      currentCount: 0,
    });
  });

  it('T6 counts the last-bia capture as ply 1', () => {
    const state = stateFromBoard('4k1n1/8/8/8/p7/8/8/R2K4', 'white');
    const next = makeMove(state, { row: 0, col: 0 }, { row: 3, col: 0 });
    expect(next?.counting).toMatchObject({ type: 'board_honor', currentCount: 1 });
  });

  it('T2 promotes the last bia and starts pieces honor', () => {
    const state = stateFromBoard('4k3/8/8/4P3/8/8/8/4K3', 'white');
    const next = makeMove(state, { row: 4, col: 4 }, { row: 5, col: 4 });
    expect(next?.board[5][4]?.type).toBe('PM');
    expect(next?.counting).toMatchObject({ type: 'pieces_honor', currentCount: 3, limit: 64 });
  });

  it('T14 awards mate on the final attack', () => {
    const counting: CountingState = {
      active: true,
      type: 'pieces_honor',
      countingColor: 'black',
      strongerColor: 'white',
      currentCount: 16,
      startCount: 16,
      limit: 16,
      finalAttackPending: true,
    };
    const state = stateFromBoard('7k/R7/8/8/8/2N5/8/1R1K4', 'white', counting);
    const next = makeMove(state, { row: 0, col: 1 }, { row: 7, col: 1 });
    expect(next?.resultReason).toBe('checkmate');
    expect(next?.winner).toBe('white');
  });

  it('T15 draws on threefold repetition', () => {
    const state = stateFromBoard('4k3/8/8/8/8/8/8/R3K3', 'white');
    const moves: Array<[{ row: number; col: number }, { row: number; col: number }]> = [
      [{ row: 0, col: 0 }, { row: 1, col: 0 }],
      [{ row: 7, col: 4 }, { row: 6, col: 4 }],
      [{ row: 1, col: 0 }, { row: 0, col: 0 }],
      [{ row: 6, col: 4 }, { row: 7, col: 4 }],
      [{ row: 0, col: 0 }, { row: 1, col: 0 }],
      [{ row: 7, col: 4 }, { row: 6, col: 4 }],
      [{ row: 1, col: 0 }, { row: 0, col: 0 }],
      [{ row: 6, col: 4 }, { row: 7, col: 4 }],
    ];
    let current: GameState | null = state;
    for (const [from, to] of moves) {
      current = makeMove(current!, from, to);
      expect(current).not.toBeNull();
    }
    expect(current?.resultReason).toBe('repetition');
    expect(current?.isDraw).toBe(true);
  });
});
