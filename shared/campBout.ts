import { createInitialGameState, makeMove } from './engine';
import { getBotMoveForLevel } from './botEngine';
import { mulberry32 } from './random';
import { PIECE_VALUES } from './makrukEval';
import type { Board, Move, PieceColor, PieceType, GameState } from './types';
import {
  campStyleToEnginePersona,
  type CampArchetypeId,
  type CampBoutOutcome,
  type CampStyle,
} from './campMode';
import type { CampSpecializationId } from './campTraining';

export interface CampBoutCombatant {
  archetype: CampArchetypeId;
  style: CampStyle;
  level: number;
  specialization?: CampSpecializationId | null;
  /** When set, the house bot persona provides the style instead of the camp sliders. */
  botId?: string;
}

export interface CampVsCampSimulationOptions {
  white: CampBoutCombatant;
  black: CampBoutCombatant;
  maxPlies?: number;
  moveBudgetMs?: number;
  seed?: number;
}

export interface CampSideStats {
  captures: number;
  checks: number;
  maxMaterialLead: number;
}

export interface CampVsCampTurningPoint {
  ply: number;
  side: PieceColor;
  capturedType: PieceType | null;
  move: Move;
}

export interface CampVsCampSimulationResult {
  moves: Move[];
  finalBoard: Board;
  finalState: GameState;
  winner: 'white' | 'black' | 'draw';
  resultReason: string;
  moveCount: number;
  whiteStats: CampSideStats;
  blackStats: CampSideStats;
  turningPoint: CampVsCampTurningPoint | null;
}

export interface CampBoutSimulationOptions {
  campArchetype: CampArchetypeId;
  campStyle: CampStyle;
  campLevel: number;
  campSpecialization?: CampSpecializationId | null;
  campColor: PieceColor;
  opponentBotId: string;
  opponentLevel: number;
  maxPlies?: number;
  moveBudgetMs?: number;
  seed?: number;
}

export interface CampBoutTurningPoint {
  ply: number;
  side: 'camp' | 'opponent';
  capturedType: PieceType | null;
  move: Move;
}

export interface CampBoutReport {
  campSide: PieceColor;
  outcome: CampBoutOutcome;
  resultReason: string;
  moveCount: number;
  campStats: CampSideStats;
  opponentStats: CampSideStats;
  turningPoint: CampBoutTurningPoint | null;
}

export interface CampBoutSimulationResult extends CampBoutReport {
  moves: Move[];
  finalBoard: Board;
  finalState: GameState;
}

export const CAMP_BOUT_DEFAULT_MAX_PLIES = 240;
export const CAMP_BOUT_DEFAULT_MOVE_BUDGET_MS = 40;

function materialBalance(board: Board): number {
  let balance = 0;
  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      const piece = board[row][col];
      if (!piece) continue;
      balance += piece.color === 'white' ? PIECE_VALUES[piece.type] : -PIECE_VALUES[piece.type];
    }
  }
  return balance;
}

export function simulateCampVsCampBout(options: CampVsCampSimulationOptions): CampVsCampSimulationResult {
  const seed = options.seed ?? Date.now();
  const randomFn = mulberry32(seed);
  const maxPlies = options.maxPlies ?? CAMP_BOUT_DEFAULT_MAX_PLIES;
  const moveBudgetMs = options.moveBudgetMs ?? CAMP_BOUT_DEFAULT_MOVE_BUDGET_MS;

  const whitePersona = options.white.botId
    ? undefined
    : campStyleToEnginePersona(options.white.archetype, options.white.style, options.white.level, options.white.specialization ?? null);
  const blackPersona = options.black.botId
    ? undefined
    : campStyleToEnginePersona(options.black.archetype, options.black.style, options.black.level, options.black.specialization ?? null);

  let state = createInitialGameState(0, 0);
  const moves: Move[] = [];
  const whiteStats: CampSideStats = { captures: 0, checks: 0, maxMaterialLead: 0 };
  const blackStats: CampSideStats = { captures: 0, checks: 0, maxMaterialLead: 0 };

  let bestSwing = 0;
  let turningPoint: CampVsCampTurningPoint | null = null;
  let lastWhiteLead = 0;

  while (!state.gameOver && state.moveCount < maxPlies) {
    const mover = state.turn;
    const isWhiteMove = mover === 'white';
    const combatant = isWhiteMove ? options.white : options.black;
    const move = getBotMoveForLevel(state, combatant.level, {
      maxMs: moveBudgetMs,
      randomFn,
      campStyle: isWhiteMove ? whitePersona : blackPersona,
      botId: combatant.botId,
    });
    if (!move) break;

    const captured = state.board[move.to.row][move.to.col];
    const nextState = makeMove(state, move.from, move.to);
    if (!nextState) break;

    const playedMove: Move = { from: move.from, to: move.to };
    moves.push(playedMove);

    const stats = isWhiteMove ? whiteStats : blackStats;
    if (captured) stats.captures += 1;
    if (nextState.isCheck) stats.checks += 1;

    const whiteLead = materialBalance(nextState.board);
    whiteStats.maxMaterialLead = Math.max(whiteStats.maxMaterialLead, whiteLead);
    blackStats.maxMaterialLead = Math.max(blackStats.maxMaterialLead, -whiteLead);

    const swing = Math.abs(whiteLead - lastWhiteLead);
    if (swing > bestSwing) {
      bestSwing = swing;
      turningPoint = {
        ply: moves.length,
        side: mover,
        capturedType: captured ? captured.type : null,
        move: playedMove,
      };
    }
    lastWhiteLead = whiteLead;

    state = nextState;
  }

  const winner: 'white' | 'black' | 'draw' = state.gameOver && state.winner
    ? state.winner
    : 'draw';
  const resultReason = state.gameOver
    ? String(state.resultReason ?? 'game_over')
    : state.moveCount >= maxPlies
      ? 'max_plies'
      : 'no_moves';

  return {
    moves,
    finalBoard: state.board,
    finalState: state,
    winner,
    resultReason,
    moveCount: moves.length,
    whiteStats,
    blackStats,
    turningPoint: winner === 'draw' ? null : turningPoint,
  };
}

export function simulateCampBout(options: CampBoutSimulationOptions): CampBoutSimulationResult {
  const campCombatant: CampBoutCombatant = {
    archetype: options.campArchetype,
    style: options.campStyle,
    level: options.campLevel,
    specialization: options.campSpecialization ?? null,
  };
  const opponentCombatant: CampBoutCombatant = {
    archetype: options.campArchetype,
    style: options.campStyle,
    level: options.opponentLevel,
    botId: options.opponentBotId,
  };

  const white = options.campColor === 'white' ? campCombatant : opponentCombatant;
  const black = options.campColor === 'white' ? opponentCombatant : campCombatant;
  const raw = simulateCampVsCampBout({
    white,
    black,
    maxPlies: options.maxPlies,
    moveBudgetMs: options.moveBudgetMs,
    seed: options.seed,
  });

  const outcome: CampBoutOutcome = raw.winner === 'draw'
    ? 'draw'
    : raw.winner === options.campColor ? 'win' : 'loss';
  const campStats = options.campColor === 'white' ? raw.whiteStats : raw.blackStats;
  const opponentStats = options.campColor === 'white' ? raw.blackStats : raw.whiteStats;
  const turningPoint: CampBoutTurningPoint | null = raw.turningPoint
    ? {
      ply: raw.turningPoint.ply,
      side: raw.turningPoint.side === options.campColor ? 'camp' : 'opponent',
      capturedType: raw.turningPoint.capturedType,
      move: raw.turningPoint.move,
    }
    : null;

  return {
    campSide: options.campColor,
    outcome,
    resultReason: raw.resultReason,
    moveCount: raw.moveCount,
    campStats,
    opponentStats,
    turningPoint,
    moves: raw.moves,
    finalBoard: raw.finalBoard,
    finalState: raw.finalState,
  };
}

export function campResultFromVsCampResult(
  raw: CampVsCampSimulationResult,
  campColor: PieceColor,
): CampBoutSimulationResult {
  const outcome: CampBoutOutcome = raw.winner === 'draw'
    ? 'draw'
    : raw.winner === campColor ? 'win' : 'loss';
  const campStats = campColor === 'white' ? raw.whiteStats : raw.blackStats;
  const opponentStats = campColor === 'white' ? raw.blackStats : raw.whiteStats;
  const turningPoint: CampBoutTurningPoint | null = raw.turningPoint
    ? {
      ply: raw.turningPoint.ply,
      side: raw.turningPoint.side === campColor ? 'camp' : 'opponent',
      capturedType: raw.turningPoint.capturedType,
      move: raw.turningPoint.move,
    }
    : null;

  return {
    campSide: campColor,
    outcome,
    resultReason: raw.resultReason,
    moveCount: raw.moveCount,
    campStats,
    opponentStats,
    turningPoint,
    moves: raw.moves,
    finalBoard: raw.finalBoard,
    finalState: raw.finalState,
  };
}

export function simulateCampVsCampBoutFromPerspective(params: {
  camp: CampBoutCombatant;
  opponent: CampBoutCombatant;
  campColor: PieceColor;
  maxPlies?: number;
  moveBudgetMs?: number;
  seed?: number;
}): CampBoutSimulationResult {
  const white = params.campColor === 'white' ? params.camp : params.opponent;
  const black = params.campColor === 'white' ? params.opponent : params.camp;
  const raw = simulateCampVsCampBout({
    white,
    black,
    maxPlies: params.maxPlies,
    moveBudgetMs: params.moveBudgetMs,
    seed: params.seed,
  });
  return campResultFromVsCampResult(raw, params.campColor);
}
