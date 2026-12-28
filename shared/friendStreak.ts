import { countDaysBetweenDayKeys, DAILY_STREAK_GRACE_DAYS } from './dailyStreak';

export type FriendStreakState = 'pending' | 'waiting' | 'active' | 'paused' | 'lapsed';

export interface FriendStreakLike {
  partnerUserId: string | null;
  currentStreak: number;
  longestStreak: number;
  lastDay: string | null;
}

export interface FriendStreakSummary {
  currentStreak: number;
  longestStreak: number;
  lastDay: string | null;
  state: FriendStreakState;
  qualifiedToday: boolean;
}

export function summarizeFriendStreak(record: FriendStreakLike, todayKey: string): FriendStreakSummary {
  const longestStreak = Math.max(0, record.longestStreak);
  const lastDay = record.lastDay;

  if (!record.partnerUserId) {
    return { currentStreak: 0, longestStreak, lastDay, state: 'pending', qualifiedToday: false };
  }

  if (!lastDay || record.currentStreak <= 0) {
    return { currentStreak: 0, longestStreak, lastDay, state: 'waiting', qualifiedToday: false };
  }

  const gap = countDaysBetweenDayKeys(lastDay, todayKey);

  if (gap <= 0) {
    return {
      currentStreak: record.currentStreak,
      longestStreak,
      lastDay,
      state: 'active',
      qualifiedToday: gap === 0,
    };
  }

  if (gap === 1) {
    return {
      currentStreak: record.currentStreak,
      longestStreak,
      lastDay,
      state: 'active',
      qualifiedToday: false,
    };
  }

  if (gap === DAILY_STREAK_GRACE_DAYS) {
    return {
      currentStreak: record.currentStreak,
      longestStreak,
      lastDay,
      state: 'paused',
      qualifiedToday: false,
    };
  }

  return {
    currentStreak: 0,
    longestStreak,
    lastDay,
    state: 'lapsed',
    qualifiedToday: false,
  };
}

export function getNextFriendStreakCount(currentStreak: number, lastDay: string | null, day: string): number {
  if (!lastDay) return 1;
  const gap = countDaysBetweenDayKeys(lastDay, day);
  if (gap <= 0) return currentStreak;
  if (gap <= DAILY_STREAK_GRACE_DAYS) return currentStreak + 1;
  return 1;
}
