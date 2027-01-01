import crypto from 'crypto';
import type { Row } from '@libsql/client';
import { countDaysBetweenDayKeys } from '../../../shared/dailyStreak';
import { getNextFriendStreakCount, type FriendStreakLike } from '../../../shared/friendStreak';
import { logError } from '../logger';
import { db, withDatabaseWriteLock } from './connection';

export interface FriendStreakRecord extends FriendStreakLike {
  id: string;
  inviteCode: string;
  creatorUserId: string;
  partnerLabel: string | null;
  createdAt: number;
  acceptedAt: number | null;
}

function rowToFriendStreakRecord(row: Row): FriendStreakRecord {
  const partnerLabel = row.partner_username ?? row.partner_name ?? null;
  return {
    id: String(row.id),
    inviteCode: String(row.invite_code),
    creatorUserId: String(row.creator_user_id),
    partnerUserId: row.partner_user_id === null || row.partner_user_id === undefined
      ? null
      : String(row.partner_user_id),
    partnerLabel: partnerLabel === null ? null : String(partnerLabel),
    currentStreak: Math.max(0, Number(row.current_streak ?? 0)),
    longestStreak: Math.max(0, Number(row.longest_streak ?? 0)),
    lastDay: typeof row.last_day === 'string' && row.last_day.length > 0 ? row.last_day : null,
    createdAt: Number(row.created_at ?? 0),
    acceptedAt: row.accepted_at === null || row.accepted_at === undefined ? null : Number(row.accepted_at),
  };
}

const SELECT_WITH_PARTNER = `
  SELECT fs.*, u.username AS partner_username, u.name AS partner_name
  FROM friend_streaks fs
  LEFT JOIN users u ON u.id = fs.partner_user_id
`;

export async function createFriendStreakInvite(userId: string): Promise<FriendStreakRecord | null> {
  try {
    const id = crypto.randomUUID();
    const inviteCode = crypto.randomBytes(8).toString('hex');
    await db.execute({
      sql: `
        INSERT INTO friend_streaks (id, invite_code, creator_user_id, current_streak, longest_streak, created_at, updated_at)
        VALUES (?, ?, ?, 0, 0, unixepoch(), unixepoch())
      `,
      args: [id, inviteCode, userId],
    });
    const result = await db.execute({
      sql: `${SELECT_WITH_PARTNER} WHERE fs.id = ?`,
      args: [id],
    });
    return result.rows[0] ? rowToFriendStreakRecord(result.rows[0]) : null;
  } catch (err) {
    logError('database_create_friend_streak_invite_failed', err, { userId });
    return null;
  }
}

export async function getFriendStreakByInviteCode(inviteCode: string): Promise<(FriendStreakRecord & { inviterLabel: string | null }) | null> {
  try {
    const result = await db.execute({
      sql: `
        SELECT fs.*, u.username AS inviter_username, u.name AS inviter_name
        FROM friend_streaks fs
        LEFT JOIN users u ON u.id = fs.creator_user_id
        WHERE fs.invite_code = ?
      `,
      args: [inviteCode],
    });
    const row = result.rows[0];
    if (!row) return null;
    const inviterLabel = row.inviter_username ?? row.inviter_name ?? null;
    return {
      ...rowToFriendStreakRecord(row),
      inviterLabel: inviterLabel === null ? null : String(inviterLabel),
    };
  } catch (err) {
    logError('database_get_friend_streak_invite_failed', err, { inviteCode });
    return null;
  }
}

export type AcceptFriendStreakResult =
  | { ok: true; record: FriendStreakRecord }
  | { ok: false; reason: 'not_found' | 'own_invite' | 'already_accepted' };

export async function acceptFriendStreakInvite(
  inviteCode: string,
  userId: string,
): Promise<AcceptFriendStreakResult> {
  try {
    const updated = await db.execute({
      sql: `
        UPDATE friend_streaks
        SET partner_user_id = ?, accepted_at = unixepoch(), updated_at = unixepoch()
        WHERE invite_code = ? AND partner_user_id IS NULL AND creator_user_id != ?
        RETURNING id
      `,
      args: [userId, inviteCode, userId],
    });
    const updatedId = updated.rows[0]?.id;
    if (updatedId === undefined || updatedId === null) {
      const invite = await getFriendStreakByInviteCode(inviteCode);
      if (!invite) return { ok: false, reason: 'not_found' };
      if (invite.creatorUserId === userId) return { ok: false, reason: 'own_invite' };
      return { ok: false, reason: 'already_accepted' };
    }

    const result = await db.execute({
      sql: `${SELECT_WITH_PARTNER} WHERE fs.id = ?`,
      args: [String(updatedId)],
    });
    const row = result.rows[0];
    if (!row) return { ok: false, reason: 'not_found' };
    return { ok: true, record: rowToFriendStreakRecord(row) };
  } catch (err) {
    logError('database_accept_friend_streak_invite_failed', err, { userId });
    return { ok: false, reason: 'not_found' };
  }
}

export async function listFriendStreaksForUser(userId: string): Promise<FriendStreakRecord[]> {
  try {
    const result = await db.execute({
      sql: `${SELECT_WITH_PARTNER} WHERE fs.creator_user_id = ? OR fs.partner_user_id = ? ORDER BY fs.created_at DESC`,
      args: [userId, userId],
    });
    return result.rows.map(rowToFriendStreakRecord);
  } catch (err) {
    logError('database_list_friend_streaks_failed', err, { userId });
    return [];
  }
}

export async function getFriendStreakById(id: string): Promise<FriendStreakRecord | null> {
  try {
    const result = await db.execute({
      sql: `${SELECT_WITH_PARTNER} WHERE fs.id = ?`,
      args: [id],
    });
    return result.rows[0] ? rowToFriendStreakRecord(result.rows[0]) : null;
  } catch (err) {
    logError('database_get_friend_streak_failed', err, { id });
    return null;
  }
}

/**
 * Called right after a user qualifies a day on their personal streak. A shared
 * streak advances only once per day, and only after both members qualified on
 * that same day; missing a day together is forgiven by the same grace window.
 */
export async function advanceFriendStreaksForUser(userId: string, day: string): Promise<void> {
  return withDatabaseWriteLock(async () => {
    let transaction: Awaited<ReturnType<typeof db.transaction>> | null = null;
    try {
      transaction = await db.transaction('write');
      const result = await transaction.execute({
        sql: `
          SELECT fs.*, u.username AS partner_username, u.name AS partner_name, other_ds.last_day AS other_last_day
          FROM friend_streaks fs
          LEFT JOIN users u ON u.id = fs.partner_user_id
          LEFT JOIN daily_streak other_ds
            ON other_ds.user_id = CASE
              WHEN fs.creator_user_id = ? THEN fs.partner_user_id
              ELSE fs.creator_user_id
            END
          WHERE fs.creator_user_id = ? OR fs.partner_user_id = ?
        `,
        args: [userId, userId, userId],
      });
      for (const row of result.rows) {
        const streak = rowToFriendStreakRecord(row);
        if (!streak.partnerUserId) continue;
        if (streak.lastDay && countDaysBetweenDayKeys(streak.lastDay, day) <= 0) continue;
        if (String(row.other_last_day ?? '') !== day) continue;

        const nextCurrent = getNextFriendStreakCount(streak.currentStreak, streak.lastDay, day);
        const nextLongest = Math.max(streak.longestStreak, nextCurrent);
        await transaction.execute({
          sql: `
            UPDATE friend_streaks
            SET current_streak = ?, longest_streak = ?, last_day = ?, updated_at = unixepoch()
            WHERE id = ? AND (last_day IS NULL OR last_day < ?)
          `,
          args: [nextCurrent, nextLongest, day, streak.id, day],
        });
      }
      await transaction.commit();
    } catch (err) {
      if (transaction && !transaction.closed) {
        await transaction.rollback().catch(() => undefined);
      }
      logError('database_advance_friend_streaks_failed', err, { userId, day });
    } finally {
      transaction?.close();
    }
  });
}
