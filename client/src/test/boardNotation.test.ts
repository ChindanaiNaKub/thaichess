import { describe, expect, it } from 'vitest';
import {
  ENGLISH_BOARD_FILES,
  THAI_BOARD_FILES,
  formatCoordinateMove,
  getBoardFileLabel,
  getBoardRankLabel,
  localizeMoveNotation,
} from '../lib/boardNotation';

describe('board notation', () => {
  it('returns localized file labels', () => {
    expect(ENGLISH_BOARD_FILES).toHaveLength(8);
    expect(THAI_BOARD_FILES).toHaveLength(8);
    expect(getBoardFileLabel(0, 'en')).toBe('a');
    expect(getBoardFileLabel(7, 'en')).toBe('h');
    expect(getBoardFileLabel(0, 'th')).toBe('ก');
    expect(getBoardFileLabel(8, 'th')).toBe('');
    expect(getBoardFileLabel(-1, 'en')).toBe('');
  });

  it('numbers ranks from one', () => {
    expect(getBoardRankLabel(0)).toBe('1');
    expect(getBoardRankLabel(7)).toBe('8');
  });

  it('uses Thai files for move-list coordinates in Thai mode', () => {
    expect(formatCoordinateMove({ from: { row: 0, col: 0 }, to: { row: 7, col: 7 } }, 'th')).toBe('ก1-ญ8');
    expect(formatCoordinateMove({ from: { row: 0, col: 0 }, to: { row: 7, col: 7 } }, 'en')).toBe('a1-h8');
    expect(localizeMoveNotation('a3-d4', 'th')).toBe('ก3-ง4');
    expect(localizeMoveNotation('Nf3+', 'th')).toBe('ม้า ฉ3+');
    expect(localizeMoveNotation('dxe4', 'th')).toBe('ง กิน จ4');
    expect(localizeMoveNotation('e4', 'th')).toBe('จ4');
    expect(localizeMoveNotation('a3-d4', 'en')).toBe('a3-d4');
  });
});
