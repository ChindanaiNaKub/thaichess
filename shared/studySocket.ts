import { z } from 'zod';
import type { StudyChapter, StudyMemberRole, StudyMoveNode } from './study';
import { STUDY_LIMITS } from './study';
import { StudyIdSchema, StudyMoveNodeSchema } from './validation/study';

export interface StudyPresenceMember {
  userId: string;
  username: string;
  role: StudyMemberRole;
  isGuest: boolean;
}

export interface StudyChatMessage {
  id: string;
  userId: string;
  username: string;
  text: string;
  at: number;
}

export interface StudyJoinPayload {
  studyId: string;
}

export interface StudyLeavePayload {
  studyId: string;
}

export interface StudyJoinAck {
  ok: boolean;
  revision?: number;
  online?: StudyPresenceMember[];
  chat?: StudyChatMessage[];
  error?: 'not_found' | 'forbidden' | 'invalid';
}

export interface StudyChapterUpdatePayload {
  studyId: string;
  chapterId: string;
  tree: StudyMoveNode[];
  title?: string;
  hideMoves?: boolean;
  expectedRevision: number;
}

export type StudyChapterUpdateAck =
  | { ok: true; revision: number }
  | { ok: false; error: 'conflict' | 'forbidden' | 'invalid'; revision?: number };

export interface StudyUpdatedBroadcast {
  studyId: string;
  chapterId: string;
  chapter: StudyChapter;
  revision: number;
  actor: { userId: string; username: string };
}

export interface StudyPresenceBroadcast {
  studyId: string;
  online: StudyPresenceMember[];
}

export interface StudyChatSendPayload {
  studyId: string;
  text: string;
}

export type StudyChatSendAck =
  | { ok: true; message: StudyChatMessage }
  | { ok: false; error: 'forbidden' | 'rate_limited' | 'invalid' | 'not_found' };

export interface StudyChatMessageBroadcast {
  studyId: string;
  message: StudyChatMessage;
}

export const StudyJoinPayloadSchema = z.object({
  studyId: StudyIdSchema,
});

export const StudyLeavePayloadSchema = z.object({
  studyId: StudyIdSchema,
});

export const StudyChapterUpdatePayloadSchema = z.object({
  studyId: StudyIdSchema,
  chapterId: StudyIdSchema,
  tree: z.array(StudyMoveNodeSchema),
  title: z.string().trim().min(1).max(STUDY_LIMITS.chapterTitleMax).optional(),
  hideMoves: z.boolean().optional(),
  expectedRevision: z.number().int().min(1),
});

export const StudyChatSendPayloadSchema = z.object({
  studyId: StudyIdSchema,
  text: z
    .string()
    .trim()
    .min(1)
    .max(STUDY_LIMITS.chatMessageMax)
    .refine((value) => !/[\u0000-\u001f\u007f]/.test(value), {
      message: 'Chat message contains control characters.',
    }),
});
