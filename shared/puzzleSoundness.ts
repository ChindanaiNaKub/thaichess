import { getAllLegalMoves, makeMove, posToAlgebraic } from './engine';
import { PIECE_VALUES } from './makrukEval';
import { isMateScore, searchGameState } from './makrukSearch';
import { createGameStateFromPuzzle, getMaterialSwing } from './puzzleSolver';
import type { Board, GameState, PieceColor } from './types';
import type { Puzzle } from './puzzleTypes';

export interface PuzzleSoundnessLimits {
  maxDepth?: number;
  maxNodes?: number;
  maxMs?: number;
}

export interface PuzzleSoundnessAssessment {
  puzzleId: number;
  sound: boolean;
  reasons: string[];
  acceptedScore: number | null;
  bestScore: number | null;
  bestMove: string | null;
  finalMaterialSwing: number;
  materialSwingAfterBestDefense: number;
}

const DEFAULT_MAX_DEPTH = 6;
const DEFAULT_MAX_NODES = 200000;
const DEFAULT_MAX_MS = 1200;
const MOVE_GAP_TOLERANCE_CP = 100;
const EXCHANGE_SEARCH_PLIES = 4;

function materialBalance(board: Board, color: PieceColor): number {
  let own = 0;
  let opponent = 0;

  for (const row of board) {
    for (const piece of row) {
      if (!piece || piece.type === 'K') continue;
      if (piece.color === color) own += PIECE_VALUES[piece.type];
      else opponent += PIECE_VALUES[piece.type];
    }
  }

  return own - opponent;
}

function captureExchange(state: GameState, solverColor: PieceColor, plies: number): number {
  const current = materialBalance(state.board, solverColor);
  if (plies <= 0 || state.gameOver) return current;

  const mover = state.turn;
  let best = current;

  for (const move of getAllLegalMoves(state.board, mover)) {
    if (!state.board[move.to.row]?.[move.to.col]) continue;
    const nextState = makeMove(state, move.from, move.to);
    if (!nextState) continue;
    const value = captureExchange(nextState, solverColor, plies - 1);
    best = mover === solverColor ? Math.max(best, value) : Math.min(best, value);
  }

  return best;
}

function replaySolution(puzzle: Puzzle): GameState | null {
  let state = createGameStateFromPuzzle(puzzle);

  for (const step of puzzle.solutionLines[0]?.moves ?? puzzle.solution) {
    const nextState = makeMove(state, step.from, step.to);
    if (!nextState) return null;
    state = nextState;
  }

  return state;
}

export function assessPuzzleSoundness(
  puzzle: Puzzle,
  limits: PuzzleSoundnessLimits = {},
): PuzzleSoundnessAssessment {
  const reasons: string[] = [];
  const acceptedMove = puzzle.acceptedMoves[0]?.move ?? puzzle.solutionLines[0]?.moves[0] ?? puzzle.solution[0];
  const startState = createGameStateFromPuzzle(puzzle);
  const startingBalance = materialBalance(startState.board, puzzle.sideToMove);
  const finalState = replaySolution(puzzle);

  if (!finalState || !acceptedMove) {
    return {
      puzzleId: puzzle.id,
      sound: false,
      reasons: ['solution line does not replay legally'],
      acceptedScore: null,
      bestScore: null,
      bestMove: null,
      finalMaterialSwing: 0,
      materialSwingAfterBestDefense: 0,
    };
  }
  const outcome = searchGameState(startState, {
    maxDepth: limits.maxDepth ?? DEFAULT_MAX_DEPTH,
    maxNodes: limits.maxNodes ?? DEFAULT_MAX_NODES,
    maxMs: limits.maxMs ?? DEFAULT_MAX_MS,
  });

  const from = acceptedMove.from.row * 8 + acceptedMove.from.col;
  const to = acceptedMove.to.row * 8 + acceptedMove.to.col;
  const accepted = outcome.moves.find(entry => entry.from === from && entry.to === to);
  const best = outcome.moves[0] ?? null;
  const finalMaterialSwing = getMaterialSwing(puzzle, finalState);
  const materialSwingAfterBestDefense = finalState.gameOver
    ? finalMaterialSwing
    : captureExchange(finalState, puzzle.sideToMove, EXCHANGE_SEARCH_PLIES) - startingBalance;

  const bestMove = best
    ? `${posToAlgebraic({ row: best.from >> 3, col: best.from & 7 })}-${posToAlgebraic({ row: best.to >> 3, col: best.to & 7 })}`
    : null;

  if (puzzle.goal.kind === 'checkmate') {
    if (accepted && isMateScore(accepted.score)) {
      // The accepted move forces mate inside the search window.
    } else if (
      finalState.isCheckmate
      && (puzzle.solutionLines[0]?.moves.length ?? puzzle.solution.length) <= 3
    ) {
      // Mate in two or three: the short line is already replayed and validated.
    } else if (puzzle.verification.verificationStatus !== 'engine_verified') {
      reasons.push('mate line is neither found by search nor engine verified');
    }
  } else if (puzzle.goal.kind === 'material-win') {
    const minimumSwing = puzzle.goal.minMaterialSwing ?? 200;

    if (!accepted) {
      reasons.push('accepted move is missing from the search result');
    } else if (best && best.score - accepted.score > MOVE_GAP_TOLERANCE_CP) {
      reasons.push(`engine prefers ${bestMove} by ${Math.round(best.score - accepted.score)}cp`);
    }

    if (materialSwingAfterBestDefense < minimumSwing) {
      reasons.push(
        `material claim refuted: best defense leaves ${materialSwingAfterBestDefense} swing, below ${minimumSwing}`,
      );
    }
  } else if (puzzle.goal.kind === 'promotion' || puzzle.goal.kind === 'draw') {
    if (!accepted) {
      reasons.push('accepted move is missing from the search result');
    } else if (best && best.score - accepted.score > MOVE_GAP_TOLERANCE_CP) {
      reasons.push(`engine prefers ${bestMove} by ${Math.round(best.score - accepted.score)}cp`);
    }
  }

  return {
    puzzleId: puzzle.id,
    sound: reasons.length === 0,
    reasons,
    acceptedScore: accepted ? Math.round(accepted.score) : null,
    bestScore: best ? Math.round(best.score) : null,
    bestMove,
    finalMaterialSwing,
    materialSwingAfterBestDefense,
  };
}

export function findUnsoundPuzzles(
  puzzles: Puzzle[],
  limits: PuzzleSoundnessLimits = {},
): PuzzleSoundnessAssessment[] {
  return puzzles
    .map(puzzle => assessPuzzleSoundness(puzzle, limits))
    .filter(assessment => !assessment.sound);
}
