import { describe, expect, it } from 'vitest';
import {
  algebraicToPosition,
  boardMatchesPieceList,
  boardToPieceList,
  pieceListToBoard,
} from '@shared/puzzlePosition';
import type { PuzzlePiecePlacement } from '@shared/puzzlePosition';

describe('puzzle position helpers', () => {
  it('converts algebraic squares to positions', () => {
    expect(algebraicToPosition('a1')).toEqual({ row: 0, col: 0 });
    expect(algebraicToPosition('h8')).toEqual({ row: 7, col: 7 });
    expect(() => algebraicToPosition('i9')).toThrow('Invalid puzzle square');
    expect(() => algebraicToPosition('a0')).toThrow('Invalid puzzle square');
  });

  it('rejects duplicate placements', () => {
    const pieces: PuzzlePiecePlacement[] = [
      { square: 'e1', type: 'K', color: 'white' },
      { square: 'e1', type: 'K', color: 'white' },
    ];
    expect(() => pieceListToBoard(pieces)).toThrow('Duplicate puzzle piece placement');
  });

  it('round-trips a board back to its placements', () => {
    const pieces: PuzzlePiecePlacement[] = [
      { square: 'e1', type: 'K', color: 'white' },
      { square: 'a8', type: 'R', color: 'black' },
      { square: 'd4', type: 'P', color: 'white' },
    ];
    const board = pieceListToBoard(pieces);
    expect(boardToPieceList(board)).toEqual([
      { square: 'a8', type: 'R', color: 'black' },
      { square: 'd4', type: 'P', color: 'white' },
      { square: 'e1', type: 'K', color: 'white' },
    ]);
    expect(boardMatchesPieceList(board, pieces)).toBe(true);
  });

  it('reports mismatches and invalid lists as non-matching', () => {
    const board = pieceListToBoard([{ square: 'e1', type: 'K', color: 'white' }]);
    expect(boardMatchesPieceList(board, [{ square: 'e1', type: 'K', color: 'black' }])).toBe(false);
    expect(boardMatchesPieceList(board, [{ square: 'z9', type: 'K', color: 'white' }])).toBe(false);
  });
});
