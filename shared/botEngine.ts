import { Board, PieceColor, PieceType, Position, GameState } from './types';
import type { ScoredMove } from './analysis';
import {
  createInitialGameState,
  findKing,
  getAllLegalMoves,
  getAllPieces,
  getLegalMoves,
  getCheckStatus,
  isInCheck,
  makeMove,
  moveGivesCheck as engineMoveGivesCheck,
} from './engine';
import { getBotPersonaById, type BotEnginePersona } from './botPersonas';
import { getEndgameTablebaseMove } from './endgameTablebase';
import {
  clampBotLevel,
  getBotDisplayedStrength,
  getBotLevelConfig,
  type BotLevelConfig,
  type BotPublicStrengthLabel,
} from './botStrength';
import {
  CENTER_BONUS,
  KING_SAFETY,
  PAWN_ADVANCE_BLACK as PAWN_ADVANCE_BONUS_BLACK,
  PAWN_ADVANCE_WHITE as PAWN_ADVANCE_BONUS_WHITE,
  PIECE_VALUES,
} from './makrukEval';

export { getBotLevelConfig };

export type BotDifficulty = 'easy' | 'medium' | 'hard';

interface SearchResult {
  score: number;
  completed: boolean;
}

export interface BotSearchOptions {
  maxDepth?: number;
  maxNodes?: number;
  maxMs?: number | null;
  botId?: string;
  campStyle?: BotEnginePersona;
  randomFn?: () => number;
  /** Internal: positions already seen in this game, used to avoid shuffling when ahead. */
  seenPositionKeys?: ReadonlySet<string>;
}

interface SearchContext {
  deadlineAt: number | null;
  maxNodes: number;
  nodes: number;
  timedOut: boolean;
  transpositions?: Map<string, { depth: number; score: number; completed: boolean }>;
}

interface SearchBudget {
  maxDepth: number;
  maxNodes: number;
  maxMs: number | null;
}

interface HighLevelSearchPlan {
  exhaustiveRoot: boolean;
  candidateCount: number;
  primary: SearchBudget;
  validation: SearchBudget;
}

const CHECKMATE_SCORE = 100000;
const IMMEDIATE_MATE_PENALTY = 200000;

function evaluateBoard(board: Board, color: PieceColor): number {
  let score = 0;
  const opponent = color === 'white' ? 'black' : 'white';

  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      const piece = board[row][col];
      if (!piece) continue;

      const value = PIECE_VALUES[piece.type];
      const centerBonus = CENTER_BONUS[row][col];
      let positional = centerBonus;

      if (piece.type === 'P') {
        positional += piece.color === 'white'
          ? PAWN_ADVANCE_BONUS_WHITE[row]
          : PAWN_ADVANCE_BONUS_BLACK[row];
      }

      if (piece.type === 'K') {
        positional = KING_SAFETY[row][col];
      }

      if (piece.type === 'N') {
        positional += centerBonus * 0.5;
      }

      if (piece.color === color) {
        score += value + positional;
      } else {
        score -= value + positional;
      }
    }
  }

  const checkStatus = getCheckStatus(board);
  if (opponent === 'white' ? checkStatus.white : checkStatus.black) {
    score += 50;
  }
  if (color === 'white' ? checkStatus.white : checkStatus.black) {
    score -= 50;
  }

  return score;
}

function getKingEdgeDistance(row: number, col: number): number {
  return Math.min(row, 7 - row) + Math.min(col, 7 - col);
}

function getEndgameProgressScore(board: Board, color: PieceColor): number {
  const opponent = color === 'white' ? 'black' : 'white';
  const opponentKing = findKing(board, opponent);
  if (!opponentKing) return 0;

  let progress = 0;
  progress += (6 - getKingEdgeDistance(opponentKing.row, opponentKing.col)) * 10;

  const ownKing = findKing(board, color);
  if (ownKing) {
    const distance = Math.abs(ownKing.row - opponentKing.row) + Math.abs(ownKing.col - opponentKing.col);
    progress += Math.max(0, 14 - distance) * 3;
  }

  if (isInCheck(board, opponent)) progress += 18;
  progress += Math.max(0, 8 - getLegalMoves(board, opponentKing).length) * 5;

  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      const piece = board[row][col];
      if (!piece || piece.color !== color || piece.type !== 'P') continue;
      progress += piece.color === 'white' ? row * 5 : (7 - row) * 5;
    }
  }

  return progress;
}

function evaluateSearchPosition(state: GameState, botColor: PieceColor, profile: BotLevelConfig): number {
  const staticScore = evaluateBoard(state.board, botColor);
  if (staticScore <= 150) return staticScore;
  return staticScore + getEndgameProgressScore(state.board, botColor) * profile.conversionTechnique * 5;
}

function getAllMovesForColor(board: Board, color: PieceColor): ScoredMove[] {
  return getAllLegalMoves(board, color).map(({ from, to }) => ({ from, to, score: 0 }));
}

function isMinorPiece(type: PieceType): boolean {
  return type === 'N' || type === 'S' || type === 'M' || type === 'PM';
}

function isEndgameBoard(board: Board): boolean {
  let remainingNonPawnMaterial = 0;

  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      const piece = board[row][col];
      if (!piece || piece.type === 'K' || piece.type === 'P') continue;
      remainingNonPawnMaterial += PIECE_VALUES[piece.type];
    }
  }

  return remainingNonPawnMaterial <= 1700;
}

function getSquareAttackers(board: Board, color: PieceColor, target: Position): number {
  const pieces = getAllPieces(board, color);
  let attackers = 0;

  for (const { pos } of pieces) {
    const legalMoves = getLegalMoves(board, pos);
    if (legalMoves.some((move) => move.row === target.row && move.col === target.col)) {
      attackers += 1;
    }
  }

  return attackers;
}

function getThreatValue(board: Board, origin: Position, color: PieceColor): number {
  const legalMoves = getLegalMoves(board, origin);
  let threatValue = 0;

  for (const target of legalMoves) {
    const targetPiece = board[target.row][target.col];
    if (!targetPiece || targetPiece.color === color) continue;
    threatValue = Math.max(threatValue, PIECE_VALUES[targetPiece.type]);
  }

  return threatValue;
}

function getDevelopmentScore(board: Board, move: ScoredMove): number {
  const piece = board[move.from.row][move.from.col];
  if (!piece || piece.type === 'K') return 0;

  const homeRow = piece.color === 'white' ? 0 : 7;
  const leavesHomeRow = move.from.row === homeRow && move.to.row !== homeRow;
  const centerGain = Math.max(0, CENTER_BONUS[move.to.row][move.to.col] - CENTER_BONUS[move.from.row][move.from.col]) / 10;

  if (isMinorPiece(piece.type)) {
    return (leavesHomeRow ? 1.2 : 0.35) + centerGain;
  }

  if (piece.type === 'R') {
    return (leavesHomeRow ? 0.8 : 0.2) + centerGain * 0.6;
  }

  if (piece.type === 'P') {
    return Math.max(0, piece.color === 'white' ? move.to.row - move.from.row : move.from.row - move.to.row) * 0.45;
  }

  return centerGain;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function getGamePhase(state: GameState): 'opening' | 'middlegame' | 'endgame' {
  if (isEndgameBoard(state.board)) {
    return 'endgame';
  }

  if (state.moveCount < 14) {
    return 'opening';
  }

  return 'middlegame';
}

function resolveStylePersona(options?: BotSearchOptions): BotEnginePersona | null {
  if (options?.campStyle) return options.campStyle;
  return options?.botId ? getBotPersonaById(options.botId).engine : null;
}

function getPersonaMoveBonus(
  state: GameState,
  newState: GameState,
  move: ScoredMove,
  profile: BotLevelConfig,
  styleOverride?: BotEnginePersona,
): number {
  if (!styleOverride) return 0;

  const persona = { engine: styleOverride };
  const piece = state.board[move.from.row][move.from.col];
  if (!piece) return 0;

  const opponent = piece.color === 'white' ? 'black' : 'white';
  const captured = state.board[move.to.row][move.to.col];
  const endgame = isEndgameBoard(newState.board) ? 1 : 0;
  const opening = isEndgameBoard(state.board) ? 0 : 1;
  const centerGain = (CENTER_BONUS[move.to.row][move.to.col] - CENTER_BONUS[move.from.row][move.from.col]) / 10;
  const development = getDevelopmentScore(state.board, move);
  const pawnAdvance = piece.type === 'P'
    ? Math.max(0, piece.color === 'white' ? move.to.row - move.from.row : move.from.row - move.to.row)
    : 0;
  const originMobility = getLegalMoves(state.board, move.from).length;
  const destinationMobility = getLegalMoves(newState.board, move.to).length;
  const mobilityGain = Math.max(0, destinationMobility - originMobility);
  const threatValue = getThreatValue(newState.board, move.to, piece.color) / 100;
  const attackers = getSquareAttackers(newState.board, opponent, move.to);
  const defenders = getSquareAttackers(newState.board, piece.color, move.to);
  const isHanging = attackers > 0 && defenders === 0;
  const isLoose = attackers > defenders;
  const kingActivity = piece.type === 'K' ? CENTER_BONUS[move.to.row][move.to.col] / 25 : 0;
  const riskTolerance = persona.engine.aggression - persona.engine.caution;
  const moveDistance = Math.abs(move.to.row - move.from.row) + Math.abs(move.to.col - move.from.col);

  let bonus = 0;

  if (captured) {
    bonus += (PIECE_VALUES[captured.type] / 100) * (7 + persona.engine.aggression * 3);
  }
  if (newState.isCheck) {
    bonus += 12 + persona.engine.aggression * 8 + persona.engine.trickiness * 4;
  }

  bonus += centerGain * (4 + persona.engine.development * 3);
  bonus += development * (4 + persona.engine.development * 4);
  bonus += pawnAdvance * (2 + persona.engine.aggression * 1.5);
  bonus += threatValue * (3 + persona.engine.trickiness * 5 + persona.engine.aggression * 2);
  bonus += mobilityGain * (0.6 + persona.engine.development * 0.3);
  bonus += endgame * kingActivity * persona.engine.endgame * 8;
  bonus += Math.max(0, riskTolerance) * moveDistance * 0.8;

  if (piece.type === 'K' && opening) {
    bonus -= 8 + persona.engine.caution * 7;
  }
  if (isHanging) {
    bonus -= 8 + persona.engine.caution * 9;
    bonus += riskTolerance * 7;
  } else if (isLoose) {
    bonus -= 3 + persona.engine.caution * 4;
    bonus += riskTolerance * 3;
  } else if (defenders > 0) {
    bonus += persona.engine.caution * 1.5;
  }

  let specializationBonus = 0;
  const specialization = styleOverride.specialization;
  if (specialization === 'opening') {
    if (state.moveCount < 20) {
      specializationBonus += centerGain * 7 + development * 6;
    } else if (endgame) {
      specializationBonus -= 4 + kingActivity * 4;
    }
  } else if (specialization === 'tactics') {
    specializationBonus += (captured ? (PIECE_VALUES[captured.type] / 100) * 8 : 0)
      + (newState.isCheck ? 10 : 0)
      + threatValue * 6;
    if (isHanging) specializationBonus += 7;
    else if (isLoose) specializationBonus += 3;
  } else if (specialization === 'endgame') {
    const evalForMover = evaluateBoard(state.board, piece.color);
    if (endgame) {
      specializationBonus += pawnAdvance * 4 + mobilityGain * 1.2 + (newState.isCheck ? 5 : 0);
      if (piece.type === 'K') specializationBonus += kingActivity * 6;
      if (evalForMover > 80) {
        specializationBonus += (captured ? 4 : 0) + (newState.isCheck ? 4 : 0);
        if (!captured && centerGain <= 0) specializationBonus -= 5;
      }
    } else if (state.moveCount < 20) {
      specializationBonus -= 5;
    }
  }

  const base = clamp(bonus * profile.styleInfluence, -profile.styleCap, profile.styleCap);
  return clamp(base + specializationBonus, -profile.styleCap - 24, profile.styleCap + 24);
}

function getStrengthMoveBias(
  state: GameState,
  newState: GameState,
  move: ScoredMove,
  profile: BotLevelConfig,
): number {
  const piece = state.board[move.from.row][move.from.col];
  if (!piece) return 0;

  const phase = getGamePhase(state);
  const opponent = piece.color === 'white' ? 'black' : 'white';
  const captured = state.board[move.to.row][move.to.col];
  const attackers = getSquareAttackers(newState.board, opponent, move.to);
  const defenders = getSquareAttackers(newState.board, piece.color, move.to);
  const isLoose = attackers > defenders;
  const isHanging = attackers > 0 && defenders === 0;
  const centerDelta = CENTER_BONUS[move.to.row][move.to.col] - CENTER_BONUS[move.from.row][move.from.col];
  const homeRow = piece.color === 'white' ? 0 : 7;
  const backRankMove = move.to.row === homeRow ? 1 : 0;
  const retreat = piece.color === 'white'
    ? Number(move.to.row < move.from.row)
    : Number(move.to.row > move.from.row);
  const sidePawnPush = piece.type === 'P' && (move.from.col <= 1 || move.from.col >= 6) ? 1 : 0;
  const earlyHeavyPieceMove = phase === 'opening' && (piece.type === 'R' || piece.type === 'K') ? 1 : 0;
  const captureGreed = captured ? (PIECE_VALUES[captured.type] / 100) * profile.captureGreed * 16 : 0;
  const passiveDrift = (retreat + backRankMove + Number(centerDelta < 0)) * profile.passiveBias * 6;
  const openingBadHabits = phase === 'opening'
    ? ((earlyHeavyPieceMove * 12) + (sidePawnPush * 6) + (Number(centerDelta < 0) * 5)) * (1 - profile.openingQuality)
    : 0;

  let bias = captureGreed + passiveDrift + openingBadHabits;

  if (isHanging) {
    bias -= 36 * profile.defenseAwareness;
    bias += profile.captureGreed * 7;
  } else if (isLoose) {
    bias -= 18 * profile.defenseAwareness;
  }

  if (phase === 'endgame') {
    const evalForMover = evaluateBoard(state.board, piece.color);
    const quietShuffle = !captured && centerDelta <= 0 ? 1 : 0;
    const conversion = profile.conversionTechnique;
    if (evalForMover > 100) {
      bias += quietShuffle * (1 - conversion) * 12;
      bias -= quietShuffle * conversion * 12;
      const pawnProgress = piece.type === 'P'
        ? Math.max(0, piece.color === 'white' ? move.to.row - move.from.row : move.from.row - move.to.row)
        : 0;
      bias += pawnProgress * conversion * 9;
      if (newState.isCheck) bias += conversion * 6;
      if (captured) bias += (PIECE_VALUES[captured.type] / 100) * conversion * 6;
      if (piece.type === 'K') {
        const enemyKing = findKing(newState.board, opponent);
        if (enemyKing) {
          const beforeDistance = Math.abs(move.from.row - enemyKing.row) + Math.abs(move.from.col - enemyKing.col);
          const afterDistance = Math.abs(move.to.row - enemyKing.row) + Math.abs(move.to.col - enemyKing.col);
          bias += Math.max(0, beforeDistance - afterDistance) * conversion * 5;
        }
      }
    } else {
      bias -= quietShuffle * profile.endgameAccuracy * 4;
    }
  } else {
    const evalForMover = evaluateBoard(state.board, piece.color);
    if (evalForMover > 150) {
      const conversion = profile.conversionTechnique;
      const pawnProgress = piece.type === 'P'
        ? Math.max(0, piece.color === 'white' ? move.to.row - move.from.row : move.from.row - move.to.row)
        : 0;
      bias += pawnProgress * conversion * 5;
      if (newState.isCheck) bias += conversion * 3;
      if (!captured && !newState.isCheck && centerDelta <= 0) bias -= conversion * 3;
    }
  }

  return bias;
}

function getMoveOrderingScore(board: Board, move: ScoredMove): number {
  const captured = board[move.to.row][move.to.col];
  const movingPiece = board[move.from.row][move.from.col];

  let score = CENTER_BONUS[move.to.row][move.to.col];

  if (captured) {
    score += PIECE_VALUES[captured.type] * 12;
  }

  if (movingPiece?.type === 'P') {
    score += movingPiece.color === 'white'
      ? PAWN_ADVANCE_BONUS_WHITE[move.to.row]
      : PAWN_ADVANCE_BONUS_BLACK[move.to.row];
  }

  if (movingPiece?.type === 'K') {
    score -= 12;
  }

  return score;
}

function getTacticalOrderingScore(state: GameState, move: ScoredMove): number {
  const captured = state.board[move.to.row][move.to.col];
  const movingPiece = state.board[move.from.row][move.from.col];
  let score = getMoveOrderingScore(state.board, move);

  if (engineMoveGivesCheck(state.board, move.from, move.to)) score += 900;
  if (captured && movingPiece) {
    score += (PIECE_VALUES[captured.type] - PIECE_VALUES[movingPiece.type] * 0.08) * 4;
  }

  return score;
}

function getBestRecaptureValue(state: GameState, color: PieceColor, target: Position): number {
  let bestValue = 0;

  for (const reply of getAllMovesForColor(state.board, color)) {
    if (reply.to.row !== target.row || reply.to.col !== target.col) continue;

    const captured = state.board[target.row][target.col];
    if (captured && captured.color !== color) {
      bestValue = Math.max(bestValue, PIECE_VALUES[captured.type]);
    }
  }

  return bestValue;
}

function getImmediateMaterialExposure(state: GameState, color: PieceColor): number {
  if (state.gameOver) return 0;

  let worstNetLoss = 0;
  const replies = getAllMovesForColor(state.board, state.turn);

  for (const reply of replies) {
    const captured = state.board[reply.to.row][reply.to.col];
    if (!captured || captured.color !== color || captured.type === 'K') continue;

    const nextState = makeMove(state, reply.from, reply.to);
    if (!nextState) continue;

    const recaptureValue = getBestRecaptureValue(nextState, color, reply.to);
    const netLoss = Math.max(0, PIECE_VALUES[captured.type] - recaptureValue);
    worstNetLoss = Math.max(worstNetLoss, netLoss);
  }

  return worstNetLoss;
}

function getRootSafetyOrderingScore(state: GameState, move: ScoredMove): number {
  const newState = makeMove(state, move.from, move.to);
  if (!newState) return -999999;

  const exposure = getImmediateMaterialExposure(newState, state.turn);
  return -exposure * 12;
}

function orderMoves(moves: ScoredMove[], board: Board, state?: GameState): ScoredMove[] {
  return moves
    .map((move) => ({
      move,
      score: state ? getTacticalOrderingScore(state, move) : getMoveOrderingScore(board, move),
    }))
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.move);
}

function orderRootMoves(moves: ScoredMove[], state: GameState, profile: BotLevelConfig, style?: BotEnginePersona | null): ScoredMove[] {
  return moves
    .map((move) => {
      const newState = makeMove(state, move.from, move.to);
      const personaBonus = newState ? getPersonaMoveBonus(state, newState, move, profile, style ?? undefined) : 0;
      return {
        ...move,
        score: getMoveOrderingScore(state.board, move)
          + getRootSafetyOrderingScore(state, move)
          + (newState ? personaBonus : -999999),
      };
    })
    .sort((a, b) => b.score - a.score);
}

function getMaterialExposurePenalty(state: GameState, color: PieceColor): number {
  const exposure = getImmediateMaterialExposure(state, color);
  if (exposure <= 0) return 0;
  return Math.round(exposure * 0.95);
}

function isBudgetExceeded(context: SearchContext): boolean {
  if (context.timedOut) {
    return true;
  }

  if (context.nodes >= context.maxNodes) {
    context.timedOut = true;
    return true;
  }

  if (context.deadlineAt !== null && Date.now() >= context.deadlineAt) {
    context.timedOut = true;
    return true;
  }

  return false;
}

function getBreadthLimit(profile: BotLevelConfig, ply: number): number {
  if (ply === 0) {
    return profile.rootBreadth;
  }

  const reduction = Math.min(2, ply - 1);
  return Math.max(3, profile.replyBreadth - reduction);
}

function getTerminalScore(state: GameState, botColor: PieceColor): number {
  if (state.isCheckmate) {
    return state.winner === botColor ? CHECKMATE_SCORE : -CHECKMATE_SCORE;
  }

  if (state.isDraw || state.isStalemate) {
    return 0;
  }

  return evaluateBoard(state.board, botColor);
}

function isCaptureMove(state: GameState, move: ScoredMove): boolean {
  const target = state.board[move.to.row][move.to.col];
  return Boolean(target && target.color !== state.turn);
}

function moveGivesCheck(state: GameState, move: ScoredMove): boolean {
  return engineMoveGivesCheck(state.board, move.from, move.to);
}

function createSearchBudget(maxDepth: number, maxNodes: number, maxMs: number | null): SearchBudget {
  return {
    maxDepth: Math.max(1, Math.round(maxDepth)),
    maxNodes: Math.max(1, Math.round(maxNodes)),
    maxMs: maxMs && maxMs > 0 ? Math.round(maxMs) : null,
  };
}

function splitSearchBudget(budget: SearchBudget, parts: number): SearchBudget {
  const safeParts = Math.max(1, parts);
  return {
    maxDepth: budget.maxDepth,
    maxNodes: Math.max(1, Math.floor(budget.maxNodes / safeParts)),
    maxMs: budget.maxMs === null ? null : Math.max(40, Math.floor(budget.maxMs / safeParts)),
  };
}

function getHighLevelSearchPlan(
  state: GameState,
  level: number,
  profile: BotLevelConfig,
  options?: BotSearchOptions,
): HighLevelSearchPlan {
  const legalMoves = getAllMovesForColor(state.board, state.turn);
  const inCheck = isInCheck(state.board, state.turn);
  const endgame = getGamePhase(state) === 'endgame' || Boolean(state.counting);
  const captureCount = legalMoves.filter((move) => isCaptureMove(state, move)).length;
  const checkingCount = legalMoves.filter((move) => moveGivesCheck(state, move)).length;
  const forcing = inCheck || checkingCount > 0 || captureCount >= 2;
  const levelBoost = Math.max(0, level - 10);

  let candidateCount = 5 + levelBoost;
  let primary = createSearchBudget(
    Math.max(options?.maxDepth ?? 0, 5 + Math.min(1, levelBoost)),
    Math.max(options?.maxNodes ?? 0, profile.maxNodes, 12000 + levelBoost * 3000),
    options?.maxMs ?? 360 + levelBoost * 120,
  );
  let validation = createSearchBudget(
    Math.max(primary.maxDepth + 1, 6 + Math.min(1, levelBoost)),
    Math.max(primary.maxNodes + 6000, 18000 + levelBoost * 4000),
    options?.maxMs ?? 520 + levelBoost * 160,
  );

  if (endgame) {
    candidateCount = 5;
    primary = createSearchBudget(
      Math.max(primary.maxDepth, 5 + Math.min(1, levelBoost)),
      Math.max(primary.maxNodes, 12000 + levelBoost * 3000),
      Math.max(primary.maxMs ?? 0, 650 + levelBoost * 120),
    );
    validation = createSearchBudget(
      Math.max(validation.maxDepth, 6 + Math.min(1, levelBoost)),
      Math.max(validation.maxNodes, 18000 + levelBoost * 4000),
      Math.max(validation.maxMs ?? 0, 900 + levelBoost * 150),
    );
  }

  if (forcing) {
    candidateCount = 6;
    primary = createSearchBudget(
      Math.max(primary.maxDepth, (inCheck ? 6 : 5) + Math.min(1, levelBoost)),
      Math.max(primary.maxNodes, (inCheck ? 18000 : 14000) + levelBoost * 4000),
      Math.max(primary.maxMs ?? 0, (inCheck ? 900 : 700) + levelBoost * 150),
    );
    validation = createSearchBudget(
      Math.max(validation.maxDepth, (inCheck ? 7 : 6) + Math.min(1, levelBoost)),
      Math.max(validation.maxNodes, (inCheck ? 26000 : 20000) + levelBoost * 5000),
      Math.max(validation.maxMs ?? 0, (inCheck ? 1200 : 950) + levelBoost * 180),
    );
  }

  return {
    exhaustiveRoot: inCheck,
    candidateCount: Math.min(legalMoves.length, Math.max(1, candidateCount)),
    primary,
    validation,
  };
}

function getImmediateReplyPenalty(state: GameState, botColor: PieceColor): number {
  const replies = orderMoves(getAllMovesForColor(state.board, state.turn), state.board);
  let penalty = 0;
  let strongestNetCapture = 0;

  for (const reply of replies) {
    const captured = state.board[reply.to.row][reply.to.col];
    const nextState = makeMove(state, reply.from, reply.to);
    if (!nextState) continue;

    if (nextState.gameOver && nextState.winner && nextState.winner !== botColor) {
      return -IMMEDIATE_MATE_PENALTY;
    }

    if (nextState.isCheck) {
      penalty -= 6;
    }

    if (captured && captured.color === botColor) {
      const recaptureValue = getBestRecaptureValue(nextState, botColor, reply.to);
      strongestNetCapture = Math.max(
        strongestNetCapture,
        Math.max(0, PIECE_VALUES[captured.type] - recaptureValue),
      );
    }
  }

  if (strongestNetCapture > 0) {
    penalty -= Math.round(strongestNetCapture * 0.95);
  }

  return penalty;
}

function scoreMoveWithBudget(
  state: GameState,
  move: { from: Position; to: Position },
  profile: BotLevelConfig,
  budget: SearchBudget,
): number {
  const nextState = makeMove(state, move.from, move.to);
  if (!nextState) return -Infinity;

  if (nextState.gameOver) {
    return getTerminalScore(nextState, state.turn);
  }

  const context: SearchContext = {
    deadlineAt: budget.maxMs !== null ? Date.now() + budget.maxMs : null,
    maxNodes: budget.maxNodes,
    nodes: 1,
    timedOut: false,
    transpositions: new Map(),
  };

  const result = minimax(
    nextState,
    Math.max(1, budget.maxDepth) - 1,
    -Infinity,
    Infinity,
    false,
    state.turn,
    context,
    profile,
    1,
  );

  return result.score + getImmediateReplyPenalty(nextState, state.turn);
}

function getBoardKey(state: GameState, botColor: PieceColor, depth: number, maximizing: boolean): string {
  const board = state.board
    .map((row) => row.map((piece) => (piece ? `${piece.color[0]}${piece.type}` : '..')).join(''))
    .join('/');
  return `${board}|${state.turn}|${botColor}|${depth}|${maximizing ? 1 : 0}|${state.counting?.type ?? ''}:${state.counting?.currentCount ?? ''}`;
}

function getPositionKey(state: GameState): string {
  const board = state.board
    .map((row) => row.map((piece) => (piece ? `${piece.color[0]}${piece.type}` : '..')).join(''))
    .join('/');
  return `${board}|${state.turn}|${state.counting?.type ?? ''}:${state.counting?.currentCount ?? ''}`;
}

function collectSeenPositionKeys(state: GameState): Set<string> {
  const keys = new Set<string>();
  let replay = createInitialGameState(0, 0);
  keys.add(getPositionKey(replay));
  for (const move of state.moveHistory) {
    const next = makeMove(replay, move.from, move.to);
    if (!next) break;
    keys.add(getPositionKey(next));
    replay = next;
  }
  keys.add(getPositionKey(state));
  return keys;
}

function isAheadRepetition(
  state: GameState,
  move: ScoredMove,
  seenPositionKeys?: ReadonlySet<string>,
): boolean {
  if (!seenPositionKeys || seenPositionKeys.size === 0) return false;
  const newState = makeMove(state, move.from, move.to);
  if (!newState) return false;
  if (!seenPositionKeys.has(getPositionKey(newState))) return false;
  return evaluateBoard(state.board, state.turn) > 80;
}

function withRepetitionAdjustment(
  state: GameState,
  move: ScoredMove,
  score: number,
  seenPositionKeys?: ReadonlySet<string>,
): number {
  return isAheadRepetition(state, move, seenPositionKeys) ? Math.min(score, 0) : score;
}

function minimax(
  state: GameState,
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean,
  botColor: PieceColor,
  context: SearchContext,
  profile: BotLevelConfig,
  ply: number,
): SearchResult {
  if (depth === 0 || state.gameOver) {
    if (state.isCheckmate) {
      return { score: maximizing ? -100000 + (10 - depth) : 100000 - (10 - depth), completed: true };
    }
    if (state.isDraw || state.isStalemate) {
      return { score: 0, completed: true };
    }

    return { score: evaluateSearchPosition(state, botColor, profile), completed: true };
  }

  if (isBudgetExceeded(context)) {
    return { score: evaluateSearchPosition(state, botColor, profile), completed: false };
  }

  const cacheKey = context.transpositions ? getBoardKey(state, botColor, depth, maximizing) : null;
  const cached = cacheKey ? context.transpositions?.get(cacheKey) : null;
  if (cached && cached.depth >= depth) {
    return cached;
  }

  let moves = getAllMovesForColor(state.board, state.turn);
  if (moves.length === 0) {
    if (isInCheck(state.board, state.turn)) {
      return { score: maximizing ? -100000 + (10 - depth) : 100000 - (10 - depth), completed: true };
    }

    return { score: 0, completed: true };
  }

  moves = orderMoves(moves, state.board, state).slice(0, getBreadthLimit(profile, ply));

  if (maximizing) {
    let maxEval = -Infinity;

    for (const move of moves) {
      if (isBudgetExceeded(context)) {
        return { score: maxEval === -Infinity ? evaluateSearchPosition(state, botColor, profile) : maxEval, completed: false };
      }

      context.nodes += 1;
      const newState = makeMove(state, move.from, move.to);
      if (!newState) continue;

      const result = minimax(newState, depth - 1, alpha, beta, false, botColor, context, profile, ply + 1);
      maxEval = Math.max(maxEval, result.score);
      alpha = Math.max(alpha, result.score);

      if (!result.completed) {
        return { score: maxEval === -Infinity ? result.score : maxEval, completed: false };
      }

      if (beta <= alpha) break;
    }

    const result = { score: maxEval === -Infinity ? evaluateSearchPosition(state, botColor, profile) : maxEval, completed: true };
    if (cacheKey) context.transpositions?.set(cacheKey, { ...result, depth });
    return result;
  }

  let minEval = Infinity;

  for (const move of moves) {
    if (isBudgetExceeded(context)) {
      return { score: minEval === Infinity ? evaluateSearchPosition(state, botColor, profile) : minEval, completed: false };
    }

    context.nodes += 1;
    const newState = makeMove(state, move.from, move.to);
    if (!newState) continue;

    const result = minimax(newState, depth - 1, alpha, beta, true, botColor, context, profile, ply + 1);
    minEval = Math.min(minEval, result.score);
    beta = Math.min(beta, result.score);

    if (!result.completed) {
      return { score: minEval === Infinity ? result.score : minEval, completed: false };
    }

    if (beta <= alpha) break;
  }

  const result = { score: minEval === Infinity ? evaluateSearchPosition(state, botColor, profile) : minEval, completed: true };
  if (cacheKey) context.transpositions?.set(cacheKey, { ...result, depth });
  return result;
}

function applyDifficultyVariance(
  moves: ScoredMove[],
  profile: BotLevelConfig,
  randomFn: () => number,
): ScoredMove[] {
  if (moves.length === 0 || profile.noise <= 0) {
    return [...moves];
  }

  return moves.map((move) => ({
    ...move,
    score: move.score + ((randomFn() * 2) - 1) * profile.noise,
  }));
}

function rebalanceWeaknessBuckets(
  profile: BotLevelConfig,
  state: GameState,
  bestScore: number,
): BotLevelConfig['bucketWeights'] {
  const phase = getGamePhase(state);
  const weights = { ...profile.bucketWeights };

  const slipInOpening = phase === 'opening' ? (1 - profile.openingQuality) * 0.12 : 0;
  const slipInEndgame = phase === 'endgame' ? (1 - profile.endgameAccuracy) * 0.12 : 0;
  const conversionWobble = bestScore > 180 ? (1 - profile.conversionTechnique) * 0.14 : 0;
  const pressureWobble = bestScore < -120 ? (1 - profile.defenseAwareness) * 0.08 : 0;
  const totalSlip = slipInOpening + slipInEndgame + conversionWobble + pressureWobble;

  if (totalSlip > 0) {
    const removable = Math.min(totalSlip, Math.max(0, weights.best + weights.solid - 0.2));
    const fromBest = Math.min(weights.best * 0.6, removable * 0.55);
    const fromSolid = Math.min(weights.solid * 0.5, removable - fromBest);
    weights.best -= fromBest;
    weights.solid -= fromSolid;
    const distributed = fromBest + fromSolid;
    weights.inaccuracy += distributed * 0.34;
    weights.mistake += distributed * 0.43;
    weights.blunder += distributed * 0.23;
  }

  const total = weights.best + weights.solid + weights.inaccuracy + weights.mistake + weights.blunder;
  return {
    best: weights.best / total,
    solid: weights.solid / total,
    inaccuracy: weights.inaccuracy / total,
    mistake: weights.mistake / total,
    blunder: weights.blunder / total,
  };
}

function classifyMoveBucket(bestScore: number, moveScore: number): keyof BotLevelConfig['bucketWeights'] {
  const delta = bestScore - moveScore;
  if (delta <= 24) return 'best';
  if (delta <= 90) return 'solid';
  if (delta <= 180) return 'inaccuracy';
  if (delta <= 320) return 'mistake';
  return 'blunder';
}

function pickWeightedBucket(
  profile: BotLevelConfig,
  state: GameState,
  scoredMoves: ScoredMove[],
  randomFn: () => number,
): keyof BotLevelConfig['bucketWeights'] {
  const bestScore = Math.max(...scoredMoves.map((move) => move.score));
  const availableBuckets = new Set(scoredMoves.map((move) => classifyMoveBucket(bestScore, move.score)));
  const weights = rebalanceWeaknessBuckets(profile, state, bestScore);
  const orderedBuckets: (keyof BotLevelConfig['bucketWeights'])[] = ['best', 'solid', 'inaccuracy', 'mistake', 'blunder'];
  const filtered = orderedBuckets
    .filter((bucket) => availableBuckets.has(bucket))
    .map((bucket) => ({ bucket, weight: weights[bucket] }));

  const total = filtered.reduce((sum, entry) => sum + entry.weight, 0);
  let threshold = randomFn() * total;

  for (const entry of filtered) {
    threshold -= entry.weight;
    if (threshold <= 0) {
      return entry.bucket;
    }
  }

  return filtered[filtered.length - 1]?.bucket ?? 'best';
}

function chooseMove(
  state: GameState,
  scoredMoves: ScoredMove[],
  profile: BotLevelConfig,
  options?: BotSearchOptions,
): ScoredMove | null {
  if (scoredMoves.length === 0) return null;

  const randomFn = options?.randomFn ?? Math.random;
  const noisyMoves = applyDifficultyVariance(scoredMoves, profile, randomFn);
  const bestScore = Math.max(...noisyMoves.map((move) => move.score));
  const bucket = pickWeightedBucket(profile, state, noisyMoves, randomFn);
  const bucketMoves = noisyMoves.filter((move) => classifyMoveBucket(bestScore, move.score) === bucket);
  const candidates = bucketMoves.length > 0 ? bucketMoves : noisyMoves;

  const ranked = candidates
    .map((move) => {
      const newState = makeMove(state, move.from, move.to);
      const styleBonus = newState ? getPersonaMoveBonus(state, newState, move, profile, resolveStylePersona(options) ?? undefined) : 0;
      const habitBias = newState ? getStrengthMoveBias(state, newState, move, profile) : 0;
      const adjustedScore = withRepetitionAdjustment(state, move, move.score, options?.seenPositionKeys);
      return {
        ...move,
        score: (adjustedScore * profile.evaluationSharpness) + styleBonus + habitBias,
      };
    })
    .sort((a, b) => b.score - a.score);

  if (profile.choiceWindow > 1 && randomFn() < profile.randomPickChance) {
    const pool = ranked.slice(0, Math.min(profile.choiceWindow, ranked.length));
    return pool[Math.floor(randomFn() * pool.length)];
  }

  return ranked[0];
}

function getHeuristicFallbackMove(state: GameState, profile: BotLevelConfig, options?: BotSearchOptions): ScoredMove | null {
  const moves = orderRootMoves(getAllMovesForColor(state.board, state.turn), state, profile, resolveStylePersona(options))
    .slice(0, Math.max(1, profile.rootBreadth));

  const scoredMoves = moves.map((move) => {
    const newState = makeMove(state, move.from, move.to);
    return {
      ...move,
      score: getMoveOrderingScore(state.board, move)
        + (newState ? getStrengthMoveBias(state, newState, move, profile) : 0)
        - (newState ? getMaterialExposurePenalty(newState, state.turn) : 999999),
    };
  });

  return chooseMove(state, scoredMoves, profile, options);
}

function searchBestMove(
  state: GameState,
  profile: BotLevelConfig,
  options?: BotSearchOptions,
): ScoredMove | null {
  let rootMoves = orderRootMoves(getAllMovesForColor(state.board, state.turn), state, profile, resolveStylePersona(options));
  if (rootMoves.length === 0) return null;

  const context: SearchContext = {
    deadlineAt: options?.maxMs && options.maxMs > 0 ? Date.now() + options.maxMs : null,
    maxNodes: Math.max(1, Math.round(options?.maxNodes ?? profile.maxNodes)),
    nodes: 0,
    timedOut: false,
  };

  const maxDepth = Math.max(1, Math.round(options?.maxDepth ?? profile.maxDepth));
  let bestMove = getHeuristicFallbackMove(state, profile, options);
  let bestRootMoves = [...rootMoves];

  for (let depth = 1; depth <= maxDepth; depth += 1) {
    if (isBudgetExceeded(context)) break;

    const iterationMoves: ScoredMove[] = [];
    const candidates = bestRootMoves.slice(0, Math.min(bestRootMoves.length, profile.rootBreadth));
    let completed = true;

    for (const move of candidates) {
      if (isBudgetExceeded(context)) {
        completed = false;
        break;
      }

      context.nodes += 1;
      const newState = makeMove(state, move.from, move.to);
      if (!newState) continue;

      const result = minimax(newState, depth - 1, -Infinity, Infinity, false, state.turn, context, profile, 1);
      iterationMoves.push({
        from: move.from,
        to: move.to,
        score: result.score,
      });

      if (!result.completed) {
        completed = false;
        break;
      }
    }

    if (iterationMoves.length === 0) {
      break;
    }

    bestRootMoves = [...iterationMoves].sort((a, b) => b.score - a.score);

    if (completed) {
      bestMove = chooseMove(state, bestRootMoves, profile, options);
      continue;
    }

    break;
  }

  return bestMove;
}

function searchBestMoveHighLevel(
  state: GameState,
  level: number,
  profile: BotLevelConfig,
  options?: BotSearchOptions,
): ScoredMove | null {
  const rootMoves = orderRootMoves(getAllMovesForColor(state.board, state.turn), state, profile, resolveStylePersona(options));
  if (rootMoves.length === 0) return null;

  const plan = getHighLevelSearchPlan(state, level, profile, options);
  const rootLimit = plan.exhaustiveRoot
    ? rootMoves.length
    : Math.min(rootMoves.length, Math.max(plan.candidateCount * 2, profile.rootBreadth + 4));

  const primaryScores = rootMoves
    .slice(0, rootLimit)
    .map((move) => ({
      from: move.from,
      to: move.to,
      score: withRepetitionAdjustment(
        state,
        move,
        scoreMoveWithBudget(state, move, profile, splitSearchBudget(plan.primary, rootLimit)),
        options?.seenPositionKeys,
      ),
    }))
    .sort((a, b) => b.score - a.score);

  const finalists = primaryScores
    .slice(0, Math.min(plan.candidateCount, primaryScores.length))
    .map((move) => ({
      from: move.from,
      to: move.to,
      score: withRepetitionAdjustment(
        state,
        move,
        scoreMoveWithBudget(state, move, profile, splitSearchBudget(plan.validation, Math.min(plan.candidateCount, primaryScores.length))),
        options?.seenPositionKeys,
      ),
    }))
    .sort((a, b) => b.score - a.score);

  const style = resolveStylePersona(options) ?? undefined;
  const ranked = finalists
    .map((move) => {
      const newState = makeMove(state, move.from, move.to);
      const styleBonus = newState ? getPersonaMoveBonus(state, newState, move, profile, style) : 0;
      const habitBias = newState ? getStrengthMoveBias(state, newState, move, profile) : 0;
      return {
        ...move,
        score: withRepetitionAdjustment(state, move, move.score, options?.seenPositionKeys) + styleBonus + habitBias,
      };
    })
    .sort((a, b) => b.score - a.score);

  return ranked[0] ?? primaryScores[0] ?? null;
}

export function scoreBotMoveCandidate(
  state: GameState,
  level: number,
  candidate: { from: Position; to: Position } | null,
  options?: BotSearchOptions,
): number {
  if (state.gameOver || !candidate) return -Infinity;

  const normalizedLevel = clampBotLevel(level);
  const profile = getBotLevelConfig(normalizedLevel);

  if (normalizedLevel >= 10) {
    const plan = getHighLevelSearchPlan(state, normalizedLevel, profile, options);
    return scoreMoveWithBudget(state, candidate, profile, plan.validation);
  }

  const budget = createSearchBudget(
    options?.maxDepth ?? profile.maxDepth,
    options?.maxNodes ?? profile.maxNodes,
    options?.maxMs ?? profile.maxMs,
  );
  return scoreMoveWithBudget(state, candidate, profile, budget);
}

export function getBotMoveForLevel(
  state: GameState,
  level: number,
  options?: BotSearchOptions,
): { from: Position; to: Position } | null {
  if (state.gameOver) return null;

  const tablebaseMove = getEndgameTablebaseMove(state);
  if (tablebaseMove) return tablebaseMove;

  const normalizedLevel = clampBotLevel(level);
  const profile = getBotLevelConfig(normalizedLevel);
  const searchOptions: BotSearchOptions = {
    ...options,
    seenPositionKeys: options?.seenPositionKeys ?? collectSeenPositionKeys(state),
  };
  const move = normalizedLevel >= 10
    ? searchBestMoveHighLevel(state, normalizedLevel, profile, searchOptions)
    : searchBestMove(state, profile, searchOptions);
  if (!move) return null;

  return { from: move.from, to: move.to };
}

export function getBotPublicStrengthLabel(level: number): BotPublicStrengthLabel {
  return getBotDisplayedStrength(level).label;
}

export function getBotDisplayedRating(level: number): number {
  return getBotDisplayedStrength(level).rating;
}

export function shouldUseExternalEngineForBot(level: number): boolean {
  return getBotLevelConfig(level).allowExternalEngine;
}

export function getBotMove(
  state: GameState,
  difficulty: BotDifficulty,
): { from: Position; to: Position } | null {
  if (state.gameOver) return null;

  const tablebaseMove = getEndgameTablebaseMove(state);
  if (tablebaseMove) return tablebaseMove;

  const legacyLevel = difficulty === 'easy' ? 2 : difficulty === 'medium' ? 6 : 10;
  const profile = getBotLevelConfig(legacyLevel);
  const seenPositionKeys = collectSeenPositionKeys(state);
  const move = legacyLevel >= 10
    ? searchBestMoveHighLevel(state, legacyLevel, profile, {
      maxDepth: profile.maxDepth,
      maxNodes: profile.maxNodes,
      maxMs: null,
      seenPositionKeys,
    })
    : searchBestMove(state, profile, {
      maxDepth: profile.maxDepth,
      maxNodes: profile.maxNodes,
      maxMs: null,
      seenPositionKeys,
    });

  if (!move) return null;
  return { from: move.from, to: move.to };
}
