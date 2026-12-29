import { beforeEach, describe, expect, it } from 'vitest';
import {
  ANALYSIS_CACHE_VERSION,
  getGameAnalysisCacheKey,
  readCachedGameAnalysis,
  writeCachedGameAnalysis,
} from '../lib/analysisCache';
import type { GameAnalysis } from '@shared/analysis';
import type { Move } from '@shared/types';

const move: Move = { from: { row: 1, col: 0 }, to: { row: 2, col: 0 } };

beforeEach(() => {
  window.sessionStorage.clear();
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
});
