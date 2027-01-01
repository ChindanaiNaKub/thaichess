import { describe, expect, it } from 'vitest';
import * as fc from 'fast-check';
import type { Command } from 'fast-check';
import { createInitialGameState, getAllPieces, getLegalMoves, makeMove } from '../../../shared/engine';
import { moveToUci, uciToMove, type AnalysisPositionSnapshot, type EngineServiceAnalyzeResponse } from '../../../shared/engineAdapter';
import type { GameState, Move, PieceColor } from '../../../shared/types';
import { resolvePositionAnalysisResult } from '../engineGateway';

function allLegalMoves(state: GameState): Move[] {
  const moves: Move[] = [];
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

interface SnapshotPair {
  snapshot: AnalysisPositionSnapshot;
  legalUcis: string[];
}

function buildPair(state: GameState): SnapshotPair {
  return {
    snapshot: {
      board: state.board,
      turn: state.turn,
      counting: state.counting,
    },
    legalUcis: allLegalMoves(state).map((move) => moveToUci(move)),
  };
}

const whiteState = createInitialGameState(0, 0);
const firstWhiteMove = allLegalMoves(whiteState)[0];
if (!firstWhiteMove) throw new Error('Initial position has no legal moves.');
const blackState = makeMove(whiteState, firstWhiteMove.from, firstWhiteMove.to);
if (!blackState) throw new Error('Initial legal move failed.');
const whitePair = buildPair(whiteState);
const blackPair = buildPair(blackState);

function specMateCp(mate: number): number {
  return mate > 0 ? 100000 - Math.abs(mate) : -100000 + Math.abs(mate);
}

const sideArb: fc.Arbitrary<'white' | 'black'> = fc.constantFrom('white', 'black');
const sourceArb: fc.Arbitrary<'service' | 'binary'> = fc.constantFrom('service', 'binary');

describe('resolvePositionAnalysisResult mate scores', () => {
  const state = createInitialGameState(0, 0);
  const snapshot = {
    board: state.board,
    turn: state.turn,
    counting: state.counting,
  };

  it('converts mate distance to mate-scale evaluation instead of using zero cp', () => {
    const result = resolvePositionAnalysisResult(snapshot, { movetimeMs: 250 }, {
      bestMoveUci: 'e3e4',
      pvUci: ['e3e4'],
      evalCp: 0,
      mate: 3,
    }, 'service');

    expect(result.evaluation).toBe(99997);
    expect(result.mate).toBe(3);
  });

  it('handles negative and zero mate values', () => {
    const losing = resolvePositionAnalysisResult(snapshot, { movetimeMs: 250 }, {
      bestMoveUci: 'e3e4',
      pvUci: ['e3e4'],
      evalCp: 0,
      mate: -2,
    }, 'service');
    expect(losing.evaluation).toBe(-99998);
    expect(losing.mate).toBe(-2);

    const zero = resolvePositionAnalysisResult(snapshot, { movetimeMs: 250 }, {
      bestMoveUci: 'e3e4',
      pvUci: ['e3e4'],
      evalCp: 0,
      mate: 0,
    }, 'service');
    expect(zero.evaluation).toBe(-100000);
  });
});

describe('PBT: resolvePositionAnalysisResult', () => {
  const validResponseArb = fc.record({
    side: sideArb,
    moveIndex: fc.integer({ min: 0, max: 100 }),
    evalCp: fc.oneof(
      fc.integer({ min: -3000, max: 3000 }),
      fc.constantFrom(-100000, 0, 100000),
    ),
    mate: fc.oneof(fc.constant(null), fc.integer({ min: -15, max: 15 })),
    depth: fc.integer({ min: 1, max: 30 }),
    nodes: fc.integer({ min: 0, max: 1_000_000 }),
    selDepth: fc.oneof(fc.constant(null), fc.integer({ min: 1, max: 40 })),
    pvUci: fc.array(fc.string({ maxLength: 4 }), { maxLength: 3 }),
    source: sourceArb,
  });

  it('keeps legal moves, passes metadata through, and normalizes perspective and mate scores', async () => {
    await fc.assert(fc.property(validResponseArb, (params) => {
      const pair = params.side === 'white' ? whitePair : blackPair;
      const otherPair = params.side === 'white' ? blackPair : whitePair;
      const legalUci = pair.legalUcis[params.moveIndex % pair.legalUcis.length];
      const response: EngineServiceAnalyzeResponse = {
        bestMoveUci: legalUci,
        pvUci: params.pvUci,
        evalCp: params.evalCp,
        mate: params.mate,
        depth: params.depth,
        selDepth: params.selDepth ?? undefined,
        nodes: params.nodes,
      };

      const result = resolvePositionAnalysisResult(pair.snapshot, { movetimeMs: 100 }, response, params.source);
      const sideFactor = pair.snapshot.turn === 'white' ? 1 : -1;
      const expectedCp = params.mate === null ? params.evalCp : specMateCp(params.mate);
      const expectedEvaluation = sideFactor * expectedCp;

      expect(result.bestMove).toEqual(uciToMove(legalUci));
      expect(result.stats.source).toBe(params.source);
      expect(result.stats.depth).toBe(params.depth);
      expect(result.stats.nodes).toBe(params.nodes);
      expect(result.stats.selDepth).toBe(params.selDepth ?? undefined);
      expect(result.principalVariation).toEqual(params.pvUci);
      expect(result.evaluation).toBe(expectedEvaluation);
      expect(Number.isFinite(result.evaluation)).toBe(true);

      if (params.mate === null) {
        expect(result.mate).toBeNull();
      } else {
        expect(result.mate).toBe(sideFactor * params.mate);
        expect(Math.abs(result.evaluation)).toBeGreaterThanOrEqual(99000);
        expect(Math.sign(result.evaluation)).toBe(Math.sign(expectedEvaluation));
      }

      const otherLegalUci = otherPair.legalUcis[0];
      const otherResult = resolvePositionAnalysisResult(otherPair.snapshot, { movetimeMs: 100 }, {
        ...response,
        bestMoveUci: otherLegalUci,
      }, params.source);
      expect(result.evaluation + otherResult.evaluation).toBe(0);
      if (params.mate === null) {
        expect(otherResult.mate).toBeNull();
      } else {
        expect((result.mate ?? 0) + (otherResult.mate ?? 0)).toBe(0);
      }
    }), { numRuns: 60 });
  });

  const badMoveArb: fc.Arbitrary<string | null> = fc.oneof(
    fc.constant(null),
    fc.constantFrom('(none)', 'z0z1', 'i0i1', 'a0b1', 'a9a8', 'x1y2'),
  );

  it('handles missing and invalid moves according to the fallback contract', async () => {
    const invalidCaseArb = fc.record({
      side: sideArb,
      badMove: badMoveArb,
      evalCp: fc.integer({ min: -3000, max: 3000 }),
      mate: fc.oneof(fc.constant(null), fc.integer({ min: -15, max: 15 })),
      source: sourceArb,
      allowLocalFallback: fc.boolean(),
    });

    await fc.assert(fc.property(invalidCaseArb, (params) => {
      const pair = params.side === 'white' ? whitePair : blackPair;
      const response: EngineServiceAnalyzeResponse = {
        bestMoveUci: params.badMove,
        pvUci: ['z0z1'],
        evalCp: params.evalCp,
        mate: params.mate,
        depth: 8,
        nodes: 500,
      };
      const options = { allowLocalFallback: params.allowLocalFallback };

      if (params.badMove === null) {
        const result = resolvePositionAnalysisResult(pair.snapshot, { movetimeMs: 100 }, response, params.source, options);
        const sideFactor = pair.snapshot.turn === 'white' ? 1 : -1;
        const expectedCp = params.mate === null ? params.evalCp : specMateCp(params.mate);
        expect(result.bestMove).toBeNull();
        expect(result.stats.source).toBe(params.source);
        expect(result.evaluation).toBe(sideFactor * expectedCp);
        expect(result.mate).toBe(params.mate === null ? null : sideFactor * params.mate);
        return;
      }

      if (params.allowLocalFallback) {
        const result = resolvePositionAnalysisResult(pair.snapshot, { movetimeMs: 100 }, response, params.source, options);
        expect(result.stats.source).toBe('local');
        expect(result.bestMove).not.toBeNull();
        expect(Number.isFinite(result.evaluation)).toBe(true);
        return;
      }

      let thrown: unknown = null;
      try {
        resolvePositionAnalysisResult(pair.snapshot, { movetimeMs: 100 }, response, params.source, options);
      } catch (error) {
        thrown = error;
      }
      expect(thrown).toBeInstanceOf(Error);
    }), { numRuns: 40 });
  });
});

interface PerspectiveModel {
  turn: PieceColor;
  steps: number;
  lastEvaluation: number | null;
  lastMate: number | null;
}

interface PerspectiveReal {
  white: SnapshotPair;
  black: SnapshotPair;
}

function initialPerspectiveModel(): PerspectiveModel {
  return {
    turn: 'white',
    steps: 0,
    lastEvaluation: null,
    lastMate: null,
  };
}

function initialPerspectiveReal(): PerspectiveReal {
  return { white: whitePair, black: blackPair };
}

function otherTurn(color: PieceColor): PieceColor {
  return color === 'white' ? 'black' : 'white';
}

class RunEngineScoreCommand implements Command<PerspectiveModel, PerspectiveReal> {
  constructor(
    readonly switchTurn: boolean,
    readonly evalCp: number,
    readonly mate: number | null,
    readonly source: 'service' | 'binary',
    readonly moveIndex: number,
  ) {}

  check(): boolean {
    return true;
  }

  run(model: PerspectiveModel, real: PerspectiveReal): void {
    if (this.switchTurn) {
      model.turn = otherTurn(model.turn);
    }
    model.steps += 1;

    const pair = model.turn === 'white' ? real.white : real.black;
    const legalUci = pair.legalUcis[this.moveIndex % pair.legalUcis.length];
    const sideFactor = model.turn === 'white' ? 1 : -1;
    const expectedCp = this.mate === null ? this.evalCp : specMateCp(this.mate);
    const expectedEvaluation = sideFactor * expectedCp;

    const result = resolvePositionAnalysisResult(pair.snapshot, { movetimeMs: 250 }, {
      bestMoveUci: legalUci,
      pvUci: [legalUci],
      evalCp: this.evalCp,
      mate: this.mate,
      depth: 12,
      nodes: 1000,
    }, this.source);

    expect(result.evaluation).toBe(expectedEvaluation);
    expect(result.mate).toBe(this.mate === null ? null : sideFactor * this.mate);
    expect(result.bestMove).toEqual(uciToMove(legalUci));
    expect(result.stats.source).toBe(this.source);
    if (this.mate !== null) {
      expect(Math.abs(result.evaluation)).toBeGreaterThanOrEqual(99000);
    }

    model.lastEvaluation = result.evaluation;
    model.lastMate = result.mate ?? null;
  }

  toString(): string {
    return `RunEngineScore(switch=${this.switchTurn}, mate=${String(this.mate)}, source=${this.source})`;
  }
}

describe('MBT: resolvePositionAnalysisResult perspective state machine', () => {
  const runScoreCommandArb = fc.record({
    switchTurn: fc.boolean(),
    evalCp: fc.oneof(
      fc.integer({ min: -3000, max: 3000 }),
      fc.constantFrom(-100000, 0, 100000),
    ),
    mate: fc.oneof(fc.constant(null), fc.integer({ min: -15, max: 15 })),
    source: sourceArb,
    moveIndex: fc.integer({ min: 0, max: 100 }),
  }).map((params): Command<PerspectiveModel, PerspectiveReal> => new RunEngineScoreCommand(
    params.switchTurn,
    params.evalCp,
    params.mate,
    params.source,
    params.moveIndex,
  ));

  it('matches the model across generated command sequences', async () => {
    await fc.assert(fc.property(
      fc.commands<PerspectiveModel, PerspectiveReal>([runScoreCommandArb], { maxCommands: 20 }),
      (commands) => {
        fc.modelRun(() => ({
          model: initialPerspectiveModel(),
          real: initialPerspectiveReal(),
        }), commands);
      },
    ), { numRuns: 80 });
  });

  it('covers both turns and all mate score classes deterministically', () => {
    const model = initialPerspectiveModel();
    const real = initialPerspectiveReal();
    const visited = new Set<string>();
    const commands: RunEngineScoreCommand[] = [
      new RunEngineScoreCommand(false, 120, null, 'service', 0),
      new RunEngineScoreCommand(false, 0, 4, 'service', 1),
      new RunEngineScoreCommand(true, 0, -4, 'binary', 2),
      new RunEngineScoreCommand(false, 0, 0, 'binary', 3),
      new RunEngineScoreCommand(false, -80, null, 'binary', 4),
      new RunEngineScoreCommand(true, 0, 0, 'service', 5),
      new RunEngineScoreCommand(false, 0, -4, 'service', 6),
      new RunEngineScoreCommand(true, 0, 4, 'binary', 7),
    ];

    for (const command of commands) {
      expect(command.check()).toBe(true);
      command.run(model, real);
      const mateClass = command.mate === null
        ? 'none'
        : command.mate > 0
          ? 'positive'
          : command.mate < 0
            ? 'negative'
            : 'zero';
      visited.add(`${model.turn}:${mateClass}`);
    }

    expect(visited).toEqual(new Set([
      'white:none',
      'white:positive',
      'white:zero',
      'white:negative',
      'black:none',
      'black:positive',
      'black:zero',
      'black:negative',
    ]));
  });
});
