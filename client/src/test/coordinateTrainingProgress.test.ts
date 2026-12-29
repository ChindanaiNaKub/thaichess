import { beforeEach, describe, expect, it } from 'vitest';
import {
  COORDINATE_PREFS_KEY,
  COORDINATE_STATS_KEY,
  applyCoordinateRoundResult,
  mergeCoordinateStats,
  parseCoordinatePreferences,
  parseCoordinateStats,
  readStoredCoordinatePreferences,
  readStoredCoordinateStats,
  writeStoredCoordinatePreferences,
  writeStoredCoordinateStats,
} from '../lib/coordinateTrainingProgress';

describe('coordinate training progress', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('restores preferences after a write', () => {
    writeStoredCoordinatePreferences({
      mode: 'nameSquare',
      timeControl: 'untimed',
      side: 'black',
      files: [0, 2],
      ranks: [7],
      showCoordinates: true,
      showCoordinatesOnEverySquare: true,
      showPieces: false,
    });
    expect(window.localStorage.getItem(COORDINATE_PREFS_KEY)).toBeTruthy();
    expect(readStoredCoordinatePreferences()).toMatchObject({
      mode: 'nameSquare',
      timeControl: 'untimed',
      side: 'black',
      showPieces: false,
    });
  });

  it('keeps guest best timed scores across reload', () => {
    const stats = applyCoordinateRoundResult(readStoredCoordinateStats(), {
      mode: 'findSquare',
      timeControl: 'thirtySeconds',
      correct: 12,
      wrong: 1,
      durationMs: 30_000,
    }, 10);
    writeStoredCoordinateStats(stats);
    expect(window.localStorage.getItem(COORDINATE_STATS_KEY)).toBeTruthy();
    expect(readStoredCoordinateStats().bestFindSquareTimedScore).toBe(12);
  });

  it('does not update best scores for untimed rounds', () => {
    const next = applyCoordinateRoundResult(parseCoordinateStats({}), {
      mode: 'nameSquare',
      timeControl: 'untimed',
      correct: 9,
      wrong: 0,
      durationMs: 12_000,
    }, 5);
    expect(next.bestNameSquareTimedScore).toBe(0);
    expect(next.roundsPlayed).toBe(1);
    expect(next.totalCorrect).toBe(9);
  });

  it('merges max best scores and keeps totals from the newer record', () => {
    expect(mergeCoordinateStats(
      parseCoordinateStats({ bestFindSquareTimedScore: 8, roundsPlayed: 2, totalCorrect: 10, totalWrong: 1, updatedAt: 3 }),
      parseCoordinateStats({ bestFindSquareTimedScore: 11, bestNameSquareTimedScore: 4, roundsPlayed: 3, totalCorrect: 7, totalWrong: 2, updatedAt: 9 }),
    )).toEqual({
      bestFindSquareTimedScore: 11,
      bestNameSquareTimedScore: 4,
      roundsPlayed: 3,
      totalCorrect: 7,
      totalWrong: 2,
      updatedAt: 9,
    });
  });

  it('rejects malformed stored preferences', () => {
    expect(parseCoordinatePreferences({ mode: 'nope', showCoordinates: false, showCoordinatesOnEverySquare: true })).toMatchObject({
      mode: 'findSquare',
      showCoordinates: false,
      showCoordinatesOnEverySquare: false,
    });
  });
});
