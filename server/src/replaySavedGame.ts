import { createInitialGameState, makeMove } from '../../shared/engine';
import type { GameState, MakrukRulesProfile, Move, TimeControl } from '../../shared/types';

export function replaySavedMoves(
  moves: Array<Pick<Move, 'from' | 'to'>>,
  timeControl: TimeControl,
  rulesProfile: MakrukRulesProfile = 'legacy-playok',
): GameState | null {
  let state = createInitialGameState(timeControl.initial * 1000, timeControl.initial * 1000, rulesProfile);

  for (const move of moves) {
    const next = makeMove(state, move.from, move.to);
    if (!next) {
      return null;
    }
    state = next;
  }

  return state;
}
