import type { Board, Piece, PieceColor, PieceType, Position } from '@shared/types';
import { getMakrukPositionValidationErrors } from '@shared/makrukPositionValidation';
import {
  deserializeAnalysisPosition,
  serializeAnalysisPosition,
  type AnalysisPositionSnapshot,
} from '@shared/engineAdapter';
import { getPieceColorKey, getPieceNameKey } from '../lib/pieceLabels';
import type { TranslateFn } from '../lib/i18n';


export type EditorPieceTool = `${PieceColor}:${PieceType}`;
export type EditorTool = 'erase' | 'move' | EditorPieceTool;

export interface EditorHistoryEntry {
  board: Board;
  turn: PieceColor;
}

export const EDITOR_PIECE_ORDER: readonly PieceType[] = ['R', 'N', 'S', 'M', 'K', 'P', 'PM'];

export function createEmptyEditorBoard(): Board {
  return Array.from({ length: 8 }, () => Array(8).fill(null));
}

export function withPieceAt(board: Board, pos: Position, piece: Piece | null): Board {
  return board.map((row, rowIndex) => (
    rowIndex !== pos.row
      ? row
      : row.map((cell, colIndex) => (colIndex === pos.col ? piece : cell))
  ));
}

export function movePieceOnBoard(board: Board, from: Position, to: Position): Board {
  const movingPiece = board[from.row]?.[from.col] ?? null;
  if (!movingPiece) return board;
  return withPieceAt(withPieceAt(board, from, null), to, movingPiece);
}

export interface EditorPositionStatus {
  canAnalyze: boolean;
  errors: string[];
}

export function getEditorPositionStatus(board: Board): EditorPositionStatus {
  const errors = getMakrukPositionValidationErrors(board);

  return {
    canAnalyze: errors.length === 0,
    errors,
  };
}

export function parseEditorFen(fen: string): AnalysisPositionSnapshot | null {
  return deserializeAnalysisPosition(fen);
}

export function getEditorAnalysisSnapshotKey(snapshot: AnalysisPositionSnapshot): string {
  const serialized = serializeAnalysisPosition(snapshot);
  return `${serialized.position}|${serialized.counting ?? ''}`;
}

function translateValidationColor(color: string, t: TranslateFn): string {
  return t(color.toLowerCase() === 'white' ? getPieceColorKey('white') : getPieceColorKey('black'));
}

export function getEditorValidationMessage(errorMessage: string, t: TranslateFn): string {
  const oneKingMatch = errorMessage.match(/^(white|black) must have exactly one king\.$/);
  if (oneKingMatch) {
    return t('analysis.editor.validation.one_king', { color: translateValidationColor(oneKingMatch[1], t) });
  }

  const tooManyBasePiecesMatch = errorMessage.match(/^(white|black) has too many (M|S|N|R) pieces for a legal Makruk game\.$/);
  if (tooManyBasePiecesMatch) {
    return t('analysis.editor.validation.too_many_piece', {
      color: translateValidationColor(tooManyBasePiecesMatch[1], t),
      piece: t(getPieceNameKey(tooManyBasePiecesMatch[2] as PieceType)),
    });
  }

  const tooManyBiaMatch = errorMessage.match(/^(white|black) has more than eight bia\/promoted-bia units\.$/);
  if (tooManyBiaMatch) {
    return t('analysis.editor.validation.too_many_bia', { color: translateValidationColor(tooManyBiaMatch[1], t) });
  }

  const tooManyPromotedBiaMatch = errorMessage.match(/^(white|black) has too many promoted bia pieces\.$/);
  if (tooManyPromotedBiaMatch) {
    return t('analysis.editor.validation.too_many_promoted_bia', { color: translateValidationColor(tooManyPromotedBiaMatch[1], t) });
  }

  const tooManyMetLikeMatch = errorMessage.match(/^(white|black) has more met-like pieces than a legal Makruk game can produce\.$/);
  if (tooManyMetLikeMatch) {
    return t('analysis.editor.validation.too_many_met_like', { color: translateValidationColor(tooManyMetLikeMatch[1], t) });
  }

  const tooManyTotalMatch = errorMessage.match(/^(white|black) has more than sixteen pieces on the board\.$/);
  if (tooManyTotalMatch) {
    return t('analysis.editor.validation.too_many_total', { color: translateValidationColor(tooManyTotalMatch[1], t) });
  }

  const pawnBehindMatch = errorMessage.match(/^(White|Black) bia cannot be behind its starting rank\.$/);
  if (pawnBehindMatch) {
    return t('analysis.editor.validation.bia_behind', { color: translateValidationColor(pawnBehindMatch[1], t) });
  }

  const pawnUnpromotedMatch = errorMessage.match(/^(White|Black) bia cannot remain unpromoted on or beyond the promotion rank\.$/);
  if (pawnUnpromotedMatch) {
    return t('analysis.editor.validation.bia_unpromoted', { color: translateValidationColor(pawnUnpromotedMatch[1], t) });
  }

  const staticMessages: Record<string, string> = {
    'Board must be 8x8.': 'analysis.editor.validation.board_shape',
    'Kings cannot be adjacent in a legal Makruk position.': 'analysis.editor.validation.adjacent_kings',
    'Both kings cannot be in check at the same time.': 'analysis.editor.validation.both_kings_check',
    'Board does not admit any legal side-to-move assignment.': 'analysis.editor.validation.no_legal_turn',
  };

  const key = staticMessages[errorMessage];
  return key ? t(key) : errorMessage;
}
