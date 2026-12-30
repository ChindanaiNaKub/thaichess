import { useEffect } from 'react';
import { Flame } from './icons';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { useTranslation } from '../lib/i18n';
import { useDailyStreak } from '../lib/dailyStreak';
import { routes } from '../lib/routes';

interface DailyStreakBadgeProps {
  className?: string;
}

export default function DailyStreakBadge({ className = '' }: DailyStreakBadgeProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { loading, sessionChecked, refreshUser } = useAuth();
  const summary = useDailyStreak();

  useEffect(() => {
    if (sessionChecked || loading) return;
    void refreshUser().catch(() => undefined);
  }, [loading, refreshUser, sessionChecked]);

  if (!summary || summary.hidden || summary.currentStreak <= 0) return null;

  const paused = summary.state === 'paused';

  return (
    <button
      type="button"
      onClick={() => { void navigate(routes.dailyPuzzle); }}
      data-testid="daily-streak-badge"
      aria-label={t('streak.badge_aria', { count: summary.currentStreak })}
      title={paused ? t('streak.badge_paused_hint', { count: summary.currentStreak }) : t('streak.badge_title', { count: summary.currentStreak })}
      className={`
        inline-flex items-center gap-1 rounded-md border px-2 text-xs font-semibold transition-colors
        ${paused
          ? 'border-gold/50 bg-gold/15 text-text-bright'
          : 'border-accent/35 bg-accent/10 text-text-bright'}
        ${className}
      `}
    >
      <Flame size={13} aria-hidden="true" className={paused ? 'text-gold' : 'text-accent'} />
      <span>{summary.currentStreak}</span>
      {paused ? (
        <span className="font-normal text-text-dim">{t('streak.badge_paused_short')}</span>
      ) : null}
    </button>
  );
}
