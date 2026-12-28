import type { NavigateFunction } from 'react-router-dom';
import { routes } from '../lib/routes';
import { useTranslation } from '../lib/i18n';

const CAMP_STEPS = [
  { titleKey: 'home.camp_step1_title', descKey: 'home.camp_step1_desc' },
  { titleKey: 'home.camp_step2_title', descKey: 'home.camp_step2_desc' },
  { titleKey: 'home.camp_step3_title', descKey: 'home.camp_step3_desc' },
];

export function HomeCampSection({ navigate }: { navigate: NavigateFunction }) {
  const { t } = useTranslation();

  return (
    <section className="ui-card p-5 sm:p-6">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-center lg:gap-10">
        <div>
          <p className="ui-eyebrow text-accent-text">{t('home.camp_eyebrow')}</p>
          <h2 className="ui-title mt-2 font-display text-2xl sm:text-3xl">{t('home.camp_title')}</h2>
          <p className="ui-body mt-3 max-w-xl text-sm leading-6 sm:text-base">{t('home.camp_desc')}</p>
          <button
            type="button"
            onClick={() => navigate(routes.camp)}
            className="mt-5 inline-flex items-center justify-center rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-light"
          >
            {t('home.camp_cta')}
          </button>
        </div>
        <ol className="flex flex-col gap-3">
          {CAMP_STEPS.map((step, index) => (
            <li key={step.titleKey} className="flex items-start gap-3 rounded-xl border border-border bg-surface-alt/70 px-4 py-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-surface font-display text-xs font-bold text-text-bright">
                {String(index + 1).padStart(2, '0')}
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-text-bright">{t(step.titleKey)}</span>
                <span className="mt-0.5 block text-xs leading-5 text-text">{t(step.descKey)}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
