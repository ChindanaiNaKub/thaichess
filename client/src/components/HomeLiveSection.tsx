import { lazy, Suspense, type ComponentProps, type RefObject } from 'react';
import type { NavigateFunction } from 'react-router-dom';
import { routes } from '../lib/routes';
import { loadBotGameRoute } from '../lib/routePrefetch';
import { useTranslation } from '../lib/i18n';
import PieceSVG from './PieceSVG';

const DeferredLiveGamesPanel = lazy(() => import('./LiveGamesPanel'));

export interface HomeLiveSectionProps {
  navigate: NavigateFunction;
  liveGames: ComponentProps<typeof DeferredLiveGamesPanel>['games'];
  liveGamesLoading: boolean;
  showDeferredContent: boolean;
  deferredContentRef: RefObject<HTMLDivElement | null>;
}

export function HomeLiveSection({
  navigate,
  liveGames,
  liveGamesLoading,
  showDeferredContent,
  deferredContentRef,
}: HomeLiveSectionProps) {
  const { t } = useTranslation();
  const showLiveGames = liveGames.length > 0;
  const showLiveGamesSkeleton = showDeferredContent && liveGamesLoading && liveGames.length === 0;
  const showEmptyChallenge =
    showDeferredContent && !liveGamesLoading && liveGames.length === 0;

  return (
    <div ref={deferredContentRef}>
      {showDeferredContent ? (
        showLiveGamesSkeleton ? (
          <section
            aria-hidden="true"
            data-testid="home-live-games-skeleton"
            className="deferred-section min-h-[8rem] animate-pulse rounded-xl border border-surface-hover/60 bg-surface-alt/60 p-5"
          >
            <div className="h-10 w-40 rounded-lg bg-surface" />
          </section>
        ) : showLiveGames ? (
          <Suspense
            fallback={
              <section className="deferred-section min-h-[8rem] rounded-xl border border-surface-hover/60 bg-surface-alt/60 p-5">
                <div className="h-10 w-40 rounded-lg bg-surface" />
              </section>
            }
          >
            <DeferredLiveGamesPanel
              games={liveGames}
              loading={liveGamesLoading}
              title={t('home.live_now_title')}
              description={t('home.live_now_desc')}
              emptyTitle={t('home.no_live_games')}
              emptyDesc={t('home.no_live_games_desc')}
              compact
              showViewAll
              viewAllLabel={t('home.view_all_live')}
              onViewAll={() => navigate(routes.watch)}
            />
          </Suspense>
        ) : showEmptyChallenge ? (
          <section className="ui-card overflow-hidden p-0">
            <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between sm:gap-8 sm:p-6">
              <div className="max-w-xl">
                <p className="ui-eyebrow text-accent-text">{t('home.challenge_eyebrow')}</p>
                <h2 className="ui-title mt-2 font-display text-xl sm:text-2xl">
                  {t('home.challenge_title')}
                </h2>
                <p className="ui-body mt-2 text-sm sm:text-base">{t('home.challenge_desc')}</p>
              </div>
              <div className="hidden shrink-0 items-center gap-2 sm:flex" aria-hidden="true">
                <span className="flex h-16 w-16 items-center justify-center rounded-2xl border border-surface-hover/60 bg-surface">
                  <PieceSVG type="S" color="white" size={44} />
                </span>
                <span className="flex h-16 w-16 items-center justify-center rounded-2xl border border-surface-hover/60 bg-surface">
                  <PieceSVG type="M" color="black" size={44} />
                </span>
              </div>
            </div>
            <div className="flex flex-col gap-3 border-t border-surface-hover/60 bg-surface/40 p-4 sm:flex-row sm:items-center sm:gap-5 sm:px-6 sm:py-4">
              <button
                type="button"
                onClick={() => navigate(routes.bot)}
                onMouseEnter={() => void loadBotGameRoute()}
                onFocus={() => void loadBotGameRoute()}
                className="button-accent-contrast min-h-11 rounded-md px-5 py-2.5 text-sm font-bold"
              >
                {t('home.challenge_cta')}
              </button>
              <button
                type="button"
                onClick={() => navigate(routes.puzzleStreak)}
                className="text-sm font-semibold text-text underline-offset-4 hover:text-text-bright hover:underline"
              >
                {t('home.challenge_secondary')}
              </button>
              <button
                type="button"
                onClick={() => navigate(routes.howToPlayMakruk)}
                className="text-sm font-semibold text-text underline-offset-4 hover:text-text-bright hover:underline"
              >
                {t('home.challenge_tertiary')}
              </button>
            </div>
          </section>
        ) : null
      ) : (
        <section aria-hidden="true" className="deferred-section min-h-[4rem]" />
      )}
    </div>
  );
}
