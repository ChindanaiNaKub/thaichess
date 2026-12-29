import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { getInitialStudyPosition } from '../../../shared/study';
import { registerStudySocketHandlers, resetStudySocketState } from '../studySocket';
import type { AuthUser } from '../database';

type Handler = (...args: unknown[]) => unknown;

interface FakeSocket {
  id: string;
  data: { authUser: AuthUser | null; playerId: string };
  handlers: Map<string, Handler[]>;
  rooms: Set<string>;
  on: (event: string, handler: Handler) => void;
  join: (room: string) => void;
  leave: (room: string) => void;
  emit: (event: string, payload: unknown) => void;
  trigger: (event: string, ...args: unknown[]) => Promise<unknown[]>;
}

function createFakeSocket(id: string, authUser: AuthUser | null): FakeSocket {
  const handlers = new Map<string, Handler[]>();
  const rooms = new Set<string>();
  return {
    id,
    data: { authUser, playerId: authUser?.id ?? `guest_${id}` },
    handlers,
    rooms,
    on: (event, handler) => {
      handlers.set(event, [...(handlers.get(event) ?? []), handler]);
    },
    join: (room) => rooms.add(room),
    leave: (room) => rooms.delete(room),
    emit: () => undefined,
    async trigger(event, ...args) {
      const list = handlers.get(event) ?? [];
      return Promise.all(list.map((handler) => handler(...args)));
    },
  };
}

function createFakeIo() {
  const emitted: Array<{ room: string; event: string; payload: unknown }> = [];
  return {
    emitted,
    io: {
      to: (room: string) => ({
        emit: (event: string, payload: unknown) => {
          emitted.push({ room, event, payload });
        },
      }),
    },
  };
}

function user(id: string, username: string): AuthUser {
  return {
    id,
    name: username,
    email: `${id}@example.com`,
    email_verified: true,
    twoFactorEnabled: false,
    image: null,
    username,
    role: 'user',
    fair_play_status: 'clear',
    rated_restricted_at: null,
    rated_restriction_note: null,
    rating: 500,
    rated_games: 0,
    wins: 0,
    losses: 0,
    draws: 0,
    created_at: 0,
    updated_at: 0,
    last_login_at: null,
  };
}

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

function emitWithAck<T>(socket: FakeSocket, event: string, payload: unknown): Promise<T> {
  return new Promise((resolve) => {
    void socket.trigger(event, payload, (result: T) => resolve(result));
  });
}

describe('study socket handlers', () => {
  let tempDir: string;
  const originalTursoDatabaseUrl = process.env.TURSO_DATABASE_URL;
  const originalTursoAuthToken = process.env.TURSO_AUTH_TOKEN;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'thaichess-study-socket-'));
    process.env.DATA_DIR = tempDir;
    process.env.TURSO_DATABASE_URL = '';
    process.env.TURSO_AUTH_TOKEN = '';
    resetStudySocketState();
  });

  afterEach(() => {
    delete process.env.DATA_DIR;
    if (originalTursoDatabaseUrl === undefined) delete process.env.TURSO_DATABASE_URL;
    else process.env.TURSO_DATABASE_URL = originalTursoDatabaseUrl;
    if (originalTursoAuthToken === undefined) delete process.env.TURSO_AUTH_TOKEN;
    else process.env.TURSO_AUTH_TOKEN = originalTursoAuthToken;
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  async function setupStudy(visibility: 'public' | 'private' = 'public') {
    const database = await import('../database');
    await database.initDatabase();
    await database.upsertUserByEmail({ id: 'owner', email: 'owner@example.com', role: 'user' });
    await database.upsertUserByEmail({ id: 'contributor', email: 'contributor@example.com', role: 'user' });
    await database.upsertUserByEmail({ id: 'reader', email: 'reader@example.com', role: 'user' });
    const created = await database.createStudy({
      ownerUserId: 'owner',
      name: 'Socket Study',
      description: '',
      visibility,
      topics: [],
      initialChapter: initialChapter(),
    });
    if (visibility === 'private') {
      await database.addStudyMember(created.id, 'contributor', 'contributor');
      await database.addStudyMember(created.id, 'reader', 'reader');
    } else {
      await database.addStudyMember(created.id, 'contributor', 'contributor');
      await database.addStudyMember(created.id, 'reader', 'reader');
    }
    const details = await database.getStudyDetails(created.id, 'owner');
    return {
      database,
      studyId: created.id,
      chapterId: details!.chapters[0].id,
      revision: details!.revision,
    };
  }

  it('authorizes joins by visibility and broadcasts presence', async () => {
    const { studyId } = await setupStudy('private');
    const { io, emitted } = createFakeIo();

    const guest = createFakeSocket('guest-1', null);
    registerStudySocketHandlers(guest as never, io as never);
    const guestAck = await emitWithAck<{ ok: boolean }>(guest, 'study_join', { studyId });
    expect(guestAck.ok).toBe(false);

    const reader = createFakeSocket('reader-socket', user('reader', 'reader'));
    registerStudySocketHandlers(reader as never, io as never);
    const readerAck = await emitWithAck<{ ok: boolean; online: unknown[] }>(reader, 'study_join', { studyId });
    expect(readerAck.ok).toBe(true);
    expect(readerAck.online).toHaveLength(1);
    expect(reader.rooms.has(`study:${studyId}`)).toBe(true);

    const owner = createFakeSocket('owner-socket', user('owner', 'owner'));
    registerStudySocketHandlers(owner as never, io as never);
    const ownerAck = await emitWithAck<{ ok: boolean; online: unknown[] }>(owner, 'study_join', { studyId });
    expect(ownerAck.ok).toBe(true);
    expect(ownerAck.online).toHaveLength(2);
    expect(emitted.some((entry) => entry.event === 'study_presence' && entry.room === `study:${studyId}`)).toBe(true);
  });

  it('allows contributors to broadcast updates and rejects readers and conflicts', async () => {
    const { studyId, chapterId, revision } = await setupStudy('public');
    const { io, emitted } = createFakeIo();

    const contributor = createFakeSocket('contributor-socket', user('contributor', 'contributor'));
    registerStudySocketHandlers(contributor as never, io as never);
    await emitWithAck(contributor, 'study_join', { studyId });

    const updateAck = await emitWithAck<{ ok: boolean; revision?: number }>(
      contributor,
      'study_chapter_update',
      {
        studyId,
        chapterId,
        tree: [],
        title: 'Updated title',
        hideMoves: false,
        expectedRevision: revision,
      },
    );
    expect(updateAck.ok).toBe(true);
    expect(updateAck.revision).toBeGreaterThan(revision);
    expect(emitted.some((entry) => entry.event === 'study_updated' && entry.room === `study:${studyId}`)).toBe(true);

    const staleAck = await emitWithAck<{ ok: boolean; error?: string; revision?: number }>(
      contributor,
      'study_chapter_update',
      {
        studyId,
        chapterId,
        tree: [],
        expectedRevision: revision,
      },
    );
    expect(staleAck).toMatchObject({ ok: false, error: 'conflict' });
    expect(staleAck.revision).toBeGreaterThan(revision);

    const reader = createFakeSocket('reader-socket', user('reader', 'reader'));
    registerStudySocketHandlers(reader as never, io as never);
    await emitWithAck(reader, 'study_join', { studyId });
    const forbiddenAck = await emitWithAck<{ ok: boolean; error?: string }>(
      reader,
      'study_chapter_update',
      {
        studyId,
        chapterId,
        tree: [],
        expectedRevision: updateAck.revision,
      },
    );
    expect(forbiddenAck).toMatchObject({ ok: false, error: 'forbidden' });

    const guest = createFakeSocket('guest-socket', null);
    registerStudySocketHandlers(guest as never, io as never);
    await emitWithAck(guest, 'study_join', { studyId });
    const guestForbidden = await emitWithAck<{ ok: boolean; error?: string }>(
      guest,
      'study_chapter_update',
      { studyId, chapterId, tree: [], expectedRevision: updateAck.revision },
    );
    expect(guestForbidden).toMatchObject({ ok: false, error: 'forbidden' });
  });

  it('enforces chat permissions and rate limits, and cleans up presence on disconnect', async () => {
    const { studyId, chapterId } = await setupStudy('public');
    const { io, emitted } = createFakeIo();

    const owner = createFakeSocket('owner-socket', user('owner', 'owner'));
    registerStudySocketHandlers(owner as never, io as never);
    await emitWithAck(owner, 'study_join', { studyId });

    const sendResult = await new Promise<{ ok: boolean; message?: { text: string } }>((resolve) => {
      void owner.trigger('study_chat_send', { studyId, text: 'Hello <b>world</b>' }, resolve);
    });
    expect(sendResult.ok).toBe(true);
    expect(sendResult.message?.text).toBe('Hello <b>world</b>');
    expect(emitted.some((entry) => entry.event === 'study_chat_message')).toBe(true);

    const rateLimited = await new Promise<{ ok: boolean; error?: string }>((resolve) => {
      void owner.trigger('study_chat_send', { studyId, text: 'Another' }, resolve);
    });
    expect(rateLimited).toMatchObject({ ok: false, error: 'rate_limited' });

    const guest = createFakeSocket('guest-socket', null);
    registerStudySocketHandlers(guest as never, io as never);
    await emitWithAck(guest, 'study_join', { studyId });
    const guestChat = await new Promise<{ ok: boolean; error?: string }>((resolve) => {
      void guest.trigger('study_chat_send', { studyId, text: 'Hi' }, resolve);
    });
    expect(guestChat).toMatchObject({ ok: false, error: 'forbidden' });

    const reader = createFakeSocket('reader-socket', user('reader', 'reader'));
    registerStudySocketHandlers(reader as never, io as never);
    await emitWithAck(reader, 'study_join', { studyId });
    expect(reader.rooms.has(`study:${studyId}`)).toBe(true);

    await owner.trigger('disconnect');
    const lastPresence = emitted.filter((entry) => entry.event === 'study_presence').at(-1);
    expect(lastPresence?.payload).toMatchObject({ studyId });
    const presencePayload = lastPresence?.payload as { online?: Array<{ userId: string }> } | undefined;
    expect(presencePayload?.online?.some((member) => member.userId === 'owner')).toBe(false);

    const tree = await import('../database').then((db) => db.listStudyChapters(studyId));
    expect(tree[0].id).toBe(chapterId);
  });
});
