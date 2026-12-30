import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadDailyStreak, resetDailyStreakCache } from '../lib/dailyStreak';

describe('guest daily streak', () => {
  beforeEach(() => {
    resetDailyStreakCache();
    sessionStorage.clear();
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    resetDailyStreakCache();
    sessionStorage.clear();
  });

  it('does not call /api/streak for guests', async () => {
    const result = await loadDailyStreak(true);

    expect(result).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('loads the streak after a signed-in cache is present', async () => {
    sessionStorage.setItem('thaichess-auth-user', JSON.stringify({ id: 'user-1' }));
    vi.mocked(fetch).mockResolvedValue({
      ok: true,
      json: async () => ({
        currentStreak: 2,
        longestStreak: 4,
        lastDay: '2026-12-28',
        hidden: false,
        qualifiedToday: true,
        state: 'active',
        nextMilestone: 3,
      }),
    } as Response);

    const result = await loadDailyStreak(true);

    expect(fetch).toHaveBeenCalledWith(expect.stringMatching(/^\/api\/streak\?day=/));
    expect(result?.currentStreak).toBe(2);
  });
});
