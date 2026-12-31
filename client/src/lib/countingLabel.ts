import type { CountingState } from '@shared/types';

import type { TranslateFn } from './i18n';

export type { TranslateFn };

export function getCountingMovesLeft(counting: CountingState): number {
  if (!counting.active) return counting.limit;
  if (counting.finalAttackPending) return 0;
  return Math.max(0, counting.limit - counting.currentCount);
}

export function getCountingLabel(
  t: TranslateFn,
  counting: CountingState,
): string {
  if (!counting.active) {
    return t('game.counting_available', {
      type: t(counting.type === 'board_honor' ? 'game.counting_board_honor' : 'game.counting_pieces_honor'),
      color: t(counting.countingColor === 'white' ? 'common.white' : 'common.black'),
    });
  }
  if (counting.finalAttackPending) {
    return t('game.counting_final', {
      type: t(counting.type === 'board_honor' ? 'game.counting_board_honor' : 'game.counting_pieces_honor'),
    });
  }
  return t('game.counting_status', {
    type: t(counting.type === 'board_honor' ? 'game.counting_board_honor' : 'game.counting_pieces_honor'),
    color: t(counting.countingColor === 'white' ? 'common.white' : 'common.black'),
    current: counting.currentCount,
    limit: counting.limit,
  });
}
