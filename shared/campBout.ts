import { createInitialGameState, makeMove } from './engine';
import { getBotMoveForLevel } from './botEngine';
import { mulberry32 } from './random';
import { PIECE_VALUES } from './makrukEval';
import type { Board, Move, PieceColor, PieceType, GameState } from './types';
import type { BotEnginePersona } from './botPersonas';
import {
  campStyleToEnginePersona,
  type CampArchetypeId,
  type CampBoutOutcome,
  type CampStyle,
} from './campMode';

export interface CampBoutSimulationOptions {
  campArchetype: CampArchetypeId;
  campStyle: CampStyle;
  campLevel: number;
  campColor: PieceColor;
  opponentBotId: string;
  opponentLevel: number;
  maxPlies?: number;
  moveBudgetMs?: number;
  seed?: number;
}

export interface CampSideStats {
  captures: number;
  checks: number;
  maxMaterialLead: number;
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

export function simulateCampBout(options: CampBoutSimulationOptions): CampBoutSimulationResult {
  const seed = options.seed ?? Date.now();
  const randomFn = mulberry32(seed);
  const maxPlies = options.maxPlies ?? CAMP_BOUT_DEFAULT_MAX_PLIES;
  const moveBudgetMs = options.moveBudgetMs ?? CAMP_BOUT_DEFAULT_MOVE_BUDGET_MS;
  const campPersona: BotEnginePersona = campStyleToEnginePersona(
    options.campArchetype,
    options.campStyle,
    options.campLevel,
  );

  let state = createInitialGameState(0, 0);
  const moves: Move[] = [];
  const campStats: CampSideStats = { captures: 0, checks: 0, maxMaterialLead: 0 };
  const opponentStats: CampSideStats = { captures: 0, checks: 0, maxMaterialLead: 0 };

  let bestSwing = 0;
  let turningPoint: CampBoutTurningPoint | null = null;
  let lastCampLead = 0;

  while (!state.gameOver && state.moveCount < maxPlies) {
    const mover = state.turn;
    const isCampMove = mover === options.campColor;
    const move = getBotMoveForLevel(state, isCampMove ? options.campLevel : options.opponentLevel, {
      maxMs: moveBudgetMs,
      randomFn,
      campStyle: isCampMove ? campPersona : undefined,
      botId: isCampMove ? undefined : options.opponentBotId,
    });
    if (!move) break;

    const captured = state.board[move.to.row][move.to.col];
    const nextState = makeMove(state, move.from, move.to);
    if (!nextState) break;

    const playedMove: Move = { from: move.from, to: move.to };
    moves.push(playedMove);

    const sideKey = isCampMove ? 'camp' : 'opponent';
    const stats = isCampMove ? campStats : opponentStats;
    if (captured) stats.captures += 1;
    if (nextState.isCheck) stats.checks += 1;

    const material = materialBalance(nextState.board);
    const campLead = options.campColor === 'white' ? material : -material;
    campStats.maxMaterialLead = Math.max(campStats.maxMaterialLead, campLead);
    opponentStats.maxMaterialLead = Math.max(opponentStats.maxMaterialLead, -campLead);

    const leadDelta = campLead - lastCampLead;
    const swing = Math.abs(leadDelta);
    if (swing > bestSwing) {
      bestSwing = swing;
      turningPoint = {
        ply: moves.length,
        side: sideKey,
        capturedType: captured ? captured.type : null,
        move: playedMove,
      };
    }
    lastCampLead = campLead;

    state = nextState;
  }

  const winner = state.gameOver ? state.winner : null;
  const outcome: CampBoutOutcome = winner === null
    ? 'draw'
    : winner === options.campColor ? 'win' : 'loss';
  const resultReason = state.gameOver
    ? String(state.resultReason ?? 'game_over')
    : state.moveCount >= maxPlies
      ? 'max_plies'
      : 'no_moves';
  const reportTurningPoint = outcome === 'draw' ? null : turningPoint;

  return {
    campSide: options.campColor,
    outcome,
    resultReason,
    moveCount: moves.length,
    campStats,
    opponentStats,
    turningPoint: reportTurningPoint,
    moves,
    finalBoard: state.board,
    finalState: state,
  };
}
