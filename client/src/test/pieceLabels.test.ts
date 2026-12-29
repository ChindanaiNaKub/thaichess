import { describe, expect, it } from 'vitest';
import { getPieceColorKey, getPieceNameKey } from '../lib/pieceLabels';
import type { PieceType } from '@shared/types';

describe('pieceLabels', () => {
  it('maps every piece type to an i18n key', () => {
    const types: PieceType[] = ['K', 'M', 'S', 'R', 'N', 'P', 'PM'];
    for (const type of types) {
      expect(getPieceNameKey(type)).toMatch(/^guide\./);
    }
    expect(getPieceNameKey('PM')).toBe('guide.promoted');
  });

  it('maps colors to common keys', () => {
    expect(getPieceColorKey('white')).toBe('common.white');
    expect(getPieceColorKey('black')).toBe('common.black');
  });
});
