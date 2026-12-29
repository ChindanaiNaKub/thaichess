import express from 'express';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createStudiesRouter } from '../routes/studies';
import { getInitialStudyPosition } from '../../../shared/study';
import { invalidatePublicStudiesCache } from '../publicStudiesCache';

const databaseMocks = vi.hoisted(() => ({
  getStudyById: vi.fn(),
  getStudyDetails: vi.fn(),
  getStudyMemberRole: vi.fn(),
  incrementStudyViews: vi.fn(),
  createStudy: vi.fn(),
  updateStudyMeta: vi.fn(),
  deleteStudy: vi.fn(),
  createStudyChapter: vi.fn(),
  updateStudyChapter: vi.fn(),
  deleteStudyChapter: vi.fn(),
  reorderStudyChapters: vi.fn(),
  importStudyChapters: vi.fn(),
  listStudyChapters: vi.fn(),
  getStudyChapter: vi.fn(),
  listStudyMembers: vi.fn(),
  addStudyMember: vi.fn(),
  removeStudyMember: vi.fn(),
  likeStudy: vi.fn(),
  unlikeStudy: vi.fn(),
  listPublicStudies: vi.fn(),
  listStudiesForMember: vi.fn(),
  getUserById: vi.fn(),
  getUserByUsername: vi.fn(),
}));

vi.mock('../database', () => databaseMocks);

const authMocks = vi.hoisted(() => ({
  getAuthenticatedUser: vi.fn(),
  clearSessionCookie: vi.fn(),
}));

vi.mock('../auth', () => authMocks);

const AUTH_USER = { id: 'user-1', username: 'owner', name: 'Owner', email: 'owner@example.com' };
const CONTRIBUTOR = { id: 'user-2', username: 'contributor', name: 'Contributor', email: 'c@example.com' };

function chapter(overrides: Record<string, unknown> = {}) {
  return {
    id: 'chapter-1',
    studyId: 'study-1',
    title: 'Chapter 1',
    source: 'init',
    position: getInitialStudyPosition().position,
    counting: null,
    orientation: 'white',
    tags: {},
    tree: [],
    hideMoves: false,
    orderIndex: 0,
    ...overrides,
  };
}

function details(overrides: Record<string, unknown> = {}) {
  return {
    id: 'study-1',
    name: 'Test Study',
    ownerId: 'user-1',
    ownerUsername: 'owner',
    visibility: 'public',
    likesCount: 0,
    viewsCount: 0,
    chapterCount: 1,
    previewChapters: ['Chapter 1'],
    memberPreview: ['owner'],
    updatedAt: 1,
    createdAt: 1,
    description: '',
    topics: [],
    revision: 1,
    chapters: [chapter()],
    members: [{ userId: 'user-1', username: 'owner', role: 'owner', joinedAt: 1 }],
    callerRole: null,
    liked: false,
    ...overrides,
  };
}


describe('studies routes', () => {
  let server: ReturnType<express.Express['listen']>;
  let baseUrl = '';

  beforeEach(async () => {
    vi.clearAllMocks();
    invalidatePublicStudiesCache();
    authMocks.getAuthenticatedUser.mockResolvedValue(null);
    databaseMocks.listPublicStudies.mockResolvedValue({ items: [], total: 0 });
    databaseMocks.listStudiesForMember.mockResolvedValue({ items: [], total: 0 });
    databaseMocks.getStudyDetails.mockResolvedValue(details());
    databaseMocks.getStudyById.mockResolvedValue(details());
    databaseMocks.getStudyMemberRole.mockResolvedValue(null);
    databaseMocks.incrementStudyViews.mockResolvedValue(undefined);
    databaseMocks.listStudyChapters.mockResolvedValue([chapter()]);
    databaseMocks.listStudyMembers.mockResolvedValue([]);

    const app = express();
    app.use(express.json());
    app.use(createStudiesRouter({
      requireTrustedWriteOriginMiddleware: (_req, _res, next) => next(),
    }));

    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const address = server.address();
        if (!address || typeof address === 'string') throw new Error('Expected test server to listen');
        baseUrl = `http://127.0.0.1:${address.port}`;
        resolve();
      });
    });
  });

  afterEach(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  });

  it('lists public studies and validates search queries', async () => {
    databaseMocks.listPublicStudies.mockResolvedValue({
      items: [details()],
      total: 1,
    });

    const response = await fetch(`${baseUrl}/api/studies?q=opening&hot=1`);
    expect(response.status).toBe(200);
    expect(databaseMocks.listPublicStudies).toHaveBeenCalledWith(expect.objectContaining({
      query: 'opening',
      hot: true,
    }));
    expect(response.headers.get('cache-control')).toBe('public, max-age=15, stale-while-revalidate=60');

    const cached = await fetch(`${baseUrl}/api/studies?q=opening&hot=1`);
    expect(cached.status).toBe(200);
    expect(databaseMocks.listPublicStudies).toHaveBeenCalledTimes(1);

    authMocks.getAuthenticatedUser.mockResolvedValue(AUTH_USER);
    databaseMocks.getStudyDetails.mockResolvedValue(details({ callerRole: 'owner' }));
    databaseMocks.getStudyMemberRole.mockResolvedValue('owner');
    databaseMocks.likeStudy.mockResolvedValue({ liked: true, likesCount: 1 });
    const likeResponse = await fetch(`${baseUrl}/api/studies/study-1/like`, { method: 'POST' });
    expect(likeResponse.status).toBe(200);

    const afterLike = await fetch(`${baseUrl}/api/studies?q=opening&hot=1`);
    expect(afterLike.status).toBe(200);
    expect(databaseMocks.listPublicStudies).toHaveBeenCalledTimes(2);

    authMocks.getAuthenticatedUser.mockResolvedValue(null);

    const invalid = await fetch(`${baseUrl}/api/studies?q=a`);
    expect(invalid.status).toBe(400);

    const unauthMe = await fetch(`${baseUrl}/api/studies?author=me`);
    expect(unauthMe.status).toBe(401);

    authMocks.getAuthenticatedUser.mockResolvedValue(AUTH_USER);
    const me = await fetch(`${baseUrl}/api/studies?author=me`);
    expect(me.status).toBe(200);
    expect(databaseMocks.listStudiesForMember).toHaveBeenCalledWith('user-1', 20, 0);
  });

  it('returns 404 for private studies to non-members and tracks public views', async () => {
    databaseMocks.getStudyDetails.mockResolvedValue(details({ visibility: 'private', callerRole: null }));
    const privateResponse = await fetch(`${baseUrl}/api/studies/study-1`);
    expect(privateResponse.status).toBe(404);
    expect(databaseMocks.incrementStudyViews).not.toHaveBeenCalled();

    databaseMocks.getStudyDetails.mockResolvedValue(details({ visibility: 'public', callerRole: null }));
    const publicResponse = await fetch(`${baseUrl}/api/studies/study-1`);
    expect(publicResponse.status).toBe(200);
    expect(databaseMocks.incrementStudyViews).toHaveBeenCalledWith('study-1');

    databaseMocks.incrementStudyViews.mockClear();
    authMocks.getAuthenticatedUser.mockResolvedValue(AUTH_USER);
    databaseMocks.getStudyDetails.mockResolvedValue(details({ visibility: 'public', callerRole: 'owner' }));
    const ownerResponse = await fetch(`${baseUrl}/api/studies/study-1`);
    expect(ownerResponse.status).toBe(200);
    expect(databaseMocks.incrementStudyViews).not.toHaveBeenCalled();
  });

  it('creates a study with defaults, and requires authentication', async () => {
    const unauth = await fetch(`${baseUrl}/api/studies`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'My Study' }),
    });
    expect(unauth.status).toBe(401);

    authMocks.getAuthenticatedUser.mockResolvedValue(AUTH_USER);
    databaseMocks.createStudy.mockResolvedValue({ id: 'study-1' });

    const response = await fetch(`${baseUrl}/api/studies`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'My Study' }),
    });
    expect(response.status).toBe(201);
    expect(databaseMocks.createStudy).toHaveBeenCalledWith(expect.objectContaining({
      ownerUserId: 'user-1',
      name: 'My Study',
      visibility: 'private',
      initialChapter: expect.objectContaining({
        title: 'Chapter 1',
        source: 'init',
        position: getInitialStudyPosition().position,
      }),
    }));

    const invalid = await fetch(`${baseUrl}/api/studies`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: '', chapter: { title: 'x', position: '8/8/8/8/8/8/8/8 w' } }),
    });
    expect(invalid.status).toBe(400);
  });

  it('enforces permissions and revision conflicts on metadata updates', async () => {
    authMocks.getAuthenticatedUser.mockResolvedValue(CONTRIBUTOR);
    databaseMocks.getStudyMemberRole.mockResolvedValue('contributor');

    const visibilityChange = await fetch(`${baseUrl}/api/studies/study-1`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ visibility: 'public', expectedRevision: 1 }),
    });
    expect(visibilityChange.status).toBe(403);

    databaseMocks.updateStudyMeta.mockResolvedValue({ status: 'conflict', revision: 4 });
    const conflict = await fetch(`${baseUrl}/api/studies/study-1`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Renamed', expectedRevision: 1 }),
    });
    expect(conflict.status).toBe(409);
    const conflictBody = await conflict.json() as { revision: number };
    expect(conflictBody.revision).toBe(4);

    databaseMocks.updateStudyMeta.mockResolvedValue({ status: 'ok', revision: 2 });
    const okResponse = await fetch(`${baseUrl}/api/studies/study-1`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Renamed', expectedRevision: 1 }),
    });
    expect(okResponse.status).toBe(200);
  });

  it('handles chapter validation, conflicts, and last-chapter protection', async () => {
    authMocks.getAuthenticatedUser.mockResolvedValue(AUTH_USER);
    databaseMocks.getStudyMemberRole.mockResolvedValue('owner');
    databaseMocks.getStudyChapter.mockResolvedValue(chapter());

    databaseMocks.updateStudyChapter.mockResolvedValue({
      status: 'conflict',
      revision: 5,
    });
    const conflictResponse = await fetch(`${baseUrl}/api/studies/study-1/chapters/chapter-1`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Stale save', expectedRevision: 1 }),
    });
    expect(conflictResponse.status).toBe(409);

    databaseMocks.deleteStudyChapter.mockResolvedValue({ status: 'last_chapter' });
    const lastDelete = await fetch(`${baseUrl}/api/studies/study-1/chapters/chapter-1`, {
      method: 'DELETE',
    });
    expect(lastDelete.status).toBe(400);

    databaseMocks.reorderStudyChapters.mockResolvedValue({ status: 'invalid_order' });
    const reorder = await fetch(`${baseUrl}/api/studies/study-1/chapters/reorder`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chapterIds: ['missing'] }),
    });
    expect(reorder.status).toBe(400);
  });

  it('exports and imports PGN with visibility checks and structured errors', async () => {
    databaseMocks.getStudyDetails.mockResolvedValue(details({ visibility: 'private', callerRole: null }));
    const hidden = await fetch(`${baseUrl}/api/studies/study-1/pgn`);
    expect(hidden.status).toBe(404);

    databaseMocks.getStudyDetails.mockResolvedValue(details({ visibility: 'public', callerRole: null }));
    const exported = await fetch(`${baseUrl}/api/studies/study-1/pgn?chapterId=chapter-1`);
    expect(exported.status).toBe(200);
    expect(exported.headers.get('content-type')).toContain('text/plain');
    expect(exported.headers.get('content-disposition')).toContain('attachment; filename="test-study.pgn"');
    expect(await exported.text()).toContain('[Variant "Makruk"]');

    authMocks.getAuthenticatedUser.mockResolvedValue(AUTH_USER);
    databaseMocks.getStudyMemberRole.mockResolvedValue('owner');
    const invalidImport = await fetch(`${baseUrl}/api/studies/study-1/pgn`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        pgn: `[SetUp "1"]\n[FEN "${getInitialStudyPosition().position}"]\n\n1. a1a8 *`,
      }),
    });
    expect(invalidImport.status).toBe(400);
    const invalidBody = await invalidImport.json() as { errors: Array<{ moveIndex: number }> };
    expect(invalidBody.errors[0].moveIndex).toBe(1);

    databaseMocks.importStudyChapters.mockResolvedValue({ status: 'ok', revision: 2, chapterCount: 1 });
    const validImport = await fetch(`${baseUrl}/api/studies/study-1/pgn`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pgn: `[ChapterTitle "Fresh"]\n\n*` }),
    });
    expect(validImport.status).toBe(201);
    expect(databaseMocks.importStudyChapters).toHaveBeenCalledTimes(1);
  });

  it('likes, unlikes, and manages members with owner checks', async () => {
    authMocks.getAuthenticatedUser.mockResolvedValue(AUTH_USER);
    databaseMocks.getStudyDetails.mockResolvedValue(details({ visibility: 'public', callerRole: 'owner' }));
    databaseMocks.getStudyMemberRole.mockResolvedValue('owner');
    databaseMocks.likeStudy.mockResolvedValue({ liked: true, likesCount: 1 });
    databaseMocks.unlikeStudy.mockResolvedValue({ liked: false, likesCount: 0 });

    const likeResponse = await fetch(`${baseUrl}/api/studies/study-1/like`, { method: 'POST' });
    expect(likeResponse.status).toBe(200);
    expect(await likeResponse.json()).toEqual({ liked: true, likesCount: 1 });

    const unlikeResponse = await fetch(`${baseUrl}/api/studies/study-1/like`, { method: 'DELETE' });
    expect(await unlikeResponse.json()).toEqual({ liked: false, likesCount: 0 });

    databaseMocks.getUserById.mockResolvedValue(null);
    databaseMocks.getUserByUsername.mockResolvedValue({ id: 'user-2', username: 'contributor' });
    databaseMocks.addStudyMember.mockResolvedValue({ status: 'ok', revision: 2 });
    const addMember = await fetch(`${baseUrl}/api/studies/study-1/members`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ usernameOrUserId: 'contributor', role: 'contributor' }),
    });
    expect(addMember.status).toBe(201);
    expect(databaseMocks.addStudyMember).toHaveBeenCalledWith('study-1', 'user-2', 'contributor');

    databaseMocks.removeStudyMember.mockResolvedValue({ status: 'owner' });
    const selfRemove = await fetch(`${baseUrl}/api/studies/study-1/members/user-1`, { method: 'DELETE' });
    expect(selfRemove.status).toBe(400);

    const readerResponse = await (async () => {
      databaseMocks.getStudyMemberRole.mockResolvedValue('reader');
      authMocks.getAuthenticatedUser.mockResolvedValue(CONTRIBUTOR);
      return fetch(`${baseUrl}/api/studies/study-1/members`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usernameOrUserId: 'someone', role: 'reader' }),
      });
    })();
    expect(readerResponse.status).toBe(403);
  });
});
