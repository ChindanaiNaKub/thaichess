import type { AnalyzedMove, GameAnalysis, MoveClassification } from '@shared/analysis';
import type { PieceColor } from '@shared/types';

export const REVIEW_CLASSIFICATIONS: MoveClassification[] = [
  'brilliant',
  'great',
  'best',
  'excellent',
  'good',
  'inaccuracy',
  'miss',
  'mistake',
  'blunder',
];

const POSITIVE_CLASSIFICATIONS = new Set<MoveClassification>(['brilliant', 'great', 'best']);
const NEGATIVE_CLASSIFICATIONS = new Set<MoveClassification>(['inaccuracy', 'miss', 'mistake', 'blunder']);

const MOMENT_WEIGHT: Record<MoveClassification, number> = {
  brilliant: 100,
  great: 90,
  best: 0,
  excellent: 0,
  good: 0,
  inaccuracy: 32,
  miss: 78,
  mistake: 68,
  blunder: 84,
};

export interface ReviewMoment {
  moveIndex: number;
  moveLabel: string;
  side: PieceColor;
  classification: MoveClassification;
  moveAccuracy: number;
  winChanceDelta: number;
  isPlayerMove: boolean;
}

export type ReviewSummaryKind =
  | 'highlight'
  | 'turning_point'
  | 'opponent_gift'
  | 'clean'
  | 'swing'
  | 'loss'
  | 'empty';

export type ReviewOutcome = 'win' | 'loss' | 'draw' | null;

export interface ReviewSummary {
  kind: ReviewSummaryKind;
  tone: 'positive' | 'warning' | 'neutral';
  moveIndex: number | null;
  classification: MoveClassification | null;
}

export interface ReviewQualityRow {
  classification: MoveClassification;
  white: number;
  black: number;
}

export function formatMoveLabel(moveIndex: number): string {
  const turn = Math.floor(Math.max(0, moveIndex) / 2) + 1;
  return moveIndex % 2 === 1 ? `${turn}...` : `${turn}.`;
}

export function getMoveSide(moveIndex: number): PieceColor {
  return moveIndex % 2 === 0 ? 'white' : 'black';
}

export function getWinChanceDelta(move: AnalyzedMove): number {
  return Math.round(move.winPercentAfter - move.winPercentBefore);
}

function getMomentScore(move: AnalyzedMove, playerColor: PieceColor | null): number {
  const base = MOMENT_WEIGHT[move.classification];
  if (base === 0) return 0;

  const swingBonus = Math.min(24, Math.abs(getWinChanceDelta(move)));
  const playerBonus = playerColor && move.color === playerColor ? 8 : 0;
  return base + swingBonus + playerBonus;
}

export function getKeyMoments(
  analysis: GameAnalysis,
  playerColor: PieceColor | null,
  limit = 3,
): ReviewMoment[] {
  return analysis.moves
    .filter((move) => MOMENT_WEIGHT[move.classification] > 0)
    .map((move) => ({
      move,
      score: getMomentScore(move, playerColor),
    }))
    .sort((left, right) => right.score - left.score || left.move.moveIndex - right.move.moveIndex)
    .slice(0, limit)
    .sort((left, right) => left.move.moveIndex - right.move.moveIndex)
    .map(({ move }) => ({
      moveIndex: move.moveIndex,
      moveLabel: formatMoveLabel(move.moveIndex),
      side: move.color,
      classification: move.classification,
      moveAccuracy: Math.round(move.moveAccuracy),
      winChanceDelta: getWinChanceDelta(move),
      isPlayerMove: playerColor ? move.color === playerColor : true,
    }));
}

function findTopSetback(
  moves: AnalyzedMove[],
  side: PieceColor,
): AnalyzedMove | null {
  const setbacks = moves.filter((move) =>
    move.color === side
    && (move.classification === 'blunder' || move.classification === 'miss' || move.classification === 'mistake'));

  if (setbacks.length === 0) return null;

  return setbacks.reduce((worst, move) => {
    const worstDelta = Math.abs(getWinChanceDelta(worst));
    const moveDelta = Math.abs(getWinChanceDelta(move));
    if (moveDelta !== worstDelta) return moveDelta > worstDelta ? move : worst;
    return MOMENT_WEIGHT[move.classification] > MOMENT_WEIGHT[worst.classification] ? move : worst;
  });
}

export function getReviewSummary(
  analysis: GameAnalysis,
  playerColor: PieceColor | null,
  outcome: ReviewOutcome = null,
): ReviewSummary {
  if (analysis.moves.length === 0) {
    return { kind: 'empty', tone: 'neutral', moveIndex: null, classification: null };
  }

  const side = playerColor ?? 'white';
  const opponent = side === 'white' ? 'black' : 'white';
  if (outcome === 'loss') {
    const setback = findTopSetback(analysis.moves, side);
    return {
      kind: 'loss',
      tone: 'warning',
      moveIndex: setback?.moveIndex ?? null,
      classification: setback?.classification ?? null,
    };
  }
  const topMoment = getKeyMoments(analysis, side, 1)[0];

  if (topMoment) {
    if (topMoment.isPlayerMove) {
      const positive = POSITIVE_CLASSIFICATIONS.has(topMoment.classification);
      return {
        kind: positive ? 'highlight' : 'turning_point',
        tone: positive ? 'positive' : 'warning',
        moveIndex: topMoment.moveIndex,
        classification: topMoment.classification,
      };
    }

    if (NEGATIVE_CLASSIFICATIONS.has(topMoment.classification)) {
      return {
        kind: 'opponent_gift',
        tone: 'positive',
        moveIndex: topMoment.moveIndex,
        classification: topMoment.classification,
      };
    }
  }

  const playerSetback = findTopSetback(analysis.moves, side);
  if (playerSetback) {
    return {
      kind: 'turning_point',
      tone: 'warning',
      moveIndex: playerSetback.moveIndex,
      classification: playerSetback.classification,
    };
  }

  const accuracy = side === 'white' ? analysis.whiteAccuracy : analysis.blackAccuracy;
  const opponentAccuracy = opponent === 'white' ? analysis.whiteAccuracy : analysis.blackAccuracy;
  if (accuracy >= 85 && accuracy >= opponentAccuracy) {
    return { kind: 'clean', tone: 'positive', moveIndex: null, classification: null };
  }

  return { kind: 'swing', tone: 'neutral', moveIndex: null, classification: null };
}

export function getReviewQualityRows(analysis: GameAnalysis): ReviewQualityRow[] {
  return REVIEW_CLASSIFICATIONS
    .map((classification) => ({
      classification,
      white: analysis.summary.white[classification] ?? 0,
      black: analysis.summary.black[classification] ?? 0,
    }))
    .filter((row) => row.white + row.black > 0);
}

export function getSideMoveCount(analysis: GameAnalysis, side: PieceColor): number {
  return analysis.moves.filter((move) => move.color === side).length;
}

export type AccuracyBand = 'masterclass' | 'sharp' | 'solid' | 'rough' | 'tough';

export function getAccuracyBand(accuracy: number): AccuracyBand {
  if (accuracy >= 95) return 'masterclass';
  if (accuracy >= 85) return 'sharp';
  if (accuracy >= 70) return 'solid';
  if (accuracy >= 55) return 'rough';
  return 'tough';
}
