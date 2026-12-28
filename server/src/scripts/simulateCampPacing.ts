import { simulateCampBout } from '../../../shared/campBout';
import {
  CAMP_HOUSE_OPPONENTS,
  CAMP_STARTING_RATING,
  campLevelForRating,
  campStyleToEnginePersona,
  computeCampEloChange,
  dailyHouseOpponent,
} from '../../../shared/campMode';
import { getBotDisplayedStrength } from '../../../shared/botStrength';
import {
  CAMP_SPECIALIZATIONS,
  computeCampTrainingGain,
  getUnlockedCampSpecializations,
  type CampSpecializationId,
} from '../../../shared/campTraining';
import { toDayKeyInTimeZone, DEFAULT_STREAK_TIME_ZONE } from '../../../shared/dailyStreak';

interface Options {
  seed: number;
  budgetMs: number;
  maxBouts: number;
}

function parseOptions(argv: string[]): Options {
  const options: Options = { seed: 4200, budgetMs: 10, maxBouts: 40 };
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    const value = argv[index + 1];
    if (token === '--seed' && value) {
      options.seed = Number.parseInt(value, 10) || options.seed;
      index += 1;
    } else if (token === '--budget' && value) {
      options.budgetMs = Math.max(1, Number.parseInt(value, 10) || options.budgetMs);
      index += 1;
    } else if (token === '--max-bouts' && value) {
      options.maxBouts = Math.max(1, Number.parseInt(value, 10) || options.maxBouts);
      index += 1;
    }
  }
  return options;
}

const options = parseOptions(process.argv.slice(2));
const style = { aggression: 1, caution: 1, trickiness: 1 };
let rating = CAMP_STARTING_RATING;
let points = 0;
let bouts = 0;
const unlockedAt: Partial<Record<CampSpecializationId, { bout: number; points: number }>> = {};
const history: Array<{ bout: number; mode: string; opponentLevel: number; outcome: string; gain: number; rating: number; points: number }> = [];

while (bouts < options.maxBouts) {
  const level = campLevelForRating(rating);
  const dayKey = toDayKeyInTimeZone(new Date(), DEFAULT_STREAK_TIME_ZONE);
  const mode = bouts % 3 === 2 ? 'daily' : 'sparring';
  const opponent = mode === 'daily'
    ? dailyHouseOpponent('pacing-camp', dayKey, level)
    : [...CAMP_HOUSE_OPPONENTS].sort(
      (a, b) => Math.abs(a.level - level) - Math.abs(b.level - level) || a.level - b.level,
    )[0];
  const opponentRating = getBotDisplayedStrength(opponent.level).rating;
  const simulation = simulateCampBout({
    campArchetype: 'fimeu',
    campStyle: style,
    campLevel: level,
    campColor: bouts % 2 === 0 ? 'white' : 'black',
    opponentBotId: opponent.botId,
    opponentLevel: opponent.level,
    seed: options.seed + bouts * 97,
    moveBudgetMs: options.budgetMs,
  });
  const gain = computeCampTrainingGain({
    outcome: simulation.outcome,
    campRating: rating,
    opponentRating,
    mode,
  });
  const { ratingAfter } = computeCampEloChange(rating, opponentRating, simulation.outcome);
  bouts += 1;
  points += gain;
  rating = ratingAfter;
  history.push({
    bout: bouts,
    mode,
    opponentLevel: opponent.level,
    outcome: simulation.outcome,
    gain,
    rating,
    points,
  });
  for (const id of getUnlockedCampSpecializations(points)) {
    if (!unlockedAt[id]) unlockedAt[id] = { bout: bouts, points };
  }
  if (getUnlockedCampSpecializations(points).length === CAMP_SPECIALIZATIONS.length) break;
}

console.table(history);
const milestones = CAMP_SPECIALIZATIONS.map((definition) => ({
  specialization: definition.id,
  unlockCost: definition.unlockCost,
  unlockedAtBout: unlockedAt[definition.id]?.bout ?? null,
  unlockedAtPoints: unlockedAt[definition.id]?.points ?? null,
}));
console.log('Specialization unlock pacing for a fresh camp:');
console.table(milestones);

const personas = CAMP_SPECIALIZATIONS.map((definition) => {
  const persona = campStyleToEnginePersona('fimeu', style, campLevelForRating(CAMP_STARTING_RATING), definition.id);
  return {
    specialization: definition.id,
    development: persona.development,
    endgame: persona.endgame,
    aggression: persona.aggression,
    caution: persona.caution,
    trickiness: persona.trickiness,
  };
});
console.log('Active specialization persona shifts:');
console.table(personas);
