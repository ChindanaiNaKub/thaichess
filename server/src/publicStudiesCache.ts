import type { ListStudiesParams } from './database/studies';
import type { StudySummary } from '../../shared/study';

export const PUBLIC_STUDIES_CACHE_TTL_MS = 45_000;
export const PUBLIC_STUDIES_CACHE_MAX_ENTRIES = 64;
export const PUBLIC_STUDIES_CACHE_CONTROL = 'public, max-age=15, stale-while-revalidate=60';

export interface PublicStudiesListResult {
  items: StudySummary[];
  total: number;
}

interface CacheEntry {
  expiresAt: number;
  value: PublicStudiesListResult;
}

const cache = new Map<string, CacheEntry>();

export function publicStudiesCacheKey(params: ListStudiesParams): string {
  return JSON.stringify({
    query: params.query?.trim() ?? '',
    hot: Boolean(params.hot),
    authorId: params.authorId ?? '',
    limit: params.limit ?? 20,
    offset: params.offset ?? 0,
  });
}

export function getCachedPublicStudies(params: ListStudiesParams, now = Date.now()): PublicStudiesListResult | null {
  const key = publicStudiesCacheKey(params);
  const entry = cache.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= now) {
    cache.delete(key);
    return null;
  }
  cache.delete(key);
  cache.set(key, entry);
  return entry.value;
}

export function setCachedPublicStudies(
  params: ListStudiesParams,
  value: PublicStudiesListResult,
  now = Date.now(),
): void {
  const key = publicStudiesCacheKey(params);
  if (cache.has(key)) cache.delete(key);
  cache.set(key, { expiresAt: now + PUBLIC_STUDIES_CACHE_TTL_MS, value });
  while (cache.size > PUBLIC_STUDIES_CACHE_MAX_ENTRIES) {
    const oldest = cache.keys().next().value;
    if (oldest === undefined) break;
    cache.delete(oldest);
  }
}

export function invalidatePublicStudiesCache(): void {
  cache.clear();
}

export function publicStudiesCacheSize(): number {
  return cache.size;
}
