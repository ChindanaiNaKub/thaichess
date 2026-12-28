import { useState } from 'react';
import { Link } from 'react-router-dom';
import Header from './Header';
import CampBoutReport from './CampBoutReport';
import { useTranslation } from '../lib/i18n';
import { useCampProfileQuery } from '../queries/camp';
import { routes } from '../lib/routes';
import {
  ARCHETYPE_ACCENT,
  ARCHETYPE_NAME_KEY,
  ARCHETYPE_TAGLINE_KEY,
  SPECIALIZATION_NAME_KEY,
  campOutcomeLabelKey,
  formatStyleValue,
} from '../lib/campUi';

export default function CampProfilePage({ campId }: { campId: string }) {
  const { t } = useTranslation();
  const { data, isLoading, isError } = useCampProfileQuery(campId);
  const [selectedBoutId, setSelectedBoutId] = useState<string | null>(null);

  const camp = data?.camp ?? null;
  const bouts = data?.bouts ?? [];
  const selectedBout = bouts.find((bout) => bout.id === selectedBoutId) ?? bouts[0] ?? null;

  return (
    <div className="min-h-screen bg-surface flex flex-col">
      <Header active="camp" subtitle={t('camp.profile_title')} />

      <main id="main-content" className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 py-4 sm:py-6 w-full">
        <Link
          to={routes.camp}
          className="inline-block mb-4 text-xs font-semibold text-primary-light hover:underline"
        >
          ← {t('camp.profile_back')}
        </Link>

        {isLoading ? (
          <div className="flex justify-center py-12">
            <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : isError || !camp ? (
          <div className="text-center py-16 rounded-card border border-border bg-surface-alt px-6">
            <p className="text-sm text-text-dim">{t('camp.profile_not_found')}</p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-card border border-border bg-surface-alt/80 p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h1 className="text-2xl font-bold text-text-bright">{camp.name}</h1>
                <span className={`px-2 py-0.5 rounded-full border text-[11px] font-bold ${ARCHETYPE_ACCENT[camp.archetype]}`}>
                  {t(ARCHETYPE_NAME_KEY[camp.archetype])}
                </span>
              </div>
              <p className="text-sm text-text-dim">{t(ARCHETYPE_TAGLINE_KEY[camp.archetype])}</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                <div className="rounded-lg border border-border bg-surface px-2 py-2">
                  <p className="text-[11px] uppercase tracking-wide text-text-dim">{t('camp.stats_rating')}</p>
                  <p className="text-sm font-bold text-text-bright">{camp.rating}</p>
                </div>
                <div className="rounded-lg border border-border bg-surface px-2 py-2">
                  <p className="text-[11px] uppercase tracking-wide text-text-dim">{t('camp.stats_level')}</p>
                  <p className="text-sm font-bold text-text-bright">{camp.level}</p>
                </div>
                <div className="rounded-lg border border-border bg-surface px-2 py-2">
                  <p className="text-[11px] uppercase tracking-wide text-text-dim">{t('camp.stats_record')}</p>
                  <p className="text-sm font-bold text-text-bright">
                    {t('camp.record_value', { wins: camp.wins, losses: camp.losses, draws: camp.draws })}
                  </p>
                </div>
                <div className="rounded-lg border border-border bg-surface px-2 py-2">
                  <p className="text-[11px] uppercase tracking-wide text-text-dim">{t('camp.league_standings')}</p>
                  <p className="text-sm font-bold text-text-bright">
                    {t('camp.division_value', { division: camp.division })}
                  </p>
                </div>
              </div>
              <p className="text-xs text-text-dim">
                {t('camp.style_summary', {
                  aggression: formatStyleValue(camp.style.aggression),
                  caution: formatStyleValue(camp.style.caution),
                  trickiness: formatStyleValue(camp.style.trickiness),
                })}
              </p>
              {camp.specialization && (
                <p className="text-xs text-text-dim">
                  {t('camp.focus_value', { specialization: t(SPECIALIZATION_NAME_KEY[camp.specialization]) })}
                </p>
              )}
            </div>

            {selectedBout && (
              <CampBoutReport bout={selectedBout} campName={camp.name} />
            )}

            <div className="rounded-card border border-border bg-surface-alt/80 p-4 sm:p-5 space-y-2">
              <h2 className="text-base font-bold text-text-bright">{t('camp.profile_bouts')}</h2>
              {bouts.length === 0 ? (
                <p className="text-sm text-text-dim">{t('camp.profile_empty_bouts')}</p>
              ) : (
                <ul className="space-y-1.5">
                  {bouts.map((bout) => (
                    <li key={bout.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedBoutId(bout.id)}
                        className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
                          selectedBout?.id === bout.id
                            ? 'border-primary/40 bg-primary/10'
                            : 'border-border bg-surface hover:bg-surface-hover'
                        }`}
                      >
                        <span className="truncate text-text-bright">
                          <span className="font-semibold">{t(campOutcomeLabelKey(bout.outcome))}</span>
                          {' '}{t('camp.vs_opponent', { opponent: bout.opponentName })}
                        </span>
                        <span className="shrink-0 text-xs text-text-dim">{bout.ratingAfter}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
