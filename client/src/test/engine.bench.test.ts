import { describe, test } from 'vitest';
import {
  createInitialBoard,
  createInitialGameState,
  getLegalMoves,
  isInCheck,
  makeMove,
  hasAnyLegalMoves,
  getAllPieces,
  moveToNotation,
} from '@shared/engine';

const measure = (name: string, fn: () => void) =>
  test(name, async ({ bench }) => {
    await bench(name, fn).run();
  });

describe('Engine Performance Benchmarks', () => {
  const board = createInitialBoard();
  const gameState = createInitialGameState(300000, 300000);

  describe('Board Creation', () => {
    measure('createInitialBoard', () => {
      createInitialBoard();
    });

    measure('createInitialGameState', () => {
      createInitialGameState(300000, 300000);
    });
  });

  describe('Move Generation', () => {
    measure('getLegalMoves for pawn (center)', () => {
      getLegalMoves(board, { row: 2, col: 4 });
    });

    measure('getLegalMoves for rook (corner)', () => {
      getLegalMoves(board, { row: 0, col: 0 });
    });

    measure('getLegalMoves for knight (near center)', () => {
      getLegalMoves(board, { row: 0, col: 1 });
    });

    measure('getLegalMoves for king (center)', () => {
      getLegalMoves(board, { row: 0, col: 4 });
    });

    measure('getLegalMoves for Met (Queen)', () => {
      getLegalMoves(board, { row: 0, col: 3 });
    });

    measure('getLegalMoves for Khon (Silver)', () => {
      getLegalMoves(board, { row: 0, col: 2 });
    });
  });

  describe('Game State Queries', () => {
    measure('isInCheck (white)', () => {
      isInCheck(board, 'white');
    });

    measure('isInCheck (black)', () => {
      isInCheck(board, 'black');
    });

    measure('hasAnyLegalMoves (white)', () => {
      hasAnyLegalMoves(board, 'white');
    });

    measure('getAllPieces (white)', () => {
      getAllPieces(board, 'white');
    });

    measure('getAllPieces (black)', () => {
      getAllPieces(board, 'black');
    });
  });

  describe('Move Execution', () => {
    measure('makeMove (pawn push)', () => {
      makeMove(gameState, { row: 2, col: 4 }, { row: 3, col: 4 });
    });

    measure('moveToNotation', () => {
      const piece = { type: 'R' as const, color: 'white' as const };
      const move = {
        from: { row: 0, col: 0 },
        to: { row: 3, col: 0 },
        captured: { type: 'P' as const, color: 'black' as const },
      };
      moveToNotation(move, piece);
    });
  });

  describe('Bulk Operations', () => {
    measure('generate all legal moves for initial position', () => {
      for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
          const piece = board[row][col];
          if (piece && piece.color === 'white') {
            getLegalMoves(board, { row, col });
          }
        }
      }
    });

    measure('check all pieces for both colors', () => {
      getAllPieces(board, 'white');
      getAllPieces(board, 'black');
    });
  });
});
