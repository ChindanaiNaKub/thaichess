import type { CountingState } from '@shared/types';
import { getCountingMovesLeft } from '../lib/countingLabel';
import { useTranslation } from '../lib/i18n';

type CountingMovesLeftBadgeProps = {
  counting: CountingState | null | undefined;
  className?: string;
};

/** Persistent rule-dependent count: shows how many Sak Mak moves remain. */
export default function CountingMovesLeftBadge({ counting, className = '' }: CountingMovesLeftBadgeProps) {
  const { t } = useTranslation();
  if (!counting?.active) return null;

  const label = counting.finalAttackPending
    ? t('game.counting_moves_left_final')
    : t('game.counting_moves_left', { count: getCountingMovesLeft(counting) });

  return (
    <span
      data-testid="sak-mak-badge"
      role="status"
      className={`inline-flex items-center rounded-full border border-accent/40 bg-accent/10 px-2.5 py-1 text-xs font-semibold text-accent-text whitespace-nowrap ${className}`}
    >
      {label}
    </span>
  );
}
