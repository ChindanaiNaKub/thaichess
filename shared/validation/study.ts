import { z } from 'zod';
import { PieceColorSchema, PositionSchema } from './types';
import {
  STUDY_ANNOTATION_COLORS,
  STUDY_CHAPTER_SOURCES,
  STUDY_LIMITS,
  STUDY_MEMBER_ROLES,
  STUDY_NAG_OPTIONS,
  STUDY_VISIBILITIES,
  byteLength,
  getInitialStudyPosition,
  validateStudyChapterPosition,
  validateStudyTree,
  type StudyAnnotationColor,
  type StudyArrow,
  type StudyChapterSource,
  type StudyMemberRole,
  type StudyMoveNode,
  type StudySquare,
  type StudyVisibility,
} from '../study';

export const StudyVisibilitySchema = z.enum(STUDY_VISIBILITIES as unknown as [StudyVisibility, ...StudyVisibility[]]);
export const StudyMemberRoleSchema = z.enum(STUDY_MEMBER_ROLES as unknown as [StudyMemberRole, ...StudyMemberRole[]]);
export const StudyChapterSourceSchema = z.enum(STUDY_CHAPTER_SOURCES as unknown as [StudyChapterSource, ...StudyChapterSource[]]);
export const StudyAnnotationColorSchema = z.enum(STUDY_ANNOTATION_COLORS as unknown as [StudyAnnotationColor, ...StudyAnnotationColor[]]);
export const StudyNagSchema = z.enum(STUDY_NAG_OPTIONS as unknown as [string, ...string[]]);

export const StudyIdSchema = z.string().trim().min(1).max(64);

export const StudyArrowSchema = z.object({
  from: PositionSchema,
  to: PositionSchema,
  color: StudyAnnotationColorSchema,
}) satisfies z.ZodType<StudyArrow>;

export const StudySquareSchema = z.object({
  square: PositionSchema,
  color: StudyAnnotationColorSchema,
}) satisfies z.ZodType<StudySquare>;

export const StudyMoveNodeSchema: z.ZodType<StudyMoveNode> = z.lazy(() => z.object({
  id: z.string().trim().min(1).max(64),
  from: PositionSchema,
  to: PositionSchema,
  san: z.string().trim().min(1).max(32),
  nags: z.array(StudyNagSchema).max(STUDY_LIMITS.nagsMax).optional(),
  comment: z.string().max(STUDY_LIMITS.commentMax).optional(),
  arrows: z.array(StudyArrowSchema).max(STUDY_LIMITS.arrowsMax).optional(),
  circles: z.array(StudySquareSchema).max(STUDY_LIMITS.circlesMax).optional(),
  children: z.array(StudyMoveNodeSchema),
}));

const STUDY_TREE_MAX_JSON_BYTES = STUDY_LIMITS.chapterJsonMaxBytes;

export const StudyTreeSchema = z.array(StudyMoveNodeSchema).superRefine((tree, ctx) => {
  const serialized = JSON.stringify(tree);
  if (byteLength(serialized) > STUDY_TREE_MAX_JSON_BYTES) {
    ctx.addIssue({
      code: 'custom',
      message: `Chapter move tree exceeds ${STUDY_TREE_MAX_JSON_BYTES} bytes.`,
    });
  }
});

export const StudyTagsSchema = z
  .record(z.string().trim().min(1).max(STUDY_LIMITS.tagKeyMax), z.string().max(STUDY_LIMITS.tagValueMax))
  .refine((tags) => Object.keys(tags).length <= STUDY_LIMITS.tagsMax, {
    message: `A chapter can have at most ${STUDY_LIMITS.tagsMax} tags.`,
  });

export const StudyTopicsSchema = z
  .array(z.string().trim().min(1).max(STUDY_LIMITS.topicMax))
  .max(STUDY_LIMITS.topicsMax);

const DEFAULT_POSITION = getInitialStudyPosition();

function withChapterPositionValidation<T extends {
  position?: string;
  counting?: string | null;
  tree?: StudyMoveNode[];
}>(schema: z.ZodType<T>, requirePosition: boolean) {
  return schema.superRefine((chapter, ctx) => {
    const position = chapter.position ?? DEFAULT_POSITION.position;
    const counting = chapter.counting ?? DEFAULT_POSITION.counting;
    if (requirePosition || chapter.position !== undefined) {
      const positionErrors = validateStudyChapterPosition(position, counting);
      for (const message of positionErrors) {
        ctx.addIssue({ code: 'custom', path: ['position'], message });
      }
      if (positionErrors.length > 0) return;
      const tree = chapter.tree ?? [];
      const treeResult = validateStudyTree(position, counting, tree);
      if (!treeResult.valid) {
        for (const message of treeResult.errors.slice(0, 10)) {
          ctx.addIssue({ code: 'custom', path: ['tree'], message });
        }
      }
    }
  });
}

export const StudyChapterCreateSchema = withChapterPositionValidation(
  z.object({
    title: z.string().trim().min(1).max(STUDY_LIMITS.chapterTitleMax).default('Chapter 1'),
    source: StudyChapterSourceSchema.default('init'),
    position: z.string().trim().min(1).max(2048).optional(),
    counting: z.string().max(4096).nullable().optional(),
    orientation: PieceColorSchema.default('white'),
    tags: StudyTagsSchema.default({}),
    tree: StudyTreeSchema.default([]),
    hideMoves: z.boolean().default(false),
    afterChapterId: StudyIdSchema.optional(),
  }),
  false,
);

export const StudyChapterUpdateSchema = withChapterPositionValidation(
  z.object({
    title: z.string().trim().min(1).max(STUDY_LIMITS.chapterTitleMax).optional(),
    position: z.string().trim().min(1).max(2048).optional(),
    counting: z.string().max(4096).nullable().optional(),
    orientation: PieceColorSchema.optional(),
    tags: StudyTagsSchema.optional(),
    tree: StudyTreeSchema.optional(),
    hideMoves: z.boolean().optional(),
    expectedRevision: z.number().int().min(1).optional(),
  }),
  false,
);

export const StudyCreateSchema = z.object({
  name: z.string().trim().min(1).max(STUDY_LIMITS.nameMax),
  description: z.string().max(STUDY_LIMITS.descriptionMax).default(''),
  visibility: StudyVisibilitySchema.default('private'),
  topics: StudyTopicsSchema.default([]),
  chapter: StudyChapterCreateSchema.optional(),
});

export const StudyUpdateSchema = z.object({
  name: z.string().trim().min(1).max(STUDY_LIMITS.nameMax).optional(),
  description: z.string().max(STUDY_LIMITS.descriptionMax).optional(),
  visibility: StudyVisibilitySchema.optional(),
  topics: StudyTopicsSchema.optional(),
  orientation: PieceColorSchema.optional(),
  expectedRevision: z.number().int().min(1),
});

export const StudyMemberSchema = z.object({
  usernameOrUserId: z.string().trim().min(1).max(80),
  role: z.enum(['contributor', 'reader']),
});

export const StudyPgnImportSchema = z.object({
  pgn: z
    .string()
    .min(1)
    .max(STUDY_LIMITS.pgnMaxBytes)
    .refine((value) => byteLength(value) <= STUDY_LIMITS.pgnMaxBytes, {
      message: `PGN exceeds ${STUDY_LIMITS.pgnMaxBytes} bytes.`,
    }),
  replace: z.boolean().optional(),
  afterChapterId: StudyIdSchema.optional(),
});

export const StudyListQuerySchema = z.object({
  q: z
    .string()
    .trim()
    .max(100)
    .refine((value) => value.length === 0 || value.length >= STUDY_LIMITS.searchQueryMin, {
      message: `Search query must be at least ${STUDY_LIMITS.searchQueryMin} characters.`,
    })
    .optional(),
  hot: z
    .union([z.literal('1'), z.literal('true'), z.literal('0'), z.literal('false'), z.boolean()])
    .optional(),
  author: z.string().trim().min(1).max(64).optional(),
  limit: z.coerce.number().int().min(1).max(STUDY_LIMITS.listLimitMax).default(STUDY_LIMITS.listLimitDefault),
  offset: z.coerce.number().int().min(0).max(100000).default(0),
});

export const StudyReorderSchema = z.object({
  chapterIds: z.array(StudyIdSchema).min(1).max(STUDY_LIMITS.chaptersMax),
});

export type StudyVisibilityInput = z.infer<typeof StudyVisibilitySchema>;
export type StudyCreateInput = z.infer<typeof StudyCreateSchema>;
export type StudyUpdateInput = z.infer<typeof StudyUpdateSchema>;
export type StudyChapterCreateInput = z.infer<typeof StudyChapterCreateSchema>;
export type StudyChapterUpdateInput = z.infer<typeof StudyChapterUpdateSchema>;
export type StudyMemberInput = z.infer<typeof StudyMemberSchema>;
export type StudyPgnImportInput = z.infer<typeof StudyPgnImportSchema>;
export type StudyListQuery = z.infer<typeof StudyListQuerySchema>;
export type StudyReorderInput = z.infer<typeof StudyReorderSchema>;
