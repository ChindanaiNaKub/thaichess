import { AWARD_CATEGORIES, getAwardMetricKey } from '@shared/awards';
import { useAwards } from '../lib/awards';
import { useTranslation } from '../lib/i18n';
import { JellyStar } from './jelly/jelly-icons';

export default function AwardsSection() {
  const { t } = useTranslation();
  const { data, isLoading } = useAwards();

  if (isLoading || !data) return null;

  const earnedCount = data.awards.filter(award => award.earned).length;

  return (
    <section
      id="account-awards"
      className="ui-card scroll-mt-24 space-y-4 p-5 sm:p-6"
      data-testid="awards-section"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-text-bright">{t('awards.title')}</h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-text-dim">{t('awards.desc')}</p>
        </div>
        <span
          className="ui-chip"
          data-testid="awards-summary"
        >
          {t('awards.summary', { earned: earnedCount, total: data.awards.length })}
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {AWARD_CATEGORIES.map(category => (
          <div key={category} className="rounded-card border border-border bg-surface/55 p-4">
            <h3 className="text-sm font-semibold text-text-bright">{t(`awards.category.${category}`)}</h3>
            <ul className="mt-3 space-y-2">
              {data.awards.filter(award => award.category === category).map(award => (
                <li key={award.id} className="group flex items-center gap-3 text-sm" data-testid={`award-${award.id}`}>
                  <span aria-hidden="true" className="flex w-5 shrink-0 items-center justify-center">
                    {award.earned ? (
                      <JellyStar size={20} className="jelly-bounce-hover" />
                    ) : (
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="text-text-dim"
                      >
                        <path d="M12 3.2l2.7 5.47 6.03.88-4.36 4.25 1.03 6.01L12 16.98l-5.4 2.83 1.03-6.01L3.27 9.55l6.03-.88L12 3.2Z" />
                      </svg>
                    )}
                  </span>
                  <span className={`min-w-0 flex-1 ${award.earned ? 'text-text-bright' : 'text-text-dim'}`}>
                    {t(`awards.metric.${getAwardMetricKey(award.metric)}`, { count: award.threshold })}
                  </span>
                  <span className="shrink-0 text-xs text-text-dim">
                    {award.earned
                      ? t('awards.earned')
                      : t('awards.progress', { value: Math.min(award.value, award.threshold), threshold: award.threshold })}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
