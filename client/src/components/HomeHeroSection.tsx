import type { NavigateFunction } from 'react-router-dom';
import type { DailyStreakSummary } from '@shared/dailyStreak';
import type { PrivateGameColorPreference, PieceType } from '@shared/types';
import type { TimePreset } from './quickPlayTimePresets';
import { routes } from '../lib/routes';
import {
  loadDailyPuzzleRoute,
  loadLocalGameRoute,
  loadQuickPlayRoute,
} from '../lib/routePrefetch';
import { useTranslation } from '../lib/i18n';
import HomeHeroBoard from './HomeHeroBoard';
import { HomeFriendPanel } from './HomeFriendPanel';
import PieceSVG from './PieceSVG';

export interface HomeHeroSectionProps {
  navigate: NavigateFunction;
  selectedTime: TimePreset;
  setSelectedTime: (preset: TimePreset) => void;
  selectedColor: PrivateGameColorPreference;
  setSelectedColor: (color: PrivateGameColorPreference) => void;
  isCreating: boolean;
  createError: string | null;
  privatePanel: 'create' | 'join';
  privateExpanded: boolean;
  joinId: string;
  setJoinId: (value: string) => void;
  joinError: string | null;
  timePresets: TimePreset[];
  dailyPuzzleNumber: number;
  dailyStreak: DailyStreakSummary | null;
  openCreatePanel: () => void;
  openJoinPanel: () => void;
  closePrivatePanel: () => void;
  handleCreateGame: () => void;
  handleJoinGame: () => void;
}

export function HomeHeroSection({
  navigate,
  selectedTime,
  setSelectedTime,
  selectedColor,
  setSelectedColor,
  isCreating,
  createError,
  privatePanel,
  privateExpanded,
  joinId,
  setJoinId,
  joinError,
  timePresets,
  dailyPuzzleNumber,
  dailyStreak,
  openCreatePanel,
  openJoinPanel,
  closePrivatePanel,
  handleCreateGame,
  handleJoinGame,
}: HomeHeroSectionProps) {
  const { t } = useTranslation();
  const streakCount = dailyStreak?.currentStreak ?? 0;

  const ways: Array<{
    key: string;
    title: string;
    desc: string;
    piece: PieceType;
    onClick: () => void;
  }> = [
    {
      key: 'friend',
      title: t('home.play_friend'),
      desc: t('home.play_friend_desc'),
      piece: 'M',
      onClick: openCreatePanel,
    },
    {
      key: 'bot',
      title: t('home.play_bot'),
      desc: t('home.play_bot_desc'),
      piece: 'N',
      onClick: () => navigate(routes.bot),
    },
    {
      key: 'lessons',
      title: t('home.lessons'),
      desc: t('home.lessons_desc'),
      piece: 'R',
      onClick: () => navigate(routes.lessons),
    },
  ];

  return (
    <section className="relative overflow-hidden border-b border-border">
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 pb-12 pt-10 sm:px-6 sm:pt-14 lg:grid-cols-[minmax(0,1.02fr)_minmax(0,0.98fr)] lg:grid-rows-[auto_auto] lg:gap-x-12 lg:gap-y-10 lg:pb-14 lg:pt-16">
        <div className="lg:col-start-1 lg:row-start-1">
          <p className="ui-eyebrow flex items-center gap-2 text-accent-text">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
            {t('home.hero_eyebrow')}
          </p>
          <h1 className="home-hero-title ui-title mt-4 font-display text-4xl font-bold tracking-tight text-text-bright sm:text-5xl lg:text-[3.4rem]">
            {t('home.daily_title')}
          </h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-text sm:text-lg sm:leading-8">
            {t('home.daily_desc')}
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-2 text-xs font-semibold">
            <span className="rounded-full border border-border bg-surface-alt/70 px-3 py-1 text-text">
              {t('home.daily_issue', { number: dailyPuzzleNumber })}
            </span>
            {streakCount > 0 && (
              <span className="rounded-full border border-accent/40 bg-accent/10 px-3 py-1 text-accent-text">
                {dailyStreak?.qualifiedToday
                  ? t('home.daily_streak_kept', { count: streakCount })
                  : t('home.daily_streak_waiting', { count: streakCount })}
              </span>
            )}
          </div>

          <div id="home-cta" className="mt-6 flex w-full max-w-[23rem] flex-col gap-2.5">
            <button
              type="button"
              onClick={() => navigate(routes.dailyPuzzle)}
              onMouseEnter={() => void loadDailyPuzzleRoute()}
              onFocus={() => void loadDailyPuzzleRoute()}
              className="button-accent-contrast inline-flex min-h-14 w-full items-center justify-center px-7 py-4 text-lg font-bold"
            >
              {t('home.daily_cta')}
            </button>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => navigate(routes.quickPlay)}
                onMouseEnter={() => void loadQuickPlayRoute()}
                onFocus={() => void loadQuickPlayRoute()}
                className="ui-btn-secondary inline-flex min-h-12 w-full items-center justify-center px-4 py-3 text-base"
              >
                {t('home.play_makruk')}
              </button>
              <button
                type="button"
                onClick={() => navigate(routes.puzzleStreak)}
                className="ui-btn-secondary inline-flex min-h-12 w-full items-center justify-center px-4 py-3 text-base"
              >
                {t('home.train_weak_spots')}
              </button>
            </div>
          </div>

          {privateExpanded && (
            <HomeFriendPanel
              selectedTime={selectedTime}
              setSelectedTime={setSelectedTime}
              selectedColor={selectedColor}
              setSelectedColor={setSelectedColor}
              isCreating={isCreating}
              createError={createError}
              privatePanel={privatePanel}
              joinId={joinId}
              setJoinId={setJoinId}
              joinError={joinError}
              timePresets={timePresets}
              openCreatePanel={openCreatePanel}
              openJoinPanel={openJoinPanel}
              closePrivatePanel={closePrivatePanel}
              handleCreateGame={handleCreateGame}
              handleJoinGame={handleJoinGame}
            />
          )}
        </div>

        <figure className="home-hero-board mx-auto w-full max-w-[25rem] self-center lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:max-w-[30rem] lg:justify-self-end">
          <div className="home-demo-frame rounded-panel border border-border bg-surface-alt/70 p-2.5 shadow-[0_20px_36px_oklch(0.10_0.02_65_/_0.28),0_28px_90px_rgba(0,0,0,0.35)] sm:p-3">
            <HomeHeroBoard />
          </div>
          <figcaption className="mt-3 px-1 text-xs text-text">
            {t('home.hero_demo_caption')}
          </figcaption>
        </figure>

        <div id="home-ways" className="lg:col-start-1 lg:row-start-2">
          <h2 className="text-xs font-semibold uppercase tracking-eyebrow text-text">
            {t('home.ways_title')}
          </h2>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
            {ways.map((way) => (
              <button
                key={way.key}
                type="button"
                onClick={way.onClick}
                className="group flex items-center gap-3 rounded-xl border border-border bg-surface-alt/70 px-4 py-3 text-left transition-colors hover:border-accent/40 hover:bg-surface-hover/40"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-surface">
                  <PieceSVG type={way.piece} color="white" size={32} />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-text-bright">{way.title}</span>
                  <span className="mt-0.5 block text-xs leading-5 text-text">{way.desc}</span>
                </span>
              </button>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
            <button
              type="button"
              onClick={() => navigate(routes.local)}
              onMouseEnter={() => void loadLocalGameRoute()}
              onFocus={() => void loadLocalGameRoute()}
              className="font-semibold text-text underline-offset-4 hover:text-text-bright hover:underline"
            >
              {t('home.play_local')}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
