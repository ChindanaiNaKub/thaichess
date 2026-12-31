export type BotPublicStrengthLabel =
  | 'New'
  | 'Beginner'
  | 'Casual'
  | 'Intermediate'
  | 'Advanced'
  | 'Expert'
  | 'Master'
  | 'Grandmaster';

export interface BotCalibrationTarget {
  displayedRating: number;
  publicLabel: BotPublicStrengthLabel;
  expectedMistakesPer30: number;
  tacticalDepth: number;
  blunderRate: number;
  openingQuality: number;
  endgameAccuracy: number;
}

export interface BotLevelConfig extends BotCalibrationTarget {
  maxDepth: number;
  maxNodes: number;
  maxMs: number;
  rootBreadth: number;
  replyBreadth: number;
  choiceWindow: number;
  randomPickChance: number;
  noise: number;
  allowExternalEngine: boolean;
  styleInfluence: number;
  styleCap: number;
  evaluationSharpness: number;
  defenseAwareness: number;
  conversionTechnique: number;
  captureGreed: number;
  passiveBias: number;
  bucketWeights: {
    best: number;
    solid: number;
    inaccuracy: number;
    mistake: number;
    blunder: number;
  };
}

const BOT_LEVEL_CONFIGS: readonly BotLevelConfig[] = [
  {
    displayedRating: 420,
    publicLabel: 'New',
    expectedMistakesPer30: 18,
    tacticalDepth: 1,
    blunderRate: 0.24,
    openingQuality: 0.28,
    endgameAccuracy: 0.25,
    maxDepth: 1,
    maxNodes: 800,
    maxMs: 16,
    rootBreadth: 10,
    replyBreadth: 3,
    choiceWindow: 3,
    randomPickChance: 0.7,
    noise: 110,
    allowExternalEngine: false,
    styleInfluence: 0.12,
    styleCap: 12,
    evaluationSharpness: 0.48,
    defenseAwareness: 0.28,
    conversionTechnique: 0.2,
    captureGreed: 0.82,
    passiveBias: 0.48,
    bucketWeights: {
      best: 0.32,
      solid: 0.34,
      inaccuracy: 0.18,
      mistake: 0.11,
      blunder: 0.05,
    },
  },
  {
    displayedRating: 560,
    publicLabel: 'Beginner',
    expectedMistakesPer30: 15,
    tacticalDepth: 1,
    blunderRate: 0.18,
    openingQuality: 0.4,
    endgameAccuracy: 0.36,
    maxDepth: 1,
    maxNodes: 1200,
    maxMs: 18,
    rootBreadth: 10,
    replyBreadth: 3,
    choiceWindow: 3,
    randomPickChance: 0.46,
    noise: 70,
    allowExternalEngine: false,
    styleInfluence: 0.14,
    styleCap: 14,
    evaluationSharpness: 0.64,
    defenseAwareness: 0.36,
    conversionTechnique: 0.3,
    captureGreed: 0.7,
    passiveBias: 0.38,
    bucketWeights: {
      best: 0.5,
      solid: 0.31,
      inaccuracy: 0.1,
      mistake: 0.06,
      blunder: 0.03,
    },
  },
  {
    displayedRating: 760,
    publicLabel: 'Beginner',
    expectedMistakesPer30: 12,
    tacticalDepth: 1,
    blunderRate: 0.11,
    openingQuality: 0.58,
    endgameAccuracy: 0.52,
    maxDepth: 1,
    maxNodes: 2000,
    maxMs: 24,
    rootBreadth: 9,
    replyBreadth: 4,
    choiceWindow: 3,
    randomPickChance: 0.3,
    noise: 44,
    allowExternalEngine: false,
    styleInfluence: 0.16,
    styleCap: 16,
    evaluationSharpness: 0.72,
    defenseAwareness: 0.5,
    conversionTechnique: 0.44,
    captureGreed: 0.52,
    passiveBias: 0.24,
    bucketWeights: {
      best: 0.58,
      solid: 0.3,
      inaccuracy: 0.08,
      mistake: 0.03,
      blunder: 0.01,
    },
  },
  {
    displayedRating: 980,
    publicLabel: 'Casual',
    expectedMistakesPer30: 9,
    tacticalDepth: 2,
    blunderRate: 0.07,
    openingQuality: 0.58,
    endgameAccuracy: 0.5,
    maxDepth: 2,
    maxNodes: 4000,
    maxMs: 36,
    rootBreadth: 8,
    replyBreadth: 4,
    choiceWindow: 2,
    randomPickChance: 0.42,
    noise: 66,
    allowExternalEngine: false,
    styleInfluence: 0.18,
    styleCap: 18,
    evaluationSharpness: 0.58,
    defenseAwareness: 0.5,
    conversionTechnique: 0.44,
    captureGreed: 0.52,
    passiveBias: 0.24,
    bucketWeights: {
      best: 0.4,
      solid: 0.37,
      inaccuracy: 0.15,
      mistake: 0.06,
      blunder: 0.02,
    },
  },
  {
    displayedRating: 1120,
    publicLabel: 'Casual',
    expectedMistakesPer30: 7,
    tacticalDepth: 2,
    blunderRate: 0.05,
    openingQuality: 0.66,
    endgameAccuracy: 0.58,
    maxDepth: 2,
    maxNodes: 6000,
    maxMs: 44,
    rootBreadth: 8,
    replyBreadth: 4,
    choiceWindow: 2,
    randomPickChance: 0.32,
    noise: 52,
    allowExternalEngine: false,
    styleInfluence: 0.2,
    styleCap: 20,
    evaluationSharpness: 0.66,
    defenseAwareness: 0.6,
    conversionTechnique: 0.56,
    captureGreed: 0.42,
    passiveBias: 0.16,
    bucketWeights: {
      best: 0.46,
      solid: 0.36,
      inaccuracy: 0.13,
      mistake: 0.045,
      blunder: 0.005,
    },
  },
  {
    displayedRating: 1360,
    publicLabel: 'Intermediate',
    expectedMistakesPer30: 5,
    tacticalDepth: 2,
    blunderRate: 0.03,
    openingQuality: 0.8,
    endgameAccuracy: 0.72,
    maxDepth: 2,
    maxNodes: 9000,
    maxMs: 58,
    rootBreadth: 8,
    replyBreadth: 5,
    choiceWindow: 2,
    randomPickChance: 0.15,
    noise: 26,
    allowExternalEngine: false,
    styleInfluence: 0.22,
    styleCap: 22,
    evaluationSharpness: 0.8,
    defenseAwareness: 0.74,
    conversionTechnique: 0.72,
    captureGreed: 0.28,
    passiveBias: 0.08,
    bucketWeights: {
      best: 0.62,
      solid: 0.31,
      inaccuracy: 0.05,
      mistake: 0.015,
      blunder: 0.005,
    },
  },
  {
    displayedRating: 1520,
    publicLabel: 'Intermediate',
    expectedMistakesPer30: 4,
    tacticalDepth: 2,
    blunderRate: 0.02,
    openingQuality: 0.88,
    endgameAccuracy: 0.84,
    maxDepth: 2,
    maxNodes: 14000,
    maxMs: 74,
    rootBreadth: 9,
    replyBreadth: 5,
    choiceWindow: 2,
    randomPickChance: 0.05,
    noise: 10,
    allowExternalEngine: false,
    styleInfluence: 0.24,
    styleCap: 24,
    evaluationSharpness: 0.9,
    defenseAwareness: 0.86,
    conversionTechnique: 0.86,
    captureGreed: 0.14,
    passiveBias: 0.04,
    bucketWeights: {
      best: 0.76,
      solid: 0.21,
      inaccuracy: 0.03,
      mistake: 0,
      blunder: 0,
    },
  },
  {
    displayedRating: 1660,
    publicLabel: 'Advanced',
    expectedMistakesPer30: 3,
    tacticalDepth: 3,
    blunderRate: 0.01,
    openingQuality: 0.9,
    endgameAccuracy: 0.88,
    maxDepth: 6,
    maxNodes: 30000,
    maxMs: 260,
    rootBreadth: 14,
    replyBreadth: 8,
    choiceWindow: 1,
    randomPickChance: 0,
    noise: 2,
    allowExternalEngine: true,
    styleInfluence: 0.28,
    styleCap: 28,
    evaluationSharpness: 0.95,
    defenseAwareness: 0.9,
    conversionTechnique: 0.9,
    captureGreed: 0.1,
    passiveBias: 0.02,
    bucketWeights: {
      best: 0.88,
      solid: 0.11,
      inaccuracy: 0.01,
      mistake: 0,
      blunder: 0,
    },
  },
  {
    displayedRating: 1810,
    publicLabel: 'Expert',
    expectedMistakesPer30: 2,
    tacticalDepth: 3,
    blunderRate: 0.01,
    openingQuality: 0.92,
    endgameAccuracy: 0.9,
    maxDepth: 8,
    maxNodes: 50000,
    maxMs: 380,
    rootBreadth: 16,
    replyBreadth: 9,
    choiceWindow: 1,
    randomPickChance: 0,
    noise: 0,
    allowExternalEngine: true,
    styleInfluence: 0.32,
    styleCap: 30,
    evaluationSharpness: 0.97,
    defenseAwareness: 0.93,
    conversionTechnique: 0.91,
    captureGreed: 0.08,
    passiveBias: 0.02,
    bucketWeights: {
      best: 0.93,
      solid: 0.07,
      inaccuracy: 0,
      mistake: 0,
      blunder: 0,
    },
  },
  {
    displayedRating: 1940,
    publicLabel: 'Master',
    expectedMistakesPer30: 1,
    tacticalDepth: 3,
    blunderRate: 0,
    openingQuality: 0.96,
    endgameAccuracy: 0.95,
    maxDepth: 10,
    maxNodes: 600000,
    maxMs: 700,
    rootBreadth: 18,
    replyBreadth: 10,
    choiceWindow: 1,
    randomPickChance: 0,
    noise: 0,
    allowExternalEngine: true,
    styleInfluence: 0.36,
    styleCap: 32,
    evaluationSharpness: 1,
    defenseAwareness: 0.98,
    conversionTechnique: 0.96,
    captureGreed: 0.04,
    passiveBias: 0.01,
    bucketWeights: {
      best: 0.96,
      solid: 0.04,
      inaccuracy: 0,
      mistake: 0,
      blunder: 0,
    },
  },
  {
    displayedRating: 2110,
    publicLabel: 'Master',
    expectedMistakesPer30: 1,
    tacticalDepth: 4,
    blunderRate: 0,
    openingQuality: 0.98,
    endgameAccuracy: 0.97,
    maxDepth: 12,
    maxNodes: 1500000,
    maxMs: 900,
    rootBreadth: 20,
    replyBreadth: 11,
    choiceWindow: 1,
    randomPickChance: 0,
    noise: 0,
    allowExternalEngine: true,
    styleInfluence: 0.34,
    styleCap: 28,
    evaluationSharpness: 1,
    defenseAwareness: 1,
    conversionTechnique: 0.98,
    captureGreed: 0.02,
    passiveBias: 0,
    bucketWeights: {
      best: 0.98,
      solid: 0.02,
      inaccuracy: 0,
      mistake: 0,
      blunder: 0,
    },
  },
  {
    displayedRating: 2260,
    publicLabel: 'Grandmaster',
    expectedMistakesPer30: 0,
    tacticalDepth: 4,
    blunderRate: 0,
    openingQuality: 1,
    endgameAccuracy: 0.99,
    maxDepth: 14,
    maxNodes: 3000000,
    maxMs: 1100,
    rootBreadth: 22,
    replyBreadth: 12,
    choiceWindow: 1,
    randomPickChance: 0,
    noise: 0,
    allowExternalEngine: true,
    styleInfluence: 0.3,
    styleCap: 24,
    evaluationSharpness: 1,
    defenseAwareness: 1,
    conversionTechnique: 1,
    captureGreed: 0,
    passiveBias: 0,
    bucketWeights: {
      best: 0.99,
      solid: 0.01,
      inaccuracy: 0,
      mistake: 0,
      blunder: 0,
    },
  },
] as const;

export const MAX_BOT_LEVEL = BOT_LEVEL_CONFIGS.length;

export function clampBotLevel(level: number): number {
  if (!Number.isFinite(level)) return 5;
  return Math.min(MAX_BOT_LEVEL, Math.max(1, Math.round(level)));
}

export function getBotLevelConfig(level: number): BotLevelConfig {
  return BOT_LEVEL_CONFIGS[clampBotLevel(level) - 1];
}

export function getBotDisplayedStrength(level: number): { rating: number; label: BotPublicStrengthLabel } {
  const config = getBotLevelConfig(level);
  return {
    rating: config.displayedRating,
    label: config.publicLabel,
  };
}

export function getAllBotLevelConfigs(): readonly BotLevelConfig[] {
  return BOT_LEVEL_CONFIGS;
}
