import type { CountingState, GameState } from './types';
import {
  BLACK,
  COLOR_BIT,
  EMPTY,
  MAX_MOVES,
  PIECE_KING,
  PIECE_KHON,
  PIECE_KNIGHT,
  PIECE_MET,
  PIECE_PAWN,
  PIECE_PROMOTED,
  PIECE_ROOK,
  WHITE,
  generatePseudoMoves,
  hasAnyLegalMove,
  isInCheckFast,
  makeMoveFast,
  makeNullMove,
  moveCaptured,
  moveFrom,
  movePromoted,
  moveTo,
  piecesHonorLimit,
  positionFromState,
  totalPieces,
  unmakeMoveFast,
  unmakeNullMove,
  type Position,
} from './makrukPosition';

const MATE_SCORE = 100000;
const MATE_BOUND = 90000;
const MAX_PLY = 96;
const INFINITY = 1000000;

/** Material value by piece code (P=1, N=2, S=3, M=4, PM=5, R=6, K=7). */
const PIECE_VALUE = [0, 100, 300, 250, 200, 200, 500, 0];

/* Piece-square tables, written for white (row 0 = white's back rank) and
   mirrored for black with `square ^ 56`. */

const PAWN_PST = [
  0, 0, 0, 0, 0, 0, 0, 0,
  0, 0, 0, 0, 0, 0, 0, 0,
  0, 2, 6, 8, 8, 6, 2, 0,
  0, 8, 14, 20, 20, 16, 10, 0,
  0, 24, 38, 48, 48, 40, 26, 0,
  0, 0, 0, 0, 0, 0, 0, 0,
  0, 0, 0, 0, 0, 0, 0, 0,
  0, 0, 0, 0, 0, 0, 0, 0,
];

const KNIGHT_PST = [
  -12, -6, -4, -2, -2, -4, -6, -12,
  -6, 0, 6, 8, 8, 6, 0, -6,
  -4, 6, 12, 16, 16, 12, 6, -4,
  -2, 8, 16, 22, 22, 16, 8, -2,
  -2, 8, 16, 22, 22, 16, 8, -2,
  -4, 6, 12, 16, 16, 12, 6, -4,
  -6, 0, 6, 8, 8, 6, 0, -6,
  -10, -4, -4, -2, -2, -4, -4, -10,
];

const KHON_PST = [
  -10, -4, -2, 0, 0, -2, -4, -10,
  -4, 4, 8, 10, 10, 8, 4, -4,
  -2, 6, 14, 18, 18, 14, 6, -2,
  0, 10, 18, 24, 24, 18, 10, 0,
  0, 10, 18, 24, 24, 18, 10, 0,
  -2, 6, 14, 18, 18, 14, 6, -2,
  -4, 4, 8, 10, 10, 8, 4, -4,
  -8, -4, -2, 0, 0, -2, -4, -8,
];

const MET_PST = [
  -16, -8, -4, 0, 0, -4, -8, -16,
  -8, 0, 8, 12, 12, 8, 0, -8,
  -4, 8, 20, 28, 28, 20, 8, -4,
  0, 12, 28, 36, 36, 28, 12, 0,
  0, 12, 28, 36, 36, 28, 12, 0,
  -4, 8, 20, 28, 28, 20, 8, -4,
  -8, 0, 8, 12, 12, 8, 0, -8,
  -16, -8, -4, 0, 0, -4, -8, -16,
];

const ROOK_PST = [
  0, 0, 0, 0, 0, 0, 0, 0,
  4, 6, 8, 10, 10, 8, 6, 4,
  0, 0, 4, 6, 6, 4, 0, 0,
  0, 0, 4, 6, 6, 4, 0, 0,
  0, 0, 4, 6, 6, 4, 0, 0,
  0, 0, 4, 6, 6, 4, 0, 0,
  10, 14, 18, 22, 22, 18, 14, 10,
  0, 0, 0, 0, 0, 0, 0, 0,
];

const KING_MG_PST = [
  24, 24, 16, 4, 4, 16, 24, 24,
  18, 14, 8, 0, 0, 8, 14, 18,
  6, 4, 0, -8, -8, 0, 4, 6,
  -4, -8, -12, -18, -18, -12, -8, -4,
  -8, -12, -16, -22, -22, -16, -12, -8,
  -8, -12, -16, -22, -22, -16, -12, -8,
  -2, -6, -10, -16, -16, -10, -6, -2,
  0, 0, 0, -4, -4, 0, 0, 0,
];

const KING_EG_PST = [
  0, 0, 0, 0, 0, 0, 0, 0,
  0, 4, 8, 10, 10, 8, 4, 0,
  0, 8, 16, 20, 20, 16, 8, 0,
  0, 10, 20, 28, 28, 20, 10, 0,
  0, 10, 20, 28, 28, 20, 10, 0,
  0, 8, 16, 20, 20, 16, 8, 0,
  0, 4, 8, 10, 10, 8, 4, 0,
  0, 0, 0, 0, 0, 0, 0, 0,
];

const TEMPO_BONUS = 10;

/** Static evaluation in centipawns from the side to move's point of view. */
export function evaluatePosition(pos: Position): number {
  const sq = pos.sq;
  let score = 0;
  let heavyMaterial = 0;

  for (let square = 0; square < 64; square += 1) {
    const piece = sq[square];
    if (!piece) continue;
    const type = piece & 7;
    const isBlack = (piece & COLOR_BIT) !== 0;
    const index = isBlack ? square ^ 56 : square;
    let value = 0;

    switch (type) {
      case PIECE_PAWN: {
        value = 100 + PAWN_PST[index];
        const rank = index >> 3;
        if (rank >= 3) {
          const forward = isBlack ? square - 8 : square + 8;
          if (forward >= 0 && forward < 64 && sq[forward] === EMPTY) {
            value += rank === 4 ? 30 : 8;
          }
        }
        break;
      }
      case PIECE_KNIGHT:
        value = 300 + KNIGHT_PST[index];
        heavyMaterial += 300;
        break;
      case PIECE_KHON:
        value = 250 + KHON_PST[index];
        heavyMaterial += 250;
        break;
      case PIECE_MET:
      case PIECE_PROMOTED:
        value = 200 + MET_PST[index];
        heavyMaterial += 200;
        break;
      case PIECE_ROOK: {
        value = 500 + ROOK_PST[index];
        heavyMaterial += 500;
        const file = square & 7;
        let ownPawns = 0;
        let enemyPawns = 0;
        for (let rank = 0; rank < 8; rank += 1) {
          const occupant = sq[rank * 8 + file];
          if (!occupant || (occupant & 7) !== PIECE_PAWN) continue;
          if (((occupant & COLOR_BIT) !== 0) === isBlack) ownPawns += 1;
          else enemyPawns += 1;
        }
        if (ownPawns === 0) value += enemyPawns === 0 ? 14 : 6;
        break;
      }
      case PIECE_KING:
      default:
        break;
    }

    if (type !== PIECE_KING) {
      score += isBlack ? -value : value;
    }
  }

  const endgame = heavyMaterial <= 1500;

  for (let color = 0; color < 2; color += 1) {
    const king = pos.kingSq[color];
    if (king < 0) continue;
    const isBlack = color === BLACK;
    const index = isBlack ? king ^ 56 : king;
    let value = endgame ? KING_EG_PST[index] : KING_MG_PST[index];

    if (!endgame) {
      const row = king >> 3;
      const col = king & 7;
      let shelter = 0;
      for (let file = Math.max(0, col - 1); file <= Math.min(7, col + 1); file += 1) {
        for (let step = 1; step <= 2; step += 1) {
          const shelterRow = isBlack ? row - step : row + step;
          if (shelterRow < 0 || shelterRow > 7) break;
          const occupant = sq[shelterRow * 8 + file];
          if (occupant === (PIECE_PAWN | (isBlack ? COLOR_BIT : 0))) {
            shelter += step === 1 ? 10 : 4;
            break;
          }
        }
      }
      value += Math.min(shelter, 22);
    }

    score += isBlack ? -value : value;
  }

  // Conversion pressure: the side ahead in material is rewarded for driving the
  // enemy king to the edge and closing in with its own king.
  for (let color = 0; color < 2; color += 1) {
    const other = color === WHITE ? BLACK : WHITE;
    const advantage = pos.material[color] - pos.material[other];
    if (advantage < 100) continue;
    const ownKing = pos.kingSq[color];
    const enemyKing = pos.kingSq[other];
    if (ownKing < 0 || enemyKing < 0) continue;
    const enemyRow = enemyKing >> 3;
    const enemyCol = enemyKing & 7;
    const edgeDistance = Math.min(enemyRow, 7 - enemyRow) + Math.min(enemyCol, 7 - enemyCol);
    const kingDistance = Math.abs((ownKing >> 3) - enemyRow) + Math.abs((ownKing & 7) - enemyCol);
    const pressure = (6 - edgeDistance) * 6 + Math.max(0, 14 - kingDistance) * 2;
    const weight = Math.min(1, advantage / 400);
    const bonus = pressure * weight;
    score += color === WHITE ? bonus : -bonus;
  }

  const relative = pos.side === WHITE ? score : -score;
  return relative + TEMPO_BONUS;
}

/* ------------------------------------------------------------------ */
/* Counting-rule tracking                                             */
/* ------------------------------------------------------------------ */

interface CountingTracker {
  type: 'board_honor' | 'pieces_honor';
  countingColor: number;
  strongerColor: number;
  active: boolean;
  startCount: number;
  currentCount: number;
  limit: number;
  finalAttackPending: boolean;
}

export function countingFromState(counting: CountingState | null | undefined): CountingTracker | null {
  if (!counting) return null;
  return {
    type: counting.type,
    countingColor: counting.countingColor === 'white' ? WHITE : BLACK,
    strongerColor: counting.strongerColor === 'white' ? WHITE : BLACK,
    active: counting.active,
    startCount: counting.startCount ?? counting.currentCount,
    currentCount: counting.currentCount,
    limit: counting.limit,
    finalAttackPending: counting.finalAttackPending,
  };
}

function freshCounting(pos: Position): CountingTracker | null {
  if (pos.pawns > 0) return null;

  const white = pos.nonKing[WHITE];
  const black = pos.nonKing[BLACK];
  if (white === 0 && black === 0) return null;

  if (white === 0 || black === 0) {
    const countingColor = white === 0 ? WHITE : BLACK;
    const strongerColor = countingColor === WHITE ? BLACK : WHITE;
    const currentCount = totalPieces(pos);
    return {
      type: 'pieces_honor',
      countingColor,
      strongerColor,
      active: true,
      startCount: currentCount,
      currentCount,
      limit: piecesHonorLimit(pos, strongerColor),
      finalAttackPending: false,
    };
  }

  if (pos.material[WHITE] === pos.material[BLACK]) return null;
  const countingColor = pos.material[WHITE] < pos.material[BLACK] ? WHITE : BLACK;
  return {
    type: 'board_honor',
    countingColor,
    strongerColor: countingColor === WHITE ? BLACK : WHITE,
    active: false,
    startCount: 0,
    currentCount: 0,
    limit: 64,
    finalAttackPending: false,
  };
}

interface CountingAdvance {
  counting: CountingTracker | null;
  drawn: boolean;
}

function advanceCounting(pos: Position, previous: CountingTracker | null, mover: number): CountingAdvance {
  const fresh = freshCounting(pos);
  if (!fresh) return { counting: null, drawn: false };

  let counting: CountingTracker;
  if (
    previous &&
    previous.type === fresh.type &&
    previous.countingColor === fresh.countingColor &&
    previous.strongerColor === fresh.strongerColor
  ) {
    counting = {
      type: fresh.type,
      countingColor: fresh.countingColor,
      strongerColor: fresh.strongerColor,
      active: previous.active,
      startCount: previous.startCount,
      currentCount: previous.currentCount,
      limit: previous.type === 'pieces_honor' ? previous.limit : fresh.limit,
      finalAttackPending: previous.finalAttackPending,
    };
  } else {
    counting = { ...fresh };
  }

  if (counting.type === 'pieces_honor' && totalPieces(pos) + 1 > counting.limit) {
    return { counting, drawn: true };
  }

  if (counting.active && mover === counting.countingColor) {
    counting.currentCount += 1;
    if (counting.currentCount > counting.limit) {
      return { counting, drawn: true };
    }
    if (counting.type === 'pieces_honor' && counting.currentCount === counting.limit) {
      counting.finalAttackPending = true;
    }
  } else if (
    counting.type === 'pieces_honor' &&
    counting.finalAttackPending &&
    mover === counting.strongerColor
  ) {
    counting.finalAttackPending = false;
    const opponent = mover === WHITE ? BLACK : WHITE;
    const deliversMate = isInCheckFast(pos, opponent) && !hasAnyLegalMove(pos);
    if (!deliversMate) {
      return { counting, drawn: true };
    }
  }

  return { counting, drawn: false };
}

/* ------------------------------------------------------------------ */
/* Search                                                             */
/* ------------------------------------------------------------------ */

export interface SearchLimits {
  maxDepth: number;
  maxNodes: number;
  maxMs: number | null;
  /** When false, leaves are scored statically instead of with a capture search. */
  quiescence?: boolean;
}

export interface RootMoveScore {
  from: number;
  to: number;
  score: number;
}

export interface SearchOutcome {
  moves: RootMoveScore[];
  best: RootMoveScore | null;
  depth: number;
  nodes: number;
  timeMs: number;
}

interface TTEntry {
  depth: number;
  score: number;
  flag: number;
  move: number;
}

const TT_EXACT = 0;
const TT_LOWER = 1;
const TT_UPPER = 2;

interface SearchContext {
  nodes: number;
  maxNodes: number;
  deadlineAt: number | null;
  aborted: boolean;
  quiescence: boolean;
  tt: Map<number, TTEntry>;
  killers: Int32Array;
  history: Int32Array;
  moveBuf: Int32Array;
  scoreBuf: Int32Array;
  orderBuf: Int32Array;
}

function createContext(limits: SearchLimits): SearchContext {
  return {
    nodes: 0,
    maxNodes: Math.max(1, Math.round(limits.maxNodes)),
    deadlineAt: limits.maxMs !== null && limits.maxMs > 0 ? Date.now() + limits.maxMs : null,
    aborted: false,
    quiescence: limits.quiescence !== false,
    tt: new Map(),
    killers: new Int32Array(MAX_PLY * 2),
    history: new Int32Array(64 * 64),
    moveBuf: new Int32Array(MAX_PLY * MAX_MOVES),
    scoreBuf: new Int32Array(MAX_MOVES),
    orderBuf: new Int32Array(MAX_MOVES),
  };
}

function ttKey(pos: Position): number {
  return ((pos.keyLo >>> 0) & 0x3ffffff) * 0x1000000 + ((pos.keyHi >>> 0) & 0xffffff);
}

function checkBudget(ctx: SearchContext): boolean {
  if (ctx.aborted) return true;
  if (ctx.nodes >= ctx.maxNodes) {
    ctx.aborted = true;
    return true;
  }
  if (ctx.deadlineAt !== null && (ctx.nodes & 1023) === 0 && Date.now() >= ctx.deadlineAt) {
    ctx.aborted = true;
    return true;
  }
  return false;
}

function scoreMoves(
  ctx: SearchContext,
  pos: Position,
  moves: Int32Array,
  base: number,
  count: number,
  ttMove: number,
  ply: number,
): void {
  const killers = ctx.killers;
  const killerA = killers[ply * 2];
  const killerB = killers[ply * 2 + 1];
  const history = ctx.history;
  const scores = ctx.scoreBuf;

  for (let i = 0; i < count; i += 1) {
    const move = moves[base + i];
    let score = 0;
    if (move === ttMove) {
      score = 1_000_000;
    } else {
      const captured = moveCaptured(move);
      if (captured) {
        const from = moveFrom(move);
        const attacker = pos.sq[from] & 7;
        score = 100_000 + PIECE_VALUE[captured & 7] * 16 - PIECE_VALUE[attacker];
      } else if (movePromoted(move)) {
        score = 90_000;
      } else if (move === killerA) {
        score = 80_000;
      } else if (move === killerB) {
        score = 79_000;
      } else {
        score = history[moveFrom(move) * 64 + moveTo(move)];
      }
    }
    scores[i] = score;
  }

  // Insertion sort of the (move, score) pairs, best first.
  for (let i = 1; i < count; i += 1) {
    const move = moves[base + i];
    const score = scores[i];
    let j = i - 1;
    while (j >= 0 && scores[j] < score) {
      moves[base + j + 1] = moves[base + j];
      scores[j + 1] = scores[j];
      j -= 1;
    }
    moves[base + j + 1] = move;
    scores[j + 1] = score;
  }
}

const MAX_QUIESCENCE_PLY = 8;

function quiesce(pos: Position, alpha: number, beta: number, ply: number, ctx: SearchContext, qply: number): number {
  if (checkBudget(ctx)) return 0;
  ctx.nodes += 1;

  if (qply >= MAX_QUIESCENCE_PLY || ply >= MAX_PLY) return evaluatePosition(pos);

  const inCheck = isInCheckFast(pos, pos.side);
  let best = -Infinity;
  let standPat = 0;

  if (!inCheck) {
    standPat = evaluatePosition(pos);
    if (standPat >= beta) return standPat;
    if (standPat > alpha) alpha = standPat;
    best = standPat;
  }

  const base = ply * MAX_MOVES;
  const count = generatePseudoMoves(pos, ctx.moveBuf, base);
  const mover = pos.side;
  let legalMoves = 0;

  for (let i = 0; i < count; i += 1) {
    const move = ctx.moveBuf[base + i];
    const captured = moveCaptured(move);
    if (!inCheck && !captured && !movePromoted(move)) continue;

    if (!inCheck && captured) {
      if (standPat + PIECE_VALUE[captured & 7] + 180 < alpha) continue;
    }

    const previous = makeMoveFast(pos, move);
    if (isInCheckFast(pos, mover)) {
      unmakeMoveFast(pos, move, previous);
      continue;
    }
    legalMoves += 1;
    const score = -quiesce(pos, -beta, -alpha, ply + 1, ctx, qply + 1);
    unmakeMoveFast(pos, move, previous);
    if (ctx.aborted) return 0;

    if (score > best) best = score;
    if (score > alpha) {
      alpha = score;
      if (alpha >= beta) break;
    }
  }

  if (inCheck && legalMoves === 0) return -MATE_SCORE + ply;
  return best === -Infinity ? evaluatePosition(pos) : best;
}

function search(
  pos: Position,
  depth: number,
  alpha: number,
  beta: number,
  ply: number,
  ctx: SearchContext,
  counting: CountingTracker | null,
  drawn: boolean,
): number {
  if (drawn) {
    if (isInCheckFast(pos, pos.side) && !hasAnyLegalMove(pos)) return -MATE_SCORE + ply;
    return 0;
  }
  if (checkBudget(ctx)) return 0;
  ctx.nodes += 1;

  const inCheck = isInCheckFast(pos, pos.side);
  if (depth <= 0) {
    return ctx.quiescence ? quiesce(pos, alpha, beta, ply, ctx, 0) : evaluatePosition(pos);
  }
  if (ply >= MAX_PLY) return evaluatePosition(pos);

  let depthLeft = depth;
  if (inCheck && ply > 0) depthLeft += 1;

  const key = ttKey(pos);
  const entry = ctx.tt.get(key);
  let ttMove = 0;
  if (entry) {
    ttMove = entry.move;
    if (entry.depth >= depthLeft) {
      const score = entry.score > MATE_BOUND
        ? entry.score - ply
        : entry.score < -MATE_BOUND
          ? entry.score + ply
          : entry.score;
      if (entry.flag === TT_EXACT) return score;
      if (entry.flag === TT_LOWER && score >= beta) return score;
      if (entry.flag === TT_UPPER && score <= alpha) return score;
    }
  }

  // Null-move pruning is limited to positions with pawns on the board:
  // pawnless Makruk endings are full of zugzwang, where passing is a real gain.
  if (!inCheck && depthLeft >= 3 && pos.pawns > 0) {
    makeNullMove(pos);
    const nullScore = -search(pos, depthLeft - 3, -beta, -beta + 1, ply + 1, ctx, counting, false);
    unmakeNullMove(pos);
    if (ctx.aborted) return 0;
    if (nullScore >= beta) return nullScore;
  }

  const base = ply * MAX_MOVES;
  const count = generatePseudoMoves(pos, ctx.moveBuf, base);
  scoreMoves(ctx, pos, ctx.moveBuf, base, count, ttMove, ply);

  const mover = pos.side;
  let bestScore = -Infinity;
  let bestMove = 0;
  const originalAlpha = alpha;
  let legalMoves = 0;

  for (let i = 0; i < count; i += 1) {
    const move = ctx.moveBuf[base + i];
    const captured = moveCaptured(move);
    const previous = makeMoveFast(pos, move);
    if (isInCheckFast(pos, mover)) {
      unmakeMoveFast(pos, move, previous);
      continue;
    }

    const advance = advanceCounting(pos, counting, mover);
    legalMoves += 1;

    let score: number;
    if (legalMoves === 1) {
      score = -search(pos, depthLeft - 1, -beta, -alpha, ply + 1, ctx, advance.counting, advance.drawn);
    } else {
      let reduction = 0;
      if (depthLeft >= 3 && legalMoves > 3 && !captured && !movePromoted(move) && !inCheck) {
        reduction = 1;
      }
      score = -search(pos, depthLeft - 1 - reduction, -alpha - 1, -alpha, ply + 1, ctx, advance.counting, advance.drawn);
      if (score > alpha && (reduction > 0 || score < beta)) {
        score = -search(pos, depthLeft - 1, -beta, -alpha, ply + 1, ctx, advance.counting, advance.drawn);
      }
    }

    unmakeMoveFast(pos, move, previous);

    if (ctx.aborted) return 0;

    if (score > bestScore) {
      bestScore = score;
      bestMove = move;
    }
    if (score > alpha) {
      alpha = score;
      if (alpha >= beta) {
        if (!captured && !movePromoted(move)) {
          const killerIndex = ply * 2;
          if (ctx.killers[killerIndex] !== move) {
            ctx.killers[killerIndex + 1] = ctx.killers[killerIndex];
            ctx.killers[killerIndex] = move;
          }
          ctx.history[moveFrom(move) * 64 + moveTo(move)] += depthLeft * depthLeft;
        }
        break;
      }
    }
  }

  if (legalMoves === 0) {
    return inCheck ? -MATE_SCORE + ply : 0;
  }

  if (ctx.tt.size < 400_000) {
    const flag = bestScore <= originalAlpha ? TT_UPPER : bestScore >= beta ? TT_LOWER : TT_EXACT;
    const storedScore = bestScore > MATE_BOUND
      ? bestScore + ply
      : bestScore < -MATE_BOUND
        ? bestScore - ply
        : bestScore;
    ctx.tt.set(key, { depth: depthLeft, score: storedScore, flag, move: bestMove });
  }

  return bestScore;
}

function orderRootMoves(pos: Position, moves: number[]): number[] {
  const order = moves.slice();
  order.sort((a, b) => {
    const capturedA = moveCaptured(a);
    const capturedB = moveCaptured(b);
    const valueA = capturedA ? PIECE_VALUE[capturedA & 7] : 0;
    const valueB = capturedB ? PIECE_VALUE[capturedB & 7] : 0;
    return valueB - valueA;
  });
  return order;
}

export function searchPosition(
  pos: Position,
  limits: SearchLimits,
  counting: CountingState | null = null,
): SearchOutcome {
  const startedAt = Date.now();
  const ctx = createContext(limits);
  const tracker = countingFromState(counting);

  const rootBase = 0;
  const rootCount = generatePseudoMoves(pos, ctx.moveBuf, rootBase);
  const rootMover = pos.side;
  const rootMoves: number[] = [];
  for (let i = 0; i < rootCount; i += 1) {
    const move = ctx.moveBuf[rootBase + i];
    const previous = makeMoveFast(pos, move);
    if (!isInCheckFast(pos, rootMover)) rootMoves.push(move);
    unmakeMoveFast(pos, move, previous);
  }

  if (rootMoves.length === 0) {
    return { moves: [], best: null, depth: 0, nodes: ctx.nodes, timeMs: Date.now() - startedAt };
  }

  // Static fallback scores so a tiny budget still returns a sensible move.
  const staticScores = new Map<number, number>();
  for (const move of rootMoves) {
    const previous = makeMoveFast(pos, move);
    staticScores.set(move, -evaluatePosition(pos));
    unmakeMoveFast(pos, move, previous);
  }

  let ordered = orderRootMoves(pos, rootMoves).sort(
    (a, b) => (staticScores.get(b) ?? 0) - (staticScores.get(a) ?? 0),
  );
  let results: RootMoveScore[] = ordered.map((move) => ({
    from: moveFrom(move),
    to: moveTo(move),
    score: staticScores.get(move) ?? 0,
  }));
  let completedDepth = 0;

  const maxDepth = Math.max(1, Math.round(limits.maxDepth));
  for (let depth = 1; depth <= maxDepth; depth += 1) {
    if (checkBudget(ctx)) break;

    const iteration: { move: number; score: number }[] = [];
    let completed = true;

    for (const move of ordered) {
      const previous = makeMoveFast(pos, move);
      const advance = advanceCounting(pos, tracker, rootMover);
      ctx.nodes += 1;

      // Every root move gets a full window: the bot levels need exact scores
      // for every candidate, not fail-low bounds.
      const score = -search(pos, depth - 1, -INFINITY, INFINITY, 1, ctx, advance.counting, advance.drawn);
      unmakeMoveFast(pos, move, previous);

      if (ctx.aborted) {
        completed = false;
        break;
      }

      iteration.push({ move, score });
    }

    if (!completed) {
      if (completedDepth === 0 && iteration.length > 0) {
        const searched = new Map(iteration.map((entry) => [entry.move, entry.score]));
        results = ordered
          .map((move) => ({
            from: moveFrom(move),
            to: moveTo(move),
            score: searched.get(move) ?? staticScores.get(move) ?? 0,
          }))
          .sort((a, b) => b.score - a.score);
      }
      break;
    }

    results = iteration
      .map(({ move, score }) => ({ from: moveFrom(move), to: moveTo(move), score }))
      .sort((a, b) => b.score - a.score);
    completedDepth = depth;
    ordered = iteration.sort((a, b) => b.score - a.score).map((entry) => entry.move);
  }

  return {
    moves: results,
    best: results[0] ?? null,
    depth: completedDepth,
    nodes: ctx.nodes,
    timeMs: Date.now() - startedAt,
  };
}

export function searchGameState(state: GameState, limits: SearchLimits): SearchOutcome {
  return searchPosition(positionFromState(state), limits, state.counting ?? null);
}

export function isMateScore(score: number): boolean {
  return Math.abs(score) >= MATE_BOUND;
}
