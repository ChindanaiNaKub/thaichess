import type { BotEnginePersona } from './botPersonas';
import { getBotDisplayedStrength, MAX_BOT_LEVEL } from './botStrength';

export type CampArchetypeId = 'mat' | 'tae' | 'khao' | 'fimeu';

export interface CampStyle {
  aggression: number;
  caution: number;
  trickiness: number;
}

export interface CampArchetypeDefinition {
  id: CampArchetypeId;
  defaults: CampStyle;
  development: number;
  endgame: number;
}

export const CAMP_STYLE_MIN = 0;
export const CAMP_STYLE_MAX = 2;
export const CAMP_STYLE_STEP = 0.05;
export const CAMP_STARTING_RATING = 760;
export const CAMP_NAME_MIN_LENGTH = 2;
export const CAMP_NAME_MAX_LENGTH = 24;
export const CAMP_ELO_K_FACTOR = 24;

export const CAMP_ARCHETYPES: readonly CampArchetypeDefinition[] = [
  {
    id: 'mat',
    defaults: { aggression: 1.5, caution: 0.45, trickiness: 0.9 },
    development: 0.7,
    endgame: 0.6,
  },
  {
    id: 'tae',
    defaults: { aggression: 0.85, caution: 0.75, trickiness: 1.5 },
    development: 1.25,
    endgame: 0.8,
  },
  {
    id: 'khao',
    defaults: { aggression: 0.6, caution: 1.5, trickiness: 0.7 },
    development: 0.85,
    endgame: 1.4,
  },
  {
    id: 'fimeu',
    defaults: { aggression: 1, caution: 1, trickiness: 1 },
    development: 1,
    endgame: 1,
  },
] as const;

export interface CampHouseOpponent {
  botId: string;
  level: number;
}

export const CAMP_HOUSE_OPPONENTS: readonly CampHouseOpponent[] = [
  { botId: 'mae-mali', level: 2 },
  { botId: 'phra-suman', level: 4 },
  { botId: 'kiet-archive', level: 6 },
  { botId: 'luang-prasert', level: 8 },
] as const;

export function isCampArchetypeId(value: unknown): value is CampArchetypeId {
  return typeof value === 'string' && CAMP_ARCHETYPES.some((archetype) => archetype.id === value);
}

export function getCampArchetype(id: CampArchetypeId): CampArchetypeDefinition {
  return CAMP_ARCHETYPES.find((archetype) => archetype.id === id) ?? CAMP_ARCHETYPES[CAMP_ARCHETYPES.length - 1];
}

export function clampCampStyleValue(value: number): number {
  if (!Number.isFinite(value)) return 1;
  const clamped = Math.min(CAMP_STYLE_MAX, Math.max(CAMP_STYLE_MIN, value));
  return Number((Math.round(clamped / CAMP_STYLE_STEP) * CAMP_STYLE_STEP).toFixed(2));
}

export function normalizeCampStyle(archetype: CampArchetypeId, style: Partial<CampStyle>): CampStyle {
  const defaults = getCampArchetype(archetype).defaults;
  return {
    aggression: clampCampStyleValue(style.aggression ?? defaults.aggression),
    caution: clampCampStyleValue(style.caution ?? defaults.caution),
    trickiness: clampCampStyleValue(style.trickiness ?? defaults.trickiness),
  };
}

export function campStyleToEnginePersona(
  archetype: CampArchetypeId,
  style: CampStyle,
  level: number,
): BotEnginePersona {
  const definition = getCampArchetype(archetype);
  const normalized = normalizeCampStyle(archetype, style);
  return {
    level,
    aggression: normalized.aggression,
    caution: normalized.caution,
    trickiness: normalized.trickiness,
    development: definition.development,
    endgame: definition.endgame,
  };
}

export function campLevelForRating(rating: number): number {
  let bestLevel = 1;
  let bestDistance = Infinity;
  for (let level = 1; level <= MAX_BOT_LEVEL; level += 1) {
    const distance = Math.abs(getBotDisplayedStrength(level).rating - rating);
    if (distance < bestDistance) {
      bestDistance = distance;
      bestLevel = level;
    }
  }
  return bestLevel;
}

export type CampBoutOutcome = 'win' | 'loss' | 'draw';

export function computeCampEloChange(
  campRating: number,
  opponentRating: number,
  outcome: CampBoutOutcome,
): { ratingBefore: number; ratingAfter: number; delta: number } {
  const expected = 1 / (1 + 10 ** ((opponentRating - campRating) / 400));
  const score = outcome === 'win' ? 1 : outcome === 'loss' ? 0 : 0.5;
  const rawDelta = CAMP_ELO_K_FACTOR * (score - expected);
  const delta = Math.round(rawDelta);
  const ratingAfter = Math.max(100, Math.round(campRating + rawDelta));
  return { ratingBefore: campRating, ratingAfter, delta: ratingAfter - campRating };
}
