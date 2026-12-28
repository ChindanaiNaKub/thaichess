import type { CampBoutOutcome } from './campMode';

export const CAMP_LEAGUE_FIXTURES_PER_WEEK = 4;
export const CAMP_LEAGUE_MAX_DIVISION = 3;
export const CAMP_LEAGUE_MIN_CAMPS_FOR_MOVEMENT = 4;

export function getIsoWeekKey(date: Date = new Date()): string {
  const utc = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNumber = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNumber);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const weekNumber = Math.ceil((((utc.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${utc.getUTCFullYear()}-W${String(weekNumber).padStart(2, '0')}`;
}

export function leaguePointsForOutcome(outcome: CampBoutOutcome): number {
  if (outcome === 'win') return 3;
  if (outcome === 'draw') return 1;
  return 0;
}

export function invertOutcome(outcome: CampBoutOutcome): CampBoutOutcome {
  if (outcome === 'win') return 'loss';
  if (outcome === 'loss') return 'win';
  return 'draw';
}

export interface DivisionMovement {
  division: number;
  promoted: boolean;
  relegated: boolean;
}

export function divisionAfterWeek(params: {
  division: number;
  rank: number;
  total: number;
  maxDivision?: number;
  minCamps?: number;
}): DivisionMovement {
  const maxDivision = params.maxDivision ?? CAMP_LEAGUE_MAX_DIVISION;
  const minCamps = params.minCamps ?? CAMP_LEAGUE_MIN_CAMPS_FOR_MOVEMENT;
  const current = Math.min(maxDivision, Math.max(1, Math.round(params.division)));
  const total = Math.max(1, params.total);
  const rank = Math.min(total, Math.max(1, Math.round(params.rank)));

  if (total < minCamps) {
    return { division: current, promoted: false, relegated: false };
  }

  const zoneSize = Math.max(1, Math.ceil(total * 0.25));
  if (rank <= zoneSize && current < maxDivision) {
    return { division: current + 1, promoted: true, relegated: false };
  }
  if (rank > total - zoneSize && current > 1) {
    return { division: current - 1, promoted: false, relegated: true };
  }
  return { division: current, promoted: false, relegated: false };
}
