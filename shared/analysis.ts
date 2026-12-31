import { Board, Piece, PieceColor, Position, Move, GameState, MakrukRulesProfile } from './types';
import {
  getLegalMoves, makeMove, getAllLegalMoves, getAllPieces, getCheckStatus, isInCheck,
  createInitialBoard, createInitialGameState, getBoardAtMove,
} from './engine';
import type { AnalysisPositionSnapshot, EngineStats, PositionAnalysisResult } from './engineAdapter';
import {
  CENTER_BONUS,
  KING_SAFETY,
  PAWN_ADVANCE_BLACK,
  PAWN_ADVANCE_WHITE,
  PIECE_VALUES,
} from './makrukEval';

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
const ACCURACY_SCALE = 103.1668;
const ACCURACY_DECAY = 0.04354;
const ACCURACY_OFFSET = 3.1669;
const WIN_PERCENT_CP_CLAMP = 1000;


function getMobilityAndPressure(board: Board, color: PieceColor): { mobility: number; pressure: number } {
  let mobility = 0;
  let pressure = 0;

  for (const { to } of getAllLegalMoves(board, color)) {
    mobility += 1;
    const captured = board[to.row][to.col];
    if (captured && captured.color !== color) {
      pressure += PIECE_VALUES[captured.type];
    }
  }

  return { mobility, pressure };
}

export function evaluatePosition(board: Board, perspective: PieceColor): number {
  let score = 0;
  let whiteMaterial = 0;
  let blackMaterial = 0;

  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = board[row][col];
      if (!piece) continue;

      const value = PIECE_VALUES[piece.type];
      let positional = CENTER_BONUS[row][col];

      if (piece.type === 'P') {
        positional += piece.color === 'white'
          ? PAWN_ADVANCE_WHITE[row]
          : PAWN_ADVANCE_BLACK[row];
      }

      if (piece.type === 'K') {
        positional = KING_SAFETY[row][col];
      }

      if (piece.type === 'N') {
        positional += CENTER_BONUS[row][col] * 0.5;
      }

      if (piece.color === perspective) {
        score += value + positional;
      } else {
        score -= value + positional;
      }

      if (piece.color === 'white') {
        whiteMaterial += value;
      } else {
        blackMaterial += value;
      }
    }
  }

  const opponent = perspective === 'white' ? 'black' : 'white';
  const perspectiveStats = getMobilityAndPressure(board, perspective);
  const opponentStats = getMobilityAndPressure(board, opponent);
  const perspectiveMobility = perspectiveStats.mobility;
  const opponentMobility = opponentStats.mobility;
  score += (perspectiveMobility - opponentMobility) * 4;

  const perspectivePressure = perspectiveStats.pressure;
  const opponentPressure = opponentStats.pressure;
  score += (perspectivePressure - opponentPressure) * 0.12;

  const materialLead = perspective === 'white'
    ? whiteMaterial - blackMaterial
    : blackMaterial - whiteMaterial;
  if (materialLead > 0) {
    score += perspectiveMobility * 2;
  }

  const checkStatus = getCheckStatus(board);
  if (opponent === 'white' ? checkStatus.white : checkStatus.black) score += 50;
  if (perspective === 'white' ? checkStatus.white : checkStatus.black) score -= 50;

  return Math.round(score);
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

interface RankedMove extends ScoredMove {
  state: GameState;
}

function getAllMovesForColor(board: Board, color: PieceColor): ScoredMove[] {
  return getAllLegalMoves(board, color).map(({ from, to }) => ({ from, to, score: 0 }));
}

function orderMoves(moves: ScoredMove[], board: Board): ScoredMove[] {
  return moves.sort((a, b) => {
    const captureA = board[a.to.row][a.to.col];
    const captureB = board[b.to.row][b.to.col];
    const scoreA = captureA ? PIECE_VALUES[captureA.type] : 0;
    const scoreB = captureB ? PIECE_VALUES[captureB.type] : 0;
    return scoreB - scoreA;
  });
}

function minimax(
  state: GameState,
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean,
  evalColor: PieceColor,
): number {
  if (depth === 0 || state.gameOver) {
    if (state.isCheckmate) {
      return maximizing ? -100000 + (10 - depth) : 100000 - (10 - depth);
    }
    if (state.isDraw || state.isStalemate) return 0;
    return evaluatePosition(state.board, evalColor);
  }

  let moves = getAllMovesForColor(state.board, state.turn);
  moves = orderMoves(moves, state.board);

  if (moves.length === 0) {
    if (isInCheck(state.board, state.turn)) {
      return maximizing ? -100000 + (10 - depth) : 100000 - (10 - depth);
    }
    return 0;
  }

  if (maximizing) {
    let maxEval = -Infinity;
    for (const move of moves) {
      const newState = makeMove(state, move.from, move.to);
      if (!newState) continue;
      const val = minimax(newState, depth - 1, alpha, beta, false, evalColor);
      maxEval = Math.max(maxEval, val);
      alpha = Math.max(alpha, val);
      if (beta <= alpha) break;
    }
    return maxEval;
  } else {
    let minEval = Infinity;
    for (const move of moves) {
      const newState = makeMove(state, move.from, move.to);
      if (!newState) continue;
      const val = minimax(newState, depth - 1, alpha, beta, true, evalColor);
      minEval = Math.min(minEval, val);
      beta = Math.min(beta, val);
      if (beta <= alpha) break;
    }
    return minEval;
  }
}

export function findBestMove(
  state: GameState,
  depth: number = 3,
): { move: ScoredMove | null; eval: number } {
  const color = state.turn;
  let moves = getAllMovesForColor(state.board, color);
  if (moves.length === 0) return { move: null, eval: 0 };

  moves = orderMoves(moves, state.board);

  let bestMove: ScoredMove | null = null;
  let bestEval = -Infinity;

  for (const move of moves) {
    const newState = makeMove(state, move.from, move.to);
    if (!newState) continue;
    const val = minimax(newState, depth - 1, -Infinity, Infinity, false, color);
    move.score = val;
    if (val > bestEval) {
      bestEval = val;
      bestMove = move;
    }
  }

  return { move: bestMove, eval: bestEval };
}

function rankMoves(state: GameState, depth: number): RankedMove[] {
  let moves = getAllMovesForColor(state.board, state.turn);
  if (moves.length === 0) return [];

  moves = orderMoves(moves, state.board);

  const ranked: RankedMove[] = [];
  for (const move of moves) {
    const newState = makeMove(state, move.from, move.to);
    if (!newState) continue;
    const val = minimax(newState, depth - 1, -Infinity, Infinity, false, state.turn);
    ranked.push({ ...move, score: val, state: newState });
  }

  return ranked.sort((a, b) => b.score - a.score);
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
  rankedMoves: RankedMove[];
  playedMove: Move;
  movingColor: PieceColor;
  classification: MoveClassification;
  bestWinPercent: number;
}): boolean {
  const { rankedMoves, playedMove, movingColor, classification, bestWinPercent } = params;
  if (classification !== 'best') return false;
  if (bestWinPercent < 70) return false;

  const topMove = rankedMoves[0];
  if (!topMove) return false;

  const isExactBestMove =
    topMove.from.row === playedMove.from.row &&
    topMove.from.col === playedMove.from.col &&
    topMove.to.row === playedMove.to.row &&
    topMove.to.col === playedMove.to.col;
  if (!isExactBestMove) return false;

  const winningMoves = rankedMoves.filter((move) => centipawnToWinPercent(move.score) >= 70);
  if (winningMoves.length !== 1) return false;

  const isQuiet = !playedMove.captured && !topMove.state.isCheck;
  if (!isQuiet) return false;

  const movedPiece = topMove.state.board[playedMove.to.row]?.[playedMove.to.col];
  if (!movedPiece) return false;

  const opponent = movingColor === 'white' ? 'black' : 'white';
  if (!canOpponentCaptureSquare(topMove.state, playedMove.to, movingColor)) return false;

  const movedPieceValue = PIECE_VALUES[movedPiece.type];
  const cheapestAttackerValue = getCheapestAttackerValue(topMove.state, playedMove.to, opponent);
  if (cheapestAttackerValue === null) return false;

  const cheapestDefenderValue = getCheapestDefenderValue(topMove.state, playedMove.to, movingColor);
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
  const drop = Math.max(0, winPercentBefore - winPercentAfter);
  return clampPercent(ACCURACY_SCALE * Math.exp(-ACCURACY_DECAY * drop) - ACCURACY_OFFSET);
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
  if (values.some(value => value <= 0)) return 0;

  const denominator = values.reduce((sum, value) => sum + (1 / value), 0);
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
    const weight = standardDeviation(winSeries.slice(start, end));
    return { accuracy, weight };
  });

  const totalWeight = weighted.reduce((sum, entry) => sum + entry.weight, 0);
  if (totalWeight === 0) {
    return arithmeticMean(moveAccuracies);
  }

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
  const initialEval = evaluatePosition(state.board, 'white');
  evaluations.push(initialEval);

  for (let i = 0; i < moves.length; i++) {
    const move = moves[i];
    const color = state.turn;
    const evalBefore = evaluatePosition(state.board, 'white');

    const rankedMoves = rankMoves(state, analysisDepth);
    const best = rankedMoves.length > 0
      ? { move: rankedMoves[0], eval: rankedMoves[0].score }
      : { move: null, eval: 0 };

    const newState = makeMove(state, move.from, move.to);
    if (!newState) break;

    const evalAfter = evaluatePosition(newState.board, 'white');
    evaluations.push(evalAfter);

    let bestEvalNormalized: number;
    if (best.move) {
      const bestState = makeMove(state, best.move.from, best.move.to);
      bestEvalNormalized = bestState
        ? evaluatePosition(bestState.board, 'white')
        : evalAfter;
    } else {
      bestEvalNormalized = evalAfter;
    }

    let evalDelta: number;
    if (color === 'white') {
      evalDelta = bestEvalNormalized - evalAfter;
    } else {
      evalDelta = evalAfter - bestEvalNormalized;
    }

    const isExactBestMove = !!best.move
      && best.move.from.row === move.from.row
      && best.move.from.col === move.from.col
      && best.move.to.row === move.to.row
      && best.move.to.col === move.to.col;

    const { before: winPercentBefore, after: winPercentAfter } = getMoveWinPercents(evalBefore, evalAfter, color);
    const { best: bestWinPercent, played: playedWinPercent } = getMoveQualityWinPercents(bestEvalNormalized, evalAfter, color);
    const moveAccuracy = isExactBestMove ? 100 : moveAccuracyFromWinPercent(bestWinPercent, playedWinPercent);
    let classification = classifyMove(moveAccuracy, isExactBestMove);
    if (isBrilliantMove({
      rankedMoves,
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
      bestMove: best.move ? { from: best.move.from, to: best.move.to } : null,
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

function getBestEvalForAnalyzedPosition(
  state: GameState,
  bestMove: { from: Position; to: Position } | null,
  fallbackEval: number,
): number {
  if (!bestMove) return fallbackEval;

  const bestState = makeMove(state, bestMove.from, bestMove.to);
  if (!bestState) return fallbackEval;

  return evaluatePosition(bestState.board, 'white');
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

    const bestEval = getBestEvalForAnalyzedPosition(state, before.bestMove, after.evaluation);
    evaluations.push(after.evaluation);

    const evalDelta = color === 'white'
      ? bestEval - after.evaluation
      : after.evaluation - bestEval;

    const isExactBestMove = Boolean(before.bestMove)
      && before.bestMove!.from.row === move.from.row
      && before.bestMove!.from.col === move.from.col
      && before.bestMove!.to.row === move.to.row
      && before.bestMove!.to.col === move.to.col;

    const { before: winPercentBefore, after: winPercentAfter } = getMoveWinPercents(before.evaluation, after.evaluation, color);
    const { best: bestWinPercent, played: playedWinPercent } = getMoveQualityWinPercents(bestEval, after.evaluation, color);
    const moveAccuracy = isExactBestMove ? 100 : moveAccuracyFromWinPercent(bestWinPercent, playedWinPercent);
    const classification = refineMoveClassification(classifyMove(moveAccuracy, isExactBestMove), {
      isExactBestMove,
      winPercentBefore,
      winPercentAfter,
      bestWinPercent,
      playedWinPercent,
    });

    evaluatedMoves.push({
      move,
      moveIndex,
      evalBefore: before.evaluation,
      evalAfter: after.evaluation,
      evalDelta,
      winPercentBefore,
      winPercentAfter,
      moveAccuracy,
      bestMove: before.bestMove,
      bestEval,
      classification,
      color,
      principalVariation: before.principalVariation,
      engine: before.stats as EngineStats,
    });

    if (color === 'white') {
      whiteSummary[classification] += 1;
    } else {
      blackSummary[classification] += 1;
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
