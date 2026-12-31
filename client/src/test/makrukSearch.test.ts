import { describe, expect, it } from 'vitest';

import type { Board, GameState, PieceColor, PieceType } from '@shared/types';
import {
  createInitialGameState,
  getAllLegalMoves,
  getLegalMoves,
  isInCheck,
  makeMove,
} from '@shared/engine';
import { mulberry32 } from '@shared/random';
import {
  BLACK,
  WHITE,
  generateLegalMoves,
  generatePseudoMoves,
  hasAnyLegalMove,
  isInCheckFast,
  makeMoveFast,
  moveFrom,
  moveTo,
  positionFromState,
  unmakeMoveFast,
} from '@shared/makrukPosition';
import { evaluatePosition, searchGameState } from '@shared/makrukSearch';

function square(name: string) {
  return {
    col: name.charCodeAt(0) - 97,
    row: Number.parseInt(name[1], 10) - 1,
  };
}

function buildState(
  turn: PieceColor,
  placements: [square: string, type: PieceType, color: PieceColor][],
): GameState {
  const state = createInitialGameState(0, 0);
  const board: Board = Array.from({ length: 8 }, () => Array(8).fill(null));
  for (const [name, type, color] of placements) {
    const { row, col } = square(name);
    board[row][col] = { type, color };
  }
  return { ...state, board, turn, counting: null };
}

function squareName(squareIndex: number): string {
  return `${String.fromCharCode(97 + (squareIndex & 7))}${(squareIndex >> 3) + 1}`;
}

describe('makrukPosition move generation', () => {
  it('matches the reference rules engine on random playouts', () => {
    const random = mulberry32(424242);
    const moves = new Int32Array(256);
    const legal = new Int32Array(256);

    for (let game = 0; game < 8; game += 1) {
      let state = createInitialGameState(0, 0);
      for (let ply = 0; ply < 80 && !state.gameOver; ply += 1) {
        const pos = positionFromState(state);
        const count = generateLegalMoves(pos, moves, legal);
        const fastMoves = new Set<string>();
        for (let i = 0; i < count; i += 1) {
          fastMoves.add(`${moveFrom(legal[i])}-${moveTo(legal[i])}`);
        }

        const reference = new Set(
          getAllLegalMoves(state.board, state.turn).map(
            (move) => `${move.from.row * 8 + move.from.col}-${move.to.row * 8 + move.to.col}`,
          ),
        );
        expect([...fastMoves].sort()).toEqual([...reference].sort());
        expect(isInCheckFast(pos, state.turn === 'white' ? WHITE : BLACK)).toBe(
          isInCheck(state.board, state.turn),
        );
        expect(hasAnyLegalMove(pos)).toBe(reference.size > 0);

        const all = getAllLegalMoves(state.board, state.turn);
        if (all.length === 0) break;
        const pick = all[Math.floor(random() * all.length)];
        const next = makeMove(state, pick.from, pick.to);
        if (!next) break;
        state = next;
      }
    }
  });

  it('restores the position exactly after make/unmake', () => {
    const state = createInitialGameState(0, 0);
    const pos = positionFromState(state);
    const buffer = new Int32Array(256);
    const count = generatePseudoMoves(pos, buffer);
    const before = Array.from(pos.sq);
    const keyBefore = [pos.keyLo, pos.keyHi];
    const kingsBefore = [...pos.kingSq];

    for (let i = 0; i < count; i += 1) {
      const captured = makeMoveFast(pos, buffer[i]);
      unmakeMoveFast(pos, buffer[i], captured);
      expect(Array.from(pos.sq)).toEqual(before);
      expect([pos.keyLo, pos.keyHi]).toEqual(keyBefore);
      expect([...pos.kingSq]).toEqual(kingsBefore);
      expect(pos.side).toBe(WHITE);
    }
  });
});

describe('makrukSearch', () => {
  it('returns only legal moves even with a tiny budget', () => {
    const state = createInitialGameState(0, 0);
    const outcome = searchGameState(state, { maxDepth: 8, maxNodes: 1, maxMs: 1 });
    expect(outcome.moves.length).toBeGreaterThan(0);
    const legal = getAllLegalMoves(state.board, state.turn);
    const legalKeys = new Set(legal.map((move) => `${move.from.row * 8 + move.from.col}-${move.to.row * 8 + move.to.col}`));
    for (const move of outcome.moves) {
      expect(legalKeys.has(`${move.from * 1}-${move.to}`)).toBe(true);
    }
  });

  it('finds a mate in one', () => {
    const state = buildState('white', [
      ['h8', 'K', 'black'],
      ['f7', 'K', 'white'],
      ['g6', 'S', 'white'],
      ['a1', 'R', 'white'],
    ]);
    const outcome = searchGameState(state, { maxDepth: 4, maxNodes: 400000, maxMs: 400 });
    const best = outcome.best!;
    const next = makeMove(state, { row: best.from >> 3, col: best.from & 7 }, { row: best.to >> 3, col: best.to & 7 });
    expect(next?.isCheckmate).toBe(true);
  });

  it('prefers capturing a checking rook to reach the bare-kings draw', () => {
    const state = buildState('black', [
      ['a8', 'K', 'black'],
      ['c6', 'K', 'white'],
      ['a7', 'R', 'white'],
    ]);
    const outcome = searchGameState(state, { maxDepth: 6, maxNodes: 200000, maxMs: 400 });
    expect(squareName(outcome.best!.from)).toBe('a8');
    expect(squareName(outcome.best!.to)).toBe('a7');
  });

  it('keeps evaluation symmetric for mirrored material', () => {
    const white = buildState('white', [
      ['a1', 'R', 'white'],
      ['c3', 'N', 'white'],
      ['a8', 'K', 'black'],
    ]);
    const black = buildState('black', [
      ['a8', 'R', 'black'],
      ['c6', 'N', 'black'],
      ['a1', 'K', 'white'],
    ]);
    const whiteScore = evaluatePosition(positionFromState(white));
    const blackScore = evaluatePosition(positionFromState(black));
    expect(Math.abs(whiteScore - blackScore)).toBeLessThanOrEqual(2);
  });

  it('prefers the promotion when a pawn can promote safely', () => {
    const state = buildState('white', [
      ['a1', 'K', 'white'],
      ['e5', 'P', 'white'],
      ['h8', 'K', 'black'],
    ]);
    const outcome = searchGameState(state, { maxDepth: 6, maxNodes: 300000, maxMs: 400 });
    expect(squareName(outcome.best!.to)).toBe('e6');
    const next = makeMove(state, { row: outcome.best!.from >> 3, col: outcome.best!.from & 7 }, { row: outcome.best!.to >> 3, col: outcome.best!.to & 7 });
    expect(next?.board[5][4]?.type).toBe('PM');
  });

  it('respects the time budget closely', () => {
    const state = createInitialGameState(0, 0);
    const startedAt = Date.now();
    const outcome = searchGameState(state, { maxDepth: 20, maxNodes: 5000000, maxMs: 120 });
    const elapsed = Date.now() - startedAt;
    expect(elapsed).toBeLessThan(600);
    expect(outcome.timeMs).toBeLessThan(600);
    expect(outcome.depth).toBeGreaterThanOrEqual(1);
  });

  it('finds a legal move that is the only escape from a check', () => {
    const state = buildState('black', [
      ['a8', 'K', 'black'],
      ['d4', 'R', 'black'],
      ['b6', 'K', 'white'],
      ['c7', 'S', 'white'],
      ['h8', 'R', 'white'],
    ]);
    const outcome = searchGameState(state, { maxDepth: 8, maxNodes: 400000, maxMs: 400 });
    expect(squareName(outcome.best!.from)).toBe('d4');
    expect(squareName(outcome.best!.to)).toBe('d8');
  });

  it('never returns a move the reference engine rejects', () => {
    const state = createInitialGameState(0, 0);
    const outcome = searchGameState(state, { maxDepth: 6, maxNodes: 60000, maxMs: 200 });
    const best = outcome.best!;
    const from = { row: best.from >> 3, col: best.from & 7 };
    const to = { row: best.to >> 3, col: best.to & 7 };
    expect(getLegalMoves(state.board, from)).toContainEqual(to);
  });
});
