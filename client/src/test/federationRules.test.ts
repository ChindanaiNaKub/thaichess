import { describe, expect, it } from 'vitest';
import { deserializeBoardPosition } from '@shared/engineAdapter';
import {
  advanceFederationCounting,
  getFederationCountingState,
  getFederationPositionKey,
  getSpecialBoardHonorCountingState,
  isThreefoldRepetition,
} from '@shared/federationRules';
import type { Board, CountingState, PieceColor } from '@shared/types';

function board(fen: string): Board {
  const parsed = deserializeBoardPosition(fen);
  if (!parsed) throw new Error(`bad board ${fen}`);
  return parsed;
}

function boardHonor(currentCount: number, countingColor: PieceColor): CountingState {
  return {
    active: true,
    type: 'board_honor',
    countingColor,
    strongerColor: countingColor === 'white' ? 'black' : 'white',
    currentCount,
    startCount: 0,
    limit: 128,
    finalAttackPending: false,
  };
}

function piecesHonor(
  currentCount: number,
  limit: number,
  countingColor: PieceColor,
  finalAttackPending = false,
): CountingState {
  return {
    active: true,
    type: 'pieces_honor',
    countingColor,
    strongerColor: countingColor === 'white' ? 'black' : 'white',
    currentCount,
    startCount: currentCount,
    limit,
    finalAttackPending,
  };
}

describe('federation-2569 counting', () => {
  it('T2 starts pieces honor after the last bia promotes against a bare king', () => {
    const counting = getFederationCountingState(board('4k3/8/4M3/8/8/8/8/4K3'), 'black');
    expect(counting).toMatchObject({
      type: 'pieces_honor',
      countingColor: 'black',
      strongerColor: 'white',
      currentCount: 3,
      limit: 64,
      active: true,
    });
  });

  it('T4 returns no count for bare kings', () => {
    expect(getFederationCountingState(board('8/8/4k3/8/8/8/8/4K3'), 'white')).toBeNull();
  });

  it('T5 starts board honor automatically at equal material', () => {
    const counting = getFederationCountingState(board('4k3/r7/8/8/8/8/R7/3K4'), 'white');
    expect(counting).toMatchObject({
      type: 'board_honor',
      active: true,
      limit: 128,
      currentCount: 0,
    });
  });

  it('T6 counts the last-bia capture as board-honor ply 1', () => {
    const step = advanceFederationCounting(null, board('4k1n1/8/8/8/R7/8/8/3K4'), 'white');
    expect(step.draw).toBe(false);
    expect(step.counting).toMatchObject({ type: 'board_honor', currentCount: 1, limit: 128 });
  });

  it('T7 continues the board count after a material flip', () => {
    const step = advanceFederationCounting(boardHonor(60, 'white'), board('r3k3/8/8/8/R7/8/2M5/3K4'), 'black');
    expect(step.draw).toBe(false);
    expect(step.counting).toMatchObject({ type: 'board_honor', currentCount: 61 });
  });

  it('T8 draws when the board count reaches 128', () => {
    const step = advanceFederationCounting(boardHonor(127, 'black'), board('7k/8/6K1/8/8/8/R7/7n'), 'white');
    expect(step).toEqual({ counting: null, draw: true });
  });

  it('T9 switches from board honor to pieces honor at ply 126', () => {
    const step = advanceFederationCounting(boardHonor(125, 'black'), board('7k/8/6K1/8/8/8/8/7R'), 'white');
    expect(step.draw).toBe(false);
    expect(step.counting).toMatchObject({
      type: 'pieces_honor',
      countingColor: 'black',
      strongerColor: 'white',
      currentCount: 3,
      limit: 16,
    });
  });

  it('T10 draws at ply 127 when the capture leaves a bare king', () => {
    const step = advanceFederationCounting(boardHonor(126, 'black'), board('7k/8/6K1/8/8/8/8/7R'), 'white');
    expect(step).toEqual({ counting: null, draw: true });
  });

  it('T11 counts a bare Khun last-bia capture as its first number', () => {
    const step = advanceFederationCounting(null, board('8/8/8/8/4k3/8/8/R2K4'), 'black');
    expect(step.draw).toBe(false);
    expect(step.counting).toMatchObject({
      type: 'pieces_honor',
      countingColor: 'black',
      strongerColor: 'white',
      currentCount: 4,
      limit: 16,
    });
  });

  it('T12 draws immediately when N + 1 exceeds the limit', () => {
    const step = advanceFederationCounting(null, board('8/8/8/8/4k3/8/8/RNSKMSNR'), 'black');
    expect(step).toEqual({ counting: null, draw: true });
  });

  it('T13 keeps the pieces-honor limit after a capture', () => {
    const step = advanceFederationCounting(
      piecesHonor(3, 8, 'black'),
      board('8/8/8/3k4/8/8/8/4K2R'),
      'black',
    );
    expect(step.draw).toBe(false);
    expect(step.counting).toMatchObject({ type: 'pieces_honor', currentCount: 4, limit: 8 });
  });

  it('T14 draws when the final attack misses mate', () => {
    const step = advanceFederationCounting(
      piecesHonor(16, 16, 'black', true),
      board('7k/R7/8/8/8/2N5/8/1R1K4'),
      'white',
    );
    expect(step).toEqual({ counting: null, draw: true });
  });

  it('T15 detects threefold repetition by position key', () => {
    const key = getFederationPositionKey(board('4k3/8/8/8/8/8/8/R3K3'), 'white');
    expect(isThreefoldRepetition([key, 'other', key, key], key)).toBe(true);
    expect(isThreefoldRepetition([key, 'other', key], key)).toBe(false);
  });

  it('T20 counts a requested board-honor count while Bia stay on the board', () => {
    const step = advanceFederationCounting(
      getSpecialBoardHonorCountingState('black'),
      board('4k3/8/8/8/p7/P7/8/K7'),
      'black',
    );
    expect(step.draw).toBe(false);
    expect(step.counting).toMatchObject({
      type: 'board_honor',
      active: true,
      countingColor: 'black',
      currentCount: 1,
      limit: 128,
    });
  });

  it('T21 draws a requested board-honor count at 128 plies with Bia still frozen', () => {
    const step = advanceFederationCounting(boardHonor(127, 'black'), board('4k3/8/8/8/p7/P7/8/K7'), 'black');
    expect(step).toEqual({ counting: null, draw: true });
  });

  it('T22 carries a requested board-honor count on after the last Bia leaves', () => {
    const step = advanceFederationCounting(boardHonor(10, 'black'), board('4k3/r7/8/8/8/8/R7/3K4'), 'black');
    expect(step.draw).toBe(false);
    expect(step.counting).toMatchObject({ type: 'board_honor', currentCount: 11, limit: 128 });
  });

  it('T23 ignores the board clock while Bia remain and no count was requested', () => {
    const step = advanceFederationCounting(null, board('4k3/8/8/8/p7/P7/8/K7'), 'black');
    expect(step).toEqual({ counting: null, draw: false });
  });

  it('T19 uses the smallest pieces-honor limit for one Khon and two Ma', () => {
    const counting = getFederationCountingState(board('4k3/8/8/8/8/8/8/1NSKN3'), 'black');
    expect(counting).toMatchObject({
      type: 'pieces_honor',
      countingColor: 'black',
      strongerColor: 'white',
      currentCount: 5,
      limit: 32,
    });
  });
});
