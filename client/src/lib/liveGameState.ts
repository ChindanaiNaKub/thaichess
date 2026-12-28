import type { ClientGameState, ClientMoveGameState, Move } from '@shared/types';

export function applyMoveUpdate(prev: ClientGameState | null, moveState: ClientMoveGameState, move: Move): ClientGameState {
  return {
    ...moveState,
    moveHistory: prev ? [...prev.moveHistory, move] : [move],
  };
}
