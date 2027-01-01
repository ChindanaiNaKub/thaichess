import {
  normalizeBrowserAnalysisPerspective,
  parseBrowserEngineAnalysisLines,
  type BrowserPositionAnalysisErrorMessage,
  type WorkerIncomingMessage,
  type WorkerResponse,
} from '../lib/browserEngineAnalysisProtocol';
import type { PositionAnalysisResult } from '@shared/engineAdapter';
import { serializeAnalysisPosition, serializeEngineFen } from '@shared/engineAdapter';
import { analyzeGameWithPositionEngine } from '@shared/analysis';
import {
  ensureEngineWorker,
  getEngineWorker,
  postEngine,
} from './fairyStockfishSession';

function runEngineSearch(
  position: string,
  movetimeMs: number,
  counting?: string | null,
): Promise<PositionAnalysisResult> {
  return new Promise((resolve, reject) => {
    const engineWorker = getEngineWorker();
    if (!engineWorker) {
      reject(new Error('Browser engine is not initialized.'));
      return;
    }

    const lines: string[] = [];
    const timeout = setTimeout(() => {
      postEngine('stop');
    }, Math.max(250, movetimeMs + 700));

    const previousHandler = engineWorker.onmessage;
    engineWorker.onmessage = (event: MessageEvent<string>) => {
      const line = String(event.data).trim();
      if (line) {
        lines.push(line);
      }

      if (!line.startsWith('bestmove ')) return;

      clearTimeout(timeout);
      engineWorker!.onmessage = previousHandler;
      resolve(normalizeBrowserAnalysisPerspective(parseBrowserEngineAnalysisLines(lines), position));
    };

    postEngine('ucinewgame');
    postEngine(`position fen ${serializeEngineFen(position, counting)}`);
    postEngine(`go movetime ${Math.max(50, Math.round(movetimeMs))}`);
  });
}

self.onmessage = async (event: MessageEvent<WorkerIncomingMessage>) => {
  if (event.data.type === 'browser-engine-warmup') {
    await ensureEngineWorker().catch(() => {});
    return;
  }

  if (event.data.type === 'browser-position-analysis-cancel') {
    postEngine('stop');
    return;
  }

  try {
    if (event.data.type === 'browser-position-analysis') {
      await ensureEngineWorker();
      const analysis = await runEngineSearch(event.data.position, event.data.movetimeMs, event.data.counting);
      self.postMessage({ type: 'result', analysis } satisfies WorkerResponse);
      return;
    }

    if (event.data.type === 'browser-game-analysis') {
      await ensureEngineWorker();
      const movetimeMs = event.data.movetimeMs;
      const analysis = await analyzeGameWithPositionEngine(
        event.data.moves,
        async (snapshot) => {
          const serialized = serializeAnalysisPosition(snapshot);
          return runEngineSearch(serialized.position, movetimeMs, serialized.counting);
        },
        (progress) => {
          self.postMessage({ type: 'game-progress', progress } satisfies WorkerResponse);
        },
        {
          label: 'Browser Fairy-Stockfish',
          source: 'local',
          confidence: 'authoritative',
        },
        event.data.rulesProfile,
      );
      self.postMessage({ type: 'game-result', analysis } satisfies WorkerResponse);
      return;
    }
  } catch (error) {
    const response: BrowserPositionAnalysisErrorMessage = {
      type: 'error',
      message: error instanceof Error ? error.message : 'Browser engine analysis failed.',
    };
    self.postMessage(response);
  }
};
