import { describe, expect, it } from 'vitest';

import {
  CALIBRATION_MIN_ATTEMPTS,
  calibrateDifficultyScore,
  calibratePuzzleDifficulty,
  computePuzzleCalibrations,
  deriveDifficultyLabel,
  derivePuzzleDifficultyLevel,
  formatCalibrationSnippet,
  getPuzzleSolveRate,
  scoreFromSolveRate,
} from '@shared/puzzleCalibration';
import { PUZZLES } from '@shared/puzzlesRuntime';

describe('puzzleCalibration', () => {
  it('maps solve rates onto a difficulty score range', () => {
    expect(scoreFromSolveRate(1)).toBe(850);
    expect(scoreFromSolveRate(0)).toBe(2100);
    expect(scoreFromSolveRate(0.5)).toBe(1475);
    expect(scoreFromSolveRate(4)).toBe(850);
  });

  it('derives difficulty labels from the calibrated score bands', () => {
    expect(deriveDifficultyLabel(900)).toBe('beginner');
    expect(deriveDifficultyLabel(1250)).toBe('intermediate');
    expect(deriveDifficultyLabel(1700)).toBe('advanced');
  });

  it('spreads scores across six progression levels', () => {
    expect(derivePuzzleDifficultyLevel(990)).toBe(1);
    expect(derivePuzzleDifficultyLevel(1250)).toBe(2);
    expect(derivePuzzleDifficultyLevel(1380)).toBe(3);
    expect(derivePuzzleDifficultyLevel(1840)).toBe(5);
    expect(derivePuzzleDifficultyLevel(2140)).toBe(6);
  });

  it('ignores puzzles without enough recorded attempts', () => {
    expect(getPuzzleSolveRate({ attempts: 0, successes: 0 })).toBeNull();
    expect(calibrateDifficultyScore(1400, { attempts: CALIBRATION_MIN_ATTEMPTS - 1, successes: 19 })).toBe(1400);
  });

  it('lowers the score of a puzzle that almost everyone solves', () => {
    const calibrated = calibrateDifficultyScore(1900, { attempts: 200, successes: 195 });
    expect(calibrated).toBeLessThan(1900);
    expect(calibrated).toBeGreaterThan(850);
  });

  it('raises the score of a puzzle that almost nobody solves', () => {
    const calibrated = calibrateDifficultyScore(1000, { attempts: 200, successes: 4 });
    expect(calibrated).toBeGreaterThan(1000);
    expect(calibrated).toBeLessThanOrEqual(2400);
  });

  it('labels the calibrated difficulty from the calibrated score', () => {
    const calibration = calibratePuzzleDifficulty(1000, { attempts: 300, successes: 3 });
    expect(calibration.difficultyScore).toBeGreaterThan(1450);
    expect(calibration.difficulty).toBe('advanced');
  });

  it('reports only puzzles whose calibration changes the stored difficulty', () => {
    const puzzle = PUZZLES[0];
    const unchanged = computePuzzleCalibrations(PUZZLES, [
      { puzzleId: puzzle.id, attempts: 500, successes: 500 },
    ]);

    expect(unchanged.every(row => row.calibratedScore !== row.baseScore || row.calibratedDifficulty !== row.baseDifficulty)).toBe(true);

    const skipped = computePuzzleCalibrations(PUZZLES, [
      { puzzleId: puzzle.id, attempts: 1, successes: 0 },
    ]);
    expect(skipped.some(row => row.puzzleId === puzzle.id)).toBe(false);
  });

  it('formats calibration rows as entries ready for the override map', () => {
    const snippet = formatCalibrationSnippet([
      {
        puzzleId: 9010,
        title: 'One Step to a Met',
        attempts: 120,
        solveRatePercent: 95,
        baseDifficulty: 'beginner',
        baseScore: 940,
        calibratedDifficulty: 'beginner',
        calibratedScore: 878,
      },
    ]);

    expect(snippet).toBe('  [9010]: { difficultyScore: 878, difficulty: \'beginner\' },');
  });
});
