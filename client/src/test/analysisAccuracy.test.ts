import { describe, expect, it } from 'vitest';
import type { Board, GameState, Move, PieceColor, PieceType } from '@shared/types';
import { createInitialGameState, makeMove } from '@shared/engine';
import {
  analyzeGame,
  analyzeGameWithPositionEngine,
  centipawnToWinPercent,
  classifyMove,
  computeAccuracy,
  evaluatePosition,
  findBestMove,
  formatEval,
  getMoveQualityWinPercents,
  moveAccuracyFromWinPercent,
  refineMoveClassification,
  type AnalyzedMove,
} from '@shared/analysis';

function createMove(from: string, to: string): Move {
  return {
    from: { row: Number(from[1]) - 1, col: from.charCodeAt(0) - 97 },
    to: { row: Number(to[1]) - 1, col: to.charCodeAt(0) - 97 },
  };
}

function createAnalyzedMove(
  color: 'white' | 'black',
  moveAccuracy: number,
  winPercentBefore: number,
  winPercentAfter: number,
): AnalyzedMove {
  return {
    move: createMove('a1', 'a2'),
    moveIndex: 0,
    evalBefore: 0,
    evalAfter: 0,
    evalDelta: 0,
    winPercentBefore,
    winPercentAfter,
    moveAccuracy,
    bestMove: null,
    bestEval: 0,
    classification: classifyMove(moveAccuracy, moveAccuracy === 100),
    color,
  };
}

describe('analysis accuracy model', () => {
  it('maps equal centipawn scores to a neutral win percent', () => {
    expect(centipawnToWinPercent(0)).toBeCloseTo(50, 5);
    expect(centipawnToWinPercent(100000)).toBeGreaterThan(97);
    expect(centipawnToWinPercent(-100000)).toBeLessThan(3);
  });

  it('drops move accuracy as winning chances fall', () => {
    expect(moveAccuracyFromWinPercent(50, 50)).toBeGreaterThan(99.9);
    expect(moveAccuracyFromWinPercent(70, 60)).toBeLessThan(70);
    expect(moveAccuracyFromWinPercent(90, 20)).toBeLessThan(5);
  });

  it('scores move quality against the best continuation, not the current position', () => {
    const { best, played } = getMoveQualityWinPercents(320, -280, 'white');
    const moveAccuracy = moveAccuracyFromWinPercent(best, played);

    expect(best).toBeGreaterThan(played);
    expect(moveAccuracy).toBeLessThan(20);
  });

  it('classifies moves from accuracy bands', () => {
    expect(classifyMove(100, true)).toBe('best');
    expect(classifyMove(100, false)).toBe('excellent');
    expect(classifyMove(95, false)).toBe('good');
    expect(classifyMove(80, false)).toBe('inaccuracy');
    expect(classifyMove(60, false)).toBe('mistake');
    expect(classifyMove(10, false)).toBe('blunder');
  });

  it('promotes only game-changing best moves to Great and missed wins to Miss', () => {
    expect(refineMoveClassification('best', {
      isExactBestMove: true,
      winPercentBefore: 42,
      winPercentAfter: 80,
      bestWinPercent: 80,
      playedWinPercent: 80,
    })).toBe('great');

    expect(refineMoveClassification('best', {
      isExactBestMove: true,
      winPercentBefore: 62,
      winPercentAfter: 80,
      bestWinPercent: 80,
      playedWinPercent: 80,
    })).toBe('best');

    expect(refineMoveClassification('blunder', {
      isExactBestMove: false,
      winPercentBefore: 78,
      winPercentAfter: 38,
      bestWinPercent: 82,
      playedWinPercent: 38,
    })).toBe('miss');

    expect(refineMoveClassification('mistake', {
      isExactBestMove: false,
      winPercentBefore: 82,
      winPercentAfter: 68,
      bestWinPercent: 82,
      playedWinPercent: 68,
    })).toBe('mistake');
  });

  it('formats forced mate distances with M notation', () => {
    expect(formatEval(99995, 5)).toBe('M5');
    expect(formatEval(-99997, -3)).toBe('-M3');
    expect(formatEval(100000)).toBe('M');
    expect(formatEval(-100000)).toBe('-M');
  });

  it('computes game accuracy from analyzed moves instead of forgiving labels', () => {
    const moves: AnalyzedMove[] = [
      createAnalyzedMove('white', 100, 50, 55),
      createAnalyzedMove('black', 98, 50, 49),
      createAnalyzedMove('white', 92, 55, 54),
      createAnalyzedMove('black', 18, 49, 20),
      createAnalyzedMove('white', 72, 54, 45),
    ];

    expect(computeAccuracy(moves, 'white')).toBeLessThan(90);
    expect(computeAccuracy(moves, 'white')).toBeGreaterThan(70);
    expect(computeAccuracy(moves, 'black')).toBeLessThan(60);
  });

  it('returns move win percents and move accuracy in analyzed games', () => {
    const analysis = analyzeGame([
      createMove('c3', 'c4'),
      createMove('d6', 'd5'),
      createMove('b1', 'c3'),
      createMove('g8', 'e7'),
    ], 1);

    expect(analysis.moves).toHaveLength(4);
    expect(analysis.moves[0].moveAccuracy).toBeGreaterThanOrEqual(0);
    expect(analysis.moves[0].moveAccuracy).toBeLessThanOrEqual(100);
    expect(analysis.moves[0].winPercentBefore).toBeGreaterThanOrEqual(0);
    expect(analysis.moves[0].winPercentAfter).toBeLessThanOrEqual(100);
    expect(analysis.whiteAccuracy).toBeGreaterThanOrEqual(0);
    expect(analysis.whiteAccuracy).toBeLessThanOrEqual(100);
    expect(analysis.engine?.confidence).toBe('provisional');
  });

  it('builds game analysis from an async position analyzer', async () => {
    const moves = [
      createMove('c3', 'c4'),
      createMove('d6', 'd5'),
    ];
    const progressEvents: Array<{ current: number; total: number }> = [];
    let callCount = 0;

    const analysis = await analyzeGameWithPositionEngine(
      moves,
      async () => {
        callCount += 1;
        return {
          evaluation: callCount === 1 ? 20 : callCount === 2 ? -10 : 5,
          bestMove: callCount === 1
            ? { from: moves[0].from, to: moves[0].to }
            : { from: moves[1].from, to: moves[1].to },
          principalVariation: ['c3c4'],
          stats: { source: 'local' as const, depth: 4 },
        };
      },
      (progress) => {
        progressEvents.push({ current: progress.current, total: progress.total });
      },
    );

    expect(callCount).toBe(3);
    expect(analysis.moves).toHaveLength(2);
    expect(analysis.moves[0].classification).toBe('best');
    expect(analysis.moves[0].moveAccuracy).toBeGreaterThan(80);
    expect(analysis.moves[0].moveAccuracy).toBeLessThan(100);
    expect(analysis.engine).toMatchObject({
      label: 'Browser Fairy-Stockfish',
      source: 'local',
      confidence: 'authoritative',
    });
    expect(progressEvents).toEqual([
      { current: 1, total: 2 },
      { current: 2, total: 2 },
    ]);
  });
});

function createPieceState(
  pieces: Array<[number, number, PieceType, PieceColor]>,
  turn: PieceColor = 'white',
): GameState {
  const board: Board = Array.from({ length: 8 }, () => Array.from({ length: 8 }, () => null));
  for (const [row, col, type, color] of pieces) {
    board[row][col] = { type, color };
  }
  return {
    board,
    turn,
    moveHistory: [],
    lastMove: null,
    isCheck: false,
    isCheckmate: false,
    isStalemate: false,
    isDraw: false,
    gameOver: false,
    winner: null,
    resultReason: null,
    counting: null,
    whiteTime: 0,
    blackTime: 0,
    lastMoveTime: 0,
    moveCount: 0,
  };
}

describe('analysis on the Makruk search engine', () => {
  it('evaluates material from the requested perspective', () => {
    const state = createPieceState([
      [5, 6, 'K', 'white'],
      [0, 0, 'R', 'white'],
      [7, 7, 'K', 'black'],
    ]);

    const whiteEval = evaluatePosition(state.board, 'white');
    const blackEval = evaluatePosition(state.board, 'black');

    expect(whiteEval).toBeGreaterThan(400);
    expect(blackEval).toBeLessThan(-400);
    expect(whiteEval + blackEval).toBeGreaterThanOrEqual(0);
    expect(whiteEval + blackEval).toBeLessThanOrEqual(40);
  });

  it('finds a mate in one through the alpha-beta search', () => {
    const state = createPieceState([
      [5, 6, 'K', 'white'],
      [0, 0, 'R', 'white'],
      [7, 7, 'K', 'black'],
    ]);

    const best = findBestMove(state, 2);
    expect(best.move).toMatchObject({ from: { row: 0, col: 0 }, to: { row: 7, col: 0 } });
    expect(best.eval).toBeGreaterThanOrEqual(90000);

    const checkmated = makeMove(state, best.move!.from, best.move!.to);
    expect(checkmated?.isCheckmate).toBe(true);
    expect(findBestMove(checkmated!, 2)).toEqual({ move: null, eval: 0 });
  });

  it('scores reviewed moves with search values and flags a hanging piece', () => {
    const line = [
      createMove('b1', 'd2'),
      createMove('b6', 'b5'),
      createMove('d2', 'c4'),
    ];
    const initialBest = findBestMove(createInitialGameState(0, 0), 2);
    const analysis = analyzeGame(line, 2);

    expect(analysis.moves).toHaveLength(3);
    expect(analysis.evaluations).toHaveLength(4);
    expect(analysis.evaluations[0]).toBe(initialBest.eval);
    expect(analysis.moves[0].evalBefore).toBe(analysis.evaluations[0]);
    expect(analysis.moves[0].evalAfter).toBe(analysis.evaluations[1]);
    expect(analysis.moves[0].bestEval).toBe(initialBest.eval);

    const blunder = analysis.moves[2];
    expect(['mistake', 'blunder']).toContain(blunder.classification);
    expect(blunder.evalDelta).toBeGreaterThan(100);
    expect(blunder.moveAccuracy).toBeLessThan(75);
    expect(blunder.evalAfter).toBeLessThan(blunder.evalBefore - 100);
    expect(analysis.summary.white[blunder.classification]).toBe(1);
    expect(analysis.whiteAccuracy).toBeLessThan(analysis.blackAccuracy);
  });
});
