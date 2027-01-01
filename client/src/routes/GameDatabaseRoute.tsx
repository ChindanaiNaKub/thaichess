import { useState, useCallback, useEffect, useId, useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from '../lib/i18n';
import { playerRoute, routes, savedGameAnalysisRoute } from '../lib/routes';
import { gameSearchQueryOptions, type GameEntry, type GameSearchParams } from '../queries/games';
import { formatTimeAgo, formatWholeMinuteTimeControl as formatTimeControl } from '../lib/gamePresentation';
import Header from '../components/Header';
import Footer from '../components/Footer';

function paginationItems(currentPage: number, totalPages: number): Array<number | 'ellipsis'> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }
  const pages = new Set<number>([1, totalPages, currentPage - 1, currentPage, currentPage + 1]);
  if (currentPage <= 4) [2, 3, 4].forEach((pageNumber) => pages.add(pageNumber));
  if (currentPage >= totalPages - 3) {
    [totalPages - 3, totalPages - 2, totalPages - 1].forEach((pageNumber) => pages.add(pageNumber));
  }
  const sorted = [...pages].filter((pageNumber) => pageNumber >= 1 && pageNumber <= totalPages).sort((a, b) => a - b);
  const items: Array<number | 'ellipsis'> = [];
  let previous = 0;
  for (const pageNumber of sorted) {
    if (pageNumber - previous > 1) items.push('ellipsis');
    items.push(pageNumber);
    previous = pageNumber;
  }
  return items;
}

function formatResult(result: string): { text: string; color: string } {
  if (result === 'draw') return { text: '½-½', color: 'text-accent' };
  if (result === 'white') return { text: '1-0', color: 'text-text-bright' };
  return { text: '0-1', color: 'text-text-bright' };
}

function PlayerLabel({
  name,
  rating,
  userId,
}: {
  name: string;
  rating: number | null | undefined;
  userId?: string | null;
}) {
  const displayName = name.trim() || 'Anonymous';
  const label = typeof rating === 'number' ? `${displayName} (${rating})` : displayName;
  if (!userId) return <>{label}</>;
  return (
    <Link
      to={playerRoute(userId)}
      onClick={(event) => event.stopPropagation()}
      className="hover:text-primary-light hover:underline"
    >
      {label}
    </Link>
  );
}

function GameRow({
  game,
  onClick,
  t,
  lang,
}: {
  game: GameEntry;
  onClick: () => void;
  t: ReturnType<typeof useTranslation>['t'];
  lang: ReturnType<typeof useTranslation>['lang'];
}) {
  const result = formatResult(game.result);
  const isBot = game.game_type === 'bot' || game.game_mode === 'bot';

  return (
    <tr
      className="border-b border-border cursor-pointer hover:bg-surface-hover/30 transition-colors"
      onClick={onClick}
    >
      <td className="px-3 sm:px-4 py-3">
        <div className="flex flex-col gap-1">
          <span className="font-mono text-text-bright text-xs truncate block max-w-[100px] sm:max-w-[140px]">{game.id}</span>
          <span className="text-text-bright text-xs sm:text-sm truncate block max-w-[220px] sm:max-w-[340px]">
            <PlayerLabel
              name={game.white_name}
              rating={game.white_rating_before ?? game.white_rating_after}
              userId={game.white_user_id}
            />{' '}
            {t('player.vs')}{' '}
            <PlayerLabel
              name={game.black_name}
              rating={game.black_rating_before ?? game.black_rating_after}
              userId={game.black_user_id}
            />
          </span>
          <div className="flex flex-wrap items-center gap-2 text-xs text-text-dim">
            {isBot ? (
              <span>{t('database.bot')}</span>
            ) : (
              <span>{game.rated ? t('database.rated') : t('database.casual')}</span>
            )}
          </div>
        </div>
      </td>
      <td className="px-3 sm:px-4 py-3 text-text-dim hidden sm:table-cell">
        {formatTimeControl(game.time_control_initial, game.time_control_increment)}
      </td>
      <td className="px-3 sm:px-4 py-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-0.5">
          <span className={`font-bold ${result.color}`}>{result.text}</span>
          <span className="text-text-dim text-xs">{game.result_reason}</span>
        </div>
      </td>
      <td className="px-3 sm:px-4 py-3 text-text-dim hidden md:table-cell">{game.move_count}</td>
      <td className="px-3 sm:px-4 py-3 text-text-dim text-right text-xs whitespace-nowrap">
        {formatTimeAgo(game.finished_at, t, lang)}
      </td>
      <td className="px-3 sm:px-4 py-3 text-right">
        <button type="button"
          onClick={(e) => { e.stopPropagation(); onClick(); }}
          className="ui-btn-primary px-2.5 py-1 text-xs"
        >
          {t('database.analyze')}
        </button>
      </td>
    </tr>
  );
}

export default function GameDatabaseRoute() {
  const navigate = useNavigate();
  const { t, lang } = useTranslation();
  const fieldId = useId();
  const playerFieldId = `${fieldId}-player`;
  const minRatingFieldId = `${fieldId}-min-rating`;
  const maxRatingFieldId = `${fieldId}-max-rating`;
  const resultFieldId = `${fieldId}-result`;
  const typeFieldId = `${fieldId}-type`;
  const modeFieldId = `${fieldId}-mode`;
  const [urlParams, setUrlParams] = useSearchParams();
  const limit = 20;

  const searchParams = useMemo<GameSearchParams>(() => {
    const params: GameSearchParams = {};
    const player = urlParams.get('player');
    if (player) params.player = player;
    const minRating = Number(urlParams.get('minRating'));
    if (urlParams.has('minRating') && Number.isFinite(minRating)) params.minRating = minRating;
    const maxRating = Number(urlParams.get('maxRating'));
    if (urlParams.has('maxRating') && Number.isFinite(maxRating)) params.maxRating = maxRating;
    const result = urlParams.get('result');
    if (result === 'white' || result === 'black' || result === 'draw') params.result = result;
    const type = urlParams.get('type');
    if (type === 'rated') params.rated = true;
    if (type === 'casual') params.rated = false;
    const mode = urlParams.get('mode');
    if (mode) params.gameMode = mode;
    return params;
  }, [urlParams]);

  const page = Math.max(0, Number.parseInt(urlParams.get('page') ?? '0', 10) || 0);
  const [pendingParams, setPendingParams] = useState<GameSearchParams>(searchParams);

  useEffect(() => {
    setPendingParams(searchParams);
  }, [searchParams]);

  const setPage = useCallback((updater: number | ((current: number) => number)) => {
    const next = typeof updater === 'function' ? updater(page) : updater;
    const nextParams = new URLSearchParams(urlParams);
    if (next > 0) nextParams.set('page', String(next));
    else nextParams.delete('page');
    setUrlParams(nextParams, { replace: true });
  }, [page, setUrlParams, urlParams]);

  const handleSearch = useCallback(() => {
    const nextParams = new URLSearchParams();
    if (pendingParams.player?.trim()) nextParams.set('player', pendingParams.player.trim());
    if (typeof pendingParams.minRating === 'number') nextParams.set('minRating', String(pendingParams.minRating));
    if (typeof pendingParams.maxRating === 'number') nextParams.set('maxRating', String(pendingParams.maxRating));
    if (pendingParams.result) nextParams.set('result', pendingParams.result);
    if (pendingParams.rated === true) nextParams.set('type', 'rated');
    if (pendingParams.rated === false) nextParams.set('type', 'casual');
    if (pendingParams.gameMode) nextParams.set('mode', pendingParams.gameMode);
    setUrlParams(nextParams);
  }, [pendingParams, setUrlParams]);

  const handleReset = useCallback(() => {
    setPendingParams({});
    setUrlParams({});
  }, [setUrlParams]);

  const {
    data,
    isLoading,
    isError,
    error,
  } = useQuery(gameSearchQueryOptions({ ...searchParams, page, limit }));

  const games = data?.games ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.ceil(total / limit);

  return (
    <div className="min-h-screen bg-surface flex flex-col">
      <Header active="games" />

      <main id="main-content" className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 py-4 sm:py-6 w-full">
        <div className="ui-card mb-4 px-4 py-4 sm:mb-6 sm:px-5 sm:py-5">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <h1 className="ui-title text-xl sm:text-2xl">{t('database.title')}</h1>
              <div className="flex gap-2">
                <button type="button"
                  onClick={() => navigate(routes.openingExplorer)}
                  className="ui-btn-secondary px-3 py-1.5 text-xs sm:text-sm"
                >
                  {t('database.opening_explorer')}
                </button>
                <button type="button"
                  onClick={() => navigate(routes.leaderboard)}
                  className="ui-btn-secondary px-3 py-1.5 text-xs sm:text-sm"
                >
                  {t('games.view_leaderboard')}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div>
                <label htmlFor={playerFieldId} className="block text-xs font-semibold uppercase tracking-eyebrow text-text-dim mb-1">{t('database.player')}</label>
                <input
                  id={playerFieldId}
                  type="text"
                  value={pendingParams.player ?? ''}
                  onChange={(e) => setPendingParams(p => ({ ...p, player: e.target.value || undefined }))}
                  placeholder={t('database.search_player')}
                  className="ui-input"
                />
              </div>
              <div>
                <label htmlFor={minRatingFieldId} className="block text-xs font-semibold uppercase tracking-eyebrow text-text-dim mb-1">{t('database.min_rating')}</label>
                <input
                  id={minRatingFieldId}
                  type="number"
                  value={pendingParams.minRating ?? ''}
                  onChange={(e) => setPendingParams(p => ({ ...p, minRating: e.target.value ? parseInt(e.target.value, 10) : undefined }))}
                  placeholder="500"
                  className="ui-input"
                />
              </div>
              <div>
                <label htmlFor={maxRatingFieldId} className="block text-xs font-semibold uppercase tracking-eyebrow text-text-dim mb-1">{t('database.max_rating')}</label>
                <input
                  id={maxRatingFieldId}
                  type="number"
                  value={pendingParams.maxRating ?? ''}
                  onChange={(e) => setPendingParams(p => ({ ...p, maxRating: e.target.value ? parseInt(e.target.value, 10) : undefined }))}
                  placeholder="3000"
                  className="ui-input"
                />
              </div>
              <div>
                <label htmlFor={resultFieldId} className="block text-xs font-semibold uppercase tracking-eyebrow text-text-dim mb-1">{t('database.result')}</label>
                <select
                  id={resultFieldId}
                  value={pendingParams.result ?? ''}
                  onChange={(e) => setPendingParams(p => ({ ...p, result: (e.target.value as 'white' | 'black' | 'draw') || undefined }))}
                  className="ui-input"
                >
                  <option value="">{t('database.any')}</option>
                  <option value="white">{t('database.white_wins')}</option>
                  <option value="black">{t('database.black_wins')}</option>
                  <option value="draw">{t('database.draw')}</option>
                </select>
              </div>
              <div>
                <label htmlFor={typeFieldId} className="block text-xs font-semibold uppercase tracking-eyebrow text-text-dim mb-1">{t('database.type')}</label>
                <select
                  id={typeFieldId}
                  value={pendingParams.rated === true ? 'rated' : pendingParams.rated === false ? 'casual' : ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    setPendingParams(p => ({
                      ...p,
                      rated: val === 'rated' ? true : val === 'casual' ? false : undefined,
                    }));
                  }}
                  className="ui-input"
                >
                  <option value="">{t('database.any')}</option>
                  <option value="rated">{t('database.rated')}</option>
                  <option value="casual">{t('database.casual')}</option>
                </select>
              </div>
              <div>
                <label htmlFor={modeFieldId} className="block text-xs font-semibold uppercase tracking-eyebrow text-text-dim mb-1">{t('database.mode')}</label>
                <select
                  id={modeFieldId}
                  value={pendingParams.gameMode ?? ''}
                  onChange={(e) => setPendingParams(p => ({ ...p, gameMode: e.target.value || undefined }))}
                  className="ui-input"
                >
                  <option value="">{t('database.any')}</option>
                  <option value="quick_play">{t('database.quick_play')}</option>
                  <option value="private">{t('database.private')}</option>
                  <option value="bot">{t('database.bot')}</option>
                  <option value="local">{t('database.local')}</option>
                </select>
              </div>
            </div>

            <div className="flex gap-2">
              <button type="button" onClick={handleSearch} className="ui-btn-primary px-4 py-2 text-sm">
                {t('database.search')}
              </button>
              <button type="button" onClick={handleReset} className="ui-btn-secondary px-4 py-2 text-sm">
                {t('database.reset')}
              </button>
            </div>
          </div>
        </div>

        <div className="ui-card mb-4 px-4 py-3 flex flex-col items-center gap-3">
          <span className="text-text-dim text-sm tabular-nums">
            {isLoading ? t('common.loading') : t('database.games_found', { count: total })}
          </span>
          {totalPages > 1 && (
            <nav className="flex items-center justify-center gap-1 sm:gap-1.5" aria-label={t('database.results_caption')}>
              <button type="button"
                onClick={() => setPage(p => Math.max(0, p - 1))}
                disabled={page === 0}
                className="ui-btn-secondary px-2.5 py-1.5 text-xs sm:text-sm disabled:opacity-40"
                aria-label={t('database.prev_page')}
              >
                <span aria-hidden="true">‹</span>
                <span className="hidden sm:inline">{t('database.prev')}</span>
              </button>
              <div className="flex items-center gap-1 sm:gap-1.5" aria-live="polite">
                {paginationItems(page + 1, totalPages).map((item, index) =>
                  item === 'ellipsis' ? (
                    <span key={`ellipsis-${index}`} className="px-1 text-text-dim text-sm select-none" aria-hidden="true">…</span>
                  ) : (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setPage(item - 1)}
                      aria-label={`${item} / ${totalPages}`}
                      aria-current={item === page + 1 ? 'page' : undefined}
                      className={`min-w-9 h-9 px-2 text-xs sm:text-sm tabular-nums rounded-control transition-colors ${
                        item === page + 1
                          ? 'ui-btn-primary'
                          : 'ui-btn-secondary text-text-dim hover:text-text-bright'
                      }`}
                    >
                      {item}
                    </button>
                  )
                )}
              </div>
              <button type="button"
                onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                disabled={page >= totalPages - 1}
                className="ui-btn-secondary px-2.5 py-1.5 text-xs sm:text-sm disabled:opacity-40"
                aria-label={t('database.next_page')}
              >
                <span className="hidden sm:inline">{t('database.next')}</span>
                <span aria-hidden="true">›</span>
              </button>
            </nav>
          )}
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12">
            <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : isError ? (
          <div className="ui-card rounded-card border-danger/30 bg-danger/10 px-6 py-10 text-center">
            <p className="text-danger">{error?.message || t('database.failed')}</p>
            <button type="button" onClick={() => window.location.reload()} className="ui-btn-primary mt-4 px-4 py-2">
              {t('common.retry')}
            </button>
          </div>
        ) : games.length === 0 ? (
          <div className="ui-card rounded-card px-6 py-10 text-center sm:px-10 sm:py-12">
            <div className="text-4xl mb-4">♟</div>
            <p className="text-text-bright text-lg sm:text-xl font-semibold mb-2">{t('database.empty_title')}</p>
            <p className="text-text-dim text-sm sm:text-base mb-6 max-w-md mx-auto">{t('database.empty_desc')}</p>
          </div>
        ) : (
          <div className="ui-card overflow-hidden p-0">
            <table className="w-full text-left text-sm" aria-label={t('database.results_caption')}>
              <caption className="sr-only">{t('database.results_caption')}</caption>
              <thead className="bg-surface-hover/30 text-text-dim text-xs uppercase tracking-wider">
                <tr>
                  <th scope="col" className="px-3 sm:px-4 py-3 font-semibold">{t('database.players')}</th>
                  <th scope="col" className="px-3 sm:px-4 py-3 font-semibold hidden sm:table-cell">{t('database.time')}</th>
                  <th scope="col" className="px-3 sm:px-4 py-3 font-semibold">{t('database.result')}</th>
                  <th scope="col" className="px-3 sm:px-4 py-3 font-semibold hidden md:table-cell">{t('database.moves')}</th>
                  <th scope="col" className="px-3 sm:px-4 py-3 font-semibold text-right">{t('database.date')}</th>
                  <th scope="col" className="px-3 sm:px-4 py-3 font-semibold text-right">{t('database.action')}</th>
                </tr>
              </thead>
              <tbody>
                {games.map((game) => (
                  <GameRow
                    key={game.id}
                    game={game}
                    t={t}
                    lang={lang}
                    onClick={() => navigate(savedGameAnalysisRoute(game.id))}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
