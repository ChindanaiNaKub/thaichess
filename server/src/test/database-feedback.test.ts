import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

describe('database feedback moderation queries', () => {
  let tempDir: string;
  const originalTursoDatabaseUrl = process.env.TURSO_DATABASE_URL;
  const originalTursoAuthToken = process.env.TURSO_AUTH_TOKEN;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'thaichess-feedback-'));
    process.env.DATA_DIR = tempDir;
    process.env.TURSO_DATABASE_URL = '';
    process.env.TURSO_AUTH_TOKEN = '';
  });

  afterEach(() => {
    vi.resetModules();
    delete process.env.DATA_DIR;
    if (originalTursoDatabaseUrl === undefined) delete process.env.TURSO_DATABASE_URL;
    else process.env.TURSO_DATABASE_URL = originalTursoDatabaseUrl;
    if (originalTursoAuthToken === undefined) delete process.env.TURSO_AUTH_TOKEN;
    else process.env.TURSO_AUTH_TOKEN = originalTursoAuthToken;
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('shows moderated feedback to admins but not to the public list', async () => {
    const database = await import('../database');
    await database.initDatabase();
    await database.saveFeedback({
      type: 'bug',
      message: 'broken page',
      page: '/play',
      userAgent: 'test',
      ip: '127.0.0.1',
    });

    const before = await database.getFeedbackForAdmin(20, 0, 'bug');
    expect(before).toHaveLength(1);
    expect(await database.moderateFeedback(before[0]!.id, 'admin-1', 'spam')).toBe(true);

    expect(await database.getFeedback(20, 0, 'bug')).toHaveLength(0);
    expect(await database.getFeedbackForAdmin(20, 0, 'bug')).toHaveLength(1);
    expect(await database.getFeedbackCountForAdmin('bug')).toBe(1);
  });
});
