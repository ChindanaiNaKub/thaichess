import { createInitialGameState, getAllLegalMoves, makeMove } from './engine';
import { getBotMove, type BotDifficulty } from './botEngine';
import { mulberry32 } from './random';
import type { GameState, Move, Position } from './types';

export interface SelfPlayOptions {
  whiteDifficulty: BotDifficulty;
  blackDifficulty: BotDifficulty;
  openingRandomPlies: number;
  maxPlies: number;
  seed?: number;
}

export interface SelfPlayGame {
  moves: Move[];
  moveCount: number;
  result: 'white' | 'black' | 'draw';
  resultReason: string;
  whiteDifficulty: BotDifficulty;
  blackDifficulty: BotDifficulty;
  openingRandomPlies: number;
  seed: number;
}

export interface SelfPlayGameRecord extends SelfPlayGame {
  id: string;
  source: string;
}

function pickOpeningMove(state: GameState, random: () => number): { from: Position; to: Position } | null {
  const legalMoves = getAllLegalMoves(state.board, state.turn);
  if (legalMoves.length === 0) return null;

  const scored = legalMoves.map(move => {
    const piece = state.board[move.from.row][move.from.col];
    const target = state.board[move.to.row][move.to.col];
    let score = 1;

    if (target) score += 4;
    if (piece?.type === 'K') score -= 2;
    if (move.to.col >= 2 && move.to.col <= 5 && move.to.row >= 2 && move.to.row <= 5) score += 2;

    return { move, score };
  });

  const totalScore = scored.reduce((sum, entry) => sum + Math.max(1, entry.score), 0);
  let threshold = random() * totalScore;

  for (const entry of scored) {
    threshold -= Math.max(1, entry.score);
    if (threshold <= 0) {
      return entry.move;
    }
  }

  return scored[scored.length - 1]?.move ?? null;
}

export function playSelfPlayGame(options: SelfPlayOptions): SelfPlayGame {
  const seed = options.seed ?? Date.now();
  const random = mulberry32(seed);
  let state = createInitialGameState(0, 0);

  while (!state.gameOver && state.moveCount < options.maxPlies) {
    const move = state.moveCount < options.openingRandomPlies
      ? pickOpeningMove(state, random)
      : getBotMove(state, state.turn === 'white' ? options.whiteDifficulty : options.blackDifficulty);

    if (!move) {
      break;
    }

    const nextState = makeMove(state, move.from, move.to);
    if (!nextState) {
      break;
    }

    state = nextState;
  }

  const result = state.winner ?? 'draw';
  const resultReason = state.gameOver
    ? state.resultReason ?? 'game_over'
    : state.moveCount >= options.maxPlies
      ? 'max_plies'
      : 'stopped';

  return {
    moves: state.moveHistory,
    moveCount: state.moveCount,
    result,
    resultReason,
    whiteDifficulty: options.whiteDifficulty,
    blackDifficulty: options.blackDifficulty,
    openingRandomPlies: options.openingRandomPlies,
    seed,
  };
}
