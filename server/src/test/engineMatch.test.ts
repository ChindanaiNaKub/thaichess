import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';

import { describe, expect, it } from 'vitest';

import { createInitialGameState, getAllLegalMoves, makeMove } from '../../../shared/engine';
import { mulberry32 } from '../../../shared/random';
import {
  eloFromScoreRate,
  materialBalance,
  pickOpeningMove,
  runEngineMatch,
  runLevelLadder,
  summarizeMatch,
  type MatchGameResult,
} from '../scripts/engineMatch';
import type { BenchmarkPosition } from '../scripts/engineBenchmarkFixtures';

const REPO_ROOT = path.resolve(__dirname, '../../..');
const FIXTURE_PATH = path.resolve(__dirname, '../scripts/fixtures/engine-benchmark-positions.json');

function gitAvailable(): boolean {
  try {
    execFileSync('git', ['-C', REPO_ROOT, 'rev-parse', '--verify', 'HEAD'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function game(overrides: Partial<MatchGameResult>): MatchGameResult {
  return {
    index: 1,
    openingIndex: 1,
    white: 'old',
    oldLevel: 8,
    newLevel: 8,
    result: 'draw',
    winnerColor: null,
    reason: 'max-plies',
    plies: 60,
    materialDiffWhite: 0,
    oldMs: 1000,
    newMs: 500,
    ...overrides,
  };
}

describe('engine match scoring', () => {
  it('maps score rates to Elo differences and refuses perfect scores', () => {
    expect(eloFromScoreRate(0.5)).toBeCloseTo(0, 6);
    expect(eloFromScoreRate(0.75)).toBeCloseTo(191, 0);
    expect(eloFromScoreRate(0.25)).toBeCloseTo(-191, 0);
    expect(eloFromScoreRate(1)).toBeNull();
    expect(eloFromScoreRate(0)).toBeNull();
  });

  it('summarizes wins, draws and forfeits for the new engine', () => {
    const summary = summarizeMatch([
      game({ index: 1, result: 'new', winnerColor: 'black', reason: 'checkmate', plies: 50, newMs: 400 }),
      game({ index: 2, result: 'old', winnerColor: 'white', reason: 'checkmate', plies: 70, oldMs: 900 }),
      game({ index: 3, result: 'draw', reason: 'max-plies', plies: 100 }),
      game({ index: 4, result: 'new', winnerColor: 'white', reason: 'forfeit-timeout', plies: 20, newMs: 200 }),
    ]);

    expect(summary.games).toBe(4);
    expect(summary.newWins).toBe(2);
    expect(summary.oldWins).toBe(1);
    expect(summary.draws).toBe(1);
    expect(summary.newScore).toBe(2.5);
    expect(summary.oldScore).toBe(1.5);
    expect(summary.newScoreRate).toBeCloseTo(0.625, 6);
    expect(summary.newElo).toBeGreaterThan(0);
    expect(summary.newEloLow).not.toBeNull();
    expect(summary.newEloHigh).not.toBeNull();
    expect(summary.newEloLow!).toBeLessThanOrEqual(summary.newElo!);
    expect(summary.newEloHigh!).toBeGreaterThanOrEqual(summary.newElo!);
    expect(summary.forfeits).toBe(1);
    expect(summary.avgPlies).toBeCloseTo(60, 6);
  });

  it('reports no Elo when the new engine wins every game', () => {
    const summary = summarizeMatch([
      game({ index: 1, result: 'new', winnerColor: 'black' }),
      game({ index: 2, result: 'new', winnerColor: 'white' }),
    ]);

    expect(summary.newScoreRate).toBe(1);
    expect(summary.newElo).toBeNull();
    expect(summary.newEloLow).not.toBeNull();
    expect(summary.newEloLow!).toBeLessThan(0);
    expect(summary.newEloHigh).toBeNull();
  });
});

describe('engine match openings and material', () => {
  it('balances the starting material', () => {
    expect(materialBalance(createInitialGameState(0, 0).board)).toBe(0);
  });

  it('picks the same legal opening moves for the same seed', () => {
    const sequence = (seed: number) => {
      const random = mulberry32(seed);
      let state = createInitialGameState(0, 0);
      const moves: string[] = [];
      for (let ply = 0; ply < 6; ply += 1) {
        const move = pickOpeningMove(state, random);
        expect(move).not.toBeNull();
        const legal = getAllLegalMoves(state.board, state.turn);
        expect(legal).toContainEqual(move);
        const next = makeMove(state, move!.from, move!.to);
        expect(next).not.toBeNull();
        state = next!;
        moves.push(`${move!.from.row}${move!.from.col}${move!.to.row}${move!.to.col}`);
      }
      return moves.join(' ');
    };

    expect(sequence(11)).toBe(sequence(11));
    expect(sequence(11)).not.toBe(sequence(12));
  });
});

describe('bot level ladder', () => {
  it('solves a non-decreasing share of the mate benchmark as the level rises', () => {
    const all = JSON.parse(fs.readFileSync(FIXTURE_PATH, 'utf8')) as BenchmarkPosition[];
    const fixtures = [
      ...all.filter((fixture) => fixture.mateInPlies === 1).slice(0, 6),
      ...all.filter((fixture) => fixture.mateInPlies === 3).slice(0, 4),
    ];

    const ladder = runLevelLadder({ levels: [1, 4, 8], fixtures, maxMs: 0, seed: 1 });
    const [lowest, middle, highest] = ladder.rows;

    expect(ladder.ordered).toBe(true);
    expect(ladder.violations).toEqual([]);
    expect(middle.solved).toBeGreaterThanOrEqual(lowest.solved);
    expect(highest.solved).toBeGreaterThanOrEqual(middle.solved);
    expect(highest.solved).toBeGreaterThan(lowest.solved);
    expect(highest.solved).toBeGreaterThanOrEqual(Math.ceil(fixtures.length * 0.6));
    expect(lowest.solved).toBeLessThanOrEqual(3);
  }, 120_000);
});

describe.skipIf(!gitAvailable())('engine match harness', () => {
  it('plays a bounded self-match through the worker protocol', async () => {
    const summary = await runEngineMatch({
      repoRoot: REPO_ROOT,
      oldSide: { ref: 'HEAD', level: 8 },
      newSide: { ref: 'worktree', level: 8 },
      games: 2,
      maxPlies: 10,
      maxMs: 20,
      openingPlies: 4,
      seed: 7,
      adjudicateMaterial: 300,
    });

    expect(summary.games).toBe(2);
    expect(summary.forfeits).toBe(0);
    expect(summary.draws).toBe(2);
    expect(summary.avgPlies).toBe(10);
    expect(summary.results.map((entry) => entry.white)).toEqual(['old', 'new']);
  }, 90_000);
});
