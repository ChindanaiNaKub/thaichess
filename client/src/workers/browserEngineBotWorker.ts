import { normalizeEngineFen, serializeAnalysisPosition, uciToMove } from '@shared/engineAdapter';
import type { AnalysisPositionSnapshot } from '@shared/engineAdapter';
import {
  ensureEngineWorker,
  getEngineWorker,
  postEngine,
} from './fairyStockfishSession';

interface BrowserEngineBotMoveMessage {
  type: 'browser-engine-bot-move';
  state: AnalysisPositionSnapshot;
  movetimeMs: number;
  skillLevel: number;
}

interface BrowserEngineBotResultMessage {
  type: 'result';
  move: { from: { row: number; col: number }; to: { row: number; col: number } } | null;
  depth?: number;
  nodes?: number;
}

interface BrowserEngineBotErrorMessage {
  type: 'error';
  message: string;
}

type WorkerResponse = BrowserEngineBotResultMessage | BrowserEngineBotErrorMessage;

function runEngineSearch(
  position: string,
  movetimeMs: number,
  skillLevel: number,
): Promise<BrowserEngineBotResultMessage> {
  return new Promise((resolve, reject) => {
    const engineWorker = getEngineWorker();
    if (!engineWorker) {
      reject(new Error('Browser engine is not initialized.'));
      return;
    }

    let depth: number | undefined;
    let nodes: number | undefined;
    const timeout = setTimeout(() => {
      postEngine('stop');
    }, Math.max(250, movetimeMs + 700));

    const previousHandler = engineWorker.onmessage;
    engineWorker.onmessage = (event: MessageEvent<string>) => {
      const line = String(event.data).trim();

      if (line.startsWith('info ')) {
        const depthMatch = line.match(/\bdepth\s+(\d+)/);
        const nodesMatch = line.match(/\bnodes\s+(\d+)/);
        if (depthMatch) depth = Number.parseInt(depthMatch[1], 10);
        if (nodesMatch) nodes = Number.parseInt(nodesMatch[1], 10);
      }

      if (!line.startsWith('bestmove ')) return;

      clearTimeout(timeout);
      engineWorker!.onmessage = previousHandler;
      const bestMove = line.split(/\s+/)[1];
      const move = bestMove && bestMove !== '(none)' ? uciToMove(bestMove) : null;
      resolve({ type: 'result', move, depth, nodes });
    };

    postEngine('ucinewgame');
    postEngine(`setoption name Skill Level value ${Math.max(0, Math.min(20, Math.round(skillLevel)))}`);
    postEngine(`position fen ${normalizeEngineFen(position)}`);
    postEngine(`go movetime ${Math.max(50, Math.round(movetimeMs))}`);
  });
}

self.onmessage = async (event: MessageEvent<BrowserEngineBotMoveMessage>) => {
  if (event.data.type !== 'browser-engine-bot-move') return;

  try {
    await ensureEngineWorker();
    const serialized = serializeAnalysisPosition(event.data.state);
    const result = await runEngineSearch(serialized.position, event.data.movetimeMs, event.data.skillLevel);
    self.postMessage(result satisfies WorkerResponse);
  } catch (error) {
    const response: BrowserEngineBotErrorMessage = {
      type: 'error',
      message: error instanceof Error ? error.message : 'Browser engine bot failed.',
    };
    self.postMessage(response);
  }
};

export type { WorkerResponse };
