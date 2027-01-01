import { formatSquareLabel as formatSharedSquareLabel, getBoardFileLabel as getSharedBoardFileLabel, type Language } from '@shared/boardNotation';

export {
  ENGLISH_BOARD_FILES,
  THAI_BOARD_FILES,
  getBoardFileLabel,
  getBoardRankLabel,
} from '@shared/boardNotation';

const THAI_PIECE_NAMES: Record<string, string> = {
  K: 'ขุน',
  Q: 'เม็ด',
  M: 'เม็ด',
  R: 'เรือ',
  B: 'เบี้ย',
  N: 'ม้า',
  P: 'เบี้ย',
};

function thaiFile(file: string): string {
  const col = file.charCodeAt(0) - 97;
  return getSharedBoardFileLabel(col, 'th');
}

export function localizeMoveNotation(notation: string, lang: Language | string | undefined): string {
  if (lang !== 'th') return notation;

  return notation
    .replace(/\b([NBRQKMP])x?([a-h])([1-8])\b/g, (_match, piece: string, file: string, rank: string) => (
      `${THAI_PIECE_NAMES[piece] ?? piece} ${thaiFile(file)}${rank}`
    ))
    .replace(/\b([a-h])x([a-h])([1-8])\b/g, (_match, fromFile: string, toFile: string, rank: string) => (
      `${thaiFile(fromFile)} กิน ${thaiFile(toFile)}${rank}`
    ))
    .replace(/\b([a-h])([1-8])\b/g, (_match, file: string, rank: string) => `${thaiFile(file)}${rank}`);
}

export function formatCoordinateMove(
  move: { from: { row: number; col: number }; to: { row: number; col: number } },
  lang: Language | string | undefined,
): string {
  const language: Language = lang === 'th' ? 'th' : 'en';
  return `${formatSharedSquareLabel(move.from, language)}-${formatSharedSquareLabel(move.to, language)}`;
}
