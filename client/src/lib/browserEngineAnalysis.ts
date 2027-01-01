import { serializeAnalysisPosition, type AnalysisPositionSnapshot, type PositionAnalysisResult } from '@shared/engineAdapter';
import { hasBrowserEngineAsset } from './browserEngineAsset';
import {
  loadPositionAnalysisCache,
  persistPositionAnalysisCache,
  readPositionAnalysisResult,
  writePositionAnalysisResult,
} from './positionAnalysisCache';
import type {
  BrowserEngineWarmupMessage,
  BrowserPositionAnalysisCancelMessage,
  BrowserPositionAnalysisMessage,
  WorkerResponse,
} from './browserEngineAnalysisProtocol';

export {
  normalizeBrowserAnalysisPerspective,
  parseBrowserEngineAnalysisLines,
} from './browserEngineAnalysisProtocol';

interface BrowserPositionAnalysisOptions {
  movetimeMs?: number;
  signal?: AbortSignal;
}

const DEFAULT_BROWSER_ANALYSIS_MOVETIME_MS = 700;
// The first request in a page has to load and compile the engine WASM, so the
// timeout must cover engine startup in addition to the search itself.
const BROWSER_ENGINE_STARTUP_TIMEOUT_MS = 20_000;

let analysisWorker: Worker | null = null;
let requestChain: Promise<void> = Promise.resolve();
let warmupStarted = false;

function getAnalysisWorker(): Worker {
  analysisWorker ??= new Worker(
    new URL('../workers/browserEngineAnalysisWorker.ts', import.meta.url),
    { type: 'module' },
  );
  return analysisWorker;
}

export function warmBrowserEngine(): void {
  if (warmupStarted || typeof Worker === 'undefined') return;
  warmupStarted = true;

  void hasBrowserEngineAsset().then((available) => {
    if (!available) {
      warmupStarted = false;
      return;
    }

    getAnalysisWorker().postMessage({ type: 'browser-engine-warmup' } satisfies BrowserEngineWarmupMessage);
  }).catch(() => {
    warmupStarted = false;
  });
}

function resetAnalysisWorker(worker: Worker): void {
  worker.onmessage = null;
  worker.onerror = null;
  worker.terminate();
  if (analysisWorker === worker) {
    analysisWorker = null;
  }
}

function runPositionAnalysis(
  worker: Worker,
  message: BrowserPositionAnalysisMessage,
  movetimeMs: number,
  signal?: AbortSignal,
): Promise<PositionAnalysisResult> {
  return new Promise((resolve, reject) => {
    let settled = false;
    let timeoutId = 0;

    const cleanup = () => {
      window.clearTimeout(timeoutId);
      signal?.removeEventListener('abort', onAbort);
      worker.onmessage = null;
      worker.onerror = null;
    };

    const succeed = (result: PositionAnalysisResult) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(result);
    };

    const fail = (error: unknown) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(error);
    };

    let aborted = false;

    const onAbort = () => {
      // Let the engine finish the stopped search instead of tearing down the
      // warmed worker; the next request reuses the compiled engine.
      aborted = true;
      worker.postMessage({ type: 'browser-position-analysis-cancel' } satisfies BrowserPositionAnalysisCancelMessage);
    };

    if (signal?.aborted) {
      fail(new DOMException('Browser engine analysis aborted.', 'AbortError'));
      return;
    }

    signal?.addEventListener('abort', onAbort, { once: true });

    timeoutId = window.setTimeout(() => {
      resetAnalysisWorker(worker);
      fail(new Error('Browser engine analysis timed out.'));
    }, movetimeMs + BROWSER_ENGINE_STARTUP_TIMEOUT_MS);

    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      if (event.data.type === 'result') {
        if (aborted) {
          fail(new DOMException('Browser engine analysis aborted.', 'AbortError'));
          return;
        }
        succeed(event.data.analysis);
        return;
      }

      if (event.data.type === 'error') {
        fail(new Error(aborted ? 'Browser engine analysis aborted.' : event.data.message));
        return;
      }

      fail(new Error('Unexpected browser engine analysis response.'));
    };

    worker.onerror = () => {
      resetAnalysisWorker(worker);
      fail(new Error('Browser engine analysis worker failed.'));
    };

    worker.postMessage(message);
  });
}

export async function requestBrowserPositionAnalysis(
  snapshot: AnalysisPositionSnapshot,
  options: BrowserPositionAnalysisOptions = {},
): Promise<PositionAnalysisResult> {
  const movetimeMs = options.movetimeMs ?? DEFAULT_BROWSER_ANALYSIS_MOVETIME_MS;
  await loadPositionAnalysisCache();
  const cached = options.signal?.aborted ? null : readPositionAnalysisResult(snapshot, movetimeMs);
  if (cached) return cached;

  if (!(await hasBrowserEngineAsset())) {
    throw new Error('Browser engine asset is unavailable.');
  }
  const serialized = serializeAnalysisPosition(snapshot);
  const message: BrowserPositionAnalysisMessage = {
    type: 'browser-position-analysis',
    position: serialized.position,
    counting: serialized.counting,
    movetimeMs,
  };

  const run = requestChain.then(() => {
    if (options.signal?.aborted) {
      throw new DOMException('Browser engine analysis aborted.', 'AbortError');
    }

    return runPositionAnalysis(getAnalysisWorker(), message, movetimeMs, options.signal);
  });

  requestChain = run.then(() => undefined, () => undefined);
  const result = await run;
  writePositionAnalysisResult(snapshot, movetimeMs, result);
  void persistPositionAnalysisCache();
  return result;
}
