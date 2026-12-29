import type {
  CoordinateTrainingPreferences,
  CoordinateTrainingRoundResult,
  CoordinateTrainingStats,
} from '@shared/coordinateTraining';
import { readLocalStorage, writeLocalStorage } from './safeStorage';

export const COORDINATE_PREFS_KEY = 'thaichess.coordinateTraining.prefs';
export const COORDINATE_STATS_KEY = 'thaichess.coordinateTraining.stats';
export const COORDINATE_BEST_SCORE_CAP = 200;
export const COORDINATE_TOTAL_CAP = 1_000_000;

export const EMPTY_COORDINATE_STATS: CoordinateTrainingStats = {
  bestFindSquareTimedScore: 0,
  bestNameSquareTimedScore: 0,
  roundsPlayed: 0,
  totalCorrect: 0,
  totalWrong: 0,
  updatedAt: 0,
};

export const DEFAULT_COORDINATE_PREFERENCES: CoordinateTrainingPreferences = {
  mode: 'findSquare',
  timeControl: 'thirtySeconds',
  side: 'random',
  files: null,
  ranks: null,
  showCoordinates: true,
  showCoordinatesOnEverySquare: false,
  showPieces: true,
};

function isMode(value: unknown): value is CoordinateTrainingPreferences['mode'] {
  return value === 'findSquare' || value === 'nameSquare';
}

function isTimeControl(value: unknown): value is CoordinateTrainingPreferences['timeControl'] {
  return value === 'untimed' || value === 'thirtySeconds';
}

function isSide(value: unknown): value is CoordinateTrainingPreferences['side'] {
  return value === 'white' || value === 'random' || value === 'black';
}

function parseAxis(value: unknown): number[] | null {
  if (value === null || value === undefined) return null;
  if (!Array.isArray(value)) return null;
  const next = [...new Set(value.filter((item) => Number.isInteger(item) && item >= 0 && item <= 7))];
  next.sort((left, right) => left - right);
  return next;
}

export function parseCoordinatePreferences(value: unknown): CoordinateTrainingPreferences {
  if (!value || typeof value !== 'object') return { ...DEFAULT_COORDINATE_PREFERENCES };
  const raw = value as Record<string, unknown>;
  const showCoordinates = raw.showCoordinates !== false;
  return {
    mode: isMode(raw.mode) ? raw.mode : DEFAULT_COORDINATE_PREFERENCES.mode,
    timeControl: isTimeControl(raw.timeControl) ? raw.timeControl : DEFAULT_COORDINATE_PREFERENCES.timeControl,
    side: isSide(raw.side) ? raw.side : DEFAULT_COORDINATE_PREFERENCES.side,
    files: parseAxis(raw.files),
    ranks: parseAxis(raw.ranks),
    showCoordinates,
    showCoordinatesOnEverySquare: showCoordinates && raw.showCoordinatesOnEverySquare === true,
    showPieces: raw.showPieces !== false,
  };
}

function clampInt(value: unknown, max: number): number {
  const number = typeof value === 'number' ? value : Number(value);
  if (!Number.isInteger(number) || number < 0) return 0;
  return Math.min(max, number);
}

export function parseCoordinateStats(value: unknown): CoordinateTrainingStats {
  if (!value || typeof value !== 'object') return { ...EMPTY_COORDINATE_STATS };
  const raw = value as Record<string, unknown>;
  return {
    bestFindSquareTimedScore: clampInt(raw.bestFindSquareTimedScore, COORDINATE_BEST_SCORE_CAP),
    bestNameSquareTimedScore: clampInt(raw.bestNameSquareTimedScore, COORDINATE_BEST_SCORE_CAP),
    roundsPlayed: clampInt(raw.roundsPlayed, COORDINATE_TOTAL_CAP),
    totalCorrect: clampInt(raw.totalCorrect, COORDINATE_TOTAL_CAP),
    totalWrong: clampInt(raw.totalWrong, COORDINATE_TOTAL_CAP),
    updatedAt: clampInt(raw.updatedAt, Number.MAX_SAFE_INTEGER),
  };
}

export function readStoredCoordinatePreferences(): CoordinateTrainingPreferences {
  const raw = readLocalStorage(COORDINATE_PREFS_KEY);
  if (!raw) return { ...DEFAULT_COORDINATE_PREFERENCES };
  try {
    return parseCoordinatePreferences(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_COORDINATE_PREFERENCES };
  }
}

export function writeStoredCoordinatePreferences(preferences: CoordinateTrainingPreferences): void {
  writeLocalStorage(COORDINATE_PREFS_KEY, JSON.stringify(preferences));
}

export function readStoredCoordinateStats(): CoordinateTrainingStats {
  const raw = readLocalStorage(COORDINATE_STATS_KEY);
  if (!raw) return { ...EMPTY_COORDINATE_STATS };
  try {
    return parseCoordinateStats(JSON.parse(raw));
  } catch {
    return { ...EMPTY_COORDINATE_STATS };
  }
}

export function writeStoredCoordinateStats(stats: CoordinateTrainingStats): void {
  writeLocalStorage(COORDINATE_STATS_KEY, JSON.stringify(stats));
}

export function applyCoordinateRoundResult(
  stats: CoordinateTrainingStats,
  result: CoordinateTrainingRoundResult,
  now: number,
): CoordinateTrainingStats {
  const next = {
    ...stats,
    roundsPlayed: Math.min(COORDINATE_TOTAL_CAP, stats.roundsPlayed + 1),
    totalCorrect: Math.min(COORDINATE_TOTAL_CAP, stats.totalCorrect + result.correct),
    totalWrong: Math.min(COORDINATE_TOTAL_CAP, stats.totalWrong + result.wrong),
    updatedAt: now,
  };
  if (result.timeControl !== 'thirtySeconds') return next;
  if (result.mode === 'findSquare') {
    next.bestFindSquareTimedScore = Math.max(stats.bestFindSquareTimedScore, Math.min(COORDINATE_BEST_SCORE_CAP, result.correct));
  } else {
    next.bestNameSquareTimedScore = Math.max(stats.bestNameSquareTimedScore, Math.min(COORDINATE_BEST_SCORE_CAP, result.correct));
  }
  return next;
}

export function mergeCoordinateStats(
  local: CoordinateTrainingStats,
  remote: CoordinateTrainingStats,
): CoordinateTrainingStats {
  const newer = local.updatedAt >= remote.updatedAt ? local : remote;
  return {
    bestFindSquareTimedScore: Math.max(local.bestFindSquareTimedScore, remote.bestFindSquareTimedScore),
    bestNameSquareTimedScore: Math.max(local.bestNameSquareTimedScore, remote.bestNameSquareTimedScore),
    roundsPlayed: newer.roundsPlayed,
    totalCorrect: newer.totalCorrect,
    totalWrong: newer.totalWrong,
    updatedAt: Math.max(local.updatedAt, remote.updatedAt),
  };
}

export async function fetchRemoteCoordinateStats(): Promise<CoordinateTrainingStats | null> {
  const response = await fetch('/api/coordinate-training/stats', { credentials: 'include' });
  if (response.status === 401) return null;
  if (!response.ok) return null;
  return parseCoordinateStats(await response.json());
}

export async function putRemoteCoordinateStats(stats: CoordinateTrainingStats): Promise<CoordinateTrainingStats | null> {
  const response = await fetch('/api/coordinate-training/stats', {
    method: 'PUT',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(stats),
  });
  if (!response.ok) return null;
  return parseCoordinateStats(await response.json());
}
