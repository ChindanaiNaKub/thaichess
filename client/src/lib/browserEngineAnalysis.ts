import { serializeAnalysisPosition, type AnalysisPositionSnapshot, type PositionAnalysisResult } from '@shared/engineAdapter';
import { hasBrowserEngineAsset } from './browserEngineAsset';
import type { WorkerResponse } from './browserEngineAnalysisProtocol';

export { parseBrowserEngineAnalysisLines } from './browserEngineAnalysisProtocol';

interface BrowserPositionAnalysisOptions {
  movetimeMs?: number;
  signal?: AbortSignal;
}

const DEFAULT_BROWSER_ANALYSIS_MOVETIME_MS = 700;

export async function requestBrowserPositionAnalysis(
  snapshot: AnalysisPositionSnapshot,
  options: BrowserPositionAnalysisOptions = {},
): Promise<PositionAnalysisResult> {
  if (!(await hasBrowserEngineAsset())) {
    throw new Error('Browser engine asset is unavailable.');
  }

  const serialized = serializeAnalysisPosition(snapshot);
  const movetimeMs = options.movetimeMs ?? DEFAULT_BROWSER_ANALYSIS_MOVETIME_MS;

  return await new Promise((resolve, reject) => {
    const worker = new Worker(new URL('../workers/browserEngineAnalysisWorker.ts', import.meta.url), { type: 'module' });
    const timeout = window.setTimeout(() => {
      cleanup();
      reject(new Error('Browser engine analysis timed out.'));
    }, Math.max(1000, movetimeMs + 1200));

    const cleanup = () => {
      window.clearTimeout(timeout);
      options.signal?.removeEventListener('abort', abort);
      worker.onmessage = null;
      worker.onerror = null;
      worker.terminate();
    };

    const abort = () => {
      cleanup();
      reject(new DOMException('Browser engine analysis aborted.', 'AbortError'));
    };

    if (options.signal?.aborted) {
      abort();
      return;
    }

    options.signal?.addEventListener('abort', abort, { once: true });

    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      cleanup();

      if (event.data.type === 'result') {
        resolve(event.data.analysis);
        return;
      }

      if (event.data.type === 'error') {
        reject(new Error(event.data.message));
        return;
      }

      reject(new Error('Unexpected browser engine analysis response.'));
    };

    worker.onerror = () => {
      cleanup();
      reject(new Error('Browser engine analysis worker failed.'));
    };

    worker.postMessage({
      type: 'browser-position-analysis',
      position: serialized.position,
      movetimeMs,
    });
  });
}
