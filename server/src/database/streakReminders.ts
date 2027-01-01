import type { Row } from '@libsql/client';
import {
  DEFAULT_REMINDER_HOUR,
  DEFAULT_REMINDER_TIMEZONE_OFFSET_MINUTES,
  type StreakReminderSettings,
} from '../../../shared/reminders';
import { logError } from '../logger';
import { db } from './connection';

export interface StreakReminderRecord extends StreakReminderSettings {
  userId: string;
  lastSentDay: string | null;
}

export interface StreakReminderCandidate extends StreakReminderRecord {
  email: string;
  name: string | null;
  currentStreak: number;
  lastDay: string | null;
}

function rowToReminderRecord(row: Row): StreakReminderRecord {
  return {
    userId: String(row.user_id),
    enabled: Number(row.enabled ?? 0) === 1,
    hour: Math.min(23, Math.max(0, Number(row.hour ?? DEFAULT_REMINDER_HOUR))),
    timezoneOffsetMinutes: Number(row.timezone_offset_minutes ?? DEFAULT_REMINDER_TIMEZONE_OFFSET_MINUTES),
    lastSentDay: typeof row.last_sent_day === 'string' && row.last_sent_day.length > 0 ? row.last_sent_day : null,
  };
}

export function getDefaultStreakReminderSettings(): StreakReminderSettings {
  return {
    enabled: false,
    hour: DEFAULT_REMINDER_HOUR,
    timezoneOffsetMinutes: DEFAULT_REMINDER_TIMEZONE_OFFSET_MINUTES,
  };
}

export async function getStreakReminderRecord(userId: string): Promise<StreakReminderRecord | null> {
  try {
    const result = await db.execute({
      sql: `
        SELECT user_id, enabled, hour, timezone_offset_minutes, last_sent_day
        FROM streak_reminders
        WHERE user_id = ?
      `,
      args: [userId],
    });
    return result.rows[0] ? rowToReminderRecord(result.rows[0]) : null;
  } catch (err) {
    logError('database_get_streak_reminder_failed', err, { userId });
    return null;
  }
}

export async function setStreakReminderSettings(
  userId: string,
  settings: StreakReminderSettings,
): Promise<StreakReminderRecord | null> {
  try {
    await db.execute({
      sql: `
        INSERT INTO streak_reminders (user_id, enabled, hour, timezone_offset_minutes, updated_at)
        VALUES (?, ?, ?, ?, unixepoch())
        ON CONFLICT(user_id) DO UPDATE SET
          enabled = excluded.enabled,
          hour = excluded.hour,
          timezone_offset_minutes = excluded.timezone_offset_minutes,
          updated_at = unixepoch()
      `,
      args: [userId, settings.enabled ? 1 : 0, settings.hour, settings.timezoneOffsetMinutes],
    });
    return await getStreakReminderRecord(userId);
  } catch (err) {
    logError('database_set_streak_reminder_failed', err, { userId });
    return null;
  }
}

export async function listStreakReminderCandidates(): Promise<StreakReminderCandidate[]> {
  try {
    const result = await db.execute({
      sql: `
        SELECT
          sr.user_id,
          sr.enabled,
          sr.hour,
          sr.timezone_offset_minutes,
          sr.last_sent_day,
          u.email,
          u.name,
          COALESCE(ds.current_streak, 0) AS current_streak,
          ds.last_day
        FROM streak_reminders sr
        INNER JOIN users u ON u.id = sr.user_id
        LEFT JOIN daily_streak ds ON ds.user_id = sr.user_id
        WHERE sr.enabled = 1
      `,
      args: [],
    });
    return result.rows.map((row) => {
      const record = rowToReminderRecord(row);
      return {
        ...record,
        email: String(row.email),
        name: typeof row.name === 'string' && row.name.length > 0 ? row.name : null,
        currentStreak: Math.max(0, Number(row.current_streak ?? 0)),
        lastDay: typeof row.last_day === 'string' && row.last_day.length > 0 ? row.last_day : null,
      };
    });
  } catch (err) {
    logError('database_list_streak_reminder_candidates_failed', err);
    return [];
  }
}

export async function claimStreakReminder(userId: string, day: string): Promise<boolean> {
  try {
    const result = await db.execute({
      sql: `
        UPDATE streak_reminders
        SET last_sent_day = ?, updated_at = unixepoch()
        WHERE user_id = ? AND (last_sent_day IS NULL OR last_sent_day != ?)
      `,
      args: [day, userId, day],
    });
    return Number(result.rowsAffected ?? 0) > 0;
  } catch (err) {
    logError('database_claim_streak_reminder_failed', err, { userId, day });
    return false;
  }
}

export async function releaseStreakReminderClaim(userId: string, day: string): Promise<void> {
  try {
    await db.execute({
      sql: 'UPDATE streak_reminders SET last_sent_day = NULL, updated_at = unixepoch() WHERE user_id = ? AND last_sent_day = ?',
      args: [userId, day],
    });
  } catch (err) {
    logError('database_release_streak_reminder_claim_failed', err, { userId, day });
  }
}

export async function markStreakReminderSent(userId: string, day: string): Promise<void> {
  try {
    await db.execute({
      sql: 'UPDATE streak_reminders SET last_sent_day = ?, updated_at = unixepoch() WHERE user_id = ?',
      args: [day, userId],
    });
  } catch (err) {
    logError('database_mark_streak_reminder_sent_failed', err, { userId, day });
  }
}
