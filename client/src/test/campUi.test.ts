import { describe, expect, it } from 'vitest';
import {
  campOutcomeLabelKey,
  campOutcomeTone,
  formatRatingDelta,
  formatStyleValue,
} from '../lib/campUi';

describe('campUi helpers', () => {
  it('formats style values to two decimals', () => {
    expect(formatStyleValue(1)).toBe('1.00');
    expect(formatStyleValue(0.456)).toBe('0.46');
  });

  it('maps outcomes to labels and tones', () => {
    expect(campOutcomeLabelKey('win')).toBe('camp.bout_win');
    expect(campOutcomeLabelKey('loss')).toBe('camp.bout_loss');
    expect(campOutcomeLabelKey('draw')).toBe('camp.bout_draw');
    expect(campOutcomeTone('win')).toContain('primary');
    expect(campOutcomeTone('loss')).toContain('danger');
  });

  it('formats signed rating deltas', () => {
    expect(formatRatingDelta(1000, 1025)).toBe('+25');
    expect(formatRatingDelta(1000, 1000)).toBe('+0');
    expect(formatRatingDelta(1000, 975)).toBe('-25');
  });
});
