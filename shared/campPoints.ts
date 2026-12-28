import type { CampBoutOutcome } from './campMode';

export const CAMP_POINTS_WELCOME_BONUS = 40;
export const CAMP_FIXTURE_MIN_STAKE = 5;
export const CAMP_FIXTURE_MAX_STAKE = 100;
export const CAMP_DAILY_STREAK_BONUS_CAP = 10;

const DAILY_BOUT_BASE_POINTS: Record<CampBoutOutcome, number> = {
  win: 15,
  draw: 10,
  loss: 6,
};

export type CampPointLedgerReason =
  | 'welcome'
  | 'daily_bout'
  | 'fixture_stake'
  | 'fixture_payout'
  | 'fixture_refund';

export type CampFixtureBetStatus = 'pending' | 'won' | 'lost' | 'push';

export function computeDailyBoutPoints(outcome: CampBoutOutcome, currentStreak: number): number {
  const base = DAILY_BOUT_BASE_POINTS[outcome] ?? DAILY_BOUT_BASE_POINTS.loss;
  const streak = Math.max(0, Math.floor(Number(currentStreak) || 0));
  const streakBonus = Math.min(CAMP_DAILY_STREAK_BONUS_CAP, Math.max(0, streak - 1) * 2);
  return base + streakBonus;
}

export function normalizeFixtureStake(stake: number): number {
  if (!Number.isFinite(stake)) return 0;
  return Math.round(stake);
}

export function isValidFixtureStake(stake: number): boolean {
  if (!Number.isFinite(stake) || !Number.isInteger(stake)) return false;
  return stake >= CAMP_FIXTURE_MIN_STAKE && stake <= CAMP_FIXTURE_MAX_STAKE;
}

export function fixtureBetPayout(stake: number, outcome: CampBoutOutcome): number {
  const normalized = Math.max(0, normalizeFixtureStake(stake));
  if (outcome === 'win') return normalized * 2;
  if (outcome === 'draw') return normalized;
  return 0;
}

export function fixtureBetStatusForOutcome(outcome: CampBoutOutcome): CampFixtureBetStatus {
  if (outcome === 'win') return 'won';
  if (outcome === 'draw') return 'push';
  return 'lost';
}

export function fixtureBetCreditReason(outcome: CampBoutOutcome): CampPointLedgerReason {
  return outcome === 'draw' ? 'fixture_refund' : 'fixture_payout';
}
