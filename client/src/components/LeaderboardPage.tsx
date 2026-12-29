import { useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { PROVISIONAL_RATED_GAMES } from '@shared/rating';
import { TIME_PACE_ORDER, isTimePace, type TimePace } from '@shared/timePace';
import Header from './Header';
import { useTranslation } from '../lib/i18n';
import { useAuth } from '../lib/auth';
import { routes } from '../lib/routes';
import { formatTimeAgo } from '../lib/gamePresentation';
import { leaderboardQueryOptions, type LeaderboardEntry } from '../queries/leaderboard';
import { JellyStar } from './jelly/jelly-icons';

function formatRecord(player: LeaderboardEntry): string {
  return `${player.wins}-${player.losses}-${player.draws}`;
}

function getWinRate(player: LeaderboardEntry): string {
  if (player.rated_games === 0) return '0%';
  return `${Math.round((player.wins / player.rated_games) * 100)}%`;
}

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
              <span className="text-text-dim text-xs sm:text-sm">{t('leaderboard.count', { count: total })}</span>
              <button type="button"
                onClick={() => navigate(routes.games)}
                className="px-3 py-2 rounded-lg border border-border bg-surface text-text-bright text-sm font-semibold hover:bg-surface-hover transition-colors"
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
                    <span className="font-semibold text-text-bright truncate min-w-0">{player.display_name}</span>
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
            className={`rounded-lg border px-3 py-1.5 text-sm font-semibold transition-colors ${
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
              className={`rounded-lg border px-3 py-1.5 text-sm font-semibold transition-colors ${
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
              className="mt-4 px-4 py-2 bg-primary text-white rounded-lg"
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
                className="w-full sm:w-auto px-5 py-2.5 rounded-lg bg-primary text-white font-semibold hover:bg-primary-light transition-colors"
              >
                {t('home.find_opponent')}
              </button>
              <button type="button"
                onClick={() => navigate(user ? routes.puzzles : routes.login)}
                className="w-full sm:w-auto px-5 py-2.5 rounded-lg border border-border bg-surface text-text-bright font-semibold hover:bg-surface-hover transition-colors"
              >
                {user ? t('nav.puzzles') : t('auth.sign_in')}
              </button>
            </div>
          </div>
        ) : (
          <>
          <div className="rounded-card border border-border bg-surface-alt overflow-hidden">
            <table className="w-full table-fixed border-collapse text-sm">
              <caption className="sr-only">{t('leaderboard.title')}</caption>
              <thead>
                <tr className="border-b border-border text-micro sm:text-xs uppercase tracking-eyebrow text-text-dim font-semibold">
                  <th scope="col" className="w-16 sm:w-[80px] px-4 py-3 text-left">{t('leaderboard.col_rank')}</th>
                  <th scope="col" className="px-0 pr-3 py-3 text-left">{t('leaderboard.col_player')}</th>
                  <th scope="col" className="w-20 sm:w-[120px] px-4 py-3 text-right">{t('leaderboard.col_rating')}</th>
                  <th scope="col" className="hidden sm:table-cell sm:w-[100px] px-4 py-3 text-right">{t('leaderboard.col_games')}</th>
                  <th scope="col" className="hidden sm:table-cell sm:w-[120px] px-4 py-3 text-right">{t('leaderboard.col_record')}</th>
                  <th scope="col" className="hidden sm:table-cell sm:w-[100px] px-4 py-3 text-right">{t('leaderboard.col_winrate')}</th>
                </tr>
              </thead>
              <tbody>
                {players.map((player: LeaderboardEntry, index: number) => {
                  const rank = page * limit + index + 1;
                  const isCurrentUser = user?.id === player.id;
                  const podiumClass = rank === 1
                    ? 'bg-[linear-gradient(90deg,rgba(199,162,79,0.18),transparent)]'
                    : rank === 2
                      ? 'bg-[linear-gradient(90deg,rgba(148,163,184,0.16),transparent)]'
                      : rank === 3
                        ? 'bg-[linear-gradient(90deg,rgba(180,120,85,0.16),transparent)]'
                        : '';

                  return (
                    <tr
                      key={player.id}
                      className={`border-b border-surface-hover/70 last:border-0 ${podiumClass} ${isCurrentUser ? 'ring-1 ring-primary/50 ring-inset' : ''}`}
                    >
                      <th scope="row" className="px-4 py-4 text-left align-middle font-normal">
                        <span className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                          rank === 1 ? 'bg-yellow-500/20 text-yellow-300' :
                            rank === 2 ? 'bg-slate-300/15 text-slate-200' :
                              rank === 3 ? 'bg-orange-500/15 text-orange-300' :
                                'bg-surface text-text-dim'
                        }`}>
                          {rank}
                        </span>
                      </th>

                      <td className="px-0 pr-3 py-4 align-middle">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-semibold text-text-bright truncate min-w-0">{player.display_name}</span>
                          {isCurrentUser && (
                            <span className="inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-eyebrow bg-primary/15 text-primary-light">
                              {t('leaderboard.you')}
                            </span>
                          )}
                        </div>
                        {typeof player.last_played_at === 'number' && (
                          <div className="mt-0.5 text-xs text-text-dim">
                            {t('leaderboard.last_played', {
                              time: formatTimeAgo(player.last_played_at, t, lang),
                            })}
                          </div>
                        )}
                        <div className="sm:hidden mt-1 text-xs text-text-dim">
                          {t('leaderboard.mobile_stats', {
                            games: player.rated_games,
                            record: formatRecord(player),
                            winrate: getWinRate(player),
                          })}
                        </div>
                      </td>

                      <td className="px-4 py-4 text-right align-middle">
                        <div className="text-lg font-bold text-text-bright">
                          {player.rating}
                          {player.provisional && (
                            <span
                              role="img"
                              aria-label={t('leaderboard.provisional_label', { count: PROVISIONAL_RATED_GAMES })}
                              title={t('leaderboard.provisional_label', { count: PROVISIONAL_RATED_GAMES })}
                              className="ml-1 align-super text-xs font-semibold text-text-dim"
                            >
                              ?
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="hidden sm:table-cell px-4 py-4 text-right align-middle text-text-dim">{player.rated_games}</td>
                      <td className="hidden sm:table-cell px-4 py-4 text-right align-middle text-text-dim">{formatRecord(player)}</td>
                      <td className="hidden sm:table-cell px-4 py-4 text-right align-middle text-text-dim">{getWinRate(player)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {total > limit && (
            <div className="mt-4 flex items-center justify-between gap-3">
              <span className="text-text-dim text-sm" aria-live="polite">
                {t('leaderboard.page_label', { page: page + 1, totalPages })}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handlePageChange(page - 1)}
                  disabled={page === 0}
                  aria-label={t('leaderboard.prev_page')}
                  className="ui-btn-secondary px-3 py-1.5 text-sm disabled:opacity-40"
                >
                  {t('leaderboard.prev')}
                </button>
                <button
                  type="button"
                  onClick={() => handlePageChange(page + 1)}
                  disabled={page >= totalPages - 1}
                  aria-label={t('leaderboard.next_page')}
                  className="ui-btn-secondary px-3 py-1.5 text-sm disabled:opacity-40"
                >
                  {t('leaderboard.next')}
                </button>
              </div>
            </div>
          )}
          </>
        )}
      </main>
    </div>
  );
}
