import type { GameAnalysis } from '../../../shared/analysis';
import type { MakrukRulesProfile, Move } from '../../../shared/types';
import {
  DEFAULT_BULK_REVIEW_MOVETIME_MS,
  SHARED_REVIEW_CACHE_PREFIX,
  getGameMovesHash,
  getSharedGameReviewCacheKey,
  getSharedGameReviewRulesProfile,
  isGameAnalysisForMoves,
} from '../../../shared/gameAnalysisCache';
import { logError } from '../logger';
import { db } from './connection';

export interface GameAnalysisCacheRecord {
  cacheKey: string;
  gameId: string | null;
  movesHash: string;
  analysis: GameAnalysis;
  updatedAt: number;
}

export async function getCachedGameAnalysis(cacheKey: string): Promise<GameAnalysisCacheRecord | null> {
  try {
    const result = await db.execute({
      sql: `
        SELECT cache_key, game_id, moves_hash, analysis_json, updated_at
        FROM game_analyses
        WHERE cache_key = ?
        LIMIT 1
      `,
      args: [cacheKey],
    });
    const row = result.rows[0];
    if (!row) return null;

    return {
      cacheKey: String(row.cache_key),
      gameId: row.game_id === null || row.game_id === undefined ? null : String(row.game_id),
      movesHash: String(row.moves_hash),
      analysis: JSON.parse(String(row.analysis_json)) as GameAnalysis,
      updatedAt: Number(row.updated_at ?? 0),
    };
  } catch (err) {
    logError('database_get_cached_game_analysis_failed', err, { cacheKey });
    return null;
  }
}

export async function saveCachedGameAnalysis(data: {
  cacheKey: string;
  gameId?: string | null;
  movesHash: string;
  movetimeMs?: number | null;
  depth?: number | null;
  analysis: GameAnalysis;
}): Promise<void> {
  try {
    await db.execute({
      sql: `
        INSERT INTO game_analyses (
          cache_key, game_id, moves_hash, movetime_ms, depth, engine_label, engine_source, analysis_json, updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, unixepoch())
        ON CONFLICT(cache_key) DO UPDATE SET
          game_id = excluded.game_id,
          moves_hash = excluded.moves_hash,
          movetime_ms = excluded.movetime_ms,
          depth = excluded.depth,
          engine_label = excluded.engine_label,
          engine_source = excluded.engine_source,
          analysis_json = excluded.analysis_json,
          updated_at = unixepoch()
      `,
      args: [
        data.cacheKey,
        data.gameId ?? null,
        data.movesHash,
        data.movetimeMs ?? null,
        data.depth ?? null,
        data.analysis.engine?.label ?? 'unknown',
        data.analysis.engine?.source ?? 'local',
        JSON.stringify(data.analysis),
      ],
    });
  } catch (err) {
    logError('database_save_cached_game_analysis_failed', err, {
      cacheKey: data.cacheKey,
      gameId: data.gameId ?? null,
      movesHash: data.movesHash,
    });
  }
}

/**
 * Content-addressed shared reviews use `ON CONFLICT DO NOTHING` so a first
 * verified entry cannot be overwritten by later client uploads.
 */
export async function saveSharedGameReview(data: {
  gameId?: string | null;
  moves: Move[];
  rulesProfile?: MakrukRulesProfile;
  movetimeMs: number;
  analysis: GameAnalysis;
}): Promise<void> {
  const rulesProfile = data.rulesProfile ?? 'legacy-playok';
  const movesHash = getGameMovesHash(data.moves);
  const cacheKey = getSharedGameReviewCacheKey({
    moves: data.moves,
    rulesProfile,
    movetimeMs: data.movetimeMs,
  });

  try {
    await db.execute({
      sql: `
        INSERT INTO game_analyses (
          cache_key, game_id, moves_hash, movetime_ms, depth, engine_label, engine_source, analysis_json, updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, unixepoch())
        ON CONFLICT(cache_key) DO NOTHING
      `,
      args: [
        cacheKey,
        data.gameId ?? null,
        movesHash,
        data.movetimeMs,
        null,
        data.analysis.engine?.label ?? 'Browser Fairy-Stockfish',
        data.analysis.engine?.source ?? 'local',
        JSON.stringify(data.analysis),
      ],
    });
  } catch (err) {
    logError('database_save_shared_game_review_failed', err, {
      cacheKey,
      movesHash,
    });
  }
}

export async function getSharedGameReview(params: {
  moves: Move[];
  rulesProfile?: MakrukRulesProfile;
  movetimeMs?: number;
}): Promise<GameAnalysis | null> {
  const rulesProfile = params.rulesProfile ?? 'legacy-playok';
  const movetimeMs = params.movetimeMs ?? DEFAULT_BULK_REVIEW_MOVETIME_MS;
  const movesHash = getGameMovesHash(params.moves);
  const preferredKey = getSharedGameReviewCacheKey({
    moves: params.moves,
    rulesProfile,
    movetimeMs,
  });

  try {
    // 'game-review:v1:' is followed in code-point order by ';' (ASCII ':' + 1).
    const lowerBound = `${SHARED_REVIEW_CACHE_PREFIX}:`;
    const upperBound = `${SHARED_REVIEW_CACHE_PREFIX};`;
    const suffix = `:${rulesProfile}:${movesHash}`;
    const result = await db.execute({
      sql: `
        SELECT cache_key, analysis_json
        FROM game_analyses
        WHERE moves_hash = ?
          AND cache_key >= ?
          AND cache_key < ?
          AND substr(cache_key, -?) = ?
        ORDER BY (cache_key = ?) DESC, updated_at DESC
        LIMIT 8
      `,
      args: [movesHash, lowerBound, upperBound, suffix.length, suffix, preferredKey],
    });

    for (const row of result.rows) {
      const key = String(row.cache_key);
      if (getSharedGameReviewRulesProfile(key) !== rulesProfile) continue;

      try {
        const analysis = JSON.parse(String(row.analysis_json)) as GameAnalysis;
        if (!isGameAnalysisForMoves(analysis, params.moves)) continue;
        if (!isCleanGameAnalysisNumbers(analysis)) continue;
        return analysis;
      } catch {
        // Skip malformed cached row and try next candidate.
      }
    }

    return null;
  } catch (err) {
    logError('database_get_shared_game_review_failed', err, { movesHash });
    return null;
  }
}

function isCleanGameAnalysisNumbers(analysis: GameAnalysis): boolean {
  if (!Number.isFinite(analysis.whiteAccuracy) || !Number.isFinite(analysis.blackAccuracy)) return false;
  for (const move of analysis.moves) {
    if (
      !Number.isFinite(move.evalBefore)
      || !Number.isFinite(move.evalAfter)
      || !Number.isFinite(move.moveAccuracy)
    ) {
      return false;
    }
  }
  return true;
}
