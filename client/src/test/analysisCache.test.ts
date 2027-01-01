import { beforeEach, describe, expect, it } from 'vitest';
import {
  ANALYSIS_CACHE_VERSION,
  getContentGameAnalysisCacheKey,
  getGameAnalysisCacheKey,
  readCachedGameAnalysis,
  writeCachedGameAnalysis,
} from '../lib/analysisCache';
import type { GameAnalysis } from '@shared/analysis';
import type { Move } from '@shared/types';

const move: Move = { from: { row: 1, col: 0 }, to: { row: 2, col: 0 } };

beforeEach(() => {
  window.sessionStorage.clear();
  window.localStorage.clear();
});

describe('analysisCache', () => {
  it('includes version, id, movetime, and move count in the key', () => {
    const key = getGameAnalysisCacheKey({ analysisId: ' game-1 ', moves: [move], movetimeMs: 250 });
    expect(key).toContain(`analysis-cache:${ANALYSIS_CACHE_VERSION}`);
    expect(key).toContain('game-1');
    expect(key).toContain(':250:1');
  });

  it('builds a stable fallback key from the moves', () => {
    const first = getGameAnalysisCacheKey({ moves: [move], movetimeMs: 250 });
    const second = getGameAnalysisCacheKey({ moves: [{ ...move }], movetimeMs: 250 });
    expect(first).toBe(second);
    expect(first).toContain('moves-1-');
  });

  it('round-trips cached analyses and tolerates corrupt storage', () => {
    const key = 'cache-key';
    const analysis = { moves: [] } as unknown as GameAnalysis;
    writeCachedGameAnalysis(key, analysis);
    expect(readCachedGameAnalysis(key)).toEqual(analysis);

    window.sessionStorage.setItem(key, '{not json');
    expect(readCachedGameAnalysis(key)).toBeNull();
    expect(readCachedGameAnalysis('missing')).toBeNull();
  });

  it('persists cached reviews across tab sessions via localStorage', () => {
    const analysis = {
      moves: [{ moveIndex: 0 }],
      evaluations: [0, 20],
    } as unknown as GameAnalysis;
    writeCachedGameAnalysis('persist-key', analysis);

    // Simulate a new tab where sessionStorage starts empty but localStorage survives.
    window.sessionStorage.clear();

    expect(readCachedGameAnalysis('persist-key')).toEqual(analysis);
    expect(window.sessionStorage.getItem('persist-key')).not.toBeNull();
  });

  it('keys content-addressed cache by exact moves and rules profile, not move count alone', () => {
    const otherMove: Move = { from: { row: 1, col: 1 }, to: { row: 2, col: 1 } };
    const firstMoves = [move];
    const secondMoves = [otherMove];

    const keyA = getContentGameAnalysisCacheKey({ moves: firstMoves, movetimeMs: 200, rulesProfile: 'legacy-playok' });
    const keyB = getContentGameAnalysisCacheKey({ moves: secondMoves, movetimeMs: 200, rulesProfile: 'legacy-playok' });
    const keyFed = getContentGameAnalysisCacheKey({ moves: firstMoves, movetimeMs: 200, rulesProfile: 'federation-2569' });
    const keyDefault = getContentGameAnalysisCacheKey({ moves: firstMoves, movetimeMs: 200, rulesProfile: 'legacy-playok' });

    expect(keyA).not.toBe(keyB);
    expect(keyA).not.toBe(keyFed);
    expect(keyA).toBe(keyDefault);
  });
});
