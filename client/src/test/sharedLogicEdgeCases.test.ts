import { describe, expect, it } from 'vitest';
import {
  addDaysToDayKey,
  countDaysBetweenDayKeys,
  getNextMilestone,
  isDailyStreakMilestone,
  isValidDayKey,
  summarizeDailyStreak,
} from '@shared/dailyStreak';
import {
  getNextFriendStreakCount,
  summarizeFriendStreak,
  type FriendStreakLike,
} from '@shared/friendStreak';
import {
  getLocalClock,
  isStreakAtRisk,
  shouldSendStreakReminder,
} from '@shared/reminders';
import { computeDailyBoutPoints, fixtureBetPayout } from '@shared/campPoints';
import { divisionAfterWeek, getIsoWeekKey } from '@shared/campLeague';
import { evaluateAwards, getAwardMetricKey } from '@shared/awards';
import { mulberry32 } from '@shared/random';
import { pickDailyPuzzleId } from '@shared/dailyPuzzle';
import {
  centipawnToWinPercent,
  classifyMove,
  moveAccuracyFromWinPercent,
} from '@shared/analysis';

describe('daily streak edge cases', () => {
  it('validates calendar day keys including leap years', () => {
    expect(isValidDayKey('2024-02-29')).toBe(true);
    expect(isValidDayKey('2025-02-29')).toBe(false);
    expect(isValidDayKey('2026-13-01')).toBe(false);
    expect(isValidDayKey('2026-1-1')).toBe(false);
  });

  it('adds days across month and year boundaries', () => {
    expect(addDaysToDayKey('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDaysToDayKey('2026-03-01', -1)).toBe('2026-02-28');
    expect(countDaysBetweenDayKeys('2026-12-31', '2027-01-02')).toBe(2);
  });

  it('summarizes paused and lapsed streaks', () => {
    const base = { currentStreak: 5, longestStreak: 9, lastDay: '2026-12-26', hidden: false };
    expect(summarizeDailyStreak(base, '2026-12-28').state).toBe('paused');
    expect(summarizeDailyStreak(base, '2026-12-30').state).toBe('lapsed');
    expect(summarizeDailyStreak(base, '2026-12-30').currentStreak).toBe(0);
  });

  it('computes milestones', () => {
    expect(getNextMilestone(0)).toBe(3);
    expect(getNextMilestone(365)).toBeNull();
    expect(isDailyStreakMilestone(30)).toBe(true);
    expect(isDailyStreakMilestone(31)).toBe(false);
  });
});

describe('friend streaks', () => {
  const base: FriendStreakLike = {
    partnerUserId: 'friend-1',
    currentStreak: 4,
    longestStreak: 6,
    lastDay: '2026-12-28',
  };

  it('covers pending, waiting, active, paused, and lapsed states', () => {
    expect(summarizeFriendStreak({ ...base, partnerUserId: null }, '2026-12-28').state).toBe('pending');
    expect(summarizeFriendStreak({ ...base, lastDay: null }, '2026-12-28').state).toBe('waiting');
    expect(summarizeFriendStreak(base, '2026-12-28')).toMatchObject({ state: 'active', qualifiedToday: true });
    expect(summarizeFriendStreak(base, '2026-12-30').state).toBe('paused');
    expect(summarizeFriendStreak(base, '2027-01-02').state).toBe('lapsed');
  });

  it('advances counts only after a new day within the grace window', () => {
    expect(getNextFriendStreakCount(4, null, '2026-12-28')).toBe(1);
    expect(getNextFriendStreakCount(4, '2026-12-28', '2026-12-28')).toBe(4);
    expect(getNextFriendStreakCount(4, '2026-12-28', '2026-12-29')).toBe(5);
    expect(getNextFriendStreakCount(4, '2026-12-28', '2026-12-31')).toBe(1);
  });
});

describe('streak reminders', () => {
  it('computes local clocks across positive and negative offsets', () => {
    const instant = new Date('2026-12-28T20:30:00Z');
    expect(getLocalClock(instant, 420)).toEqual({ day: '2026-12-29', hour: 3 });
    expect(getLocalClock(instant, -300)).toEqual({ day: '2026-12-28', hour: 15 });
  });

  it('only flags streaks that can still be saved today', () => {
    expect(isStreakAtRisk({ currentStreak: 0, lastDay: '2026-12-27' }, '2026-12-28')).toBe(false);
    expect(isStreakAtRisk({ currentStreak: 3, lastDay: '2026-12-28' }, '2026-12-28')).toBe(false);
    expect(isStreakAtRisk({ currentStreak: 3, lastDay: '2026-12-27' }, '2026-12-28')).toBe(true);
    expect(isStreakAtRisk({ currentStreak: 3, lastDay: '2026-12-25' }, '2026-12-28')).toBe(false);
  });

  it('sends at most once per local day during the chosen hour', () => {
    const settings = {
      enabled: true,
      hour: 19,
      timezoneOffsetMinutes: 420,
      currentStreak: 3,
      lastDay: '2026-12-27',
      lastSentDay: null,
    };
    const sendTime = new Date('2026-12-28T12:15:00Z');
    expect(shouldSendStreakReminder(settings, sendTime)).toBe(true);
    expect(shouldSendStreakReminder({ ...settings, lastSentDay: '2026-12-28' }, sendTime)).toBe(false);
    expect(shouldSendStreakReminder(settings, new Date('2026-12-28T13:15:00Z'))).toBe(false);
    expect(shouldSendStreakReminder({ ...settings, enabled: false }, sendTime)).toBe(false);
  });
});

describe('camp scoring and leagues', () => {
  it('caps the daily streak bonus', () => {
    expect(computeDailyBoutPoints('win', 1)).toBe(15);
    expect(computeDailyBoutPoints('win', 3)).toBe(19);
    expect(computeDailyBoutPoints('loss', 50)).toBe(16);
  });

  it('pays fixture bets correctly', () => {
    expect(fixtureBetPayout(25, 'win')).toBe(50);
    expect(fixtureBetPayout(25, 'draw')).toBe(25);
    expect(fixtureBetPayout(25, 'loss')).toBe(0);
    expect(fixtureBetPayout(Number.NaN, 'win')).toBe(0);
  });

  it('promotes and relegates only in a full division', () => {
    expect(divisionAfterWeek({ division: 1, rank: 1, total: 8 })).toEqual({ division: 2, promoted: true, relegated: false });
    expect(divisionAfterWeek({ division: 1, rank: 8, total: 8 })).toEqual({ division: 1, promoted: false, relegated: false });
    expect(divisionAfterWeek({ division: 2, rank: 8, total: 8 })).toEqual({ division: 1, promoted: false, relegated: true });
    expect(divisionAfterWeek({ division: 2, rank: 1, total: 3 })).toEqual({ division: 2, promoted: false, relegated: false });
  });

  it('computes ISO week keys across year boundaries', () => {
    expect(getIsoWeekKey(new Date('2026-01-01T12:00:00Z'))).toBe('2026-W01');
    expect(getIsoWeekKey(new Date('2025-12-29T12:00:00Z'))).toBe('2026-W01');
  });
});

describe('awards and randomness', () => {
  it('caps award progress at 100 percent', () => {
    const awards = evaluateAwards({
      ratedGames: 999,
      wins: 10,
      puzzlesSolved: 0,
      dailyPuzzlesSolved: 0,
      longestStreak: 0,
      rating: 600,
    });
    expect(awards.every((award) => award.percent <= 100)).toBe(true);
    expect(awards.find((award) => award.id === 'play.ratedGames.1')?.earned).toBe(true);
    expect(awards.find((award) => award.id === 'play.wins.50')?.earned).toBe(false);
  });

  it('converts camelCase metrics to snake_case keys', () => {
    expect(getAwardMetricKey('ratedGames')).toBe('rated_games');
    expect(getAwardMetricKey('dailyPuzzlesSolved')).toBe('daily_puzzles_solved');
  });

  it('produces deterministic pseudo-random sequences per seed', () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
    expect(mulberry32(43)()).not.toBe(mulberry32(42)());
  });
});

describe('daily puzzle selection', () => {
  it('picks a stable puzzle from a sorted pool per day', () => {
    const pool = [1, 2, 3, 4, 5];
    const first = pickDailyPuzzleId('2026-12-28', pool);
    expect(first).not.toBeNull();
    expect(pool).toContain(first);
    expect(pickDailyPuzzleId('2026-12-28', pool)).toBe(first);
    expect(pickDailyPuzzleId('2026-12-28', [])).toBeNull();
  });
});

describe('analysis math guards', () => {
  it('clamps win percentages and mate scores', () => {
    expect(centipawnToWinPercent(0)).toBe(50);
    expect(centipawnToWinPercent(999999)).toBeLessThanOrEqual(100);
    expect(centipawnToWinPercent(-999999)).toBeGreaterThanOrEqual(0);
    expect(moveAccuracyFromWinPercent(50, 50)).toBeGreaterThan(99);
    expect(moveAccuracyFromWinPercent(100, 0)).toBe(0);
    expect(moveAccuracyFromWinPercent(0, 100)).toBeGreaterThan(99);
  });

  it('classifies moves by accuracy band', () => {
    expect(classifyMove(99, true)).toBe('best');
    expect(classifyMove(99, false)).toBe('excellent');
    expect(classifyMove(95, false)).toBe('good');
    expect(classifyMove(80, false)).toBe('inaccuracy');
    expect(classifyMove(60, false)).toBe('mistake');
    expect(classifyMove(10, false)).toBe('blunder');
  });
});
