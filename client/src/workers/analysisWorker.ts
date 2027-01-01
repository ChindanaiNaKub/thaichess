import type { AnalysisProgress, GameAnalysis, GameAnalysisRequest } from '@shared/analysis';
import { isGameAnalysisForMoves } from '@shared/gameAnalysisCache';
import {
  DEFAULT_GAME_ANALYSIS_MOVETIME_MS,
  getContentGameAnalysisCacheKey,
  writeCachedGameAnalysis,
} from '../lib/analysisCache';
import { analyzeGameInBrowserPool, type BrowserPoolAnalysisResult } from '../lib/browserAnalysisPool';

interface AnalyzeMessage extends GameAnalysisRequest {
  type: 'analyze';
}

interface ProgressMessage {
  type: 'progress';
  progress: AnalysisProgress;
}

interface ResultMessage {
  type: 'result';
  analysis: GameAnalysis;
}

interface ErrorMessage {
  type: 'error';
  message: string;
}

type WorkerResponse = ProgressMessage | ResultMessage | ErrorMessage;

const SERVER_LOOKUP_TIMEOUT_MS = 2500;

function sanitizeMoveForPayload(move: BrowserPoolAnalysisResult['moves'][number]) {
  return {
    from: { row: move.from.row, col: move.from.col },
    to: { row: move.to.row, col: move.to.col },
    ...(move.promotion ? { promotion: move.promotion } : {}),
    ...(move.promoted ? { promoted: true } : {}),
  };
}

async function requestSharedServerGameAnalysis(
  payload: AnalyzeMessage,
  movetimeMs: number,
): Promise<GameAnalysis | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), SERVER_LOOKUP_TIMEOUT_MS);

  try {
    const response = await fetch('/api/analysis/game/cache/lookup', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        analysisId: payload.analysisId ?? null,
        moves: payload.moves.map(sanitizeMoveForPayload),
        rulesProfile: payload.rulesProfile,
        movetimeMs,
      }),
    });

    if (!response.ok) return null;
    const data = await response.json().catch(() => null) as { analysis?: GameAnalysis | null } | null;
    const analysis = data?.analysis ?? null;
    if (!isGameAnalysisForMoves(analysis, payload.moves)) return null;
    return analysis;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function saveSharedServerGameAnalysis(
  basePayload: AnalyzeMessage,
  movetimeMs: number,
  bundle: BrowserPoolAnalysisResult,
): void {
  const positions = bundle.positions.map((position) => ({
    evaluation: position.evaluation,
    mate: position.mate ?? null,
    bestMove: position.bestMove ?? null,
    principalVariation: Array.isArray(position.principalVariation) ? position.principalVariation.slice(0, 10) : [],
    stats: position.stats ?? { source: 'local' },
  }));

  void fetch('/api/analysis/game/cache', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    keepalive: true,
    body: JSON.stringify({
      analysisId: basePayload.analysisId ?? null,
      rulesProfile: basePayload.rulesProfile,
      movetimeMs,
      moves: bundle.moves.map(sanitizeMoveForPayload),
      positions,
    }),
  }).catch(() => {});
}

async function requestGameAnalysisStream(payload: AnalyzeMessage): Promise<GameAnalysis> {
  const response = await fetch('/api/analysis/game/stream', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      analysisId: payload.analysisId,
      rulesProfile: payload.rulesProfile,
      moves: payload.moves,
      depth: payload.depth,
      movetimeMs: payload.movetimeMs,
    }),
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({})) as { error?: unknown };
    throw new Error(typeof data.error === 'string' ? data.error : 'Streamed analysis request failed');
  }

  if (!response.body) {
    throw new Error('Streamed analysis request failed');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let finalAnalysis: GameAnalysis | null = null;

  const handleEvent = (eventName: string, data: string) => {
    if (eventName === 'progress') {
      const parsed = JSON.parse(data) as { progress: AnalysisProgress };
      const message: ProgressMessage = { type: 'progress', progress: parsed.progress };
      self.postMessage(message);
      return;
    }

    if (eventName === 'result') {
      const parsed = JSON.parse(data) as { analysis: GameAnalysis };
      finalAnalysis = parsed.analysis;
      return;
    }

    if (eventName === 'error') {
      const parsed = JSON.parse(data) as { message?: string };
      throw new Error(parsed.message || 'Analysis failed');
    }
  };

  while (true) {
    const { value, done } = await reader.read();
    buffer += decoder.decode(value, { stream: !done });

    let separatorIndex = buffer.indexOf('\n\n');
    while (separatorIndex !== -1) {
      const rawEvent = buffer.slice(0, separatorIndex);
      buffer = buffer.slice(separatorIndex + 2);

      const lines = rawEvent.split('\n');
      const eventName = lines.find(line => line.startsWith('event:'))?.slice(6).trim() || 'message';
      const dataParts: string[] = [];
      for (const line of lines) {
        if (line.startsWith('data:')) {
          dataParts.push(line.slice(5).trim());
        }
      }
      const data = dataParts.join('\n');

      if (data) {
        handleEvent(eventName, data);
      }

      separatorIndex = buffer.indexOf('\n\n');
    }

    if (done) break;
  }

  if (!finalAnalysis) {
    throw new Error('Analysis stream ended without a result');
  }

  return finalAnalysis;
}

self.onmessage = async (event: MessageEvent<AnalyzeMessage>) => {
  if (event.data.type !== 'analyze') return;
  const payload = event.data;
  const movetimeMs = payload.movetimeMs ?? DEFAULT_GAME_ANALYSIS_MOVETIME_MS;
  const rulesProfile = payload.rulesProfile ?? 'legacy-playok';
  const localCacheKey = getContentGameAnalysisCacheKey({
    moves: payload.moves,
    movetimeMs,
    rulesProfile,
  });
  let finalAnalysis: GameAnalysis | null = null;

  try {
    const sharedHit = await requestSharedServerGameAnalysis(payload, movetimeMs);
    if (sharedHit) {
      finalAnalysis = sharedHit;
      writeCachedGameAnalysis(localCacheKey, sharedHit);
      self.postMessage({ type: 'result', analysis: sharedHit } satisfies ResultMessage);
      return;
    }

    try {
      const bundle = await analyzeGameInBrowserPool({
        moves: payload.moves,
        rulesProfile,
        movetimeMs,
        onProgress: (progress) => {
          self.postMessage({ type: 'progress', progress } satisfies ProgressMessage);
        },
      });
      finalAnalysis = bundle.analysis;
      writeCachedGameAnalysis(localCacheKey, bundle.analysis);
      self.postMessage({ type: 'result', analysis: bundle.analysis } satisfies ResultMessage);
      saveSharedServerGameAnalysis(payload, movetimeMs, bundle);
      return;
    } catch {
      try {
        finalAnalysis = await requestGameAnalysisStream(payload);
      } catch {
        const { requestGameAnalysis } = await import('../lib/analysis');
        finalAnalysis = await requestGameAnalysis({
          analysisId: payload.analysisId,
          moves: payload.moves,
          depth: payload.depth,
          movetimeMs: payload.movetimeMs,
          rulesProfile: payload.rulesProfile,
        });
      }
    }

    if (finalAnalysis) {
      writeCachedGameAnalysis(localCacheKey, finalAnalysis);
    }
    self.postMessage({ type: 'result', analysis: finalAnalysis } satisfies ResultMessage);
  } catch (error) {
    const message: ErrorMessage = {
      type: 'error',
      message: error instanceof Error ? error.message : 'Analysis failed',
    };
    self.postMessage(message);
  }
};

export type { WorkerResponse };
