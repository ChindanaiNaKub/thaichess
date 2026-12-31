import type { Move } from './types';
import { createInitialGameState, makeMove, moveToNotation } from './engine';
import { groupGames, resolveSanMove, tokenizePgn } from './studyPgn';

export interface GamePgnInput {
  moves: Move[];
  result?: string | null;
  tags?: Record<string, string>;
}

export interface ParsedGamePgn {
  moves: Move[];
  result: string | null;
  tags: Record<string, string>;
}

const PGN_RESULT_PATTERN = /^(?:1-0|0-1|1\/2-1\/2|\*)$/;

function escapeTagValue(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

function normalizePgnResult(result: string | null | undefined): string {
  if (!result) return '*';
  if (result === 'white' || result === '1-0') return '1-0';
  if (result === 'black' || result === '0-1') return '0-1';
  if (result === 'draw' || result === '1/2-1/2') return '1/2-1/2';
  return '*';
}

export function serializeGamePgn({ moves, result, tags = {} }: GamePgnInput): string {
  let state = createInitialGameState(0, 0);
  const tokens: string[] = [];

  for (let index = 0; index < moves.length; index += 1) {
    const move = moves[index];
    const piece = state.board[move.from.row]?.[move.from.col];
    const next = makeMove(state, move.from, move.to);
    if (!piece || !next) break;
    const applied = next.moveHistory[next.moveHistory.length - 1] ?? move;
    let san = moveToNotation(applied, piece);
    if (next.isCheckmate) san += '#';
    else if (next.isCheck) san += '+';
    tokens.push(index % 2 === 0 ? `${Math.floor(index / 2) + 1}. ${san}` : san);
    state = next;
  }

  const pgnResult = normalizePgnResult(result ?? tags.Result);
  const effectiveTags: Record<string, string> = { ...tags, Result: pgnResult };
  const headerLines = Object.entries(effectiveTags)
    .filter(([key]) => /^[A-Za-z0-9_]+$/.test(key))
    .map(([key, value]) => `[${key} "${escapeTagValue(String(value))}"]`);

  const body = `${tokens.join(' ')}${tokens.length > 0 ? ' ' : ''}${pgnResult}`;
  return headerLines.length > 0 ? `${headerLines.join('\n')}\n\n${body}` : body;
}

/** Parses the mainline of the first game in a PGN. Returns null when a move is illegal or missing. */
export function parseGamePgn(pgn: string): ParsedGamePgn | null {
  const games = groupGames(tokenizePgn(pgn));
  const game = games[0];
  if (!game) return null;

  if (game.tags.FEN) return null;

  let state = createInitialGameState(0, 0);
  const moves: Move[] = [];
  let result: string | null = null;
  let depth = 0;

  for (const token of game.tokens) {
    if (token.type === 'open') {
      depth += 1;
      continue;
    }
    if (token.type === 'close') {
      depth = Math.max(0, depth - 1);
      continue;
    }
    if (depth > 0) continue;
    if (token.type === 'result') {
      result = token.value;
      continue;
    }
    if (token.type !== 'move') continue;
    const resolved = resolveSanMove(state, token.value);
    if (!resolved) return null;
    const applied = resolved.state.moveHistory[resolved.state.moveHistory.length - 1];
    if (!applied) return null;
    moves.push(applied);
    state = resolved.state;
  }

  if (moves.length === 0) return null;
  return { moves, result, tags: game.tags };
}

export function isPgnResult(value: string | null | undefined): boolean {
  return Boolean(value && PGN_RESULT_PATTERN.test(value));
}
