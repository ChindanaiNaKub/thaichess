import { describe, expect, it } from 'vitest';
import { createLessonGameState, formatMoveLabel } from '../lib/lessonSharedUtils';
import { createInitialBoard } from '@shared/engine';
import type { LessonScene } from '../lib/lessons';

describe('lessonSharedUtils', () => {
  it('creates an isolated game state from a scene', () => {
    const board = createInitialBoard();
    const scene = { board, toMove: 'black' } as LessonScene;
    const state = createLessonGameState(scene);

    expect(state.turn).toBe('black');
    expect(state.moveHistory).toEqual([]);
    expect(state.gameOver).toBe(false);
    expect(state.board).not.toBe(board);
    expect(state.board).toEqual(board);
  });

  it('formats move labels with algebraic squares', () => {
    expect(formatMoveLabel({ from: { row: 0, col: 0 }, to: { row: 7, col: 7 } })).toBe('a1-h8');
    expect(formatMoveLabel({ from: { row: 0, col: 0 }, to: { row: 7, col: 7 } }, 'th')).toBe('ก1-ญ8');
  });
});
