import { Board, PieceColor, Position, Move, GameState, MakrukRulesProfile } from './types';
import {
  getLegalMoves, makeMove, getAllPieces, createInitialGameState,
} from './engine';
import type { AnalysisPositionSnapshot, EngineStats, PositionAnalysisResult } from './engineAdapter';
import { PIECE_VALUES } from './makrukEval';
import { positionFromBoard } from './makrukPosition';
import { evaluatePosition as evaluateMakrukPosition, searchGameState } from './makrukSearch';

export type MoveClassification =
  | 'brilliant'
  | 'great'
  | 'best'
  | 'excellent'
  | 'good'
  | 'inaccuracy'
  | 'miss'
  | 'mistake'
  | 'blunder';

export interface AnalyzedMove {
  move: Move;
  moveIndex: number;
  evalBefore: number;
  evalAfter: number;
  evalDelta: number;
  winPercentBefore: number;
  winPercentAfter: number;
  moveAccuracy: number;
  bestMove: { from: Position; to: Position } | null;
  bestEval: number;
  classification: MoveClassification;
  color: PieceColor;
  principalVariation?: string[];
  engine?: EngineStats;
}

export interface GameAnalysis {
  moves: AnalyzedMove[];
  evaluations: number[];
  whiteAccuracy: number;
  blackAccuracy: number;
  summary: {
    white: Record<MoveClassification, number>;
    black: Record<MoveClassification, number>;
  };
  engine?: {
    label: string;
    source: EngineStats['source'];
    confidence: 'authoritative' | 'provisional';
    reason?: 'local_only' | 'local_fallback_used';
  };
}

const WIN_PERCENT_CP_FACTOR = 0.00368208;
const ACCURACY_SCALE = 103.1668100711649;
const ACCURACY_DECAY = 0.04354415386753951;
const ACCURACY_OFFSET = 3.166924740191411;
const WIN_PERCENT_CP_CLAMP = 1000;


const REVIEW_MAX_NODES = 1_500_000;
const REVIEW_MATE_SCORE = 100000;

export function evaluatePosition(board: Board, perspective: PieceColor): number {
  return Math.round(evaluateMakrukPosition(positionFromBoard(board, perspective)));
}

export interface GameAnalysisRequest {
  analysisId?: string | null;
  moves: Move[];
  movetimeMs?: number;
  depth?: number;
  rulesProfile?: MakrukRulesProfile;
}

export interface ScoredMove {
  from: Position;
  to: Position;
  score: number;
}

interface PositionSearch {
  moves: ScoredMove[];
  best: ScoredMove | null;
  /** Position value in centipawns from white's point of view. */
  whiteEval: number;
}

function sameSquare(a: Position, b: Position): boolean {
  return a.row === b.row && a.col === b.col;
}

function sameMove(a: { from: Position; to: Position }, b: { from: Position; to: Position }): boolean {
  return sameSquare(a.from, b.from) && sameSquare(a.to, b.to);
}

function terminalEvalForWhite(state: GameState): number {
  if (state.isCheckmate) return state.turn === 'white' ? -REVIEW_MATE_SCORE : REVIEW_MATE_SCORE;
  return 0;
}

function toScoredMove(move: { from: number; to: number; score: number }): ScoredMove {
  return {
    from: { row: move.from >> 3, col: move.from & 7 },
    to: { row: move.to >> 3, col: move.to & 7 },
    score: move.score,
  };
}

function searchPositionForReview(state: GameState, depth: number): PositionSearch {
  if (state.isCheckmate || state.isStalemate || state.isDraw) {
    return { moves: [], best: null, whiteEval: terminalEvalForWhite(state) };
  }

  const outcome = searchGameState(state, {
    maxDepth: Math.max(1, Math.round(depth)),
    maxNodes: REVIEW_MAX_NODES,
    maxMs: null,
  });
  const moves = outcome.moves.map(toScoredMove);
  const best = moves[0] ?? null;

  return {
    moves,
    best,
    whiteEval: best
      ? (state.turn === 'white' ? best.score : -best.score)
      : terminalEvalForWhite(state),
  };
}

export function findBestMove(
  state: GameState,
  depth: number = 3,
): { move: ScoredMove | null; eval: number } {
  const search = searchPositionForReview(state, depth);
  if (!search.best) return { move: null, eval: 0 };
  return { move: search.best, eval: search.best.score };
}

function isSquareReachableByColor(board: Board, target: Position, color: PieceColor): boolean {
  const pieces = getAllPieces(board, color);
  for (const { pos } of pieces) {
    const legalMoves = getLegalMoves(board, pos);
    if (legalMoves.some((move) => move.row === target.row && move.col === target.col)) {
      return true;
    }
  }
  return false;
}

function canOpponentCaptureSquare(state: GameState, target: Position, movingColor: PieceColor): boolean {
  const opponent = movingColor === 'white' ? 'black' : 'white';
  return isSquareReachableByColor(state.board, target, opponent);
}

function getCheapestAttackerValue(state: GameState, target: Position, attackerColor: PieceColor): number | null {
  const pieces = getAllPieces(state.board, attackerColor);
  let minValue: number | null = null;
  for (const { pos, piece } of pieces) {
    const legalMoves = getLegalMoves(state.board, pos);
    if (legalMoves.some((move) => move.row === target.row && move.col === target.col)) {
      const value = PIECE_VALUES[piece.type];
      minValue = minValue === null ? value : Math.min(minValue, value);
    }
  }
  return minValue;
}

function getCheapestDefenderValue(state: GameState, target: Position, defenderColor: PieceColor): number | null {
  return getCheapestAttackerValue(state, target, defenderColor);
}

function isBrilliantMove(params: {
  state: GameState;
  rankedMoves: ScoredMove[];
  playedMove: Move;
  movingColor: PieceColor;
  classification: MoveClassification;
  bestWinPercent: number;
}): boolean {
  const { state, rankedMoves, playedMove, movingColor, classification, bestWinPercent } = params;
  if (classification !== 'best') return false;
  if (bestWinPercent < 70) return false;

  const topMove = rankedMoves[0];
  if (!topMove) return false;

  if (!sameMove(topMove, playedMove)) return false;

  const winningMoves = rankedMoves.filter((move) => centipawnToWinPercent(move.score) >= 70);
  if (winningMoves.length !== 1) return false;

  const topState = makeMove(state, topMove.from, topMove.to);
  if (!topState) return false;

  const isQuiet = !playedMove.captured && !topState.isCheck;
  if (!isQuiet) return false;

  const movedPiece = topState.board[playedMove.to.row]?.[playedMove.to.col];
  if (!movedPiece) return false;

  const opponent = movingColor === 'white' ? 'black' : 'white';
  if (!canOpponentCaptureSquare(topState, playedMove.to, movingColor)) return false;

  const movedPieceValue = PIECE_VALUES[movedPiece.type];
  const cheapestAttackerValue = getCheapestAttackerValue(topState, playedMove.to, opponent);
  if (cheapestAttackerValue === null) return false;

  const cheapestDefenderValue = getCheapestDefenderValue(topState, playedMove.to, movingColor);
  return movedPieceValue > cheapestAttackerValue && (cheapestDefenderValue === null || cheapestDefenderValue > cheapestAttackerValue);
}

function clampCentipawns(rawEval: number): number {
  if (rawEval >= 90000) return WIN_PERCENT_CP_CLAMP;
  if (rawEval <= -90000) return -WIN_PERCENT_CP_CLAMP;
  return Math.max(-WIN_PERCENT_CP_CLAMP, Math.min(WIN_PERCENT_CP_CLAMP, rawEval));
}

function clampPercent(value: number): number {
  return Math.max(0, Math.min(100, value));
}

export function centipawnToWinPercent(rawEval: number): number {
  const cp = clampCentipawns(rawEval);
  return 50 + 50 * (2 / (1 + Math.exp(-WIN_PERCENT_CP_FACTOR * cp)) - 1);
}

export function moveAccuracyFromWinPercent(winPercentBefore: number, winPercentAfter: number): number {
  if (winPercentAfter >= winPercentBefore) return 100;
  const drop = winPercentBefore - winPercentAfter;
  const raw = ACCURACY_SCALE * Math.exp(-ACCURACY_DECAY * drop) - ACCURACY_OFFSET;
  return clampPercent(raw + 1);
}

export function getMoveWinPercents(
  evalBefore: number,
  evalAfter: number,
  color: PieceColor,
): { before: number; after: number } {
  const perspective = color === 'white' ? 1 : -1;
  return {
    before: centipawnToWinPercent(evalBefore * perspective),
    after: centipawnToWinPercent(evalAfter * perspective),
  };
}

export function getMoveQualityWinPercents(
  bestEval: number,
  playedEval: number,
  color: PieceColor,
): { best: number; played: number } {
  const perspective = color === 'white' ? 1 : -1;
  return {
    best: centipawnToWinPercent(bestEval * perspective),
    played: centipawnToWinPercent(playedEval * perspective),
  };
}

export function classifyMove(moveAccuracy: number, isExactBestMove: boolean): MoveClassification {
  if (isExactBestMove) return 'best';
  if (moveAccuracy >= 98) return 'excellent';
  if (moveAccuracy >= 90) return 'good';
  if (moveAccuracy >= 75) return 'inaccuracy';
  if (moveAccuracy >= 50) return 'mistake';
  return 'blunder';
}

export function isGreatMoment(params: {
  isExactBestMove: boolean;
  winPercentBefore: number;
  winPercentAfter: number;
}): boolean {
  if (!params.isExactBestMove) return false;
  const swing = params.winPercentAfter - params.winPercentBefore;
  return params.winPercentBefore <= 55
    && params.winPercentAfter >= 75
    && swing >= 20;
}

export function isMissedWin(bestWinPercent: number, playedWinPercent: number): boolean {
  return bestWinPercent >= 70
    && playedWinPercent <= 55
    && bestWinPercent - playedWinPercent >= 15;
}

export function refineMoveClassification(
  baseClassification: MoveClassification,
  params: {
    isExactBestMove: boolean;
    winPercentBefore: number;
    winPercentAfter: number;
    bestWinPercent: number;
    playedWinPercent: number;
  },
): MoveClassification {
  if (baseClassification === 'brilliant') return baseClassification;

  if (isGreatMoment(params)) {
    return 'great';
  }

  if (!params.isExactBestMove && isMissedWin(params.bestWinPercent, params.playedWinPercent)) {
    return 'miss';
  }

  return baseClassification;
}

export function computeReviewMoveQuality(params: {
  color: PieceColor;
  evalBeforeWhite: number;
  afterEvalWhite: number;
  isCheckmateAfter: boolean;
  isTerminalDrawAfter: boolean;
  isExactBestMove: boolean;
}): {
  playedEvalWhite: number;
  bestEvalWhite: number;
  evalDelta: number;
  winPercentBefore: number;
  winPercentAfter: number;
  moveAccuracy: number;
  classification: MoveClassification;
} {
  const { color, evalBeforeWhite, afterEvalWhite, isCheckmateAfter, isTerminalDrawAfter, isExactBestMove } = params;
  const playedEvalWhite = isCheckmateAfter
    ? (color === 'white' ? REVIEW_MATE_SCORE : -REVIEW_MATE_SCORE)
    : isTerminalDrawAfter
      ? 0
      : afterEvalWhite;
  const bestEvalWhite = evalBeforeWhite;
  const evalDelta = color === 'white'
    ? evalBeforeWhite - playedEvalWhite
    : playedEvalWhite - evalBeforeWhite;
  const perspective = color === 'white' ? 1 : -1;
  const winPercentBefore = centipawnToWinPercent(evalBeforeWhite * perspective);
  const winPercentAfter = centipawnToWinPercent(playedEvalWhite * perspective);
  const moveAccuracy = winPercentAfter >= winPercentBefore
    ? 100
    : moveAccuracyFromWinPercent(winPercentBefore, winPercentAfter);
  const classification = refineMoveClassification(classifyMove(moveAccuracy, isExactBestMove), {
    isExactBestMove,
    winPercentBefore,
    winPercentAfter,
    bestWinPercent: winPercentBefore,
    playedWinPercent: winPercentAfter,
  });

  return {
    playedEvalWhite,
    bestEvalWhite,
    evalDelta,
    winPercentBefore,
    winPercentAfter,
    moveAccuracy,
    classification,
  };
}

export function getClassificationColor(classification: MoveClassification): string {
  switch (classification) {
    case 'brilliant': return '#e4c15a';
    case 'great': return '#5eb6a2';
    case 'best': return '#8fae52';
    case 'excellent': return '#79a85f';
    case 'good': return '#6d9b88';
    case 'inaccuracy': return '#d8b14c';
    case 'miss': return '#d98b4a';
    case 'mistake': return '#c96f3f';
    case 'blunder': return '#c34b42';
  }
}

export function getClassificationSymbol(classification: MoveClassification): string {
  switch (classification) {
    case 'brilliant': return '✦';
    case 'great': return '◆';
    case 'best': return '★';
    case 'excellent': return '▲';
    case 'good': return '●';
    case 'inaccuracy': return '▽';
    case 'miss': return '◇';
    case 'mistake': return '△';
    case 'blunder': return '✕';
  }
}

export function getClassificationIcon(classification: MoveClassification): string {
  return getClassificationSymbol(classification);
}

export function createEmptySummary(): Record<MoveClassification, number> {
  return {
    brilliant: 0,
    great: 0,
    best: 0,
    excellent: 0,
    good: 0,
    inaccuracy: 0,
    miss: 0,
    mistake: 0,
    blunder: 0,
  };
}

function harmonicMean(values: number[]): number {
  if (values.length === 0) return 100;

  const denominator = values.reduce((sum, value) => sum + (1 / Math.max(1, value)), 0);
  return denominator === 0 ? 100 : values.length / denominator;
}

function arithmeticMean(values: number[]): number {
  if (values.length === 0) return 100;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function standardDeviation(values: number[]): number {
  if (values.length <= 1) return 0;
  const mean = arithmeticMean(values);
  const variance = values.reduce((sum, value) => sum + ((value - mean) ** 2), 0) / values.length;
  return Math.sqrt(variance);
}

function getSideMoves(moves: AnalyzedMove[], color: PieceColor): AnalyzedMove[] {
  return moves.filter(move => move.color === color);
}

function buildSideWinPercentSeries(sideMoves: AnalyzedMove[]): number[] {
  if (sideMoves.length === 0) return [];
  return [
    sideMoves[0].winPercentBefore,
    ...sideMoves.map(move => move.winPercentAfter),
  ];
}

function getWindowBounds(index: number, seriesLength: number, windowSize: number): { start: number; end: number } {
  const clampedWindowSize = Math.min(seriesLength, Math.max(1, windowSize));
  let start = Math.max(0, index - Math.floor(clampedWindowSize / 2));
  let end = start + clampedWindowSize;

  if (end > seriesLength) {
    end = seriesLength;
    start = Math.max(0, end - clampedWindowSize);
  }

  return { start, end };
}

function volatilityWeightedMean(moveAccuracies: number[], winSeries: number[]): number {
  if (moveAccuracies.length === 0) return 100;

  const windowSize = Math.min(8, Math.max(2, Math.round(Math.sqrt(moveAccuracies.length))));
  const weighted = moveAccuracies.map((accuracy, index) => {
    const pointIndex = index + 1;
    const { start, end } = getWindowBounds(pointIndex, winSeries.length, windowSize);
    const weight = Math.min(12, Math.max(0.5, standardDeviation(winSeries.slice(start, end))));
    return { accuracy, weight };
  });

  const totalWeight = weighted.reduce((sum, entry) => sum + entry.weight, 0);
  return weighted.reduce((sum, entry) => sum + (entry.accuracy * entry.weight), 0) / totalWeight;
}

export function computeAccuracy(moves: AnalyzedMove[], color: PieceColor): number {
  const sideMoves = getSideMoves(moves, color);
  if (sideMoves.length === 0) return 100;

  const moveAccuracies = sideMoves.map(move => move.moveAccuracy);
  const harmonic = harmonicMean(moveAccuracies);
  const weighted = volatilityWeightedMean(moveAccuracies, buildSideWinPercentSeries(sideMoves));

  return Math.round(clampPercent((harmonic + weighted) / 2));
}

export interface AnalysisProgress {
  current: number;
  total: number;
  done: boolean;
}

export function analyzeGame(
  moves: Move[],
  depth: number = 2,
  onProgress?: (progress: AnalysisProgress) => void,
  rulesProfile: MakrukRulesProfile = 'legacy-playok',
): GameAnalysis {
  const analysisDepth = depth;
  const analyzedMoves: AnalyzedMove[] = [];
  const evaluations: number[] = [];
  const whiteSummary = createEmptySummary();
  const blackSummary = createEmptySummary();

  let state = createInitialGameState(0, 0, rulesProfile);
  let positionSearch = searchPositionForReview(state, analysisDepth);
  evaluations.push(positionSearch.whiteEval);

  for (let i = 0; i < moves.length; i++) {
    const move = moves[i];
    const color = state.turn;
    const evalBefore = positionSearch.whiteEval;
    const best = positionSearch.best;
    const played = positionSearch.moves.find((candidate) => sameMove(candidate, move));

    const newState = makeMove(state, move.from, move.to);
    if (!newState || !played) break;

    const nextSearch = searchPositionForReview(newState, analysisDepth);
    const evalAfter = nextSearch.whiteEval;
    evaluations.push(evalAfter);

    const perspective = color === 'white' ? 1 : -1;
    const bestEvalNormalized = best ? best.score * perspective : evalAfter;
    const playedEvalNormalized = played.score * perspective;
    const evalDelta = best ? best.score - played.score : 0;

    const isExactBestMove = !!best && sameMove(best, move);

    const { before: winPercentBefore, after: winPercentAfter } = getMoveWinPercents(evalBefore, evalAfter, color);
    const { best: bestWinPercent, played: playedWinPercent } = getMoveQualityWinPercents(bestEvalNormalized, playedEvalNormalized, color);
    const moveAccuracy = isExactBestMove ? 100 : moveAccuracyFromWinPercent(bestWinPercent, playedWinPercent);
    let classification = classifyMove(moveAccuracy, isExactBestMove);
    if (isBrilliantMove({
      state,
      rankedMoves: positionSearch.moves,
      playedMove: move,
      movingColor: color,
      classification,
      bestWinPercent,
    })) {
      classification = 'brilliant';
    }
    classification = refineMoveClassification(classification, {
      isExactBestMove,
      winPercentBefore,
      winPercentAfter,
      bestWinPercent,
      playedWinPercent,
    });

    analyzedMoves.push({
      move,
      moveIndex: i,
      evalBefore,
      evalAfter,
      evalDelta,
      winPercentBefore,
      winPercentAfter,
      moveAccuracy,
      bestMove: best ? { from: best.from, to: best.to } : null,
      bestEval: bestEvalNormalized,
      classification,
      color,
    });

    if (color === 'white') {
      whiteSummary[classification]++;
    } else {
      blackSummary[classification]++;
    }

    state = newState;
    positionSearch = nextSearch;

    onProgress?.({ current: i + 1, total: moves.length, done: i === moves.length - 1 });
  }

  return {
    moves: analyzedMoves,
    evaluations,
    whiteAccuracy: computeAccuracy(analyzedMoves, 'white'),
    blackAccuracy: computeAccuracy(analyzedMoves, 'black'),
    summary: { white: whiteSummary, black: blackSummary },
    engine: {
      label: 'Local analysis',
      source: 'local',
      confidence: 'provisional',
      reason: 'local_only',
    },
  };
}

/**
 * Build a full-game review from an async position analyzer (WASM / binary / service).
 * Mirrors server `analyzeGameWithEngineUncached` classification math.
 */
export async function analyzeGameWithPositionEngine(
  moves: Move[],
  analyzePosition: (snapshot: AnalysisPositionSnapshot) => Promise<Pick<
    PositionAnalysisResult,
    'evaluation' | 'bestMove' | 'principalVariation' | 'stats'
  >>,
  onProgress?: (progress: AnalysisProgress) => void,
  engineMeta?: GameAnalysis['engine'],
  rulesProfile: MakrukRulesProfile = 'legacy-playok',
): Promise<GameAnalysis> {
  const evaluatedMoves: AnalyzedMove[] = [];
  const evaluations: number[] = [];
  const whiteSummary = createEmptySummary();
  const blackSummary = createEmptySummary();

  let state = createInitialGameState(0, 0, rulesProfile);
  let currentAnalysis = await analyzePosition({
    board: state.board,
    turn: state.turn,
    counting: state.counting,
  });
  evaluations.push(currentAnalysis.evaluation);

  for (let moveIndex = 0; moveIndex < moves.length; moveIndex += 1) {
    const move = moves[moveIndex];
    const color = state.turn;
    const before = currentAnalysis;

    const nextState = makeMove(state, move.from, move.to);
    if (!nextState) break;

    currentAnalysis = await analyzePosition({
      board: nextState.board,
      turn: nextState.turn,
      counting: nextState.counting,
    });
    const after = currentAnalysis;

    const isExactBestMove = Boolean(before.bestMove)
      && before.bestMove!.from.row === move.from.row
      && before.bestMove!.from.col === move.from.col
      && before.bestMove!.to.row === move.to.row
      && before.bestMove!.to.col === move.to.col;

    const quality = computeReviewMoveQuality({
      color,
      evalBeforeWhite: before.evaluation,
      afterEvalWhite: after.evaluation,
      isCheckmateAfter: nextState.isCheckmate,
      isTerminalDrawAfter: nextState.isStalemate || nextState.isDraw,
      isExactBestMove,
    });
    evaluations.push(quality.playedEvalWhite);

    evaluatedMoves.push({
      move,
      moveIndex,
      evalBefore: before.evaluation,
      evalAfter: quality.playedEvalWhite,
      evalDelta: quality.evalDelta,
      winPercentBefore: quality.winPercentBefore,
      winPercentAfter: quality.winPercentAfter,
      moveAccuracy: quality.moveAccuracy,
      bestMove: before.bestMove,
      bestEval: quality.bestEvalWhite,
      classification: quality.classification,
      color,
      principalVariation: before.principalVariation,
      engine: before.stats as EngineStats,
    });

    if (color === 'white') {
      whiteSummary[quality.classification] += 1;
    } else {
      blackSummary[quality.classification] += 1;
    }

    state = nextState;
    onProgress?.({ current: moveIndex + 1, total: moves.length, done: moveIndex === moves.length - 1 });
  }

  return {
    moves: evaluatedMoves,
    evaluations,
    whiteAccuracy: computeAccuracy(evaluatedMoves, 'white'),
    blackAccuracy: computeAccuracy(evaluatedMoves, 'black'),
    summary: {
      white: whiteSummary,
      black: blackSummary,
    },
    engine: engineMeta ?? {
      label: 'Browser Fairy-Stockfish',
      source: 'local',
      confidence: 'authoritative',
    },
  };
}

export function normalizeEval(rawEval: number): number {
  return Math.max(-1000, Math.min(1000, rawEval)) / 1000;
}

export function formatEval(rawEval: number, mate?: number | null): string {
  if (mate !== undefined && mate !== null) {
    return `${mate < 0 ? '-' : ''}M${Math.abs(mate)}`;
  }
  if (rawEval >= 90000) return 'M';
  if (rawEval <= -90000) return '-M';
  const pawnValue = rawEval / 100;
  const sign = pawnValue > 0 ? '+' : '';
  return `${sign}${pawnValue.toFixed(1)}`;
}
