import { describe, expect, it } from 'vitest';
import { createInitialGameState, getLegalMoves, makeMove } from '@shared/engine';
import { parseGamePgn, serializeGamePgn } from '@shared/gamePgn';
import type { Move } from '@shared/types';

function playFirstLegalMoves(count: number): Move[] {
  let state = createInitialGameState(0, 0);
  const moves: Move[] = [];
  for (let index = 0; index < count; index += 1) {
    let played: Move | null = null;
    for (let row = 0; row < 8 && !played; row += 1) {
      for (let col = 0; col < 8 && !played; col += 1) {
        const piece = state.board[row][col];
        if (!piece || piece.color !== state.turn) continue;
        const legal = getLegalMoves(state.board, { row, col });
        if (legal.length === 0) continue;
        const next = makeMove(state, { row, col }, legal[0]);
        if (!next) continue;
        played = next.moveHistory[next.moveHistory.length - 1] ?? null;
        if (played) state = next;
      }
    }
    if (!played) break;
    moves.push(played);
  }
  return moves;
}

describe('game PGN', () => {
  it('round-trips a game through PGN', () => {
    const moves = playFirstLegalMoves(6);
    const pgn = serializeGamePgn({ moves, result: 'white', tags: { White: 'A', Black: 'B' } });
    expect(pgn).toContain('[Result "1-0"]');

    const parsed = parseGamePgn(pgn);
    expect(parsed).not.toBeNull();
    expect(parsed?.moves).toHaveLength(moves.length);
    expect(parsed?.result).toBe('1-0');
    for (let index = 0; index < moves.length; index += 1) {
      expect(parsed?.moves[index]!.from).toEqual(moves[index]!.from);
      expect(parsed?.moves[index]!.to).toEqual(moves[index]!.to);
    }
  });

  it('accepts coordinate moves and ignores variations', () => {
    const moves = playFirstLegalMoves(2);
    const coord = moves.map((move) => `${'abcdefgh'[move.from.col]}${move.from.row + 1}${'abcdefgh'[move.to.col]}${move.to.row + 1}`).join(' ');
    const parsed = parseGamePgn(`1. ${coord} *`);
    expect(parsed?.moves).toHaveLength(2);
    expect(parsed?.result).toBe('*');
  });

  it('accepts the hyphenated and Thai board notation shown in the move list', () => {
    const hyphenated = parseGamePgn('1. e3-e4 e6-e5 *');
    expect(hyphenated?.moves).toHaveLength(2);
    expect(hyphenated?.moves[0]?.from).toEqual({ row: 2, col: 4 });
    expect(hyphenated?.moves[0]?.to).toEqual({ row: 3, col: 4 });

    const thai = parseGamePgn('1. จ3-จ4 ฉ6-ฉ5 *');
    expect(thai?.moves).toHaveLength(2);
    expect(thai?.moves[0]?.from).toEqual({ row: 2, col: 4 });
    expect(thai?.moves[1]?.from).toEqual({ row: 5, col: 5 });
  });

  it('rejects unreadable PGN', () => {
    expect(parseGamePgn('1. Zz9 *')).toBeNull();
    expect(parseGamePgn('')).toBeNull();
  });
});
