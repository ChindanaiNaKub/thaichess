import { describe, expect, it } from 'vitest';
import { createEmptyBoard, createInitialGameState, makeMove } from '@shared/engine';
import { deserializeAnalysisPosition } from '@shared/engineAdapter';
import { getEndgameTablebaseMove, probeEndgameTablebase } from '@shared/endgameTablebase';
import { getBotMoveForLevel } from '@shared/botEngine';
import { mulberry32 } from '@shared/random';
import type { GameState } from '@shared/types';

function stateFromSnapshot(snapshot: string): GameState {
  const parsed = deserializeAnalysisPosition(snapshot);
  if (!parsed) throw new Error(`Invalid snapshot: ${snapshot}`);
  const base = createInitialGameState(0, 0);
  return {
    ...base,
    board: parsed.board.map((row) => row.map((cell) => (cell ? { ...cell } : null))),
    turn: parsed.turn,
    counting: parsed.counting ? { ...parsed.counting } : null,
  };
}

function playWithBots(snapshot: string, level: number, maxPlies: number): GameState {
  let state = stateFromSnapshot(snapshot);
  const randomFn = mulberry32(7);
  for (let ply = 0; ply < maxPlies && !state.gameOver; ply += 1) {
    const move = getBotMoveForLevel(state, level, { maxMs: 25, randomFn });
    if (!move) break;
    const next = makeMove(state, move.from, move.to);
    if (!next) break;
    state = next;
  }
  return state;
}

describe('endgame tablebase', () => {
  it('recognizes rook endgames as wins and finds a mate within the counting limit', () => {
    const state = stateFromSnapshot('8/6k1/8/4R3/8/8/2K5/8 w');
    const probe = probeEndgameTablebase(state);
    expect(probe).toMatchObject({ applicable: true, strongColor: 'white', strongWin: true });
    expect(probe.distance).toBeGreaterThan(0);

    const move = getEndgameTablebaseMove(state);
    expect(move).not.toBeNull();
    const next = makeMove(state, move!.from, move!.to);
    expect(next).not.toBeNull();
    expect(probeEndgameTablebase(next!).distance).toBeLessThan(probe.distance);

    const finished = playWithBots('8/6k1/8/4R3/8/8/2K5/8 w', 4, 80);
    expect(finished.gameOver).toBe(true);
    expect(finished.winner).toBe('white');
    expect(finished.resultReason).toBe('checkmate');
  });

  it('plays the defeated side optimally so testable drawn material stays drawn', () => {
    const knightState = stateFromSnapshot('7k/8/8/8/8/8/8/4K1N1 w');
    const khonState = stateFromSnapshot('7k/8/8/8/8/8/8/4K1S1 w');
    const metState = stateFromSnapshot('7k/8/8/8/8/8/8/4K1M1 w');
    const pawnState = stateFromSnapshot('8/5k2/8/3P4/2K5/8/8/8 w');
    expect(probeEndgameTablebase(knightState)).toMatchObject({ applicable: true, strongWin: false });
    expect(probeEndgameTablebase(khonState)).toMatchObject({ applicable: true, strongWin: false });
    expect(probeEndgameTablebase(metState)).toMatchObject({ applicable: true, strongWin: false });
    expect(probeEndgameTablebase(pawnState)).toMatchObject({ applicable: true, strongWin: false });
    expect(getEndgameTablebaseMove(knightState)).toBeNull();

    const knightGame = playWithBots('7k/8/8/8/8/8/8/4K1N1 w', 4, 200);
    expect(knightGame.gameOver).toBe(true);
    expect(knightGame.winner).toBeNull();
  });

  it('finds an immediate checkmate when one is available', () => {
    const board = createEmptyBoard();
    board[0][0] = { type: 'K', color: 'black' };
    board[0][2] = { type: 'K', color: 'white' };
    board[2][1] = { type: 'R', color: 'white' };
    const state: GameState = { ...createInitialGameState(0, 0), board, turn: 'white' };
    const move = getEndgameTablebaseMove(state);
    expect(move).not.toBeNull();
    const next = makeMove(state, move!.from, move!.to);
    expect(next?.gameOver).toBe(true);
    expect(next?.winner).toBe('white');
  });

  it('does not apply to positions with more than one piece per side', () => {
    const state = stateFromSnapshot('1nsmksnr/pppppppp/8/8/8/8/PPPPPPPP/RNSKMSNR w');
    expect(probeEndgameTablebase(state).applicable).toBe(false);
    expect(getEndgameTablebaseMove(state)).toBeNull();
  });
});
