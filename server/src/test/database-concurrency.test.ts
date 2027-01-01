import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

describe('database concurrency and idempotency', () => {
  let tempDir: string;
  const originalTursoDatabaseUrl = process.env.TURSO_DATABASE_URL;
  const originalTursoAuthToken = process.env.TURSO_AUTH_TOKEN;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'thaichess-db-concurrency-'));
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

  async function seedRatedUsers(database: typeof import('../database'), suffix: string) {
    await database.upsertUserByEmail({
      id: `white-${suffix}`,
      email: `white-${suffix}@example.com`,
      role: 'user',
    });
    await database.upsertUserByEmail({
      id: `black-${suffix}`,
      email: `black-${suffix}@example.com`,
      role: 'user',
    });
  }

  function ratedGameArgs(id: string, whiteUserId: string, blackUserId: string, result: 'white' | 'black' = 'white') {
    return {
      id,
      result,
      resultReason: 'checkmate',
      whiteUserId,
      blackUserId,
      rated: true,
      gameMode: 'quick_play',
      timeControl: { initial: 300, increment: 0 },
      moves: [],
      finalBoard: [],
      moveCount: 0,
    };
  }

  it('saves a concurrently duplicated game once and applies Elo once', async () => {
    const database = await import('../database');
    await database.initDatabase();
    await seedRatedUsers(database, 'dup');

    const results = await Promise.all([
      database.saveCompletedGame(ratedGameArgs('same-game', 'white-dup', 'black-dup')),
      database.saveCompletedGame(ratedGameArgs('same-game', 'white-dup', 'black-dup')),
    ]);

    const persistences = results.map((result) => result.persistence).sort();
    expect(persistences).toEqual(['duplicate', 'saved']);

    const white = await database.getUserById('white-dup');
    const black = await database.getUserById('black-dup');
    expect(white?.rated_games).toBe(1);
    expect(black?.rated_games).toBe(1);
    expect(white?.wins).toBe(1);
    expect(black?.losses).toBe(1);
    expect(white?.rating).toBe(512);
    expect(black?.rating).toBe(488);

    const client = database.getDatabaseConfig().client;
    const gameRows = await client.execute({ sql: 'SELECT id FROM games WHERE id = ?', args: ['same-game'] });
    expect(gameRows.rows).toHaveLength(1);
    const positionRows = await client.execute({
      sql: 'SELECT ply FROM game_positions WHERE game_id = ? ORDER BY ply',
      args: ['same-game'],
    });
    expect(positionRows.rows.map((row) => Number(row.ply))).toEqual([0]);
  });

  it('keeps the original game row when a duplicate id is saved with different data', async () => {
    const database = await import('../database');
    await database.initDatabase();
    await seedRatedUsers(database, 'overwrite');

    const first = await database.saveCompletedGame(ratedGameArgs('stable-game', 'white-overwrite', 'black-overwrite', 'white'));
    expect(first.persistence).toBe('saved');

    const second = await database.saveCompletedGame(ratedGameArgs('stable-game', 'white-overwrite', 'black-overwrite', 'black'));
    expect(second.persistence).toBe('duplicate');

    const game = await database.getGame('stable-game');
    expect(game?.result).toBe('white');

    const white = await database.getUserById('white-overwrite');
    const black = await database.getUserById('black-overwrite');
    expect(white?.rated_games).toBe(1);
    expect(black?.rated_games).toBe(1);
  });

  it('saves two different concurrent rated games for the same player and applies both ratings', async () => {
    const database = await import('../database');
    await database.initDatabase();
    await seedRatedUsers(database, 'multi-a');
    await database.upsertUserByEmail({
      id: 'black-multi-b',
      email: 'black-multi-b@example.com',
      role: 'user',
    });

    const results = await Promise.all([
      database.saveCompletedGame(ratedGameArgs('game-multi-1', 'white-multi-a', 'black-multi-a')),
      database.saveCompletedGame(ratedGameArgs('game-multi-2', 'white-multi-a', 'black-multi-b')),
    ]);

    expect(results.map((result) => result.persistence)).toEqual(['saved', 'saved']);
    const white = await database.getUserById('white-multi-a');
    expect(white?.rated_games).toBe(2);
    expect(white?.wins).toBe(2);
  });

  it('keeps one open fair-play case for concurrent events', async () => {
    const database = await import('../database');
    await database.initDatabase();
    await database.upsertUserByEmail({
      id: 'fair-user',
      email: 'fair@example.com',
      role: 'user',
    });

    const [first, second] = await Promise.all([
      database.recordFairPlayEvent({ userId: 'fair-user', type: 'analysis_blocked', gameId: 'g1' }),
      database.recordFairPlayEvent({ userId: 'fair-user', type: 'user_reported', gameId: 'g2' }),
    ]);

    expect(first.event).not.toBeNull();
    expect(second.event).not.toBeNull();
    expect(first.caseId).toBeTruthy();
    expect(second.caseId).toBe(first.caseId);

    const openCases = await database.getFairPlayCases(10, 0, 'open');
    expect(openCases).toHaveLength(1);
    expect(openCases[0]?.event_count).toBe(2);
  });

  it('rejects invalid fair-play transitions and preserves the first restriction timestamp', async () => {
    const database = await import('../database');
    await database.initDatabase();
    await database.upsertUserByEmail({
      id: 'mod-user',
      email: 'mod@example.com',
      role: 'user',
    });

    const recorded = await database.recordFairPlayEvent({
      userId: 'mod-user',
      type: 'analysis_blocked',
      gameId: 'mod-game',
    });
    const caseId = recorded.caseId!;

    expect(await database.restrictUserForFairPlay(caseId, 'admin', 'first')).toBe(true);
    const restricted = await database.getUserById('mod-user');
    expect(restricted?.rated_restricted_at).toBeTruthy();

    expect(await database.restrictUserForFairPlay(caseId, 'admin', 'second')).toBe(false);
    expect(await database.dismissFairPlayCase(caseId, 'admin', 'dismiss')).toBe(false);

    const after = await database.getUserById('mod-user');
    expect(after?.rated_restricted_at).toBe(restricted?.rated_restricted_at);
    expect(after?.fair_play_status).toBe('restricted');
  });

  it('runs backfills only once so unverified users stay unverified across restarts', async () => {
    const database = await import('../database');
    await database.initDatabase();

    const client = database.getDatabaseConfig().client;
    await client.execute({
      sql: `INSERT INTO users (id, name, email, email_verified) VALUES (?, ?, ?, 0)`,
      args: ['unverified-user', 'Unverified', 'unverified@example.com'],
    });

    await database.initDatabase();

    const user = await database.getUserById('unverified-user');
    expect(user?.email_verified).toBe(false);

    const migrations = await client.execute({
      sql: `SELECT id FROM schema_migrations WHERE id = ?`,
      args: ['users-email-verified-backfill-v1'],
    });
    expect(migrations.rows).toHaveLength(1);
  });

  it('rejects duplicate game position rows for the same game and ply', async () => {
    const database = await import('../database');
    await database.initDatabase();

    const client = database.getDatabaseConfig().client;
    await client.execute({
      sql: 'INSERT INTO games (id) VALUES (?)',
      args: ['dup-position-game'],
    });
    const insert = {
      sql: `INSERT INTO game_positions (game_id, ply, position_hash, move_uci, result) VALUES (?, ?, ?, ?, ?)`,
      args: ['dup-position-game', 0, 'hash-a', null, 'white'],
    };
    await client.execute(insert);
    await expect(client.execute(insert)).rejects.toThrow(/UNIQUE/i);
  });

  it('deletes a user in one transaction while keeping opponent game history', async () => {
    const database = await import('../database');
    await database.initDatabase();
    await seedRatedUsers(database, 'delete');

    await database.saveCompletedGame(ratedGameArgs('delete-game', 'white-delete', 'black-delete'));
    expect(await database.deleteUser('white-delete')).toBe(true);

    expect(await database.getUserById('white-delete')).toBeNull();
    const game = await database.getGame('delete-game');
    expect(game).not.toBeNull();
    expect(game?.white_user_id).toBeNull();
    expect(game?.black_user_id).toBe('black-delete');
  });

  it('deletes user auth, habit, study, and feedback links in the same transaction', async () => {
    const database = await import('../database');
    await database.initDatabase();
    await database.upsertUserByEmail({ id: 'cleanup-user', email: 'cleanup@example.com', role: 'user' });
    const client = database.getDatabaseConfig().client;

    await client.execute({
      sql: 'INSERT INTO accounts (id, user_id, account_id, provider_id) VALUES (?, ?, ?, ?)',
      args: ['acc-1', 'cleanup-user', 'provider-1', 'google'],
    });
    await client.execute({
      sql: 'INSERT INTO twoFactor (id, secret, backupCodes, userId) VALUES (?, ?, ?, ?)',
      args: ['2fa-1', 'secret', '[]', 'cleanup-user'],
    });
    await client.execute({ sql: 'INSERT INTO daily_streak (user_id) VALUES (?)', args: ['cleanup-user'] });
    await client.execute({
      sql: 'INSERT INTO feedback (message, user_id) VALUES (?, ?)',
      args: ['hello', 'cleanup-user'],
    });
    await client.execute({
      sql: 'INSERT INTO studies (id, owner_user_id, name, visibility, created_at, updated_at) VALUES (?, ?, ?, ?, 1, 1)',
      args: ['study-1', 'cleanup-user', 'Study', 'private'],
    });
    await client.execute({
      sql: 'INSERT INTO study_chapters (id, study_id, title, source, position, order_index, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 0, 1, 1)',
      args: ['chapter-1', 'study-1', 'Chapter', 'init', '{}'],
    });
    await client.execute({
      sql: 'INSERT INTO study_members (study_id, user_id, role, created_at) VALUES (?, ?, ?, 1)',
      args: ['study-1', 'cleanup-user', 'owner'],
    });
    await client.execute({
      sql: 'INSERT INTO study_likes (study_id, user_id, created_at) VALUES (?, ?, 1)',
      args: ['study-1', 'cleanup-user'],
    });

    expect(await database.deleteUser('cleanup-user')).toBe(true);
    for (const table of ['accounts', 'twoFactor', 'daily_streak', 'studies', 'study_chapters', 'study_members', 'study_likes']) {
      const result = await client.execute(`SELECT COUNT(*) AS count FROM ${table}`);
      expect(Number(result.rows[0]?.count)).toBe(0);
    }
    const feedback = await client.execute('SELECT user_id FROM feedback WHERE message = ?', ['hello']);
    expect(feedback.rows[0]?.user_id).toBeNull();
  });

  it('reports the real number of deleted expired sessions', async () => {
    const database = await import('../database');
    await database.initDatabase();
    await database.upsertUserByEmail({ id: 'session-user', email: 'session@example.com', role: 'user' });
    const client = database.getDatabaseConfig().client;
    await client.execute({
      sql: 'INSERT INTO sessions (id, user_id, token_hash, expires_at) VALUES (?, ?, ?, 0)',
      args: ['expired-session', 'session-user', 'expired-token-hash'],
    });

    expect(await database.cleanupExpiredSessions()).toBe(1);
  });

  it('rejects a case-variant duplicate username through updateUsername', async () => {
    const database = await import('../database');
    await database.initDatabase();
    await database.upsertUserByEmail({ id: 'case-first', email: 'case-first@example.com', role: 'user' });
    await database.upsertUserByEmail({ id: 'case-second', email: 'case-second@example.com', role: 'user' });

    expect((await database.updateUsername('case-first', 'CaseUser'))?.username).toBe('CaseUser');
    expect(await database.updateUsername('case-second', 'caseuser')).toBeNull();
    expect((await database.getUserByUsername('CASEUSER'))?.id).toBe('case-first');
  });

  it('enforces the username cooldown inside the update so a second change is rejected', async () => {
    const database = await import('../database');
    await database.initDatabase();
    await database.upsertUserByEmail({
      id: 'rename-user',
      email: 'rename@example.com',
      role: 'user',
    });

    const first = await database.updateUsername('rename-user', 'first_name');
    expect(first?.username).toBe('first_name');

    const second = await database.updateUsername('rename-user', 'second_name');
    expect(second).toBeNull();

    const current = await database.getUserById('rename-user');
    expect(current?.username).toBe('first_name');
  });
});
