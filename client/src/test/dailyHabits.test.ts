import { describe, expect, it } from 'vitest';
import {
  addDaysToDayKey,
  DAILY_STREAK_GRACE_DAYS,
  countDaysBetweenDayKeys,
  isDailyStreakMilestone,
  isValidDayKey,
  summarizeDailyStreak,
  toLocalDayKey,
} from '@shared/dailyStreak';
import { getDailyPuzzleNumber, pickDailyPuzzleId } from '@shared/dailyPuzzle';

describe('daily streak day helpers', () => {
  it('validates calendar day keys strictly', () => {
    expect(isValidDayKey('2026-12-28')).toBe(true);
    expect(isValidDayKey('2026-02-30')).toBe(false);
    expect(isValidDayKey('28-12-2026')).toBe(false);
    expect(isValidDayKey('')).toBe(false);
    expect(isValidDayKey(null)).toBe(false);
  });

  it('formats local dates and does day arithmetic', () => {
    expect(toLocalDayKey(new Date(2026, 11, 28))).toBe('2026-12-28');
    expect(addDaysToDayKey('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDaysToDayKey('2026-03-01', -1)).toBe('2026-02-28');
    expect(countDaysBetweenDayKeys('2026-12-01', '2026-12-04')).toBe(3);
  });
});

describe('summarizeDailyStreak', () => {
  const record = { currentStreak: 5, longestStreak: 9, lastDay: '2026-12-28', hidden: false };

  it('reports an empty state for users without a streak', () => {
    expect(summarizeDailyStreak(null, '2026-12-28')).toMatchObject({
      currentStreak: 0,
      state: 'none',
      qualifiedToday: false,
      nextMilestone: 3,
    });
  });

  it('marks today as qualified when lastDay is today', () => {
    expect(summarizeDailyStreak(record, '2026-12-28')).toMatchObject({
      currentStreak: 5,
      state: 'active',
      qualifiedToday: true,
      nextMilestone: 7,
    });
  });

  it('keeps the streak active the day after the last qualification', () => {
    expect(summarizeDailyStreak(record, '2026-12-29')).toMatchObject({
      currentStreak: 5,
      state: 'active',
      qualifiedToday: false,
    });
  });

  it('shows a paused state during the grace day', () => {
    const graceDay = addDaysToDayKey(record.lastDay, DAILY_STREAK_GRACE_DAYS);
    expect(summarizeDailyStreak(record, graceDay)).toMatchObject({
      currentStreak: 5,
      state: 'paused',
      qualifiedToday: false,
    });
  });

  it('lapses once the grace period has passed', () => {
    const lapsedDay = addDaysToDayKey(record.lastDay, DAILY_STREAK_GRACE_DAYS + 1);
    expect(summarizeDailyStreak(record, lapsedDay)).toMatchObject({
      currentStreak: 0,
      longestStreak: 9,
      state: 'lapsed',
    });
  });

  it('ignores a lastDay in the future caused by a clock or time zone shift', () => {
    expect(summarizeDailyStreak(record, '2026-12-27')).toMatchObject({
      currentStreak: 5,
      state: 'active',
      qualifiedToday: false,
    });
  });

  it('recognises the milestone ladder', () => {
    expect(isDailyStreakMilestone(7)).toBe(true);
    expect(isDailyStreakMilestone(8)).toBe(false);
  });
});

describe('daily puzzle selection', () => {
  const pool = [11, 22, 33, 44, 55, 66, 77];

  it('picks the same puzzle for the same day', () => {
    expect(pickDailyPuzzleId('2026-12-28', pool)).toBe(pickDailyPuzzleId('2026-12-28', pool));
  });

  it('returns null for an invalid day or an empty pool', () => {
    expect(pickDailyPuzzleId('not-a-day', pool)).toBeNull();
    expect(pickDailyPuzzleId('2026-12-28', [])).toBeNull();
  });

  it('cycles through the pool across a stretch of days', () => {
    const picks = new Set<string>();
    for (let offset = 0; offset < 30; offset += 1) {
      const day = addDaysToDayKey('2026-12-01', offset);
      picks.add(String(pickDailyPuzzleId(day, pool)));
    }
    expect(picks.size).toBeGreaterThan(3);
  });

  it('numbers daily puzzles from January 1, 2026', () => {
    expect(getDailyPuzzleNumber('2026-01-01')).toBe(1);
    expect(getDailyPuzzleNumber('2026-12-28')).toBe(362);
  });
});
