import type { Puzzle } from './puzzleTypes';

export interface PuzzleSolveStats {
  attempts: number;
  successes: number;
}

export interface PuzzleDifficultyCalibration {
  difficultyScore: number;
  difficulty: Puzzle['difficulty'];
}

export const CALIBRATION_MIN_ATTEMPTS = 20;
const CALIBRATION_MAX_BLEND = 0.75;
const CALIBRATION_BLEND_SCALE = 60;
const SOLVE_RATE_EASY_SCORE = 850;
const SOLVE_RATE_HARD_SCORE = 2100;
const INTERMEDIATE_MIN_SCORE = 1100;
const ADVANCED_MIN_SCORE = 1450;
const MIN_DIFFICULTY_SCORE = 650;
const MAX_DIFFICULTY_SCORE = 2400;

export function getPuzzleSolveRate(stats: PuzzleSolveStats | null | undefined): number | null {
  const attempts = Math.max(0, Math.floor(stats?.attempts ?? 0));
  if (attempts <= 0) {
    return null;
  }

  const successes = Math.min(attempts, Math.max(0, Math.floor(stats?.successes ?? 0)));
  return successes / attempts;
}

export function scoreFromSolveRate(solveRate: number): number {
  const clamped = Math.min(1, Math.max(0, solveRate));
  return Math.round(SOLVE_RATE_HARD_SCORE - clamped * (SOLVE_RATE_HARD_SCORE - SOLVE_RATE_EASY_SCORE));
}

export function deriveDifficultyLabel(score: number): Puzzle['difficulty'] {
  if (score >= ADVANCED_MIN_SCORE) {
    return 'advanced';
  }

  if (score >= INTERMEDIATE_MIN_SCORE) {
    return 'intermediate';
  }

  return 'beginner';
}

export const PUZZLE_DIFFICULTY_LEVEL_COUNT = 6;
const DIFFICULTY_LEVEL_THRESHOLDS = [1100, 1300, 1500, 1800, 2050];

export function derivePuzzleDifficultyLevel(score: number): number {
  return DIFFICULTY_LEVEL_THRESHOLDS.reduce(
    (level, threshold) => (score >= threshold ? level + 1 : level),
    1,
  );
}

export function getCalibrationBlend(attempts: number): number {
  const safeAttempts = Math.max(0, Math.floor(attempts));
  if (safeAttempts === 0) {
    return 0;
  }

  return Math.min(CALIBRATION_MAX_BLEND, safeAttempts / (safeAttempts + CALIBRATION_BLEND_SCALE));
}

export function calibrateDifficultyScore(
  baseScore: number,
  stats: PuzzleSolveStats | null | undefined,
): number {
  const attempts = Math.max(0, Math.floor(stats?.attempts ?? 0));
  if (attempts < CALIBRATION_MIN_ATTEMPTS) {
    return baseScore;
  }

  const solveRate = getPuzzleSolveRate(stats);
  if (solveRate === null) {
    return baseScore;
  }

  const empiricalScore = scoreFromSolveRate(solveRate);
  const blend = getCalibrationBlend(attempts);
  const calibrated = Math.round(baseScore + (empiricalScore - baseScore) * blend);

  return Math.min(MAX_DIFFICULTY_SCORE, Math.max(MIN_DIFFICULTY_SCORE, calibrated));
}

export function calibratePuzzleDifficulty(
  baseScore: number,
  stats: PuzzleSolveStats | null | undefined,
): PuzzleDifficultyCalibration {
  const difficultyScore = calibrateDifficultyScore(baseScore, stats);

  return {
    difficultyScore,
    difficulty: deriveDifficultyLabel(difficultyScore),
  };
}

export interface PuzzleCalibrationRow {
  puzzleId: number;
  title: string;
  attempts: number;
  solveRatePercent: number;
  baseDifficulty: Puzzle['difficulty'];
  baseScore: number;
  calibratedDifficulty: Puzzle['difficulty'];
  calibratedScore: number;
}

export function computePuzzleCalibrations(
  puzzles: Puzzle[],
  statistics: Array<PuzzleSolveStats & { puzzleId: number }>,
): PuzzleCalibrationRow[] {
  const statsByPuzzleId = new Map(statistics.map(entry => [entry.puzzleId, entry]));
  const rows: PuzzleCalibrationRow[] = [];

  for (const puzzle of puzzles) {
    const stats = statsByPuzzleId.get(puzzle.id);
    if (!stats || stats.attempts < CALIBRATION_MIN_ATTEMPTS) {
      continue;
    }

    const { difficultyScore, difficulty } = calibratePuzzleDifficulty(puzzle.difficultyScore, stats);
    const solveRate = getPuzzleSolveRate(stats) ?? 0;

    if (difficultyScore === puzzle.difficultyScore && difficulty === puzzle.difficulty) {
      continue;
    }

    rows.push({
      puzzleId: puzzle.id,
      title: puzzle.title,
      attempts: stats.attempts,
      solveRatePercent: Math.round(solveRate * 100),
      baseDifficulty: puzzle.difficulty,
      baseScore: puzzle.difficultyScore,
      calibratedDifficulty: difficulty,
      calibratedScore: difficultyScore,
    });
  }

  return rows.sort((left, right) => left.puzzleId - right.puzzleId);
}

export function formatCalibrationSnippet(rows: PuzzleCalibrationRow[]): string {
  return rows
    .map(row => `  [${row.puzzleId}]: { difficultyScore: ${row.calibratedScore}, difficulty: '${row.calibratedDifficulty}' },`)
    .join('\n');
}

export const PUZZLE_DIFFICULTY_CALIBRATIONS: Record<number, PuzzleDifficultyCalibration> = {};
