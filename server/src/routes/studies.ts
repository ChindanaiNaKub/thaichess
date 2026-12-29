import { Router, type Request, type RequestHandler, type Response } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { getAuthenticatedUser } from '../auth';
import {
  addStudyMember,
  createStudy,
  createStudyChapter,
  deleteStudy,
  deleteStudyChapter,
  getStudyById,
  getStudyChapter,
  getStudyDetails,
  getStudyMemberRole,
  getUserById,
  getUserByUsername,
  importStudyChapters,
  likeStudy,
  listPublicStudies,
  listStudiesForMember,
  listStudyChapters,
  listStudyMembers,
  removeStudyMember,
  reorderStudyChapters,
  unlikeStudy,
  updateStudyChapter,
  updateStudyMeta,
  incrementStudyViews,
} from '../database';
import {
  getCachedPublicStudies,
  invalidatePublicStudiesCache,
  PUBLIC_STUDIES_CACHE_CONTROL,
  setCachedPublicStudies,
} from '../publicStudiesCache';
import type { AuthUser } from '../database';
import {
  StudyChapterCreateSchema,
  StudyChapterUpdateSchema,
  StudyCreateSchema,
  StudyListQuerySchema,
  StudyMemberSchema,
  StudyPgnImportSchema,
  StudyReorderSchema,
  StudyUpdateSchema,
} from '../../../shared/validation';
import { parseStudyPgn, serializeStudyPgn } from '../../../shared/studyPgn';
import {
  canEditStudy,
  canReadStudy,
  getInitialStudyPosition,
  validateStudyChapterPosition,
  validateStudyTree,
  type StudyChapterInput,
  type StudyMemberRole,
} from '../../../shared/study';
import { requireUser } from './authGuards';
import { asyncRoute } from './asyncRoute';

export interface StudiesRouterDeps {
  requireTrustedWriteOriginMiddleware: RequestHandler;
}

interface WriteLimiter {
  consume(key: string): boolean;
}

function createWriteLimiter(max: number, windowMs: number): WriteLimiter {
  const buckets = new Map<string, { count: number; resetAt: number }>();
  return {
    consume(key: string) {
      const now = Date.now();
      const existing = buckets.get(key);
      if (!existing || now >= existing.resetAt) {
        buckets.set(key, { count: 1, resetAt: now + windowMs });
        return true;
      }
      if (existing.count >= max) {
        return false;
      }
      existing.count += 1;
      return true;
    },
  };
}

function firstIssueMessage(error: z.ZodError): string {
  const issue = error.issues[0];
  return issue?.message ?? 'Invalid request.';
}

function badRequest(res: Response, error: z.ZodError) {
  res.status(400).json({ error: firstIssueMessage(error) });
}

function slugifyStudyName(name: string, fallbackId: string): string {
  const ascii = name
    .normalize('NFKD')
    .replace(/[^\x20-\x7E]/g, '')
    .replace(/[^A-Za-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase()
    .slice(0, 60)
    .replace(/-+$/g, '');
  return ascii || `study-${fallbackId}`;
}

interface Caller {
  id: string;
  username: string;
}

async function getCaller(req: Request): Promise<Caller | null> {
  const user: AuthUser | null = await getAuthenticatedUser(req);
  if (!user) return null;
  return {
    id: user.id,
    username: user.username ?? user.name ?? 'player',
  };
}

async function resolveActor(req: Request, res: Response): Promise<Caller | null> {
  const user = await requireUser(req, res);
  if (!user) return null;
  return { id: user.id, username: user.username ?? user.name ?? 'player' };
}

async function getAccess(
  req: Request,
  studyId: string,
): Promise<{
  caller: Caller | null;
  role: StudyMemberRole | null;
  visibility: 'public' | 'unlisted' | 'private';
} | null> {
  const caller = await getCaller(req);
  const study = await getStudyById(studyId);
  if (!study) return null;
  const role = await getStudyMemberRole(studyId, caller?.id ?? null);
  return { caller, role, visibility: study.visibility };
}

export function createStudiesRouter(deps: StudiesRouterDeps): Router {
  const { requireTrustedWriteOriginMiddleware } = deps;
  const router = Router();
  const writeLimiter = createWriteLimiter(30, 60 * 1000);

  const listLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many study requests, please try again later.' },
  });

  const pgnLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many study PGN requests, please try again later.' },
  });

  const enforceWriteLimit = (caller: Caller, res: Response): boolean => {
    if (!writeLimiter.consume(caller.id)) {
      res.status(429).json({ error: 'Too many study edits, please slow down.' });
      return false;
    }
    return true;
  };

  router.get('/api/studies', listLimiter, asyncRoute(async (req, res) => {
    const parsed = StudyListQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      badRequest(res, parsed.error);
      return;
    }
    const { q, hot, author, limit, offset } = parsed.data;
    const hotFlag = hot === '1' || hot === 'true' || hot === true;

    if (author === 'me') {
      const caller = await getCaller(req);
      if (!caller) {
        res.status(401).json({ error: 'Authentication required.' });
        return;
      }
      const result = await listStudiesForMember(caller.id, limit, offset);
      res.json(result);
      return;
    }

    const listParams = {
      query: q,
      hot: hotFlag,
      authorId: author && author !== 'me' ? author : undefined,
      limit,
      offset,
    };
    const cached = getCachedPublicStudies(listParams);
    if (cached) {
      res.setHeader('Cache-Control', PUBLIC_STUDIES_CACHE_CONTROL);
      res.json(cached);
      return;
    }

    const result = await listPublicStudies(listParams);
    setCachedPublicStudies(listParams, result);
    res.setHeader('Cache-Control', PUBLIC_STUDIES_CACHE_CONTROL);
    res.json(result);
  }));

  router.get('/api/studies/:id', asyncRoute(async (req, res) => {
    const studyId = req.params.id;
    const caller = await getCaller(req);
    const details = await getStudyDetails(studyId, caller?.id ?? null);
    if (!details || !canReadStudy(details.visibility, details.callerRole)) {
      res.status(404).json({ error: 'Study not found or private.' });
      return;
    }
    if (details.visibility === 'public' && details.callerRole !== 'owner') {
      await incrementStudyViews(studyId);
      details.viewsCount += 1;
    }
    res.json(details);
  }));

  router.post('/api/studies', requireTrustedWriteOriginMiddleware, asyncRoute(async (req, res) => {
    const caller = await resolveActor(req, res);
    if (!caller) return;
    if (!enforceWriteLimit(caller, res)) return;

    const parsed = StudyCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      badRequest(res, parsed.error);
      return;
    }
    const payload = parsed.data;
    const defaults = getInitialStudyPosition();
    const chapterInput = payload.chapter;
    const initialChapter: StudyChapterInput = {
      title: chapterInput?.title ?? 'Chapter 1',
      source: chapterInput?.source ?? 'init',
      position: chapterInput?.position ?? defaults.position,
      counting: chapterInput?.counting ?? defaults.counting,
      orientation: chapterInput?.orientation ?? 'white',
      tags: chapterInput?.tags ?? {},
      tree: chapterInput?.tree ?? [],
      hideMoves: chapterInput?.hideMoves ?? false,
    };

    const positionErrors = validateStudyChapterPosition(initialChapter.position, initialChapter.counting);
    const treeResult = validateStudyTree(initialChapter.position, initialChapter.counting, initialChapter.tree);
    const errors = [...positionErrors, ...treeResult.errors];
    if (errors.length > 0) {
      res.status(400).json({ error: errors[0], errors });
      return;
    }

    const created = await createStudy({
      ownerUserId: caller.id,
      name: payload.name,
      description: payload.description,
      visibility: payload.visibility,
      topics: payload.topics,
      initialChapter,
    });
    invalidatePublicStudiesCache();
    const details = await getStudyDetails(created.id, caller.id);
    res.status(201).json(details);
  }));

  router.patch('/api/studies/:id', requireTrustedWriteOriginMiddleware, asyncRoute(async (req, res) => {
    const caller = await resolveActor(req, res);
    if (!caller) return;
    if (!enforceWriteLimit(caller, res)) return;

    const parsed = StudyUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      badRequest(res, parsed.error);
      return;
    }
    const access = await getAccess(req, req.params.id);
    if (!access || !canReadStudy(access.visibility, access.role)) {
      res.status(404).json({ error: 'Study not found or private.' });
      return;
    }
    if (!canEditStudy(access.role)) {
      res.status(403).json({ error: 'You do not have permission to edit this study.' });
      return;
    }
    if (parsed.data.visibility !== undefined && access.role !== 'owner') {
      res.status(403).json({ error: 'Only the study owner can change visibility.' });
      return;
    }

    const result = await updateStudyMeta(
      req.params.id,
      {
        name: parsed.data.name,
        description: parsed.data.description,
        visibility: parsed.data.visibility,
        topics: parsed.data.topics,
        orientation: parsed.data.orientation,
      },
      parsed.data.expectedRevision,
    );
    if (result.status === 'not_found') {
      res.status(404).json({ error: 'Study not found.' });
      return;
    }
    if (result.status === 'conflict') {
      res.status(409).json({ error: 'Study was updated by someone else.', revision: result.revision });
      return;
    }
    invalidatePublicStudiesCache();
    const details = await getStudyDetails(req.params.id, caller.id);
    res.json(details);
  }));

  router.delete('/api/studies/:id', requireTrustedWriteOriginMiddleware, asyncRoute(async (req, res) => {
    const caller = await resolveActor(req, res);
    if (!caller) return;
    if (!enforceWriteLimit(caller, res)) return;

    const access = await getAccess(req, req.params.id);
    if (!access || !canReadStudy(access.visibility, access.role)) {
      res.status(404).json({ error: 'Study not found or private.' });
      return;
    }
    if (access.role !== 'owner') {
      res.status(403).json({ error: 'Only the study owner can delete this study.' });
      return;
    }
    await deleteStudy(req.params.id);
    invalidatePublicStudiesCache();
    res.status(204).end();
  }));

  router.post('/api/studies/:id/chapters', requireTrustedWriteOriginMiddleware, asyncRoute(async (req, res) => {
    const caller = await resolveActor(req, res);
    if (!caller) return;
    if (!enforceWriteLimit(caller, res)) return;

    const parsed = StudyChapterCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      badRequest(res, parsed.error);
      return;
    }
    const access = await getAccess(req, req.params.id);
    if (!access || !canReadStudy(access.visibility, access.role)) {
      res.status(404).json({ error: 'Study not found or private.' });
      return;
    }
    if (!canEditStudy(access.role)) {
      res.status(403).json({ error: 'You do not have permission to edit this study.' });
      return;
    }

    const defaults = getInitialStudyPosition();
    const data = parsed.data;
    const chapter: StudyChapterInput = {
      title: data.title,
      source: data.source,
      position: data.position ?? defaults.position,
      counting: data.counting ?? defaults.counting,
      orientation: data.orientation,
      tags: data.tags,
      tree: data.tree,
      hideMoves: data.hideMoves,
    };
    const errors = [
      ...validateStudyChapterPosition(chapter.position, chapter.counting),
      ...validateStudyTree(chapter.position, chapter.counting, chapter.tree).errors,
    ];
    if (errors.length > 0) {
      res.status(400).json({ error: errors[0], errors });
      return;
    }

    const result = await createStudyChapter(req.params.id, chapter, { afterChapterId: data.afterChapterId });
    if (result.status === 'not_found') {
      res.status(404).json({ error: 'Study or chapter not found.' });
      return;
    }
    if (result.status === 'limit') {
      res.status(400).json({ error: 'A study can have at most 100 chapters.' });
      return;
    }
    invalidatePublicStudiesCache();
    res.status(201).json({ chapter: result.chapter, revision: result.revision });
  }));

  router.post('/api/studies/:id/chapters/reorder', requireTrustedWriteOriginMiddleware, asyncRoute(async (req, res) => {
    const caller = await resolveActor(req, res);
    if (!caller) return;
    if (!enforceWriteLimit(caller, res)) return;

    const parsed = StudyReorderSchema.safeParse(req.body);
    if (!parsed.success) {
      badRequest(res, parsed.error);
      return;
    }
    const access = await getAccess(req, req.params.id);
    if (!access || !canReadStudy(access.visibility, access.role)) {
      res.status(404).json({ error: 'Study not found or private.' });
      return;
    }
    if (!canEditStudy(access.role)) {
      res.status(403).json({ error: 'You do not have permission to edit this study.' });
      return;
    }
    const result = await reorderStudyChapters(req.params.id, parsed.data.chapterIds);
    if (result.status === 'not_found') {
      res.status(404).json({ error: 'Study not found.' });
      return;
    }
    if (result.status === 'invalid_order') {
      res.status(400).json({ error: 'Chapter order must include every chapter exactly once.' });
      return;
    }
    invalidatePublicStudiesCache();
    res.json({ revision: result.revision });
  }));

  router.patch('/api/studies/:id/chapters/:chapterId', requireTrustedWriteOriginMiddleware, asyncRoute(async (req, res) => {
    const caller = await resolveActor(req, res);
    if (!caller) return;
    if (!enforceWriteLimit(caller, res)) return;

    const parsed = StudyChapterUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      badRequest(res, parsed.error);
      return;
    }
    const access = await getAccess(req, req.params.id);
    if (!access || !canReadStudy(access.visibility, access.role)) {
      res.status(404).json({ error: 'Study not found or private.' });
      return;
    }
    if (!canEditStudy(access.role)) {
      res.status(403).json({ error: 'You do not have permission to edit this study.' });
      return;
    }

    const existing = await getStudyChapter(req.params.id, req.params.chapterId);
    if (!existing) {
      res.status(404).json({ error: 'Chapter not found.' });
      return;
    }
    const data = parsed.data;
    const position = data.position ?? existing.position;
    const counting = data.counting !== undefined ? data.counting : existing.counting;
    const tree = data.tree ?? existing.tree;
    if (data.position !== undefined || data.counting !== undefined || data.tree !== undefined) {
      const errors = [
        ...validateStudyChapterPosition(position, counting),
        ...validateStudyTree(position, counting, tree).errors,
      ];
      if (errors.length > 0) {
        res.status(400).json({ error: errors[0], errors });
        return;
      }
    }

    const result = await updateStudyChapter(
      req.params.id,
      req.params.chapterId,
      {
        title: data.title,
        position: data.position,
        counting: data.counting,
        orientation: data.orientation,
        tags: data.tags,
        tree: data.tree,
        hideMoves: data.hideMoves,
      },
      data.expectedRevision,
    );
    if (result.status === 'not_found') {
      res.status(404).json({ error: 'Chapter not found.' });
      return;
    }
    if (result.status === 'conflict') {
      res.status(409).json({ error: 'Study was updated by someone else.', revision: result.revision });
      return;
    }
    invalidatePublicStudiesCache();
    res.json({ chapter: result.chapter, revision: result.revision });
  }));

  router.delete('/api/studies/:id/chapters/:chapterId', requireTrustedWriteOriginMiddleware, asyncRoute(async (req, res) => {
    const caller = await resolveActor(req, res);
    if (!caller) return;
    if (!enforceWriteLimit(caller, res)) return;

    const access = await getAccess(req, req.params.id);
    if (!access || !canReadStudy(access.visibility, access.role)) {
      res.status(404).json({ error: 'Study not found or private.' });
      return;
    }
    if (!canEditStudy(access.role)) {
      res.status(403).json({ error: 'You do not have permission to edit this study.' });
      return;
    }
    const result = await deleteStudyChapter(req.params.id, req.params.chapterId);
    if (result.status === 'not_found') {
      res.status(404).json({ error: 'Chapter not found.' });
      return;
    }
    if (result.status === 'last_chapter') {
      res.status(400).json({ error: 'A study must keep at least one chapter.' });
      return;
    }
    invalidatePublicStudiesCache();
    res.json({ revision: result.revision });
  }));

  router.post('/api/studies/:id/pgn', pgnLimiter, requireTrustedWriteOriginMiddleware, asyncRoute(async (req, res) => {
    const caller = await resolveActor(req, res);
    if (!caller) return;
    if (!enforceWriteLimit(caller, res)) return;

    const parsed = StudyPgnImportSchema.safeParse(req.body);
    if (!parsed.success) {
      badRequest(res, parsed.error);
      return;
    }
    const access = await getAccess(req, req.params.id);
    if (!access || !canReadStudy(access.visibility, access.role)) {
      res.status(404).json({ error: 'Study not found or private.' });
      return;
    }
    if (!canEditStudy(access.role)) {
      res.status(403).json({ error: 'You do not have permission to edit this study.' });
      return;
    }

    const result = parseStudyPgn(parsed.data.pgn);
    if (result.errors.length > 0) {
      res.status(400).json({
        error: result.errors[0].message,
        errors: result.errors,
      });
      return;
    }

    const chapters: StudyChapterInput[] = [];
    const errors: string[] = [];
    for (const chapter of result.chapters) {
      const positionErrors = validateStudyChapterPosition(chapter.position, chapter.counting);
      const treeResult = validateStudyTree(chapter.position, chapter.counting, chapter.tree);
      errors.push(...positionErrors, ...treeResult.errors);
      chapters.push({
        title: chapter.title,
        source: chapter.source,
        position: chapter.position,
        counting: chapter.counting,
        orientation: chapter.orientation,
        tags: chapter.tags,
        tree: chapter.tree,
        hideMoves: chapter.hideMoves ?? false,
      });
    }
    if (errors.length > 0) {
      res.status(400).json({ error: errors[0], errors });
      return;
    }

    const importResult = await importStudyChapters(req.params.id, chapters, { replace: parsed.data.replace });
    if (importResult.status === 'not_found') {
      res.status(404).json({ error: 'Study not found.' });
      return;
    }
    if (importResult.status === 'limit') {
      res.status(400).json({ error: 'A study can have at most 100 chapters.' });
      return;
    }
    invalidatePublicStudiesCache();
    res.status(201).json({
      revision: importResult.revision,
      chapters: await listStudyChapters(req.params.id),
    });
  }));

  router.get('/api/studies/:id/pgn', pgnLimiter, asyncRoute(async (req, res) => {
    const studyId = req.params.id;
    const caller = await getCaller(req);
    const details = await getStudyDetails(studyId, caller?.id ?? null);
    if (!details || !canReadStudy(details.visibility, details.callerRole)) {
      res.status(404).json({ error: 'Study not found or private.' });
      return;
    }

    const chapterId = typeof req.query.chapterId === 'string' ? req.query.chapterId : undefined;
    const chapters = chapterId
      ? details.chapters.filter((chapter) => chapter.id === chapterId)
      : details.chapters;
    if (chapters.length === 0) {
      res.status(404).json({ error: 'Chapter not found.' });
      return;
    }

    const pgn = serializeStudyPgn({ id: details.id, name: details.name }, chapters);
    const filename = `${slugifyStudyName(details.name, details.id)}.pgn`;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(pgn);
  }));

  router.post('/api/studies/:id/like', requireTrustedWriteOriginMiddleware, asyncRoute(async (req, res) => {
    const caller = await resolveActor(req, res);
    if (!caller) return;
    if (!enforceWriteLimit(caller, res)) return;
    const access = await getAccess(req, req.params.id);
    if (!access || !canReadStudy(access.visibility, access.role)) {
      res.status(404).json({ error: 'Study not found or private.' });
      return;
    }
    const result = await likeStudy(req.params.id, caller.id);
    if (!result) {
      res.status(404).json({ error: 'Study not found.' });
      return;
    }
    invalidatePublicStudiesCache();
    res.json(result);
  }));

  router.delete('/api/studies/:id/like', requireTrustedWriteOriginMiddleware, asyncRoute(async (req, res) => {
    const caller = await resolveActor(req, res);
    if (!caller) return;
    if (!enforceWriteLimit(caller, res)) return;
    const access = await getAccess(req, req.params.id);
    if (!access || !canReadStudy(access.visibility, access.role)) {
      res.status(404).json({ error: 'Study not found or private.' });
      return;
    }
    const result = await unlikeStudy(req.params.id, caller.id);
    if (!result) {
      res.status(404).json({ error: 'Study not found.' });
      return;
    }
    invalidatePublicStudiesCache();
    res.json(result);
  }));

  router.get('/api/studies/:id/members', asyncRoute(async (req, res) => {
    const access = await getAccess(req, req.params.id);
    if (!access || !canReadStudy(access.visibility, access.role)) {
      res.status(404).json({ error: 'Study not found or private.' });
      return;
    }
    res.json({ members: await listStudyMembers(req.params.id) });
  }));

  router.post('/api/studies/:id/members', requireTrustedWriteOriginMiddleware, asyncRoute(async (req, res) => {
    const caller = await resolveActor(req, res);
    if (!caller) return;
    if (!enforceWriteLimit(caller, res)) return;

    const parsed = StudyMemberSchema.safeParse(req.body);
    if (!parsed.success) {
      badRequest(res, parsed.error);
      return;
    }
    const access = await getAccess(req, req.params.id);
    if (!access || !canReadStudy(access.visibility, access.role)) {
      res.status(404).json({ error: 'Study not found or private.' });
      return;
    }
    if (access.role !== 'owner') {
      res.status(403).json({ error: 'Only the study owner can manage members.' });
      return;
    }

    const target = (await getUserById(parsed.data.usernameOrUserId))
      ?? (await getUserByUsername(parsed.data.usernameOrUserId));
    if (!target) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    if (target.id === caller.id) {
      res.status(400).json({ error: 'The study owner already has full access.' });
      return;
    }

    const result = await addStudyMember(req.params.id, target.id, parsed.data.role);
    if (result.status === 'not_found') {
      res.status(404).json({ error: 'Study not found.' });
      return;
    }
    if (result.status === 'owner') {
      res.status(400).json({ error: 'The study owner role cannot be changed.' });
      return;
    }
    if (result.status === 'limit') {
      res.status(400).json({ error: 'A study can have at most 30 members.' });
      return;
    }
    invalidatePublicStudiesCache();
    res.status(201).json({ members: await listStudyMembers(req.params.id), revision: result.revision });
  }));

  router.delete('/api/studies/:id/members/:userId', requireTrustedWriteOriginMiddleware, asyncRoute(async (req, res) => {
    const caller = await resolveActor(req, res);
    if (!caller) return;
    if (!enforceWriteLimit(caller, res)) return;

    const access = await getAccess(req, req.params.id);
    if (!access || !canReadStudy(access.visibility, access.role)) {
      res.status(404).json({ error: 'Study not found or private.' });
      return;
    }
    if (access.role !== 'owner') {
      res.status(403).json({ error: 'Only the study owner can manage members.' });
      return;
    }
    const targetId = req.params.userId;
    const targetStudy = await getStudyById(req.params.id);
    if (targetStudy && targetStudy.ownerId === targetId) {
      res.status(400).json({ error: 'The study owner cannot be removed.' });
      return;
    }
    const result = await removeStudyMember(req.params.id, targetId);
    if (result.status === 'not_found') {
      res.status(404).json({ error: 'Member not found.' });
      return;
    }
    if (result.status === 'owner') {
      res.status(400).json({ error: 'The study owner cannot be removed.' });
      return;
    }
    invalidatePublicStudiesCache();
    res.json({ members: await listStudyMembers(req.params.id), revision: result.revision });
  }));

  return router;
}
