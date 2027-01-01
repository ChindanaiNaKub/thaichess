import { beforeEach, describe, expect, it } from 'vitest';
import { createInitialGameState, makeMove } from '@shared/engine';
import type { Move } from '@shared/types';
import {
  buildReviewPositionSnapshots,
  getDefaultReviewPoolSize,
  getGameMovesHash,
  getSharedGameReviewCacheKey,
  getSharedGameReviewRulesProfile,
  isGameAnalysisForMoves,
} from '@shared/gameAnalysisCache';
import { analysisPositionHash, serializeAnalysisPosition, serializeEngineFen } from '@shared/engineAdapter';
import { analyzeGameInBrowserPool } from '../lib/browserAnalysisPool';
import { clearPositionAnalysisCache } from '../lib/positionAnalysisCache';

interface FakeWorkerSpec {
  failToStart?: boolean;
  replyDelayMs?: number;
}

class FakeEngineWorker {
  static instances: FakeEngineWorker[] = [];
  static activeSearches = 0;
  static peakConcurrentSearches = 0;

  onmessage: ((event: MessageEvent<string>) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  commands: string[] = [];
  searchedFens: string[] = [];
  private replyTimer: ReturnType<typeof setTimeout> | null = null;
  private terminated = false;

  constructor(private readonly spec: FakeWorkerSpec) {
    FakeEngineWorker.instances.push(this);
  }

  postMessage(raw: unknown): void {
    const command = String(raw);
    this.commands.push(command);

    if (this.spec.failToStart) {
      queueMicrotask(() => {
        this.onerror?.(new ErrorEvent('error', { message: 'simulated wasm failure' }));
      });
      return;
    }

    if (command === 'uci') {
      this.emit('uciok');
      return;
    }

    if (command === 'isready') {
      this.emit('readyok');
      return;
    }

    if (command.startsWith('position fen ')) {
      this.searchedFens.push(command.slice('position fen '.length));
      return;
    }

    if (command.startsWith('go movetime ')) {
      FakeEngineWorker.activeSearches += 1;
      FakeEngineWorker.peakConcurrentSearches = Math.max(
        FakeEngineWorker.peakConcurrentSearches,
        FakeEngineWorker.activeSearches,
      );
      const delay = this.spec.replyDelayMs ?? 2;
      this.replyTimer = setTimeout(() => {
        if (this.terminated) return;
        const id = FakeEngineWorker.instances.indexOf(this) + 1;
        const fen = this.searchedFens[this.searchedFens.length - 1] ?? '';
        const turn = fen.split(/\s+/)[1] ?? 'w';
        const score = (id * 17 + this.searchedFens.length * 5) * (turn === 'b' ? -1 : 1);
        this.emit(`info depth 12 seldepth 16 multipv 1 score cp ${score} nodes 25000 nps 500000 pv e2e3 e6e5`);
        this.emit('bestmove b1c2 ponder c7d6');
        FakeEngineWorker.activeSearches -= 1;
      }, delay);
    }
  }

  terminate(): void {
    this.terminated = true;
    if (this.replyTimer !== null) clearTimeout(this.replyTimer);
  }

  private emit(message: string): void {
    this.onmessage?.({ data: message } as MessageEvent<string>);
  }
}

function prefixSnapshotsHash(moves: Move[]): string[] {
  return buildReviewPositionSnapshots(moves).snapshots.map(snapshot => analysisPositionHash(snapshot));
}

function generateGameMoves(plies: number): Move[] {
  let state = createInitialGameState(0, 0, 'legacy-playok');
  const moves: Move[] = [];
  for (let i = 0; i < plies; i += 1) {
    let chosen: Move | null = null;
    outer: for (let r1 = 0; r1 < 8; r1 += 1) {
      for (let c1 = 0; c1 < 8; c1 += 1) {
        for (let r2 = 0; r2 < 8; r2 += 1) {
          for (let c2 = 0; c2 < 8; c2 += 1) {
            const from = { row: r1, col: c1 };
            const to = { row: r2, col: c2 };
            const candidate = makeMove(state, from, to);
            if (candidate) {
              chosen = { from, to };
              state = candidate;
              break outer;
            }
          }
        }
      }
    }
    if (!chosen) break;
    moves.push(chosen);
  }
  return moves;
}

describe('analyzeGameInBrowserPool', () => {
  beforeEach(() => {
    FakeEngineWorker.instances = [];
    FakeEngineWorker.activeSearches = 0;
    FakeEngineWorker.peakConcurrentSearches = 0;
    void clearPositionAnalysisCache();
  });

  it('searches positions concurrently across pool workers with isolated hash and counting FENs', async () => {
    const moves = generateGameMoves(12);
    const expectedSnapshots = buildReviewPositionSnapshots(moves).snapshots;

    const result = await analyzeGameInBrowserPool({
      moves,
      movetimeMs: 200,
      poolSize: 3,
      createWorker: () => new FakeEngineWorker({ replyDelayMs: 3 }) as unknown as Worker,
    });

    expect(result.moves).toHaveLength(moves.length);
    expect(result.analysis.moves).toHaveLength(moves.length);
    expect(result.positions).toHaveLength(moves.length + 1);
    expect(isGameAnalysisForMoves(result.analysis, moves)).toBe(true);
    expect(FakeEngineWorker.peakConcurrentSearches).toBeGreaterThan(1);
    expect(FakeEngineWorker.instances).toHaveLength(3);

    for (const instance of FakeEngineWorker.instances) {
      expect(instance.commands.filter(command => command === 'uci')).toHaveLength(1);
      expect(instance.commands).toContain('setoption name Threads value 1');
      expect(instance.commands.filter(command => command === 'ucinewgame')).toHaveLength(instance.searchedFens.length);
      expect(instance.searchedFens.length).toBeLessThan(moves.length);
    }

    const allSearchedFens = FakeEngineWorker.instances.flatMap(instance => instance.searchedFens).sort();
    const expectedFens = [...new Set(expectedSnapshots
      .map(snapshot => {
        const serialized = serializeAnalysisPosition(snapshot);
        return serializeEngineFen(serialized.position, serialized.counting);
      }))].sort();
    expect(allSearchedFens).toEqual(expectedFens);
  });

  it('reuses cached prefix positions when a game is extended and uses zero workers on a full repeat', async () => {
    const fullMoves = generateGameMoves(12);
    const prefix = fullMoves.slice(0, 8);

    await analyzeGameInBrowserPool({
      moves: prefix,
      movetimeMs: 200,
      poolSize: 2,
      createWorker: () => new FakeEngineWorker({}) as unknown as Worker,
    });
    expect(FakeEngineWorker.instances).toHaveLength(2);

    FakeEngineWorker.instances = [];
    const extended = await analyzeGameInBrowserPool({
      moves: [...prefix, ...fullMoves.slice(8)],
      movetimeMs: 200,
      poolSize: 2,
      createWorker: () => new FakeEngineWorker({}) as unknown as Worker,
    });
    const totalNewSearches = FakeEngineWorker.instances.filter(w => w.searchedFens.length > 0).reduce((sum, w) => sum + w.searchedFens.length, 0);
    const prefixKeys = new Set(prefixSnapshotsHash(prefix));
    const { snapshots: fullSnapshots } = buildReviewPositionSnapshots(fullMoves);
    const expectedNewKeys = new Set(fullSnapshots.map(analysisPositionHash).filter(key => !prefixKeys.has(key)));
    expect(totalNewSearches).toBe(expectedNewKeys.size);
    expect(extended.analysis.moves).toHaveLength(fullMoves.length);

    FakeEngineWorker.instances = [];
    const secondRun = await analyzeGameInBrowserPool({
      moves: fullMoves,
      movetimeMs: 200,
      poolSize: 4,
      createWorker: () => new FakeEngineWorker({}) as unknown as Worker,
    });
    expect(FakeEngineWorker.instances).toHaveLength(0);
    expect(secondRun.analysis.moves.map(m => m.evalAfter)).toEqual(extended.analysis.moves.map(m => m.evalAfter));
  });

  it('falls back to sequential search when parallel workers fail to start', async () => {
    let created = 0;
    const moves = generateGameMoves(6);
    const result = await analyzeGameInBrowserPool({
      moves,
      movetimeMs: 200,
      poolSize: 3,
      createWorker: () => {
        created += 1;
        return new FakeEngineWorker({ failToStart: created <= 2 }) as unknown as Worker;
      },
    });

    expect(result.analysis.moves).toHaveLength(moves.length);
    expect(isGameAnalysisForMoves(result.analysis, moves)).toBe(true);
  });

  it('produces stable move hashes and strict analysis identity checks', async () => {
    const moves = generateGameMoves(4);
    expect(getGameMovesHash(moves)).toBe(getGameMovesHash(moves.map(m => ({ ...m }))));

    const result = await analyzeGameInBrowserPool({
      moves,
      movetimeMs: 200,
      poolSize: 1,
      createWorker: () => new FakeEngineWorker({}) as unknown as Worker,
    });
    expect(isGameAnalysisForMoves(result.analysis, moves)).toBe(true);
    expect(isGameAnalysisForMoves(result.analysis, moves.slice(0, 2))).toBe(false);
  });

  it('round-trips shared review key rules profiles and bounds pool sizing', () => {
    const moves = generateGameMoves(4);
    const legacyKey = getSharedGameReviewCacheKey({ moves, rulesProfile: 'legacy-playok' });
    const fedKey = getSharedGameReviewCacheKey({ moves, rulesProfile: 'federation-2569' });
    expect(getSharedGameReviewRulesProfile(legacyKey)).toBe('legacy-playok');
    expect(getSharedGameReviewRulesProfile(fedKey)).toBe('federation-2569');
    expect(getSharedGameReviewRulesProfile('game-analysis:3:bad:key')).toBeNull();

    expect(getDefaultReviewPoolSize(1)).toBe(1);
    expect(getDefaultReviewPoolSize(2)).toBe(1);
    expect(getDefaultReviewPoolSize(4)).toBe(2);
    expect(getDefaultReviewPoolSize(16)).toBe(4);
    expect(getDefaultReviewPoolSize(128)).toBe(4);
    // Phones + Safari iPhones (high core counts, low tab RAM) never exceed baseline engine count.
    expect(getDefaultReviewPoolSize(8, { isMobile: true })).toBe(2);
    expect(getDefaultReviewPoolSize(8, { isMobile: true, deviceMemoryGb: 2 })).toBe(1);
    expect(getDefaultReviewPoolSize(16, { deviceMemoryGb: 4 })).toBe(2);
    expect(getDefaultReviewPoolSize(16, { saveData: true })).toBe(1);
  });
});
