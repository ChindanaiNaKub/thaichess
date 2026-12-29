import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  SocketRateLimiter,
  getAllowedCorsOrigins,
  getSocketIp,
  isAllowedCorsOrigin,
  isAllowedWriteOrigin,
  isTrustedProxyAddress,
  isValidBoolean,
  isValidGameId,
  isValidPosition,
  isValidPrivateGameColorPreference,
  isValidTimeControl,
} from '../security';

afterEach(() => {
  vi.useRealTimers();
});

describe('SocketRateLimiter lifecycle', () => {
  it('allows up to the limit and reports retry-after when blocked', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-28T00:00:00Z'));
    const limiter = new SocketRateLimiter();
    const rule = { windowMs: 1000, max: 2 };

    expect(limiter.allow('key', rule).allowed).toBe(true);
    expect(limiter.allow('key', rule).allowed).toBe(true);
    const blocked = limiter.allow('key', rule);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterMs).toBe(1000);

    vi.advanceTimersByTime(1000);
    expect(limiter.allow('key', rule).allowed).toBe(true);
  });

  it('cleans expired buckets and clears prefixes', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-28T00:00:00Z'));
    const limiter = new SocketRateLimiter();
    const rule = { windowMs: 1000, max: 5 };
    limiter.allow('socket:a', rule);
    limiter.allow('ip:b', rule);

    limiter.clearPrefix('socket:');
    expect(limiter.allow('socket:a', rule).allowed).toBe(true);

    vi.advanceTimersByTime(1000);
    limiter.cleanup();
    expect(limiter.allow('ip:b', rule).allowed).toBe(true);
  });
});

describe('payload validators', () => {
  it('accepts and rejects game ids on boundaries', () => {
    expect(isValidGameId('game-1234')).toBe(true);
    expect(isValidGameId('abc')).toBe(false);
    expect(isValidGameId('bad id')).toBe(false);
    expect(isValidGameId('a'.repeat(65))).toBe(false);
  });

  it('validates positions, time controls, and flags', () => {
    expect(isValidPosition({ row: 0, col: 7 })).toBe(true);
    expect(isValidPosition({ row: 8, col: 0 })).toBe(false);
    expect(isValidPosition({ row: 1.5, col: 0 })).toBe(false);
    expect(isValidTimeControl({ initial: 10, increment: 0 })).toBe(true);
    expect(isValidTimeControl({ initial: 9, increment: 0 })).toBe(false);
    expect(isValidBoolean(true)).toBe(true);
    expect(isValidBoolean('true')).toBe(false);
    expect(isValidPrivateGameColorPreference('random')).toBe(true);
    expect(isValidPrivateGameColorPreference('green')).toBe(false);
  });
});

describe('proxy and origin helpers', () => {
  it('recognizes private proxy ranges', () => {
    expect(isTrustedProxyAddress('127.0.0.1')).toBe(true);
    expect(isTrustedProxyAddress('::1')).toBe(true);
    expect(isTrustedProxyAddress('10.1.2.3')).toBe(true);
    expect(isTrustedProxyAddress('172.20.0.1')).toBe(true);
    expect(isTrustedProxyAddress('192.168.1.10')).toBe(true);
    expect(isTrustedProxyAddress('8.8.8.8')).toBe(false);
    expect(isTrustedProxyAddress(undefined)).toBe(false);
  });

  it('only trusts X-Forwarded-For from trusted proxy peers', () => {
    const trusted = {
      handshake: { address: '10.0.0.2', headers: { 'x-forwarded-for': '203.0.113.9, 10.0.0.2' } },
    };
    const untrusted = {
      handshake: { address: '203.0.113.5', headers: { 'x-forwarded-for': '1.2.3.4' } },
    };
    expect(getSocketIp(trusted as never)).toBe('203.0.113.9');
    expect(getSocketIp(untrusted as never)).toBe('203.0.113.5');
  });

  it('builds a deduplicated production CORS allowlist and matches normalized origins', () => {
    const origins = getAllowedCorsOrigins({
      NODE_ENV: 'production',
      SITE_URL: 'https://thaichess.dev/',
      PUBLIC_SITE_URL: 'https://thaichess.dev',
    });
    expect(origins).toEqual(['https://thaichess.dev']);
    expect(isAllowedCorsOrigin('https://thaichess.dev/', origins)).toBe(true);
    expect(isAllowedCorsOrigin(undefined, origins)).toBe(true);
    expect(isAllowedCorsOrigin('https://evil.example', origins)).toBe(false);
    expect(isAllowedWriteOrigin(undefined, origins)).toBe(false);
  });
});
