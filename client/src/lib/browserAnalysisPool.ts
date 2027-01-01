import { analyzeGameWithPositionEngine, type AnalysisProgress, type GameAnalysis } from '@shared/analysis';
import {
  analysisPositionHash,
  serializeAnalysisPosition,
  serializeEngineFen,
  type PositionAnalysisResult,
} from '@shared/engineAdapter';
import {
  buildReviewPositionSnapshots,
  DEFAULT_BULK_REVIEW_MOVETIME_MS,
  getDefaultReviewPoolSize,
} from '@shared/gameAnalysisCache';
import type { MakrukRulesProfile, Move } from '@shared/types';
import {
  normalizeBrowserAnalysisPerspective,
  parseBrowserEngineAnalysisLines,
} from './browserEngineAnalysisProtocol';
import {
  loadPositionAnalysisCache,
  persistPositionAnalysisCache,
  readPositionAnalysisResult,
  writePositionAnalysisResult,
} from './positionAnalysisCache';

const ENGINE_WORKER_URL = '/engines/fairy-stockfish.js';
const ENGINE_READY_TIMEOUT_MS = 20_000;
// Keep default 16 MB hash: lower per-worker WASM RAM (~160-180 MB RSS) matched or beat faster searches in benchmarks.
const HASH_MB_PER_POOL_WORKER = 16;

class WasmEngineSlot {
  private buffer: string[] = [];
  private wake: (() => void) | null = null;
  private failed: Error | null = null;

  constructor(private readonly worker: Worker) {
    worker.onmessage = (event: MessageEvent<string>) => {
      const line = String(event.data).trim();
      if (!line) return;
      this.buffer.push(line);
      const notify = this.wake;
      this.wake = null;
      notify?.();
    };
    worker.onerror = () => {
      this.failed = new Error('Browser engine worker failed.');
      const notify = this.wake;
      this.wake = null;
      notify?.();
    };
  }

  async init(hashMb: number): Promise<void> {
    this.post('uci');
    await this.waitFor(line => line.includes('uciok'), ENGINE_READY_TIMEOUT_MS);
    this.post('setoption name UCI_Variant value makruk');
    this.post('setoption name Threads value 1');
    this.post(`setoption name Hash value ${hashMb}`);
    this.post('setoption name UCI_AnalyseMode value true');
    this.post('setoption name MultiPV value 1');
    this.post('isready');
    await this.waitFor(line => line.includes('readyok'), ENGINE_READY_TIMEOUT_MS);
  }

  async search(position: string, movetimeMs: number, counting?: string | null): Promise<PositionAnalysisResult> {
    const fen = serializeEngineFen(position, counting);
    const budget = Math.max(50, Math.round(movetimeMs));
    this.buffer = [];
    // Counting clock is omitted from Zobrist keys; do not share TT across clock windows.
    this.post('ucinewgame');
    this.post(`position fen ${fen}`);
    this.post(`go movetime ${budget}`);

    const stopTimer = setTimeout(() => {
      this.post('stop');
    }, budget + 4000);

    let lines: string[];
    try {
      lines = await this.waitFor(line => line.startsWith('bestmove '), budget + 12000);
    } finally {
      clearTimeout(stopTimer);
    }

    const parsed = parseBrowserEngineAnalysisLines(lines);
    return normalizeBrowserAnalysisPerspective(parsed, fen);
  }

  terminate(): void {
    this.worker.onmessage = null;
    this.worker.onerror = null;
    this.worker.terminate();
  }

  private post(command: string): void {
    if (this.failed) throw this.failed;
    this.worker.postMessage(command);
  }

  private async pull(deadline: number): Promise<string | null> {
    for (;;) {
      if (this.failed) throw this.failed;
      if (this.buffer.length > 0) return this.buffer.shift()!;
      if (Date.now() >= deadline) return null;

      await new Promise<void>((resolve) => {
        const timer = setTimeout(() => {
          if (this.wake === wake) this.wake = null;
          resolve();
        }, Math.max(0, deadline - Date.now()));
        const wake = () => {
          clearTimeout(timer);
          resolve();
        };
        this.wake = wake;
      });
    }
  }

  private async waitFor(predicate: (line: string) => boolean, timeoutMs: number): Promise<string[]> {
    const lines: string[] = [];
    const deadline = Date.now() + timeoutMs;

    while (Date.now() < deadline) {
      const line = await this.pull(deadline);
      if (line === null) break;
      lines.push(line);
      if (predicate(line)) return lines;
    }

    throw new Error('Browser engine response timed out.');
  }
}

export interface BrowserPoolAnalysisResult {
  analysis: GameAnalysis;
  moves: Move[];
  positions: PositionAnalysisResult[];
}

export interface BrowserPoolOptions {
  moves: Move[];
  rulesProfile?: MakrukRulesProfile;
  movetimeMs?: number;
  poolSize?: number;
  onProgress?: (progress: AnalysisProgress) => void;
  createWorker?: (url: string) => Worker;
}

/**
 * Builds a whole-game review using a small pool of single-threaded WASM engines.
 * Each worker gets a contiguous slice of missing positions; each search resets
 * the hash table so move-count draws stay independent of earlier positions.
 */
export async function analyzeGameInBrowserPool(options: BrowserPoolOptions): Promise<BrowserPoolAnalysisResult> {
  const rulesProfile = options.rulesProfile ?? 'legacy-playok';
  const movetimeMs = options.movetimeMs ?? DEFAULT_BULK_REVIEW_MOVETIME_MS;
  const { moves: validMoves, snapshots } = buildReviewPositionSnapshots(options.moves, rulesProfile);
  const createWorker = options.createWorker ?? ((url: string) => new Worker(url));

  await loadPositionAnalysisCache();

  const cachedResults = new Map<number, PositionAnalysisResult>();
  const missingIndices: number[] = [];
  for (let index = 0; index < snapshots.length; index += 1) {
    const cached = readPositionAnalysisResult(snapshots[index], movetimeMs);
    if (cached) cachedResults.set(index, cached);
    else missingIndices.push(index);
  }

  const totalPositions = snapshots.length;
  let completedPositions = cachedResults.size;
  if (completedPositions > 0) {
    options.onProgress?.({
      current: Math.min(validMoves.length, Math.floor((completedPositions / totalPositions) * validMoves.length)),
      total: validMoves.length,
      done: false,
    });
  }

  const results: PositionAnalysisResult[] = new Array(totalPositions);
  for (const [index, item] of cachedResults) results[index] = item;

  const nav = typeof navigator !== 'undefined'
    ? navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } }
    : null;
  const desiredPoolSize = options.poolSize
    ?? getDefaultReviewPoolSize(nav?.hardwareConcurrency ?? null, {
      deviceMemoryGb: nav?.deviceMemory,
      saveData: nav?.connection?.saveData,
      isMobile: Boolean(nav && /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '')),
    });

  const groupIndicesByHash = new Map<string, number[]>();
  const uniqueMissingIndices: number[] = [];
  for (let index = 0; index < snapshots.length; index += 1) {
    const hash = analysisPositionHash(snapshots[index]);
    const group = groupIndicesByHash.get(hash);
    if (group) group.push(index);
    else groupIndicesByHash.set(hash, [index]);
    if (groupIndicesByHash.get(hash)?.length === 1 && !cachedResults.has(index)) {
      uniqueMissingIndices.push(index);
    }
  }

  const runSliceOnWorker = async (indices: number[], hashMb: number): Promise<void> => {
    const slot = new WasmEngineSlot(createWorker(ENGINE_WORKER_URL));
    try {
      await slot.init(hashMb);
      for (const index of indices) {
        const serialized = serializeAnalysisPosition(snapshots[index]);
        const result = await slot.search(serialized.position, movetimeMs, serialized.counting);
        const hash = analysisPositionHash(snapshots[index]);
        writePositionAnalysisResult(snapshots[index], movetimeMs, result);

        for (const targetIndex of groupIndicesByHash.get(hash) ?? [index]) {
          if (results[targetIndex] !== undefined) continue;
          results[targetIndex] = result;
          completedPositions += 1;
          options.onProgress?.({
            current: Math.min(validMoves.length, Math.floor((completedPositions / totalPositions) * validMoves.length)),
            total: validMoves.length,
            done: false,
          });
        }
      }
    } finally {
      slot.terminate();
    }
  };

  if (uniqueMissingIndices.length > 0) {
    const workerCount = Math.max(1, Math.min(desiredPoolSize, uniqueMissingIndices.length));
    const slices: number[][] = Array.from({ length: workerCount }, (_, i) => {
      const start = Math.floor((uniqueMissingIndices.length * i) / workerCount);
      const end = Math.floor((uniqueMissingIndices.length * (i + 1)) / workerCount);
      return uniqueMissingIndices.slice(start, end);
    }).filter(slice => slice.length > 0);

    const resultsErrors = await Promise.all(slices.map(async (slice) => {
      try {
        await runSliceOnWorker(slice, HASH_MB_PER_POOL_WORKER);
        return null;
      } catch (error) {
        return { slice, error };
      }
    }));

    // If a parallel engine instance failed (memory / sandbox limits), retry its slices sequentially.
    for (const failure of resultsErrors) {
      if (!failure) continue;
      await runSliceOnWorker(failure.slice, HASH_MB_PER_POOL_WORKER);
    }
  }

  await persistPositionAnalysisCache();

  const resultsByKey = new Map<string, PositionAnalysisResult>();
  for (let index = 0; index < snapshots.length; index += 1) {
    resultsByKey.set(analysisPositionHash(snapshots[index]), results[index]);
  }

  const analysis = await analyzeGameWithPositionEngine(
    validMoves,
    snapshot => Promise.resolve(resultsByKey.get(analysisPositionHash(snapshot))!),
    undefined,
    {
      label: 'Browser Fairy-Stockfish',
      source: 'local',
      confidence: 'authoritative',
    },
    rulesProfile,
  );

  options.onProgress?.({ current: validMoves.length, total: validMoves.length, done: true });

  return { analysis, moves: validMoves, positions: results };
}
