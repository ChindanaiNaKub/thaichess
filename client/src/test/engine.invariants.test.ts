import { describe, expect, it } from 'vitest';
import type { Board, GameState, PieceColor, PieceType, Position } from '@shared/types';
import {
  createEmptyBoard,
  createInitialBoard,
  createInitialGameState,
  createPositionState,
  getAllLegalMoves,
  getLegalMoves,
  getPositionAtPly,
  hasAnyLegalMoves,
  isInCheck,
  makeMove,
} from '@shared/engine';
import { mulberry32 } from '@shared/random';

function countPieces(board: Board): number {
  let total = 0;
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      if (board[row][col]) total += 1;
    }
  }
  return total;
}

function findKings(board: Board, color: PieceColor): Position[] {
  const kings: Position[] = [];
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = board[row][col];
      if (piece && piece.type === 'K' && piece.color === color) kings.push({ row, col });
    }
  }
  return kings;
}

function moveKey(from: Position, to: Position): string {
  return `${from.row},${from.col}->${to.row},${to.col}`;
}

function mirrorBoard(board: Board): Board {
  const mirrored = createEmptyBoard();
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = board[row][col];
      if (!piece) continue;
      mirrored[7 - row][col] = {
        type: piece.type,
        color: piece.color === 'white' ? 'black' : 'white',
      };
    }
  }
  return mirrored;
}

function mirrorPosition(pos: Position): Position {
  return { row: 7 - pos.row, col: pos.col };
}

function mirrorColor(color: PieceColor): PieceColor {
  return color === 'white' ? 'black' : 'white';
}

function expectBoardWellFormed(board: Board) {
  expect(board).toHaveLength(8);
  for (let row = 0; row < 8; row++) {
    expect(board[row]).toHaveLength(8);
    for (let col = 0; col < 8; col++) {
      const piece = board[row][col];
      if (!piece) continue;
      expect(['K', 'M', 'S', 'N', 'R', 'P', 'PM']).toContain(piece.type);
      expect(['white', 'black']).toContain(piece.color);
    }
  }
  for (const color of ['white', 'black'] as const) {
    expect(findKings(board, color)).toHaveLength(1);
  }
}

function expectTransitionInvariants(prev: GameState, next: GameState, from: Position, to: Position) {
  const move = next.moveHistory[next.moveHistory.length - 1];
  expect(move.from).toEqual(from);
  expect(move.to).toEqual(to);
  expect(next.turn).toBe(prev.turn === 'white' ? 'black' : 'white');
  expect(next.moveCount).toBe(prev.moveCount + 1);
  expect(next.moveHistory).toHaveLength(prev.moveHistory.length + 1);

  expectBoardWellFormed(next.board);

  // The side that just moved cannot be left in check.
  expect(isInCheck(next.board, prev.turn)).toBe(false);

  // Material is conserved except for the captured piece, and kings are never captured.
  expect(countPieces(next.board)).toBe(countPieces(prev.board) - (move.captured ? 1 : 0));
  if (move.captured) expect(move.captured.type).not.toBe('K');

  // Promotion always lands on a Met-like piece on the right rank.
  const arrived = next.board[to.row][to.col];
  expect(arrived).not.toBeNull();
  if (move.promoted) {
    expect(arrived?.type).toBe('PM');
    expect(to.row).toBe(prev.turn === 'white' ? 5 : 2);
  }
  for (let row = 0; row < 8; row++) {
    expect(next.board[row].some((piece) => piece?.type === 'P' && piece.color === 'white' && row === 7)).toBe(false);
    expect(next.board[row].some((piece) => piece?.type === 'P' && piece.color === 'black' && row === 0)).toBe(false);
  }

  // Check / mate / stalemate flags agree with an independent recomputation.
  const check = isInCheck(next.board, next.turn);
  const hasMoves = hasAnyLegalMoves(next.board, next.turn);
  expect(next.isCheck).toBe(check);
  expect(next.isCheckmate).toBe(check && !hasMoves);
  expect(next.isStalemate).toBe(!check && !hasMoves);
  if (next.gameOver) {
    expect(next.isCheckmate || next.isStalemate || next.isDraw).toBe(true);
  }
  if (next.isCheckmate) {
    expect(next.winner).toBe(prev.turn);
    expect(next.resultReason).toBe('checkmate');
  }
}

function randomPlayout(seed: number, maxPlies: number): GameState[] {
  const random = mulberry32(seed);
  const states: GameState[] = [createInitialGameState(0, 0)];
  for (let ply = 0; ply < maxPlies; ply++) {
    const state = states[states.length - 1];
    if (state.gameOver) break;
    const moves = getAllLegalMoves(state.board, state.turn);
    if (moves.length === 0) break;
    const chosen = moves[Math.floor(random() * moves.length)];
    const next = makeMove(state, chosen.from, chosen.to);
    expect(next).not.toBeNull();
    expectTransitionInvariants(state, next!, chosen.from, chosen.to);
    states.push(next!);
  }
  return states;
}

describe('Engine properties derived from fixed bugs', () => {
  it('never allows capturing a king through any legal move (fixed: disallow king capture)', () => {
    const board = createEmptyBoard();
    board[0][0] = { type: 'K', color: 'white' };
    board[6][4] = { type: 'R', color: 'white' };
    board[7][4] = { type: 'K', color: 'black' };
    const state = createPositionState(board, 'white');

    for (const move of getAllLegalMoves(board, 'white')) {
      expect(state.board[move.to.row][move.to.col]?.type).not.toBe('K');
      expect(makeMove(state, move.from, move.to)).not.toBeNull();
    }
    expect(makeMove(state, { row: 6, col: 4 }, { row: 7, col: 4 })).toBeNull();

    const adjacent = createEmptyBoard();
    adjacent[4][4] = { type: 'K', color: 'white' };
    adjacent[5][5] = { type: 'K', color: 'black' };
    expect(getLegalMoves(adjacent, { row: 4, col: 4 })).not.toContainEqual({ row: 5, col: 5 });
  });

  it('rejects every move once a game is over (fixed: reject moves after game over)', () => {
    const board = createEmptyBoard();
    board[0][0] = { type: 'K', color: 'white' };
    board[2][2] = { type: 'R', color: 'white' };
    board[7][7] = { type: 'K', color: 'black' };
    const finished: GameState = {
      ...createPositionState(board, 'white'),
      gameOver: true,
      resultReason: 'resignation',
      winner: 'white',
    };

    for (const move of getAllLegalMoves(board, 'white')) {
      expect(makeMove(finished, move.from, move.to)).toBeNull();
    }
  });

  it('keeps the counting limit and start count fixed after captures (fixed: counting state)', () => {
    const board = createEmptyBoard();
    board[0][0] = { type: 'K', color: 'white' };
    board[1][2] = { type: 'R', color: 'white' };
    board[7][7] = { type: 'R', color: 'white' };
    board[2][3] = { type: 'K', color: 'black' };
    const state: GameState = {
      ...createPositionState(board, 'black'),
      counting: {
        active: true,
        type: 'pieces_honor',
        countingColor: 'black',
        strongerColor: 'white',
        currentCount: 7,
        startCount: 4,
        limit: 8,
        finalAttackPending: false,
      },
    };

    const next = makeMove(state, { row: 2, col: 3 }, { row: 1, col: 2 });
    expect(next?.counting).toMatchObject({
      type: 'pieces_honor',
      currentCount: 8,
      startCount: 4,
      limit: 8,
      finalAttackPending: true,
    });
  });

  it('draws only after the 65th board-honor move, not the 64th (fixed: honor draw counting)', () => {
    const board = createEmptyBoard();
    board[0][0] = { type: 'K', color: 'white' };
    board[0][1] = { type: 'R', color: 'white' };
    board[7][7] = { type: 'K', color: 'black' };
    board[6][6] = { type: 'S', color: 'black' };
    const state: GameState = {
      ...createPositionState(board, 'black'),
      counting: {
        active: true,
        type: 'board_honor',
        countingColor: 'black',
        strongerColor: 'white',
        currentCount: 63,
        limit: 64,
        finalAttackPending: false,
      },
    };

    const sixtyFourth = makeMove(state, { row: 7, col: 7 }, { row: 7, col: 6 });
    expect(sixtyFourth?.isDraw).toBe(false);
    expect(sixtyFourth?.counting?.currentCount).toBe(64);

    const strongerMove = makeMove({ ...sixtyFourth!, turn: 'white' }, { row: 0, col: 1 }, { row: 1, col: 1 });
    const sixtyFifth = makeMove(strongerMove!, { row: 7, col: 6 }, { row: 7, col: 5 });
    expect(sixtyFifth?.isDraw).toBe(true);
    expect(sixtyFifth?.resultReason).toBe('counting_rule');
  });

  it('awards checkmate to the counting side instead of a counting draw (fixed: honor draw counting)', () => {
    const board = createEmptyBoard();
    board[0][0] = { type: 'K', color: 'black' };
    board[2][1] = { type: 'K', color: 'white' };
    board[0][3] = { type: 'R', color: 'white' };
    const state: GameState = {
      ...createPositionState(board, 'white'),
      counting: {
        active: true,
        type: 'pieces_honor',
        countingColor: 'white',
        strongerColor: 'white',
        currentCount: 7,
        startCount: 4,
        limit: 8,
        finalAttackPending: false,
      },
    };

    const next = makeMove(state, { row: 0, col: 3 }, { row: 0, col: 2 });
    expect(next?.isCheckmate).toBe(true);
    expect(next?.isDraw).toBe(false);
    expect(next?.winner).toBe('white');
    expect(next?.resultReason).toBe('checkmate');
  });

  it('ships the canonical Makruk starting position (fixed: starting position)', () => {
    const board = createInitialBoard();
    const whiteRank: PieceType[] = ['R', 'N', 'S', 'K', 'M', 'S', 'N', 'R'];
    const blackRank: PieceType[] = ['R', 'N', 'S', 'M', 'K', 'S', 'N', 'R'];
    expect(board[0].map((piece) => piece?.type)).toEqual(whiteRank);
    expect(board[7].map((piece) => piece?.type)).toEqual(blackRank);
    expect(board[2].every((piece) => piece?.type === 'P' && piece.color === 'white')).toBe(true);
    expect(board[5].every((piece) => piece?.type === 'P' && piece.color === 'black')).toBe(true);
    for (const row of [1, 3, 4, 6]) {
      expect(board[row].every((piece) => piece === null)).toBe(true);
    }
  });
});

describe('Engine invariants over randomized legal playouts', () => {
  const seeds = [1, 7, 42, 1337, 9001, 31337, 424242, 8675309];

  it('preserves material, turn, check, and game-over invariants on every move', () => {
    for (const seed of seeds) {
      randomPlayout(seed, 90);
    }
  });

  it('accepts exactly the moves that legal move generation reports', () => {
    for (const seed of seeds) {
      const states = randomPlayout(seed, 40);
      const state = states[Math.min(states.length - 1, Math.floor(states.length / 2))];
      if (state.gameOver) continue;

      const generated = getAllLegalMoves(state.board, state.turn);
      const legalKeys = new Set(generated.map((move) => moveKey(move.from, move.to)));

      for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
          const piece = state.board[row][col];
          if (!piece || piece.color !== state.turn) continue;
          const from = { row, col };
          const perPiece = getLegalMoves(state.board, from).map((to) => moveKey(from, to));
          const fromAll = generated
            .filter((move) => move.from.row === row && move.from.col === col)
            .map((move) => moveKey(move.from, move.to));
          expect(new Set(perPiece)).toEqual(new Set(fromAll));

          for (let tRow = 0; tRow < 8; tRow++) {
            for (let tCol = 0; tCol < 8; tCol++) {
              const to = { row: tRow, col: tCol };
              const accepted = makeMove(state, from, to);
              expect(accepted !== null).toBe(legalKeys.has(moveKey(from, to)));
            }
          }
        }
      }
    }
  });

  it('commutes with board mirroring and color swap', () => {
    for (const seed of seeds) {
      const states = randomPlayout(seed, 30);
      const state = states[states.length - 1];
      if (state.gameOver) continue;

      const mirroredBoard = mirrorBoard(state.board);
      const mirroredTurn = mirrorColor(state.turn);
      const moves = getAllLegalMoves(state.board, state.turn);
      if (moves.length === 0) continue;

      expect(getAllLegalMoves(mirroredBoard, mirroredTurn)).toHaveLength(moves.length);
      expect(isInCheck(state.board, state.turn)).toBe(isInCheck(mirroredBoard, mirroredTurn));

      const move = moves[Math.floor(mulberry32(seed)() * moves.length)];
      const next = makeMove(state, move.from, move.to);
      const mirroredNext = makeMove(
        createPositionState(mirroredBoard, mirroredTurn),
        mirrorPosition(move.from),
        mirrorPosition(move.to),
      );
      expect(mirroredNext).not.toBeNull();
      expect(mirrorBoard(next!.board)).toEqual(mirroredNext!.board);
    }
  });

  it('replays history to the same state as sequential play', () => {
    for (const seed of seeds.slice(0, 4)) {
      const states = randomPlayout(seed, 24);
      const finalState = states[states.length - 1];
      const replayed = getPositionAtPly(finalState.moveHistory, finalState.moveHistory.length - 1);
      expect(replayed.board).toEqual(finalState.board);
      expect(replayed.turn).toBe(finalState.turn);
      expect(replayed.isCheck).toBe(finalState.isCheck);
    }
  });
});
