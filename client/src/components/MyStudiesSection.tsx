import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from '../lib/i18n';
import { routes, studyEditRoute, studyRoute } from '../lib/routes';
import { studyListQueryOptions } from '../queries/studies';

const dateFormatters = {
  th: new Intl.DateTimeFormat('th-TH', { month: 'short', day: 'numeric', year: 'numeric' }),
  en: new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
};

export default function MyStudiesSection() {
  const { t, lang } = useTranslation();
  const dateFormatter = lang === 'th' ? dateFormatters.th : dateFormatters.en;
  const query = useQuery(studyListQueryOptions({ author: 'me', limit: 20, offset: 0 }));

  return (
    <section id="account-studies" className="ui-card scroll-mt-24 space-y-4 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold text-text-bright">{t('studies.account_title')}</h2>
        </div>
        <Link to={routes.studies} className="ui-btn-secondary px-3 py-1.5 text-xs">
          {t('studies.account_new')}
        </Link>
      </div>

      {query.isPending && (
        <div className="h-16 animate-pulse rounded-control bg-surface-alt" aria-hidden="true" />
      )}

      {query.isError && (
        <div className="flex items-center gap-2 text-sm text-text-dim" role="alert">
          <span>{t('studies.error')}</span>
          <button type="button" onClick={() => void query.refetch()} className="ui-btn-secondary px-2 py-1 text-xs">
            {t('studies.retry')}
          </button>
        </div>
      )}

      {query.data && query.data.items.length === 0 && (
        <p className="text-sm text-text-dim">{t('studies.account_empty')}</p>
      )}

      {query.data && query.data.items.length > 0 && (
        <ul className="divide-y divide-border text-sm">
          {query.data.items.map((study) => (
            <li key={study.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <div className="min-w-0">
                <Link to={studyRoute(study.id)} className="block truncate font-medium text-text-bright hover:text-primary-light">
                  {study.name}
                </Link>
                <p className="text-xs text-text-dim">
                  {study.visibility} · {t('studies.chapters_count', { count: study.chapterCount })} · {dateFormatter.format(new Date(study.updatedAt * 1000))}
                </p>
              </div>
              <Link to={studyEditRoute(study.id)} className="ui-btn-secondary px-2.5 py-1 text-xs">
                {t('studies.account_edit')}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
