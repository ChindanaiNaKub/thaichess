import { describe, expect, it } from 'vitest';
import {
  ENGLISH_BOARD_FILES,
  THAI_BOARD_FILES,
  getBoardFileLabel,
  getBoardRankLabel,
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
});
