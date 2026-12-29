import { z } from 'zod';
import { isValidDayKey } from '../dailyStreak';

export const DailyStreakDaySchema = z
  .string()
  .refine(isValidDayKey, { message: 'day must be a valid YYYY-MM-DD date' });

export const DailyStreakActionSchema = z.enum(['game', 'puzzle', 'lesson', 'daily_puzzle']);

export const QualifyDailyStreakSchema = z.object({
  day: DailyStreakDaySchema,
  action: DailyStreakActionSchema.optional(),
});

export const DailyStreakVisibilitySchema = z.object({
  hidden: z.boolean(),
});

export const DailyPuzzleCompleteSchema = z.object({
  day: DailyStreakDaySchema,
  puzzleId: z.number().int().positive(),
});

export const AcceptFriendStreakSchema = z.object({
  code: z.string().trim().min(8).max(64).regex(/^[a-z0-9]+$/),
});

export const StreakReminderSettingsSchema = z.object({
  enabled: z.boolean(),
  hour: z.number().int().min(0).max(23),
  timezoneOffsetMinutes: z.number().int().min(-720).max(840),
});
