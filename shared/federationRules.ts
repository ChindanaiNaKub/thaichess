import type { Board, CountingState, MakrukRulesProfile, PieceColor } from './types';
import { getMakrukPieceHonorLimit, summarizeBoard } from './makrukRules';

export type { MakrukRulesProfile };

export interface FederationCountingStep {
  counting: CountingState | null;
  draw: boolean;
}

function otherColor(color: PieceColor): PieceColor {
  return color === 'white' ? 'black' : 'white';
}

function weakerColor(board: Board, turn: PieceColor): PieceColor {
  const summary = summarizeBoard(board);
  if (summary.white.material < summary.black.material) return 'white';
  if (summary.black.material < summary.white.material) return 'black';
  return turn;
}

/**
 * Fresh federation-2569 counting state. Board honor is automatic even at equal
 * material and counts plies with limit 128. Pieces honor counts moves.
 */
export function getFederationCountingState(board: Board, turn: PieceColor): CountingState | null {
  const summary = summarizeBoard(board);
  if (summary.hasUnpromotedPawn) return null;

  const whiteNonKings = summary.white.nonKings;
  const blackNonKings = summary.black.nonKings;
  if (whiteNonKings === 0 && blackNonKings === 0) return null;

  if (whiteNonKings === 0 || blackNonKings === 0) {
    const countingColor: PieceColor = whiteNonKings === 0 ? 'white' : 'black';
    const strongerColor = otherColor(countingColor);
    return {
      active: true,
      type: 'pieces_honor',
      countingColor,
      strongerColor,
      currentCount: summary.totalPieces,
      startCount: summary.totalPieces,
      limit: getMakrukPieceHonorLimit(board, strongerColor),
      finalAttackPending: false,
    };
  }

  const countingColor = weakerColor(board, turn);
  return {
    active: true,
    type: 'board_honor',
    countingColor,
    strongerColor: otherColor(countingColor),
    currentCount: 0,
    startCount: 0,
    limit: 128,
    finalAttackPending: false,
  };
}

/** ข้อ ข ๔.๒ special board-honor count, requested while Bia are still on the board. */
export function getSpecialBoardHonorCountingState(turn: PieceColor): CountingState {
  return {
    active: true,
    type: 'board_honor',
    countingColor: turn,
    strongerColor: otherColor(turn),
    currentCount: 0,
    startCount: 0,
    limit: 128,
    finalAttackPending: false,
  };
}

/**
 * Advance federation-2569 counting after a move. Caller handles mate,
 * stalemate, and bare kings first; this function only updates the clock.
 */
export function advanceFederationCounting(
  previous: CountingState | null,
  board: Board,
  mover: PieceColor,
): FederationCountingStep {
  const summary = summarizeBoard(board);

  if (summary.hasUnpromotedPawn) {
    // ข้อ ข ๔.๒: a requested board-honor count keeps running while Bia remain on the board.
    if (previous?.type !== 'board_honor') return { counting: null, draw: false };
    const currentCount = previous.currentCount + 1;
    if (currentCount >= 128) return { counting: null, draw: true };
    return {
      counting: { ...previous, active: true, currentCount, finalAttackPending: false },
      draw: false,
    };
  }

  if (summary.white.nonKings === 0 && summary.black.nonKings === 0) {
    return { counting: null, draw: false };
  }

  const whiteNonKings = summary.white.nonKings;
  const blackNonKings = summary.black.nonKings;

  if (whiteNonKings === 0 || blackNonKings === 0) {
    const bare: PieceColor = whiteNonKings === 0 ? 'white' : 'black';
    const stronger = otherColor(bare);
    const limit = getMakrukPieceHonorLimit(board, stronger);

    if (
      previous?.type === 'pieces_honor' &&
      previous.countingColor === bare &&
      previous.strongerColor === stronger
    ) {
      const next = { ...previous };
      if (mover === next.countingColor) {
        next.currentCount += 1;
        if (next.currentCount > next.limit) return { counting: null, draw: true };
        if (next.currentCount === next.limit) next.finalAttackPending = true;
      } else if (next.finalAttackPending && mover === next.strongerColor) {
        return { counting: null, draw: true };
      }
      return { counting: next, draw: false };
    }

    if (previous?.type === 'board_honor' && previous.currentCount + 1 >= 127) {
      return { counting: null, draw: true };
    }
    if (summary.totalPieces + 1 > limit) return { counting: null, draw: true };

    const currentCount = mover === bare ? summary.totalPieces + 1 : summary.totalPieces;
    return {
      counting: {
        active: true,
        type: 'pieces_honor',
        countingColor: bare,
        strongerColor: stronger,
        currentCount,
        startCount: currentCount,
        limit,
        finalAttackPending: currentCount >= limit,
      },
      draw: false,
    };
  }

  const turn = otherColor(mover);
  const countingColor = weakerColor(board, turn);
  const previousCount = previous?.type === 'board_honor' ? previous.currentCount : 0;
  const currentCount = previousCount + 1;
  if (currentCount >= 128) return { counting: null, draw: true };

  return {
    counting: {
      active: true,
      type: 'board_honor',
      countingColor,
      strongerColor: otherColor(countingColor),
      currentCount,
      startCount: 0,
      limit: 128,
      finalAttackPending: false,
    },
    draw: false,
  };
}

/** Placement plus side-to-move key. Counting state is intentionally excluded. */
export function getFederationPositionKey(board: Board, turn: PieceColor): string {
  const rows: string[] = [];
  for (let row = 7; row >= 0; row -= 1) {
    let line = '';
    let empty = 0;
    for (let col = 0; col < 8; col += 1) {
      const piece = board[row][col];
      if (!piece) {
        empty += 1;
        continue;
      }
      if (empty > 0) {
        line += String(empty);
        empty = 0;
      }
      const base = piece.type === 'PM' ? 'M' : piece.type;
      line += piece.color === 'white' ? base : base.toLowerCase();
    }
    if (empty > 0) line += String(empty);
    rows.push(line);
  }
  return `${rows.join('/')} ${turn === 'white' ? 'w' : 'b'}`;
}

/** Federation-2569 threefold check on the current position key. */
export function isThreefoldRepetition(history: readonly string[], currentKey: string): boolean {
  let count = 0;
  for (const key of history) {
    if (key === currentKey) count += 1;
  }
  return count >= 3;
}
