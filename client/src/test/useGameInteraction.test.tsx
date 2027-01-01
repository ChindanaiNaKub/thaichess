import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createInitialGameState } from '@shared/engine';
import type { ClientGameState } from '@shared/types';
import { useGameInteraction } from '../hooks/useGameInteraction';

const { socketMock, playLocalMoveSoundMock } = vi.hoisted(() => ({
  socketMock: { emit: vi.fn() },
  playLocalMoveSoundMock: vi.fn(),
}));

vi.mock('../lib/socket', () => ({ socket: socketMock }));

vi.mock('../lib/sounds', () => ({
  playLocalMoveSound: (...args: unknown[]) => playLocalMoveSoundMock(...args),
}));

function makeGameState(overrides: Partial<ClientGameState> = {}): ClientGameState {
  return {
    ...createInitialGameState(300_000, 300_000),
    gameId: 'local-test',
    gameMode: 'private',
    rated: false,
    status: 'playing',
    playerColor: 'white',
    whitePlayerName: 'White',
    blackPlayerName: 'Black',
    whiteRating: null,
    blackRating: null,
    whitePresence: { status: 'active', latencyMs: null, lastSeenAt: null },
    blackPresence: { status: 'active', latencyMs: null, lastSeenAt: null },
    drawOffer: null,
    ...overrides,
  } as ClientGameState;
}

describe('useGameInteraction', () => {
  beforeEach(() => {
    socketMock.emit.mockReset();
    playLocalMoveSoundMock.mockReset();
  });

  it('sounds the move the moment the player clicks it, before the server echoes', () => {
    const gameState = makeGameState();
    const { result } = renderHook(() => useGameInteraction({
      gameState,
      playerColor: 'white',
      isMyTurn: true,
    }));

    act(() => {
      result.current.handleSquareClick({ row: 2, col: 4 });
    });
    expect(playLocalMoveSoundMock).not.toHaveBeenCalled();

    act(() => {
      result.current.handleSquareClick({ row: 3, col: 4 });
    });

    expect(socketMock.emit).toHaveBeenCalledWith('make_move', { from: { row: 2, col: 4 }, to: { row: 3, col: 4 } });
    expect(playLocalMoveSoundMock).toHaveBeenCalledTimes(1);
    expect(playLocalMoveSoundMock).toHaveBeenCalledWith(gameState.board, { row: 2, col: 4 }, { row: 3, col: 4 });
  });

  it('sounds a dragged move too', () => {
    const gameState = makeGameState();
    const { result } = renderHook(() => useGameInteraction({
      gameState,
      playerColor: 'white',
      isMyTurn: true,
    }));

    act(() => {
      result.current.handlePieceDrop({ row: 2, col: 4 }, { row: 3, col: 4 });
    });

    expect(playLocalMoveSoundMock).toHaveBeenCalledTimes(1);
    expect(socketMock.emit).toHaveBeenCalledWith('make_move', { from: { row: 2, col: 4 }, to: { row: 3, col: 4 } });
  });

  it('stays silent for an illegal drop', () => {
    const gameState = makeGameState();
    const { result } = renderHook(() => useGameInteraction({
      gameState,
      playerColor: 'white',
      isMyTurn: true,
    }));

    act(() => {
      result.current.handlePieceDrop({ row: 2, col: 4 }, { row: 5, col: 4 });
    });

    expect(playLocalMoveSoundMock).not.toHaveBeenCalled();
    expect(socketMock.emit).not.toHaveBeenCalled();
  });
});
