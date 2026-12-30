import { describe, expect, it } from 'vitest';
import { createInitialBoard } from '@shared/engine';
import type { Board, Move } from '@shared/types';
import { displayDelta, planPieceSlide } from '../lib/boardAnimation';

function cloneBoard(board: Board): Board {
  return board.map((row) => row.map((piece) => (piece ? { ...piece } : null)));
}

describe('planPieceSlide', () => {
  it('plans a slide from the last move origin to destination', () => {
    const previousBoard = createInitialBoard();
    const currentBoard = cloneBoard(previousBoard);
    currentBoard[3][0] = currentBoard[2][0];
    currentBoard[2][0] = null;
    const lastMove: Move = { from: { row: 2, col: 0 }, to: { row: 3, col: 0 } };

    const { plan, reason } = planPieceSlide({
      lastMove,
      previousBoard,
      currentBoard,
      isFlipped: false,
      skipBecauseDrag: false,
      animationEnabled: true,
      reducedMotion: false,
    });

    expect(reason).toBeNull();
    expect(plan?.from).toEqual({ row: 2, col: 0 });
    expect(plan?.to).toEqual({ row: 3, col: 0 });
    expect(plan?.piece).toEqual({ type: 'P', color: 'white' });
    expect(plan?.dx).toBe(0);
    expect(plan?.dy).toBe(1);
  });

  it('skips the slide after a drag release', () => {
    const previousBoard = createInitialBoard();
    const currentBoard = cloneBoard(previousBoard);
    currentBoard[3][0] = currentBoard[2][0];
    currentBoard[2][0] = null;

    const { plan, reason } = planPieceSlide({
      lastMove: { from: { row: 2, col: 0 }, to: { row: 3, col: 0 } },
      previousBoard,
      currentBoard,
      isFlipped: false,
      skipBecauseDrag: true,
      animationEnabled: true,
      reducedMotion: false,
    });

    expect(plan).toBeNull();
    expect(reason).toBe('drag');
  });

  it('does not replay a previous move after a takeback', () => {
    const startBoard = createInitialBoard();
    const afterFirstMove = cloneBoard(startBoard);
    afterFirstMove[3][0] = afterFirstMove[2][0];
    afterFirstMove[2][0] = null;
    const afterSecondMove = cloneBoard(afterFirstMove);
    afterSecondMove[3][1] = afterSecondMove[2][1];
    afterSecondMove[2][1] = null;

    const { plan, reason } = planPieceSlide({
      lastMove: { from: { row: 2, col: 0 }, to: { row: 3, col: 0 } },
      previousBoard: afterSecondMove,
      currentBoard: afterFirstMove,
      isFlipped: false,
      skipBecauseDrag: false,
      animationEnabled: true,
      reducedMotion: false,
    });

    expect(plan).toBeNull();
    expect(reason).toBe('not-a-forward-move');
  });

  it('respects reduced motion and the animation setting', () => {
    const previousBoard = createInitialBoard();
    const currentBoard = cloneBoard(previousBoard);
    currentBoard[3][0] = currentBoard[2][0];
    currentBoard[2][0] = null;
    const lastMove: Move = { from: { row: 2, col: 0 }, to: { row: 3, col: 0 } };

    expect(planPieceSlide({
      lastMove,
      previousBoard,
      currentBoard,
      isFlipped: false,
      skipBecauseDrag: false,
      animationEnabled: false,
      reducedMotion: false,
    }).reason).toBe('disabled');

    expect(planPieceSlide({
      lastMove,
      previousBoard,
      currentBoard,
      isFlipped: false,
      skipBecauseDrag: false,
      animationEnabled: true,
      reducedMotion: true,
    }).reason).toBe('reduced-motion');
  });

  it('flips the slide delta with board orientation', () => {
    expect(displayDelta({ row: 2, col: 0 }, { row: 3, col: 0 }, false)).toEqual({ dx: 0, dy: 1 });
    expect(displayDelta({ row: 2, col: 0 }, { row: 3, col: 0 }, true)).toEqual({ dx: 0, dy: -1 });
  });
});
