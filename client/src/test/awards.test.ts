import { describe, expect, it } from 'vitest';
import {
  AWARD_CATEGORIES,
  AWARDS,
  evaluateAwards,
  getAwardMetricKey,
  getEarnedAwardIds,
  type AwardStats,
} from '@shared/awards';

const emptyStats: AwardStats = {
  ratedGames: 0,
  wins: 0,
  puzzlesSolved: 0,
  dailyPuzzlesSolved: 0,
  longestStreak: 0,
  rating: 0,
};

describe('awards catalog', () => {
  it('has 24 unique awards across the four categories', () => {
    expect(AWARDS).toHaveLength(24);
    expect(new Set(AWARDS.map(award => award.id)).size).toBe(24);
    expect(new Set(AWARDS.map(award => award.category))).toEqual(new Set(AWARD_CATEGORIES));
  });

  it('awards nothing to a fresh account', () => {
    expect(getEarnedAwardIds({ ...emptyStats, rating: 500 })).toEqual([]);
  });

  it('marks awards earned once the threshold is met', () => {
    const progress = evaluateAwards({ ...emptyStats, ratedGames: 12, wins: 3, puzzlesSolved: 1, rating: 620 });
    const earnedIds = progress.filter(award => award.earned).map(award => award.id);
    expect(earnedIds).toEqual([
      'play.ratedGames.1',
      'play.ratedGames.10',
      'play.wins.1',
      'puzzles.puzzlesSolved.1',
      'mastery.rating.600',
    ]);

    const fiftyGames = progress.find(award => award.id === 'play.ratedGames.50');
    expect(fiftyGames).toMatchObject({ earned: false, value: 12, percent: 24 });
  });

  it('caps progress percentages at 100', () => {
    const progress = evaluateAwards({ ...emptyStats, rating: 1500, longestStreak: 500 });
    for (const award of progress.filter(award => award.earned)) {
      expect(award.percent).toBe(100);
    }
  });

  it('maps metrics to translation keys', () => {
    expect(getAwardMetricKey('ratedGames')).toBe('rated_games');
    expect(getAwardMetricKey('dailyPuzzlesSolved')).toBe('daily_puzzles_solved');
    expect(getAwardMetricKey('longestStreak')).toBe('longest_streak');
  });
});
