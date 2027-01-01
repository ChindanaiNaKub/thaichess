import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createInitialGameState, makeMove } from '@shared/engine';
import type { Move } from '@shared/types';
import { useScrubMoveSound } from '../hooks/useScrubMoveSound';

const soundMocks = vi.hoisted(() => ({
  playMoveOutcomeSound: vi.fn(),
}));

vi.mock('../lib/sounds', () => soundMocks);

function createSampleMoves(): Move[] {
  const initial = createInitialGameState(0, 0);
  const afterWhite = makeMove(initial, { row: 2, col: 0 }, { row: 3, col: 0 });
  const afterBlack = afterWhite ? makeMove(afterWhite, { row: 5, col: 0 }, { row: 4, col: 0 }) : null;

  if (!afterBlack) {
    throw new Error('Failed to build the sample move list');
  }

  return afterBlack.moveHistory;
}

describe('useScrubMoveSound', () => {
  beforeEach(() => {
    soundMocks.playMoveOutcomeSound.mockClear();
  });

  it('stays silent on mount and while a live move arrives', () => {
    const moveHistory = createSampleMoves();
    const { rerender } = renderHook(
      ({ moves, viewIndex }) => useScrubMoveSound(
        { moveHistory: moves, isCheck: false },
        viewIndex,
      ),
      { initialProps: { moves: moveHistory, viewIndex: null as number | null } },
    );

    expect(soundMocks.playMoveOutcomeSound).not.toHaveBeenCalled();

    rerender({ moves: moveHistory.slice(0, 1), viewIndex: null });

    expect(soundMocks.playMoveOutcomeSound).not.toHaveBeenCalled();
  });

  it('plays a piece sound for every scrubbed ply', () => {
    const moveHistory = createSampleMoves();
    const { rerender } = renderHook(
      ({ viewIndex }) => useScrubMoveSound({ moveHistory, isCheck: false }, viewIndex),
      { initialProps: { viewIndex: null as number | null } },
    );

    rerender({ viewIndex: 0 });
    expect(soundMocks.playMoveOutcomeSound).toHaveBeenCalledTimes(1);

    rerender({ viewIndex: 1 });
    expect(soundMocks.playMoveOutcomeSound).toHaveBeenCalledTimes(2);

    rerender({ viewIndex: -1 });
    expect(soundMocks.playMoveOutcomeSound).toHaveBeenCalledTimes(2);

    rerender({ viewIndex: null });
    expect(soundMocks.playMoveOutcomeSound).toHaveBeenCalledTimes(3);
  });
});
