import { afterEach, describe, expect, it } from 'vitest';
import {
  getGuestDisplayName,
  getGuestProfile,
  GUEST_NAME_MAX_LENGTH,
  GUEST_PROFILE_STORAGE_KEY,
  resetGuestProfileCache,
  setGuestProfileName,
} from '../lib/guestProfile';

const t = (key: string, params?: Record<string, string | number>) =>
  key === 'common.guest_player' ? `Guest ${params?.number}` : key;

describe('guest profile', () => {
  afterEach(() => {
    window.localStorage.clear();
    resetGuestProfileCache();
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

  it('falls back to the generated guest label until a name is set', () => {
    const profile = getGuestProfile();
    expect(getGuestDisplayName(t, profile)).toBe(`Guest ${profile.number}`);
  });

  it('persists an editable display name and reuses it after reload', () => {
    setGuestProfileName('  Niran  ');
    resetGuestProfileCache();

    const profile = getGuestProfile();
    expect(profile.name).toBe('Niran');
    expect(getGuestDisplayName(t, profile)).toBe('Niran');

    const stored = JSON.parse(window.localStorage.getItem(GUEST_PROFILE_STORAGE_KEY) ?? '{}') as { name?: string };
    expect(stored.name).toBe('Niran');
  });

  it('trims and caps long names', () => {
    const profile = setGuestProfileName('x'.repeat(60));
    expect(profile.name).toHaveLength(GUEST_NAME_MAX_LENGTH);
  });

  it('clears the custom name when emptied', () => {
    setGuestProfileName('Niran');
    const profile = setGuestProfileName('   ');
    expect(profile.name).toBeUndefined();
    expect(getGuestDisplayName(t, profile)).toBe(`Guest ${profile.number}`);
  });
});
