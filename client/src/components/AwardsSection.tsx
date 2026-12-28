import { AWARD_CATEGORIES, getAwardMetricKey } from '@shared/awards';
import { useAwards } from '../lib/awards';
import { useTranslation } from '../lib/i18n';

export default function AwardsSection() {
  const { t } = useTranslation();
  const { data, isLoading } = useAwards();

  if (isLoading || !data) return null;

  const earnedCount = data.awards.filter(award => award.earned).length;

  return (
    <section className="space-y-4 border-t border-surface-hover/70 pt-8" data-testid="awards-section">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-text-bright">{t('awards.title')}</h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-text-dim">{t('awards.desc')}</p>
        </div>
        <span
          className="rounded-full border border-surface-hover bg-surface px-3 py-1 text-xs font-semibold text-text-dim"
          data-testid="awards-summary"
        >
          {t('awards.summary', { earned: earnedCount, total: data.awards.length })}
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {AWARD_CATEGORIES.map(category => (
          <div key={category} className="rounded-xl border border-surface-hover/70 bg-surface/55 p-4">
            <h3 className="text-sm font-semibold text-text-bright">{t(`awards.category.${category}`)}</h3>
            <ul className="mt-3 space-y-2">
              {data.awards.filter(award => award.category === category).map(award => (
                <li key={award.id} className="flex items-center gap-3 text-sm" data-testid={`award-${award.id}`}>
                  <span aria-hidden="true" className={award.earned ? 'text-accent' : 'text-text-dim'}>
                    {award.earned ? '★' : '☆'}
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
