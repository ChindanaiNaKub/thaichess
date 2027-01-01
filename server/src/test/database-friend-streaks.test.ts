import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

describe('database friend streaks', () => {
  let tempDir: string;
  const originalTursoDatabaseUrl = process.env.TURSO_DATABASE_URL;
  const originalTursoAuthToken = process.env.TURSO_AUTH_TOKEN;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'thaichess-friend-streaks-'));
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
    await database.upsertUserByEmail({ id: 'friend-a', email: 'frienda@example.com', role: 'user' });
    await database.upsertUserByEmail({ id: 'friend-b', email: 'friendb@example.com', role: 'user' });
    const { db } = await import('../database/connection');
    await db.execute({ sql: "UPDATE users SET username = 'alice' WHERE id = 'friend-a'", args: [] });
    await db.execute({ sql: "UPDATE users SET username = 'bob' WHERE id = 'friend-b'", args: [] });
    return database;
  }

  async function qualifyBoth(database: Awaited<ReturnType<typeof setup>>, day: string) {
    await database.qualifyDailyStreak('friend-a', day);
    await database.advanceFriendStreaksForUser('friend-a', day);
    await database.qualifyDailyStreak('friend-b', day);
    await database.advanceFriendStreaksForUser('friend-b', day);
  }

  it('creates an invite, then rejects own, repeated, and unknown codes', async () => {
    const database = await setup();
    const invite = await database.createFriendStreakInvite('friend-a');
    expect(invite?.inviteCode).toMatch(/^[a-z0-9]{16}$/);

    const own = await database.acceptFriendStreakInvite(invite!.inviteCode, 'friend-a');
    expect(own).toEqual({ ok: false, reason: 'own_invite' });

    const accepted = await database.acceptFriendStreakInvite(invite!.inviteCode, 'friend-b');
    expect(accepted.ok).toBe(true);
    if (accepted.ok) {
      expect(accepted.record.partnerUserId).toBe('friend-b');
      expect(accepted.record.partnerLabel).toBe('bob');
    }

    const repeat = await database.acceptFriendStreakInvite(invite!.inviteCode, 'friend-b');
    expect(repeat).toEqual({ ok: false, reason: 'already_accepted' });

    const missing = await database.acceptFriendStreakInvite('0000000000000000', 'friend-b');
    expect(missing).toEqual({ ok: false, reason: 'not_found' });
  });

  it('lets only one concurrent accept claim the invite', async () => {
    const database = await setup();
    await database.upsertUserByEmail({ id: 'friend-c', email: 'friendc@example.com', role: 'user' });
    const invite = await database.createFriendStreakInvite('friend-a');

    const results = await Promise.all([
      database.acceptFriendStreakInvite(invite!.inviteCode, 'friend-b'),
      database.acceptFriendStreakInvite(invite!.inviteCode, 'friend-c'),
    ]);
    expect(results.filter((result) => result.ok)).toHaveLength(1);
    expect(results.filter((result) => !result.ok && result.reason === 'already_accepted')).toHaveLength(1);
  });

  it('only advances after both friends qualify on the same day', async () => {
    const database = await setup();
    const invite = await database.createFriendStreakInvite('friend-a');
    await database.acceptFriendStreakInvite(invite!.inviteCode, 'friend-b');

    await database.qualifyDailyStreak('friend-a', '2026-12-01');
    await database.advanceFriendStreaksForUser('friend-a', '2026-12-01');
    const beforePartner = (await database.listFriendStreaksForUser('friend-a'))[0];
    expect(beforePartner.currentStreak).toBe(0);
    expect(beforePartner.lastDay).toBeNull();

    await database.qualifyDailyStreak('friend-b', '2026-12-01');
    await database.advanceFriendStreaksForUser('friend-b', '2026-12-01');
    const afterPartner = (await database.listFriendStreaksForUser('friend-a'))[0];
    expect(afterPartner).toMatchObject({ currentStreak: 1, longestStreak: 1, lastDay: '2026-12-01' });
  });

  it('counts once per day and never exceeds a single increment', async () => {
    const database = await setup();
    const invite = await database.createFriendStreakInvite('friend-a');
    await database.acceptFriendStreakInvite(invite!.inviteCode, 'friend-b');

    await qualifyBoth(database, '2026-12-01');
    await database.advanceFriendStreaksForUser('friend-b', '2026-12-01');
    await database.qualifyDailyStreak('friend-b', '2026-12-01');
    await database.advanceFriendStreaksForUser('friend-b', '2026-12-01');

    const streak = (await database.listFriendStreaksForUser('friend-a'))[0];
    expect(streak).toMatchObject({ currentStreak: 1, lastDay: '2026-12-01' });
  });

  it('forgives a missed day together, then restarts after a longer gap', async () => {
    const database = await setup();
    const invite = await database.createFriendStreakInvite('friend-a');
    await database.acceptFriendStreakInvite(invite!.inviteCode, 'friend-b');

    await qualifyBoth(database, '2026-12-01');
    await qualifyBoth(database, '2026-12-02');
    await qualifyBoth(database, '2026-12-04');
    expect((await database.listFriendStreaksForUser('friend-a'))[0]).toMatchObject({
      currentStreak: 3,
      longestStreak: 3,
      lastDay: '2026-12-04',
    });

    await qualifyBoth(database, '2026-12-08');
    expect((await database.listFriendStreaksForUser('friend-a'))[0]).toMatchObject({
      currentStreak: 1,
      longestStreak: 3,
      lastDay: '2026-12-08',
    });
  });
});
