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
import { searchGameState, type SearchLimits } from './makrukSearch';

export { getBotLevelConfig };

export type BotDifficulty = 'easy' | 'medium' | 'hard';

export interface BotSearchOptions {
  maxDepth?: number;
  maxNodes?: number;
  maxMs?: number | null;
  botId?: string;
  randomFn?: () => number;
  /** Internal: positions already seen in this game, used to avoid shuffling when ahead. */
  seenPositionKeys?: ReadonlySet<string>;
}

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

function getBestRecaptureValue(board: Board, color: PieceColor, target: Position): number {
  const captured = board[target.row][target.col];
  if (!captured || captured.color === color) return 0;

  for (const { pos } of getAllPieces(board, color)) {
    const legalMoves = getLegalMoves(board, pos);
    if (legalMoves.some((move) => move.row === target.row && move.col === target.col)) {
      return PIECE_VALUES[captured.type];
    }
  }

  return 0;
}

function getImmediateMaterialExposure(state: GameState, color: PieceColor): number {
  if (state.gameOver) return 0;

  let worstNetLoss = 0;
  for (const reply of getAllLegalMoves(state.board, state.turn)) {
    const captured = state.board[reply.to.row][reply.to.col];
    if (!captured || captured.color !== color || captured.type === 'K') continue;

    const nextState = makeMove(state, reply.from, reply.to);
    if (!nextState) continue;

    const recaptureValue = getBestRecaptureValue(nextState.board, color, reply.to);
    worstNetLoss = Math.max(worstNetLoss, Math.max(0, PIECE_VALUES[captured.type] - recaptureValue));
  }

  return worstNetLoss;
}

function orderCandidateMoves(
  state: GameState,
  scoredMoves: ScoredMove[],
  profile: BotLevelConfig,
  breadth: number,
): ScoredMove[] {
  const ordered = [...scoredMoves].sort((a, b) => b.score - a.score);
  if (profile.tacticalDepth > 1 || ordered.length <= breadth) return ordered.slice(0, breadth);

  // Shallow levels do not see the opponent's reply, so a move that hangs
  // material can still score well statically. Keep the candidate pool honest
  // by ordering on the immediate material exposure the move leaves behind.
  return ordered
    .map((move) => {
      const nextState = makeMove(state, move.from, move.to);
      const exposure = nextState ? getImmediateMaterialExposure(nextState, state.turn) : 999_999;
      return { move, order: move.score - (exposure * 12) };
    })
    .sort((a, b) => b.order - a.order)
    .slice(0, breadth)
    .map((entry) => entry.move);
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

  return clamp(bonus * profile.styleInfluence, -profile.styleCap, profile.styleCap);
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

function getPositionKey(state: GameState): string {
  const board = state.board
    .map((row) => row.map((piece) => (piece ? `${piece.color[0]}${piece.type}` : '..')).join(''))
    .join('/');
  return `${board}|${state.turn}|${state.counting?.type ?? ''}:${state.counting?.currentCount ?? ''}`;
}

function collectSeenPositionKeys(state: GameState): Set<string> {
  const keys = new Set<string>();
  let replay = createInitialGameState(0, 0, state.rulesProfile ?? 'legacy-playok');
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

  const slipInOpening = phase === 'opening' ? (1 - profile.openingQuality) * 0.06 : 0;
  const slipInEndgame = phase === 'endgame' ? (1 - profile.endgameAccuracy) * 0.06 : 0;
  const conversionWobble = bestScore > 180 ? (1 - profile.conversionTechnique) * 0.07 : 0;
  const pressureWobble = bestScore < -120 ? (1 - profile.defenseAwareness) * 0.04 : 0;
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

const MATE_THRESHOLD = 90000;

function resolveSearchLimits(profile: BotLevelConfig, options?: BotSearchOptions): SearchLimits {
  const maxDepth = Math.max(1, Math.round(options?.maxDepth ?? profile.maxDepth));
  const maxNodes = Math.max(1, Math.round(options?.maxNodes ?? profile.maxNodes));
  const rawMs = options?.maxMs !== undefined ? options.maxMs : profile.maxMs;
  const maxMs = rawMs && rawMs > 0 ? Math.round(rawMs) : null;
  return { maxDepth, maxNodes, maxMs, quiescence: profile.tacticalDepth >= 2 };
}

function searchRootMoves(state: GameState, profile: BotLevelConfig, options?: BotSearchOptions): ScoredMove[] {
  const outcome = searchGameState(state, resolveSearchLimits(profile, options));
  return outcome.moves.map((move) => ({
    from: { row: move.from >> 3, col: move.from & 7 },
    to: { row: move.to >> 3, col: move.to & 7 },
    score: move.score,
  }));
}

function chooseMove(
  state: GameState,
  scoredMoves: ScoredMove[],
  profile: BotLevelConfig,
  options?: BotSearchOptions,
): ScoredMove | null {
  if (scoredMoves.length === 0) return null;

  const randomFn = options?.randomFn ?? Math.random;
  const candidateBreadth = Math.max(2, Math.min(scoredMoves.length, profile.rootBreadth));
  const candidateMoves = orderCandidateMoves(state, scoredMoves, profile, candidateBreadth);
  const noisyMoves = applyDifficultyVariance(candidateMoves, profile, randomFn);

  // Bots without tactical look-ahead (tacticalDepth 1) sometimes play a
  // stumble move from their candidate list instead of the move their shallow
  // search liked. Keeping the stumble inside the candidate breadth makes it a
  // plausible human slip rather than a random legal move.
  if (profile.tacticalDepth <= 1 && noisyMoves.length > 1) {
    const slipChance = (1 - profile.evaluationSharpness) * 0.5;
    if (randomFn() < slipChance) {
      return noisyMoves[Math.floor(randomFn() * noisyMoves.length)];
    }
  }

  const bestScore = Math.max(...noisyMoves.map((move) => move.score));

  // A level's defensive awareness bounds how much material it is willing to
  // give away: strong bots never enter the mistake/blunder buckets, weak bots
  // stay free to slip.
  const safetyMargin = 160 + (1 - profile.defenseAwareness) * 560;
  const safeMoves = noisyMoves.filter((move) => bestScore - move.score <= safetyMargin);
  const pool = safeMoves.length > 0 ? safeMoves : noisyMoves;
  const poolBest = Math.max(...pool.map((move) => move.score));
  const bucket = pickWeightedBucket(profile, state, pool, randomFn);
  const bucketMoves = pool.filter((move) => classifyMoveBucket(poolBest, move.score) === bucket);
  const candidates = bucketMoves.length > 0 ? bucketMoves : pool;
  const stylePersona = resolveStylePersona(options);

  const ranked = candidates
    .map((move) => {
      const newState = makeMove(state, move.from, move.to);
      const styleBonus = newState ? getPersonaMoveBonus(state, newState, move, profile, stylePersona ?? undefined) : 0;
      const habitBias = newState ? getStrengthMoveBias(state, newState, move, profile) : 0;
      const adjustedScore = withRepetitionAdjustment(state, move, move.score, options?.seenPositionKeys);
      return {
        ...move,
        searchScore: adjustedScore,
        score: (adjustedScore * profile.evaluationSharpness) + styleBonus + habitBias,
      };
    })
    .sort((a, b) => {
      // Style and habit biases may reorder equal-looking candidates, but never a
      // forced mate: when several moves mate, the shortest mate wins.
      const bothMate = Math.abs(a.searchScore) >= MATE_THRESHOLD && Math.abs(b.searchScore) >= MATE_THRESHOLD;
      return bothMate ? b.searchScore - a.searchScore : b.score - a.score;
    });

  if (profile.choiceWindow > 1 && randomFn() < profile.randomPickChance) {
    const poolToPick = ranked.slice(0, Math.min(profile.choiceWindow, ranked.length));
    return poolToPick[Math.floor(randomFn() * poolToPick.length)];
  }

  return ranked[0];
}

function pickBestRootMove(
  state: GameState,
  profile: BotLevelConfig,
  options?: BotSearchOptions,
): ScoredMove | null {
  const scoredMoves = searchRootMoves(state, profile, options);
  return chooseMove(state, scoredMoves, profile, options);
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
  const moves = searchRootMoves(state, profile, options);
  const match = moves.find(
    (move) =>
      move.from.row === candidate.from.row &&
      move.from.col === candidate.from.col &&
      move.to.row === candidate.to.row &&
      move.to.col === candidate.to.col,
  );

  return match ? match.score : -Infinity;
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
  const move = pickBestRootMove(state, profile, searchOptions);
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
  const move = pickBestRootMove(state, profile, {
    maxDepth: profile.maxDepth,
    maxNodes: profile.maxNodes,
    maxMs: null,
    seenPositionKeys,
  });

  if (!move) return null;
  return { from: move.from, to: move.to };
}
