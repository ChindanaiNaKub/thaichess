import type { GameAnalysis, GameAnalysisRequest } from '@shared/analysis';
import type { MakrukRulesProfile, Move } from '@shared/types';
import {
  serializeAnalysisPosition,
  type AnalysisPositionSnapshot,
  type AnalysisSource,
  type BotMoveResult,
  type PositionAnalysisResult,
} from '@shared/engineAdapter';

export interface InlineAnalysisPayload {
  source: AnalysisSource;
  moves: Move[];
  result?: string;
  reason?: string;
  rulesProfile?: MakrukRulesProfile;
}

const INLINE_ANALYSIS_STORAGE_PREFIX = 'inline-analysis:';

async function readApiError(response: Response, fallback: string): Promise<string> {
  const data = await response.json().catch(() => ({})) as { error?: unknown };
  if (typeof data.error === 'string' && data.error.trim()) {
    return data.error;
  }
  return fallback;
}

function canUseSessionStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.sessionStorage !== 'undefined';
}

function createInlineAnalysisStorageKey(): string {
  const id = globalThis.crypto?.randomUUID?.()
    ?? `${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  return `${INLINE_ANALYSIS_STORAGE_PREFIX}${id}`;
}

export function readInlineAnalysisPayload(storageKey: string): InlineAnalysisPayload | null {
  if (!canUseSessionStorage()) return null;

  try {
    const raw = window.sessionStorage.getItem(storageKey);
    if (!raw) return null;
    return JSON.parse(raw) as InlineAnalysisPayload;
  } catch {
    return null;
  }
}

export function writeInlineAnalysisPayload(payload: InlineAnalysisPayload): string | null {
  if (!canUseSessionStorage()) return null;

  const storageKey = createInlineAnalysisStorageKey();

  try {
    window.sessionStorage.setItem(storageKey, JSON.stringify(payload));
    return storageKey;
  } catch {
    return null;
  }
}

export async function requestGameAnalysis({ analysisId, moves, depth, movetimeMs, rulesProfile }: GameAnalysisRequest): Promise<GameAnalysis> {
  const response = await fetch('/api/analysis/game', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ analysisId, moves, depth, movetimeMs, rulesProfile }),
  });

  if (!response.ok) {
    throw new Error(await readApiError(response, 'Analysis request failed'));
  }

  const data = await response.json() as { analysis: GameAnalysis };
  return data.analysis;
}

export async function requestPositionAnalysis(
  snapshot: AnalysisPositionSnapshot,
  options?: { depth?: number; movetimeMs?: number; nodes?: number; multipv?: number; signal?: AbortSignal },
): Promise<PositionAnalysisResult> {
  const serialized = serializeAnalysisPosition(snapshot);
  const response = await fetch('/api/analysis/position', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: options?.signal,
    body: JSON.stringify({
      position: serialized.position,
      counting: serialized.counting,
      depth: options?.depth,
      movetimeMs: options?.movetimeMs,
      nodes: options?.nodes,
      multipv: options?.multipv,
    }),
  });

  if (!response.ok) {
    if (response.status === 429) {
      throw new Error(await readApiError(response, '429 Too Many Requests: Analysis rate limit exceeded. Please wait a moment.'));
    }
    if (response.status === 401) {
      throw new Error(await readApiError(response, 'Sign in to use engine analysis.'));
    }
    if (response.status === 503) {
      throw new Error(await readApiError(response, '503 Service Unavailable: Analysis engine is temporarily unavailable.'));
    }
    if (response.status >= 500) {
      throw new Error(await readApiError(response, `Server error (${response.status}): Position analysis request failed`));
    }
    throw new Error(await readApiError(response, `Position analysis request failed (${response.status})`));
  }

  return await response.json() as PositionAnalysisResult;
}

export async function requestBotMove(
  state: AnalysisPositionSnapshot,
  level: number,
  options?: { signal?: AbortSignal; botId?: string },
): Promise<BotMoveResult> {
  const serialized = serializeAnalysisPosition({
    board: state.board,
    turn: state.turn,
    counting: state.counting,
  });

  const { ensureGuestCredentials, getGuestAuthHeaders } = await import('./guestCredentials');
  await ensureGuestCredentials().catch(() => null);
  const response = await fetch('/api/bot/move', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...getGuestAuthHeaders() },
    signal: options?.signal,
    body: JSON.stringify({
      position: serialized.position,
      counting: serialized.counting,
      level,
      botId: options?.botId,
    }),
  });

  if (!response.ok) {
    throw new Error('Bot move request failed');
  }

  return await response.json() as BotMoveResult;
}

export function buildInlineAnalysisRoute(payload: InlineAnalysisPayload): string {
  const params = new URLSearchParams();
  params.set('source', payload.source);
  // The move list lives in the URL so refresh, back/forward, login round-trips
  // and shared links keep the line instead of depending on sessionStorage.
  params.set('moves', JSON.stringify(payload.moves));
  if (payload.result) params.set('result', payload.result);
  if (payload.reason) params.set('reason', payload.reason);
  if (payload.rulesProfile) params.set('rules', payload.rulesProfile);
  return `/analysis/${payload.source}?${params.toString()}`;
}

export function buildEditorAnalysisRoute(snapshot?: AnalysisPositionSnapshot): string {
  return buildPositionAnalysisRoute('editor', snapshot);
}

export function buildQuickAnalysisRoute(snapshot?: AnalysisPositionSnapshot): string {
  return buildPositionAnalysisRoute('quick', snapshot);
}

function buildPositionAnalysisRoute(mode: 'editor' | 'quick', snapshot?: AnalysisPositionSnapshot): string {
  const params = new URLSearchParams();
  params.set('mode', mode);

  if (snapshot) {
    const serialized = serializeAnalysisPosition(snapshot);
    params.set('position', serialized.position);
    if (serialized.counting) params.set('counting', serialized.counting);
  }

  return `/analysis?${params.toString()}`;
}
