import type { PieceColor } from '@shared/types';
import type { GameOverOutcome } from './GameOverOutcomeMark';

type TranslateFn = (key: string, params?: Record<string, string | number>) => string;

export function getGameOverReasonText(
  reason: string,
  isDraw: boolean,
  t: TranslateFn,
): string {
  switch (reason) {
    case 'checkmate': return isDraw ? '' : t('gameover.by_checkmate');
    case 'resignation': return t('gameover.by_resign');
    case 'timeout': return t('gameover.by_timeout');
    case 'stalemate': return t('gameover.by_stalemate');
    case 'draw_agreement': return t('gameover.by_agreement');
    case 'insufficient_material': return t('gameover.by_material');
    case 'threefold_repetition': return t('gameover.by_repetition');
    case 'counting_rule': return t('gameover.by_counting');
    default: return t('gameover.by_unknown');
  }
}

/** Gold wash / title for draw, personal win, or null-seat table victory. */
export function isGameOverCelebratory(
  winner: PieceColor | null,
  playerColor: PieceColor | null,
): boolean {
  if (!winner) return true;
  if (playerColor == null) return true;
  return winner === playerColor;
}

/** Felt Table seal: null-seat decisive uses gold win mark, never personal loss. */
export function resolveGameOverOutcome(
  winner: PieceColor | null,
  playerColor: PieceColor | null,
): GameOverOutcome {
  if (!winner) return 'draw';
  if (playerColor == null) return 'win';
  return winner === playerColor ? 'win' : 'loss';
}

/** Shared Modal/Panel climax copy. */
export function getGameOverResultLabel(
  t: TranslateFn,
  winner: PieceColor | null,
  playerColor: PieceColor | null,
): string {
  if (!winner) return t('gameover.draw');
  if (playerColor) {
    return winner === playerColor ? t('gameover.you_win') : t('gameover.you_lost');
  }
  if (winner === 'white') return `${t('common.white')} ${t('gameover.is_victorious')}`;
  if (winner === 'black') return `${t('common.black')} ${t('gameover.is_victorious')}`;
  return t('gameover.draw');
}
