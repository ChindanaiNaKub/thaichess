import { z } from 'zod';
import { MakrukRulesProfileSchema, MoveSchema, PositionSchema, TimeControlSchema } from './types';

/**
 * API Endpoint Validation Schemas
 * 
 * These schemas validate request bodies for REST API endpoints.
 * Use in Express route handlers to ensure type safety at runtime.
 * 
 * @example
 * ```typescript
 * app.post('/api/auth/request-code', (req, res) => {
 *   const result = RequestCodeSchema.safeParse(req.body);
 *   if (!result.success) {
 *     return res.status(400).json({ error: 'Invalid email' });
 *   }
 *   // result.data.email is now type-safe
 * });
 * ```
 */

// ============================================
// Auth Endpoints
// ============================================

export const RequestCodeSchema = z.object({
  email: z.string()
    .trim()
    .toLowerCase()
    .min(1, 'Email is required')
    .max(254, 'Email too long')
    .email('Invalid email format'),
});
export type RequestCodePayload = z.infer<typeof RequestCodeSchema>;

export const VerifyCodeSchema = z.object({
  email: z.string()
    .trim()
    .toLowerCase()
    .min(1, 'Email is required')
    .max(254, 'Email too long')
    .email('Invalid email format'),
  code: z.string()
    .length(6, 'Code must be 6 digits')
    .regex(/^\d{6}$/, 'Code must be 6 digits'),
});
export type VerifyCodePayload = z.infer<typeof VerifyCodeSchema>;

export const UpdateProfileSchema = z.object({
  username: z.string()
    .trim()
    .min(3, 'Username must be at least 3 characters')
    .max(20, 'Username must be at most 20 characters')
    .regex(/^[A-Za-z0-9_]+$/, 'Username can only contain letters, numbers, and underscores'),
});
export type UpdateProfilePayload = z.infer<typeof UpdateProfileSchema>;

// ============================================
// Feedback Endpoints
// ============================================

export const SubmitFeedbackSchema = z.object({
  type: z.enum(['bug', 'feature', 'other']).default('bug'),
  message: z.string()
    .trim()
    .min(1, 'Message is required')
    .max(2000, 'Message too long (max 2000 characters)'),
  page: z.string().max(500).optional().default('unknown'),
  userAgent: z.string().max(500).optional(),
});
export type SubmitFeedbackPayload = z.infer<typeof SubmitFeedbackSchema>;

// ============================================
// Fair Play Endpoints
// ============================================

export const ReportFairPlaySchema = z.object({
  gameId: z.string()
    .min(4, 'Game ID too short')
    .max(64, 'Game ID too long')
    .regex(/^[A-Za-z0-9-]+$/, 'Invalid game ID format'),
  message: z.string()
    .max(500, 'Message too long (max 500 characters)')
    .optional()
    .transform((msg) => msg?.trim() || ''),
});
export type ReportFairPlayPayload = z.infer<typeof ReportFairPlaySchema>;

export const FairPlayCaseActionSchema = z.object({
  note: z.string()
    .max(500, 'Note too long (max 500 characters)')
    .optional()
    .transform((note) => note?.trim()),
});
export type FairPlayCaseActionPayload = z.infer<typeof FairPlayCaseActionSchema>;

// ============================================
// Game Endpoints
// ============================================

export const SaveBotGameSchema = z.object({
  id: z.string()
    .min(4, 'Game ID too short')
    .max(64, 'Game ID too long')
    .regex(/^[A-Za-z0-9-]+$/, 'Invalid game ID format'),
  result: z.enum(['white', 'black', 'draw']),
  resultReason: z.string().min(1, 'Result reason is required'),
  rulesProfile: MakrukRulesProfileSchema.optional(),
  playerColor: z.enum(['white', 'black']),
  level: z.number()
    .int()
    .min(1, 'Level must be at least 1')
    .max(12, 'Level must be at most 12')
    .default(5),
  botId: z.string()
    .min(1)
    .max(100)
    .optional(),
  moves: z.array(MoveSchema).max(240, 'Too many moves for one game'),
  finalBoard: z.array(z.any()).min(1, 'Final board is required'),
  moveCount: z.number().int().min(0).optional(),
  timeControl: TimeControlSchema,
  playerName: z.string()
    .max(50, 'Player name too long')
    .optional()
    .transform((name) => name?.trim()),
});
export type SaveBotGamePayload = z.infer<typeof SaveBotGameSchema>;

export const SaveLocalGameSchema = z.object({
  id: z.string()
    .min(4, 'Game ID too short')
    .max(64, 'Game ID too long')
    .regex(/^[A-Za-z0-9-]+$/, 'Invalid game ID format'),
  result: z.enum(['white', 'black', 'draw']),
  resultReason: z.string().min(1, 'Result reason is required'),
  rulesProfile: MakrukRulesProfileSchema.optional(),
  whiteName: z.string()
    .max(50, 'White player name too long')
    .optional()
    .transform((name) => name?.trim()),
  blackName: z.string()
    .max(50, 'Black player name too long')
    .optional()
    .transform((name) => name?.trim()),
  moves: z.array(MoveSchema).max(240, 'Too many moves for one game'),
  finalBoard: z.array(z.any()).min(1, 'Final board is required'),
  moveCount: z.number().int().min(0).optional(),
  timeControl: TimeControlSchema,
});
export type SaveLocalGamePayload = z.infer<typeof SaveLocalGameSchema>;

// ============================================
// Analysis Endpoints
// ============================================

export const AnalyzeGameSchema = z.object({
  analysisId: z.string()
    .min(1)
    .max(100)
    .regex(/^[A-Za-z0-9:_-]+$/, 'Invalid analysis ID format')
    .optional()
    .nullable(),
  moves: z.array(z.any()).min(1, 'Moves are required').max(240, 'Too many moves for one review'),
  rulesProfile: MakrukRulesProfileSchema.optional(),
  depth: z.number().int().min(1).max(8).optional(),
  movetimeMs: z.number().int().min(100).max(1500).optional(),
});
export type AnalyzeGamePayload = z.infer<typeof AnalyzeGameSchema>;

export const AnalyzePositionSchema = z.object({
  position: z.string().min(1, 'Position is required').max(200, 'Position is too long'),
  counting: z.string().optional().nullable(),
  depth: z.number().int().min(1).max(8).optional(),
  movetimeMs: z.number().int().min(100).max(1500).optional(),
  nodes: z.number().int().min(1000).max(300000).optional(),
  multipv: z.number().int().min(1).max(3).optional().default(1),
});
export type AnalyzePositionPayload = z.infer<typeof AnalyzePositionSchema>;

export const BotMoveSchema = z.object({
  position: z.string().min(1, 'Position is required').max(200, 'Position is too long'),
  counting: z.string().optional().nullable(),
  level: z.number().int().min(1).max(12).default(5),
  botId: z.string().min(1).max(100).optional(),
});
export type BotMovePayload = z.infer<typeof BotMoveSchema>;

const GameAnalysisIdSchema = z.string()
  .min(1)
  .max(100)
  .regex(/^[A-Za-z0-9:_-]+$/, 'Invalid analysis ID format')
  .optional()
  .nullable();

export const ReviewCacheMoveListSchema = z.array(MoveSchema).min(1).max(240);

export const ReviewCachedPositionSchema = z.object({
  evaluation: z.number().finite().min(-110000).max(110000),
  mate: z.number().int().min(-999).max(999).nullable().optional(),
  bestMove: z.object({ from: PositionSchema, to: PositionSchema }).nullable(),
  principalVariation: z.array(z.string().regex(/^[a-h][1-8][a-h][1-8][a-z]?$/i)).max(12).optional(),
  stats: z.object({
    source: z.enum(['service', 'binary', 'local']),
    depth: z.number().int().min(0).max(256).optional(),
    selDepth: z.number().int().min(0).max(512).optional(),
    nodes: z.number().int().min(0).max(1e10).optional(),
    nps: z.number().int().min(0).max(1e10).optional(),
  }).optional(),
});

export const LookupGameReviewCacheSchema = z.object({
  analysisId: GameAnalysisIdSchema,
  moves: ReviewCacheMoveListSchema,
  rulesProfile: MakrukRulesProfileSchema.optional(),
  movetimeMs: z.number().int().min(50).max(1500).optional(),
});

export const SaveGameReviewCacheSchema = z.object({
  analysisId: GameAnalysisIdSchema,
  moves: ReviewCacheMoveListSchema,
  positions: z.array(ReviewCachedPositionSchema).min(2).max(241),
  rulesProfile: MakrukRulesProfileSchema.optional(),
  movetimeMs: z.number().int().min(50).max(1500).optional(),
}).refine(
  (data) => data.positions.length === data.moves.length + 1,
  { message: 'Positions count must equal moves count plus one.', path: ['positions'] },
);

// ============================================
// Puzzle Progress Endpoints
// ============================================

export const PuzzleVisitSchema = z.object({
  puzzleId: z.number().int().positive('Puzzle ID must be positive'),
});
export type PuzzleVisitPayload = z.infer<typeof PuzzleVisitSchema>;

export const PuzzleCompleteSchema = z.object({
  puzzleId: z.number().int().positive('Puzzle ID must be positive'),
});
export type PuzzleCompletePayload = z.infer<typeof PuzzleCompleteSchema>;

export const PuzzleAttemptSchema = z.object({
  puzzleId: z.number().int().positive('Puzzle ID must be positive'),
  succeeded: z.boolean(),
});
export type PuzzleAttemptPayload = z.infer<typeof PuzzleAttemptSchema>;

export const PuzzleSyncSchema = z.object({
  progressRecords: z.array(z.object({
    puzzleId: z.number().int().positive(),
    lastPlayedAt: z.number().int().positive(),
    completedAt: z.number().int().positive().nullable().optional(),
    attempts: z.number().int().min(0).default(0),
    successes: z.number().int().min(0).default(0),
    failures: z.number().int().min(0).default(0),
  })).max(500).optional(),
  completedPuzzleIds: z.array(z.number().int().positive()).max(500).optional(),
}).refine(
  (data) => data.progressRecords !== undefined || data.completedPuzzleIds !== undefined,
  { message: 'Either progressRecords or completedPuzzleIds is required', path: ['progressRecords'] }
);
export type PuzzleSyncPayload = z.infer<typeof PuzzleSyncSchema>;

// ============================================
// Client Error Reporting
// ============================================

export const ClientErrorSchema = z.object({
  source: z.string().max(100).optional(),
  message: z.string().min(1, 'Message is required').max(1000),
  stack: z.string().max(5000).optional(),
  componentStack: z.string().max(5000).optional(),
  url: z.string().max(1000).optional(),
  userAgent: z.string().max(500).optional(),
});
export type ClientErrorPayload = z.infer<typeof ClientErrorSchema>;

export const ClientDebugSchema = z.object({
  entries: z.array(z.object({
    event: z.string().max(100),
    ts: z.number().int().optional(),
    path: z.string().max(500).optional(),
    detail: z.record(z.string(), z.any()).optional(),
  })).min(1).max(25, 'Too many debug entries (max 25)'),
  url: z.string().max(1000).optional(),
  userAgent: z.string().max(500).optional(),
});
export type ClientDebugPayload = z.infer<typeof ClientDebugSchema>;

// ============================================
// Opening Explorer Endpoints
// ============================================

export const GameSearchSchema = z.object({
  page: z.coerce.number().int().min(0).default(0),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  player: z.preprocess((value) => {
    if (typeof value !== 'string') return undefined;
    const trimmed = value.trim();
    return trimmed.length === 0 ? undefined : trimmed;
  }, z.string().min(2, 'Player search requires at least 2 characters').max(50).optional()),
  minRating: z.coerce.number().int().min(0).optional(),
  maxRating: z.coerce.number().int().min(0).optional(),
  result: z.enum(['white', 'black', 'draw']).optional(),
  gameMode: z.enum(['quick_play', 'private', 'bot', 'local']).optional(),
  rated: z.preprocess((value) => {
    if (value === '' || value === undefined || value === null) return undefined;
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return value;
  }, z.boolean().optional()),
  fromDate: z.coerce.number().int().min(0).optional(),
  toDate: z.coerce.number().int().min(0).optional(),
});
export type GameSearchPayload = z.infer<typeof GameSearchSchema>;

export const OpeningStatsSchema = z.object({
  position: z.string().min(1, 'Position is required').max(200),
});
export type OpeningStatsPayload = z.infer<typeof OpeningStatsSchema>;

export const OpeningGamesSchema = z.object({
  position: z.string().min(1, 'Position is required').max(200),
  move: z.string().max(10).optional(),
  page: z.coerce.number().int().min(0).default(0),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});
export type OpeningGamesPayload = z.infer<typeof OpeningGamesSchema>;

export const CoordinateTrainingStatsSchema = z.object({
  bestFindSquareTimedScore: z.number().int().min(0).max(200),
  bestNameSquareTimedScore: z.number().int().min(0).max(200),
  roundsPlayed: z.number().int().min(0).max(1_000_000),
  totalCorrect: z.number().int().min(0).max(1_000_000),
  totalWrong: z.number().int().min(0).max(1_000_000),
  updatedAt: z.number().int().min(0),
});
export type CoordinateTrainingStatsPayload = z.infer<typeof CoordinateTrainingStatsSchema>;
