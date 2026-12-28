import { useTranslation } from '../lib/i18n';
import { setDailyStreakHidden, useDailyStreak } from '../lib/dailyStreak';

export default function DailyStreakSetting() {
  const { t } = useTranslation();
  const summary = useDailyStreak();

  if (!summary) return null;

  return (
    <div className="space-y-3" data-testid="daily-streak-setting">
      <div>
        <h3 className="text-base font-semibold text-text-bright">{t('account.streak_title')}</h3>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-text-dim">{t('account.streak_desc')}</p>
      </div>
      <label className="flex cursor-pointer items-start gap-2.5 text-sm text-text-bright">
        <input
          type="checkbox"
          className="ui-checkbox mt-0.5"
          checked={!summary.hidden}
          onChange={(event) => {
            void setDailyStreakHidden(!event.target.checked);
          }}
        />
        {t('account.streak_show')}
      </label>
    </div>
  );
}
