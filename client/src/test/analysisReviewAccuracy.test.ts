import { describe, expect, it } from 'vitest';
import * as fc from 'fast-check';
import type { Command } from 'fast-check';
import type { AnalyzedMove, MoveClassification } from '@shared/analysis';
import {
  analyzeGameWithPositionEngine,
  centipawnToWinPercent,
  computeAccuracy,
  computeReviewMoveQuality,
  moveAccuracyFromWinPercent,
} from '@shared/analysis';
import {
  deserializeAnalysisPosition,
  serializeAnalysisPosition,
  serializeBoardPosition,
  serializeEngineFen,
  type AnalysisPositionSnapshot,
  type PositionAnalysisResult,
} from '@shared/engineAdapter';
import {
  createInitialGameState,
  getAllPieces,
  getLegalMoves,
  makeMove,
} from '@shared/engine';
import type {
  Board,
  CountingState,
  GameState,
  Move,
  Piece,
  PieceColor,
  PieceType,
  Position,
} from '@shared/types';

const WIN_CP_FACTOR = 0.00368208;
const WIN_CP_CLAMP = 1000;
const MATE_SCORE = 100000;

function specWinPercent(cp: number): number {
  const clamped = Math.max(-WIN_CP_CLAMP, Math.min(WIN_CP_CLAMP, cp));
  return 100 / (1 + Math.exp(-WIN_CP_FACTOR * clamped));
}

function specMoveAccuracy(winBefore: number, winAfter: number): number {
  if (winAfter >= winBefore) return 100;
  const drop = winBefore - winAfter;
  const raw = 103.1668100711649 * Math.exp(-0.04354415386753951 * drop) - 3.166924740191411;
  return Math.max(0, Math.min(100, raw + 1));
}

function createMove(from: string, to: string): Move {
  return {
    from: { row: Number(from[1]) - 1, col: from.charCodeAt(0) - 97 },
    to: { row: Number(to[1]) - 1, col: to.charCodeAt(0) - 97 },
  };
}

function createAnalyzedMove(
  color: PieceColor,
  moveAccuracy: number,
  winPercentBefore: number,
  winPercentAfter: number,
  classification: MoveClassification = 'best',
  moveIndex: number = 0,
): AnalyzedMove {
  return {
    move: createMove('a1', 'a2'),
    moveIndex,
    evalBefore: 0,
    evalAfter: 0,
    evalDelta: 0,
    winPercentBefore,
    winPercentAfter,
    moveAccuracy,
    bestMove: null,
    bestEval: 0,
    classification,
    color,
  };
}

const colorArb: fc.Arbitrary<PieceColor> = fc.constantFrom('white', 'black');
const sideArb: fc.Arbitrary<'w' | 'b'> = fc.constantFrom('w', 'b');
const cpArb: fc.Arbitrary<number> = fc.oneof(
  fc.double({ min: -200000, max: 200000, noNaN: true }),
  fc.constantFrom(0, -1000, 1000, 99998, -99998, 99999, -99999, 100000, -100000),
);
const winPercentArb: fc.Arbitrary<number> = fc.oneof(
  fc.double({ min: 0, max: 100, noNaN: true }),
  fc.constantFrom(0, 10, 49.5, 50, 50.5, 70, 75, 90, 98, 100),
);
const evalArb: fc.Arbitrary<number> = fc.oneof(
  fc.double({ min: -50000, max: 50000, noNaN: true }),
  fc.constantFrom(0, 100000, -100000, 99998, -99998),
);
const reviewParamsArb = fc.record({
  color: colorArb,
  evalBeforeWhite: evalArb,
  afterEvalWhite: evalArb,
  isCheckmateAfter: fc.boolean(),
  isTerminalDrawAfter: fc.boolean(),
  isExactBestMove: fc.boolean(),
});

describe('game review move quality unit regressions', () => {
  it('never scores a move that allows a forced mate as excellent or winning', async () => {
    const move: Move = { from: { row: 2, col: 4 }, to: { row: 3, col: 4 } };
    let callCount = 0;

    const analysis = await analyzeGameWithPositionEngine([move], async () => {
      callCount += 1;
      if (callCount === 1) {
        return {
          evaluation: 300,
          bestMove: { from: { row: 2, col: 0 }, to: { row: 3, col: 0 } },
          principalVariation: [],
          stats: { source: 'local' as const },
        };
      }

      return {
        evaluation: -99998,
        bestMove: null,
        principalVariation: [],
        stats: { source: 'local' as const },
      };
    });

    const reviewed = analysis.moves[0];
    expect(reviewed.winPercentBefore).toBeGreaterThan(75);
    expect(reviewed.winPercentAfter).toBeLessThan(5);
    expect(reviewed.moveAccuracy).toBeLessThan(5);
    expect(['blunder', 'miss']).toContain(reviewed.classification);
    expect(reviewed.evalAfter).toBeLessThan(-90000);
    expect(analysis.evaluations[1]).toBeLessThan(-90000);
  });

  it('treats a delivered checkmate as a perfect move even when MultiPV best differs', () => {
    const quality = computeReviewMoveQuality({
      color: 'white',
      evalBeforeWhite: 350,
      afterEvalWhite: 420,
      isCheckmateAfter: true,
      isTerminalDrawAfter: false,
      isExactBestMove: false,
    });

    expect(quality.playedEvalWhite).toBe(MATE_SCORE);
    expect(quality.winPercentAfter).toBeGreaterThan(97);
    expect(quality.moveAccuracy).toBe(100);
    expect(quality.classification).not.toBe('blunder');
    expect(quality.classification).not.toBe('mistake');
  });

  it('scores a counting draw as 50 percent even if the engine saw mate', () => {
    const quality = computeReviewMoveQuality({
      color: 'black',
      evalBeforeWhite: -800,
      afterEvalWhite: 99998,
      isCheckmateAfter: false,
      isTerminalDrawAfter: true,
      isExactBestMove: false,
    });

    expect(quality.playedEvalWhite).toBe(0);
    expect(quality.winPercentAfter).toBe(50);
    expect(quality.evalDelta).toBe(800);
  });

  it('compares engine eval before and after the move from mover perspective', () => {
    const quality = computeReviewMoveQuality({
      color: 'black',
      evalBeforeWhite: -200,
      afterEvalWhite: -50,
      isCheckmateAfter: false,
      isTerminalDrawAfter: false,
      isExactBestMove: false,
    });

    expect(quality.bestEvalWhite).toBe(-200);
    expect(quality.winPercentBefore).toBeCloseTo(centipawnToWinPercent(200), 5);
    expect(quality.winPercentAfter).toBeLessThan(quality.winPercentBefore);
    expect(quality.moveAccuracy).toBeLessThan(100);
  });

  it('returns 100 accuracy without loss and decreases monotonically with drop', () => {
    expect(moveAccuracyFromWinPercent(50, 50)).toBe(100);
    expect(moveAccuracyFromWinPercent(50, 55)).toBe(100);
    expect(moveAccuracyFromWinPercent(60, 55)).toBeGreaterThan(moveAccuracyFromWinPercent(60, 40));
  });
});

describe('serializeEngineFen unit regressions', () => {
  const piecesHonor: CountingState = {
    active: true,
    type: 'pieces_honor',
    countingColor: 'black',
    strongerColor: 'white',
    currentCount: 14,
    limit: 16,
    finalAttackPending: false,
  };

  function serializeEngineFenForTest(counting: CountingState, side: 'w' | 'b'): string {
    return serializeEngineFen(`k7/8/8/8/8/5K1R/8/8 ${side}`, JSON.stringify(counting));
  }

  it('encodes plies until draw for pieces honor counting', () => {
    expect(serializeEngineFen('k7/8/8/8/8/5K1R/8/8 b', JSON.stringify(piecesHonor)))
      .toBe('k7/8/8/8/8/5K1R/8/8 b - 5 1 1');
    expect(serializeEngineFen('k7/8/8/8/8/5K1R/8/8 w', JSON.stringify(piecesHonor)))
      .toBe('k7/8/8/8/8/5K1R/8/8 w - 6 1 1');
  });

  it('treats pieces honor as counted even without an active flag', () => {
    const withoutActive = {
      type: 'pieces_honor',
      countingColor: 'black',
      strongerColor: 'white',
      currentCount: 14,
      limit: 16,
      finalAttackPending: false,
    };
    expect(serializeEngineFen('k7/8/8/8/8/5K1R/8/8 b', JSON.stringify(withoutActive)))
      .toBe('k7/8/8/8/8/5K1R/8/8 b - 5 1 1');
  });

  it('omits counting fields for passive board honor', () => {
    const passive: CountingState = {
      active: false,
      type: 'board_honor',
      countingColor: 'white',
      strongerColor: 'black',
      currentCount: 0,
      limit: 64,
      finalAttackPending: false,
    };

    expect(serializeEngineFenForTest(passive, 'w'))
      .toBe('k7/8/8/8/8/5K1R/8/8 w - - 0 1');
  });

  it('encodes active board honor counting', () => {
    const active: CountingState = {
      active: true,
      type: 'board_honor',
      countingColor: 'white',
      strongerColor: 'black',
      currentCount: 126,
      limit: 128,
      finalAttackPending: false,
    };

    expect(serializeEngineFenForTest(active, 'w'))
      .toBe('k7/8/8/8/8/5K1R/8/8 w - 5 1 1');
  });

  it('draws in one ply when the stronger side is to move in final attack', () => {
    const finalAttack: CountingState = {
      active: true,
      type: 'pieces_honor',
      countingColor: 'black',
      strongerColor: 'white',
      currentCount: 16,
      limit: 16,
      finalAttackPending: true,
    };

    expect(serializeEngineFenForTest(finalAttack, 'w'))
      .toBe('k7/8/8/8/8/5K1R/8/8 w - 1 1 1');
    expect(serializeEngineFenForTest(finalAttack, 'b'))
      .toBe('k7/8/8/8/8/5K1R/8/8 b - 1 1 1');
  });

  it('ignores malformed counting json', () => {
    expect(serializeEngineFen('8/8/8/8/8/8/8/4K2k w', 'not-json'))
      .toBe('8/8/8/8/8/8/8/4K2k w - - 0 1');
  });

  it('maps promoted pawns with counting fields', () => {
    const active: CountingState = {
      active: true,
      type: 'board_honor',
      countingColor: 'white',
      strongerColor: 'black',
      currentCount: 63,
      limit: 64,
      finalAttackPending: false,
    };

    expect(serializeEngineFen('8/8/4F3/8/8/3f4/8/4K2k w', JSON.stringify(active)))
      .toBe('8/8/4M3/8/8/3m4/8/4K2k w - 3 1 1');
  });
});

describe('computeAccuracy unit regression', () => {
  it('keeps accuracy high when a single move has zero accuracy', () => {
    const moves: AnalyzedMove[] = [
      createAnalyzedMove('white', 0, 50, 50, 'blunder'),
      ...Array.from({ length: 19 }, () => createAnalyzedMove('white', 100, 50, 50, 'best')),
    ];

    expect(computeAccuracy(moves, 'white')).toBeGreaterThan(50);
  });
});

describe('PBT: centipawnToWinPercent', () => {
  it('stays finite in bounds and matches the logistic specification', async () => {
    await fc.assert(fc.property(cpArb, (cp) => {
      const actual = centipawnToWinPercent(cp);
      expect(Number.isFinite(actual)).toBe(true);
      expect(actual).toBeGreaterThanOrEqual(0);
      expect(actual).toBeLessThanOrEqual(100);
      expect(Math.abs(actual - specWinPercent(cp))).toBeLessThan(1e-9);
    }), { numRuns: 200 });
  });

  it('is monotonic non-decreasing', async () => {
    await fc.assert(fc.property(cpArb, cpArb, (a, b) => {
      const low = Math.min(a, b);
      const high = Math.max(a, b);
      expect(centipawnToWinPercent(low)).toBeLessThanOrEqual(centipawnToWinPercent(high));
    }), { numRuns: 200 });
  });

  it('is odd-symmetric around 50 percent', async () => {
    await fc.assert(fc.property(cpArb, (cp) => {
      expect(Math.abs(centipawnToWinPercent(cp) + centipawnToWinPercent(-cp) - 100)).toBeLessThan(1e-9);
    }), { numRuns: 200 });
  });

  it('saturates beyond the centipawn clamp', async () => {
    await fc.assert(fc.property(fc.double({ min: 1000, max: 200000, noNaN: true }), (cp) => {
      const value = centipawnToWinPercent(cp);
      expect(value).toBeGreaterThan(97.5);
      expect(value).toBe(centipawnToWinPercent(1000));
    }), { numRuns: 100 });

    await fc.assert(fc.property(fc.double({ min: -200000, max: -1000, noNaN: true }), (cp) => {
      const value = centipawnToWinPercent(cp);
      expect(value).toBeLessThan(2.5);
      expect(value).toBe(centipawnToWinPercent(-1000));
    }), { numRuns: 100 });
  });
});

describe('PBT: moveAccuracyFromWinPercent', () => {
  it('stays in bounds, returns 100 without loss, and matches the Lichess specification', async () => {
    await fc.assert(fc.property(winPercentArb, winPercentArb, (before, after) => {
      const actual = moveAccuracyFromWinPercent(before, after);
      expect(Number.isFinite(actual)).toBe(true);
      expect(actual).toBeGreaterThanOrEqual(0);
      expect(actual).toBeLessThanOrEqual(100);
      if (after >= before) {
        expect(actual).toBe(100);
      } else {
        expect(Math.abs(actual - specMoveAccuracy(before, after))).toBeLessThan(1e-9);
      }
    }), { numRuns: 250 });
  });

  it('is monotonic in the remaining win percentage', async () => {
    await fc.assert(fc.property(winPercentArb, winPercentArb, winPercentArb, (before, x, y) => {
      const low = Math.min(x, y);
      const high = Math.max(x, y);
      expect(moveAccuracyFromWinPercent(before, high))
        .toBeGreaterThanOrEqual(moveAccuracyFromWinPercent(before, low));
    }), { numRuns: 200 });
  });
});

describe('PBT: computeReviewMoveQuality', () => {
  it('keeps values bounded, uses eval before as best eval, and handles terminal outcomes', async () => {
    await fc.assert(fc.property(reviewParamsArb, (params) => {
      const quality = computeReviewMoveQuality(params);
      expect(Number.isFinite(quality.winPercentBefore)).toBe(true);
      expect(Number.isFinite(quality.winPercentAfter)).toBe(true);
      expect(Number.isFinite(quality.moveAccuracy)).toBe(true);
      expect(quality.winPercentBefore).toBeGreaterThanOrEqual(0);
      expect(quality.winPercentBefore).toBeLessThanOrEqual(100);
      expect(quality.winPercentAfter).toBeGreaterThanOrEqual(0);
      expect(quality.winPercentAfter).toBeLessThanOrEqual(100);
      expect(quality.moveAccuracy).toBeGreaterThanOrEqual(0);
      expect(quality.moveAccuracy).toBeLessThanOrEqual(100);
      expect(quality.bestEvalWhite).toBe(params.evalBeforeWhite);

      if (params.isCheckmateAfter) {
        expect(quality.playedEvalWhite).toBe(params.color === 'white' ? MATE_SCORE : -MATE_SCORE);
        expect(quality.winPercentAfter).toBeGreaterThan(97);
        expect(quality.moveAccuracy).toBe(100);
      } else if (params.isTerminalDrawAfter) {
        expect(quality.playedEvalWhite).toBe(0);
        expect(quality.winPercentAfter).toBe(50);
      } else {
        const sign = params.color === 'white' ? 1 : -1;
        const expectedBefore = specWinPercent(params.evalBeforeWhite * sign);
        const expectedAfter = specWinPercent(params.afterEvalWhite * sign);
        expect(Math.abs(quality.winPercentBefore - expectedBefore)).toBeLessThan(1e-9);
        expect(Math.abs(quality.winPercentAfter - expectedAfter)).toBeLessThan(1e-9);
        const expectedAccuracy = expectedAfter >= expectedBefore
          ? 100
          : specMoveAccuracy(expectedBefore, expectedAfter);
        expect(Math.abs(quality.moveAccuracy - expectedAccuracy)).toBeLessThan(1e-9);
      }
    }), { numRuns: 300 });
  });

  it('complements win percentages for opposite movers on the same eval', async () => {
    await fc.assert(fc.property(evalArb, evalArb, (before, after) => {
      const white = computeReviewMoveQuality({
        color: 'white',
        evalBeforeWhite: before,
        afterEvalWhite: after,
        isCheckmateAfter: false,
        isTerminalDrawAfter: false,
        isExactBestMove: false,
      });
      const black = computeReviewMoveQuality({
        color: 'black',
        evalBeforeWhite: before,
        afterEvalWhite: after,
        isCheckmateAfter: false,
        isTerminalDrawAfter: false,
        isExactBestMove: false,
      });

      expect(Math.abs(white.winPercentBefore + black.winPercentBefore - 100)).toBeLessThan(1e-9);
      expect(Math.abs(white.winPercentAfter + black.winPercentAfter - 100)).toBeLessThan(1e-9);
      expect(Math.max(white.moveAccuracy, black.moveAccuracy)).toBe(100);
    }), { numRuns: 200 });
  });

  it('mirrors win percent and accuracy under color-inverted evals', async () => {
    await fc.assert(fc.property(evalArb, evalArb, (before, after) => {
      const white = computeReviewMoveQuality({
        color: 'white',
        evalBeforeWhite: before,
        afterEvalWhite: after,
        isCheckmateAfter: false,
        isTerminalDrawAfter: false,
        isExactBestMove: false,
      });
      const black = computeReviewMoveQuality({
        color: 'black',
        evalBeforeWhite: -before,
        afterEvalWhite: -after,
        isCheckmateAfter: false,
        isTerminalDrawAfter: false,
        isExactBestMove: false,
      });

      expect(Math.abs(white.winPercentBefore - black.winPercentBefore)).toBeLessThan(1e-9);
      expect(Math.abs(white.winPercentAfter - black.winPercentAfter)).toBeLessThan(1e-9);
      expect(Math.abs(white.moveAccuracy - black.moveAccuracy)).toBeLessThan(1e-9);
    }), { numRuns: 200 });
  });

  it('maps a White advantage to a losing win percent for Black', async () => {
    await fc.assert(fc.property(fc.double({ min: 301, max: 100000, noNaN: true }), (whiteAdvantage) => {
      const quality = computeReviewMoveQuality({
        color: 'black',
        evalBeforeWhite: whiteAdvantage,
        afterEvalWhite: whiteAdvantage,
        isCheckmateAfter: false,
        isTerminalDrawAfter: false,
        isExactBestMove: false,
      });
      expect(quality.winPercentBefore).toBeLessThan(25);
    }), { numRuns: 100 });
  });
});

describe('PBT: computeAccuracy', () => {
  const accuracyMoveArb = fc.record({
    accuracy: fc.oneof(
      fc.double({ min: 0, max: 100, noNaN: true }),
      fc.constantFrom(0, 1, 50, 100),
    ),
    before: fc.double({ min: 0, max: 100, noNaN: true }),
    after: fc.double({ min: 0, max: 100, noNaN: true }),
  });

  it('always returns a finite integer in bounds', async () => {
    await fc.assert(fc.property(
      fc.array(accuracyMoveArb, { minLength: 1, maxLength: 60 }),
      (specs) => {
        const moves = specs.map((spec, index) => createAnalyzedMove(
          'white',
          spec.accuracy,
          spec.before,
          spec.after,
          'best',
          index,
        ));
        const accuracy = computeAccuracy(moves, 'white');
        expect(Number.isFinite(accuracy)).toBe(true);
        expect(Number.isInteger(accuracy)).toBe(true);
        expect(accuracy).toBeGreaterThanOrEqual(0);
        expect(accuracy).toBeLessThanOrEqual(100);
      },
    ), { numRuns: 120 });
  });

  it('is permutation invariant on a flat win-percent series', async () => {
    const shuffledCaseArb = fc.array(
      fc.record({
        accuracy: fc.oneof(
          fc.double({ min: 0, max: 100, noNaN: true }),
          fc.constantFrom(0, 1, 50, 100),
        ),
      }),
      { minLength: 2, maxLength: 30 },
    ).chain((specs) => {
      const moves = specs.map((spec, index) => createAnalyzedMove(
        'white',
        spec.accuracy,
        50,
        50,
        'best',
        index,
      ));
      return fc.shuffledSubarray(moves, {
        minLength: moves.length,
        maxLength: moves.length,
      }).map((shuffled) => ({ moves, shuffled }));
    });

    await fc.assert(fc.property(shuffledCaseArb, ({ moves, shuffled }) => {
      expect(computeAccuracy(shuffled, 'white')).toBe(computeAccuracy(moves, 'white'));
    }), { numRuns: 120 });
  });

  it('does not increase when one blunder move is added', async () => {
    await fc.assert(fc.property(
      fc.array(fc.double({ min: 50, max: 100, noNaN: true }), { minLength: 1, maxLength: 40 }),
      fc.double({ min: 0, max: 20, noNaN: true }),
      (goodAccuracies, blunderAccuracy) => {
        const baseMoves = goodAccuracies.map((accuracy, index) => createAnalyzedMove(
          'white',
          accuracy,
          50,
          50,
          'best',
          index,
        ));
        const withBlunder = [
          ...baseMoves,
          createAnalyzedMove('white', blunderAccuracy, 50, 50, 'blunder', baseMoves.length),
        ];
        expect(computeAccuracy(withBlunder, 'white'))
          .toBeLessThanOrEqual(computeAccuracy(baseMoves, 'white') + 1);
      },
    ), { numRuns: 120 });

    await fc.assert(fc.property(fc.double({ min: 0, max: 20, noNaN: true }), (blunderAccuracy) => {
      const moves = [
        ...Array.from({ length: 5 }, (_, index) => createAnalyzedMove('white', 100, 50, 50, 'best', index)),
        createAnalyzedMove('white', blunderAccuracy, 50, 50, 'blunder', 5),
      ];
      expect(computeAccuracy(moves, 'white')).toBeLessThan(100);
    }), { numRuns: 80 });
  });
});

function allLegalMoves(state: GameState): Array<{ from: Position; to: Position }> {
  const moves: Array<{ from: Position; to: Position }> = [];
  for (const { pos } of getAllPieces(state.board, state.turn)) {
    for (const to of getLegalMoves(state.board, pos)) {
      moves.push({
        from: { row: pos.row, col: pos.col },
        to: { row: to.row, col: to.col },
      });
    }
  }
  return moves;
}

function sameSquares(a: { from: Position; to: Position }, b: { from: Position; to: Position }): boolean {
  return a.from.row === b.from.row
    && a.from.col === b.from.col
    && a.to.row === b.to.row
    && a.to.col === b.to.col;
}

function snapshotKey(snapshot: AnalysisPositionSnapshot): string {
  const serialized = serializeAnalysisPosition(snapshot);
  return `${serialized.position}#${serialized.counting ?? ''}`;
}

type ScriptedResult = Pick<
  PositionAnalysisResult,
  'evaluation' | 'bestMove' | 'principalVariation' | 'stats'
>;

interface ScriptedStep {
  color: PieceColor;
  beforeEval: number;
  afterEval: number;
  isCheckmateAfter: boolean;
  isTerminalDrawAfter: boolean;
}

interface ScriptedRollout {
  moves: Move[];
  results: Map<string, ScriptedResult>;
  steps: ScriptedStep[];
}

function buildScriptedRollout(picks: number[], evalValues: number[]): ScriptedRollout {
  let state = createInitialGameState(0, 0);
  const moves: Move[] = [];
  const states: GameState[] = [state];
  const legalByPly: Array<Array<{ from: Position; to: Position }>> = [];

  for (let index = 0; index < picks.length; index += 1) {
    if (state.gameOver) break;
    const legal = allLegalMoves(state);
    if (legal.length === 0) break;
    legalByPly.push(legal);
    const chosen = legal[picks[index] % legal.length];
    const next = makeMove(state, chosen.from, chosen.to);
    if (!next) break;
    moves.push({ from: chosen.from, to: chosen.to });
    state = next;
    states.push(state);
    if (state.gameOver) break;
  }

  const stateKeys = states.map((current) => snapshotKey({
    board: current.board,
    turn: current.turn,
    counting: current.counting,
  }));
  const results = new Map<string, ScriptedResult>();
  for (let index = 0; index < states.length; index += 1) {
    if (results.has(stateKeys[index])) continue;
    const current = states[index];
    const legal = index < legalByPly.length
      ? legalByPly[index]
      : (current.gameOver ? [] : allLegalMoves(current));
    let bestMove: { from: Position; to: Position } | null = null;
    if (legal.length > 0) {
      let preferredIndex = -1;
      if (index < moves.length && index % 2 === 0) {
        const played = moves[index];
        preferredIndex = legal.findIndex((candidate) => sameSquares(candidate, played));
      }
      const pickIndex = preferredIndex >= 0
        ? preferredIndex
        : ((index * 7 + 3) % legal.length);
      bestMove = legal[pickIndex] ?? null;
    }

    results.set(stateKeys[index], {
      evaluation: evalValues[index] ?? 0,
      bestMove,
      principalVariation: [],
      stats: { source: 'local' as const, depth: 3 },
    });
  }

  const steps: ScriptedStep[] = moves.map((_, index) => {
    const before = states[index];
    const after = states[index + 1];
    return {
      color: before.turn,
      beforeEval: results.get(stateKeys[index])?.evaluation ?? 0,
      afterEval: results.get(stateKeys[index + 1])?.evaluation ?? 0,
      isCheckmateAfter: after.isCheckmate,
      isTerminalDrawAfter: after.isDraw || after.isStalemate,
    };
  });

  return { moves, results, steps };
}

describe('PBT: analyzeGameWithPositionEngine', () => {
  const picksArb = fc.array(fc.integer({ min: 0, max: 999 }), { minLength: 1, maxLength: 12 });
  const evalValuesArb = fc.array(evalArb, { minLength: 13, maxLength: 13 });

  it('matches the specification and keeps prefixes local', async () => {
    await fc.assert(fc.property(picksArb, evalValuesArb, async (picks, evalValues) => {
      const rollout = buildScriptedRollout(picks, evalValues);
      if (rollout.moves.length === 0) return;
      const analyze = async (snapshot: AnalysisPositionSnapshot): Promise<ScriptedResult> => {
        const result = rollout.results.get(snapshotKey(snapshot));
        if (!result) throw new Error('Unexpected snapshot in scripted rollout.');
        return result;
      };

      const full = await analyzeGameWithPositionEngine(rollout.moves, analyze);
      const prefixLength = Math.max(1, Math.floor(rollout.moves.length / 2));
      const prefixMoves = rollout.moves.slice(0, prefixLength);
      const prefix = await analyzeGameWithPositionEngine(prefixMoves, analyze);

      expect(full.moves).toHaveLength(rollout.moves.length);
      expect(full.evaluations).toHaveLength(rollout.moves.length + 1);
      expect(prefix.moves).toHaveLength(prefixLength);
      expect(prefix.evaluations).toHaveLength(prefixLength + 1);
      expect(prefix.moves).toEqual(full.moves.slice(0, prefixLength));
      expect(prefix.evaluations).toEqual(full.evaluations.slice(0, prefixLength + 1));
      expect(prefix.evaluations[0]).toBe(rollout.steps[0].beforeEval);

      for (let index = 0; index < prefixLength; index += 1) {
        const step = rollout.steps[index];
        const reviewed = prefix.moves[index];
        const sign = step.color === 'white' ? 1 : -1;
        const expectedPlayedEvalWhite = step.isCheckmateAfter
          ? (step.color === 'white' ? MATE_SCORE : -MATE_SCORE)
          : step.isTerminalDrawAfter
            ? 0
            : step.afterEval;
        const expectedBefore = specWinPercent(step.beforeEval * sign);
        const expectedAfter = specWinPercent(expectedPlayedEvalWhite * sign);
        const expectedAccuracy = expectedAfter >= expectedBefore
          ? 100
          : specMoveAccuracy(expectedBefore, expectedAfter);

        expect(reviewed.evalBefore).toBe(step.beforeEval);
        expect(reviewed.evalAfter).toBe(expectedPlayedEvalWhite);
        expect(reviewed.bestEval).toBe(step.beforeEval);
        expect(Math.abs(reviewed.winPercentBefore - expectedBefore)).toBeLessThan(1e-9);
        expect(Math.abs(reviewed.winPercentAfter - expectedAfter)).toBeLessThan(1e-9);
        expect(Math.abs(reviewed.moveAccuracy - expectedAccuracy)).toBeLessThan(1e-9);
        expect(prefix.evaluations[index + 1]).toBe(expectedPlayedEvalWhite);
      }
    }), { numRuns: 50 });
  });
});

function expectedDrawPliesFromModel(side: 'w' | 'b', counting: CountingState | null): number | null {
  if (!counting || !(counting.type === 'pieces_honor' || counting.active === true)) {
    return null;
  }

  const countingSide = counting.countingColor === 'white' ? 'w' : 'b';
  const strongerSide = counting.strongerColor === 'white' ? 'w' : 'b';
  let turn = side;
  let countedMovesMade = 0;

  for (let ply = 1; ply <= 20000; ply += 1) {
    if (counting.type === 'pieces_honor' && counting.finalAttackPending && turn === strongerSide) {
      return ply;
    }
    if (turn === countingSide) {
      countedMovesMade += 1;
    }
    if (counting.currentCount + countedMovesMade > counting.limit) {
      return ply;
    }
    turn = turn === 'w' ? 'b' : 'w';
  }

  return 20000;
}

function engineDrawPlyFromFen(tokens: string[]): number | null {
  if (tokens.length !== 6) return null;
  const limit = Number(tokens[3]);
  const startCountingPly = Number(tokens[4]);
  if (!Number.isInteger(limit) || !Number.isInteger(startCountingPly)) return null;
  for (let ply = 1; ply <= 20000; ply += 1) {
    if (startCountingPly + ply > limit) return ply;
  }
  return null;
}

describe('PBT: serializeEngineFen with counting oracle', () => {
  const countingTypeArb: fc.Arbitrary<'board_honor' | 'pieces_honor'> = fc.constantFrom(
    'board_honor',
    'pieces_honor',
  );
  const countingArb: fc.Arbitrary<CountingState> = fc.record({
    limit: fc.integer({ min: 1, max: 120 }),
    type: countingTypeArb,
    active: fc.boolean(),
    countingColor: colorArb,
  }).chain((base) => fc.record({
    currentCount: fc.oneof(
      fc.integer({ min: 0, max: base.limit }),
      fc.constant(base.limit),
      fc.constant(Math.max(0, base.limit - 1)),
    ),
    finalAttackPending: fc.boolean(),
  }).map((rest): CountingState => ({
    active: base.active,
    type: base.type,
    countingColor: base.countingColor,
    strongerColor: base.countingColor === 'white' ? 'black' : 'white',
    currentCount: rest.currentCount,
    limit: base.limit,
    finalAttackPending: base.type === 'pieces_honor' && rest.currentCount === base.limit
      ? rest.finalAttackPending
      : false,
  })));
  const countingOptionArb: fc.Arbitrary<CountingState | null> = fc.oneof(
    fc.constant(null),
    countingArb,
  );
  const pieceTypeArb: fc.Arbitrary<PieceType> = fc.constantFrom('K', 'M', 'S', 'R', 'N', 'P', 'PM');
  const pieceArb: fc.Arbitrary<Piece> = fc.record({
    type: pieceTypeArb,
    color: colorArb,
  });
  const cellArb = fc.oneof(fc.constant(null), pieceArb);
  const boardArb: fc.Arbitrary<Board> = fc.array(
    fc.array(cellArb, { minLength: 8, maxLength: 8 }),
    { minLength: 8, maxLength: 8 },
  );
  const malformedCountingArb = fc.oneof(
    fc.constantFrom('null', '123', '"text"', '{}', '[]', 'bad', ''),
    fc.string({ maxLength: 12 }).filter((value) => {
      if (!value) return true;
      try {
        const parsed = JSON.parse(value) as unknown;
        if (parsed === null || typeof parsed !== 'object') return true;
        const record = parsed as { type?: unknown; active?: unknown };
        return !(record.type === 'pieces_honor' || record.active === true);
      } catch {
        return true;
      }
    }),
  );

  it('encodes inactive counting with no counting fields', async () => {
    await fc.assert(fc.property(countingOptionArb, sideArb, (counting, side) => {
      const expected = expectedDrawPliesFromModel(side, counting);
      const fen = serializeEngineFen(
        `8/8/8/8/8/8/8/4K2k ${side}`,
        counting ? JSON.stringify(counting) : null,
      );
      const tokens = fen.split(/\s+/);
      if (expected === null) {
        expect(tokens).toEqual(['8/8/8/8/8/8/8/4K2k', side, '-', '-', '0', '1']);
      } else {
        expect(tokens[0]).toBe('8/8/8/8/8/8/8/4K2k');
        expect(tokens[1]).toBe(side);
        expect(tokens[2]).toBe('-');
        expect(Number.isInteger(Number(tokens[3]))).toBe(true);
        expect(tokens[4]).toBe('1');
        expect(tokens[5]).toBe('1');
        expect(engineDrawPlyFromFen(tokens)).toBe(expected);
      }
    }), { numRuns: 300 });
  });

  it('round-trips arbitrary boards through engine fen serialization', async () => {
    await fc.assert(fc.property(boardArb, sideArb, countingOptionArb, (board, side, counting) => {
      const position = `${serializeBoardPosition(board)} ${side}`;
      const fen = serializeEngineFen(position, counting ? JSON.stringify(counting) : null);
      const tokens = fen.split(/\s+/);
      expect(tokens).toHaveLength(6);
      expect(tokens[0]).not.toMatch(/[fF]/);
      expect(tokens[1]).toBe(side);
      expect(tokens[2]).toBe('-');

      const parsed = deserializeAnalysisPosition(fen, null);
      expect(parsed).not.toBeNull();
      if (!parsed) return;
      expect(parsed.turn).toBe(side === 'w' ? 'white' : 'black');
      expect(serializeBoardPosition(parsed.board)).toBe(tokens[0]);
    }), { numRuns: 120 });
  });

  it('never throws on malformed counting json', async () => {
    await fc.assert(fc.property(malformedCountingArb, (badCounting) => {
      const fen = serializeEngineFen('8/8/8/8/8/8/8/4K2k w', badCounting);
      expect(fen).toBe('8/8/8/8/8/8/8/4K2k w - - 0 1');
    }), { numRuns: 120 });
  });
});

type CountingPhase =
  | 'no-counting'
  | 'passive-board'
  | 'active-board'
  | 'pieces-honor'
  | 'final-attack'
  | 'count-draw';

interface CountingModel {
  phase: CountingPhase;
  turn: PieceColor;
  limit: number;
  currentCount: number;
  countingColor: PieceColor;
  strongerColor: PieceColor;
  finalAttackPending: boolean;
}

interface CountingReal {
  counting: CountingState | null;
  turn: PieceColor;
  isTerminalDraw: boolean;
}

function otherColor(color: PieceColor): PieceColor {
  return color === 'white' ? 'black' : 'white';
}

function initialCountingModel(): CountingModel {
  return {
    phase: 'no-counting',
    turn: 'white',
    limit: 64,
    currentCount: 0,
    countingColor: 'black',
    strongerColor: 'white',
    finalAttackPending: false,
  };
}

function initialCountingReal(): CountingReal {
  return {
    counting: null,
    turn: 'white',
    isTerminalDraw: false,
  };
}

function modelCountingState(model: Readonly<CountingModel>): CountingState | null {
  switch (model.phase) {
    case 'no-counting':
    case 'count-draw':
      return null;
    case 'passive-board':
      return {
        active: false,
        type: 'board_honor',
        countingColor: model.countingColor,
        strongerColor: model.strongerColor,
        currentCount: model.currentCount,
        limit: model.limit,
        finalAttackPending: false,
      };
    case 'active-board':
      return {
        active: true,
        type: 'board_honor',
        countingColor: model.countingColor,
        strongerColor: model.strongerColor,
        currentCount: model.currentCount,
        limit: model.limit,
        finalAttackPending: false,
      };
    case 'pieces-honor':
      return {
        active: true,
        type: 'pieces_honor',
        countingColor: model.countingColor,
        strongerColor: model.strongerColor,
        currentCount: model.currentCount,
        limit: model.limit,
        finalAttackPending: false,
      };
    case 'final-attack':
      return {
        active: true,
        type: 'pieces_honor',
        countingColor: model.countingColor,
        strongerColor: model.strongerColor,
        currentCount: model.currentCount,
        limit: model.limit,
        finalAttackPending: true,
      };
  }
}

function assertModelRealMatch(model: Readonly<CountingModel>, real: Readonly<CountingReal>): void {
  expect(real.turn).toBe(model.turn);
  expect(real.counting).toEqual(modelCountingState(model));
  expect(real.isTerminalDraw).toBe(model.phase === 'count-draw');
}

function applyModelTick(model: CountingModel): void {
  const mover = model.turn;
  switch (model.phase) {
    case 'no-counting':
    case 'passive-board':
      break;
    case 'active-board':
      if (mover === model.countingColor) {
        model.currentCount += 1;
        if (model.currentCount > model.limit) {
          model.phase = 'count-draw';
        }
      }
      break;
    case 'pieces-honor':
      if (mover === model.countingColor) {
        model.currentCount += 1;
        if (model.currentCount > model.limit) {
          model.phase = 'count-draw';
        } else if (model.currentCount === model.limit) {
          model.phase = 'final-attack';
          model.finalAttackPending = true;
        }
      }
      break;
    case 'final-attack':
      model.finalAttackPending = false;
      model.phase = 'count-draw';
      break;
    case 'count-draw':
      break;
  }
  model.turn = otherColor(model.turn);
}

function applyRealTick(real: CountingReal): void {
  if (real.isTerminalDraw) {
    real.turn = otherColor(real.turn);
    return;
  }

  const mover = real.turn;
  const counting = real.counting;
  let draw = false;

  if (counting) {
    if (counting.active && mover === counting.countingColor) {
      const nextCount = counting.currentCount + 1;
      if (counting.type === 'board_honor') {
        if (nextCount > counting.limit) {
          draw = true;
        } else {
          counting.currentCount = nextCount;
        }
      } else if (nextCount > counting.limit) {
        draw = true;
      } else {
        counting.currentCount = nextCount;
        if (nextCount === counting.limit) {
          counting.finalAttackPending = true;
        }
      }
    } else if (
      counting.type === 'pieces_honor'
      && counting.finalAttackPending
      && mover === counting.strongerColor
    ) {
      counting.finalAttackPending = false;
      draw = true;
    }
  }

  if (draw) {
    real.counting = null;
    real.isTerminalDraw = true;
  }
  real.turn = otherColor(real.turn);
}

function verifyTick(
  model: Readonly<CountingModel>,
  real: Readonly<CountingReal>,
  mover: PieceColor,
  evalBeforeWhite: number,
  afterEvalWhite: number,
): void {
  assertModelRealMatch(model, real);

  const sideChar = model.turn === 'white' ? 'w' : 'b';
  const position = `k7/8/8/8/8/5K1R/8/8 ${sideChar}`;
  const fen = serializeEngineFen(position, real.counting ? JSON.stringify(real.counting) : null);
  const tokens = fen.split(/\s+/);
  expect(tokens).toHaveLength(6);
  expect(tokens[0]).toBe('k7/8/8/8/8/5K1R/8/8');
  expect(tokens[1]).toBe(sideChar);
  expect(tokens[2]).toBe('-');
  expect(tokens[5]).toBe('1');

  const expectedDraw = expectedDrawPliesFromModel(sideChar, modelCountingState(model));
  if (expectedDraw === null) {
    expect(tokens[3]).toBe('-');
    expect(tokens[4]).toBe('0');
  } else {
    expect(tokens[3]).toBe(String(expectedDraw));
    expect(tokens[4]).toBe('1');
    expect(engineDrawPlyFromFen(tokens)).toBe(expectedDraw);
  }

  const quality = computeReviewMoveQuality({
    color: mover,
    evalBeforeWhite,
    afterEvalWhite,
    isCheckmateAfter: false,
    isTerminalDrawAfter: real.isTerminalDraw,
    isExactBestMove: false,
  });

  if (real.isTerminalDraw) {
    expect(quality.playedEvalWhite).toBe(0);
    expect(quality.winPercentAfter).toBe(50);
  } else {
    const sign = mover === 'white' ? 1 : -1;
    const expectedBefore = specWinPercent(evalBeforeWhite * sign);
    const expectedAfter = specWinPercent(afterEvalWhite * sign);
    expect(Math.abs(quality.winPercentBefore - expectedBefore)).toBeLessThan(1e-9);
    expect(Math.abs(quality.winPercentAfter - expectedAfter)).toBeLessThan(1e-9);
    const expectedAccuracy = expectedAfter >= expectedBefore
      ? 100
      : specMoveAccuracy(expectedBefore, expectedAfter);
    expect(Math.abs(quality.moveAccuracy - expectedAccuracy)).toBeLessThan(1e-9);
  }
}

class EnterBoardHonorCommand implements Command<CountingModel, CountingReal> {
  constructor(private readonly active: boolean) {}

  check(): boolean {
    return true;
  }

  run(model: CountingModel, real: CountingReal): void {
    model.phase = this.active ? 'active-board' : 'passive-board';
    model.limit = 64;
    model.currentCount = 0;
    model.countingColor = 'black';
    model.strongerColor = 'white';
    model.finalAttackPending = false;
    real.counting = {
      active: this.active,
      type: 'board_honor',
      countingColor: 'black',
      strongerColor: 'white',
      currentCount: 0,
      limit: 64,
      finalAttackPending: false,
    };
    real.isTerminalDraw = false;
    assertModelRealMatch(model, real);
  }

  toString(): string {
    return `EnterBoardHonor(${this.active})`;
  }
}

class EnterPiecesHonorCommand implements Command<CountingModel, CountingReal> {
  check(): boolean {
    return true;
  }

  run(model: CountingModel, real: CountingReal): void {
    model.phase = 'pieces-honor';
    model.limit = 16;
    model.currentCount = 3;
    model.countingColor = 'black';
    model.strongerColor = 'white';
    model.finalAttackPending = false;
    real.counting = {
      active: true,
      type: 'pieces_honor',
      countingColor: 'black',
      strongerColor: 'white',
      currentCount: 3,
      limit: 16,
      finalAttackPending: false,
    };
    real.isTerminalDraw = false;
    assertModelRealMatch(model, real);
  }

  toString(): string {
    return 'EnterPiecesHonor';
  }
}

class SetCountingClockCommand implements Command<CountingModel, CountingReal> {
  constructor(private readonly nextCount: number) {}

  check(model: Readonly<CountingModel>): boolean {
    return model.phase === 'pieces-honor';
  }

  run(model: CountingModel, real: CountingReal): void {
    const clampedCount = Math.min(15, Math.max(0, this.nextCount));
    model.currentCount = clampedCount;
    model.finalAttackPending = false;
    if (real.counting && real.counting.type === 'pieces_honor') {
      real.counting.currentCount = clampedCount;
      real.counting.finalAttackPending = false;
    }
    assertModelRealMatch(model, real);
  }

  toString(): string {
    return `SetCountingClock(${this.nextCount})`;
  }
}

class PlayTickCommand implements Command<CountingModel, CountingReal> {
  constructor(
    private readonly evalBeforeWhite: number,
    private readonly afterEvalWhite: number,
  ) {}

  check(model: Readonly<CountingModel>): boolean {
    return model.phase !== 'count-draw';
  }

  run(model: CountingModel, real: CountingReal): void {
    const mover = model.turn;
    applyModelTick(model);
    applyRealTick(real);
    verifyTick(model, real, mover, this.evalBeforeWhite, this.afterEvalWhite);
  }

  toString(): string {
    return 'PlayTick';
  }
}

const countingCommandArbs: readonly fc.Arbitrary<Command<CountingModel, CountingReal>>[] = [
  fc.boolean().map((active): Command<CountingModel, CountingReal> => new EnterBoardHonorCommand(active)),
  fc.constant(null).map((): Command<CountingModel, CountingReal> => new EnterPiecesHonorCommand()),
  fc.integer({ min: 0, max: 15 }).map((nextCount): Command<CountingModel, CountingReal> => new SetCountingClockCommand(nextCount)),
  fc.record({
    evalBeforeWhite: evalArb,
    afterEvalWhite: evalArb,
  }).map(({ evalBeforeWhite, afterEvalWhite }): Command<CountingModel, CountingReal> => (
    new PlayTickCommand(evalBeforeWhite, afterEvalWhite)
  )),
];

describe('MBT: counting state machine', () => {
  it('matches the model across generated command sequences', async () => {
    await fc.assert(fc.property(
      fc.commands<CountingModel, CountingReal>(countingCommandArbs, { maxCommands: 24 }),
      (commands) => {
        fc.modelRun(() => ({
          model: initialCountingModel(),
          real: initialCountingReal(),
        }), commands);
      },
    ), { numRuns: 120 });
  });

  it('covers every modeled phase and transition deterministically', () => {
    const model = initialCountingModel();
    const real = initialCountingReal();
    const phases = new Set<CountingPhase>([model.phase]);
    const edges = new Set<string>();

    const step = (command: Command<CountingModel, CountingReal>): void => {
      expect(command.check(model)).toBe(true);
      const before = model.phase;
      command.run(model, real);
      phases.add(model.phase);
      edges.add(`${before}=>${model.phase}`);
    };

    step(new EnterBoardHonorCommand(false));
    step(new PlayTickCommand(0, 0));
    step(new EnterBoardHonorCommand(true));
    step(new PlayTickCommand(0, 0));

    for (let index = 0; index < 300 && model.phase !== 'count-draw'; index += 1) {
      step(new PlayTickCommand(0, 0));
    }
    expect(model.phase).toBe('count-draw');

    step(new EnterPiecesHonorCommand());
    step(new PlayTickCommand(0, 0));
    step(new SetCountingClockCommand(15));

    for (let index = 0; index < 10 && model.phase === 'pieces-honor'; index += 1) {
      step(new PlayTickCommand(0, 0));
    }
    expect(model.phase).toBe('final-attack');

    step(new PlayTickCommand(0, 0));
    expect(model.phase).toBe('count-draw');

    expect(phases).toEqual(new Set<CountingPhase>([
      'no-counting',
      'passive-board',
      'active-board',
      'pieces-honor',
      'final-attack',
      'count-draw',
    ]));

    const expectedEdges = [
      'no-counting=>passive-board',
      'passive-board=>passive-board',
      'passive-board=>active-board',
      'active-board=>active-board',
      'active-board=>count-draw',
      'count-draw=>pieces-honor',
      'pieces-honor=>pieces-honor',
      'pieces-honor=>final-attack',
      'final-attack=>count-draw',
    ];
    for (const edge of expectedEdges) {
      expect(edges.has(edge)).toBe(true);
    }
    expect(edges.size).toBeGreaterThanOrEqual(expectedEdges.length);
  });
});
