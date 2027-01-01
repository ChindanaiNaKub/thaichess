import { useEffect, useRef } from 'react';
import type { GameState, MakrukRulesProfile, Move } from '@shared/types';
import { createInitialGameState, makeMove } from '@shared/engine';
import { playMoveOutcomeSound } from '../lib/sounds';

type ScrubSoundSource = {
  moveHistory: Move[];
  isCheck: boolean;
  isCheckmate?: boolean;
  rulesProfile?: MakrukRulesProfile;
};

function replayPlyState(moveHistory: Move[], plyIndex: number, rulesProfile?: MakrukRulesProfile): GameState | null {
  let state = createInitialGameState(0, 0, rulesProfile);

  for (let index = 0; index <= plyIndex; index += 1) {
    const move = moveHistory[index];
    if (!move) return null;
    const next = makeMove(state, move.from, move.to);
    if (!next) return null;
    state = next;
  }

  return state;
}

function resolvePlySound(source: ScrubSoundSource, plyIndex: number) {
  const move = source.moveHistory[plyIndex];
  if (!move) return null;

  if (plyIndex === source.moveHistory.length - 1) {
    return { move, isCheck: source.isCheck, isCheckmate: Boolean(source.isCheckmate) };
  }

  const state = replayPlyState(source.moveHistory, plyIndex, source.rulesProfile);
  if (!state) return { move, isCheck: false, isCheckmate: false };

  return { move, isCheck: state.isCheck, isCheckmate: state.isCheckmate };
}

/**
 * Plays a piece sound while browsing the move list of a game that is still live
 * (finished games go through usePostGameReview instead).
 */
export function useScrubMoveSound(source: ScrubSoundSource | null | undefined, viewMoveIndex: number | null) {
  const moveCount = source?.moveHistory.length ?? 0;
  const previousRef = useRef({ viewMoveIndex, moveCount });

  useEffect(() => {
    const previous = previousRef.current;
    previousRef.current = { viewMoveIndex, moveCount };

    if (!source || moveCount === 0) return;
    // A live move arriving already played its own sound.
    if (moveCount !== previous.moveCount) return;
    if (viewMoveIndex === previous.viewMoveIndex) return;

    const plyIndex = viewMoveIndex === null ? moveCount - 1 : viewMoveIndex;
    const outcome = resolvePlySound(source, plyIndex);
    if (outcome) playMoveOutcomeSound(outcome, outcome.move);
  }, [moveCount, source, viewMoveIndex]);
}
