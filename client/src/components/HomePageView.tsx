import type { RefObject } from 'react';
import type { NavigateFunction } from 'react-router-dom';
import type { DailyStreakSummary } from '@shared/dailyStreak';
import type { PrivateGameColorPreference } from '@shared/types';
import type { TimePreset } from './quickPlayTimePresets';
import Header from './Header';
import Footer from './Footer';
import { HomeHeroSection } from './HomeHeroSection';
import { HomeLiveSection } from './HomeLiveSection';
import { HomeLearnSection } from './HomeLearnSection';
import { HomeProgressSummary } from './HomeProgressSummary';
import type { HomeLiveSectionProps } from './HomeLiveSection';

export interface HomePageViewProps {
  navigate: NavigateFunction;
  liveGames: HomeLiveSectionProps['liveGames'];
  liveGamesLoading: boolean;
  showDeferredContent: boolean;
  deferredContentRef: RefObject<HTMLDivElement | null>;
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
  learnCards: Array<{ href: string; title: string; desc: string }>;
  dailyPuzzleNumber: number;
  dailyStreak: DailyStreakSummary | null;
  dailyPuzzleDone: boolean;
  openCreatePanel: () => void;
  openJoinPanel: () => void;
  closePrivatePanel: () => void;
  handleCreateGame: () => void;
  handleJoinGame: () => void;
}

export function HomePageView({
  navigate,
  liveGames,
  liveGamesLoading,
  showDeferredContent,
  deferredContentRef,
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
  learnCards,
  dailyPuzzleNumber,
  dailyStreak,
  dailyPuzzleDone,
  openCreatePanel,
  openJoinPanel,
  closePrivatePanel,
  handleCreateGame,
  handleJoinGame,
}: HomePageViewProps) {
  return (
    <div className="home-brand min-h-screen bg-surface flex flex-col">
      <Header active="play" />

      <main id="main-content" className="relative flex-1">
        <HomeHeroSection
          navigate={navigate}
          selectedTime={selectedTime}
          setSelectedTime={setSelectedTime}
          selectedColor={selectedColor}
          setSelectedColor={setSelectedColor}
          isCreating={isCreating}
          createError={createError}
          privatePanel={privatePanel}
          privateExpanded={privateExpanded}
          joinId={joinId}
          setJoinId={setJoinId}
          joinError={joinError}
          timePresets={timePresets}
          dailyPuzzleNumber={dailyPuzzleNumber}
          dailyStreak={dailyStreak}
          openCreatePanel={openCreatePanel}
          openJoinPanel={openJoinPanel}
          closePrivatePanel={closePrivatePanel}
          handleCreateGame={handleCreateGame}
          handleJoinGame={handleJoinGame}
        />

        <div className="ui-page flex flex-col gap-14 py-12">
          <HomeProgressSummary navigate={navigate} dailyPuzzleDone={dailyPuzzleDone} streak={dailyStreak} />
          <HomeLiveSection
            navigate={navigate}
            liveGames={liveGames}
            liveGamesLoading={liveGamesLoading}
            showDeferredContent={showDeferredContent}
            deferredContentRef={deferredContentRef}
          />
          <HomeLearnSection learnCards={learnCards} />
        </div>
      </main>

      <Footer />
    </div>
  );
}
