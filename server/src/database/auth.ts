import type { Row } from '@libsql/client';
import { USERNAME_CHANGE_COOLDOWN_SECONDS } from '../../../shared/authLimits';
import { PROVISIONAL_RATED_GAMES } from '../../../shared/rating';
import type { TimePace } from '../../../shared/timePace';
import { logError, logInfo } from '../logger';
import { db, executeWithTiming, type SqlExecutor, INITIAL_USER_RATING, withDatabaseWriteLock } from './connection';
import { normalizeFairPlayStatus } from './fairPlay';
import type { AuthUser, LeaderboardEntry } from '../../../shared/contracts';

export type { AuthUser, LeaderboardEntry };

export { INITIAL_USER_RATING } from './connection';

function getPublicDisplayName(username: string | null, email: string): string {
  if (username && username.trim().length > 0) {
    return username.trim();
  }

  const localPart = email.split('@')[0]?.trim() || 'player';
  if (localPart.length <= 2) {
    return `${localPart.slice(0, 1)}***`;
  }

  return `${localPart.slice(0, 2)}***`;
}


export interface PublicPlayerProfile {
  id: string;
  display_name: string;
  rating: number;
  rated_games: number;
  wins: number;
  losses: number;
  draws: number;
  created_at: number;
}

const RECENT_PLAYER_WINDOW_SECONDS = 30 * 24 * 60 * 60;

function rowToAuthUser(row: Row): AuthUser {
  return {
    id: String(row.id),
    name: String(row.name ?? ''),
    email: String(row.email),
    email_verified: Boolean(Number(row.email_verified ?? 0)),
    twoFactorEnabled: Boolean(Number(row.twoFactorEnabled ?? 0)),
    image: row.image === null || row.image === undefined ? null : String(row.image),
    username: row.username === null || row.username === undefined ? null : String(row.username),
    username_updated_at: row.username_updated_at === null || row.username_updated_at === undefined
      ? null
      : Number(row.username_updated_at),
    role: String(row.role ?? 'user') === 'admin' ? 'admin' : 'user',
    fair_play_status: normalizeFairPlayStatus(row.fair_play_status),
    rated_restricted_at: row.rated_restricted_at === null || row.rated_restricted_at === undefined
      ? null
      : Number(row.rated_restricted_at),
    rated_restriction_note: row.rated_restriction_note === null || row.rated_restriction_note === undefined
      ? null
      : String(row.rated_restriction_note),
    rating: Number(row.rating ?? INITIAL_USER_RATING),
    rated_games: Number(row.rated_games ?? 0),
    wins: Number(row.wins ?? 0),
    losses: Number(row.losses ?? 0),
    draws: Number(row.draws ?? 0),
    created_at: Number(row.created_at ?? 0),
    updated_at: Number(row.updated_at ?? 0),
    last_login_at: row.last_login_at === null || row.last_login_at === undefined ? null : Number(row.last_login_at),
  };
}

function rowToLeaderboardEntry(row: Row): LeaderboardEntry {
  const username = row.username === null || row.username === undefined ? null : String(row.username);
  const email = String(row.email ?? '');
  const ratedGames = Number(row.rated_games ?? 0);

  return {
    id: String(row.id),
    display_name: getPublicDisplayName(username, email),
    rating: Number(row.rating ?? INITIAL_USER_RATING),
    rated_games: ratedGames,
    wins: Number(row.wins ?? 0),
    losses: Number(row.losses ?? 0),
    draws: Number(row.draws ?? 0),
    provisional: ratedGames < PROVISIONAL_RATED_GAMES,
    last_played_at: row.last_played_at === null || row.last_played_at === undefined
      ? null
      : Number(row.last_played_at),
    recent_games: Number(row.recent_games ?? 0),
  };
}


export async function getUserByIdFromExecutor(executor: SqlExecutor, id: string): Promise<AuthUser | null> {
  const result = await executeWithTiming(executor, {
    sql: 'SELECT * FROM users WHERE id = ? LIMIT 1',
    args: [id],
  }, 'getUserById');
  const row = result.rows[0];
  return row ? rowToAuthUser(row) : null;
}

export async function getLeaderboard(
  limit: number = 50,
  offset: number = 0,
  pace?: TimePace | null,
): Promise<LeaderboardEntry[]> {
  try {
    const recentCutoff = Math.floor(Date.now() / 1000) - RECENT_PLAYER_WINDOW_SECONDS;
    const result = pace
      ? await db.execute({
        sql: `
          SELECT
            u.id, u.username, u.email,
            pr.rating, pr.rated_games, pr.wins, pr.losses, pr.draws,
            (
              SELECT MAX(g.finished_at)
              FROM games g
              WHERE g.rated = 1
                AND g.game_mode = 'quick_play'
                AND g.finished_at IS NOT NULL
                AND (g.white_user_id = u.id OR g.black_user_id = u.id)
            ) AS last_played_at,
            (
              SELECT COUNT(*)
              FROM games g
              WHERE g.rated = 1
                AND g.game_mode = 'quick_play'
                AND g.finished_at IS NOT NULL
                AND g.finished_at >= ?
                AND (g.white_user_id = u.id OR g.black_user_id = u.id)
            ) AS recent_games
          FROM user_pace_ratings pr
          INNER JOIN users u ON u.id = pr.user_id
          WHERE pr.pace = ? AND pr.rated_games > 0 AND u.fair_play_status != 'restricted'
          ORDER BY
            pr.rating DESC, pr.rated_games DESC, pr.wins DESC, pr.draws DESC, pr.updated_at ASC
          LIMIT ? OFFSET ?
        `,
        args: [recentCutoff, pace, limit, offset],
      })
      : await db.execute({
        sql: `
          SELECT
            u.id, u.username, u.email, u.rating, u.rated_games, u.wins, u.losses, u.draws,
            (
              SELECT MAX(g.finished_at)
              FROM games g
              WHERE g.rated = 1
                AND g.game_mode = 'quick_play'
                AND g.finished_at IS NOT NULL
                AND (g.white_user_id = u.id OR g.black_user_id = u.id)
            ) AS last_played_at,
            (
              SELECT COUNT(*)
              FROM games g
              WHERE g.rated = 1
                AND g.game_mode = 'quick_play'
                AND g.finished_at IS NOT NULL
                AND g.finished_at >= ?
                AND (g.white_user_id = u.id OR g.black_user_id = u.id)
            ) AS recent_games
          FROM users u
          WHERE u.rated_games > 0 AND u.fair_play_status != 'restricted'
          ORDER BY
            u.rating DESC, u.rated_games DESC, u.wins DESC, u.draws DESC, u.updated_at ASC
          LIMIT ? OFFSET ?
        `,
        args: [recentCutoff, limit, offset],
      });

    return result.rows.map(rowToLeaderboardEntry);
  } catch (err) {
    logError('database_get_leaderboard_failed', err, { limit, offset, pace });
    return [];
  }
}

export async function getActivePlayers(limit: number = 5): Promise<LeaderboardEntry[]> {
  try {
    const recentCutoff = Math.floor(Date.now() / 1000) - RECENT_PLAYER_WINDOW_SECONDS;
    const result = await db.execute({
      sql: `
        SELECT
          u.id, u.username, u.email, u.rating, u.rated_games, u.wins, u.losses, u.draws,
          MAX(g.finished_at) AS last_played_at,
          COUNT(g.id) AS recent_games
        FROM users u
        INNER JOIN games g
          ON (g.white_user_id = u.id OR g.black_user_id = u.id)
          AND g.rated = 1
          AND g.game_mode = 'quick_play'
          AND g.finished_at IS NOT NULL
          AND g.finished_at >= ?
        WHERE u.rated_games > 0 AND u.fair_play_status != 'restricted'
        GROUP BY u.id, u.username, u.email, u.rating, u.rated_games, u.wins, u.losses, u.draws
        ORDER BY recent_games DESC, last_played_at DESC, u.rating DESC
        LIMIT ?
      `,
      args: [recentCutoff, limit],
    });

    return result.rows.map(rowToLeaderboardEntry);
  } catch (err) {
    logError('database_get_active_players_failed', err, { limit });
    return [];
  }
}

export async function getLeaderboardCount(pace?: TimePace | null): Promise<number> {
  try {
    const result = pace
      ? await db.execute({
        sql: `
          SELECT COUNT(*) as count
          FROM user_pace_ratings pr
          INNER JOIN users u ON u.id = pr.user_id
          WHERE pr.pace = ? AND pr.rated_games > 0 AND u.fair_play_status != 'restricted'
        `,
        args: [pace],
      })
      : await db.execute('SELECT COUNT(*) as count FROM users WHERE rated_games > 0 AND fair_play_status != \'restricted\'');
    return Number(result.rows[0]?.count ?? 0);
  } catch (err) {
    logError('database_get_leaderboard_count_failed', err, { pace });
    return 0;
  }
}

export async function getLoginCodeByEmail(email: string): Promise<{
  id: string;
  email: string;
  code_hash: string;
  expires_at: number;
  attempts: number;
  consumed_at: number | null;
} | null> {
  try {
    const result = await db.execute({
      sql: `
        SELECT id, email, code_hash, expires_at, attempts, consumed_at
        FROM login_codes
        WHERE email = ?
        ORDER BY created_at DESC
        LIMIT 1
      `,
      args: [email],
    });
    const row = result.rows[0];
    if (!row) return null;
    return {
      id: String(row.id),
      email: String(row.email),
      code_hash: String(row.code_hash),
      expires_at: Number(row.expires_at),
      attempts: Number(row.attempts ?? 0),
      consumed_at: row.consumed_at === null || row.consumed_at === undefined ? null : Number(row.consumed_at),
    };
  } catch (err) {
    logError('database_get_login_code_failed', err, { email });
    return null;
  }
}

export async function upsertUserByEmail(data: {
  id: string;
  email: string;
  role: 'user' | 'admin';
}): Promise<AuthUser | null> {
  const normalizedEmail = data.email.trim().toLowerCase();
  const fallbackName = normalizedEmail.split('@')[0]?.trim() || 'player';

  try {
    await db.execute({
      sql: `
        INSERT INTO users (id, name, email, email_verified, role, rating, last_login_at)
        VALUES (?, ?, ?, 1, ?, ?, unixepoch())
        ON CONFLICT(email) DO UPDATE SET
          updated_at = unixepoch(),
          email_verified = 1,
          last_login_at = unixepoch()
      `,
      args: [data.id, fallbackName, normalizedEmail, data.role, INITIAL_USER_RATING],
    });
    return await getUserByEmail(normalizedEmail);
  } catch (err) {
    logError('database_upsert_user_failed', err, { email: normalizedEmail });
    return null;
  }
}

export async function getPublicPlayer(id: string): Promise<PublicPlayerProfile | null> {
  try {
    const result = await db.execute({
      sql: `
        SELECT id, username, email, rating, rated_games, wins, losses, draws, created_at
        FROM users
        WHERE id = ?
        LIMIT 1
      `,
      args: [id],
    });
    const row = result.rows[0];
    if (!row) return null;
    const username = row.username === null || row.username === undefined ? null : String(row.username);
    return {
      id: String(row.id),
      display_name: getPublicDisplayName(username, String(row.email ?? '')),
      rating: Number(row.rating ?? INITIAL_USER_RATING),
      rated_games: Number(row.rated_games ?? 0),
      wins: Number(row.wins ?? 0),
      losses: Number(row.losses ?? 0),
      draws: Number(row.draws ?? 0),
      created_at: Number(row.created_at ?? 0),
    };
  } catch (err) {
    logError('database_get_public_player_failed', err, { id });
    return null;
  }
}

export async function getUserByEmail(email: string): Promise<AuthUser | null> {
  try {
    const result = await db.execute({
      sql: 'SELECT * FROM users WHERE email = ? LIMIT 1',
      args: [email],
    });
    const row = result.rows[0];
    return row ? rowToAuthUser(row) : null;
  } catch (err) {
    logError('database_get_user_by_email_failed', err, { email });
    return null;
  }
}

export async function getUserById(id: string): Promise<AuthUser | null> {
  try {
    const result = await db.execute({
      sql: 'SELECT * FROM users WHERE id = ? LIMIT 1',
      args: [id],
    });
    const row = result.rows[0];
    return row ? rowToAuthUser(row) : null;
  } catch (err) {
    logError('database_get_user_by_id_failed', err, { id });
    return null;
  }
}

export async function getUserByUsername(username: string): Promise<AuthUser | null> {
  try {
    const result = await db.execute({
      sql: 'SELECT * FROM users WHERE username IS NOT NULL AND LOWER(username) = LOWER(?) LIMIT 1',
      args: [username.trim()],
    });
    const row = result.rows[0];
    return row ? rowToAuthUser(row) : null;
  } catch (err) {
    logError('database_get_user_by_username_failed', err, { username });
    return null;
  }
}

export async function updateUsername(userId: string, username: string): Promise<AuthUser | null> {
  try {
    const result = await db.execute({
      sql: `
        UPDATE users
        SET username = ?, username_updated_at = unixepoch(), updated_at = unixepoch()
        WHERE id = ?
          AND (
            username IS NULL
            OR TRIM(username) = ''
            OR username_updated_at IS NULL
            OR unixepoch() - username_updated_at >= ?
          )
      `,
      args: [username, userId, USERNAME_CHANGE_COOLDOWN_SECONDS],
    });
    if (result.rowsAffected === 0) {
      return null;
    }
    return await getUserById(userId);
  } catch (err) {
    logError('database_update_username_failed', err, { userId });
    return null;
  }
}

export async function updateUserAvatar(userId: string, image: string | null): Promise<AuthUser | null> {
  try {
    await db.execute({
      sql: 'UPDATE users SET image = ?, updated_at = unixepoch() WHERE id = ?',
      args: [image, userId],
    });
    return await getUserById(userId);
  } catch (err) {
    logError('database_update_avatar_failed', err, { userId });
    return null;
  }
}

export function getUsernameChangeCooldown(
  user: Pick<AuthUser, 'username' | 'username_updated_at'>,
  nextUsername: string,
  nowSeconds = Math.floor(Date.now() / 1000),
) {
  const currentUsername = user.username?.trim() ?? '';
  if (!currentUsername || currentUsername === nextUsername.trim()) {
    return null;
  }

  const lastUpdatedAt = user.username_updated_at ?? null;
  if (!lastUpdatedAt) {
    return null;
  }

  const nextAllowedAt = lastUpdatedAt + USERNAME_CHANGE_COOLDOWN_SECONDS;
  if (nowSeconds >= nextAllowedAt) {
    return null;
  }

  return {
    nextAllowedAt,
    retryAfterSeconds: nextAllowedAt - nowSeconds,
  };
}

export async function createSession(data: {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: number;
}): Promise<void> {
  return withDatabaseWriteLock(async () => {
  let transaction: Awaited<ReturnType<typeof db.transaction>> | null = null;
  try {
    transaction = await db.transaction('write');
    await transaction.execute({
      sql: 'DELETE FROM sessions WHERE user_id = ? OR expires_at <= unixepoch()',
      args: [data.userId],
    });
    await transaction.execute({
      sql: `
        INSERT INTO sessions (id, user_id, token_hash, expires_at)
        VALUES (?, ?, ?, ?)
      `,
      args: [data.id, data.userId, data.tokenHash, data.expiresAt],
    });
    await transaction.commit();
  } catch (err) {
    if (transaction && !transaction.closed) {
      await transaction.rollback().catch(() => undefined);
    }
    logError('database_create_session_failed', err, { userId: data.userId });
    throw err;
  } finally {
    transaction?.close();
  }
  });
}

export async function cleanupExpiredSessions(): Promise<number> {
  try {
    const result = await db.execute({
      sql: 'DELETE FROM sessions WHERE expires_at <= unixepoch()',
      args: [],
    });
    const deletedCount = Number(result.rowsAffected ?? 0);
    logInfo('cleanup_expired_sessions', { deletedCount });
    return deletedCount;
  } catch (err) {
    logError('cleanup_expired_sessions_failed', err);
    return 0;
  }
}

export async function cleanupExpiredLoginCodes(): Promise<number> {
  try {
    const result = await db.execute({
      sql: 'DELETE FROM login_codes WHERE expires_at <= unixepoch()',
      args: [],
    });
    const deletedCount = Number(result.rowsAffected ?? 0);
    logInfo('cleanup_expired_login_codes', { deletedCount });
    return deletedCount;
  } catch (err) {
    logError('cleanup_expired_login_codes_failed', err);
    return 0;
  }
}

export async function cleanupExpiredVerifications(): Promise<number> {
  try {
    const result = await db.execute({
      sql: 'DELETE FROM verifications WHERE expires_at <= unixepoch()',
      args: [],
    });
    const deletedCount = Number(result.rowsAffected ?? 0);
    logInfo('cleanup_expired_verifications', { deletedCount });
    return deletedCount;
  } catch (err) {
    logError('cleanup_expired_verifications_failed', err);
    return 0;
  }
}

export async function cleanupExpiredAuthSessions(): Promise<number> {
  try {
    const result = await db.execute({
      sql: 'DELETE FROM auth_sessions WHERE expires_at <= unixepoch()',
      args: [],
    });
    const deletedCount = Number(result.rowsAffected ?? 0);
    logInfo('cleanup_expired_auth_sessions', { deletedCount });
    return deletedCount;
  } catch (err) {
    logError('cleanup_expired_auth_sessions_failed', err);
    return 0;
  }
}

export async function runAllCleanupJobs(): Promise<void> {
  const results = await Promise.all([
    cleanupExpiredSessions(),
    cleanupExpiredLoginCodes(),
    cleanupExpiredVerifications(),
    cleanupExpiredAuthSessions(),
  ]);

  const totalDeleted = results.reduce((sum, count) => sum + count, 0);
  if (totalDeleted > 0) {
    logInfo('cleanup_jobs_completed', {
      sessionsDeleted: results[0],
      loginCodesDeleted: results[1],
      verificationsDeleted: results[2],
      authSessionsDeleted: results[3],
      totalDeleted,
    });
  }
}

// Only refresh last_seen_at when it is older than this — the common path
// becomes a single SELECT instead of SELECT + UPDATE (2× RTT per request).
const SESSION_LAST_SEEN_UPDATE_INTERVAL_SEC = 60;

export async function getUserBySessionTokenHash(tokenHash: string): Promise<AuthUser | null> {
  try {
    const result = await db.execute({
      sql: `
        SELECT users.*, sessions.last_seen_at AS session_last_seen_at
        FROM sessions
        INNER JOIN users ON users.id = sessions.user_id
        WHERE sessions.token_hash = ? AND sessions.expires_at > unixepoch()
        LIMIT 1
      `,
      args: [tokenHash],
    });
    const row = result.rows[0];
    if (!row) return null;

    const lastSeenAtSec = Number(row.session_last_seen_at ?? 0);
    if (!Number.isFinite(lastSeenAtSec) || Math.floor(Date.now() / 1000) - lastSeenAtSec >= SESSION_LAST_SEEN_UPDATE_INTERVAL_SEC) {
      await db.execute({
        sql: 'UPDATE sessions SET last_seen_at = unixepoch() WHERE token_hash = ?',
        args: [tokenHash],
      });
    }

    return rowToAuthUser(row);
  } catch (err) {
    logError('database_get_user_by_session_failed', err);
    return null;
  }
}

export async function deleteSessionByTokenHash(tokenHash: string): Promise<void> {
  try {
    await db.execute({
      sql: 'DELETE FROM sessions WHERE token_hash = ?',
      args: [tokenHash],
    });
  } catch (err) {
    logError('database_delete_session_failed', err);
  }
}

export function deleteUser(userId: string): Promise<boolean> {
  return withDatabaseWriteLock(async () => {
  let transaction: Awaited<ReturnType<typeof db.transaction>> | null = null;
  try {
    transaction = await db.transaction('write');
    const userResult = await transaction.execute({
      sql: 'SELECT email FROM users WHERE id = ? LIMIT 1',
      args: [userId],
    });
    if (!userResult.rows[0]) {
      await transaction.rollback();
      return false;
    }
    const email = String(userResult.rows[0].email ?? '');

    const ownedStudies = await transaction.execute({
      sql: 'SELECT id FROM studies WHERE owner_user_id = ?',
      args: [userId],
    });
    for (const study of ownedStudies.rows) {
      const studyId = String(study.id);
      await transaction.execute({ sql: 'DELETE FROM study_likes WHERE study_id = ?', args: [studyId] });
      await transaction.execute({ sql: 'DELETE FROM study_members WHERE study_id = ?', args: [studyId] });
      await transaction.execute({ sql: 'DELETE FROM study_chapters WHERE study_id = ?', args: [studyId] });
      await transaction.execute({ sql: 'DELETE FROM studies WHERE id = ?', args: [studyId] });
    }

    await transaction.execute({ sql: 'DELETE FROM study_members WHERE user_id = ?', args: [userId] });
    await transaction.execute({ sql: 'DELETE FROM study_likes WHERE user_id = ?', args: [userId] });
    await transaction.execute({ sql: 'DELETE FROM sessions WHERE user_id = ?', args: [userId] });
    await transaction.execute({ sql: 'DELETE FROM auth_sessions WHERE user_id = ?', args: [userId] });
    await transaction.execute({ sql: 'DELETE FROM accounts WHERE user_id = ?', args: [userId] });
    await transaction.execute({ sql: 'DELETE FROM twoFactor WHERE userId = ?', args: [userId] });
    if (email) {
      await transaction.execute({
        sql: 'DELETE FROM verifications WHERE identifier = ? OR value = ?',
        args: [email, userId],
      });
      await transaction.execute({ sql: 'DELETE FROM login_codes WHERE email = ?', args: [email] });
    }
    await transaction.execute({ sql: 'DELETE FROM puzzle_progress WHERE user_id = ?', args: [userId] });
    await transaction.execute({ sql: 'DELETE FROM daily_streak WHERE user_id = ?', args: [userId] });
    await transaction.execute({ sql: 'DELETE FROM daily_puzzle_completions WHERE user_id = ?', args: [userId] });
    await transaction.execute({ sql: 'DELETE FROM coordinate_training_stats WHERE user_id = ?', args: [userId] });
    await transaction.execute({
      sql: 'DELETE FROM friend_streaks WHERE creator_user_id = ? OR partner_user_id = ?',
      args: [userId, userId],
    });
    await transaction.execute({ sql: 'DELETE FROM streak_reminders WHERE user_id = ?', args: [userId] });
    await transaction.execute({ sql: 'DELETE FROM fair_play_events WHERE user_id = ?', args: [userId] });
    await transaction.execute({ sql: 'DELETE FROM fair_play_cases WHERE user_id = ?', args: [userId] });
    await transaction.execute({
      sql: 'UPDATE feedback SET user_id = NULL WHERE user_id = ?',
      args: [userId],
    });
    await transaction.execute({
      sql: 'UPDATE games SET white_user_id = NULL WHERE white_user_id = ?',
      args: [userId],
    });
    await transaction.execute({
      sql: 'UPDATE games SET black_user_id = NULL WHERE black_user_id = ?',
      args: [userId],
    });
    await transaction.execute({
      sql: 'DELETE FROM user_pace_ratings WHERE user_id = ?',
      args: [userId],
    });
    const result = await transaction.execute({
      sql: 'DELETE FROM users WHERE id = ?',
      args: [userId],
    });
    await transaction.commit();
    return result.rowsAffected > 0;
  } catch (err) {
    if (transaction && !transaction.closed) {
      await transaction.rollback().catch(() => undefined);
    }
    logError('database_delete_user_failed', err);
    return false;
  } finally {
    transaction?.close();
  }
  });
}
