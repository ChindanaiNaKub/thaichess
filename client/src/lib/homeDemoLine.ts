import { createInitialBoard, createInitialGameState, getAllLegalMoves, makeMove } from '@shared/engine';
import { mulberry32 } from '@shared/random';
import type { GameState, PieceColor, PieceType, Position } from '@shared/types';

export interface HomeDemoPly {
  from: Position;
  to: Position;
  movingType: PieceType;
  movingColor: PieceColor;
  capturedType: PieceType | null;
  promotedType: PieceType | null;
}

/** Deterministic seed so every visitor sees the same tidy opening. */
const DEMO_SEED = 0x4d414b52;
export const HOME_DEMO_PLY_COUNT = 22;

const CENTER_WEIGHT = 2.4;
const CAPTURE_WEIGHT = 3.2;
const PAWN_STEP_WEIGHT = 1.6;
const KING_STUMBLE_PENALTY = 3;

function scoreDemoMove(state: GameState, move: { from: Position; to: Position }): number {
  const piece = state.board[move.from.row][move.from.col];
  const target = state.board[move.to.row][move.to.col];
  let score = 1;

  if (target) {
    score += target.type === 'P' ? CAPTURE_WEIGHT : CAPTURE_WEIGHT + 1.6;
  }
  if (move.to.col >= 2 && move.to.col <= 5 && move.to.row >= 2 && move.to.row <= 5) {
    score += CENTER_WEIGHT;
  }
  if (piece?.type === 'P') {
    score += PAWN_STEP_WEIGHT;
  }
  if (piece?.type === 'K' && !state.isCheck) {
    score -= KING_STUMBLE_PENALTY;
  }
  return Math.max(0.4, score);
}

function pickWeighted(entries: Array<{ move: { from: Position; to: Position }; weight: number }>, random: () => number) {
  const total = entries.reduce((sum, entry) => sum + entry.weight, 0);
  let threshold = random() * total;
  for (const entry of entries) {
    threshold -= entry.weight;
    if (threshold <= 0) return entry.move;
  }
  return entries[entries.length - 1]?.move ?? null;
}

/**
 * Plays a short self-playing line with the real engine: every ply is a legal
 * move produced by `makeMove`, picked with a seeded weighted shuffle so the
 * demo stays identical between renders and reloads.
 */
export function buildHomeDemoLine(seed: number = DEMO_SEED, maxPlies: number = HOME_DEMO_PLY_COUNT): HomeDemoPly[] {
  const random = mulberry32(seed);
  let state = createInitialGameState(0, 0);
  const plies: HomeDemoPly[] = [];

  while (!state.gameOver && plies.length < maxPlies) {
    const legalMoves = getAllLegalMoves(state.board, state.turn);
    if (legalMoves.length === 0) break;

    const pick = pickWeighted(
      legalMoves.map((move) => ({ move, weight: scoreDemoMove(state, move) })),
      random,
    );
    if (!pick) break;

    const nextState = makeMove(state, pick.from, pick.to);
    const played = nextState?.moveHistory[nextState.moveHistory.length - 1];
    if (!nextState || !played) break;

    plies.push({
      from: played.from,
      to: played.to,
      movingType: played.movedPiece?.type ?? 'P',
      movingColor: played.movedPiece?.color ?? state.turn,
      capturedType: played.captured?.type ?? null,
      promotedType: played.promotion ?? null,
    });
    state = nextState;
  }

  return plies;
}

export interface HomeDemoPiece {
  id: string;
  type: PieceType;
  color: PieceColor;
  row: number;
  col: number;
  captured: boolean;
}

export function createDemoPieces(generation = 0): HomeDemoPiece[] {
  const board = createInitialBoard();
  const pieces: HomeDemoPiece[] = [];

  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      const piece = board[row][col];
      if (!piece) continue;
      pieces.push({
        id: `${generation}-${row}-${col}-${piece.type}`,
        type: piece.type,
        color: piece.color,
        row,
        col,
        captured: false,
      });
    }
  }

  return pieces;
}

/**
 * Moves one demo piece to a new square and flags the displaced piece so it can
 * fade out. Captured pieces are dropped on the following ply.
 */
export function applyHomeDemoPly(pieces: HomeDemoPiece[], ply: HomeDemoPly): HomeDemoPiece[] {
  return pieces
    .filter((piece) => !piece.captured)
    .map((piece) => {
      if (piece.row === ply.from.row && piece.col === ply.from.col) {
        return {
          ...piece,
          row: ply.to.row,
          col: ply.to.col,
          type: ply.promotedType ?? piece.type,
        };
      }
      if (piece.row === ply.to.row && piece.col === ply.to.col) {
        return { ...piece, captured: true };
      }
      return piece;
    });
}
