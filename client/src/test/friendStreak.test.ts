import { describe, expect, it } from 'vitest';
import { getNextFriendStreakCount, summarizeFriendStreak } from '@shared/friendStreak';

describe('friend streak summary', () => {
  it('shows pending invites separately from accepted streaks', () => {
    expect(summarizeFriendStreak(
      { partnerUserId: null, currentStreak: 0, longestStreak: 0, lastDay: null },
      '2026-12-28',
    )).toMatchObject({ state: 'pending', qualifiedToday: false });
  });

  it('waits for a first completed day right after acceptance', () => {
    expect(summarizeFriendStreak(
      { partnerUserId: 'friend-b', currentStreak: 0, longestStreak: 0, lastDay: null },
      '2026-12-28',
    )).toMatchObject({ state: 'waiting', qualifiedToday: false });
  });

  it('tracks active, paused, and lapsed states against the grace window', () => {
    const record = { partnerUserId: 'friend-b', currentStreak: 4, longestStreak: 7, lastDay: '2026-12-28' };
    expect(summarizeFriendStreak(record, '2026-12-28')).toMatchObject({
      state: 'active',
      qualifiedToday: true,
      currentStreak: 4,
    });
    expect(summarizeFriendStreak(record, '2026-12-29')).toMatchObject({
      state: 'active',
      qualifiedToday: false,
      currentStreak: 4,
    });
    expect(summarizeFriendStreak(record, '2026-12-30')).toMatchObject({
      state: 'paused',
      currentStreak: 4,
    });
    expect(summarizeFriendStreak(record, '2026-12-31')).toMatchObject({
      state: 'lapsed',
      currentStreak: 0,
      longestStreak: 7,
    });
  });
});

describe('getNextFriendStreakCount', () => {
  it('starts at one, continues within grace, and restarts after a gap', () => {
    expect(getNextFriendStreakCount(0, null, '2026-12-28')).toBe(1);
    expect(getNextFriendStreakCount(4, '2026-12-27', '2026-12-28')).toBe(5);
    expect(getNextFriendStreakCount(4, '2026-12-26', '2026-12-28')).toBe(5);
    expect(getNextFriendStreakCount(4, '2026-12-25', '2026-12-28')).toBe(1);
    expect(getNextFriendStreakCount(4, '2026-12-28', '2026-12-28')).toBe(4);
  });
});
