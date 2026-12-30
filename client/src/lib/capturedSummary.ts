import type { Board, Move, PieceColor, PieceType } from '@shared/types';
import { PIECE_VALUES } from '@shared/makrukEval';

export const CAPTURE_DISPLAY_ORDER: PieceType[] = ['P', 'M', 'PM', 'S', 'N', 'R'];

export const CAPTURE_PIECE_NAME_KEYS: Record<Exclude<PieceType, 'K'>, string> = {
  P: 'guide.pawn',
  M: 'guide.queen',
  PM: 'guide.promoted',
  S: 'guide.bishop',
  N: 'guide.knight',
  R: 'guide.rook',
};

export function getPieceMaterialValue(type: PieceType): number {
  return PIECE_VALUES[type] / 100;
}

function getMoveColor(index: number): PieceColor {
  return index % 2 === 0 ? 'white' : 'black';
}

export interface CapturedPieceSummary {
  type: PieceType;
  count: number;
  capturedColor: PieceColor;
}

export interface CaptureSummary {
  pieces: CapturedPieceSummary[];
  advantage: number | null;
}

export function formatMaterialPoints(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

export function getBoardMaterial(board: Board, color: PieceColor): number {
  let total = 0;
  for (const row of board) {
    for (const piece of row) {
      if (piece && piece.color === color && piece.type !== 'K') {
        total += getPieceMaterialValue(piece.type);
      }
    }
  }
  return total;
}

export function getMaterialAdvantage(board: Board, color: PieceColor): number | null {
  const opponent: PieceColor = color === 'white' ? 'black' : 'white';
  const delta = getBoardMaterial(board, color) - getBoardMaterial(board, opponent);
  return delta > 0 ? delta : null;
}

export function getCapturedSummary(
  moves: Move[],
  captorColor: PieceColor,
  board: Board,
): CaptureSummary {
  const capturedPieces: PieceType[] = [];
  for (let index = 0; index < moves.length; index++) {
    const move = moves[index];
    if (move.captured && getMoveColor(index) === captorColor) {
      capturedPieces.push(move.captured.type);
    }
  }
  const capturedColor: PieceColor = captorColor === 'white' ? 'black' : 'white';
  const pieces: CapturedPieceSummary[] = [];
  for (const type of CAPTURE_DISPLAY_ORDER) {
    const count = capturedPieces.filter((piece) => piece === type).length;
    if (count > 0) {
      pieces.push({ type, count, capturedColor });
    }
  }

  return {
    pieces,
    advantage: getMaterialAdvantage(board, captorColor),
  };
}
