import { formatSquareLabel as formatSharedSquareLabel, getBoardFileLabel as getSharedBoardFileLabel, type Language } from '@shared/boardNotation';

export {
  ENGLISH_BOARD_FILES,
  THAI_BOARD_FILES,
  getBoardFileLabel,
  getBoardRankLabel,
} from '@shared/boardNotation';

export function localizeMoveNotation(notation: string, lang: Language | string | undefined): string {
  if (lang !== 'th') return notation;

  return notation.replace(/([a-h])([1-8])/g, (_match, file: string, rank: string) => {
    const col = file.charCodeAt(0) - 97;
    return `${getSharedBoardFileLabel(col, 'th')}${rank}`;
  });
}

export function formatCoordinateMove(
  move: { from: { row: number; col: number }; to: { row: number; col: number } },
  lang: Language | string | undefined,
): string {
  const language: Language = lang === 'th' ? 'th' : 'en';
  return `${formatSharedSquareLabel(move.from, language)}-${formatSharedSquareLabel(move.to, language)}`;
}
