export const GUEST_PROFILE_STORAGE_KEY = 'thaichess_guest_profile';

export interface GuestProfile {
  seed: string;
  number: number;
}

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
      if (typeof seed === 'string' && seed.length > 0) {
        cachedGuestProfile = { seed, number: profileNumber(seed) };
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

export function resetGuestProfileCache() {
  cachedGuestProfile = null;
}
