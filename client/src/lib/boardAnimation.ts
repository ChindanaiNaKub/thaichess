import type { Board, Move, Piece, Position } from '@shared/types';

export const PIECE_SLIDE_MS = 180;
export const PIECE_SLIDE_EASING = 'cubic-bezier(0.2, 0.8, 0.2, 1)';

export type SlideSkipReason =
  | 'disabled'
  | 'reduced-motion'
  | 'drag'
  | 'no-move'
  | 'same-square'
  | 'missing-piece'
  | 'not-a-forward-move';

export interface SlidePlan {
  from: Position;
  to: Position;
  piece: Piece;
  captured: Piece | null;
  dx: number;
  dy: number;
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function moveKey(move: Pick<Move, 'from' | 'to'> | null | undefined): string | null {
  if (!move) return null;
  return `${move.from.row},${move.from.col}-${move.to.row},${move.to.col}`;
}

export function displayDelta(
  from: Position,
  to: Position,
  isFlipped: boolean,
): { dx: number; dy: number } {
  const fromDisplayCol = isFlipped ? 7 - from.col : from.col;
  const fromDisplayRow = isFlipped ? from.row : 7 - from.row;
  const toDisplayCol = isFlipped ? 7 - to.col : to.col;
  const toDisplayRow = isFlipped ? to.row : 7 - to.row;
  return {
    dx: fromDisplayCol - toDisplayCol,
    dy: fromDisplayRow - toDisplayRow,
  };
}

export function capturedPieceFromMove(move: Move | null | undefined): Piece | null {
  if (!move) return null;
  return move.captured ?? move.capturedPiece ?? null;
}

export function planPieceSlide(options: {
  lastMove: Move | null;
  previousBoard: Board | null;
  currentBoard: Board;
  isFlipped: boolean;
  skipBecauseDrag: boolean;
  animationEnabled: boolean;
  reducedMotion: boolean;
}): { plan: SlidePlan | null; reason: SlideSkipReason | null } {
  const {
    lastMove,
    previousBoard,
    currentBoard,
    isFlipped,
    skipBecauseDrag,
    animationEnabled,
    reducedMotion,
  } = options;

  if (!animationEnabled) return { plan: null, reason: 'disabled' };
  if (reducedMotion) return { plan: null, reason: 'reduced-motion' };
  if (skipBecauseDrag) return { plan: null, reason: 'drag' };
  if (!lastMove) return { plan: null, reason: 'no-move' };
  if (lastMove.from.row === lastMove.to.row && lastMove.from.col === lastMove.to.col) {
    return { plan: null, reason: 'same-square' };
  }

  const piece = currentBoard[lastMove.to.row]?.[lastMove.to.col] ?? null;
  if (!piece) return { plan: null, reason: 'missing-piece' };

  if (!previousBoard) {
    return { plan: null, reason: 'not-a-forward-move' };
  }

  const originBefore = previousBoard[lastMove.from.row]?.[lastMove.from.col] ?? null;
  if (!originBefore) {
    return { plan: null, reason: 'not-a-forward-move' };
  }

  const { dx, dy } = displayDelta(lastMove.from, lastMove.to, isFlipped);
  return {
    plan: {
      from: lastMove.from,
      to: lastMove.to,
      piece,
      captured: capturedPieceFromMove(lastMove),
      dx,
      dy,
    },
    reason: null,
  };
}
