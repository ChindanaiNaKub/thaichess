import { describe, expect, it } from 'vitest';
import {
  createEmptySummary,
  type AnalyzedMove,
  type GameAnalysis,
  type MoveClassification,
} from '@shared/analysis';
import {
  formatMoveLabel,
  getAccuracyBand,
  getKeyMoments,
  getReviewQualityRows,
  getReviewSummary,
} from '../lib/gameReview';

function makeMove(params: {
  index: number;
  moveAccuracy: number;
  winPercentBefore: number;
  winPercentAfter: number;
  classification: MoveClassification;
}): AnalyzedMove {
  const color = params.index % 2 === 0 ? 'white' : 'black';
  return {
    move: {
      from: { row: 2, col: 0 },
      to: { row: 3, col: 0 },
    },
    moveIndex: params.index,
    evalBefore: 0,
    evalAfter: 0,
    evalDelta: 0,
    winPercentBefore: params.winPercentBefore,
    winPercentAfter: params.winPercentAfter,
    moveAccuracy: params.moveAccuracy,
    bestMove: null,
    bestEval: 0,
    classification: params.classification,
    color,
  };
}

function makeAnalysis(moves: AnalyzedMove[]): GameAnalysis {
  const summary = {
    white: createEmptySummary(),
    black: createEmptySummary(),
  };

  for (const move of moves) {
    summary[move.color][move.classification] += 1;
  }

  return {
    moves,
    evaluations: moves.length > 0 ? [0, ...moves.map(() => 0)] : [0],
    whiteAccuracy: 88,
    blackAccuracy: 76,
    summary,
  };
}

describe('game review helpers', () => {
  it('formats white and black move numbers', () => {
    expect(formatMoveLabel(0)).toBe('1.');
    expect(formatMoveLabel(1)).toBe('1...');
    expect(formatMoveLabel(14)).toBe('8.');
    expect(formatMoveLabel(15)).toBe('8...');
  });

  it('surfaces the strongest turning points instead of routine moves', () => {
    const analysis = makeAnalysis([
      makeMove({ index: 0, moveAccuracy: 100, winPercentBefore: 50, winPercentAfter: 50, classification: 'best' }),
      makeMove({ index: 1, moveAccuracy: 20, winPercentBefore: 50, winPercentAfter: 15, classification: 'blunder' }),
      makeMove({ index: 2, moveAccuracy: 100, winPercentBefore: 15, winPercentAfter: 85, classification: 'brilliant' }),
      makeMove({ index: 3, moveAccuracy: 95, winPercentBefore: 85, winPercentAfter: 83, classification: 'excellent' }),
      makeMove({ index: 4, moveAccuracy: 80, winPercentBefore: 83, winPercentAfter: 75, classification: 'inaccuracy' }),
    ]);

    const moments = getKeyMoments(analysis, 'white', 2);

    expect(moments.map((moment) => moment.moveIndex)).toEqual([1, 2]);
    expect(moments.map((moment) => moment.classification)).toEqual(['blunder', 'brilliant']);
  });

  it('frames a player highlight when the biggest moment belongs to the player', () => {
    const analysis = makeAnalysis([
      makeMove({ index: 0, moveAccuracy: 100, winPercentBefore: 25, winPercentAfter: 80, classification: 'great' }),
      makeMove({ index: 1, moveAccuracy: 95, winPercentBefore: 80, winPercentAfter: 80, classification: 'excellent' }),
    ]);

    expect(getReviewSummary(analysis, 'white')).toMatchObject({
      kind: 'highlight',
      tone: 'positive',
      moveIndex: 0,
      classification: 'great',
    });
  });

  it('frames an opponent slip as a chance the player kept ready', () => {
    const analysis = makeAnalysis([
      makeMove({ index: 0, moveAccuracy: 95, winPercentBefore: 50, winPercentAfter: 52, classification: 'excellent' }),
      makeMove({ index: 1, moveAccuracy: 20, winPercentBefore: 48, winPercentAfter: 10, classification: 'blunder' }),
    ]);

    expect(getReviewSummary(analysis, 'white')).toMatchObject({
      kind: 'opponent_gift',
      tone: 'positive',
      moveIndex: 1,
    });
    expect(getReviewSummary(analysis, 'white', 'loss')).toMatchObject({
      kind: 'loss',
      tone: 'warning',
    });
  });

  it('lists only move qualities that occurred and scores accuracy bands', () => {
    const analysis = makeAnalysis([
      makeMove({ index: 0, moveAccuracy: 100, winPercentBefore: 50, winPercentAfter: 50, classification: 'best' }),
      makeMove({ index: 1, moveAccuracy: 15, winPercentBefore: 50, winPercentAfter: 10, classification: 'blunder' }),
    ]);

    expect(getReviewQualityRows(analysis)).toEqual([
      { classification: 'best', white: 1, black: 0 },
      { classification: 'blunder', white: 0, black: 1 },
    ]);
    expect(getAccuracyBand(96)).toBe('masterclass');
    expect(getAccuracyBand(88)).toBe('sharp');
    expect(getAccuracyBand(74)).toBe('solid');
    expect(getAccuracyBand(60)).toBe('rough');
    expect(getAccuracyBand(40)).toBe('tough');
  });
});
