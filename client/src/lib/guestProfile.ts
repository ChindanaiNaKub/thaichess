export const GUEST_PROFILE_STORAGE_KEY = 'thaichess_guest_profile';

export const GUEST_NAME_MAX_LENGTH = 24;

export interface GuestProfile {
  seed: string;
  number: number;
  name?: string;
}

type TranslateFn = (key: string, params?: Record<string, string | number>) => string;

let cachedGuestProfile: GuestProfile | null = null;

function hashSeed(seed: string): number {
  let hash = 2166136261;
  for (let index = 0; index < seed.length; index += 1) {
    hash ^= seed.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function profileNumber(seed: string): number {
  return 1000 + (hashSeed(seed) % 9000);
}

function createProfile(): GuestProfile {
  const seed = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `guest-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return { seed, number: profileNumber(seed) };
}

export function sanitizeGuestName(value: string): string {
  return value.trim().slice(0, GUEST_NAME_MAX_LENGTH);
}

export function getGuestProfile(): GuestProfile {
  if (cachedGuestProfile) return cachedGuestProfile;

  if (typeof window === 'undefined') {
    return { seed: 'guest', number: 1000 };
  }

  try {
    const stored = window.localStorage.getItem(GUEST_PROFILE_STORAGE_KEY);
    if (stored) {
      const parsed: unknown = JSON.parse(stored);
      const seed = typeof parsed === 'object' && parsed !== null
        ? (parsed as { seed?: unknown }).seed
        : null;
      const storedName = typeof parsed === 'object' && parsed !== null
        ? (parsed as { name?: unknown }).name
        : null;
      if (typeof seed === 'string' && seed.length > 0) {
        const name = typeof storedName === 'string' ? sanitizeGuestName(storedName) : '';
        cachedGuestProfile = name
          ? { seed, number: profileNumber(seed), name }
          : { seed, number: profileNumber(seed) };
        return cachedGuestProfile;
      }
    }

    const created = createProfile();
    window.localStorage.setItem(GUEST_PROFILE_STORAGE_KEY, JSON.stringify({ seed: created.seed }));
    cachedGuestProfile = created;
    return created;
  } catch {
    const fallback = createProfile();
    cachedGuestProfile = fallback;
    return fallback;
  }
}

export function getGuestDisplayName(t: TranslateFn, profile: GuestProfile = getGuestProfile()): string {
  return profile.name || t('common.guest_player', { number: profile.number });
}

export function localizeGuestDisplayName(name: string, t: TranslateFn): string {
  const match = name.trim().match(/^(?:Guest|ผู้เล่นทั่วไป)\s+(\d+)$/);
  return match ? t('common.guest_player', { number: match[1] }) : name;
}

export function setGuestProfileName(name: string): GuestProfile {
  const profile = getGuestProfile();
  const sanitized = sanitizeGuestName(name);
  const next: GuestProfile = sanitized
    ? { seed: profile.seed, number: profile.number, name: sanitized }
    : { seed: profile.seed, number: profile.number };
  cachedGuestProfile = next;

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(GUEST_PROFILE_STORAGE_KEY, JSON.stringify(
        next.name ? { seed: next.seed, name: next.name } : { seed: next.seed },
      ));
    } catch {
      // Ignore storage access failures in restricted environments.
    }
  }

  return next;
}

export function resetGuestProfileCache() {
  cachedGuestProfile = null;
}
