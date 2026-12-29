import { describe, expect, it } from 'vitest';
import {
  countPieces,
  findKing,
  getPieceAt,
  hasPiece,
  hasPieceOfColor,
  isCapture,
  isInBounds,
  isPieceColor,
  isPieceType,
  isPromotion,
  isSamePosition,
  isEmptySquare,
} from '@shared/utils/guards';
import { createEmptyBoard, createInitialBoard } from '@shared/engine';
import type { Piece } from '@shared/types';

const whiteKing: Piece = { type: 'K', color: 'white' };

describe('board guards', () => {
  it('detects pieces and piece properties', () => {
    expect(hasPiece(whiteKing)).toBe(true);
    expect(hasPiece(null)).toBe(false);
    expect(isPieceType(whiteKing, 'K')).toBe(true);
    expect(isPieceType(whiteKing, 'R')).toBe(false);
    expect(isPieceColor(whiteKing, 'white')).toBe(true);
    expect(isPieceColor(whiteKing, 'black')).toBe(false);
  });

  it('validates bounds and compares positions', () => {
    expect(isInBounds({ row: 0, col: 0 })).toBe(true);
    expect(isInBounds({ row: 7, col: 7 })).toBe(true);
    expect(isInBounds({ row: -1, col: 0 })).toBe(false);
    expect(isInBounds({ row: 8, col: 0 })).toBe(false);
    expect(isSamePosition({ row: 1, col: 2 }, { row: 1, col: 2 })).toBe(true);
    expect(isSamePosition({ row: 1, col: 2 }, { row: 2, col: 1 })).toBe(false);
  });

  it('detects captures and promotions', () => {
    expect(isCapture({ captured: whiteKing })).toBe(true);
    expect(isCapture({ captured: null })).toBe(false);
    expect(isCapture({})).toBe(false);
    expect(isPromotion({ promoted: true })).toBe(true);
    expect(isPromotion({ promoted: false })).toBe(false);
  });

  it('reads squares safely and counts pieces', () => {
    const board = createInitialBoard();
    expect(getPieceAt(board, { row: 0, col: 0 })).toEqual({ type: 'R', color: 'white' });
    expect(getPieceAt(board, { row: -1, col: 0 })).toBeNull();
    expect(countPieces(board, 'white')).toBe(16);
    expect(countPieces(board, 'black', 'P')).toBe(8);
    expect(countPieces(board, 'white', 'PM')).toBe(0);
    expect(findKing(board, 'black')).toEqual({ row: 7, col: 4 });
    expect(isEmptySquare(board, { row: 3, col: 3 })).toBe(true);
    expect(hasPieceOfColor(board, { row: 2, col: 0 }, 'white')).toBe(true);
    expect(hasPieceOfColor(board, { row: 2, col: 0 }, 'black')).toBe(false);
  });

  it('returns an empty board with no kings as expected', () => {
    const empty = createEmptyBoard();
    expect(findKing(empty, 'white')).toBeNull();
    expect(countPieces(empty, 'black')).toBe(0);
  });
});
