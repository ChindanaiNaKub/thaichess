import { describe, expect, it } from 'vitest';
import { createEmptyBoard, createInitialBoard } from '@shared/engine';
import type { Board, Move, PieceColor, PieceType } from '@shared/types';
import {
  getCapturedSummary,
  getMaterialAdvantage,
} from '../lib/capturedSummary';

function moveWithCapture(type: 'P' | 'N' | 'R' | 'S' | 'M' | 'PM', color: 'white' | 'black' = 'black'): Move {
  return {
    from: { row: 0, col: 0 },
    to: { row: 0, col: 1 },
    captured: { type, color },
  };
}

const quietMove: Move = { from: { row: 0, col: 0 }, to: { row: 0, col: 1 } };

function boardWith(pieces: Array<{ row: number; col: number; type: PieceType; color: PieceColor }>): Board {
  const board = createEmptyBoard();
  for (const piece of pieces) {
    board[piece.row][piece.col] = { type: piece.type, color: piece.color };
  }
  return board;
}

describe('capturedSummary', () => {
  it('groups captures by type in display order', () => {
    const moves = [
      moveWithCapture('R'),
      quietMove,
      moveWithCapture('P'),
      quietMove,
      moveWithCapture('N'),
      quietMove,
      moveWithCapture('PM'),
      quietMove,
      moveWithCapture('M'),
      quietMove,
      moveWithCapture('S'),
    ];
    const summary = getCapturedSummary(moves, 'white', createInitialBoard());
    expect(summary.pieces).toEqual([
      { type: 'P', count: 1, capturedColor: 'black' },
      { type: 'M', count: 1, capturedColor: 'black' },
      { type: 'PM', count: 1, capturedColor: 'black' },
      { type: 'S', count: 1, capturedColor: 'black' },
      { type: 'N', count: 1, capturedColor: 'black' },
      { type: 'R', count: 1, capturedColor: 'black' },
    ]);
  });

  it('hides advantage when material is equal, including the starting board', () => {
    const board = createInitialBoard();
    expect(getMaterialAdvantage(board, 'white')).toBeNull();
    expect(getMaterialAdvantage(board, 'black')).toBeNull();
    expect(getCapturedSummary([], 'white', board)).toEqual({ pieces: [], advantage: null });
  });

  it('shows advantage only for the side that is ahead, including half-points', () => {
    const board = boardWith([
      { row: 0, col: 0, type: 'K', color: 'white' },
      { row: 7, col: 0, type: 'K', color: 'black' },
      { row: 0, col: 1, type: 'S', color: 'white' },
      { row: 7, col: 1, type: 'P', color: 'black' },
    ]);

    expect(getCapturedSummary([], 'white', board).advantage).toBe(1.5);
    expect(getCapturedSummary([], 'black', board).advantage).toBeNull();
  });

  it('computes advantage from the current board so promotions count', () => {
    const beforePromotion = boardWith([
      { row: 0, col: 3, type: 'K', color: 'white' },
      { row: 7, col: 3, type: 'K', color: 'black' },
      { row: 5, col: 0, type: 'P', color: 'white' },
      { row: 2, col: 0, type: 'P', color: 'black' },
    ]);
    const afterPromotion = boardWith([
      { row: 0, col: 3, type: 'K', color: 'white' },
      { row: 7, col: 3, type: 'K', color: 'black' },
      { row: 5, col: 0, type: 'PM', color: 'white' },
      { row: 2, col: 0, type: 'P', color: 'black' },
    ]);

    expect(getMaterialAdvantage(beforePromotion, 'white')).toBeNull();
    expect(getMaterialAdvantage(afterPromotion, 'white')).toBe(1);
    expect(getMaterialAdvantage(afterPromotion, 'black')).toBeNull();
  });

  it('attributes captures to the moving side', () => {
    const withoutCapture: Move = { from: { row: 0, col: 0 }, to: { row: 0, col: 1 } };
    const moves = [withoutCapture, moveWithCapture('N', 'white')];
    const board = createInitialBoard();
    expect(getCapturedSummary(moves, 'white', board).pieces).toEqual([]);
    expect(getCapturedSummary(moves, 'black', board).pieces).toEqual([
      { type: 'N', count: 1, capturedColor: 'white' },
    ]);
  });
});
