import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

describe('database streak reminders', () => {
  let tempDir: string;
  const originalTursoDatabaseUrl = process.env.TURSO_DATABASE_URL;
  const originalTursoAuthToken = process.env.TURSO_AUTH_TOKEN;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'thaichess-reminders-'));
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

  it('returns a null record and a default setting before the user opts in', async () => {
    const database = await import('../database');
    await database.initDatabase();
    expect(await database.getStreakReminderRecord('rem-1')).toBeNull();
    expect(database.getDefaultStreakReminderSettings()).toEqual({
      enabled: false,
      hour: 19,
      timezoneOffsetMinutes: 420,
    });
  });

  it('saves settings and returns only enabled candidates with streak state', async () => {
    const database = await import('../database');
    await database.initDatabase();
    await database.upsertUserByEmail({ id: 'rem-1', email: 'rem1@example.com', role: 'user' });
    await database.upsertUserByEmail({ id: 'rem-2', email: 'rem2@example.com', role: 'user' });

    await database.qualifyDailyStreak('rem-1', '2026-12-27');
    await database.setStreakReminderSettings('rem-1', { enabled: true, hour: 20, timezoneOffsetMinutes: 420 });
    await database.setStreakReminderSettings('rem-2', { enabled: false, hour: 19, timezoneOffsetMinutes: 420 });

    expect(await database.getStreakReminderRecord('rem-1')).toMatchObject({
      enabled: true,
      hour: 20,
      timezoneOffsetMinutes: 420,
      lastSentDay: null,
    });

    const candidates = await database.listStreakReminderCandidates();
    expect(candidates).toHaveLength(1);
    expect(candidates[0]).toMatchObject({
      userId: 'rem-1',
      email: 'rem1@example.com',
      currentStreak: 1,
      lastDay: '2026-12-27',
      enabled: true,
      hour: 20,
    });
  });

  it('claims a reminder day once and releases it on delivery failure', async () => {
    const database = await import('../database');
    await database.initDatabase();
    await database.upsertUserByEmail({ id: 'rem-claim', email: 'rem-claim@example.com', role: 'user' });
    await database.setStreakReminderSettings('rem-claim', { enabled: true, hour: 19, timezoneOffsetMinutes: 420 });

    expect(await database.claimStreakReminder('rem-claim', '2026-12-28')).toBe(true);
    expect(await database.claimStreakReminder('rem-claim', '2026-12-28')).toBe(false);
    await database.releaseStreakReminderClaim('rem-claim', '2026-12-28');
    expect(await database.claimStreakReminder('rem-claim', '2026-12-28')).toBe(true);
  });

  it('records the local day a reminder was sent for', async () => {
    const database = await import('../database');
    await database.initDatabase();
    await database.upsertUserByEmail({ id: 'rem-3', email: 'rem3@example.com', role: 'user' });
    await database.setStreakReminderSettings('rem-3', { enabled: true, hour: 19, timezoneOffsetMinutes: 420 });

    await database.markStreakReminderSent('rem-3', '2026-12-28');
    expect(await database.getStreakReminderRecord('rem-3')).toMatchObject({ lastSentDay: '2026-12-28' });

    await database.setStreakReminderSettings('rem-3', { enabled: true, hour: 21, timezoneOffsetMinutes: 420 });
    expect(await database.getStreakReminderRecord('rem-3')).toMatchObject({
      hour: 21,
      lastSentDay: '2026-12-28',
    });
  });
});
