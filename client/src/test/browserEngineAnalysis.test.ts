import { describe, expect, it } from 'vitest';
import { normalizeBrowserAnalysisPerspective, parseBrowserEngineAnalysisLines } from '../lib/browserEngineAnalysis';

describe('browser engine analysis', () => {
  it('parses score, pv, stats, and best move from Fairy-Stockfish output', () => {
    const result = parseBrowserEngineAnalysisLines([
      'info depth 7 seldepth 9 score cp -34 nodes 12345 nps 456789 pv b1d2 d8c7 c1c2',
      'bestmove b1d2 ponder d8c7',
    ]);

    expect(result).toEqual({
      evaluation: -34,
      mate: null,
      bestMove: {
        from: { row: 0, col: 1 },
        to: { row: 1, col: 3 },
      },
      principalVariation: ['b1d2', 'd8c7', 'c1c2'],
      stats: {
        source: 'local',
        depth: 7,
        selDepth: 9,
        nodes: 12345,
        nps: 456789,
      },
    });
  });

  it('parses mate scores and omits invalid best moves', () => {
    const result = parseBrowserEngineAnalysisLines([
      'info depth 4 score mate 2 nodes 300 pv a1a2',
      'bestmove (none)',
    ]);

    expect(result.evaluation).toBe(99998);
    expect(result.mate).toBe(2);
    expect(result.bestMove).toBeNull();
    expect(result.principalVariation).toEqual(['a1a2']);
    expect(result.stats).toMatchObject({
      source: 'local',
      depth: 4,
      nodes: 300,
    });
  });

  it('maps mate zero and negative mate scores to signed mate-scale evaluations', () => {
    const mateZero = parseBrowserEngineAnalysisLines([
      'info depth 4 score mate 0 pv a1a2',
      'bestmove a1a2',
    ]);

    expect(mateZero.evaluation).toBe(-100000);
    expect(mateZero.mate).toBeNull();
    expect(normalizeBrowserAnalysisPerspective(mateZero, '4k3/8/8/8/8/8/8/4K3 b - - 0 1').evaluation)
      .toBe(100000);

    const negativeMate = parseBrowserEngineAnalysisLines([
      'info depth 4 score mate -2 pv a1a2',
      'bestmove a1a2',
    ]);

    expect(negativeMate.evaluation).toBe(-99998);
    expect(negativeMate.mate).toBe(-2);
  });

  it('normalizes side-to-move scores to White perspective', () => {
    const parsed = parseBrowserEngineAnalysisLines([
      'info depth 6 score cp 120 nodes 900 pv a1a2',
      'bestmove a1a2',
    ]);

    expect(normalizeBrowserAnalysisPerspective(parsed, '4k3/8/8/8/8/8/8/4K3 w - - 0 1').evaluation).toBe(120);
    expect(normalizeBrowserAnalysisPerspective(parsed, '4k3/8/8/8/8/8/8/4K3 b - - 0 1').evaluation).toBe(-120);

    const mateResult = normalizeBrowserAnalysisPerspective({ ...parsed, evaluation: 0, mate: 3 }, '4k3/8/8/8/8/8/8/4K3 b - - 0 1');
    expect(mateResult.mate).toBe(-3);
  });
});
