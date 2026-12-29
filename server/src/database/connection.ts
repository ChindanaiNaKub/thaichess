import fs from 'fs';
import path from 'path';
import { createClient, type Client, type InStatement } from '@libsql/client';
import { logError, logInfo, logWarn } from '../logger';
import { findWorkspaceRoot } from '../workspaceRoot';
import '../env';

const TURSO_DATABASE_URL = process.env.TURSO_DATABASE_URL?.trim() || undefined;
const TURSO_AUTH_TOKEN = process.env.TURSO_AUTH_TOKEN?.trim() || undefined;
export let db: Client;
export type SqlExecutor = Pick<Client, 'execute'>;

export const INITIAL_USER_RATING = 500;

const SLOW_QUERY_THRESHOLD_MS = 100;
let totalQueries = 0;
let slowQueries = 0;

const VALID_MIGRATION_TABLES = new Set([
  'feedback',
  'users',
  'games',
  'puzzle_progress',
  'sessions',
  'login_codes',
  'fair_play_events',
  'fair_play_cases',
  'accounts',
  'auth_sessions',
  'twoFactor',
  'verifications',
  'camps',
  'camp_bouts',
  'camp_fixtures',
  'studies',
  'study_chapters',
  'study_members',
  'study_likes',
]);

// Valid column names for each table (prevents SQL injection)
const VALID_MIGRATION_COLUMNS: Record<string, Set<string>> = {
  feedback: new Set(['visible', 'deleted_at', 'deleted_by', 'moderation_note', 'user_id']),
  users: new Set([
    'fair_play_status', 'rated_restricted_at', 'rated_restriction_note',
    'rating', 'rated_games', 'wins', 'losses', 'draws',
    'name', 'image', 'email_verified', 'twoFactorEnabled', 'username_updated_at',
  ]),
  games: new Set([
    'white_user_id', 'black_user_id', 'rated', 'game_mode', 'game_type',
    'opponent_type', 'opponent_name', 'bot_level', 'bot_color', 'bot_id',
    'white_rating_before', 'black_rating_before', 'white_rating_after', 'black_rating_after'
  ]),
  puzzle_progress: new Set(['last_played_at', 'attempts', 'successes', 'failures']),
  twoFactor: new Set(['verified', 'failedVerificationCount', 'lockedUntil']),
  camps: new Set([
    'league_division', 'league_week', 'training_points', 'specialization',
    'daily_streak', 'daily_streak_longest', 'daily_bout_last_day', 'site_points',
  ]),
  camp_bouts: new Set(['mode', 'training_gained']),
  camp_fixtures: new Set(['opponent_specialization']),
};

// Valid SQLite type definitions (prevents SQL injection in column definitions)
const VALID_SQLITE_TYPE_PATTERN = /^(INTEGER|TEXT|REAL|BLOB|NUMERIC)(\s+NOT\s+NULL)?(\s+DEFAULT\s+([^'"\s;]+|'[^']*'))?$/i;

async function ensureColumn(table: string, column: string, definition: string) {
  // Validate table name against whitelist
  if (!VALID_MIGRATION_TABLES.has(table)) {
    logError('ensureColumn_invalid_table', new Error(`Invalid table: ${table}`), { table, column });
    throw new Error(`Invalid table name: ${table}`);
  }

  // Validate column name against whitelist for this table
  const validColumns = VALID_MIGRATION_COLUMNS[table];
  if (!validColumns || !validColumns.has(column)) {
    logError('ensureColumn_invalid_column', new Error(`Invalid column: ${column} for table ${table}`), { table, column });
    throw new Error(`Invalid column name: ${column} for table: ${table}`);
  }

  // Validate column definition syntax (prevents SQL injection)
  if (!VALID_SQLITE_TYPE_PATTERN.test(definition.trim())) {
    logError('ensureColumn_invalid_definition', new Error(`Invalid definition: ${definition}`), { table, column, definition });
    throw new Error(`Invalid column definition: ${definition}`);
  }

  try {
    // Use parameterized query for PRAGMA (table name is safe due to whitelist)
    const result = await db.execute({
      sql: `PRAGMA table_info(${table})`,
      args: [],
    });
    const hasColumn = result.rows.some((row) => String(row.name) === column);

    if (!hasColumn) {
      // Both table and column are validated, definition is sanitized
      // This is safe because we've whitelisted all inputs
      await db.execute({
        sql: `ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`,
        args: [],
      });
      logInfo('ensureColumn_added', { table, column, definition });
    }
  } catch (error) {
    // If table doesn't exist yet, skip this migration step
    // The table will be created in the main migration
    if (error instanceof Error && error.message.includes('no such table')) {
      logInfo('ensureColumn_skipped_table_not_exists', { table });
      return;
    }
    // Another process may have added the column between PRAGMA and ALTER
    if (error instanceof Error && error.message.toLowerCase().includes('duplicate column name')) {
      logInfo('ensureColumn_already_added', { table, column });
      return;
    }
    throw error;
  }
}

const WORKSPACE_ROOT = findWorkspaceRoot(process.cwd());
const DEFAULT_DATA_DIR = path.join(WORKSPACE_ROOT, 'data');
// Legacy path from older layouts: data/ sitting beside the repo root.
const LEGACY_DEV_DATA_DIR = path.resolve(WORKSPACE_ROOT, '..', 'data');

function copyFileIfMissing(sourcePath: string, targetPath: string) {
  if (!fs.existsSync(sourcePath) || fs.existsSync(targetPath)) return false;

  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  fs.copyFileSync(sourcePath, targetPath);
  return true;
}

function resolveLocalDatabasePath() {
  const configuredDataDir = process.env.DATA_DIR?.trim();
  const dataDir = configuredDataDir || DEFAULT_DATA_DIR;
  const legacyDbPath = path.join(dataDir, 'makruk.db');
  const dbPath = path.join(dataDir, 'thaichess.db');

  if (!configuredDataDir && LEGACY_DEV_DATA_DIR !== dataDir) {
    const migratedLegacyDb = copyFileIfMissing(
      path.join(LEGACY_DEV_DATA_DIR, 'makruk.db'),
      legacyDbPath,
    );
    const migratedCurrentDb = copyFileIfMissing(
      path.join(LEGACY_DEV_DATA_DIR, 'thaichess.db'),
      dbPath,
    );

    if (migratedLegacyDb || migratedCurrentDb) {
      logWarn('database_legacy_path_migrated', {
        source: LEGACY_DEV_DATA_DIR,
        target: dataDir,
        migratedFiles: [
          migratedLegacyDb ? 'makruk.db' : null,
          migratedCurrentDb ? 'thaichess.db' : null,
        ].filter(Boolean),
      });
    }
  }

  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  return {
    dataDir,
    legacyDbPath,
    dbPath,
    activePath: fs.existsSync(legacyDbPath) ? legacyDbPath : dbPath,
  };
}

export function getLibsqlConnectionOptions() {
  if (TURSO_DATABASE_URL) {
    return {
      url: TURSO_DATABASE_URL,
      authToken: TURSO_AUTH_TOKEN || undefined,
    };
  }

  const localDatabase = resolveLocalDatabasePath();

  return {
    url: `file:${localDatabase.activePath}`,
  };
}

export function getDatabaseConfig() {
  const clientOptions = getLibsqlConnectionOptions();

  if (TURSO_DATABASE_URL) {
    return {
      client: createClient(clientOptions),
      mode: 'turso' as const,
      location: TURSO_DATABASE_URL,
    };
  }

  const localDatabase = resolveLocalDatabasePath();

  return {
    client: createClient(clientOptions),
    mode: 'local' as const,
    location: localDatabase.activePath,
  };
}

/**
 * Production must use durable Turso/libSQL. Local `file:` SQLite is fine for
 * development and tests, but accounts/ratings/saved Games cannot rely on
 * ephemeral disk in production (ADR-0001 follow-up).
 */
export function assertProductionUsesDurableDatabase(
  env: NodeJS.ProcessEnv = process.env,
): void {
  if ((env.NODE_ENV || '').trim() !== 'production') {
    return;
  }

  if (env.ALLOW_PRODUCTION_LOCAL_DB_FOR_SMOKE === '1') {
    return;
  }

  const tursoUrl = env.TURSO_DATABASE_URL?.trim() || '';
  if (!tursoUrl) {
    throw new Error(
      'Production requires TURSO_DATABASE_URL (durable Turso/libSQL). Local file SQLite is not allowed when NODE_ENV=production.',
    );
  }

  if (tursoUrl.startsWith('file:')) {
    throw new Error(
      'Production TURSO_DATABASE_URL must be a remote Turso/libSQL URL, not a local file: database.',
    );
  }
}

async function runSchemaMigration() {
  // First pass: Create all tables
  const tableStatements: InStatement[] = [
    'PRAGMA foreign_keys = ON',
    `
      CREATE TABLE IF NOT EXISTS schema_migrations (
        id TEXT PRIMARY KEY,
        applied_at INTEGER DEFAULT (unixepoch())
      )
    `,
    `
      CREATE TABLE IF NOT EXISTS games (
        id TEXT PRIMARY KEY,
        white_name TEXT DEFAULT 'Anonymous',
        black_name TEXT DEFAULT 'Anonymous',
        white_user_id TEXT,
        black_user_id TEXT,
        result TEXT,
        result_reason TEXT,
        rated INTEGER NOT NULL DEFAULT 0,
        game_mode TEXT NOT NULL DEFAULT 'private',
        white_rating_before INTEGER,
        black_rating_before INTEGER,
        white_rating_after INTEGER,
        black_rating_after INTEGER,
        time_control_initial INTEGER,
        time_control_increment INTEGER,
        moves TEXT,
        final_board TEXT,
        move_count INTEGER DEFAULT 0,
        created_at INTEGER DEFAULT (unixepoch()),
        finished_at INTEGER
      )
    `,
    `
      CREATE TABLE IF NOT EXISTS feedback (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        type TEXT DEFAULT 'bug',
        message TEXT NOT NULL,
        page TEXT,
        user_agent TEXT,
        ip TEXT,
        created_at INTEGER DEFAULT (unixepoch())
      )
    `,
    `
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        name TEXT,
        email TEXT NOT NULL UNIQUE,
        email_verified INTEGER NOT NULL DEFAULT 0,
        twoFactorEnabled INTEGER NOT NULL DEFAULT 0,
        image TEXT,
        username TEXT UNIQUE,
        username_updated_at INTEGER,
        role TEXT NOT NULL DEFAULT 'user',
        fair_play_status TEXT NOT NULL DEFAULT 'clear',
        rated_restricted_at INTEGER,
        rated_restriction_note TEXT,
        rating INTEGER NOT NULL DEFAULT ${INITIAL_USER_RATING},
        rated_games INTEGER NOT NULL DEFAULT 0,
        wins INTEGER NOT NULL DEFAULT 0,
        losses INTEGER NOT NULL DEFAULT 0,
        draws INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER DEFAULT (unixepoch()),
        updated_at INTEGER DEFAULT (unixepoch()),
        last_login_at INTEGER
      )
    `,
    `
      CREATE TABLE IF NOT EXISTS user_pace_ratings (
        user_id TEXT NOT NULL,
        pace TEXT NOT NULL,
        rating INTEGER NOT NULL DEFAULT ${INITIAL_USER_RATING},
        rated_games INTEGER NOT NULL DEFAULT 0,
        wins INTEGER NOT NULL DEFAULT 0,
        losses INTEGER NOT NULL DEFAULT 0,
        draws INTEGER NOT NULL DEFAULT 0,
        updated_at INTEGER DEFAULT (unixepoch()),
        PRIMARY KEY (user_id, pace)
      )
    `,
    `
      CREATE TABLE IF NOT EXISTS accounts (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        account_id TEXT NOT NULL,
        provider_id TEXT NOT NULL,
        access_token TEXT,
        refresh_token TEXT,
        access_token_expires_at INTEGER,
        refresh_token_expires_at INTEGER,
        scope TEXT,
        id_token TEXT,
        password TEXT,
        created_at INTEGER NOT NULL DEFAULT (unixepoch()),
        updated_at INTEGER NOT NULL DEFAULT (unixepoch())
      )
    `,
    `
      CREATE TABLE IF NOT EXISTS auth_sessions (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        token TEXT NOT NULL UNIQUE,
        expires_at INTEGER NOT NULL,
        ip_address TEXT,
        user_agent TEXT,
        created_at INTEGER NOT NULL DEFAULT (unixepoch()),
        updated_at INTEGER NOT NULL DEFAULT (unixepoch())
      )
    `,
    `
      CREATE TABLE IF NOT EXISTS twoFactor (
        id TEXT PRIMARY KEY,
        secret TEXT NOT NULL,
        backupCodes TEXT NOT NULL,
        verified INTEGER NOT NULL DEFAULT 0,
        failedVerificationCount INTEGER NOT NULL DEFAULT 0,
        lockedUntil INTEGER,
        userId TEXT NOT NULL UNIQUE
      )
    `,
    `
      CREATE TABLE IF NOT EXISTS verifications (
        id TEXT PRIMARY KEY,
        identifier TEXT NOT NULL,
        value TEXT NOT NULL,
        expires_at INTEGER NOT NULL,
        created_at INTEGER NOT NULL DEFAULT (unixepoch()),
        updated_at INTEGER NOT NULL DEFAULT (unixepoch())
      )
    `,
    `
      CREATE TABLE IF NOT EXISTS fair_play_events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id TEXT NOT NULL,
        type TEXT NOT NULL,
        game_id TEXT,
        reporter_user_id TEXT,
        metadata_json TEXT,
        created_at INTEGER DEFAULT (unixepoch())
      )
    `,
    `
      CREATE TABLE IF NOT EXISTS fair_play_cases (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'open',
        reason TEXT NOT NULL,
        note TEXT,
        reviewed_by TEXT,
        created_at INTEGER DEFAULT (unixepoch()),
        updated_at INTEGER DEFAULT (unixepoch())
      )
    `,
    `
      CREATE TABLE IF NOT EXISTS sessions (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        token_hash TEXT NOT NULL UNIQUE,
        expires_at INTEGER NOT NULL,
        created_at INTEGER DEFAULT (unixepoch()),
        last_seen_at INTEGER DEFAULT (unixepoch())
      )
    `,
    `
      CREATE TABLE IF NOT EXISTS puzzle_progress (
        user_id TEXT NOT NULL,
        puzzle_id INTEGER NOT NULL,
        completed_at INTEGER DEFAULT (unixepoch()),
        PRIMARY KEY (user_id, puzzle_id)
      )
    `,
    `
      CREATE TABLE IF NOT EXISTS daily_streak (
        user_id TEXT PRIMARY KEY,
        current_streak INTEGER NOT NULL DEFAULT 0,
        longest_streak INTEGER NOT NULL DEFAULT 0,
        last_day TEXT,
        hidden INTEGER NOT NULL DEFAULT 0,
        updated_at INTEGER DEFAULT (unixepoch())
      )
    `,
    `
      CREATE TABLE IF NOT EXISTS daily_puzzle_completions (
        user_id TEXT NOT NULL,
        day TEXT NOT NULL,
        puzzle_id INTEGER NOT NULL,
        created_at INTEGER DEFAULT (unixepoch()),
        PRIMARY KEY (user_id, day)
      )
    `,
    `
      CREATE TABLE IF NOT EXISTS friend_streaks (
        id TEXT PRIMARY KEY,
        invite_code TEXT NOT NULL UNIQUE,
        creator_user_id TEXT NOT NULL,
        partner_user_id TEXT,
        current_streak INTEGER NOT NULL DEFAULT 0,
        longest_streak INTEGER NOT NULL DEFAULT 0,
        last_day TEXT,
        created_at INTEGER DEFAULT (unixepoch()),
        accepted_at INTEGER,
        updated_at INTEGER DEFAULT (unixepoch())
      )
    `,
    `
      CREATE TABLE IF NOT EXISTS streak_reminders (
        user_id TEXT PRIMARY KEY,
        enabled INTEGER NOT NULL DEFAULT 0,
        hour INTEGER NOT NULL DEFAULT 19,
        timezone_offset_minutes INTEGER NOT NULL DEFAULT 420,
        last_sent_day TEXT,
        updated_at INTEGER DEFAULT (unixepoch())
      )
    `,
    `
      CREATE TABLE IF NOT EXISTS login_codes (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL,
        code_hash TEXT NOT NULL,
        expires_at INTEGER NOT NULL,
        attempts INTEGER NOT NULL DEFAULT 0,
        consumed_at INTEGER,
        requested_ip TEXT,
        created_at INTEGER DEFAULT (unixepoch())
      )
    `,
    `
      CREATE TABLE IF NOT EXISTS game_analyses (
        cache_key TEXT PRIMARY KEY,
        game_id TEXT,
        moves_hash TEXT NOT NULL,
        movetime_ms INTEGER,
        depth INTEGER,
        engine_label TEXT NOT NULL,
        engine_source TEXT NOT NULL,
        analysis_json TEXT NOT NULL,
        created_at INTEGER DEFAULT (unixepoch()),
        updated_at INTEGER DEFAULT (unixepoch())
      )
    `,
    `
      CREATE TABLE IF NOT EXISTS camps (
        id TEXT PRIMARY KEY,
        owner_key TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        archetype TEXT NOT NULL,
        aggression REAL NOT NULL,
        caution REAL NOT NULL,
        trickiness REAL NOT NULL,
        rating INTEGER NOT NULL DEFAULT 760,
        wins INTEGER NOT NULL DEFAULT 0,
        losses INTEGER NOT NULL DEFAULT 0,
        draws INTEGER NOT NULL DEFAULT 0,
        league_division INTEGER NOT NULL DEFAULT 1,
        league_week TEXT,
        training_points INTEGER NOT NULL DEFAULT 0,
        specialization TEXT,
        daily_streak INTEGER NOT NULL DEFAULT 0,
        daily_streak_longest INTEGER NOT NULL DEFAULT 0,
        daily_bout_last_day TEXT,
        site_points INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER DEFAULT (unixepoch()),
        updated_at INTEGER DEFAULT (unixepoch())
      )
    `,
    `
      CREATE TABLE IF NOT EXISTS camp_bouts (
        id TEXT PRIMARY KEY,
        camp_id TEXT NOT NULL,
        game_id TEXT NOT NULL,
        opponent_bot_id TEXT NOT NULL,
        opponent_name TEXT NOT NULL,
        opponent_level INTEGER NOT NULL,
        opponent_rating INTEGER NOT NULL,
        camp_side TEXT NOT NULL,
        outcome TEXT NOT NULL,
        rating_before INTEGER NOT NULL,
        rating_after INTEGER NOT NULL,
        mode TEXT NOT NULL DEFAULT 'sparring',
        training_gained INTEGER NOT NULL DEFAULT 0,
        report_json TEXT NOT NULL,
        created_at INTEGER DEFAULT (unixepoch())
      )
    `,
    `
      CREATE TABLE IF NOT EXISTS camp_fixtures (
        id TEXT PRIMARY KEY,
        camp_id TEXT NOT NULL,
        week_key TEXT NOT NULL,
        division INTEGER NOT NULL,
        slot INTEGER NOT NULL,
        opponent_camp_id TEXT,
        opponent_bot_id TEXT,
        opponent_name TEXT NOT NULL,
        opponent_level INTEGER NOT NULL,
        opponent_rating INTEGER NOT NULL,
        opponent_archetype TEXT,
        opponent_specialization TEXT,
        opponent_aggression REAL,
        opponent_caution REAL,
        opponent_trickiness REAL,
        status TEXT NOT NULL DEFAULT 'pending',
        game_id TEXT,
        bout_id TEXT,
        outcome TEXT,
        created_at INTEGER DEFAULT (unixepoch()),
        played_at INTEGER
      )
    `,
    `
      CREATE TABLE IF NOT EXISTS camp_point_ledger (
        id TEXT PRIMARY KEY,
        camp_id TEXT NOT NULL,
        amount INTEGER NOT NULL,
        reason TEXT NOT NULL,
        reference_id TEXT,
        balance_after INTEGER NOT NULL,
        created_at INTEGER DEFAULT (unixepoch())
      )
    `,
    `
      CREATE TABLE IF NOT EXISTS camp_fixture_bets (
        id TEXT PRIMARY KEY,
        fixture_id TEXT NOT NULL UNIQUE,
        camp_id TEXT NOT NULL,
        stake INTEGER NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending',
        payout INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER DEFAULT (unixepoch()),
        settled_at INTEGER
      )
    `,
    `
      CREATE TABLE IF NOT EXISTS game_positions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        game_id TEXT NOT NULL,
        ply INTEGER NOT NULL,
        position_hash TEXT NOT NULL,
        move_uci TEXT,
        result TEXT NOT NULL,
        white_rating INTEGER,
        black_rating INTEGER,
        created_at INTEGER DEFAULT (unixepoch())
      )
    `,
    `
      CREATE TABLE IF NOT EXISTS studies (
        id TEXT PRIMARY KEY,
        owner_user_id TEXT NOT NULL,
        name TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        visibility TEXT NOT NULL CHECK (visibility IN ('public','unlisted','private')),
        topics TEXT NOT NULL DEFAULT '[]',
        revision INTEGER NOT NULL DEFAULT 1,
        likes_count INTEGER NOT NULL DEFAULT 0,
        views_count INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      )
    `,
    `
      CREATE TABLE IF NOT EXISTS study_chapters (
        id TEXT PRIMARY KEY,
        study_id TEXT NOT NULL REFERENCES studies(id) ON DELETE CASCADE,
        title TEXT NOT NULL,
        source TEXT NOT NULL,
        position TEXT NOT NULL,
        counting TEXT,
        orientation TEXT NOT NULL DEFAULT 'white',
        tags TEXT NOT NULL DEFAULT '{}',
        tree_json TEXT NOT NULL DEFAULT '[]',
        hide_moves INTEGER NOT NULL DEFAULT 0,
        order_index INTEGER NOT NULL,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      )
    `,
    `
      CREATE TABLE IF NOT EXISTS study_members (
        study_id TEXT NOT NULL REFERENCES studies(id) ON DELETE CASCADE,
        user_id TEXT NOT NULL,
        role TEXT NOT NULL CHECK (role IN ('owner','contributor','reader')),
        created_at INTEGER NOT NULL,
        PRIMARY KEY (study_id, user_id)
      )
    `,
    `
      CREATE TABLE IF NOT EXISTS study_likes (
        study_id TEXT NOT NULL REFERENCES studies(id) ON DELETE CASCADE,
        user_id TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        PRIMARY KEY (study_id, user_id)
      )
    `,
  ];

  for (const statement of tableStatements) {
    await db.execute(statement);
  }

  // Second pass: Create all indexes after tables exist
  const indexStatements: InStatement[] = [
    'CREATE INDEX IF NOT EXISTS idx_games_finished_at ON games(finished_at DESC)',
    'CREATE INDEX IF NOT EXISTS idx_games_created_at ON games(created_at DESC)',
    'CREATE INDEX IF NOT EXISTS idx_games_white_user_id ON games(white_user_id)',
    'CREATE INDEX IF NOT EXISTS idx_games_black_user_id ON games(black_user_id)',
    // B-tree name indexes help equality/prefix lookups. Leading-wildcard LIKE '%x%' still scans;
    // keep player search to >= 2 chars and consider FTS later if scrape cost grows.
    'CREATE INDEX IF NOT EXISTS idx_games_white_name ON games(white_name)',
    'CREATE INDEX IF NOT EXISTS idx_games_black_name ON games(black_name)',
    'CREATE INDEX IF NOT EXISTS idx_games_game_mode ON games(game_mode)',
    'CREATE INDEX IF NOT EXISTS idx_games_rated ON games(rated)',
    'CREATE INDEX IF NOT EXISTS idx_games_user_games ON games(white_user_id, finished_at DESC)',
    'CREATE INDEX IF NOT EXISTS idx_users_rating ON users(rating DESC)',
    'CREATE INDEX IF NOT EXISTS idx_users_username ON users(username)',
    'CREATE INDEX IF NOT EXISTS idx_user_pace_ratings_pace ON user_pace_ratings(pace, rating DESC)',
    'CREATE INDEX IF NOT EXISTS idx_accounts_user_id ON accounts(user_id)',
    'CREATE UNIQUE INDEX IF NOT EXISTS idx_accounts_provider_account ON accounts(provider_id, account_id)',
    'CREATE INDEX IF NOT EXISTS idx_auth_sessions_user_id ON auth_sessions(user_id)',
    'CREATE INDEX IF NOT EXISTS idx_auth_sessions_expires_at ON auth_sessions(expires_at)',
    'CREATE INDEX IF NOT EXISTS idx_twoFactor_userId ON twoFactor(userId)',
    'CREATE INDEX IF NOT EXISTS idx_verifications_identifier ON verifications(identifier)',
    'CREATE INDEX IF NOT EXISTS idx_verifications_expires_at ON verifications(expires_at)',
    'CREATE INDEX IF NOT EXISTS idx_fair_play_events_user_id ON fair_play_events(user_id, created_at DESC)',
    'CREATE INDEX IF NOT EXISTS idx_fair_play_events_game_id ON fair_play_events(game_id, created_at DESC)',
    'CREATE INDEX IF NOT EXISTS idx_fair_play_cases_user_id ON fair_play_cases(user_id, updated_at DESC)',
    'CREATE INDEX IF NOT EXISTS idx_fair_play_cases_status ON fair_play_cases(status, updated_at DESC)',
    'CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at)',
    'CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id)',
    'CREATE INDEX IF NOT EXISTS idx_puzzle_progress_user_id ON puzzle_progress(user_id, completed_at DESC)',
    'CREATE INDEX IF NOT EXISTS idx_daily_puzzle_completions_user_day ON daily_puzzle_completions(user_id, day DESC)',
    'CREATE INDEX IF NOT EXISTS idx_friend_streaks_creator ON friend_streaks(creator_user_id)',
    'CREATE INDEX IF NOT EXISTS idx_friend_streaks_partner ON friend_streaks(partner_user_id)',
    'CREATE INDEX IF NOT EXISTS idx_login_codes_email ON login_codes(email)',
    'CREATE INDEX IF NOT EXISTS idx_login_codes_expires_at ON login_codes(expires_at)',
    'CREATE INDEX IF NOT EXISTS idx_game_analyses_game_id ON game_analyses(game_id, updated_at DESC)',
    'CREATE INDEX IF NOT EXISTS idx_game_analyses_moves_hash ON game_analyses(moves_hash, updated_at DESC)',
    'CREATE INDEX IF NOT EXISTS idx_game_positions_hash ON game_positions(position_hash)',
    'CREATE INDEX IF NOT EXISTS idx_game_positions_game ON game_positions(game_id, ply)',
    'CREATE INDEX IF NOT EXISTS idx_game_positions_move ON game_positions(position_hash, move_uci)',
    'CREATE INDEX IF NOT EXISTS idx_camps_owner_key ON camps(owner_key)',
    'CREATE INDEX IF NOT EXISTS idx_camp_bouts_camp ON camp_bouts(camp_id, created_at DESC)',
    'CREATE INDEX IF NOT EXISTS idx_camp_fixtures_camp_week ON camp_fixtures(camp_id, week_key)',
    'CREATE INDEX IF NOT EXISTS idx_camp_fixtures_week_division ON camp_fixtures(week_key, division)',
    'CREATE INDEX IF NOT EXISTS idx_camp_point_ledger_camp ON camp_point_ledger(camp_id, created_at DESC)',
    'CREATE INDEX IF NOT EXISTS idx_camp_fixture_bets_camp ON camp_fixture_bets(camp_id)',
    'CREATE INDEX IF NOT EXISTS idx_studies_visibility_updated ON studies(visibility, updated_at DESC)',
    'CREATE INDEX IF NOT EXISTS idx_studies_owner ON studies(owner_user_id)',
    'CREATE INDEX IF NOT EXISTS idx_study_chapters_study_order ON study_chapters(study_id, order_index)',
    'CREATE INDEX IF NOT EXISTS idx_study_members_user ON study_members(user_id)',
  ];

  for (const statement of indexStatements) {
    try {
      await db.execute(statement);
    } catch (error) {
      // Skip indexes that fail (table might not exist yet in some edge cases)
      if (error instanceof Error && error.message.includes('no such table')) {
        continue;
      }
      throw error;
    }
  }

  await ensureColumn('feedback', 'visible', 'INTEGER NOT NULL DEFAULT 1');
  await ensureColumn('feedback', 'deleted_at', 'INTEGER');
  await ensureColumn('feedback', 'deleted_by', 'TEXT');
  await ensureColumn('feedback', 'moderation_note', 'TEXT');
  await ensureColumn('feedback', 'user_id', 'TEXT');
  await ensureColumn('users', 'fair_play_status', "TEXT NOT NULL DEFAULT 'clear'");
  await ensureColumn('users', 'rated_restricted_at', 'INTEGER');
  await ensureColumn('users', 'rated_restriction_note', 'TEXT');
  await ensureColumn('users', 'rating', `INTEGER NOT NULL DEFAULT ${INITIAL_USER_RATING}`);
  await ensureColumn('users', 'rated_games', 'INTEGER NOT NULL DEFAULT 0');
  await ensureColumn('users', 'wins', 'INTEGER NOT NULL DEFAULT 0');
  await ensureColumn('users', 'losses', 'INTEGER NOT NULL DEFAULT 0');
  await ensureColumn('users', 'draws', 'INTEGER NOT NULL DEFAULT 0');

  try {
    await db.execute(`
      CREATE TRIGGER IF NOT EXISTS set_initial_user_rating_after_insert
      AFTER INSERT ON users
      FOR EACH ROW
      WHEN NEW.rating = 1500
        AND NEW.rated_games = 0
        AND NEW.wins = 0
        AND NEW.losses = 0
        AND NEW.draws = 0
      BEGIN
        UPDATE users SET rating = ${INITIAL_USER_RATING} WHERE id = NEW.id;
      END
    `);
  } catch (error) {
    // Skip if table doesn't exist (fresh database)
    if (error instanceof Error && error.message.includes('no such table')) {
      logInfo('migration_trigger_skipped_table_not_exists');
    } else {
      throw error;
    }
  }

  await ensureColumn('users', 'name', 'TEXT');
  await ensureColumn('users', 'image', 'TEXT');
  await ensureColumn('users', 'email_verified', 'INTEGER NOT NULL DEFAULT 0');
  await ensureColumn('users', 'twoFactorEnabled', 'INTEGER NOT NULL DEFAULT 0');
  await ensureColumn('twoFactor', 'verified', 'INTEGER NOT NULL DEFAULT 0');
  await ensureColumn('twoFactor', 'failedVerificationCount', 'INTEGER NOT NULL DEFAULT 0');
  await ensureColumn('twoFactor', 'lockedUntil', 'INTEGER');
  await ensureColumn('users', 'username_updated_at', 'INTEGER');
  await ensureColumn('games', 'white_user_id', 'TEXT');
  await ensureColumn('games', 'black_user_id', 'TEXT');
  await ensureColumn('games', 'rated', 'INTEGER NOT NULL DEFAULT 0');
  await ensureColumn('games', 'game_mode', "TEXT NOT NULL DEFAULT 'private'");
  await ensureColumn('games', 'game_type', "TEXT NOT NULL DEFAULT 'human'");
  await ensureColumn('games', 'opponent_type', 'TEXT');
  await ensureColumn('games', 'opponent_name', 'TEXT');
  await ensureColumn('games', 'bot_level', 'INTEGER');
  await ensureColumn('games', 'bot_color', 'TEXT');
  await ensureColumn('games', 'bot_id', 'TEXT');
  await ensureColumn('games', 'white_rating_before', 'INTEGER');
  await ensureColumn('games', 'black_rating_before', 'INTEGER');
  await ensureColumn('games', 'white_rating_after', 'INTEGER');
  await ensureColumn('games', 'black_rating_after', 'INTEGER');
  await ensureColumn('camps', 'league_division', 'INTEGER NOT NULL DEFAULT 1');
  await ensureColumn('camps', 'league_week', 'TEXT');
  await ensureColumn('camps', 'training_points', 'INTEGER NOT NULL DEFAULT 0');
  await ensureColumn('camps', 'specialization', 'TEXT');
  await ensureColumn('camps', 'daily_streak', 'INTEGER NOT NULL DEFAULT 0');
  await ensureColumn('camps', 'daily_streak_longest', 'INTEGER NOT NULL DEFAULT 0');
  await ensureColumn('camps', 'daily_bout_last_day', 'TEXT');
  await ensureColumn('camps', 'site_points', 'INTEGER NOT NULL DEFAULT 0');
  await ensureColumn('camp_bouts', 'mode', "TEXT NOT NULL DEFAULT 'sparring'");
  await ensureColumn('camp_bouts', 'training_gained', 'INTEGER NOT NULL DEFAULT 0');
  await ensureColumn('camp_fixtures', 'opponent_specialization', 'TEXT');
  await ensureColumn('puzzle_progress', 'last_played_at', 'INTEGER');
  await ensureColumn('puzzle_progress', 'attempts', 'INTEGER NOT NULL DEFAULT 0');
  await ensureColumn('puzzle_progress', 'successes', 'INTEGER NOT NULL DEFAULT 0');
  await ensureColumn('puzzle_progress', 'failures', 'INTEGER NOT NULL DEFAULT 0');

  await runMigrationOnce('users-name-backfill-v1', async (executor) => {
    await executor.execute(`
      UPDATE users
      SET name = COALESCE(
            NULLIF(TRIM(name), ''),
            NULLIF(TRIM(username), ''),
            CASE
              WHEN instr(email, '@') > 1 THEN substr(email, 1, instr(email, '@') - 1)
              ELSE email
            END
          )
      WHERE name IS NULL OR TRIM(name) = ''
    `);
  });

  await runMigrationOnce('users-email-verified-backfill-v1', async (executor) => {
    await executor.execute(`
      UPDATE users
      SET email_verified = 1
      WHERE email_verified = 0
        AND email IS NOT NULL
        AND email != ''
    `);
  });

  await runMigrationOnce('puzzle-progress-timestamps-backfill-v1', async (executor) => {
    await executor.execute(`
      UPDATE puzzle_progress
      SET last_played_at = COALESCE(last_played_at, completed_at, unixepoch())
      WHERE last_played_at IS NULL
    `);
  });

  await runMigrationOnce('puzzle-progress-counters-backfill-v1', async (executor) => {
    await executor.execute(`
      UPDATE puzzle_progress
      SET attempts = COALESCE(attempts, 0),
          successes = COALESCE(successes, CASE WHEN completed_at IS NOT NULL THEN 1 ELSE 0 END),
          failures = COALESCE(failures, 0)
    `);
  });

  await runMigrationOnce('game-positions-unique-ply-v1', async (executor) => {
    await executor.execute(`
      DELETE FROM game_positions
      WHERE id NOT IN (
        SELECT MIN(id) FROM game_positions GROUP BY game_id, ply
      )
    `);
    await executor.execute(
      'CREATE UNIQUE INDEX IF NOT EXISTS idx_game_positions_game_ply_unique ON game_positions(game_id, ply)',
    );
  });

  await runMigrationOnce('fair-play-single-open-case-v1', async (executor) => {
    await executor.execute(`
      UPDATE fair_play_cases
      SET status = 'reviewed',
          note = COALESCE(note, 'Merged duplicate open case'),
          updated_at = unixepoch()
      WHERE status = 'open'
        AND id NOT IN (
          SELECT MAX(id) FROM fair_play_cases WHERE status = 'open' GROUP BY user_id
        )
    `);
    await executor.execute(`
      CREATE UNIQUE INDEX IF NOT EXISTS idx_fair_play_cases_one_open_per_user
      ON fair_play_cases(user_id)
      WHERE status = 'open'
    `);
  });
}

async function runMigrationOnce(
  id: string,
  migrate: (executor: SqlExecutor) => Promise<void>,
): Promise<void> {
  const transaction = await db.transaction('write');
  try {
    const claim = await transaction.execute({
      sql: 'INSERT OR IGNORE INTO schema_migrations (id, applied_at) VALUES (?, unixepoch())',
      args: [id],
    });
    if (claim.rowsAffected > 0) {
      await migrate(transaction);
      logInfo('schema_migration_applied', { id });
    }
    await transaction.commit();
  } catch (error) {
    if (!transaction.closed) {
      await transaction.rollback().catch(() => undefined);
    }
    throw error;
  } finally {
    transaction.close();
  }
}

export async function executeWithTiming(
  executor: SqlExecutor,
  statement: InStatement,
  context?: string
): Promise<ReturnType<SqlExecutor['execute']>> {
  const startTime = Date.now();
  totalQueries += 1;

  try {
    const result = await executor.execute(statement);
    const duration = Date.now() - startTime;

    if (duration > SLOW_QUERY_THRESHOLD_MS) {
      slowQueries += 1;
      const sqlPreview = typeof statement === 'string'
        ? statement.slice(0, 100)
        : statement.sql?.slice(0, 100) || 'unknown';
      logWarn('slow_query', {
        durationMs: duration,
        sql: sqlPreview,
        context: context || 'unknown',
      });
    }

    return result;
  } catch (error) {
    const duration = Date.now() - startTime;
    logError('query_failed', error, {
      durationMs: duration,
      context: context || 'unknown',
    });
    throw error;
  }
}

export async function initDatabase(): Promise<void> {
  assertProductionUsesDurableDatabase();
  const config = getDatabaseConfig();
  db = config.client;

  await withDatabaseWriteLock(() => runSchemaMigration());

  logInfo('database_initialized', {
    mode: config.mode,
    location: config.location,
  });
}

export function getDatabaseStats() {
  return {
    totalQueries,
    slowQueries,
    slowQueryThresholdMs: SLOW_QUERY_THRESHOLD_MS,
  };
}

// Minimal connectivity probe for /api/health — avoids a full-table aggregate.
export async function pingDatabase(): Promise<void> {
  await db.execute('SELECT 1');
}


/**
 * LibSQL Connection Management Notes:
 *
 * Local SQLite:
 * - No connection pooling needed (SQLite handles concurrent access via file locks)
 * - Single client instance is sufficient
 *
 * Turso (remote LibSQL):
 * - @libsql/client manages HTTP connections internally
 * - No explicit connection pooling configuration required
 * - Client handles connection reuse automatically
 *
 * Conclusion: No additional connection pooling implementation needed at this time.
 * The current single client instance is appropriate for both local and Turso deployments.
 */

export function isSqliteBusyError(error: unknown) {
  return error instanceof Error && error.message.includes('SQLITE_BUSY');
}

let databaseWriteQueue: Promise<void> = Promise.resolve();

export async function withDatabaseWriteLock<T>(work: () => Promise<T>): Promise<T> {
  let release!: () => void;
  const queued = new Promise<void>((resolve) => {
    release = resolve;
  });
  const previous = databaseWriteQueue;
  databaseWriteQueue = queued;
  await previous;
  try {
    return await work();
  } finally {
    release();
  }
}
