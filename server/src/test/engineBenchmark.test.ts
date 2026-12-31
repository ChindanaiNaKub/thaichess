import fs from 'fs';
import path from 'path';

import { describe, expect, it } from 'vitest';

import { createInitialGameState, getAllLegalMoves } from '../../../shared/engine';
import { getBotMoveForLevel } from '../../../shared/botEngine';
import { positionFromState } from '../../../shared/makrukPosition';
import { runEngineBenchmark } from '../scripts/engineBenchmark';
import { mateIn, parseBenchmarkPosition, type BenchmarkPosition } from '../scripts/engineBenchmarkFixtures';

const FIXTURE_PATH = path.resolve(__dirname, '../scripts/fixtures/engine-benchmark-positions.json');
const fixtures = JSON.parse(fs.readFileSync(FIXTURE_PATH, 'utf8')) as BenchmarkPosition[];

function stateForFixture(fixture: BenchmarkPosition) {
  const parsed = parseBenchmarkPosition(fixture.position);
  if (!parsed) throw new Error(`Fixture ${fixture.name} has an unreadable position`);
  return {
    ...createInitialGameState(0, 0),
    board: parsed.board,
    turn: parsed.turn,
    counting: null,
  };
}

describe('engine benchmark fixtures', () => {
  it('covers mate-in-1, mate-in-2 and mate-in-3 suites', () => {
    const counts = fixtures.reduce<Record<number, number>>((acc, fixture) => {
      acc[fixture.mateInPlies] = (acc[fixture.mateInPlies] ?? 0) + 1;
      return acc;
    }, {});
    expect(counts[1]).toBe(12);
    expect(counts[3]).toBe(12);
    expect(counts[5]).toBe(8);
  });

  it('stores positions whose side to move really has the advertised forced mate', () => {
    for (const fixture of fixtures) {
      const state = stateForFixture(fixture);
      const pos = positionFromState(state);
      const attacker = pos.side;
      expect(mateIn(pos, fixture.mateInPlies, attacker), fixture.name).toBe(true);
      if (fixture.mateInPlies > 1) {
        expect(mateIn(pos, fixture.mateInPlies - 2, attacker), `${fixture.name} shorter mate`).toBe(false);
      }
    }
  }, 60_000);
});

describe('engine benchmark', () => {
  // Node-limited budgets keep these assertions deterministic: wall-clock budgets
  // vary with machine load and made the suite flaky under full-test-suite load.
  it('solves the mate-in-1 suite at the strongest level', () => {
    const mateInOne = fixtures.filter((fixture) => fixture.mateInPlies === 1);
    const result = runEngineBenchmark({
      fixtures: mateInOne,
      level: 12,
      budgetsMs: { 1: 0 },
      searchOverrides: { randomFn: () => 0, maxMs: null, maxNodes: 80_000 },
    });

    expect(result.solved).toBe(mateInOne.length);
  }, 60_000);

  it('solves most mate-in-2 puzzles at the strongest level', () => {
    const mateInTwo = fixtures.filter((fixture) => fixture.mateInPlies === 3).slice(0, 4);
    const result = runEngineBenchmark({
      fixtures: mateInTwo,
      level: 12,
      budgetsMs: { 3: 0 },
      searchOverrides: { randomFn: () => 0, maxMs: null, maxNodes: 120_000 },
    });

    expect(result.solved).toBeGreaterThanOrEqual(3);
  }, 60_000);

  it('returns a legal move for every bot level on a fixture position', () => {
    const state = stateForFixture(fixtures[0]);
    for (let level = 1; level <= 12; level += 1) {
      const move = getBotMoveForLevel(state, level, { randomFn: () => 0 });
      expect(move, `level ${level}`).not.toBeNull();
      const legal = getAllLegalMoves(state.board, state.turn);
      expect(legal).toContainEqual(move);
    }
  }, 60_000);
});
