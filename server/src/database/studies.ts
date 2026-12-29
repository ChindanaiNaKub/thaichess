import type { Row } from '@libsql/client';
import { db, withDatabaseWriteLock } from './connection';
import { createStudyId } from '../../../shared/study';
import type {
  StudyChapter,
  StudyChapterInput,
  StudyDetails,
  StudyMember,
  StudyMemberRole,
  StudyMoveNode,
  StudySummary,
  StudyVisibility,
} from '../../../shared/study';

const OWNER_USERNAME_SQL = "COALESCE(NULLIF(TRIM(u.username), ''), NULLIF(TRIM(u.name), ''), 'player')";

function nowSeconds(): number {
  return Math.floor(Date.now() / 1000);
}

function parseJson<T>(value: unknown, fallback: T): T {
  if (typeof value !== 'string' || value.length === 0) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function nullableString(value: unknown): string | null {
  return value === null || value === undefined ? null : String(value);
}

function rowToChapter(row: Row): StudyChapter {
  return {
    id: String(row.id),
    studyId: String(row.study_id),
    title: String(row.title),
    source: String(row.source) as StudyChapter['source'],
    position: String(row.position),
    counting: nullableString(row.counting),
    orientation: String(row.orientation) === 'black' ? 'black' : 'white',
    tags: parseJson<Record<string, string>>(row.tags, {}),
    tree: parseJson<StudyMoveNode[]>(row.tree_json, []),
    hideMoves: Number(row.hide_moves ?? 0) === 1,
    orderIndex: Number(row.order_index ?? 0),
  };
}

interface StudyRow {
  id: string;
  ownerUserId: string;
  ownerUsername: string;
  name: string;
  description: string;
  visibility: StudyVisibility;
  topics: string[];
  revision: number;
  likesCount: number;
  viewsCount: number;
  createdAt: number;
  updatedAt: number;
}

function rowToStudyRow(row: Row): StudyRow {
  return {
    id: String(row.id),
    ownerUserId: String(row.owner_user_id),
    ownerUsername: String(row.owner_username ?? 'player'),
    name: String(row.name),
    description: String(row.description ?? ''),
    visibility: String(row.visibility) as StudyVisibility,
    topics: parseJson<string[]>(row.topics, []),
    revision: Number(row.revision ?? 1),
    likesCount: Number(row.likes_count ?? 0),
    viewsCount: Number(row.views_count ?? 0),
    createdAt: Number(row.created_at ?? 0),
    updatedAt: Number(row.updated_at ?? 0),
  };
}

const STUDY_SELECT = `
  SELECT s.*, ${OWNER_USERNAME_SQL} AS owner_username
  FROM studies s
  LEFT JOIN users u ON u.id = s.owner_user_id
`;

async function getStudyRow(id: string): Promise<StudyRow | null> {
  const result = await db.execute({
    sql: `${STUDY_SELECT} WHERE s.id = ? LIMIT 1`,
    args: [id],
  });
  const row = result.rows[0];
  return row ? rowToStudyRow(row) : null;
}

function sqlPlaceholders(count: number): string {
  return Array.from({ length: count }, () => '?').join(', ');
}

async function buildSummaries(rows: StudyRow[]): Promise<StudySummary[]> {
  if (rows.length === 0) return [];

  const ids = rows.map((row) => row.id);
  const placeholders = sqlPlaceholders(ids.length);

  const [chaptersResult, chapterCountResult, membersResult] = await Promise.all([
    db.execute({
      sql: `SELECT study_id, title, order_index FROM study_chapters WHERE study_id IN (${placeholders}) ORDER BY study_id ASC, order_index ASC`,
      args: ids,
    }),
    db.execute({
      sql: `SELECT study_id, COUNT(*) AS count FROM study_chapters WHERE study_id IN (${placeholders}) GROUP BY study_id`,
      args: ids,
    }),
    db.execute({
      sql: `
        SELECT m.study_id, ${OWNER_USERNAME_SQL} AS username, m.role, m.created_at
        FROM study_members m
        LEFT JOIN users u ON u.id = m.user_id
        WHERE m.study_id IN (${placeholders})
        ORDER BY m.study_id ASC, CASE m.role WHEN 'owner' THEN 0 WHEN 'contributor' THEN 1 ELSE 2 END, m.created_at ASC
      `,
      args: ids,
    }),
  ]);

  const previewChapters = new Map<string, string[]>();
  for (const item of chaptersResult.rows) {
    const studyId = String(item.study_id);
    const titles = previewChapters.get(studyId) ?? [];
    if (titles.length < 3) {
      titles.push(String(item.title));
      previewChapters.set(studyId, titles);
    }
  }

  const chapterCounts = new Map<string, number>();
  for (const item of chapterCountResult.rows) {
    chapterCounts.set(String(item.study_id), Number(item.count ?? 0));
  }

  const memberPreview = new Map<string, string[]>();
  for (const item of membersResult.rows) {
    const studyId = String(item.study_id);
    const names = memberPreview.get(studyId) ?? [];
    if (names.length < 6) {
      names.push(String(item.username));
      memberPreview.set(studyId, names);
    }
  }

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    ownerId: row.ownerUserId,
    ownerUsername: row.ownerUsername,
    visibility: row.visibility,
    likesCount: row.likesCount,
    viewsCount: row.viewsCount,
    chapterCount: chapterCounts.get(row.id) ?? 0,
    previewChapters: previewChapters.get(row.id) ?? [],
    memberPreview: memberPreview.get(row.id) ?? [],
    updatedAt: row.updatedAt,
    createdAt: row.createdAt,
  }));
}

async function buildSummary(row: StudyRow): Promise<StudySummary> {
  const [summary] = await buildSummaries([row]);
  if (!summary) {
    throw new Error(`Failed to build summary for study ${row.id}`);
  }
  return summary;
}

function escapeLikePattern(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/%/g, '\\%').replace(/_/g, '\\_');
}

export interface CreateStudyInput {
  ownerUserId: string;
  name: string;
  description: string;
  visibility: StudyVisibility;
  topics: string[];
  initialChapter: StudyChapterInput;
}

export async function createStudy(input: CreateStudyInput): Promise<{ id: string }> {
  return withDatabaseWriteLock(async () => {
    const id = createStudyId();
    const timestamp = nowSeconds();
    const transaction = await db.transaction('write');
    try {
      await transaction.execute({
        sql: `
          INSERT INTO studies (id, owner_user_id, name, description, visibility, topics, revision, likes_count, views_count, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, 1, 0, 0, ?, ?)
        `,
        args: [
          id,
          input.ownerUserId,
          input.name,
          input.description,
          input.visibility,
          JSON.stringify(input.topics),
          timestamp,
          timestamp,
        ],
      });
      await transaction.execute({
        sql: 'INSERT INTO study_members (study_id, user_id, role, created_at) VALUES (?, ?, ?, ?)',
        args: [id, input.ownerUserId, 'owner', timestamp],
      });
      await transaction.execute({
        sql: `
          INSERT INTO study_chapters (id, study_id, title, source, position, counting, orientation, tags, tree_json, hide_moves, order_index, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)
        `,
        args: [
          createStudyId(),
          id,
          input.initialChapter.title,
          input.initialChapter.source,
          input.initialChapter.position,
          input.initialChapter.counting,
          input.initialChapter.orientation,
          JSON.stringify(input.initialChapter.tags),
          JSON.stringify(input.initialChapter.tree),
          input.initialChapter.hideMoves ? 1 : 0,
          timestamp,
          timestamp,
        ],
      });
      await transaction.commit();
      return { id };
    } catch (error) {
      if (!transaction.closed) await transaction.rollback().catch(() => undefined);
      throw error;
    } finally {
      transaction.close();
    }
  });
}

export async function getStudyById(id: string): Promise<StudySummary | null> {
  const row = await getStudyRow(id);
  return row ? buildSummary(row) : null;
}

export async function getStudyDetails(id: string, callerUserId?: string | null): Promise<StudyDetails | null> {
  const row = await getStudyRow(id);
  if (!row) return null;

  const [summary, chapters, members, callerRole, liked] = await Promise.all([
    buildSummary(row),
    listStudyChapters(id),
    listStudyMembers(id),
    getStudyMemberRole(id, callerUserId ?? null),
    callerUserId ? hasStudyLike(id, callerUserId) : Promise.resolve(false),
  ]);

  return {
    ...summary,
    description: row.description,
    topics: row.topics,
    revision: row.revision,
    chapters,
    members,
    callerRole,
    liked,
  };
}

export async function getStudyRevision(id: string): Promise<number | null> {
  const result = await db.execute({
    sql: 'SELECT revision FROM studies WHERE id = ? LIMIT 1',
    args: [id],
  });
  const row = result.rows[0];
  return row ? Number(row.revision ?? 1) : null;
}

export interface ListStudiesParams {
  query?: string;
  hot?: boolean;
  authorId?: string;
  limit?: number;
  offset?: number;
}

export async function listPublicStudies(params: ListStudiesParams = {}): Promise<{ items: StudySummary[]; total: number }> {
  const limit = params.limit ?? 20;
  const offset = params.offset ?? 0;
  const where: string[] = ["s.visibility = 'public'"];
  const args: Array<string | number> = [];

  if (params.authorId) {
    where.push('s.owner_user_id = ?');
    args.push(params.authorId);
  }

  if (params.query && params.query.trim().length > 0) {
    const pattern = `%${escapeLikePattern(params.query.trim().toLowerCase())}%`;
    where.push(`(LOWER(s.name) LIKE ? ESCAPE '\\' OR LOWER(${OWNER_USERNAME_SQL}) LIKE ? ESCAPE '\\')`);
    args.push(pattern, pattern);
  }

  const whereSql = where.join(' AND ');
  const orderArgs: Array<string | number> = [];
  let orderSql = 's.updated_at DESC';
  if (params.hot) {
    const cutoff = nowSeconds() - 30 * 24 * 60 * 60;
    orderSql = 'CASE WHEN s.updated_at >= ? THEN s.likes_count ELSE -1 END DESC, s.updated_at DESC';
    orderArgs.push(cutoff);
  }

  const [countResult, rowsResult] = await Promise.all([
    db.execute({
      sql: `SELECT COUNT(*) AS total FROM studies s LEFT JOIN users u ON u.id = s.owner_user_id WHERE ${whereSql}`,
      args,
    }),
    db.execute({
      sql: `${STUDY_SELECT} WHERE ${whereSql} ORDER BY ${orderSql} LIMIT ? OFFSET ?`,
      args: [...args, ...orderArgs, limit, offset],
    }),
  ]);

  const items = await buildSummaries(rowsResult.rows.map((row) => rowToStudyRow(row)));
  return { items, total: Number(countResult.rows[0]?.total ?? 0) };
}

export async function listStudiesForMember(userId: string, limit = 50, offset = 0): Promise<{ items: StudySummary[]; total: number }> {
  const whereSql = `(
    s.owner_user_id = ?
    OR EXISTS (SELECT 1 FROM study_members m WHERE m.study_id = s.id AND m.user_id = ?)
  )`;
  const args = [userId, userId];

  const countResult = await db.execute({
    sql: `SELECT COUNT(*) AS total FROM studies s WHERE ${whereSql}`,
    args,
  });
  const rowsResult = await db.execute({
    sql: `${STUDY_SELECT} WHERE ${whereSql} ORDER BY s.updated_at DESC LIMIT ? OFFSET ?`,
    args: [...args, limit, offset],
  });
  const items = await buildSummaries(rowsResult.rows.map((row) => rowToStudyRow(row)));
  return { items, total: Number(countResult.rows[0]?.total ?? 0) };
}

export type StudyMutationResult<T> =
  | ({ status: 'ok' } & T)
  | { status: 'not_found' }
  | { status: 'conflict'; revision: number };

export interface StudyMetaPatch {
  name?: string;
  description?: string;
  visibility?: StudyVisibility;
  topics?: string[];
  orientation?: 'white' | 'black';
}

export async function updateStudyMeta(
  id: string,
  patch: StudyMetaPatch,
  expectedRevision?: number,
): Promise<StudyMutationResult<{ revision: number }>> {
  return withDatabaseWriteLock(async () => {
    const transaction = await db.transaction('write');
    try {
      const current = await transaction.execute({
        sql: 'SELECT revision FROM studies WHERE id = ? LIMIT 1',
        args: [id],
      });
      const row = current.rows[0];
      if (!row) {
        await transaction.rollback();
        return { status: 'not_found' };
      }
      const revision = Number(row.revision ?? 1);
      if (expectedRevision !== undefined && expectedRevision !== revision) {
        await transaction.rollback();
        return { status: 'conflict', revision };
      }

      const sets: string[] = ['revision = revision + 1', 'updated_at = ?'];
      const args: Array<string | number> = [nowSeconds()];
      if (patch.name !== undefined) {
        sets.push('name = ?');
        args.push(patch.name);
      }
      if (patch.description !== undefined) {
        sets.push('description = ?');
        args.push(patch.description);
      }
      if (patch.visibility !== undefined) {
        sets.push('visibility = ?');
        args.push(patch.visibility);
      }
      if (patch.topics !== undefined) {
        sets.push('topics = ?');
        args.push(JSON.stringify(patch.topics));
      }
      await transaction.execute({
        sql: `UPDATE studies SET ${sets.join(', ')} WHERE id = ?`,
        args: [...args, id],
      });
      if (patch.orientation !== undefined) {
        await transaction.execute({
          sql: 'UPDATE study_chapters SET orientation = ?, updated_at = ? WHERE study_id = ?',
          args: [patch.orientation, nowSeconds(), id],
        });
      }
      await transaction.commit();
      return { status: 'ok', revision: revision + 1 };
    } catch (error) {
      if (!transaction.closed) await transaction.rollback().catch(() => undefined);
      throw error;
    } finally {
      transaction.close();
    }
  });
}

export async function deleteStudy(id: string): Promise<boolean> {
  return withDatabaseWriteLock(async () => {
    const transaction = await db.transaction('write');
    try {
      await transaction.execute({ sql: 'DELETE FROM study_likes WHERE study_id = ?', args: [id] });
      await transaction.execute({ sql: 'DELETE FROM study_members WHERE study_id = ?', args: [id] });
      await transaction.execute({ sql: 'DELETE FROM study_chapters WHERE study_id = ?', args: [id] });
      const result = await transaction.execute({ sql: 'DELETE FROM studies WHERE id = ?', args: [id] });
      await transaction.commit();
      return result.rowsAffected > 0;
    } catch (error) {
      if (!transaction.closed) await transaction.rollback().catch(() => undefined);
      throw error;
    } finally {
      transaction.close();
    }
  });
}

export async function listStudyChapters(studyId: string): Promise<StudyChapter[]> {
  const result = await db.execute({
    sql: 'SELECT * FROM study_chapters WHERE study_id = ? ORDER BY order_index ASC',
    args: [studyId],
  });
  return result.rows.map(rowToChapter);
}

export async function getStudyChapter(studyId: string, chapterId: string): Promise<StudyChapter | null> {
  const result = await db.execute({
    sql: 'SELECT * FROM study_chapters WHERE study_id = ? AND id = ? LIMIT 1',
    args: [studyId, chapterId],
  });
  const row = result.rows[0];
  return row ? rowToChapter(row) : null;
}

export async function createStudyChapter(
  studyId: string,
  chapter: StudyChapterInput,
  options: { afterChapterId?: string } = {},
): Promise<
  | { status: 'ok'; chapter: StudyChapter; revision: number }
  | { status: 'not_found' }
  | { status: 'limit' }
> {
  return withDatabaseWriteLock(async () => {
    const transaction = await db.transaction('write');
    try {
      const studyResult = await transaction.execute({
        sql: 'SELECT revision FROM studies WHERE id = ? LIMIT 1',
        args: [studyId],
      });
      const studyRow = studyResult.rows[0];
      if (!studyRow) {
        await transaction.rollback();
        return { status: 'not_found' };
      }

      const chaptersResult = await transaction.execute({
        sql: 'SELECT id, order_index FROM study_chapters WHERE study_id = ? ORDER BY order_index ASC',
        args: [studyId],
      });
      const chapters = chaptersResult.rows;
      if (chapters.length >= 100) {
        await transaction.rollback();
        return { status: 'limit' };
      }

      let insertIndex = chapters.length;
      if (options.afterChapterId) {
        const foundIndex = chapters.findIndex((item) => String(item.id) === options.afterChapterId);
        if (foundIndex === -1) {
          await transaction.rollback();
          return { status: 'not_found' };
        }
        insertIndex = foundIndex + 1;
      }

      for (let index = insertIndex; index < chapters.length; index += 1) {
        await transaction.execute({
          sql: 'UPDATE study_chapters SET order_index = ? WHERE id = ?',
          args: [index + 1, String(chapters[index].id)],
        });
      }

      const chapterId = createStudyId();
      const timestamp = nowSeconds();
      await transaction.execute({
        sql: `
          INSERT INTO study_chapters (id, study_id, title, source, position, counting, orientation, tags, tree_json, hide_moves, order_index, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        args: [
          chapterId,
          studyId,
          chapter.title,
          chapter.source,
          chapter.position,
          chapter.counting,
          chapter.orientation,
          JSON.stringify(chapter.tags),
          JSON.stringify(chapter.tree),
          chapter.hideMoves ? 1 : 0,
          insertIndex,
          timestamp,
          timestamp,
        ],
      });

      const revision = Number(studyRow.revision ?? 1) + 1;
      await transaction.execute({
        sql: 'UPDATE studies SET revision = ?, updated_at = ? WHERE id = ?',
        args: [revision, timestamp, studyId],
      });
      await transaction.commit();

      return {
        status: 'ok',
        revision,
        chapter: { ...chapter, id: chapterId, studyId, orderIndex: insertIndex },
      };
    } catch (error) {
      if (!transaction.closed) await transaction.rollback().catch(() => undefined);
      throw error;
    } finally {
      transaction.close();
    }
  });
}

export interface StudyChapterPatch {
  title?: string;
  position?: string;
  counting?: string | null;
  orientation?: 'white' | 'black';
  tags?: Record<string, string>;
  tree?: StudyMoveNode[];
  hideMoves?: boolean;
}

export async function updateStudyChapter(
  studyId: string,
  chapterId: string,
  patch: StudyChapterPatch,
  expectedRevision?: number,
): Promise<StudyMutationResult<{ chapter: StudyChapter; revision: number }>> {
  return withDatabaseWriteLock(async () => {
    const transaction = await db.transaction('write');
    try {
      const studyResult = await transaction.execute({
        sql: 'SELECT revision FROM studies WHERE id = ? LIMIT 1',
        args: [studyId],
      });
      const studyRow = studyResult.rows[0];
      if (!studyRow) {
        await transaction.rollback();
        return { status: 'not_found' };
      }
      const revision = Number(studyRow.revision ?? 1);
      if (expectedRevision !== undefined && expectedRevision !== revision) {
        await transaction.rollback();
        return { status: 'conflict', revision };
      }

      const chapterResult = await transaction.execute({
        sql: 'SELECT * FROM study_chapters WHERE study_id = ? AND id = ? LIMIT 1',
        args: [studyId, chapterId],
      });
      const chapterRow = chapterResult.rows[0];
      if (!chapterRow) {
        await transaction.rollback();
        return { status: 'not_found' };
      }

      const current = rowToChapter(chapterRow);
      const next: StudyChapter = {
        ...current,
        title: patch.title ?? current.title,
        position: patch.position ?? current.position,
        counting: patch.counting !== undefined ? patch.counting : current.counting,
        orientation: patch.orientation ?? current.orientation,
        tags: patch.tags ?? current.tags,
        tree: patch.tree ?? current.tree,
        hideMoves: patch.hideMoves !== undefined ? patch.hideMoves : current.hideMoves,
      };
      const timestamp = nowSeconds();
      await transaction.execute({
        sql: `
          UPDATE study_chapters
          SET title = ?, position = ?, counting = ?, orientation = ?, tags = ?, tree_json = ?, hide_moves = ?, updated_at = ?
          WHERE study_id = ? AND id = ?
        `,
        args: [
          next.title,
          next.position,
          next.counting,
          next.orientation,
          JSON.stringify(next.tags),
          JSON.stringify(next.tree),
          next.hideMoves ? 1 : 0,
          timestamp,
          studyId,
          chapterId,
        ],
      });
      const nextRevision = revision + 1;
      await transaction.execute({
        sql: 'UPDATE studies SET revision = ?, updated_at = ? WHERE id = ?',
        args: [nextRevision, timestamp, studyId],
      });
      await transaction.commit();
      return { status: 'ok', chapter: next, revision: nextRevision };
    } catch (error) {
      if (!transaction.closed) await transaction.rollback().catch(() => undefined);
      throw error;
    } finally {
      transaction.close();
    }
  });
}

export async function deleteStudyChapter(
  studyId: string,
  chapterId: string,
): Promise<StudyMutationResult<{ revision: number }> | { status: 'last_chapter' }> {
  return withDatabaseWriteLock(async () => {
    const transaction = await db.transaction('write');
    try {
      const studyResult = await transaction.execute({
        sql: 'SELECT revision FROM studies WHERE id = ? LIMIT 1',
        args: [studyId],
      });
      const studyRow = studyResult.rows[0];
      if (!studyRow) {
        await transaction.rollback();
        return { status: 'not_found' };
      }
      const chaptersResult = await transaction.execute({
        sql: 'SELECT id FROM study_chapters WHERE study_id = ? ORDER BY order_index ASC',
        args: [studyId],
      });
      const chapterIds = chaptersResult.rows.map((row) => String(row.id));
      if (!chapterIds.includes(chapterId)) {
        await transaction.rollback();
        return { status: 'not_found' };
      }
      if (chapterIds.length <= 1) {
        await transaction.rollback();
        return { status: 'last_chapter' };
      }

      await transaction.execute({
        sql: 'DELETE FROM study_chapters WHERE study_id = ? AND id = ?',
        args: [studyId, chapterId],
      });
      const remaining = chapterIds.filter((id) => id !== chapterId);
      for (let index = 0; index < remaining.length; index += 1) {
        await transaction.execute({
          sql: 'UPDATE study_chapters SET order_index = ? WHERE id = ?',
          args: [index, remaining[index]],
        });
      }
      const revision = Number(studyRow.revision ?? 1) + 1;
      await transaction.execute({
        sql: 'UPDATE studies SET revision = ?, updated_at = ? WHERE id = ?',
        args: [revision, nowSeconds(), studyId],
      });
      await transaction.commit();
      return { status: 'ok', revision };
    } catch (error) {
      if (!transaction.closed) await transaction.rollback().catch(() => undefined);
      throw error;
    } finally {
      transaction.close();
    }
  });
}

export async function reorderStudyChapters(
  studyId: string,
  chapterIds: string[],
): Promise<StudyMutationResult<{ revision: number }> | { status: 'invalid_order' }> {
  return withDatabaseWriteLock(async () => {
    const transaction = await db.transaction('write');
    try {
      const studyResult = await transaction.execute({
        sql: 'SELECT revision FROM studies WHERE id = ? LIMIT 1',
        args: [studyId],
      });
      const studyRow = studyResult.rows[0];
      if (!studyRow) {
        await transaction.rollback();
        return { status: 'not_found' };
      }
      const chaptersResult = await transaction.execute({
        sql: 'SELECT id FROM study_chapters WHERE study_id = ?',
        args: [studyId],
      });
      const existing = new Set(chaptersResult.rows.map((row) => String(row.id)));
      if (existing.size !== chapterIds.length || chapterIds.some((id) => !existing.has(id))) {
        await transaction.rollback();
        return { status: 'invalid_order' };
      }

      for (let index = 0; index < chapterIds.length; index += 1) {
        await transaction.execute({
          sql: 'UPDATE study_chapters SET order_index = ? WHERE study_id = ? AND id = ?',
          args: [index, studyId, chapterIds[index]],
        });
      }
      const revision = Number(studyRow.revision ?? 1) + 1;
      await transaction.execute({
        sql: 'UPDATE studies SET revision = ?, updated_at = ? WHERE id = ?',
        args: [revision, nowSeconds(), studyId],
      });
      await transaction.commit();
      return { status: 'ok', revision };
    } catch (error) {
      if (!transaction.closed) await transaction.rollback().catch(() => undefined);
      throw error;
    } finally {
      transaction.close();
    }
  });
}

export async function importStudyChapters(
  studyId: string,
  chapters: StudyChapterInput[],
  options: { replace?: boolean } = {},
): Promise<StudyMutationResult<{ revision: number; chapterCount: number }> | { status: 'limit' }> {
  return withDatabaseWriteLock(async () => {
    const transaction = await db.transaction('write');
    try {
      const studyResult = await transaction.execute({
        sql: 'SELECT revision FROM studies WHERE id = ? LIMIT 1',
        args: [studyId],
      });
      const studyRow = studyResult.rows[0];
      if (!studyRow) {
        await transaction.rollback();
        return { status: 'not_found' };
      }
      const timestamp = nowSeconds();
      let startIndex = 0;
      if (options.replace) {
        await transaction.execute({ sql: 'DELETE FROM study_chapters WHERE study_id = ?', args: [studyId] });
      } else {
        const countResult = await transaction.execute({
          sql: 'SELECT COUNT(*) AS count FROM study_chapters WHERE study_id = ?',
          args: [studyId],
        });
        startIndex = Number(countResult.rows[0]?.count ?? 0);
      }
      if (startIndex + chapters.length > 100) {
        await transaction.rollback();
        return { status: 'limit' };
      }

      for (let index = 0; index < chapters.length; index += 1) {
        const chapter = chapters[index];
        await transaction.execute({
          sql: `
            INSERT INTO study_chapters (id, study_id, title, source, position, counting, orientation, tags, tree_json, hide_moves, order_index, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `,
          args: [
            createStudyId(),
            studyId,
            chapter.title,
            chapter.source,
            chapter.position,
            chapter.counting,
            chapter.orientation,
            JSON.stringify(chapter.tags),
            JSON.stringify(chapter.tree),
            chapter.hideMoves ? 1 : 0,
            startIndex + index,
            timestamp,
            timestamp,
          ],
        });
      }

      const revision = Number(studyRow.revision ?? 1) + 1;
      await transaction.execute({
        sql: 'UPDATE studies SET revision = ?, updated_at = ? WHERE id = ?',
        args: [revision, timestamp, studyId],
      });
      await transaction.commit();
      return { status: 'ok', revision, chapterCount: startIndex + chapters.length };
    } catch (error) {
      if (!transaction.closed) await transaction.rollback().catch(() => undefined);
      throw error;
    } finally {
      transaction.close();
    }
  });
}

export async function getStudyMemberRole(studyId: string, userId: string | null | undefined): Promise<StudyMemberRole | null> {
  if (!userId) return null;
  const result = await db.execute({
    sql: 'SELECT role FROM study_members WHERE study_id = ? AND user_id = ? LIMIT 1',
    args: [studyId, userId],
  });
  const row = result.rows[0];
  if (row) {
    const role = String(row.role);
    if (role === 'owner' || role === 'contributor' || role === 'reader') {
      return role;
    }
  }
  const ownerResult = await db.execute({
    sql: 'SELECT owner_user_id FROM studies WHERE id = ? LIMIT 1',
    args: [studyId],
  });
  if (ownerResult.rows[0] && String(ownerResult.rows[0].owner_user_id) === userId) {
    return 'owner';
  }
  return null;
}

export async function listStudyMembers(studyId: string): Promise<StudyMember[]> {
  const result = await db.execute({
    sql: `
      SELECT m.user_id, ${OWNER_USERNAME_SQL} AS username, m.role, m.created_at
      FROM study_members m
      LEFT JOIN users u ON u.id = m.user_id
      WHERE m.study_id = ?
      ORDER BY CASE m.role WHEN 'owner' THEN 0 WHEN 'contributor' THEN 1 ELSE 2 END, m.created_at ASC
    `,
    args: [studyId],
  });
  return result.rows.map((row) => ({
    userId: String(row.user_id),
    username: String(row.username ?? 'player'),
    role: String(row.role) as StudyMemberRole,
    joinedAt: Number(row.created_at ?? 0),
  }));
}

export async function addStudyMember(
  studyId: string,
  userId: string,
  role: Exclude<StudyMemberRole, 'owner'>,
): Promise<StudyMutationResult<{ revision: number }> | { status: 'owner' } | { status: 'limit' }> {
  return withDatabaseWriteLock(async () => {
    const transaction = await db.transaction('write');
    try {
      const studyResult = await transaction.execute({
        sql: 'SELECT revision, owner_user_id FROM studies WHERE id = ? LIMIT 1',
        args: [studyId],
      });
      const studyRow = studyResult.rows[0];
      if (!studyRow) {
        await transaction.rollback();
        return { status: 'not_found' };
      }
      if (String(studyRow.owner_user_id) === userId) {
        await transaction.rollback();
        return { status: 'owner' };
      }
      const existingResult = await transaction.execute({
        sql: 'SELECT role FROM study_members WHERE study_id = ? AND user_id = ? LIMIT 1',
        args: [studyId, userId],
      });
      const existing = existingResult.rows[0];
      if (existing && String(existing.role) === 'owner') {
        await transaction.rollback();
        return { status: 'owner' };
      }
      if (!existing) {
        const countResult = await transaction.execute({
          sql: 'SELECT COUNT(*) AS count FROM study_members WHERE study_id = ?',
          args: [studyId],
        });
        if (Number(countResult.rows[0]?.count ?? 0) >= 30) {
          await transaction.rollback();
          return { status: 'limit' };
        }
      }
      const timestamp = nowSeconds();
      await transaction.execute({
        sql: `
          INSERT INTO study_members (study_id, user_id, role, created_at)
          VALUES (?, ?, ?, ?)
          ON CONFLICT(study_id, user_id) DO UPDATE SET role = excluded.role
        `,
        args: [studyId, userId, role, timestamp],
      });
      const revision = Number(studyRow.revision ?? 1) + 1;
      await transaction.execute({
        sql: 'UPDATE studies SET revision = ?, updated_at = ? WHERE id = ?',
        args: [revision, timestamp, studyId],
      });
      await transaction.commit();
      return { status: 'ok', revision };
    } catch (error) {
      if (!transaction.closed) await transaction.rollback().catch(() => undefined);
      throw error;
    } finally {
      transaction.close();
    }
  });
}

export async function removeStudyMember(
  studyId: string,
  userId: string,
): Promise<StudyMutationResult<{ revision: number }> | { status: 'owner' }> {
  return withDatabaseWriteLock(async () => {
    const transaction = await db.transaction('write');
    try {
      const studyResult = await transaction.execute({
        sql: 'SELECT revision, owner_user_id FROM studies WHERE id = ? LIMIT 1',
        args: [studyId],
      });
      const studyRow = studyResult.rows[0];
      if (!studyRow) {
        await transaction.rollback();
        return { status: 'not_found' };
      }
      if (String(studyRow.owner_user_id) === userId) {
        await transaction.rollback();
        return { status: 'owner' };
      }
      const existingResult = await transaction.execute({
        sql: 'SELECT role FROM study_members WHERE study_id = ? AND user_id = ? LIMIT 1',
        args: [studyId, userId],
      });
      const existing = existingResult.rows[0];
      if (!existing) {
        await transaction.rollback();
        return { status: 'not_found' };
      }
      if (String(existing.role) === 'owner') {
        await transaction.rollback();
        return { status: 'owner' };
      }
      await transaction.execute({
        sql: 'DELETE FROM study_members WHERE study_id = ? AND user_id = ?',
        args: [studyId, userId],
      });
      const revision = Number(studyRow.revision ?? 1) + 1;
      await transaction.execute({
        sql: 'UPDATE studies SET revision = ?, updated_at = ? WHERE id = ?',
        args: [revision, nowSeconds(), studyId],
      });
      await transaction.commit();
      return { status: 'ok', revision };
    } catch (error) {
      if (!transaction.closed) await transaction.rollback().catch(() => undefined);
      throw error;
    } finally {
      transaction.close();
    }
  });
}

export async function hasStudyLike(studyId: string, userId: string): Promise<boolean> {
  const result = await db.execute({
    sql: 'SELECT 1 AS liked FROM study_likes WHERE study_id = ? AND user_id = ? LIMIT 1',
    args: [studyId, userId],
  });
  return result.rows.length > 0;
}

export async function likeStudy(studyId: string, userId: string): Promise<{ liked: boolean; likesCount: number } | null> {
  return withDatabaseWriteLock(async () => {
    const transaction = await db.transaction('write');
    try {
      const studyResult = await transaction.execute({
        sql: 'SELECT revision, likes_count FROM studies WHERE id = ? LIMIT 1',
        args: [studyId],
      });
      const studyRow = studyResult.rows[0];
      if (!studyRow) {
        await transaction.rollback();
        return null;
      }
      const insertResult = await transaction.execute({
        sql: 'INSERT OR IGNORE INTO study_likes (study_id, user_id, created_at) VALUES (?, ?, ?)',
        args: [studyId, userId, nowSeconds()],
      });
      let likesCount = Number(studyRow.likes_count ?? 0);
      if (insertResult.rowsAffected > 0) {
        await transaction.execute({
          sql: 'UPDATE studies SET likes_count = likes_count + 1, revision = revision + 1, updated_at = ? WHERE id = ?',
          args: [nowSeconds(), studyId],
        });
        likesCount += 1;
      }
      await transaction.commit();
      return { liked: true, likesCount };
    } catch (error) {
      if (!transaction.closed) await transaction.rollback().catch(() => undefined);
      throw error;
    } finally {
      transaction.close();
    }
  });
}

export async function unlikeStudy(studyId: string, userId: string): Promise<{ liked: boolean; likesCount: number } | null> {
  return withDatabaseWriteLock(async () => {
    const transaction = await db.transaction('write');
    try {
      const studyResult = await transaction.execute({
        sql: 'SELECT revision, likes_count FROM studies WHERE id = ? LIMIT 1',
        args: [studyId],
      });
      const studyRow = studyResult.rows[0];
      if (!studyRow) {
        await transaction.rollback();
        return null;
      }
      const deleteResult = await transaction.execute({
        sql: 'DELETE FROM study_likes WHERE study_id = ? AND user_id = ?',
        args: [studyId, userId],
      });
      let likesCount = Number(studyRow.likes_count ?? 0);
      if (deleteResult.rowsAffected > 0) {
        likesCount = Math.max(0, likesCount - 1);
        await transaction.execute({
          sql: 'UPDATE studies SET likes_count = ?, revision = revision + 1, updated_at = ? WHERE id = ?',
          args: [likesCount, nowSeconds(), studyId],
        });
      }
      await transaction.commit();
      return { liked: false, likesCount };
    } catch (error) {
      if (!transaction.closed) await transaction.rollback().catch(() => undefined);
      throw error;
    } finally {
      transaction.close();
    }
  });
}

export async function incrementStudyViews(studyId: string): Promise<void> {
  await db.execute({
    sql: 'UPDATE studies SET views_count = views_count + 1 WHERE id = ?',
    args: [studyId],
  });
}

export async function listPublicStudySeoEntries(limit = 5000): Promise<Array<{ id: string; name: string; description: string; updatedAt: number }>> {
  const result = await db.execute({
    sql: "SELECT id, name, description, updated_at FROM studies WHERE visibility = 'public' ORDER BY updated_at DESC LIMIT ?",
    args: [limit],
  });
  return result.rows.map((row) => ({
    id: String(row.id),
    name: String(row.name),
    description: String(row.description ?? ''),
    updatedAt: Number(row.updated_at ?? 0),
  }));
}
