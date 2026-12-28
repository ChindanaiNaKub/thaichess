import { z } from 'zod';
import {
  CAMP_NAME_MAX_LENGTH,
  CAMP_NAME_MIN_LENGTH,
} from '../campMode';
import {
  CAMP_FIXTURE_MAX_STAKE,
  CAMP_FIXTURE_MIN_STAKE,
} from '../campPoints';

const CampStyleValueSchema = z.number().finite().min(-10).max(10);

export const CampProfileSchema = z.object({
  name: z.string().trim().min(CAMP_NAME_MIN_LENGTH).max(CAMP_NAME_MAX_LENGTH),
  archetype: z.enum(['mat', 'tae', 'khao', 'fimeu']),
  aggression: CampStyleValueSchema,
  caution: CampStyleValueSchema,
  trickiness: CampStyleValueSchema,
});
export type CampProfilePayload = z.infer<typeof CampProfileSchema>;

export const CampBoutRequestSchema = z.object({
  opponentLevel: z.number().int().min(1).max(12),
});
export type CampBoutRequestPayload = z.infer<typeof CampBoutRequestSchema>;

export const CampSpecializationRequestSchema = z.object({
  specialization: z.enum(['opening', 'endgame', 'tactics']).nullable(),
});
export type CampSpecializationRequestPayload = z.infer<typeof CampSpecializationRequestSchema>;

export const CampFixtureBackSchema = z.object({
  stake: z.number().int().min(CAMP_FIXTURE_MIN_STAKE).max(CAMP_FIXTURE_MAX_STAKE),
});
export type CampFixtureBackPayload = z.infer<typeof CampFixtureBackSchema>;
