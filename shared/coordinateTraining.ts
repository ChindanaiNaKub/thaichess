import { parseCoordinateInput, type Language } from './boardNotation';
import type { PieceColor, Position } from './types';

export type CoordinateTrainingMode = 'findSquare' | 'nameSquare';
export type CoordinateTrainingTimeControl = 'untimed' | 'thirtySeconds';
export type CoordinateTrainingSide = 'white' | 'random' | 'black';
export type CoordinateRng = () => number;

export interface CoordinateTrainingPreferences {
  mode: CoordinateTrainingMode;
  timeControl: CoordinateTrainingTimeControl;
  side: CoordinateTrainingSide;
  files: number[] | null;
  ranks: number[] | null;
  showCoordinates: boolean;
  showCoordinatesOnEverySquare: boolean;
  showPieces: boolean;
}

export interface CoordinateTrainingStats {
  bestFindSquareTimedScore: number;
  bestNameSquareTimedScore: number;
  roundsPlayed: number;
  totalCorrect: number;
  totalWrong: number;
  updatedAt: number;
}

export interface CoordinateTrainingRoundResult {
  mode: CoordinateTrainingMode;
  timeControl: CoordinateTrainingTimeControl;
  correct: number;
  wrong: number;
  durationMs: number;
}

export const COORDINATE_ROUND_DURATION_MS = 30_000;
export const COORDINATE_START_DELAY_MS = 1_000;

const ALL_AXIS_INDEXES = [0, 1, 2, 3, 4, 5, 6, 7];

export type CoordinateTrainingRoundState =
  | { status: 'idle' }
  | {
      status: 'delaying';
      mode: CoordinateTrainingMode;
      timeControl: CoordinateTrainingTimeControl;
      orientation: PieceColor;
      files: number[] | null;
      ranks: number[] | null;
      delayUntil: number;
    }
  | {
      status: 'playing';
      mode: CoordinateTrainingMode;
      timeControl: CoordinateTrainingTimeControl;
      orientation: PieceColor;
      files: number[] | null;
      ranks: number[] | null;
      current: Position;
      next: Position;
      correct: number;
      wrong: number;
      startedAt: number;
    }
  | {
      status: 'ended';
      result: CoordinateTrainingRoundResult;
      orientation: PieceColor;
    };

export function createIdleCoordinateRound(): CoordinateTrainingRoundState {
  return { status: 'idle' };
}

export function resolveOrientation(side: CoordinateTrainingSide, rng: CoordinateRng): PieceColor {
  if (side === 'white' || side === 'black') return side;
  return rng() < 0.5 ? 'white' : 'black';
}

function normalizeAxisFilter(values: number[] | null): number[] {
  if (!values || values.length === 0) return ALL_AXIS_INDEXES;
  const unique = [...new Set(values.filter((value) => Number.isInteger(value) && value >= 0 && value <= 7))];
  unique.sort((left, right) => left - right);
  return unique.length === 0 ? ALL_AXIS_INDEXES : unique;
}

function pickIndex(length: number, rng: CoordinateRng): number {
  return Math.min(length - 1, Math.floor(rng() * length));
}

export function pickTarget({
  previous,
  files,
  ranks,
  rng,
}: {
  previous: Position | null;
  files: number[] | null;
  ranks: number[] | null;
  rng: CoordinateRng;
}): Position {
  let filePool = normalizeAxisFilter(files);
  let rankPool = normalizeAxisFilter(ranks);
  const dropFile = rng() < 0.5;

  if (previous) {
    const canDropFile = filePool.length > 1;
    const canDropRank = rankPool.length > 1;
    if (canDropFile && (!canDropRank || dropFile)) {
      filePool = filePool.filter((file) => file !== previous.col);
    } else if (canDropRank) {
      rankPool = rankPool.filter((rank) => rank !== previous.row);
    }
  }

  return {
    col: filePool[pickIndex(filePool.length, rng)] ?? 0,
    row: rankPool[pickIndex(rankPool.length, rng)] ?? 0,
  };
}

function sameSquare(left: Position, right: Position): boolean {
  return left.row === right.row && left.col === right.col;
}

function activeFilters(state: Extract<CoordinateTrainingRoundState, { status: 'playing' | 'delaying' }>): {
  files: number[] | null;
  ranks: number[] | null;
} {
  if (state.mode === 'nameSquare') return { files: null, ranks: null };
  return { files: state.files, ranks: state.ranks };
}

function beginPlaying(
  state: Extract<CoordinateTrainingRoundState, { status: 'delaying' }>,
  startedAt: number,
  rng: CoordinateRng,
): Extract<CoordinateTrainingRoundState, { status: 'playing' }> {
  const filters = activeFilters(state);
  const current = pickTarget({ previous: null, files: filters.files, ranks: filters.ranks, rng });
  const next = pickTarget({ previous: current, files: filters.files, ranks: filters.ranks, rng });
  return {
    status: 'playing',
    mode: state.mode,
    timeControl: state.timeControl,
    orientation: state.orientation,
    files: state.files,
    ranks: state.ranks,
    current,
    next,
    correct: 0,
    wrong: 0,
    startedAt,
  };
}

function finishRound(
  state: Extract<CoordinateTrainingRoundState, { status: 'playing' | 'delaying' }>,
  now: number,
): Extract<CoordinateTrainingRoundState, { status: 'ended' }> {
  const startedAt = state.status === 'playing' ? state.startedAt : now;
  const elapsed = Math.max(0, now - startedAt);
  const durationMs = state.timeControl === 'thirtySeconds'
    ? Math.min(COORDINATE_ROUND_DURATION_MS, elapsed)
    : elapsed;

  return {
    status: 'ended',
    orientation: state.orientation,
    result: {
      mode: state.mode,
      timeControl: state.timeControl,
      correct: state.status === 'playing' ? state.correct : 0,
      wrong: state.status === 'playing' ? state.wrong : 0,
      durationMs: state.status === 'delaying' ? 0 : durationMs,
    },
  };
}

function expireIfNeeded(
  state: Extract<CoordinateTrainingRoundState, { status: 'playing' }>,
  now: number,
): CoordinateTrainingRoundState {
  if (state.timeControl !== 'thirtySeconds') return state;
  if (now < state.startedAt + COORDINATE_ROUND_DURATION_MS) return state;
  return finishRound(state, state.startedAt + COORDINATE_ROUND_DURATION_MS);
}

export function startCoordinateRound(
  state: CoordinateTrainingRoundState,
  preferences: CoordinateTrainingPreferences,
  now: number,
  rng: CoordinateRng,
): CoordinateTrainingRoundState {
  if (state.status === 'delaying' || state.status === 'playing') return state;

  return {
    status: 'delaying',
    mode: preferences.mode,
    timeControl: preferences.timeControl,
    orientation: resolveOrientation(preferences.side, rng),
    files: preferences.files,
    ranks: preferences.ranks,
    delayUntil: now + COORDINATE_START_DELAY_MS,
  };
}

export function tickCoordinateRound(
  state: CoordinateTrainingRoundState,
  now: number,
  rng: CoordinateRng,
): CoordinateTrainingRoundState {
  if (state.status === 'delaying') {
    if (now < state.delayUntil) return state;
    return expireIfNeeded(beginPlaying(state, state.delayUntil, rng), now);
  }
  if (state.status === 'playing') return expireIfNeeded(state, now);
  return state;
}

function advanceOnCorrect(
  state: Extract<CoordinateTrainingRoundState, { status: 'playing' }>,
  rng: CoordinateRng,
): Extract<CoordinateTrainingRoundState, { status: 'playing' }> {
  const filters = activeFilters(state);
  return {
    ...state,
    current: state.next,
    next: pickTarget({
      previous: state.next,
      files: filters.files,
      ranks: filters.ranks,
      rng,
    }),
    correct: state.correct + 1,
  };
}

export function clickCoordinateSquare(
  state: CoordinateTrainingRoundState,
  position: Position,
  now: number,
  rng: CoordinateRng,
): CoordinateTrainingRoundState {
  const ticked = tickCoordinateRound(state, now, rng);
  if (ticked.status !== 'playing' || ticked.mode !== 'findSquare') return ticked;
  if (sameSquare(position, ticked.current)) return advanceOnCorrect(ticked, rng);
  return { ...ticked, wrong: ticked.wrong + 1 };
}

export function submitCoordinateName(
  state: CoordinateTrainingRoundState,
  raw: string,
  lang: Language,
  now: number,
  rng: CoordinateRng,
): CoordinateTrainingRoundState {
  const ticked = tickCoordinateRound(state, now, rng);
  if (ticked.status !== 'playing' || ticked.mode !== 'nameSquare') return ticked;
  const parsed = parseCoordinateInput(raw, lang);
  if (parsed !== null && sameSquare(parsed, ticked.current)) return advanceOnCorrect(ticked, rng);
  return { ...ticked, wrong: ticked.wrong + 1 };
}

export function endCoordinateRound(
  state: CoordinateTrainingRoundState,
  now: number,
): CoordinateTrainingRoundState {
  if (state.status === 'playing' || state.status === 'delaying') return finishRound(state, now);
  return state;
}

export function resetCoordinateRound(): CoordinateTrainingRoundState {
  return createIdleCoordinateRound();
}
