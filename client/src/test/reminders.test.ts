import { describe, expect, it } from 'vitest';
import {
  getLocalClock,
  getLocalDayForOffset,
  isStreakAtRisk,
  shouldSendStreakReminder,
  type StreakReminderStreak,
} from '@shared/reminders';

const baseStreak: StreakReminderStreak = {
  currentStreak: 5,
  lastDay: '2026-12-27',
  enabled: true,
  hour: 19,
  timezoneOffsetMinutes: 420,
  lastSentDay: null,
};

describe('reminder local clock', () => {
  it('converts a UTC instant into the user local day and hour', () => {
    const now = new Date('2026-12-28T12:30:00Z');
    expect(getLocalClock(now, 420)).toEqual({ day: '2026-12-28', hour: 19 });
    expect(getLocalClock(now, -300)).toEqual({ day: '2026-12-28', hour: 7 });
    expect(getLocalClock(new Date('2026-12-28T20:00:00Z'), 420)).toEqual({ day: '2026-12-29', hour: 3 });
    expect(getLocalDayForOffset(now, 420)).toBe('2026-12-28');
  });
});

describe('streak risk window', () => {
  it('is at risk for one or two days after the last qualified day', () => {
    expect(isStreakAtRisk({ currentStreak: 5, lastDay: '2026-12-27' }, '2026-12-28')).toBe(true);
    expect(isStreakAtRisk({ currentStreak: 5, lastDay: '2026-12-26' }, '2026-12-28')).toBe(true);
    expect(isStreakAtRisk({ currentStreak: 5, lastDay: '2026-12-28' }, '2026-12-28')).toBe(false);
    expect(isStreakAtRisk({ currentStreak: 5, lastDay: '2026-12-25' }, '2026-12-28')).toBe(false);
    expect(isStreakAtRisk({ currentStreak: 0, lastDay: '2026-12-27' }, '2026-12-28')).toBe(false);
    expect(isStreakAtRisk({ currentStreak: 5, lastDay: null }, '2026-12-28')).toBe(false);
  });
});

describe('shouldSendStreakReminder', () => {
  const dueNow = new Date('2026-12-28T12:00:00Z');

  it('sends when enabled, at the chosen local hour, with the streak savable and unsent today', () => {
    expect(shouldSendStreakReminder(baseStreak, dueNow)).toBe(true);
    expect(shouldSendStreakReminder({ ...baseStreak, lastDay: '2026-12-26' }, dueNow)).toBe(true);
  });

  it('does not send outside the chosen hour', () => {
    expect(shouldSendStreakReminder({ ...baseStreak, hour: 20 }, dueNow)).toBe(false);
  });

  it('does not send twice in one local day', () => {
    expect(shouldSendStreakReminder({ ...baseStreak, lastSentDay: '2026-12-28' }, dueNow)).toBe(false);
    expect(shouldSendStreakReminder({ ...baseStreak, lastSentDay: '2026-12-27' }, dueNow)).toBe(true);
  });

  it('does not send when disabled, already played, or the streak is gone', () => {
    expect(shouldSendStreakReminder({ ...baseStreak, enabled: false }, dueNow)).toBe(false);
    expect(shouldSendStreakReminder({ ...baseStreak, lastDay: '2026-12-28' }, dueNow)).toBe(false);
    expect(shouldSendStreakReminder({ ...baseStreak, lastDay: '2026-12-20' }, dueNow)).toBe(false);
    expect(shouldSendStreakReminder({ ...baseStreak, currentStreak: 0 }, dueNow)).toBe(false);
  });
});
