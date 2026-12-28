import { getAllLegalMoves, makeMove } from './engine';
import type { GameState, PieceColor, Position } from './types';

const TABLE_SIZE = 64 * 64 * 64 * 2;
const DRAW_REMAINING = 30000;

type TableKind = 2 | 3 | 4 | 5 | 6 | 7;

interface EndgameTable {
  status: Uint8Array;
  dist: Uint8Array;
  hasWins: boolean;
  maxDistance: number;
}

interface NormalizedEndgame {
  strongColor: PieceColor;
  kind: TableKind;
  sk: number;
  wk: number;
  sp: number;
  strongToMove: boolean;
}

const KIND_BY_PIECE: Record<string, TableKind> = {
  M: 2,
  S: 3,
  R: 4,
  N: 5,
  P: 6,
  PM: 7,
};

const KING_OFFSETS: ReadonlyArray<readonly [number, number]> = [
  [-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1],
];
const DIAGONAL_OFFSETS: ReadonlyArray<readonly [number, number]> = [
  [-1, -1], [-1, 1], [1, -1], [1, 1],
];
const ROOK_OFFSETS: ReadonlyArray<readonly [number, number]> = [
  [-1, 0], [1, 0], [0, -1], [0, 1],
];
const KNIGHT_OFFSETS: ReadonlyArray<readonly [number, number]> = [
  [-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1],
];

const tableCache = new Map<TableKind, EndgameTable>();

function square(row: number, col: number): number {
  return row * 8 + col;
}

function rowOf(sq: number): number {
  return sq >> 3;
}

function colOf(sq: number): number {
  return sq & 7;
}

function isAdjacent(a: number, b: number): boolean {
  const dr = Math.abs(rowOf(a) - rowOf(b));
  const dc = Math.abs(colOf(a) - colOf(b));
  return dr <= 1 && dc <= 1 && a !== b;
}

function pieceAttacks(kind: TableKind, from: number, target: number, superKing: number): boolean {
  const fr = rowOf(from);
  const fc = colOf(from);
  const tr = rowOf(target);
  const tc = colOf(target);
  const dr = tr - fr;
  const dc = tc - fc;
  const ar = Math.abs(dr);
  const ac = Math.abs(dc);

  if (kind === 4) {
    if (dr === 0 && dc !== 0) {
      const step = dc > 0 ? 1 : -1;
      for (let d = 1; d < ac; d += 1) {
        if (fr * 8 + fc + step * d === superKing) return false;
      }
      return true;
    }
    if (dc === 0 && dr !== 0) {
      const step = dr > 0 ? 1 : -1;
      for (let d = 1; d < ar; d += 1) {
        if ((fr + step * d) * 8 + fc === superKing) return false;
      }
      return true;
    }
    return false;
  }
  if (kind === 3) {
    return (ar === 1 && ac === 1) || (dr === 1 && dc === 0);
  }
  if (kind === 2 || kind === 7) {
    return ar === 1 && ac === 1;
  }
  if (kind === 5) {
    return (ar === 2 && ac === 1) || (ar === 1 && ac === 2);
  }
  if (kind === 6) {
    return dr === 1 && ac === 1;
  }
  return false;
}

function encodeState(sk: number, wk: number, sp: number, turn: number): number {
  return (((sk * 64) + wk) * 64 + sp) * 2 + turn;
}

// Pawn states stop before the promotion row: a lone promoted Met (or Met) cannot
// mate a bare king under these movement rules, so promotion is always a draw.
function isValidState(kind: TableKind, sk: number, wk: number, sp: number, turn: number): boolean {
  if (sk === wk || sk === sp || wk === sp) return false;
  if (isAdjacent(sk, wk)) return false;
  if (kind === 6 && rowOf(sp) > 4) return false;
  if (turn === 0 && pieceAttacks(kind, sp, wk, sk)) return false;
  return true;
}

function whiteKingTargets(sk: number, wk: number, sp: number): number[] {
  const out: number[] = [];
  const r = rowOf(sk);
  const c = colOf(sk);
  for (const [dr, dc] of KING_OFFSETS) {
    const nr = r + dr;
    const nc = c + dc;
    if (nr < 0 || nr > 7 || nc < 0 || nc > 7) continue;
    const to = square(nr, nc);
    if (to === wk || to === sp) continue;
    if (isAdjacent(to, wk)) continue;
    out.push(to);
  }
  return out;
}

function blackInCheck(kind: TableKind, sk: number, wk: number, sp: number): boolean {
  return isAdjacent(sk, wk) || pieceAttacks(kind, sp, wk, sk);
}

function blackKingMoves(
  kind: TableKind,
  sk: number,
  wk: number,
  sp: number,
): { targets: number[]; canCapture: boolean } {
  const targets: number[] = [];
  let canCapture = false;
  const r = rowOf(wk);
  const c = colOf(wk);
  for (const [dr, dc] of KING_OFFSETS) {
    const nr = r + dr;
    const nc = c + dc;
    if (nr < 0 || nr > 7 || nc < 0 || nc > 7) continue;
    const to = square(nr, nc);
    if (to === sk) continue;
    if (isAdjacent(to, sk)) continue;
    if (to === sp) {
      if (!isAdjacent(sp, sk)) canCapture = true;
      continue;
    }
    if (pieceAttacks(kind, sp, to, sk)) continue;
    targets.push(to);
  }
  return { targets, canCapture };
}

function reversePieceOrigins(kind: TableKind, sp: number, sk: number, wk: number): number[] {
  const out: number[] = [];
  const r = rowOf(sp);
  const c = colOf(sp);
  const pushIfFree = (from: number) => {
    if (from === sk || from === wk) return;
    out.push(from);
  };

  if (kind === 4) {
    for (const [dr, dc] of ROOK_OFFSETS) {
      for (let d = 1; d < 8; d += 1) {
        const nr = r + dr * d;
        const nc = c + dc * d;
        if (nr < 0 || nr > 7 || nc < 0 || nc > 7) break;
        const from = square(nr, nc);
        if (from === sk || from === wk) break;
        pushIfFree(from);
      }
    }
  } else if (kind === 5) {
    for (const [dr, dc] of KNIGHT_OFFSETS) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr > 7 || nc < 0 || nc > 7) continue;
      pushIfFree(square(nr, nc));
    }
  } else {
    for (const [dr, dc] of DIAGONAL_OFFSETS) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr > 7 || nc < 0 || nc > 7) continue;
      pushIfFree(square(nr, nc));
    }
    if (kind === 3 && r - 1 >= 0) {
      pushIfFree(square(r - 1, c));
    }
    if (kind === 6 && r - 1 >= 0) {
      pushIfFree(square(r - 1, c));
    }
  }

  return out;
}

function buildTable(kind: TableKind): EndgameTable {
  const status = new Uint8Array(TABLE_SIZE);
  const dist = new Uint8Array(TABLE_SIZE);
  const remaining = new Uint16Array(TABLE_SIZE);
  const buckets: number[][] = [];

  const enqueue = (index: number, distance: number) => {
    status[index] = 1;
    dist[index] = distance;
    (buckets[distance] ||= []).push(index);
  };

  for (let sk = 0; sk < 64; sk += 1) {
    for (let wk = 0; wk < 64; wk += 1) {
      for (let sp = 0; sp < 64; sp += 1) {
        if (!isValidState(kind, sk, wk, sp, 1)) continue;
        const index = encodeState(sk, wk, sp, 1);
        const inCheck = blackInCheck(kind, sk, wk, sp);
        const { targets, canCapture } = blackKingMoves(kind, sk, wk, sp);
        if (canCapture) {
          remaining[index] = DRAW_REMAINING;
        } else if (targets.length === 0) {
          if (inCheck) {
            enqueue(index, 0);
          } else {
            remaining[index] = DRAW_REMAINING;
          }
        } else {
          remaining[index] = targets.length;
        }
      }
    }
  }

  const propagateWin = (index: number, distance: number) => {
    const turn = index & 1;
    let rest = (index - turn) / 2;
    const sp = rest & 63;
    rest = (rest - sp) / 64;
    const wk = rest & 63;
    const sk = (rest - wk) / 64;

    if (turn === 0) {
      const r = rowOf(wk);
      const c = colOf(wk);
      for (const [dr, dc] of KING_OFFSETS) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nr > 7 || nc < 0 || nc > 7) continue;
        const prevWk = square(nr, nc);
        if (!isValidState(kind, sk, prevWk, sp, 1)) continue;
        const predecessor = encodeState(sk, prevWk, sp, 1);
        if (status[predecessor] || remaining[predecessor] >= DRAW_REMAINING) continue;
        remaining[predecessor] -= 1;
        if (remaining[predecessor] === 0) {
          enqueue(predecessor, distance + 1);
        }
      }
      return;
    }

    const addWhitePredecessor = (prevSk: number, prevSp: number) => {
      if (!isValidState(kind, prevSk, wk, prevSp, 0)) return;
      const predecessor = encodeState(prevSk, wk, prevSp, 0);
      if (status[predecessor]) return;
      enqueue(predecessor, distance + 1);
    };

    for (const target of whiteKingTargets(sk, wk, sp)) {
      addWhitePredecessor(target, sp);
    }
    for (const origin of reversePieceOrigins(kind, sp, sk, wk)) {
      addWhitePredecessor(sk, origin);
    }
  };

  let maxDistance = 0;
  for (let distance = 0; distance < buckets.length; distance += 1) {
    const bucket = buckets[distance];
    if (!bucket) continue;
    for (const index of bucket) {
      propagateWin(index, distance);
      if (distance > maxDistance) maxDistance = distance;
    }
  }

  let hasWins = false;
  for (let index = 0; index < TABLE_SIZE; index += 1) {
    if (status[index]) {
      hasWins = true;
      break;
    }
  }

  return { status, dist, hasWins, maxDistance };
}

function getTable(kind: TableKind): EndgameTable {
  let table = tableCache.get(kind);
  if (!table) {
    table = buildTable(kind);
    tableCache.set(kind, table);
  }
  return table;
}

function normalizePosition(state: GameState): NormalizedEndgame | null {
  let whiteKing: Position | null = null;
  let blackKing: Position | null = null;
  let whitePiece: { type: string; pos: Position } | null = null;
  let blackPiece: { type: string; pos: Position } | null = null;
  let whiteOthers = 0;
  let blackOthers = 0;

  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      const piece = state.board[row][col];
      if (!piece) continue;
      if (piece.type === 'K') {
        if (piece.color === 'white') whiteKing = { row, col };
        else blackKing = { row, col };
        continue;
      }
      if (piece.color === 'white') {
        whiteOthers += 1;
        if (whiteOthers === 1) whitePiece = { type: piece.type, pos: { row, col } };
      } else {
        blackOthers += 1;
        if (blackOthers === 1) blackPiece = { type: piece.type, pos: { row, col } };
      }
    }
  }

  if (!whiteKing || !blackKing) return null;
  const whiteBare = whiteOthers === 0;
  const blackBare = blackOthers === 0;
  if (whiteBare === blackBare) return null;

  const strongColor: PieceColor = whiteBare ? 'black' : 'white';
  const strongPiece = whiteBare ? blackPiece : whitePiece;
  const strongKing = whiteBare ? blackKing : whiteKing;
  const weakKing = whiteBare ? whiteKing : blackKing;
  if (!strongPiece) return null;

  const kind = KIND_BY_PIECE[strongPiece.type];
  if (!kind) return null;

  const flip = strongColor === 'black';
  const toIndex = (pos: Position) => square(flip ? 7 - pos.row : pos.row, pos.col);

  return {
    strongColor,
    kind,
    sk: toIndex(strongKing),
    wk: toIndex(weakKing),
    sp: toIndex(strongPiece.pos),
    strongToMove: state.turn === strongColor,
  };
}

interface TablebaseProbe {
  applicable: boolean;
  strongColor: PieceColor | null;
  strongWin: boolean;
  distance: number;
}

export function probeEndgameTablebase(state: GameState): TablebaseProbe {
  const normalized = normalizePosition(state);
  if (!normalized) {
    return { applicable: false, strongColor: null, strongWin: false, distance: 0 };
  }
  const table = getTable(normalized.kind);
  const index = encodeState(
    normalized.sk,
    normalized.wk,
    normalized.sp,
    normalized.strongToMove ? 0 : 1,
  );
  const strongWin = table.status[index] === 1;
  return {
    applicable: true,
    strongColor: normalized.strongColor,
    strongWin,
    distance: strongWin ? table.dist[index] : 0,
  };
}

/**
 * Picks a tablebase move for solved small-material endgames (king plus one piece
 * against a bare king). Returns null when the position is not covered or when the
 * solver has no forced win to follow, letting the normal search choose a move.
 */
export function getEndgameTablebaseMove(state: GameState): { from: Position; to: Position } | null {
  if (state.gameOver) return null;
  const normalized = normalizePosition(state);
  if (!normalized) return null;

  const table = getTable(normalized.kind);
  const rootIndex = encodeState(
    normalized.sk,
    normalized.wk,
    normalized.sp,
    normalized.strongToMove ? 0 : 1,
  );
  const rootWinning = table.status[rootIndex] === 1;
  const legalMoves = getAllLegalMoves(state.board, state.turn);
  if (legalMoves.length === 0) return null;

  const strongMoves = normalized.strongToMove;
  let bestMove: { from: Position; to: Position; distance: number } | null = null;
  let drawingMove: { from: Position; to: Position } | null = null;

  for (const move of legalMoves) {
    const nextState = makeMove(state, move.from, move.to);
    if (!nextState) continue;

    if (strongMoves) {
      if (nextState.gameOver) {
        if (nextState.winner === normalized.strongColor) {
          return { from: move.from, to: move.to };
        }
        continue;
      }
      const child = normalizePosition(nextState);
      if (!child) continue;
      const childIndex = encodeState(child.sk, child.wk, child.sp, child.strongToMove ? 0 : 1);
      if (table.status[childIndex] !== 1) continue;
      const distance = table.dist[childIndex];
      if (!bestMove || distance < bestMove.distance) {
        bestMove = { from: move.from, to: move.to, distance };
      }
      continue;
    }

    if (nextState.gameOver) {
      if (nextState.winner !== normalized.strongColor) {
        return { from: move.from, to: move.to };
      }
      continue;
    }
    const child = normalizePosition(nextState);
    if (!child) continue;
    const childIndex = encodeState(child.sk, child.wk, child.sp, child.strongToMove ? 0 : 1);
    if (table.status[childIndex] !== 1) {
      drawingMove = drawingMove ?? { from: move.from, to: move.to };
      if (!rootWinning) {
        return drawingMove;
      }
      continue;
    }
    const distance = table.dist[childIndex];
    // A losing defender only plays to extend the mate; the normal move choice
    // still matters if the game is already past the counting deadline.
    if (!bestMove || distance > bestMove.distance) {
      bestMove = { from: move.from, to: move.to, distance };
    }
  }

  if (strongMoves) {
    return bestMove ? { from: bestMove.from, to: bestMove.to } : null;
  }
  if (drawingMove) return drawingMove;
  return bestMove ? { from: bestMove.from, to: bestMove.to } : null;
}

export function resetEndgameTablebaseCache(): void {
  tableCache.clear();
}

export function getEndgameTablebaseStats(kind: TableKind): { hasWins: boolean; maxDistance: number } {
  const table = getTable(kind);
  return { hasWins: table.hasWins, maxDistance: table.maxDistance };
}
