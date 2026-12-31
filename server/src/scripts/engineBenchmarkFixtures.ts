import { createInitialGameState, makeMove } from '../../../shared/engine';
import { mulberry32 } from '../../../shared/random';
import type { Board, GameState, PieceColor, PieceType } from '../../../shared/types';
import {
  BLACK,
  WHITE,
  generatePseudoMoves,
  hasAnyLegalMove,
  isInCheckFast,
  makeMoveFast,
  moveFrom,
  moveTo,
  positionFromBoard,
  unmakeMoveFast,
  type Position,
} from '../../../shared/makrukPosition';

export interface BenchmarkPosition {
  name: string;
  /** Board and side to move, using the project's piece letters (F = promoted pawn). */
  position: string;
  turn: PieceColor;
  /** Mate distance in plies (1 = mate in 1). */
  mateInPlies: number;
}

// One buffer per remaining-ply level so the recursive solver never overwrites
// the move list an outer frame is still iterating.
const SOLVER_BUFFERS: Int32Array[] = Array.from({ length: 8 }, () => new Int32Array(256));
const MOVE_BUFFER = new Int32Array(256);

function solverBuffer(plies: number): Int32Array {
  return SOLVER_BUFFERS[Math.min(Math.max(plies, 0), SOLVER_BUFFERS.length - 1)];
}

/** Negamax mate solver on the fast board: can `attacker` force mate within `plies` plies? */
export function mateIn(pos: Position, plies: number, attacker: number): boolean {
  if (plies <= 0) return false;
  const mover = pos.side;
  const buffer = solverBuffer(plies);
  const count = generatePseudoMoves(pos, buffer);

  if (mover === attacker) {
    for (let i = 0; i < count; i += 1) {
      const move = buffer[i];
      const captured = makeMoveFast(pos, move);
      const legal = !isInCheckFast(pos, mover);
      if (legal) {
        const opponent = mover === WHITE ? BLACK : WHITE;
        const mated = isInCheckFast(pos, opponent) && !hasAnyLegalMove(pos);
        const forced = mated || mateIn(pos, plies - 1, attacker);
        unmakeMoveFast(pos, move, captured);
        if (forced) return true;
        continue;
      }
      unmakeMoveFast(pos, move, captured);
    }
    return false;
  }

  // Defender to move: every legal reply must still lose within the remaining plies.
  let legalReply = false;
  for (let i = 0; i < count; i += 1) {
    const move = buffer[i];
    const captured = makeMoveFast(pos, move);
    const legal = !isInCheckFast(pos, mover);
    if (legal) {
      legalReply = true;
      const attackerWins = mateIn(pos, plies - 1, attacker);
      unmakeMoveFast(pos, move, captured);
      if (!attackerWins) return false;
      continue;
    }
    unmakeMoveFast(pos, move, captured);
  }
  return legalReply;
}

const PIECE_LETTER: Record<PieceType, string> = {
  K: 'K',
  M: 'M',
  S: 'S',
  R: 'R',
  N: 'N',
  P: 'P',
  PM: 'F',
};

export function serializeBenchmarkPosition(board: Board, turn: PieceColor): string {
  const ranks: string[] = [];
  for (let row = 7; row >= 0; row -= 1) {
    let rank = '';
    let empty = 0;
    for (let col = 0; col < 8; col += 1) {
      const piece = board[row][col];
      if (!piece) {
        empty += 1;
        continue;
      }
      if (empty > 0) {
        rank += String(empty);
        empty = 0;
      }
      const letter = PIECE_LETTER[piece.type];
      rank += piece.color === 'white' ? letter : letter.toLowerCase();
    }
    if (empty > 0) rank += String(empty);
    ranks.push(rank);
  }
  return `${ranks.join('/')} ${turn === 'white' ? 'w' : 'b'}`;
}

export function parseBenchmarkPosition(serialized: string): { board: Board; turn: PieceColor } | null {
  const [boardPart, turnPart] = serialized.trim().split(/\s+/);
  if (!boardPart || !turnPart) return null;
  const letterToType: Record<string, PieceType> = {
    K: 'K',
    M: 'M',
    S: 'S',
    R: 'R',
    N: 'N',
    P: 'P',
    F: 'PM',
  };
  const ranks = boardPart.split('/');
  if (ranks.length !== 8) return null;
  const board: Board = Array.from({ length: 8 }, () => Array(8).fill(null));
  for (let rankIndex = 0; rankIndex < 8; rankIndex += 1) {
    let col = 0;
    for (const char of ranks[rankIndex]) {
      if (/\d/.test(char)) {
        col += Number(char);
        continue;
      }
      const type = letterToType[char.toUpperCase()];
      if (!type || col > 7) return null;
      board[7 - rankIndex][col] = {
        type,
        color: char === char.toUpperCase() ? 'white' : 'black',
      };
      col += 1;
    }
    if (col !== 8) return null;
  }
  return { board, turn: turnPart === 'w' ? 'white' : 'black' };
}

/**
 * True when the side to move can hand the opponent a stalemate draw. Mating
 * positions with that escape hatch are useless as mate fixtures because a draw
 * is just as good as the mate.
 */
function hasStalemateResource(pos: Position, attacker: number): boolean {
  const buffer = solverBuffer(1);
  const count = generatePseudoMoves(pos, buffer);
  for (let i = 0; i < count; i += 1) {
    const move = buffer[i];
    const captured = makeMoveFast(pos, move);
    const legal = !isInCheckFast(pos, attacker);
    if (legal) {
      const opponent = attacker === WHITE ? BLACK : WHITE;
      const stalemate = !isInCheckFast(pos, opponent) && !hasAnyLegalMove(pos);
      unmakeMoveFast(pos, move, captured);
      if (stalemate) return true;
      continue;
    }
    unmakeMoveFast(pos, move, captured);
  }
  return false;
}

function collectLegalMoves(state: GameState): { from: { row: number; col: number }; to: { row: number; col: number } }[] {
  const pos = positionFromBoard(state.board, state.turn);
  const count = generatePseudoMoves(pos, MOVE_BUFFER);
  const moves: { from: { row: number; col: number }; to: { row: number; col: number } }[] = [];
  const mover = pos.side;
  for (let i = 0; i < count; i += 1) {
    const move = MOVE_BUFFER[i];
    const captured = makeMoveFast(pos, move);
    if (!isInCheckFast(pos, mover)) {
      const from = moveFrom(move);
      const to = moveTo(move);
      moves.push({
        from: { row: from >> 3, col: from & 7 },
        to: { row: to >> 3, col: to & 7 },
      });
    }
    unmakeMoveFast(pos, move, captured);
  }
  return moves;
}

/**
 * Deterministically samples random playouts and keeps positions that require a
 * forced mate at the requested distances.
 */
export function generateMateFixtures(options: {
  countPerSuite: Record<number, number>;
  seeds?: number;
  maxPlies?: number;
  budgetMs?: number;
}): BenchmarkPosition[] {
  const { countPerSuite, seeds = 500, maxPlies = 100, budgetMs = 60_000 } = options;
  const wanted = new Map<number, number>();
  for (const [plies, count] of Object.entries(countPerSuite)) wanted.set(Number(plies), count);

  const distances = [...wanted.keys()].sort((a, b) => a - b);
  const found: BenchmarkPosition[] = [];
  const seen = new Set<string>();
  const startedAt = Date.now();
  const random = mulberry32(20240607);

  for (let seed = 1; seed <= seeds; seed += 1) {
    if (Date.now() - startedAt > budgetMs) break;
    if ([...wanted.values()].every((remaining) => remaining <= 0)) break;

    let state = createInitialGameState(0, 0);
    for (let ply = 0; ply < maxPlies; ply += 1) {
      if (state.gameOver) break;

      const pos = positionFromBoard(state.board, state.turn);
      const attacker = pos.side;
      for (const distance of distances) {
        if ((wanted.get(distance) ?? 0) <= 0) continue;
        if (!mateIn(pos, distance, attacker)) continue;
        if (distance > 1 && mateIn(pos, distance - 2, attacker)) continue;
        if (hasStalemateResource(pos, attacker)) continue;
        const serialized = serializeBenchmarkPosition(state.board, state.turn);
        if (!seen.has(serialized)) {
          seen.add(serialized);
          found.push({
            name: `mate-in-${(distance + 1) / 2}-${found.length + 1}`,
            position: serialized,
            turn: state.turn,
            mateInPlies: distance,
          });
          wanted.set(distance, (wanted.get(distance) ?? 0) - 1);
        }
        break;
      }

      const moves = collectLegalMoves(state);
      if (moves.length === 0) break;
      const pick = moves[Math.floor(random() * moves.length)];
      const next = makeMove(state, pick.from, pick.to);
      if (!next) break;
      state = next;
    }
  }

  return found;
}
