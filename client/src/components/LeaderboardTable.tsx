import { Link } from 'react-router-dom';
import { PROVISIONAL_RATED_GAMES } from '@shared/rating';
import { useTranslation } from '../lib/i18n';
import { playerRoute } from '../lib/routes';
import { formatTimeAgo } from '../lib/gamePresentation';
import type { LeaderboardEntry } from '../queries/leaderboard';

function formatRecord(player: LeaderboardEntry): string {
  return `${player.wins}-${player.losses}-${player.draws}`;
}

function getWinRate(player: LeaderboardEntry): string {
  if (player.rated_games === 0) return '0%';
  return `${Math.round((player.wins / player.rated_games) * 100)}%`;
}

type LeaderboardTableProps = {
  players: LeaderboardEntry[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  currentUserId?: string;
  onPageChange: (nextPage: number) => void;
};

export default function LeaderboardTable({
  players,
  page,
  limit,
  total,
  totalPages,
  currentUserId,
  onPageChange,
}: LeaderboardTableProps) {
  const { t, lang } = useTranslation();

  return (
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
            {players.map((player, index) => {
              const rank = page * limit + index + 1;
              const isCurrentUser = currentUserId === player.id;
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
                      <Link to={playerRoute(player.id)} className="font-semibold text-text-bright truncate min-w-0 hover:underline">{player.display_name}</Link>
                      {isCurrentUser && (
                        <span className="inline-flex rounded-full px-2 py-0.5 text-[0.625rem] font-semibold uppercase tracking-eyebrow bg-primary/15 text-primary-light">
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
                      {Math.round(player.rating)}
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
              onClick={() => onPageChange(page - 1)}
              disabled={page === 0}
              aria-label={t('leaderboard.prev_page')}
              className="ui-btn-secondary px-3 py-1.5 text-sm disabled:opacity-40"
            >
              {t('leaderboard.prev')}
            </button>
            <button
              type="button"
              onClick={() => onPageChange(page + 1)}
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
  );
}
