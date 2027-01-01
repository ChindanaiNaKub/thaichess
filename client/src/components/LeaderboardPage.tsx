import { useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { PROVISIONAL_RATED_GAMES } from '@shared/rating';
import { TIME_PACE_ORDER, isTimePace, type TimePace } from '@shared/timePace';
import Header from './Header';
import { useTranslation } from '../lib/i18n';
import { useAuth } from '../lib/auth';
import { playerRoute, routes } from '../lib/routes';
import { formatTimeAgo } from '../lib/gamePresentation';
import { leaderboardQueryOptions } from '../queries/leaderboard';
import { JellyStar } from './jelly/jelly-icons';
import LeaderboardTable from './LeaderboardTable';

const PACE_LABEL_KEYS: Record<TimePace, 'time.bullet' | 'time.blitz' | 'time.rapid' | 'time.classical'> = {
  bullet: 'time.bullet',
  blitz: 'time.blitz',
  rapid: 'time.rapid',
  classical: 'time.classical',
};

export default function LeaderboardPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { t, lang } = useTranslation();
  const { user } = useAuth();
  const limit = 50;
  const [page, setPage] = useState(0);
  const topRef = useRef<HTMLDivElement>(null);
  const rawPace = searchParams.get('pace');
  const pace = isTimePace(rawPace) ? rawPace : null;

  const {
    data,
    isLoading,
    isError,
    error,
  } = useQuery(leaderboardQueryOptions(limit, page, pace));

  const players = data?.players ?? [];
  const activePlayers = data?.active_players ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / limit));

  const handlePageChange = (nextPage: number) => {
    setPage(nextPage);
    topRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  };

  const handlePaceChange = (nextPace: TimePace | null) => {
    setPage(0);
    const nextParams = new URLSearchParams(searchParams);
    if (nextPace) {
      nextParams.set('pace', nextPace);
    } else {
      nextParams.delete('pace');
    }
    setSearchParams(nextParams);
  };

  return (
    <div className="min-h-screen bg-surface flex flex-col">
      <Header active="games" subtitle={t('leaderboard.title')} />

      <main id="main-content" className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 py-4 sm:py-6 w-full">
        <div ref={topRef} className="rounded-card border border-border bg-surface-alt/80 px-4 py-4 sm:px-5 sm:py-5 mb-6">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary-light">{t('leaderboard.eyebrow')}</p>
              <h1 className="text-2xl sm:text-3xl font-bold text-text-bright mt-2">{t('leaderboard.title')}</h1>
              <p className="text-sm text-text-dim mt-2">{t('leaderboard.desc')}</p>
              <p className="text-xs text-text-dim mt-1">
                {t('leaderboard.provisional_note', { count: PROVISIONAL_RATED_GAMES })}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-text-dim text-xs sm:text-sm">
                {total === 1 ? t('leaderboard.count_one') : t('leaderboard.count', { count: total })}
              </span>
              <button type="button"
                onClick={() => navigate(routes.games)}
                className="inline-flex min-h-11 items-center px-3 py-2 rounded-control border border-border bg-surface text-text-bright text-sm font-semibold hover:bg-surface-hover transition-colors"
              >
                {t('leaderboard.view_recent')}
              </button>
            </div>
          </div>
        </div>

        {!isLoading && !isError && (
          <section
            aria-labelledby="active-players-title"
            className="rounded-card border border-border bg-surface-alt overflow-hidden mb-6"
          >
            <div className="px-4 py-4 sm:px-5">
              <h2 id="active-players-title" className="text-lg font-bold text-text-bright">
                {t('leaderboard.active_title')}
              </h2>
              <p className="text-xs text-text-dim mt-1">{t('leaderboard.active_desc')}</p>
            </div>
            {activePlayers.length === 0 ? (
              <p className="border-t border-border px-4 py-4 text-sm text-text-dim sm:px-5">
                {t('leaderboard.active_empty')}
              </p>
            ) : (
              <ul className="divide-y divide-border/70 border-t border-border">
                {activePlayers.map((player) => (
                  <li key={player.id} className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5">
                    <Link to={playerRoute(player.id)} className="font-semibold text-text-bright truncate min-w-0 hover:underline">{player.display_name}</Link>
                    <div className="text-right text-xs text-text-dim">
                      <div>{t('leaderboard.active_games', { count: player.recent_games })}</div>
                      {typeof player.last_played_at === 'number' && (
                        <div>
                          {t('leaderboard.last_played', {
                            time: formatTimeAgo(player.last_played_at, t, lang),
                          })}
                        </div>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        <div
          role="group"
          aria-label={t('leaderboard.pace_filter')}
          className="mb-4 flex flex-wrap gap-2"
        >
          <button
            type="button"
            aria-pressed={pace === null}
            onClick={() => handlePaceChange(null)}
            className={`inline-flex min-h-11 items-center rounded-control border px-3 py-1.5 text-sm font-semibold transition-colors ${
              pace === null
                ? 'border-primary bg-primary/15 text-primary-light'
                : 'border-border bg-surface text-text-dim hover:bg-surface-hover'
            }`}
          >
            {t('leaderboard.pace_all')}
          </button>
          {TIME_PACE_ORDER.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={pace === option}
              onClick={() => handlePaceChange(option)}
              className={`inline-flex min-h-11 items-center rounded-control border px-3 py-1.5 text-sm font-semibold transition-colors ${
                pace === option
                  ? 'border-primary bg-primary/15 text-primary-light'
                  : 'border-border bg-surface text-text-dim hover:bg-surface-hover'
              }`}
            >
              {t(PACE_LABEL_KEYS[option])}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12">
            <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : isError ? (
          <div className="text-center py-16 rounded-card border border-danger/30 bg-danger/10 px-6">
            <p className="text-danger">{error?.message || t('error.generic')}</p>
            <button type="button"
              onClick={() => window.location.reload()}
              className="mt-4 px-4 py-2 bg-primary text-on-action rounded-control"
            >
              {t('common.retry')}
            </button>
          </div>
        ) : players.length === 0 ? (
          <div className="text-center py-16 rounded-card border border-border bg-surface-alt px-6">
            <JellyStar size={44} className="mx-auto mb-4 jelly-bounce-hover" />
            <p className="text-text-bright text-lg font-semibold">
              {pace ? t('leaderboard.empty_pace', { pace: t(PACE_LABEL_KEYS[pace]) }) : t('leaderboard.empty')}
            </p>
            <p className="text-text-dim text-sm mt-2">
              {pace ? t('leaderboard.empty_pace_desc', { pace: t(PACE_LABEL_KEYS[pace]) }) : t('leaderboard.empty_desc')}
            </p>
            <p className="text-text-dim text-sm mt-3">{user ? t('quick.rated_signed_in') : t('quick.rated_sign_in')}</p>
            <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
              <button type="button"
                onClick={() => navigate(routes.quickPlay)}
                className="w-full sm:w-auto px-5 py-2.5 rounded-control bg-primary text-on-action font-semibold hover:bg-primary-light transition-colors"
              >
                {t('home.find_opponent')}
              </button>
              <button type="button"
                onClick={() => navigate(user ? routes.puzzles : routes.login)}
                className="w-full sm:w-auto px-5 py-2.5 rounded-control border border-border bg-surface text-text-bright font-semibold hover:bg-surface-hover transition-colors"
              >
                {user ? t('nav.puzzles') : t('auth.sign_in')}
              </button>
            </div>
          </div>
        ) : (
          <LeaderboardTable
            players={players}
            page={page}
            limit={limit}
            total={total}
            totalPages={totalPages}
            currentUserId={user?.id}
            onPageChange={handlePageChange}
          />
        )}
      </main>
    </div>
  );
}
