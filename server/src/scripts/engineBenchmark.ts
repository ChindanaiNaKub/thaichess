import { createInitialGameState } from '../../../shared/engine';
import { getBotMoveForLevel } from '../../../shared/botEngine';
import type { BotSearchOptions } from '../../../shared/botEngine';
import {
  BLACK,
  WHITE,
  generatePseudoMoves,
  hasAnyLegalMove,
  isInCheckFast,
  makeMoveFast,
  moveFrom,
  moveTo,
  positionFromState,
  unmakeMoveFast,
} from '../../../shared/makrukPosition';
import { parseBenchmarkPosition, mateIn, type BenchmarkPosition } from './engineBenchmarkFixtures';

export interface BenchmarkSuiteResult {
  suite: string;
  level: number;
  budgetMs: number;
  solved: number;
  total: number;
  avgMoveMs: number;
  totalMs: number;
  failed: string[];
}

export interface EngineBenchmarkResult {
  suites: BenchmarkSuiteResult[];
  solved: number;
  total: number;
  totalMs: number;
}

function buildState(fixture: BenchmarkPosition) {
  const parsed = parseBenchmarkPosition(fixture.position);
  if (!parsed) return null;
  const state = createInitialGameState(0, 0);
  return {
    ...state,
    board: parsed.board,
    turn: parsed.turn,
    counting: null,
    isCheck: false,
    gameOver: false,
  };
}

function moveSolvesFixture(fixture: BenchmarkPosition, from: { row: number; col: number }, to: { row: number; col: number }): boolean {
  const parsed = parseBenchmarkPosition(fixture.position);
  if (!parsed) return false;
  const state = {
    ...createInitialGameState(0, 0),
    board: parsed.board,
    turn: parsed.turn,
    counting: null,
  };
  const pos = positionFromState(state);
  const fromSquare = from.row * 8 + from.col;
  const toSquare = to.row * 8 + to.col;
  const attacker = pos.side;

  // Re-run the mate solver on the child position: the bot's move must keep the forced mate.
  const buffer = new Int32Array(256);
  const count = generatePseudoMoves(pos, buffer);
  for (let i = 0; i < count; i += 1) {
    const move = buffer[i];
    if (moveFrom(move) !== fromSquare || moveTo(move) !== toSquare) continue;
    const captured = makeMoveFast(pos, move);
    if (isInCheckFast(pos, attacker)) {
      unmakeMoveFast(pos, move, captured);
      return false;
    }
    const opponent = attacker === WHITE ? BLACK : WHITE;
    const mated = isInCheckFast(pos, opponent) && !hasAnyLegalMove(pos);
    const solved = fixture.mateInPlies === 1
      ? mated
      : mated || mateIn(pos, fixture.mateInPlies - 1, attacker);
    unmakeMoveFast(pos, move, captured);
    return solved;
  }
  return false;
}

export interface EngineBenchmarkOptions {
  fixtures: BenchmarkPosition[];
  level: number;
  budgetsMs: Record<number, number>;
  searchOverrides?: BotSearchOptions;
}

export function runEngineBenchmark(options: EngineBenchmarkOptions): EngineBenchmarkResult {
  const { fixtures, level, budgetsMs, searchOverrides } = options;
  const suites = new Map<number, BenchmarkSuiteResult>();
  const startedAt = Date.now();

  for (const fixture of fixtures) {
    const budget = budgetsMs[fixture.mateInPlies] ?? 500;
    const suiteKey = fixture.mateInPlies;
    let suite = suites.get(suiteKey);
    if (!suite) {
      suite = {
        suite: `mate-in-${(fixture.mateInPlies + 1) / 2}`,
        level,
        budgetMs: budget,
        solved: 0,
        total: 0,
        avgMoveMs: 0,
        totalMs: 0,
        failed: [],
      };
      suites.set(suiteKey, suite);
    }

    const state = buildState(fixture);
    suite.total += 1;
    if (!state) {
      suite.failed.push(`${fixture.name}(invalid)`);
      continue;
    }

    const moveStart = Date.now();
    const move = getBotMoveForLevel(state, level, {
      maxDepth: 32,
      maxNodes: 50_000_000,
      maxMs: budget,
      // Deterministic selection so the benchmark is repeatable run to run.
      randomFn: () => 0,
      ...searchOverrides,
    });
    const moveMs = Date.now() - moveStart;
    suite.totalMs += moveMs;
    suite.avgMoveMs = suite.totalMs / suite.total;

    if (move && moveSolvesFixture(fixture, move.from, move.to)) {
      suite.solved += 1;
    } else {
      suite.failed.push(fixture.name);
    }
  }

  const ordered = [...suites.values()].sort((a, b) => a.budgetMs - b.budgetMs || a.suite.localeCompare(b.suite));
  return {
    suites: ordered,
    solved: ordered.reduce((sum, suite) => sum + suite.solved, 0),
    total: ordered.reduce((sum, suite) => sum + suite.total, 0),
    totalMs: Date.now() - startedAt,
  };
}
