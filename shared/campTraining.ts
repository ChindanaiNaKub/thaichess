import { countDaysBetweenDayKeys } from './dailyStreak';
import type { CampBoutOutcome } from './campMode';

export const CAMP_SPECIALIZATION_IDS = ['opening', 'endgame', 'tactics'] as const;
export type CampSpecializationId = (typeof CAMP_SPECIALIZATION_IDS)[number];

export interface CampSpecializationEffects {
  development: number;
  endgame: number;
  aggression: number;
  caution: number;
  trickiness: number;
  openingFocus: number;
  endgameConversion: number;
  tacticalFocus: number;
  defensePenalty: number;
}

export interface CampSpecializationDefinition {
  id: CampSpecializationId;
  unlockCost: number;
  effects: CampSpecializationEffects;
}

export const CAMP_SPECIALIZATIONS: readonly CampSpecializationDefinition[] = [
  {
    id: 'opening',
    unlockCost: 35,
    effects: {
      development: 0.35,
      endgame: -0.15,
      aggression: 0,
      caution: 0,
      trickiness: 0,
      openingFocus: 1,
      endgameConversion: 0,
      tacticalFocus: 0,
      defensePenalty: 0,
    },
  },
  {
    id: 'endgame',
    unlockCost: 55,
    effects: {
      development: -0.2,
      endgame: 0.5,
      aggression: 0,
      caution: 0.05,
      trickiness: 0,
      openingFocus: 0,
      endgameConversion: 1.5,
      tacticalFocus: 0,
      defensePenalty: 0,
    },
  },
  {
    id: 'tactics',
    unlockCost: 45,
    effects: {
      development: 0.05,
      endgame: 0,
      aggression: 0.15,
      caution: -0.35,
      trickiness: 0.45,
      openingFocus: 0,
      endgameConversion: 0,
      tacticalFocus: 1.5,
      defensePenalty: 0.6,
    },
  },
] as const;

export interface CampTrainingGainInput {
  outcome: CampBoutOutcome;
  campRating: number;
  opponentRating: number;
  mode: 'sparring' | 'league' | 'daily';
}

export const CAMP_TRAINING_WIN_GAIN = 12;
export const CAMP_TRAINING_DRAW_GAIN = 7;
export const CAMP_TRAINING_LOSS_GAIN = 4;

export function isCampSpecializationId(value: unknown): value is CampSpecializationId {
  return typeof value === 'string' && (CAMP_SPECIALIZATION_IDS as readonly string[]).includes(value);
}

export function getCampSpecialization(id: CampSpecializationId): CampSpecializationDefinition {
  return CAMP_SPECIALIZATIONS.find((definition) => definition.id === id) ?? CAMP_SPECIALIZATIONS[0];
}

export function getUnlockedCampSpecializations(trainingPoints: number): CampSpecializationId[] {
  const points = Math.max(0, Number(trainingPoints) || 0);
  return CAMP_SPECIALIZATIONS
    .filter((definition) => points >= definition.unlockCost)
    .map((definition) => definition.id);
}

export function isCampSpecializationUnlocked(id: CampSpecializationId, trainingPoints: number): boolean {
  return Math.max(0, Number(trainingPoints) || 0) >= getCampSpecialization(id).unlockCost;
}

export interface CampNextUnlock {
  id: CampSpecializationId;
  unlockCost: number;
  pointsNeeded: number;
}

export function getNextCampSpecializationUnlock(trainingPoints: number): CampNextUnlock | null {
  const points = Math.max(0, Number(trainingPoints) || 0);
  const locked = CAMP_SPECIALIZATIONS
    .filter((definition) => points < definition.unlockCost)
    .sort((a, b) => a.unlockCost - b.unlockCost);
  const next = locked[0];
  if (!next) return null;
  return {
    id: next.id,
    unlockCost: next.unlockCost,
    pointsNeeded: next.unlockCost - points,
  };
}

export function computeCampTrainingGain(input: CampTrainingGainInput): number {
  const base = input.outcome === 'win'
    ? CAMP_TRAINING_WIN_GAIN
    : input.outcome === 'draw'
      ? CAMP_TRAINING_DRAW_GAIN
      : CAMP_TRAINING_LOSS_GAIN;
  const ratingGap = (Number(input.opponentRating) || 0) - (Number(input.campRating) || 0);
  const challengeBonus = Math.max(-2, Math.min(4, Math.round(ratingGap / 100)));
  const modeBonus = input.mode === 'daily' ? 3 : input.mode === 'league' ? 2 : 0;
  return Math.max(1, base + challengeBonus + modeBonus);
}

export interface CampDailyStreakValues {
  currentStreak: number;
  longestStreak: number;
  lastDay: string | null;
}

export function advanceCampDailyStreak(
  current: CampDailyStreakValues,
  day: string,
): CampDailyStreakValues {
  const currentStreak = Math.max(0, current.currentStreak);
  const longestStreak = Math.max(currentStreak, current.longestStreak);
  const lastDay = current.lastDay;

  if (lastDay === day) {
    return { currentStreak, longestStreak, lastDay };
  }

  if (lastDay && day < lastDay) {
    return { currentStreak, longestStreak, lastDay };
  }

  const nextStreak = lastDay && countDaysBetweenDayKeys(lastDay, day) === 1
    ? currentStreak + 1
    : 1;

  return {
    currentStreak: nextStreak,
    longestStreak: Math.max(longestStreak, nextStreak),
    lastDay: day,
  };
}

export interface CampDailyBoutSummary {
  currentStreak: number;
  longestStreak: number;
  lastDay: string | null;
  qualifiedToday: boolean;
}

export function summarizeCampDailyStreak(
  record: { currentStreak: number; longestStreak: number; lastDay: string | null },
  todayKey: string,
): CampDailyBoutSummary {
  const longestStreak = Math.max(record.longestStreak, record.currentStreak);
  if (!record.lastDay || record.currentStreak <= 0) {
    return { currentStreak: 0, longestStreak, lastDay: record.lastDay, qualifiedToday: false };
  }

  const gap = countDaysBetweenDayKeys(record.lastDay, todayKey);
  if (gap === 0) {
    return {
      currentStreak: record.currentStreak,
      longestStreak,
      lastDay: record.lastDay,
      qualifiedToday: true,
    };
  }
  if (gap === 1) {
    return {
      currentStreak: record.currentStreak,
      longestStreak,
      lastDay: record.lastDay,
      qualifiedToday: false,
    };
  }
  return {
    currentStreak: 0,
    longestStreak,
    lastDay: record.lastDay,
    qualifiedToday: false,
  };
}
