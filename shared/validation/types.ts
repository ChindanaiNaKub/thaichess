import { z } from 'zod';
import type {
  Board,
  CountingRuleType,
  CountingState,
  GameMode,
  GameState,
  LastMove,
  MakrukRulesProfile,
  Move,
  Piece,
  PieceColor,
  PieceType,
  PlayerPresence,
  PlayerPresenceStatus,
  Position,
  PrivateGameColorPreference,
  ResultReason,
  TimeControl,
} from '../types';

/**
 * Core game type schemas
 * Mirrors shared/types.ts with runtime validation
 */

export const PieceColorSchema = z.enum(['white', 'black']) satisfies z.ZodType<PieceColor>;

export const PrivateGameColorPreferenceSchema = z.union([
  PieceColorSchema,
  z.literal('random'),
]) satisfies z.ZodType<PrivateGameColorPreference>;

export const GameModeSchema = z.enum(['quick_play', 'private', 'bot', 'local']) satisfies z.ZodType<GameMode>;

export const PlayerPresenceStatusSchema = z.enum(['active', 'idle', 'away', 'disconnected']) satisfies z.ZodType<PlayerPresenceStatus>;

export const ResultReasonSchema = z.enum([
  'checkmate',
  'stalemate',
  'insufficient_material',
  'counting_rule',
  'repetition',
  'draw_agreement',
  'resignation',
  'timeout',
]).nullable() satisfies z.ZodType<ResultReason>;

export const CountingRuleTypeSchema = z.enum(['board_honor', 'pieces_honor']) satisfies z.ZodType<CountingRuleType>;

export const MakrukRulesProfileSchema = z.enum(['legacy-playok', 'federation-2569']) satisfies z.ZodType<MakrukRulesProfile>;

export const PieceTypeSchema = z.enum(['K', 'M', 'S', 'R', 'N', 'P', 'PM']) satisfies z.ZodType<PieceType>;

export const PieceSchema = z.object({
  type: PieceTypeSchema,
  color: PieceColorSchema,
}) satisfies z.ZodType<Piece>;

export const PositionSchema = z.object({
  row: z.number().int().min(0).max(7),
  col: z.number().int().min(0).max(7),
}) satisfies z.ZodType<Position>;

export const MoveSchema = z.object({
  from: PositionSchema,
  to: PositionSchema,
  movedPiece: PieceSchema.optional(),
  captured: PieceSchema.nullable().optional(),
  capturedPiece: PieceSchema.nullable().optional(),
  promoted: z.boolean().optional(),
  promotion: PieceTypeSchema.nullable().optional(),
}) satisfies z.ZodType<Move>;

export const LastMoveSchema = z.object({
  from: PositionSchema,
  to: PositionSchema,
  movedPiece: PieceSchema,
  capturedPiece: PieceSchema.nullable().optional(),
  promotion: PieceTypeSchema.nullable().optional(),
}) satisfies z.ZodType<LastMove>;

export const BoardSchema = z.array(
  z.array(PieceSchema.nullable())
).length(8).refine(
  (board) => board.every(row => row.length === 8),
  { message: 'Board must be 8x8' }
) satisfies z.ZodType<Board>;

export const CountingStateSchema = z.object({
  active: z.boolean(),
  type: CountingRuleTypeSchema,
  countingColor: PieceColorSchema,
  strongerColor: PieceColorSchema,
  currentCount: z.number().int().min(0),
  startCount: z.number().int().min(0).optional(),
  limit: z.number().int().min(0),
  finalAttackPending: z.boolean(),
}) satisfies z.ZodType<CountingState>;

export const GameStateSchema = z.object({
  board: BoardSchema,
  turn: PieceColorSchema,
  moveHistory: z.array(MoveSchema),
  lastMove: LastMoveSchema.nullable(),
  isCheck: z.boolean(),
  isCheckmate: z.boolean(),
  isStalemate: z.boolean(),
  isDraw: z.boolean(),
  gameOver: z.boolean(),
  winner: PieceColorSchema.nullable(),
  resultReason: ResultReasonSchema,
  counting: CountingStateSchema.nullable(),
  rulesProfile: MakrukRulesProfileSchema.optional(),
  repetitionKeys: z.array(z.string()).optional(),
  whiteTime: z.number().int().min(0),
  blackTime: z.number().int().min(0),
  lastMoveTime: z.number().int().min(0),
  moveCount: z.number().int().min(0),
}) satisfies z.ZodType<GameState>;

export const TimeControlSchema = z.object({
  initial: z.number().int().min(10).max(7200),
  increment: z.number().int().min(0).max(60),
}) satisfies z.ZodType<TimeControl>;

export const PlayerPresenceSchema = z.object({
  status: PlayerPresenceStatusSchema,
  latencyMs: z.number().int().nullable(),
  lastSeenAt: z.number().int().nullable(),
}) satisfies z.ZodType<PlayerPresence>;
