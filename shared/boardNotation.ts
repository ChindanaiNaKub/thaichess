export type Language = 'en' | 'th';

export const ENGLISH_BOARD_FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;
export const THAI_BOARD_FILES = ['ก', 'ข', 'ค', 'ง', 'จ', 'ฉ', 'ช', 'ญ'] as const;

export function getBoardFileLabel(col: number, lang: Language): string {
  const files = lang === 'th' ? THAI_BOARD_FILES : ENGLISH_BOARD_FILES;
  return files[col] ?? '';
}

export function getBoardRankLabel(row: number): string {
  return String(row + 1);
}

export const formatFileLabel = getBoardFileLabel;
export const formatRankLabel = getBoardRankLabel;

export function formatSquareLabel(pos: { row: number; col: number }, lang: Language): string {
  return `${formatFileLabel(pos.col, lang)}${formatRankLabel(pos.row)}`;
}

function fileIndexFromChar(fileChar: string, lang: Language): number {
  const latin = fileChar.toLowerCase();
  const latinIndex = ENGLISH_BOARD_FILES.findIndex((file) => file === latin);
  if (latinIndex >= 0) return latinIndex;
  if (lang !== 'th') return -1;
  return THAI_BOARD_FILES.findIndex((file) => file === fileChar);
}

export function parseCoordinateInput(raw: string, lang: Language): { row: number; col: number } | null {
  const trimmed = raw.trim();
  if (trimmed.length !== 2) return null;

  const col = fileIndexFromChar(trimmed[0] ?? '', lang);
  const rank = trimmed[1] ?? '';
  if (col < 0 || rank < '1' || rank > '8') return null;

  return { row: Number(rank) - 1, col };
}
