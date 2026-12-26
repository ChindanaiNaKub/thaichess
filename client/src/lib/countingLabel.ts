import type { CountingState } from '@shared/types';

export type TranslateFn = (key: string, params?: Record<string, string | number>) => string;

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
