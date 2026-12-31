import { consumePostLoginReturn } from './loginReturn';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { maybeCaptureSignup } from './analytics';
import { scheduleOnUserIntent } from './defer';
import { readSessionStorage, removeSessionStorage, writeSessionStorage } from './safeStorage';

import type { AuthUser as SharedAuthUser } from '@shared/contracts';

export type AuthUser = Omit<SharedAuthUser, 'name' | 'email_verified' | 'image'> & {
  name?: string;
  email_verified?: boolean;
  image?: string | null;
};

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  sessionChecked: boolean;
  authError: 'session_check_failed' | null;
  refreshUser: () => Promise<void>;
  requestCode: (email: string) => Promise<{ ok: true }>;
  verifyCode: (email: string, code: string) => Promise<{ ok: true; twoFactorRedirect: boolean }>;
  signInWithGoogle: () => Promise<void>;
  signInWithFacebook: () => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (username: string) => Promise<AuthUser>;
  updateAvatar: (image: Blob) => Promise<AuthUser>;
  removeAvatar: () => Promise<AuthUser>;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const AUTH_CACHE_KEY = 'thaichess-auth-user';

export interface ApiError extends Error {
  status?: number;
  code?: string;
  nextAllowedAt?: number;
  retryAfterSeconds?: number;
}

async function readJsonOrThrow(response: Response) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = typeof data.error === 'string'
      ? data.error
      : response.status >= 500
        ? 'The server is having trouble. Please try again in a moment.'
        : 'Request failed.';
    const error = new Error(message) as ApiError;
    error.status = response.status;
    if (typeof data.code === 'string') {
      error.code = data.code;
    }
    if (typeof data.nextAllowedAt === 'number') {
      error.nextAllowedAt = data.nextAllowedAt;
    }
    if (typeof data.retryAfterSeconds === 'number') {
      error.retryAfterSeconds = data.retryAfterSeconds;
    }
    throw error;
  }
  return data;
}

function readCachedUser(): AuthUser | null {
  if (typeof window === 'undefined') return null;

  const raw = readSessionStorage(AUTH_CACHE_KEY);
  if (!raw) return null;

  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    removeSessionStorage(AUTH_CACHE_KEY);
    return null;
  }
}

function writeCachedUser(user: AuthUser | null) {
  if (typeof window === 'undefined') return;

  if (user) {
    writeSessionStorage(AUTH_CACHE_KEY, JSON.stringify(user));
    return;
  }

  removeSessionStorage(AUTH_CACHE_KEY);
}

function shouldDeferInitialAuthRefresh() {
  if (typeof window === 'undefined') return false;
  return window.location.pathname === '/';
}


async function loadAuthClient() {
  const { authClient } = await import('./authClient');
  return authClient;
}

async function requestCode(email: string) {
  const authClient = await loadAuthClient();
  const response = await authClient.emailOtp.sendVerificationOtp({
    email,
    type: 'sign-in',
  });

  if (response.error) {
    throw new Error(response.error.message || 'Failed to send code.');
  }

  return { ok: true as const };
}

async function signInWithProvider(provider: 'google' | 'facebook') {
  const callbackPath = consumePostLoginReturn() ?? '/account';
  const callbackURL = typeof window === 'undefined'
    ? '/account'
    : `${window.location.origin}${callbackPath}`;

  const authClient = await loadAuthClient();
  const response = await authClient.signIn.social({
    provider,
    callbackURL,
  });

  if (response.error) {
    throw new Error(response.error.message || 'Failed to sign in.');
  }
}

async function signInWithGoogle() {
  await signInWithProvider('google');
}

async function signInWithFacebook() {
  await signInWithProvider('facebook');
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [initialUser] = useState<AuthUser | null>(() => readCachedUser());
  const deferInitialRefresh = !initialUser && shouldDeferInitialAuthRefresh();
  const [user, setUser] = useState<AuthUser | null>(initialUser);
  const [loading, setLoading] = useState(!initialUser && !deferInitialRefresh);
  const [sessionChecked, setSessionChecked] = useState(Boolean(initialUser));
  const [authError, setAuthError] = useState<AuthContextValue['authError']>(null);

  const refreshUser = useCallback(async () => {
    try {
      const response = await fetch('/api/auth/me', {
        cache: 'no-store',
      });
      const data = await readJsonOrThrow(response);
      const nextUser = data.user ?? null;
      setUser(nextUser);
      writeCachedUser(nextUser);
      setAuthError(null);
      void maybeCaptureSignup(nextUser);
      setSessionChecked(true);
    } catch (error) {
      setAuthError('session_check_failed');
      setSessionChecked(true);
      throw error;
    }
  }, []);

  useEffect(() => {
    if (deferInitialRefresh) {
      return scheduleOnUserIntent(() => {
        refreshUser()
          .catch(() => void 0)
          .finally(() => setLoading(false));
      }, {
        timeoutMs: 12_000,
        label: 'auth_refresh',
      });
    }

    refreshUser()
      .catch(() => void 0)
      .finally(() => setLoading(false));
  }, [deferInitialRefresh, refreshUser]);

  useEffect(() => {
    if (!sessionChecked) return;
    void import('./dailyStreak').then(({ setDailyStreakSignedIn }) => {
      setDailyStreakSignedIn(Boolean(user));
    });
  }, [sessionChecked, user]);

  const verifyCode = useCallback(async (email: string, code: string) => {
    const authClient = await loadAuthClient();
    const response = await authClient.signIn.emailOtp({
      email,
      otp: code,
    });

    if (response.error) {
      throw new Error(response.error.message || 'Failed to sign in.');
    }

    const twoFactorRedirect = Boolean(
      response.data
      && typeof response.data === 'object'
      && 'twoFactorRedirect' in response.data
      && (response.data as { twoFactorRedirect?: unknown }).twoFactorRedirect,
    );

    await refreshUser();
    return {
      ok: true as const,
      twoFactorRedirect,
    };
  }, [refreshUser]);

  const logout = useCallback(async () => {
    const authClient = await loadAuthClient();
    await authClient.signOut();
    await fetch('/api/auth/logout', { method: 'POST' });
    const { resetGuestCredentials } = await import('./guestCredentials');
    resetGuestCredentials();
    setUser(null);
    setAuthError(null);
    writeCachedUser(null);
    setSessionChecked(true);
    void import('./dailyStreak').then(({ setDailyStreakSignedIn }) => {
      setDailyStreakSignedIn(false);
    });
  }, []);

  const updateProfile = useCallback(async (username: string) => {
    const response = await fetch('/api/auth/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username }),
    });
    const data = await readJsonOrThrow(response);
    setUser(data.user);
    writeCachedUser(data.user as AuthUser);
    return data.user as AuthUser;
  }, []);

  const updateAvatar = useCallback(async (image: Blob) => {
    const response = await fetch('/api/auth/avatar', {
      method: 'PUT',
      headers: { 'Content-Type': image.type || 'image/webp' },
      body: image,
    });
    const data = await readJsonOrThrow(response);
    setUser(data.user);
    writeCachedUser(data.user as AuthUser);
    return data.user as AuthUser;
  }, []);

  const removeAvatar = useCallback(async () => {
    const response = await fetch('/api/auth/avatar', { method: 'DELETE' });
    const data = await readJsonOrThrow(response);
    setUser(data.user);
    writeCachedUser(data.user as AuthUser);
    return data.user as AuthUser;
  }, []);

  const value = useMemo<AuthContextValue>(() => ({
    user,
    loading,
    sessionChecked,
    authError,
    refreshUser,
    requestCode,
    verifyCode,
    signInWithGoogle,
    signInWithFacebook,
    logout,
    updateProfile,
    updateAvatar,
    removeAvatar,
  }), [user, loading, sessionChecked, authError, refreshUser, verifyCode, logout, updateProfile, updateAvatar, removeAvatar]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
