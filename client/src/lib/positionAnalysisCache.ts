import { analysisPositionHash, type AnalysisPositionSnapshot, type PositionAnalysisResult } from '@shared/engineAdapter';

const DB_NAME = 'thaichess-analysis-cache';
const DB_VERSION = 1;
const STORE_NAME = 'positions';
const SAVED_AT_INDEX = 'savedAt';
const MAX_MEMORY_POSITIONS = 4000;
const MAX_PERSISTED_POSITIONS = 3000;
const MAX_PV_PLIES = 12;
const POSITION_CACHE_KEY_PREFIX = 'review-position:v2:';

function positionCacheStorageKey(snapshot: AnalysisPositionSnapshot): string {
  const hash = analysisPositionHash(snapshot);
  return `${POSITION_CACHE_KEY_PREFIX}:${hash}`;
}

interface CachedPositionEntry {
  movetimeMs: number;
  result: PositionAnalysisResult;
}

interface StoredPositionEntry extends CachedPositionEntry {
  key: string;
  savedAt: number;
}

const memory = new Map<string, CachedPositionEntry>();
let loadPromise: Promise<void> | null = null;
let databasePromise: Promise<IDBDatabase | null> | null = null;
const pendingWrites = new Map<string, StoredPositionEntry>();

function openDatabase(): Promise<IDBDatabase | null> {
  if (databasePromise) return databasePromise;
  databasePromise = new Promise<IDBDatabase | null>((resolve) => {
    try {
      if (typeof indexedDB === 'undefined') {
        resolve(null);
        return;
      }

      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'key' });
          store.createIndex(SAVED_AT_INDEX, SAVED_AT_INDEX, { unique: false });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => { databasePromise = null; resolve(null); };
      request.onblocked = () => { databasePromise = null; resolve(null); };
    } catch {
      databasePromise = null;
      resolve(null);
    }
  });
  return databasePromise;
}

/** Idempotent per context; hydrate from cache so worker and main thread share saved positions. */
export function loadPositionAnalysisCache(): Promise<void> {
  if (loadPromise) return loadPromise;

  loadPromise = (async () => {
    const db = await openDatabase();
    if (!db) return;

    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const request = tx.objectStore(STORE_NAME).getAll();
        request.onsuccess = () => {
          const rows = Array.isArray(request.result) ? request.result as StoredPositionEntry[] : [];
          rows.sort((a, b) => (a.savedAt ?? 0) - (b.savedAt ?? 0));
          for (const row of rows) {
            if (!row || typeof row.key !== 'string' || typeof row.movetimeMs !== 'number') continue;
            if (!row.key.startsWith(POSITION_CACHE_KEY_PREFIX)) continue;
            if (!row.result || typeof row.result.evaluation !== 'number') continue;
            memory.set(row.key, { movetimeMs: row.movetimeMs, result: row.result });
          }
          while (memory.size > MAX_MEMORY_POSITIONS) {
            const oldest = memory.keys().next().value;
            if (oldest === undefined) break;
            memory.delete(oldest);
          }
          resolve();
        };
        request.onerror = () => resolve();
        tx.onabort = () => resolve();
      } catch {
        resolve();
      }
    });
  })();

  return loadPromise;
}

/**
 * A cached search with equal or higher budget satisfies faster requests.
 * Requires loadPositionAnalysisCache() to have been awaited for cross-context data.
 */
export function readPositionAnalysisResult(
  snapshot: AnalysisPositionSnapshot,
  movetimeMs: number,
): PositionAnalysisResult | null {
  const key = positionCacheStorageKey(snapshot);
  const entry = memory.get(key);
  if (!entry || entry.movetimeMs < movetimeMs) return null;

  memory.delete(key);
  memory.set(key, entry);
  return entry.result;
}

export function writePositionAnalysisResult(
  snapshot: AnalysisPositionSnapshot,
  movetimeMs: number,
  result: PositionAnalysisResult,
): void {
  const key = positionCacheStorageKey(snapshot);
  const existing = memory.get(key);
  if (existing && existing.movetimeMs > movetimeMs) return;

  const compactResult: PositionAnalysisResult = {
    evaluation: result.evaluation,
    mate: result.mate ?? null,
    bestMove: result.bestMove ?? null,
    principalVariation: Array.isArray(result.principalVariation)
      ? result.principalVariation.slice(0, MAX_PV_PLIES)
      : [],
    stats: result.stats ?? { source: 'local' },
  };

  const now = Date.now();
  memory.delete(key);
  memory.set(key, { movetimeMs, result: compactResult });

  while (memory.size > MAX_MEMORY_POSITIONS) {
    const oldestKey = memory.keys().next().value;
    if (oldestKey === undefined) break;
    memory.delete(oldestKey);
  }

  pendingWrites.set(key, { key, movetimeMs, result: compactResult, savedAt: now });
}

export async function persistPositionAnalysisCache(): Promise<void> {
  const batch = Array.from(pendingWrites.values());
  pendingWrites.clear();
  if (batch.length === 0) return;

  // Ensure stale budget positions from a context without cache loaded don't clobber newer IDB rows.
  await loadPositionAnalysisCache();
  const db = await openDatabase();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);

      for (const item of batch) {
        const existingReq = store.get(item.key);
        existingReq.onsuccess = () => {
          const existing = existingReq.result as StoredPositionEntry | undefined;
          if (!existing || typeof existing.movetimeMs !== 'number' || item.movetimeMs >= existing.movetimeMs) {
            store.put(item);
          }
        };
      }

      // Enforce max stored positions by dropping the oldest entries once over budget.
      const countReq = store.count();
      countReq.onsuccess = () => {
        const total = Number(countReq.result ?? 0);
        if (total <= MAX_PERSISTED_POSITIONS) return;
        let remaining = total - MAX_PERSISTED_POSITIONS;
        const cursorReq = store.index(SAVED_AT_INDEX).openCursor();
        cursorReq.onsuccess = () => {
          const cursor = cursorReq.result;
          if (!cursor || remaining <= 0) return;
          cursor.delete();
          remaining -= 1;
          cursor.continue();
        };
      };

      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function clearPositionAnalysisCache(): Promise<void> {
  memory.clear();
  pendingWrites.clear();
  loadPromise = null;

  const db = await openDatabase();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch {
      resolve();
    }
  });
}
