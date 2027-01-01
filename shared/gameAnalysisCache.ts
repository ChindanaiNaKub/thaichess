import type { MakrukRulesProfile, Move } from './types';
import { createInitialGameState, makeMove } from './engine';
import type { AnalysisPositionSnapshot } from './engineAdapter';

export const SHARED_REVIEW_CACHE_PREFIX = 'game-review:v2';
export const DEFAULT_BULK_REVIEW_MOVETIME_MS = 200;

function serializeMoveForHash(move: Move): string {
  return [
    move.from.row,
    move.from.col,
    move.to.row,
    move.to.col,
    move.promotion ?? '-',
    move.promoted ? '1' : '0',
  ].join(',');
}

/**
 * 64-bit FNV-1a over move squares + promotion state (piece metadata like
 * `captured` and `movedPiece` is derived by the board and intentionally ignored).
 */
export function getGameMovesHash(moves: Move[]): string {
  let hash = 0xcbf29ce484222325n;
  const prime = 0x100000001b3n;
  const mask = 0xffffffffffffffffn;
  const text = moves.map(serializeMoveForHash).join(';');

  for (let index = 0; index < text.length; index += 1) {
    hash ^= BigInt(text.charCodeAt(index));
    hash = (hash * prime) & mask;
  }

  return `${moves.length}-${hash.toString(16).padStart(16, '0')}`;
}

/**
 * Content-addressed server key: no movetime bucket so each rules profile stores
 * at most one shared row per move sequence on free-tier Turso storage/writes.
 */
export function getSharedGameReviewCacheKey(params: {
  moves: Move[];
  rulesProfile?: MakrukRulesProfile;
}): string {
  const movesHash = getGameMovesHash(params.moves);
  return `${SHARED_REVIEW_CACHE_PREFIX}:${params.rulesProfile ?? 'legacy-playok'}:${movesHash}`;
}

export function getSharedGameReviewRulesProfile(cacheKey: string): MakrukRulesProfile | null {
  if (!cacheKey.startsWith(`${SHARED_REVIEW_CACHE_PREFIX}:`)) return null;
  const parts = cacheKey.split(':');
  if (parts.length !== 4) return null;
  if (parts[2] === 'federation-2569' || parts[2] === 'legacy-playok') return parts[2];
  return null;
}

export function isGameAnalysisForMoves(
  analysis: { moves?: unknown; evaluations?: unknown } | null | undefined,
  moves: Move[],
): boolean {
  if (!analysis || !Array.isArray(analysis.moves) || !Array.isArray(analysis.evaluations)) return false;
  if (analysis.moves.length !== moves.length || analysis.evaluations.length !== moves.length + 1) return false;
  if (moves.length === 0) return false;

  for (let index = 0; index < moves.length; index += 1) {
    const entry = analysis.moves[index] as { move?: Move; moveIndex?: number } | null;
    if (entry?.moveIndex !== index || !entry.move) return false;
    const a = entry.move;
    const b = moves[index];
    if (
      a.from?.row !== b.from.row
      || a.from?.col !== b.from.col
      || a.to?.row !== b.to.row
      || a.to?.col !== b.to.col
      || (a.promotion ?? null) !== (b.promotion ?? null)
    ) {
      return false;
    }
  }

  return true;
}

/**
 * Returns the legal prefix of moves and the `moves.length + 1` position snapshots
 * (`snapshots[i]` is the position before move `i`, last entry is final position).
 */
export function buildReviewPositionSnapshots(
  moves: Move[],
  rulesProfile: MakrukRulesProfile = 'legacy-playok',
): { moves: Move[]; snapshots: AnalysisPositionSnapshot[] } {
  let state = createInitialGameState(0, 0, rulesProfile);
  const validMoves: Move[] = [];
  const snapshots: AnalysisPositionSnapshot[] = [{
    board: state.board,
    turn: state.turn,
    counting: state.counting,
  }];

  for (const move of moves) {
    const nextState = makeMove(state, move.from, move.to);
    if (!nextState) break;
    validMoves.push(move);
    snapshots.push({
      board: nextState.board,
      turn: nextState.turn,
      counting: nextState.counting,
    });
    state = nextState;
  }

  return { moves: validMoves, snapshots };
}

/**
 * Caps concurrent WASM engine instances to avoid mobile browser out-of-memory tab kills.
 * A single engine with `stockfish` WASM costs ~160-180 MB resident RAM.
 */
export function getDefaultReviewPoolSize(
  hardwareConcurrency?: number | null,
  options?: { deviceMemoryGb?: number | null; saveData?: boolean; isMobile?: boolean },
): number {
  const cores = hardwareConcurrency && hardwareConcurrency > 0 ? hardwareConcurrency : 4;
  if (
    cores <= 2
    || options?.saveData
    || (typeof options?.deviceMemoryGb === 'number' && options.deviceMemoryGb <= 2)
  ) {
    return 1;
  }
  if (options?.isMobile || (typeof options?.deviceMemoryGb === 'number' && options.deviceMemoryGb <= 4)) {
    return 2;
  }
  return Math.min(4, Math.max(2, Math.floor(cores / 2)));
}
