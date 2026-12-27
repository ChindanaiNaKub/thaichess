import { afterEach, describe, expect, it, vi } from 'vitest';
import { GUEST_PROFILE_STORAGE_KEY, getGuestProfile, resetGuestProfileCache } from '../lib/guestProfile';

describe('guest profile', () => {
  afterEach(() => {
    window.localStorage.clear();
    resetGuestProfileCache();
    vi.restoreAllMocks();
  });

  it('persists one guest seed and number across calls', () => {
    const first = getGuestProfile();
    const second = getGuestProfile();

    expect(first.seed).toBeTruthy();
    expect(first.number).toBeGreaterThanOrEqual(1000);
    expect(first.number).toBeLessThan(10000);
    expect(second).toEqual(first);

    const stored = JSON.parse(window.localStorage.getItem(GUEST_PROFILE_STORAGE_KEY) ?? '{}') as { seed?: string };
    expect(stored.seed).toBe(first.seed);
  });

  it('reuses a stored seed after the cache resets', () => {
    window.localStorage.setItem(GUEST_PROFILE_STORAGE_KEY, JSON.stringify({ seed: 'stable-guest-seed' }));
    resetGuestProfileCache();

    const profile = getGuestProfile();
    expect(profile.seed).toBe('stable-guest-seed');
    expect(getGuestProfile().number).toBe(profile.number);
  });
});
