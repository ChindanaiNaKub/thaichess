import { canRequestSpecialBoardHonorCount } from '@shared/engine';
import type { Board, CountingState, PieceColor } from '@shared/types';

export type TranslateFn = (key: string, params?: Record<string, string | number>) => string;

export interface CountingLabelState {
  board: Board;
  turn: PieceColor;
  whiteTime: number;
  blackTime: number;
  counting: CountingState | null;
  gameOver: boolean;
}

export function getCountingLabel(
  t: TranslateFn,
  state: CountingLabelState,
): string | null {
  const { counting } = state;

  if (!counting) {
    return canRequestSpecialBoardHonorCount(state) ? t('game.counting_special_available') : null;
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

  return t('game.counting_status', {
    type,
    color: t(counting.countingColor === 'white' ? 'common.white' : 'common.black'),
    current: counting.currentCount,
    limit: counting.limit,
  });
}
