import { useTranslation } from '../lib/i18n';
import { setDailyStreakHidden, useDailyStreak } from '../lib/dailyStreak';

export default function DailyStreakSetting() {
  const { t } = useTranslation();
  const summary = useDailyStreak();

  if (!summary) return null;

  return (
    <section className="space-y-3 border-t border-surface-hover/70 pt-8" data-testid="daily-streak-setting">
      <h2 className="text-xl font-bold text-text-bright">{t('account.streak_title')}</h2>
      <p className="max-w-2xl text-sm leading-6 text-text-dim">{t('account.streak_desc')}</p>
      <label className="flex cursor-pointer items-center gap-2 text-sm text-text-bright">
        <input
          type="checkbox"
          checked={!summary.hidden}
          onChange={(event) => {
            void setDailyStreakHidden(!event.target.checked);
          }}
        />
        {t('account.streak_show')}
      </label>
    </section>
  );
}
