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
