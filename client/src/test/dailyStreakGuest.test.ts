import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  loadDailyStreak,
  qualifyDailyActivity,
  resetDailyStreakCache,
  setDailyStreakSignedIn,
  subscribeDailyStreak,
} from '../lib/dailyStreak';

const summary = {
  currentStreak: 2,
  longestStreak: 4,
  lastDay: '2026-12-28',
  hidden: false,
  qualifiedToday: true,
  state: 'active',
  nextMilestone: 3,
};

describe('guest daily streak', () => {
  beforeEach(() => {
    resetDailyStreakCache();
    setDailyStreakSignedIn(null);
    sessionStorage.clear();
    localStorage.clear();
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    resetDailyStreakCache();
    setDailyStreakSignedIn(null);
    sessionStorage.clear();
    localStorage.clear();
  });

  it('does not call /api/streak for guests', async () => {
    setDailyStreakSignedIn(false);
    const result = await loadDailyStreak(true);

    expect(result).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('keeps a guest daily streak in localStorage without calling the API', async () => {
    setDailyStreakSignedIn(false);

    const first = await qualifyDailyActivity('daily_puzzle', '2026-12-28');
    expect(first).toMatchObject({ currentStreak: 1, lastDay: '2026-12-28', qualifiedToday: true });
    expect(fetch).not.toHaveBeenCalled();

    const nextDay = await qualifyDailyActivity('daily_puzzle', '2026-12-29');
    expect(nextDay).toMatchObject({ currentStreak: 2, lastDay: '2026-12-29' });
    expect(localStorage.getItem('thaichess:guest-daily-streak')).toContain('"currentStreak":2');
  });

  it('loads the streak for a signed-in user even without a sessionStorage cache', async () => {
    vi.mocked(fetch).mockResolvedValue({
      ok: true,
      json: async () => summary,
    } as Response);
    setDailyStreakSignedIn(true);

    const result = await loadDailyStreak(true);

    expect(fetch).toHaveBeenCalledWith(expect.stringMatching(/^\/api\/streak\?day=/));
    expect(result?.currentStreak).toBe(2);
  });

  it('still qualifies daily activity after a signed-in streak load', async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce({
        ok: true,
        json: async () => summary,
      } as Response)
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ ...summary, currentStreak: 3 }),
      } as Response);
    setDailyStreakSignedIn(true);
    await loadDailyStreak(true);

    await expect(qualifyDailyActivity('daily_puzzle', '2026-12-28')).resolves.toMatchObject({
      currentStreak: 3,
    });
    expect(fetch).toHaveBeenCalledWith('/api/streak/qualify', expect.objectContaining({ method: 'POST' }));
  });

  it('publishes null to subscribers when the signed-in session ends', async () => {
    const seen: Array<number | null> = [];
    const unsubscribe = subscribeDailyStreak((value) => {
      seen.push(value?.currentStreak ?? null);
    });

    vi.mocked(fetch).mockResolvedValue({
      ok: true,
      json: async () => summary,
    } as Response);
    setDailyStreakSignedIn(true);
    await loadDailyStreak(true);

    setDailyStreakSignedIn(false);

    expect(seen.at(-1)).toBeNull();
    unsubscribe();
  });
});
