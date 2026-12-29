import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getCachedPublicStudies,
  invalidatePublicStudiesCache,
  PUBLIC_STUDIES_CACHE_MAX_ENTRIES,
  PUBLIC_STUDIES_CACHE_TTL_MS,
  publicStudiesCacheSize,
  setCachedPublicStudies,
} from '../publicStudiesCache';

const sample = { items: [], total: 0 };

describe('public studies cache', () => {
  afterEach(() => {
    invalidatePublicStudiesCache();
    vi.useRealTimers();
  });

  it('returns a cached public list until the TTL expires', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));

    setCachedPublicStudies({ limit: 20, offset: 0 }, sample);
    expect(getCachedPublicStudies({ limit: 20, offset: 0 })).toEqual(sample);

    vi.setSystemTime(new Date(Date.now() + PUBLIC_STUDIES_CACHE_TTL_MS + 1));
    expect(getCachedPublicStudies({ limit: 20, offset: 0 })).toBeNull();
  });

  it('keys entries by query params and invalidates every public list', () => {
    setCachedPublicStudies({ query: 'opening', hot: true, limit: 12, offset: 0 }, { items: [], total: 1 });
    setCachedPublicStudies({ limit: 20, offset: 0 }, sample);

    expect(getCachedPublicStudies({ query: 'opening', hot: true, limit: 12, offset: 0 })?.total).toBe(1);
    expect(getCachedPublicStudies({ limit: 20, offset: 0 })).toEqual(sample);

    invalidatePublicStudiesCache();
    expect(getCachedPublicStudies({ query: 'opening', hot: true, limit: 12, offset: 0 })).toBeNull();
    expect(getCachedPublicStudies({ limit: 20, offset: 0 })).toBeNull();
  });

  it('caps the cache size by dropping the oldest entry', () => {
    for (let index = 0; index < PUBLIC_STUDIES_CACHE_MAX_ENTRIES + 3; index += 1) {
      setCachedPublicStudies({ offset: index, limit: 20 }, { items: [], total: index });
    }

    expect(publicStudiesCacheSize()).toBe(PUBLIC_STUDIES_CACHE_MAX_ENTRIES);
    expect(getCachedPublicStudies({ offset: 0, limit: 20 })).toBeNull();
    expect(getCachedPublicStudies({ offset: PUBLIC_STUDIES_CACHE_MAX_ENTRIES + 2, limit: 20 })?.total)
      .toBe(PUBLIC_STUDIES_CACHE_MAX_ENTRIES + 2);
  });
});
