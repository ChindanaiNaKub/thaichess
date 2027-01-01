import type { GameAnalysis } from '@shared/analysis';
import type { MakrukRulesProfile, Move } from '@shared/types';
import {
  DEFAULT_BULK_REVIEW_MOVETIME_MS,
  getSharedGameReviewCacheKey,
} from '@shared/gameAnalysisCache';

export const ANALYSIS_CACHE_VERSION = 12;
export const DEFAULT_GAME_ANALYSIS_MOVETIME_MS = DEFAULT_BULK_REVIEW_MOVETIME_MS;

const LRU_INDEX_KEY = `analysis-cache-lru:${ANALYSIS_CACHE_VERSION}`;
const MAX_PERSISTENT_GAMES = 12;

function serializeMove(move: Move): string {
  return [
    move.from.row,
    move.from.col,
    move.to.row,
    move.to.col,
    move.promotion ?? '',
    move.promoted ? '1' : '0',
  ].join('');
}

function hashText(text: string): string {
  let hash = 0;

  for (let index = 0; index < text.length; index += 1) {
    hash = ((hash << 5) - hash + text.charCodeAt(index)) | 0;
  }

  return Math.abs(hash).toString(36);
}

function buildFallbackAnalysisId(moves: Move[]): string {
  return `moves-${moves.length}-${hashText(moves.map(serializeMove).join('|'))}`;
}

export function getGameAnalysisCacheKey(params: {
  analysisId?: string | null;
  moves: Move[];
  movetimeMs: number;
  rulesProfile?: MakrukRulesProfile;
}): string {
  const normalizedId = params.analysisId?.trim() || buildFallbackAnalysisId(params.moves);
  return `analysis-cache:${ANALYSIS_CACHE_VERSION}:${normalizedId}:${params.rulesProfile ?? 'legacy-playok'}:${params.movetimeMs}:${params.moves.length}`;
}

/** Content-addressed key shared across game IDs and compatible with server shared cache. */
export function getContentGameAnalysisCacheKey(params: {
  moves: Move[];
  movetimeMs: number;
  rulesProfile?: MakrukRulesProfile;
}): string {
  // Local cache also keys by search budget so explicit callers at different budgets stay separate.
  return `${getSharedGameReviewCacheKey({ moves: params.moves, rulesProfile: params.rulesProfile })}:${params.movetimeMs}`;
}

function getStorage(kind: 'local' | 'session'): Storage | null {
  try {
    if (typeof globalThis === 'undefined') return null;
    return kind === 'local' ? globalThis.localStorage : globalThis.sessionStorage;
  } catch {
    return null;
  }
}

function readLruIndex(storage: Storage): string[] {
  try {
    const raw = storage.getItem(LRU_INDEX_KEY);
    const parsed = raw ? JSON.parse(raw) as unknown : [];
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

function pruneInMemoryOrStorage(storage: Storage): void {
  const keys: string[] = [];
  try {
    for (let i = 0; i < storage.length; i += 1) {
      const key = storage.key(i);
      if (key?.startsWith(`analysis-cache:${ANALYSIS_CACHE_VERSION}:`) || key?.startsWith('game-review:v1:')) {
        keys.push(key);
      }
    }
  } catch {
    return;
  }

  if (keys.length < MAX_PERSISTENT_GAMES) return;
  for (const key of keys.slice(0, Math.max(1, keys.length - MAX_PERSISTENT_GAMES + 1))) {
    try {
      storage.removeItem(key);
    } catch {
      // Ignore individual removal failures.
    }
  }
}

export function readCachedGameAnalysis(cacheKey: string): GameAnalysis | null {
  let sessionRaw: string | null = null;
  try {
    sessionRaw = getStorage('session')?.getItem(cacheKey) ?? null;
  } catch {
    sessionRaw = null;
  }
  if (sessionRaw !== null) {
    try {
      return JSON.parse(sessionRaw) as GameAnalysis;
    } catch {
      return null;
    }
  }

  let localStorageInstance: Storage | null = null;
  let localRaw: string | null = null;
  try {
    localStorageInstance = getStorage('local');
    localRaw = localStorageInstance?.getItem(cacheKey) ?? null;
  } catch {
    return null;
  }
  if (localRaw === null || !localStorageInstance) return null;

  try {
    const parsed = JSON.parse(localRaw) as GameAnalysis;
    try {
      getStorage('session')?.setItem(cacheKey, localRaw);
    } catch {
      // Session copy is optional.
    }
    return parsed;
  } catch {
    return null;
  }
}

export function writeCachedGameAnalysis(cacheKey: string, analysis: GameAnalysis): void {
  let json: string;
  try {
    json = JSON.stringify(analysis);
  } catch {
    return;
  }

  const sessionStorageInstance = getStorage('session');
  if (sessionStorageInstance) {
    try {
      sessionStorageInstance.setItem(cacheKey, json);
    } catch {
      // Session quota is best-effort.
    }
  }

  const localStorageInstance = getStorage('local');
  if (!localStorageInstance) return;

  try {
    const order = readLruIndex(localStorageInstance).filter((key) => key !== cacheKey);
    order.push(cacheKey);

    while (order.length > MAX_PERSISTENT_GAMES) {
      const oldest = order.shift();
      if (!oldest) break;
      localStorageInstance.removeItem(oldest);
    }

    localStorageInstance.setItem(cacheKey, json);
    localStorageInstance.setItem(LRU_INDEX_KEY, JSON.stringify(order));
  } catch {
    pruneInMemoryOrStorage(localStorageInstance);
  }
}
