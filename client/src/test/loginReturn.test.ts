import { describe, expect, it } from 'vitest';
import { buildLoginRoute, readLoginReturnTo } from '../lib/loginReturn';

describe('login return path', () => {
  it('round-trips a safe in-app path', () => {
    const route = '/analysis?mode=quick&position=abc';
    const login = buildLoginRoute(route);
    expect(login.startsWith('/login?returnTo=')).toBe(true);
    expect(readLoginReturnTo(login.split('?')[1] ?? '')).toBe(route);
  });

  it('rejects external and protocol-relative URLs', () => {
    expect(buildLoginRoute('https://evil.example')).toBe('/login');
    expect(buildLoginRoute('//evil.example/x')).toBe('/login');
    expect(readLoginReturnTo('returnTo=https%3A%2F%2Fevil.example')).toBeNull();
  });

  it('falls back to plain login without a return path', () => {
    expect(buildLoginRoute(null)).toBe('/login');
    expect(readLoginReturnTo('')).toBeNull();
  });
});
