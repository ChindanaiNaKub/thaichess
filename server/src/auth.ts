import './env';
import crypto from 'crypto';
import type { Request, Response } from 'express';
import {
  deleteSessionByTokenHash,
  getUserBySessionTokenHash,
  type AuthUser,
} from './database';
import { getBetterAuthUserFromCookieHeader } from './betterAuth';
import { logInfo, logWarn } from './logger';

const SESSION_COOKIE_NAME = 'thaichess_session';
const GUEST_PLAYER_ID_PATTERN = /^guest_[A-Za-z0-9-]{16,128}$/;
const AUTH_SECRET = resolveAuthSecret();

function resolveAuthSecret() {
  const authSecret = process.env.AUTH_SECRET?.trim();
  if (authSecret) {
    return authSecret;
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error('AUTH_SECRET must be set in production.');
  }

  logWarn('auth_secret_missing', {
    source: process.env.TURSO_AUTH_TOKEN ? 'turso_auth_token_ignored' : 'dev_fallback',
  });

  return 'dev-insecure-auth-secret';
}

export function normalizeGuestPlayerId(value: unknown) {
  if (typeof value !== 'string') return null;

  const normalized = value.trim();
  return GUEST_PLAYER_ID_PATTERN.test(normalized) ? normalized : null;
}

function hashAuthValue(value: string) {
  return crypto
    .createHmac('sha256', AUTH_SECRET)
    .update(value)
    .digest('hex');
}

import type { GuestCredentials } from '../../shared/contracts';

export type { GuestCredentials };

const GUEST_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export function createGuestCredentials(now = Date.now()): GuestCredentials {
  const playerId = `guest_${crypto.randomBytes(24).toString('hex')}`;
  const expiresAt = now + GUEST_TOKEN_TTL_MS;
  return { playerId, token: `${expiresAt}.${hashAuthValue(`${playerId}.${expiresAt}`)}`, expiresAt };
}

export function verifyGuestCredentials(playerId: unknown, token: unknown, now = Date.now()): boolean {
  if (typeof playerId !== 'string' || typeof token !== 'string') return false;
  if (!GUEST_PLAYER_ID_PATTERN.test(playerId)) return false;

  const separatorIndex = token.indexOf('.');
  if (separatorIndex <= 0) return false;
  const expiresAt = Number(token.slice(0, separatorIndex));
  const providedHex = token.slice(separatorIndex + 1);
  if (!Number.isInteger(expiresAt) || expiresAt <= now) return false;

  const expected = Buffer.from(hashAuthValue(`${playerId}.${expiresAt}`), 'hex');
  const provided = Buffer.from(providedHex, 'hex');
  if (provided.length !== expected.length) return false;

  return crypto.timingSafeEqual(provided, expected);
}

export function hasAdminMfaAccess(user: Pick<AuthUser, 'role' | 'twoFactorEnabled'>) {
  return user.role === 'admin' && user.twoFactorEnabled;
}

export function parseCookies(cookieHeader?: string) {
  const cookies: Record<string, string> = {};
  if (!cookieHeader) return cookies;

  for (const pair of cookieHeader.split(';')) {
    const separatorIndex = pair.indexOf('=');
    if (separatorIndex === -1) continue;

    const key = pair.slice(0, separatorIndex).trim();
    if (!key) continue;
    const rawValue = pair.slice(separatorIndex + 1).trim();
    try {
      cookies[key] = decodeURIComponent(rawValue);
    } catch {
      cookies[key] = rawValue;
    }
  }

  return cookies;
}

function buildCookie(value: string, maxAgeSeconds: number) {
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSeconds}`,
  ];

  if (process.env.NODE_ENV === 'production') {
    parts.push('Secure');
  }

  return parts.join('; ');
}

export function clearSessionCookie(res: Response) {
  res.setHeader('Set-Cookie', buildCookie('', 0));
}

export async function getAuthenticatedUser(req: Request): Promise<AuthUser | null> {
  return getAuthenticatedUserFromCookieHeader(req.headers.cookie);
}

export async function getAuthenticatedPlayer(req: Request): Promise<{ user: AuthUser | null; guestPlayerId: string | null } | null> {
  const user = await getAuthenticatedUser(req);
  if (user) {
    return { user, guestPlayerId: null };
  }

  const guestPlayerId = req.get('x-guest-player-id');
  const guestToken = req.get('x-guest-token');
  if (verifyGuestCredentials(guestPlayerId, guestToken)) {
    return { user: null, guestPlayerId: guestPlayerId ?? null };
  }

  return null;
}

export async function getAuthenticatedUserFromCookieHeader(cookieHeader?: string): Promise<AuthUser | null> {
  const betterAuthUser = await getBetterAuthUserFromCookieHeader(cookieHeader);
  if (betterAuthUser) {
    return betterAuthUser;
  }

  const cookies = parseCookies(cookieHeader);
  const token = cookies[SESSION_COOKIE_NAME];
  if (!token) return null;

  return getUserBySessionTokenHash(hashAuthValue(token));
}

export async function logoutRequest(req: Request, res: Response) {
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies[SESSION_COOKIE_NAME];

  if (token) {
    const user = await getUserBySessionTokenHash(hashAuthValue(token));
    await deleteSessionByTokenHash(hashAuthValue(token));
    logInfo('auth_session_terminated', {
      userId: user?.id ?? null,
      email: user?.email ?? null,
      result: 'logout',
    });
  } else {
    logInfo('auth_session_terminated', {
      userId: null,
      email: null,
      result: 'logout_without_session',
    });
  }

  clearSessionCookie(res);
}
