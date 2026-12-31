import type { Board, GameState, PieceColor, PieceType } from './types';

/**
 * Compact, mutable Makruk position used by the search. It mirrors the rules in
 * `engine.ts` (no castling, no en passant, promotion to `PM` on the promotion
 * rank) but avoids cloning the board and re-scanning for the king on every
 * move, which is what made the old search slow.
 */

export const WHITE = 0;
export const BLACK = 1;

export const PIECE_PAWN = 1;
export const PIECE_KNIGHT = 2;
export const PIECE_KHON = 3;
export const PIECE_MET = 4;
export const PIECE_PROMOTED = 5;
export const PIECE_ROOK = 6;
export const PIECE_KING = 7;

export const COLOR_BIT = 8;

export const EMPTY = 0;

const TYPE_TO_CODE: Record<PieceType, number> = {
  P: PIECE_PAWN,
  N: PIECE_KNIGHT,
  S: PIECE_KHON,
  M: PIECE_MET,
  PM: PIECE_PROMOTED,
  R: PIECE_ROOK,
  K: PIECE_KING,
};

/** Material weights used for the Makruk counting rule (mirrors `makrukRules.ts`). */
const COUNTING_MATERIAL: number[] = [0, 100, 300, 250, 200, 200, 500, 0];

export function pieceCodeFor(type: PieceType, color: PieceColor): number {
  return TYPE_TO_CODE[type] | (color === 'white' ? 0 : COLOR_BIT);
}

export interface Position {
  /** 64 squares, 0 = empty, otherwise piece code (type | color bit). */
  sq: Int8Array;
  side: number;
  kingSq: [number, number];
  /** Unpromoted pawns on the board (either color). */
  pawns: number;
  /** Non-king piece count per color. */
  nonKing: [number, number];
  /** Material total per color using the counting-rule weights. */
  material: [number, number];
  keyLo: number;
  keyHi: number;
  /** Plies played since the position was created (used for the search ply). */
  ply: number;
}

function xorshift32(seed: number): () => number {
  let state = seed | 0;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0);
  };
}

const nextRandom = xorshift32(0x9e3779b9);

const ZOBRIST_LO: Int32Array = new Int32Array(16 * 64);
const ZOBRIST_HI: Int32Array = new Int32Array(16 * 64);
for (let i = 0; i < 16 * 64; i += 1) {
  ZOBRIST_LO[i] = nextRandom() | 0;
  ZOBRIST_HI[i] = nextRandom() | 0;
}
const ZOBRIST_SIDE_LO = nextRandom() | 0;
const ZOBRIST_SIDE_HI = nextRandom() | 0;

function zlo(piece: number, square: number): number {
  return ZOBRIST_LO[piece * 64 + square];
}

function zhi(piece: number, square: number): number {
  return ZOBRIST_HI[piece * 64 + square];
}

export function createEmptyPosition(): Position {
  return {
    sq: new Int8Array(64),
    side: WHITE,
    kingSq: [-1, -1],
    pawns: 0,
    nonKing: [0, 0],
    material: [0, 0],
    keyLo: 0,
    keyHi: 0,
    ply: 0,
  };
}

export function positionFromBoard(board: Board, turn: PieceColor): Position {
  const pos = createEmptyPosition();
  pos.side = turn === 'white' ? WHITE : BLACK;

  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      const piece = board[row][col];
      if (!piece) continue;
      const code = pieceCodeFor(piece.type, piece.color);
      const square = row * 8 + col;
      pos.sq[square] = code;
      const color = piece.color === 'white' ? WHITE : BLACK;
      pos.keyLo ^= zlo(code, square);
      pos.keyHi ^= zhi(code, square);

      if (piece.type === 'K') {
        pos.kingSq[color] = square;
      } else {
        pos.nonKing[color] += 1;
        pos.material[color] += COUNTING_MATERIAL[code & 7];
        if (piece.type === 'P') pos.pawns += 1;
      }
    }
  }

  if (pos.side === BLACK) {
    pos.keyLo ^= ZOBRIST_SIDE_LO;
    pos.keyHi ^= ZOBRIST_SIDE_HI;
  }

  return pos;
}

export function positionFromState(state: GameState): Position {
  return positionFromBoard(state.board, state.turn);
}

/* ------------------------------------------------------------------ */
/* Move encoding                                                      */
/* ------------------------------------------------------------------ */

export function packMove(from: number, to: number, captured: number, promoted: boolean): number {
  return from | (to << 6) | (captured << 12) | (promoted ? 1 << 16 : 0);
}

export function moveFrom(move: number): number {
  return move & 0x3f;
}

export function moveTo(move: number): number {
  return (move >> 6) & 0x3f;
}

export function moveCaptured(move: number): number {
  return (move >> 12) & 0xf;
}

export function movePromoted(move: number): boolean {
  return ((move >> 16) & 1) === 1;
}

/* ------------------------------------------------------------------ */
/* Precomputed piece attacks                                          */
/* ------------------------------------------------------------------ */

function inBoard(row: number, col: number): boolean {
  return row >= 0 && row < 8 && col >= 0 && col < 8;
}

const KNIGHT_TARGETS: Int16Array = new Int16Array(64 * 8).fill(-1);
const KING_TARGETS: Int16Array = new Int16Array(64 * 8).fill(-1);
const MET_TARGETS: Int16Array = new Int16Array(64 * 4).fill(-1);
const KHON_TARGETS: Int16Array = new Int16Array(2 * 64 * 5).fill(-1);

const KNIGHT_DELTAS: Array<[number, number]> = [
  [-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1],
];

for (let square = 0; square < 64; square += 1) {
  const row = square >> 3;
  const col = square & 7;

  let index = 0;
  for (const [dr, dc] of KNIGHT_DELTAS) {
    if (!inBoard(row + dr, col + dc)) continue;
    KNIGHT_TARGETS[square * 8 + index] = (row + dr) * 8 + col + dc;
    index += 1;
  }

  index = 0;
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      if (dr === 0 && dc === 0) continue;
      if (!inBoard(row + dr, col + dc)) continue;
      KING_TARGETS[square * 8 + index] = (row + dr) * 8 + col + dc;
      index += 1;
    }
  }

  index = 0;
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      if (dr === 0 || dc === 0) continue;
      if (!inBoard(row + dr, col + dc)) continue;
      MET_TARGETS[square * 4 + index] = (row + dr) * 8 + col + dc;
      index += 1;
    }
  }

  for (let color = 0; color < 2; color += 1) {
    const forward = color === WHITE ? 1 : -1;
    index = 0;
    for (let dr = -1; dr <= 1; dr += 1) {
      for (let dc = -1; dc <= 1; dc += 1) {
        if (dr === 0 || dc === 0) continue;
        if (!inBoard(row + dr, col + dc)) continue;
        KHON_TARGETS[color * 64 * 5 + square * 5 + index] = (row + dr) * 8 + col + dc;
        index += 1;
      }
    }
    if (inBoard(row + forward, col)) {
      KHON_TARGETS[color * 64 * 5 + square * 5 + index] = (row + forward) * 8 + col;
      index += 1;
    }
  }
}

/* ------------------------------------------------------------------ */
/* Attacks                                                            */
/* ------------------------------------------------------------------ */

export function isSquareAttacked(pos: Position, square: number, byColor: number): boolean {
  const sq = pos.sq;
  const row = square >> 3;
  const col = square & 7;
  const them = byColor === WHITE ? 0 : COLOR_BIT;

  // Pawn attackers.
  const pawnRow = byColor === WHITE ? row - 1 : row + 1;
  if (pawnRow >= 0 && pawnRow < 8) {
    const base = pawnRow * 8;
    if (col > 0 && sq[base + col - 1] === (PIECE_PAWN | them)) return true;
    if (col < 7 && sq[base + col + 1] === (PIECE_PAWN | them)) return true;
  }

  // King, knight, met, khon attackers.
  const kingIndex = square * 8;
  const knightIndex = square * 8;
  for (let i = 0; i < 8; i += 1) {
    const kingTarget = KING_TARGETS[kingIndex + i];
    if (kingTarget >= 0 && sq[kingTarget] === (PIECE_KING | them)) return true;
    const knightTarget = KNIGHT_TARGETS[knightIndex + i];
    if (knightTarget >= 0 && sq[knightTarget] === (PIECE_KNIGHT | them)) return true;
  }

  const metIndex = square * 4;
  for (let i = 0; i < 4; i += 1) {
    const metTarget = MET_TARGETS[metIndex + i];
    if (metTarget < 0) continue;
    const piece = sq[metTarget];
    if (
      piece === (PIECE_MET | them) ||
      piece === (PIECE_PROMOTED | them) ||
      piece === (PIECE_KHON | them)
    ) {
      return true;
    }
  }

  // A khon attacks straight ahead, so an attacker sits one rank behind the target.
  const khonRow = byColor === WHITE ? row - 1 : row + 1;
  if (khonRow >= 0 && khonRow < 8 && sq[khonRow * 8 + col] === (PIECE_KHON | them)) {
    return true;
  }

  // Rook attackers along ranks and files.
  const rookCode = PIECE_ROOK | them;
  for (let c = col - 1; c >= 0; c -= 1) {
    const piece = sq[row * 8 + c];
    if (piece) {
      if (piece === rookCode) return true;
      break;
    }
  }
  for (let c = col + 1; c < 8; c += 1) {
    const piece = sq[row * 8 + c];
    if (piece) {
      if (piece === rookCode) return true;
      break;
    }
  }
  for (let r = row - 1; r >= 0; r -= 1) {
    const piece = sq[r * 8 + col];
    if (piece) {
      if (piece === rookCode) return true;
      break;
    }
  }
  for (let r = row + 1; r < 8; r += 1) {
    const piece = sq[r * 8 + col];
    if (piece) {
      if (piece === rookCode) return true;
      break;
    }
  }

  return false;
}

export function isInCheckFast(pos: Position, color: number): boolean {
  const king = pos.kingSq[color];
  if (king < 0) return false;
  return isSquareAttacked(pos, king, color === WHITE ? BLACK : WHITE);
}

/* ------------------------------------------------------------------ */
/* Move generation                                                    */
/* ------------------------------------------------------------------ */

export const MAX_MOVES = 256;

export function generatePseudoMoves(pos: Position, moves: Int32Array, offset = 0): number {
  const sq = pos.sq;
  const side = pos.side;
  const own = side === WHITE ? 0 : COLOR_BIT;
  const promotedRank = side === WHITE ? 5 : 2;
  let count = offset;

  for (let from = 0; from < 64; from += 1) {
    const piece = sq[from];
    if (!piece || (piece & COLOR_BIT) !== own) continue;
    const type = piece & 7;

    switch (type) {
      case PIECE_PAWN: {
        const forward = side === WHITE ? 8 : -8;
        const target = from + forward;
        if (target >= 0 && target < 64 && sq[target] === EMPTY) {
          moves[count++] = packMove(from, target, 0, (target >> 3) === promotedRank);
        }
        const row = from >> 3;
        const col = from & 7;
        const captureRow = row + (side === WHITE ? 1 : -1);
        if (captureRow >= 0 && captureRow < 8) {
          const capturePromote = captureRow === promotedRank;
          if (col > 0) {
            const targetSquare = captureRow * 8 + col - 1;
            const captured = sq[targetSquare];
            if (captured && (captured & COLOR_BIT) !== own) {
              moves[count++] = packMove(from, targetSquare, captured, capturePromote);
            }
          }
          if (col < 7) {
            const targetSquare = captureRow * 8 + col + 1;
            const captured = sq[targetSquare];
            if (captured && (captured & COLOR_BIT) !== own) {
              moves[count++] = packMove(from, targetSquare, captured, capturePromote);
            }
          }
        }
        break;
      }

      case PIECE_KNIGHT: {
        const base = from * 8;
        for (let i = 0; i < 8; i += 1) {
          const target = KNIGHT_TARGETS[base + i];
          if (target < 0) break;
          const captured = sq[target];
          if (captured && (captured & COLOR_BIT) === own) continue;
          moves[count++] = packMove(from, target, captured, false);
        }
        break;
      }

      case PIECE_KING: {
        const base = from * 8;
        for (let i = 0; i < 8; i += 1) {
          const target = KING_TARGETS[base + i];
          if (target < 0) break;
          const captured = sq[target];
          if (captured && (captured & COLOR_BIT) === own) continue;
          moves[count++] = packMove(from, target, captured, false);
        }
        break;
      }

      case PIECE_MET:
      case PIECE_PROMOTED: {
        const base = from * 4;
        for (let i = 0; i < 4; i += 1) {
          const target = MET_TARGETS[base + i];
          if (target < 0) break;
          const captured = sq[target];
          if (captured && (captured & COLOR_BIT) === own) continue;
          moves[count++] = packMove(from, target, captured, false);
        }
        break;
      }

      case PIECE_KHON: {
        const base = side * 64 * 5 + from * 5;
        for (let i = 0; i < 5; i += 1) {
          const target = KHON_TARGETS[base + i];
          if (target < 0) break;
          const captured = sq[target];
          if (captured && (captured & COLOR_BIT) === own) continue;
          moves[count++] = packMove(from, target, captured, false);
        }
        break;
      }

      case PIECE_ROOK: {
        const row = from >> 3;
        const col = from & 7;
        for (let c = col - 1; c >= 0; c -= 1) {
          const target = row * 8 + c;
          const captured = sq[target];
          if (!captured) {
            moves[count++] = packMove(from, target, 0, false);
            continue;
          }
          if ((captured & COLOR_BIT) !== own) moves[count++] = packMove(from, target, captured, false);
          break;
        }
        for (let c = col + 1; c < 8; c += 1) {
          const target = row * 8 + c;
          const captured = sq[target];
          if (!captured) {
            moves[count++] = packMove(from, target, 0, false);
            continue;
          }
          if ((captured & COLOR_BIT) !== own) moves[count++] = packMove(from, target, captured, false);
          break;
        }
        for (let r = row - 1; r >= 0; r -= 1) {
          const target = r * 8 + col;
          const captured = sq[target];
          if (!captured) {
            moves[count++] = packMove(from, target, 0, false);
            continue;
          }
          if ((captured & COLOR_BIT) !== own) moves[count++] = packMove(from, target, captured, false);
          break;
        }
        for (let r = row + 1; r < 8; r += 1) {
          const target = r * 8 + col;
          const captured = sq[target];
          if (!captured) {
            moves[count++] = packMove(from, target, 0, false);
            continue;
          }
          if ((captured & COLOR_BIT) !== own) moves[count++] = packMove(from, target, captured, false);
          break;
        }
        break;
      }

      default:
        break;
    }
  }

  return count - offset;
}

/* ------------------------------------------------------------------ */
/* Make / unmake                                                      */
/* ------------------------------------------------------------------ */

export function makeMoveFast(pos: Position, move: number): number {
  const from = move & 0x3f;
  const to = (move >> 6) & 0x3f;
  const captured = (move >> 12) & 0xf;
  const promoted = ((move >> 16) & 1) === 1;
  const sq = pos.sq;
  const mover = pos.side;
  const piece = sq[from];

  pos.keyLo ^= zlo(piece, from);
  pos.keyHi ^= zhi(piece, from);

  if (captured) {
    pos.keyLo ^= zlo(captured, to);
    pos.keyHi ^= zhi(captured, to);
    const capturedColor = (captured & COLOR_BIT) === 0 ? WHITE : BLACK;
    pos.nonKing[capturedColor] -= 1;
    pos.material[capturedColor] -= COUNTING_MATERIAL[captured & 7];
    if ((captured & 7) === PIECE_PAWN) pos.pawns -= 1;
  }

  let placed = piece;
  if (promoted) {
    placed = PIECE_PROMOTED | (mover === WHITE ? 0 : COLOR_BIT);
    pos.pawns -= 1;
  }

  sq[from] = EMPTY;
  sq[to] = placed;

  pos.keyLo ^= zlo(placed, to);
  pos.keyHi ^= zhi(placed, to);

  const type = piece & 7;
  if (type === PIECE_KING) {
    pos.kingSq[mover] = to;
  } else if (promoted) {
    // Pawn becomes a met-like piece but stays a non-king piece of the mover.
    pos.material[mover] += COUNTING_MATERIAL[PIECE_PROMOTED] - COUNTING_MATERIAL[PIECE_PAWN];
  }

  pos.side = mover === WHITE ? BLACK : WHITE;
  pos.keyLo ^= ZOBRIST_SIDE_LO;
  pos.keyHi ^= ZOBRIST_SIDE_HI;
  pos.ply += 1;

  return captured;
}

export function unmakeMoveFast(pos: Position, move: number, captured: number): void {
  const from = move & 0x3f;
  const to = (move >> 6) & 0x3f;
  const promoted = ((move >> 16) & 1) === 1;
  const sq = pos.sq;
  const mover = pos.side === WHITE ? BLACK : WHITE;

  pos.ply -= 1;
  pos.side = mover;
  pos.keyLo ^= ZOBRIST_SIDE_LO;
  pos.keyHi ^= ZOBRIST_SIDE_HI;

  const placed = sq[to];
  pos.keyLo ^= zlo(placed, to);
  pos.keyHi ^= zhi(placed, to);

  const original = promoted
    ? PIECE_PAWN | (mover === WHITE ? 0 : COLOR_BIT)
    : placed;

  sq[to] = captured;
  sq[from] = original;

  pos.keyLo ^= zlo(original, from);
  pos.keyHi ^= zhi(original, from);

  if (captured) {
    pos.keyLo ^= zlo(captured, to);
    pos.keyHi ^= zhi(captured, to);
    const capturedColor = (captured & COLOR_BIT) === 0 ? WHITE : BLACK;
    pos.nonKing[capturedColor] += 1;
    pos.material[capturedColor] += COUNTING_MATERIAL[captured & 7];
    if ((captured & 7) === PIECE_PAWN) pos.pawns += 1;
  }

  if ((original & 7) === PIECE_KING) {
    pos.kingSq[mover] = from;
  } else if (promoted) {
    pos.pawns += 1;
    pos.material[mover] -= COUNTING_MATERIAL[PIECE_PROMOTED] - COUNTING_MATERIAL[PIECE_PAWN];
  }
}

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

/** Pieces-honor limit for the stronger side (mirrors `getMakrukPieceHonorLimit`). */
export function piecesHonorLimit(pos: Position, strongerColor: number): number {
  let rooks = 0;
  let khons = 0;
  let knights = 0;
  let metLike = 0;
  const bit = strongerColor === WHITE ? 0 : COLOR_BIT;

  for (let square = 0; square < 64; square += 1) {
    const piece = pos.sq[square];
    if (!piece || (piece & COLOR_BIT) !== bit) continue;
    switch (piece & 7) {
      case PIECE_ROOK: rooks += 1; break;
      case PIECE_KHON: khons += 1; break;
      case PIECE_KNIGHT: knights += 1; break;
      case PIECE_MET:
      case PIECE_PROMOTED: metLike += 1; break;
      default: break;
    }
  }

  if (rooks >= 2) return 8;
  if (rooks === 1) return 16;
  if (khons >= 2) return 22;
  if (knights >= 2) return 32;
  if (khons === 1) return 44;
  if (knights === 1) return 64;
  if (metLike > 0) return 64;
  return 64;
}

export function totalPieces(pos: Position): number {
  return pos.nonKing[WHITE] + pos.nonKing[BLACK] + 2;
}

/** Exposes a fast verification helper for tests: enumerate fully legal moves. */
export function generateLegalMoves(pos: Position, moves: Int32Array, legal: Int32Array): number {
  const pseudoCount = generatePseudoMoves(pos, moves);
  let legalCount = 0;
  const mover = pos.side;
  for (let i = 0; i < pseudoCount; i += 1) {
    const move = moves[i];
    const captured = makeMoveFast(pos, move);
    if (!isInCheckFast(pos, mover)) {
      legal[legalCount++] = move;
    }
    unmakeMoveFast(pos, move, captured);
  }
  return legalCount;
}

export function hasAnyLegalMove(pos: Position): boolean {
  const buffer = new Int32Array(MAX_MOVES);
  const count = generatePseudoMoves(pos, buffer);
  const mover = pos.side;
  for (let i = 0; i < count; i += 1) {
    const move = buffer[i];
    const captured = makeMoveFast(pos, move);
    const legal = !isInCheckFast(pos, mover);
    unmakeMoveFast(pos, move, captured);
    if (legal) return true;
  }
  return false;
}

/** Passes the turn without moving (null-move pruning only). */
export function makeNullMove(pos: Position): void {
  pos.side = pos.side === WHITE ? BLACK : WHITE;
  pos.keyLo ^= ZOBRIST_SIDE_LO;
  pos.keyHi ^= ZOBRIST_SIDE_HI;
  pos.ply += 1;
}

export function unmakeNullMove(pos: Position): void {
  pos.ply -= 1;
  pos.side = pos.side === WHITE ? BLACK : WHITE;
  pos.keyLo ^= ZOBRIST_SIDE_LO;
  pos.keyHi ^= ZOBRIST_SIDE_HI;
}

