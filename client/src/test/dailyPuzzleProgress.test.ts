import { beforeEach, describe, expect, it } from 'vitest';
import { isDailyPuzzleDone, markDailyPuzzleDone } from '../lib/dailyPuzzleProgress';

describe('daily puzzle completion storage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('reads false until the day is marked done', () => {
    expect(isDailyPuzzleDone('2027-01-02')).toBe(false);
    markDailyPuzzleDone('2027-01-02');
    expect(isDailyPuzzleDone('2027-01-02')).toBe(true);
    expect(isDailyPuzzleDone('2027-01-03')).toBe(false);
  });
});
