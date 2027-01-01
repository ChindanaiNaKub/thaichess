import fs from 'fs';
import os from 'os';
import path from 'path';
import { createClient } from '@libsql/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

describe('better-auth database schema', () => {
  let tempDir: string;
  const originalEnv = {
    AUTH_SECRET: process.env.AUTH_SECRET,
    BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET,
    BETTER_AUTH_URL: process.env.BETTER_AUTH_URL,
    DATA_DIR: process.env.DATA_DIR,
    GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,
    NODE_ENV: process.env.NODE_ENV,
    SITE_URL: process.env.SITE_URL,
    TURSO_AUTH_TOKEN: process.env.TURSO_AUTH_TOKEN,
    TURSO_DATABASE_URL: process.env.TURSO_DATABASE_URL,
  };

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'thaichess-better-auth-'));
    process.env.DATA_DIR = tempDir;
    process.env.NODE_ENV = 'test';
    process.env.TURSO_AUTH_TOKEN = '';
    process.env.TURSO_DATABASE_URL = '';
  });

  afterEach(() => {
    vi.resetModules();

    for (const [key, value] of Object.entries(originalEnv)) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }

    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('creates the better-auth tables and required user profile columns', async () => {
    const database = await import('../database');

    await database.initDatabase();

    const client = createClient({
      url: `file:${path.join(tempDir, 'thaichess.db')}`,
    });

    const tableInfo = await client.execute('PRAGMA table_info(users)');
    const userColumns = new Set(tableInfo.rows.map((row) => String(row.name)));

    expect(userColumns.has('name')).toBe(true);
    expect(userColumns.has('image')).toBe(true);
    expect(userColumns.has('email_verified')).toBe(true);
    expect(userColumns.has('twoFactorEnabled')).toBe(true);
    expect(userColumns.has('username_updated_at')).toBe(true);

    const tables = await client.execute(`
      SELECT name
      FROM sqlite_master
      WHERE type = 'table'
        AND name IN ('accounts', 'auth_sessions', 'twoFactor', 'verifications')
      ORDER BY name
    `);

    expect(tables.rows.map((row) => String(row.name))).toEqual([
      'accounts',
      'auth_sessions',
      'twoFactor',
      'verifications',
    ]);
  });

  it('rejects case-variant duplicate usernames and invalid enum values', async () => {
    const database = await import('../database');
    await database.initDatabase();
    const client = database.getDatabaseConfig().client;

    await client.execute({
      sql: `INSERT INTO users (id, email, username) VALUES (?, ?, ?)`,
      args: ['case-a', 'case-a@example.com', 'Alice'],
    });
    await expect(client.execute({
      sql: `INSERT INTO users (id, email, username) VALUES (?, ?, ?)`,
      args: ['case-b', 'case-b@example.com', 'alice'],
    })).rejects.toThrow(/UNIQUE/i);
    await expect(client.execute({
      sql: `INSERT INTO users (id, email, role) VALUES (?, ?, ?)`,
      args: ['bad-role', 'bad-role@example.com', 'root'],
    })).rejects.toThrow(/Invalid user role/);
  });

  it('resolves legacy case-variant usernames before creating the unique index', async () => {
    const database = await import('../database');
    await database.initDatabase();
    const client = database.getDatabaseConfig().client;

    await client.execute('DROP INDEX idx_users_username_nocase');
    await client.execute({
      sql: 'DELETE FROM schema_migrations WHERE id = ?',
      args: ['users-username-nocase-unique-v1'],
    });
    await client.execute({
      sql: `INSERT INTO users (id, email, username) VALUES (?, ?, ?)`,
      args: ['legacy-a', 'legacy-a@example.com', 'LegacyName'],
    });
    await client.execute({
      sql: `INSERT INTO users (id, email, username) VALUES (?, ?, ?)`,
      args: ['legacy-b', 'legacy-b@example.com', 'legacyname'],
    });

    await database.initDatabase();
    const rows = await client.execute('SELECT id, username FROM users ORDER BY id');
    const usernames = rows.rows.map((row) => String(row.username));
    expect(new Set(usernames.map((name) => name.toLowerCase())).size).toBe(usernames.length);
    const index = await client.execute(
      "SELECT name FROM sqlite_master WHERE type = 'index' AND name = 'idx_users_username_nocase'",
    );
    expect(index.rows).toHaveLength(1);
  });

  it('rejects orphan child rows that have no parent user or game', async () => {
    const database = await import('../database');
    await database.initDatabase();
    const client = database.getDatabaseConfig().client;

    await expect(client.execute({
      sql: 'INSERT INTO puzzle_progress (user_id, puzzle_id) VALUES (?, ?)',
      args: ['missing-user', 1],
    })).rejects.toThrow(/Foreign key violation/);
    await expect(client.execute({
      sql: 'INSERT INTO game_positions (game_id, ply, position_hash, result) VALUES (?, ?, ?, ?)',
      args: ['missing-game', 0, 'hash', 'white'],
    })).rejects.toThrow(/Foreign key violation/);
  });

  it('can initialize better-auth social sign-in without schema lookup errors', async () => {
    process.env.AUTH_SECRET = 'test-auth-secret-0123456789abcdef';
    process.env.BETTER_AUTH_SECRET = 'test-better-auth-secret-0123456789abcdef';
    process.env.BETTER_AUTH_URL = 'http://localhost:3000';
    process.env.SITE_URL = 'http://localhost:3000';
    process.env.GOOGLE_CLIENT_ID = 'test-google-client-id';
    process.env.GOOGLE_CLIENT_SECRET = 'test-google-client-secret';

    const database = await import('../database');
    const { auth } = await import('../betterAuth');

    await database.initDatabase();

    const response = await auth.api.signInSocial({
      body: {
        provider: 'google',
        callbackURL: 'http://localhost:5173/account',
        disableRedirect: true,
      },
      headers: new Headers({
        origin: 'http://localhost:3000',
      }),
    });

    expect(response.redirect).toBe(false);
    expect(response.url).toContain('accounts.google.com');
  });
});
