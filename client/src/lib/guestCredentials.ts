import type { GuestCredentials as SharedGuestCredentials } from '@shared/contracts';

const GUEST_CREDENTIALS_STORAGE_KEY = 'thaichess_guest_player_id';

type GuestCredentials = Omit<SharedGuestCredentials, 'expiresAt'> & {
  expiresAt?: number;
};

function isGuestCredentials(value: unknown): value is GuestCredentials {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  const expiresAt = typeof record.expiresAt === 'number' ? record.expiresAt : null;
  return typeof record.playerId === 'string'
    && record.playerId.startsWith('guest_')
    && typeof record.token === 'string'
    && record.token.includes('.')
    && (expiresAt === null || expiresAt > Date.now());
}

function readStoredGuestCredentials(): GuestCredentials | null {
  if (typeof window === 'undefined') return null;

  try {
    const stored = window.localStorage.getItem(GUEST_CREDENTIALS_STORAGE_KEY);
    if (!stored) return null;

    const parsed: unknown = JSON.parse(stored);
    if (isGuestCredentials(parsed)) return parsed;
    window.localStorage.removeItem(GUEST_CREDENTIALS_STORAGE_KEY);
    return null;
  } catch {
    return null;
  }
}

async function requestGuestCredentials(): Promise<GuestCredentials> {
  const response = await fetch('/api/auth/guest', { method: 'POST' });
  if (!response.ok) {
    throw new Error(`Guest credential request failed with status ${response.status}.`);
  }

  const payload: unknown = await response.json();
  if (!isGuestCredentials(payload)) {
    throw new Error('Invalid guest credential payload.');
  }
  return payload;
}

let guestCredentialsPromise: Promise<GuestCredentials | null> | null = null;

export function ensureGuestCredentials(): Promise<GuestCredentials | null> {
  const stored = readStoredGuestCredentials();
  if (stored) return Promise.resolve(stored);

  if (!guestCredentialsPromise) {
    guestCredentialsPromise = requestGuestCredentials()
      .then((credentials) => {
        window.localStorage.setItem(GUEST_CREDENTIALS_STORAGE_KEY, JSON.stringify(credentials));
        return credentials;
      })
      .catch(() => {
        guestCredentialsPromise = null;
        return null;
      });
  }

  return guestCredentialsPromise;
}

export function getGuestAuthHeaders(): Record<string, string> {
  const credentials = readStoredGuestCredentials();
  if (!credentials) return {};
  return {
    'x-guest-player-id': credentials.playerId,
    'x-guest-token': credentials.token,
  };
}

export function resetGuestCredentials() {
  guestCredentialsPromise = null;
  try {
    window.localStorage.removeItem(GUEST_CREDENTIALS_STORAGE_KEY);
  } catch {
    // Ignore storage access failures in restricted environments.
  }
}
