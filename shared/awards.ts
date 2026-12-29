export type AwardMetric =
  | 'ratedGames'
  | 'wins'
  | 'puzzlesSolved'
  | 'dailyPuzzlesSolved'
  | 'longestStreak'
  | 'rating';

export type AwardCategory = 'play' | 'puzzles' | 'streak' | 'mastery';

export interface AwardDefinition {
  id: string;
  category: AwardCategory;
  metric: AwardMetric;
  threshold: number;
}

export interface AwardStats {
  ratedGames: number;
  wins: number;
  puzzlesSolved: number;
  dailyPuzzlesSolved: number;
  longestStreak: number;
  rating: number;
}

export interface AwardProgress extends AwardDefinition {
  earned: boolean;
  value: number;
  percent: number;
}

function tiered(category: AwardCategory, metric: AwardMetric, thresholds: readonly number[]): AwardDefinition[] {
  return thresholds.map(threshold => ({
    id: `${category}.${metric}.${threshold}`,
    category,
    metric,
    threshold,
  }));
}

/**
 * The award ladder: 24 earned-only milestones across play, puzzles, streak, and rating.
 * Every tier is derived from server-side data so awards cannot be bought or granted.
 */
export const AWARDS: readonly AwardDefinition[] = [
  ...tiered('play', 'ratedGames', [1, 10, 50, 200]),
  ...tiered('play', 'wins', [1, 10, 50, 100]),
  ...tiered('puzzles', 'puzzlesSolved', [1, 10, 50, 200]),
  ...tiered('puzzles', 'dailyPuzzlesSolved', [1, 7, 30, 100]),
  ...tiered('streak', 'longestStreak', [3, 7, 30, 100]),
  ...tiered('mastery', 'rating', [600, 800, 1000, 1200]),
];

export const AWARD_CATEGORIES: readonly AwardCategory[] = ['play', 'puzzles', 'streak', 'mastery'];

export function evaluateAwards(stats: AwardStats): AwardProgress[] {
  return AWARDS.map((award) => {
    const value = Math.max(0, Math.round(stats[award.metric] ?? 0));
    return {
      ...award,
      value,
      earned: value >= award.threshold,
      percent: Math.min(100, Math.round((value / award.threshold) * 100)),
    };
  });
}

export function getEarnedAwardIds(stats: AwardStats): string[] {
  return evaluateAwards(stats).filter(award => award.earned).map(award => award.id);
}

export function getAwardMetricKey(metric: AwardMetric): string {
  return metric.replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase();
}
