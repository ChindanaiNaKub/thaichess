import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getInitialStudyPosition } from '../../../shared/study';

const initialChapter = () => ({
  title: 'Chapter 1',
  source: 'init' as const,
  position: getInitialStudyPosition().position,
  counting: null,
  orientation: 'white' as const,
  tags: {},
  tree: [],
  hideMoves: false,
});

describe('database studies', () => {
  let tempDir: string;
  const originalTursoDatabaseUrl = process.env.TURSO_DATABASE_URL;
  const originalTursoAuthToken = process.env.TURSO_AUTH_TOKEN;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'thaichess-studies-'));
    process.env.DATA_DIR = tempDir;
    process.env.TURSO_DATABASE_URL = '';
    process.env.TURSO_AUTH_TOKEN = '';
  });

  afterEach(() => {
    vi.resetModules();
    delete process.env.DATA_DIR;
    if (originalTursoDatabaseUrl === undefined) {
      delete process.env.TURSO_DATABASE_URL;
    } else {
      process.env.TURSO_DATABASE_URL = originalTursoDatabaseUrl;
    }
    if (originalTursoAuthToken === undefined) {
      delete process.env.TURSO_AUTH_TOKEN;
    } else {
      process.env.TURSO_AUTH_TOKEN = originalTursoAuthToken;
    }
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  async function setup() {
    const database = await import('../database');
    await database.initDatabase();
    await database.upsertUserByEmail({ id: 'user-1', email: 'one@example.com', role: 'user' });
    await database.upsertUserByEmail({ id: 'user-2', email: 'two@example.com', role: 'user' });
    await database.upsertUserByEmail({ id: 'user-3', email: 'three@example.com', role: 'user' });
    return database;
  }

  it('creates a study with owner membership and initial chapter', async () => {
    const database = await setup();
    const created = await database.createStudy({
      ownerUserId: 'user-1',
      name: 'Opening Ideas',
      description: 'A study',
      visibility: 'public',
      topics: ['openings'],
      initialChapter: initialChapter(),
    });

    const details = await database.getStudyDetails(created.id, 'user-1');
    expect(details).not.toBeNull();
    expect(details?.name).toBe('Opening Ideas');
    expect(details?.revision).toBe(1);
    expect(details?.chapters).toHaveLength(1);
    expect(details?.members).toHaveLength(1);
    expect(details?.members[0].role).toBe('owner');
    expect(details?.callerRole).toBe('owner');
    expect(details?.liked).toBe(false);
  });

  it('bumps revision and enforces expectedRevision on updates', async () => {
    const database = await setup();
    const created = await database.createStudy({
      ownerUserId: 'user-1',
      name: 'Revision Study',
      description: '',
      visibility: 'private',
      topics: [],
      initialChapter: initialChapter(),
    });

    const meta = await database.updateStudyMeta(created.id, { name: 'Renamed' }, 1);
    expect(meta.status).toBe('ok');
    if (meta.status === 'ok') expect(meta.revision).toBe(2);

    const conflict = await database.updateStudyMeta(created.id, { name: 'Stale' }, 1);
    expect(conflict.status).toBe('conflict');
    if (conflict.status === 'conflict') expect(conflict.revision).toBe(2);

    const chapter = (await database.getStudyDetails(created.id, 'user-1'))?.chapters[0];
    expect(chapter).toBeTruthy();
    const updated = await database.updateStudyChapter(created.id, chapter!.id, { title: 'Renamed Chapter' }, 2);
    expect(updated.status).toBe('ok');
    if (updated.status === 'ok') expect(updated.revision).toBe(3);

    const chapterConflict = await database.updateStudyChapter(created.id, chapter!.id, { title: 'Stale' }, 2);
    expect(chapterConflict.status).toBe('conflict');
  });

  it('adds, reorders, and deletes chapters while refusing to delete the last one', async () => {
    const database = await setup();
    const created = await database.createStudy({
      ownerUserId: 'user-1',
      name: 'Chapters',
      description: '',
      visibility: 'public',
      topics: [],
      initialChapter: initialChapter(),
    });

    const chapter2 = await database.createStudyChapter(created.id, { ...initialChapter(), title: 'Chapter 2' });
    expect(chapter2.status).toBe('ok');
    const chapter3 = await database.createStudyChapter(created.id, { ...initialChapter(), title: 'Chapter 3' });
    expect(chapter3.status).toBe('ok');

    const chapters = await database.listStudyChapters(created.id);
    expect(chapters.map((chapter) => chapter.title)).toEqual(['Chapter 1', 'Chapter 2', 'Chapter 3']);

    const reordered = await database.reorderStudyChapters(created.id, [
      chapters[2].id,
      chapters[0].id,
      chapters[1].id,
    ]);
    expect(reordered.status).toBe('ok');
    const afterReorder = await database.listStudyChapters(created.id);
    expect(afterReorder.map((chapter) => chapter.title)).toEqual(['Chapter 3', 'Chapter 1', 'Chapter 2']);
    expect(afterReorder.map((chapter) => chapter.orderIndex)).toEqual([0, 1, 2]);

    const invalidOrder = await database.reorderStudyChapters(created.id, [chapters[0].id]);
    expect(invalidOrder.status).toBe('invalid_order');

    const deleted = await database.deleteStudyChapter(created.id, afterReorder[0].id);
    expect(deleted.status).toBe('ok');
    const deletedAgain = await database.deleteStudyChapter(created.id, afterReorder[1].id);
    expect(deletedAgain.status).toBe('ok');
    const lastDelete = await database.deleteStudyChapter(created.id, afterReorder[2].id);
    expect(lastDelete.status).toBe('last_chapter');
  });

  it('handles members, likes, and views', async () => {
    const database = await setup();
    const created = await database.createStudy({
      ownerUserId: 'user-1',
      name: 'Members & Likes',
      description: '',
      visibility: 'public',
      topics: [],
      initialChapter: initialChapter(),
    });

    const addMember = await database.addStudyMember(created.id, 'user-2', 'contributor');
    expect(addMember.status).toBe('ok');
    expect(await database.getStudyMemberRole(created.id, 'user-2')).toBe('contributor');

    const ownerChange = await database.addStudyMember(created.id, 'user-1', 'reader');
    expect(ownerChange.status).toBe('owner');

    const members = await database.listStudyMembers(created.id);
    expect(members.map((member) => member.role)).toContain('contributor');

    const removed = await database.removeStudyMember(created.id, 'user-2');
    expect(removed.status).toBe('ok');
    expect(await database.getStudyMemberRole(created.id, 'user-2')).toBeNull();
    expect((await database.removeStudyMember(created.id, 'user-1')).status).toBe('owner');

    const firstLike = await database.likeStudy(created.id, 'user-2');
    expect(firstLike).toEqual({ liked: true, likesCount: 1 });
    const secondLike = await database.likeStudy(created.id, 'user-2');
    expect(secondLike).toEqual({ liked: true, likesCount: 1 });
    expect(await database.hasStudyLike(created.id, 'user-2')).toBe(true);

    const unlike = await database.unlikeStudy(created.id, 'user-2');
    expect(unlike).toEqual({ liked: false, likesCount: 0 });
    const unlikeAgain = await database.unlikeStudy(created.id, 'user-2');
    expect(unlikeAgain).toEqual({ liked: false, likesCount: 0 });

    await database.incrementStudyViews(created.id);
    await database.incrementStudyViews(created.id);
    const summary = await database.getStudyById(created.id);
    expect(summary?.viewsCount).toBe(2);
  });

  it('lists public studies with query and author filters, and private studies for members', async () => {
    const database = await setup();
    const publicStudy = await database.createStudy({
      ownerUserId: 'user-1',
      name: 'Sicilian Defense 100%',
      description: '',
      visibility: 'public',
      topics: [],
      initialChapter: initialChapter(),
    });
    await database.createStudy({
      ownerUserId: 'user-1',
      name: 'Private Study',
      description: '',
      visibility: 'private',
      topics: [],
      initialChapter: initialChapter(),
    });
    const unlisted = await database.createStudy({
      ownerUserId: 'user-2',
      name: 'Unlisted Study',
      description: '',
      visibility: 'unlisted',
      topics: [],
      initialChapter: initialChapter(),
    });

    const allPublic = await database.listPublicStudies({});
    expect(allPublic.items.map((study) => study.id)).toEqual([publicStudy.id]);
    expect(allPublic.total).toBe(1);

    const byQuery = await database.listPublicStudies({ query: 'sicilian' });
    expect(byQuery.items.map((study) => study.id)).toEqual([publicStudy.id]);

    const escapedPercent = await database.listPublicStudies({ query: '100%' });
    expect(escapedPercent.items.map((study) => study.id)).toEqual([publicStudy.id]);

    const byAuthor = await database.listPublicStudies({ authorId: 'user-2' });
    expect(byAuthor.items).toEqual([]);

    const mine = await database.listStudiesForMember('user-1');
    expect(mine.items.map((study) => study.name).sort()).toEqual(['Private Study', 'Sicilian Defense 100%']);

    const memberOfUnlisted = await database.getStudyDetails(unlisted.id, 'user-2');
    expect(memberOfUnlisted?.callerRole).toBe('owner');

    const seoEntries = await database.listPublicStudySeoEntries();
    expect(seoEntries.map((entry) => entry.id)).toEqual([publicStudy.id]);
  });

  it('builds batched public study summaries with chapter and member previews', async () => {
    const database = await setup();
    const first = await database.createStudy({
      ownerUserId: 'user-1',
      name: 'Batch One',
      description: '',
      visibility: 'public',
      topics: [],
      initialChapter: initialChapter(),
    });
    await database.createStudyChapter(first.id, { ...initialChapter(), title: 'Chapter 2' });
    await database.createStudyChapter(first.id, { ...initialChapter(), title: 'Chapter 3' });
    await database.createStudyChapter(first.id, { ...initialChapter(), title: 'Chapter 4' });
    await database.addStudyMember(first.id, 'user-2', 'contributor');
    await database.addStudyMember(first.id, 'user-3', 'reader');

    const second = await database.createStudy({
      ownerUserId: 'user-2',
      name: 'Batch Two',
      description: '',
      visibility: 'public',
      topics: [],
      initialChapter: { ...initialChapter(), title: 'Only Chapter' },
    });

    const listed = await database.listPublicStudies({ limit: 12 });
    expect(listed.items).toHaveLength(2);

    const firstSummary = listed.items.find((study) => study.id === first.id);
    expect(firstSummary?.chapterCount).toBe(4);
    expect(firstSummary?.previewChapters).toEqual(['Chapter 1', 'Chapter 2', 'Chapter 3']);
    expect(firstSummary?.memberPreview[0]).toBeTruthy();
    expect(firstSummary?.memberPreview).toHaveLength(3);

    const secondSummary = listed.items.find((study) => study.id === second.id);
    expect(secondSummary?.chapterCount).toBe(1);
    expect(secondSummary?.previewChapters).toEqual(['Only Chapter']);
    expect(secondSummary?.memberPreview).toHaveLength(1);

    const single = await database.getStudyById(first.id);
    expect(single?.previewChapters).toEqual(['Chapter 1', 'Chapter 2', 'Chapter 3']);
    expect(single?.chapterCount).toBe(4);

    const empty = await database.listPublicStudies({ query: 'no-such-study-name' });
    expect(empty.items).toEqual([]);
    expect(empty.total).toBe(0);
  });

  it('cascades study deletion to chapters, members, and likes', async () => {
    const database = await setup();
    const created = await database.createStudy({
      ownerUserId: 'user-1',
      name: 'To Delete',
      description: '',
      visibility: 'public',
      topics: [],
      initialChapter: initialChapter(),
    });
    await database.addStudyMember(created.id, 'user-2', 'reader');
    await database.likeStudy(created.id, 'user-2');

    expect(await database.deleteStudy(created.id)).toBe(true);
    expect(await database.getStudyById(created.id)).toBeNull();
    expect(await database.listStudyChapters(created.id)).toEqual([]);
    expect(await database.listStudyMembers(created.id)).toEqual([]);
    expect(await database.hasStudyLike(created.id, 'user-2')).toBe(false);
  });
});
