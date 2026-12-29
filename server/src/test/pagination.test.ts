import { describe, expect, it } from 'vitest';
import { normalizeLimitParam, normalizePageParam } from '../pagination';

describe('pagination helpers', () => {
  it('defaults invalid page values to zero', () => {
    expect(normalizePageParam(undefined)).toBe(0);
    expect(normalizePageParam('')).toBe(0);
    expect(normalizePageParam('abc')).toBe(0);
    expect(normalizePageParam('-3')).toBe(0);
    expect(normalizePageParam(['2', '9'])).toBe(2);
  });

  it('clamps oversized page values', () => {
    expect(normalizePageParam('99999')).toBe(1000);
    expect(normalizePageParam('7')).toBe(7);
  });

  it('defaults, clamps, and rejects non-positive limits', () => {
    expect(normalizeLimitParam(undefined)).toBe(20);
    expect(normalizeLimitParam('0')).toBe(20);
    expect(normalizeLimitParam('-10')).toBe(20);
    expect(normalizeLimitParam('500')).toBe(50);
    expect(normalizeLimitParam('35')).toBe(35);
  });
});
