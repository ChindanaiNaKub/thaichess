import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import Header from './Header';
import Footer from './Footer';
import { useTranslation } from '../lib/i18n';
import { formatTimeAgo, formatWholeMinuteTimeControl, getResultReasonLabel } from '../lib/gamePresentation';
import { routes, savedGameAnalysisRoute } from '../lib/routes';
import { localizeGuestDisplayName } from '../lib/guestProfile';
import { playerProfileQueryOptions, type PublicPlayerProfile } from '../queries/player';

function getWinRate(player: PublicPlayerProfile): string {
  if (player.rated_games === 0) return '0%';
  return `${Math.round((player.wins / player.rated_games) * 100)}%`;
}

function formatResult(result: string): { text: string; color: string } {
  if (result === 'draw') return { text: '½-½', color: 'text-accent' };
  if (result === 'white') return { text: '1-0', color: 'text-text-bright' };
  return { text: '0-1', color: 'text-text-bright' };
}

function formatMemberSince(timestamp: number, lang: 'th' | 'en'): string {
  const formatter = new Intl.DateTimeFormat(lang === 'th' ? 'th-TH' : 'en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  return formatter.format(new Date(timestamp * 1000));
}

export default function PlayerProfilePage() {
  const { id } = useParams<{ id: string }>();
  const playerId = id ?? '';
  const { t, lang } = useTranslation();
  const { data: player, isLoading, isError, error } = useQuery(playerProfileQueryOptions(playerId));

  return (
    <div className="min-h-screen bg-surface flex flex-col">
      <Header active="games" subtitle={t('player.title')} />

      <main id="main-content" className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 py-4 sm:py-6 w-full">
        {isLoading ? (
          <div className="flex justify-center py-12">
            <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : isError ? (
          <div className="text-center py-16 rounded-card border border-danger/30 bg-danger/10 px-6">
            <p className="text-danger">{t('player.load_failed')}: {error?.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 px-4 py-2 bg-primary text-on-action rounded-control"
            >
              {t('common.retry')}
            </button>
          </div>
        ) : !player ? (
          <div className="text-center py-16 rounded-card border border-surface-hover bg-surface-alt px-6">
            <p className="text-5xl font-bold text-primary mb-3">404</p>
            <h1 className="text-xl font-semibold text-text-bright mb-2">{t('player.not_found_title')}</h1>
            <p className="text-text-dim text-sm mb-6">{t('player.not_found_desc')}</p>
            <Link
              to={routes.leaderboard}
              className="inline-flex px-5 py-2.5 rounded-control bg-primary text-on-action font-semibold hover:bg-primary-light transition-colors"
            >
              {t('player.back_leaderboard')}
            </Link>
          </div>
        ) : (
          <>
            <section className="rounded-card border border-surface-hover bg-surface-alt/80 px-4 py-4 sm:px-5 sm:py-5 mb-6">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary-light">{t('player.title')}</p>
              <h1 className="text-2xl sm:text-3xl font-bold text-text-bright mt-2">{player.display_name}</h1>
              <p className="text-xs text-text-dim mt-1">
                {t('player.member_since', { date: formatMemberSince(player.created_at, lang) })}
              </p>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <div className="text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-text-dim">{t('player.rating')}</div>
                  <div className="mt-1 text-2xl font-bold text-text-bright">{Math.round(player.rating)}</div>
                </div>
                <div>
                  <div className="text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-text-dim">{t('player.rated_games')}</div>
                  <div className="mt-1 text-2xl font-bold text-text-bright">{player.rated_games}</div>
                </div>
                <div>
                  <div className="text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-text-dim">{t('player.record')}</div>
                  <div className="mt-1 text-2xl font-bold text-text-bright">{player.wins}-{player.losses}-{player.draws}</div>
                </div>
                <div>
                  <div className="text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-text-dim">{t('player.winrate')}</div>
                  <div className="mt-1 text-2xl font-bold text-text-bright">{getWinRate(player)}</div>
                </div>
              </div>
            </section>

            <section aria-labelledby="player-recent-games-title" className="rounded-card border border-surface-hover bg-surface-alt overflow-hidden">
              <div className="px-4 py-4 sm:px-5">
                <h2 id="player-recent-games-title" className="text-lg font-bold text-text-bright">
                  {t('player.recent_games')}
                </h2>
              </div>
              {player.recent_games.length === 0 ? (
                <p className="border-t border-surface-hover px-4 py-4 text-sm text-text-dim sm:px-5">
                  {t('player.no_recent_games')}
                </p>
              ) : (
                <div className="overflow-x-auto border-t border-surface-hover">
                  <table className="w-full text-left text-sm">
                    <caption className="sr-only">{t('player.recent_games')}</caption>
                    <thead className="bg-surface-hover/30 text-xs uppercase tracking-wider text-text-dim">
                      <tr>
                        <th scope="col" className="px-4 py-3 font-semibold">{t('database.players')}</th>
                        <th scope="col" className="hidden px-4 py-3 font-semibold sm:table-cell">{t('database.time')}</th>
                        <th scope="col" className="px-4 py-3 font-semibold">{t('database.result')}</th>
                        <th scope="col" className="hidden px-4 py-3 font-semibold md:table-cell">{t('database.moves')}</th>
                        <th scope="col" className="hidden px-4 py-3 text-right font-semibold sm:table-cell">{t('database.date')}</th>
                        <th scope="col" className="px-4 py-3 text-right font-semibold">{t('database.action')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {player.recent_games.map((game) => {
                        const result = formatResult(game.result);
                        return (
                          <tr key={game.id} className="border-b border-surface-hover/50 last:border-0">
                            <td className="px-4 py-3">
                              <div className="flex flex-col gap-0.5">
                                <span className="text-text-bright">
                                  {localizeGuestDisplayName(game.white_name, t)} {t('player.vs')} {localizeGuestDisplayName(game.black_name, t)}
                                </span>
                              </div>
                            </td>
                            <td className="hidden px-4 py-3 text-text-dim sm:table-cell">
                              {formatWholeMinuteTimeControl(game.time_control_initial, game.time_control_increment)}
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex flex-col gap-0.5">
                                <span className={`font-bold ${result.color}`}>{result.text}</span>
                                <span className="text-xs text-text-dim">
                                  {getResultReasonLabel(game.result_reason, t) ?? t('games.reason_unknown')}
                                </span>
                              </div>
                            </td>
                            <td className="hidden px-4 py-3 text-text-dim md:table-cell">{game.move_count}</td>
                            <td className="hidden px-4 py-3 text-right text-xs text-text-dim sm:table-cell">
                              {formatTimeAgo(game.finished_at, t, lang)}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <Link
                                to={savedGameAnalysisRoute(game.id)}
                                className="ui-btn-primary inline-flex px-2.5 py-1 text-xs"
                              >
                                {t('player.analyze')}
                              </Link>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
            <div className="mt-4">
              <Link to={routes.leaderboard} className="text-sm font-semibold text-primary hover:text-primary-light">
                {t('player.back_leaderboard')}
              </Link>
            </div>
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}
