import { canStartCounting } from '@shared/engine';
import type { Board, CountingState, MakrukRulesProfile, PieceColor } from '@shared/types';

import type { TranslateFn } from './i18n';

export type { TranslateFn };

/** The slice of game state a counting label depends on. */
export interface CountingLabelState {
  board: Board;
  turn: PieceColor;
  whiteTime: number;
  blackTime: number;
  counting: CountingState | null;
  gameOver: boolean;
  rulesProfile?: MakrukRulesProfile;
}

function isFederationBoardHonor(counting: CountingState): boolean {
  return counting.type === 'board_honor' && counting.limit === 128;
}

export function getCountingMovesLeft(counting: CountingState): number {
  if (!counting.active) return isFederationBoardHonor(counting) ? 64 : counting.limit;
  if (counting.finalAttackPending) return 0;
  const remaining = Math.max(0, counting.limit - counting.currentCount);
  return isFederationBoardHonor(counting) ? Math.ceil(remaining / 2) : remaining;
}

export function getCountingDisplay(counting: CountingState): { current: number; limit: number } {
  if (!isFederationBoardHonor(counting)) {
    return { current: counting.currentCount, limit: counting.limit };
  }
  return {
    current: Math.min(64, Math.ceil(counting.currentCount / 2)),
    limit: 64,
  };
}

export function getCountingLabel(
  t: TranslateFn,
  state: CountingLabelState,
): string | null {
  const { counting } = state;

  if (!counting) {
    return canStartCounting(state) ? t('game.counting_special_available') : null;
  }

  const type = t(counting.type === 'board_honor' ? 'game.counting_board_honor' : 'game.counting_pieces_honor');

  if (!counting.active) {
    return t('game.counting_available', {
      type,
      color: t(counting.countingColor === 'white' ? 'common.white' : 'common.black'),
    });
  }
  if (counting.finalAttackPending) {
    return t('game.counting_final', { type });
  }
  const display = getCountingDisplay(counting);
  return t('game.counting_status', {
    type,
    color: t(counting.countingColor === 'white' ? 'common.white' : 'common.black'),
    current: display.current,
    limit: display.limit,
  });
}
