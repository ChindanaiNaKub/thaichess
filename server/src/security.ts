import type { RequestHandler } from 'express';
import type { Socket } from 'socket.io';
import type {
  ClientToServerEvents,
  ServerToClientEvents,
  Position,
  TimeControl,
  PrivateGameColorPreference,
} from '../../shared/types';

interface RateLimitRule {
  windowMs: number;
  max: number;
}

interface RateLimitState {
  count: number;
  resetAt: number;
}

function normalizeOrigin(value: string) {
  return value.trim().replace(/\/+$/, '');
}

function getNormalizedRequestOrigin(value: string | undefined) {
  if (!value) return null;

  try {
    return normalizeOrigin(new URL(value).origin);
  } catch {
    return null;
  }
}

const TRUSTED_WRITE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export class SocketRateLimiter {
  private buckets = new Map<string, RateLimitState>();

  allow(key: string, rule: RateLimitRule) {
    const now = Date.now();
    const existing = this.buckets.get(key);

    if (!existing || now >= existing.resetAt) {
      this.buckets.set(key, {
        count: 1,
        resetAt: now + rule.windowMs,
      });
      return { allowed: true, retryAfterMs: 0 };
    }

    if (existing.count >= rule.max) {
      return { allowed: false, retryAfterMs: Math.max(0, existing.resetAt - now) };
    }

    existing.count += 1;
    return { allowed: true, retryAfterMs: 0 };
  }

  cleanup() {
    const now = Date.now();
    for (const [key, state] of this.buckets) {
      if (now >= state.resetAt) {
        this.buckets.delete(key);
      }
    }
  }

  clearPrefix(prefix: string) {
    for (const key of this.buckets.keys()) {
      if (key.startsWith(prefix)) {
        this.buckets.delete(key);
      }
    }
  }
}

function normalizeIp(value: string): string {
  return value.trim().replace(/^::ffff:/i, '');
}

export function isTrustedProxyAddress(address: string | undefined): boolean {
  if (!address) return false;
  const ip = normalizeIp(address);
  if (ip === '127.0.0.1' || ip === '::1' || ip === 'localhost') return true;
  if (ip.startsWith('10.') || ip.startsWith('192.168.') || ip.startsWith('fc') || ip.startsWith('fd')) return true;
  return /^172\.(1[6-9]|2\d|3[0-1])\./.test(ip);
}

export function getSocketIp(socket: Socket<ClientToServerEvents, ServerToClientEvents>) {
  const peerAddress = socket.handshake.address || 'unknown';
  if (!isTrustedProxyAddress(peerAddress)) {
    return peerAddress;
  }

  const forwardedFor = socket.handshake.headers['x-forwarded-for'];
  if (typeof forwardedFor === 'string' && forwardedFor.length > 0) {
    const clientHop = forwardedFor.split(',')[0]?.trim();
    if (clientHop) return clientHop;
  }

  return peerAddress;
}

export function isValidGameId(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Za-z0-9-]{4,64}$/.test(value);
}

export function isValidPosition(value: unknown): value is Position {
  if (!value || typeof value !== 'object') return false;

  const candidate = value as Position;
  return Number.isInteger(candidate.row)
    && Number.isInteger(candidate.col)
    && candidate.row >= 0
    && candidate.row < 8
    && candidate.col >= 0
    && candidate.col < 8;
}

export function isValidTimeControl(value: unknown): value is TimeControl {
  if (!value || typeof value !== 'object') return false;

  const candidate = value as TimeControl;
  return Number.isInteger(candidate.initial)
    && Number.isInteger(candidate.increment)
    && candidate.initial >= 10
    && candidate.initial <= 7200
    && candidate.increment >= 0
    && candidate.increment <= 60;
}

export function isValidBoolean(value: unknown): value is boolean {
  return typeof value === 'boolean';
}

export function isValidPrivateGameColorPreference(value: unknown): value is PrivateGameColorPreference {
  return value === 'white' || value === 'black' || value === 'random';
}

export function getAllowedCorsOrigins(env: NodeJS.ProcessEnv) {
  const configuredOrigins = [
    env.SITE_URL,
    env.PUBLIC_SITE_URL,
    env.APP_URL,
    env.RENDER_EXTERNAL_URL,
  ]
    .filter((value): value is string => typeof value === 'string' && value.trim().length > 0)
    .map(normalizeOrigin);

  if (env.NODE_ENV !== 'production') {
    configuredOrigins.push(
      'http://localhost:3000',
      'http://127.0.0.1:3000',
      'http://localhost:5173',
      'http://127.0.0.1:5173',
      'http://localhost:5174',
      'http://127.0.0.1:5174',
    );
  }

  return Array.from(new Set(configuredOrigins));
}

export function isAllowedCorsOrigin(origin: string | undefined, allowedOrigins: readonly string[]) {
  if (!origin) return true;
  return allowedOrigins.includes(normalizeOrigin(origin));
}

export function isAllowedWriteOrigin(origin: string | undefined, allowedOrigins: readonly string[]) {
  if (!origin) return false;
  return allowedOrigins.includes(normalizeOrigin(origin));
}

export function requireTrustedWriteOrigin(allowedOrigins: readonly string[]): RequestHandler {
  return (req, res, next) => {
    if (!TRUSTED_WRITE_METHODS.has(req.method)) {
      next();
      return;
    }

    const originHeader = req.get('origin');
    const origin = getNormalizedRequestOrigin(originHeader);

    if (originHeader !== undefined) {
      if (!origin || !allowedOrigins.includes(origin)) {
        res.status(403).json({ error: 'Untrusted origin.' });
        return;
      }

      next();
      return;
    }

    const referer = getNormalizedRequestOrigin(req.get('referer'));
    if (!referer || !allowedOrigins.includes(referer)) {
      res.status(403).json({ error: 'Untrusted origin.' });
      return;
    }

    next();
  };
}
