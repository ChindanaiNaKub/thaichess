import { lazy, useEffect, useState, type ReactElement } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import HomePage from '../components/HomePage';
import { useTranslation } from '../lib/i18n';
import {
  loadAboutRoute,
  loadAccountRoute,
  loadAnalysisRoute,
  loadBotGameRoute,
  loadCoordinateTrainingRoute,
  loadDailyPuzzleRoute,
  loadGameDatabaseRoute,
  loadGamesRoute,
  loadLessonCourseRoute,
  loadLiveGamesRoute,
  loadLocalGameRoute,
  loadLoginRoute,
  loadOpeningExplorerRoute,
  loadPuzzleListRoute,
  loadPuzzleStreakRoute,
  loadQuickPlayRoute,
  loadStudyListRoute,
} from '../lib/routePrefetch';
import { pickRandomPuzzleId } from '../lib/randomPuzzles';
import { puzzleRoute, routes } from '../lib/routes';

// Lazy load route components for code splitting
const GamePage = lazy(() => import('../components/GamePage'));
const SpectatorPage = lazy(() => import('../components/SpectatorPage'));
const LiveGamesPage = lazy(loadLiveGamesRoute);
const LocalGame = lazy(loadLocalGameRoute);
const QuickPlay = lazy(loadQuickPlayRoute);
const BotGame = lazy(loadBotGameRoute);
const PuzzleStreakPage = lazy(loadPuzzleStreakRoute);
const CoordinateTrainingPage = lazy(loadCoordinateTrainingRoute);
const DailyPuzzlePage = lazy(loadDailyPuzzleRoute);
const PuzzleListPage = lazy(loadPuzzleListRoute);
const LessonCoursePage = lazy(loadLessonCourseRoute);
const LessonPlayerPage = lazy(() => import('./LessonPlayerRoute'));
const PuzzlePlayer = lazy(() => import('./PuzzlePlayerRoute'));
const AboutPage = lazy(loadAboutRoute);
const GamesPage = lazy(loadGamesRoute);
const LeaderboardPage = lazy(() => import('../components/LeaderboardPage'));
const PlayerProfilePage = lazy(() => import('../components/PlayerProfilePage'));
const GuidePage = lazy(() => import('../components/GuidePage'));
const ChessToMakrukGuidePage = lazy(() => import('../components/ChessToMakrukGuidePage'));
const MakrukStrategyGuidePage = lazy(() => import('../components/MakrukStrategyGuidePage'));
const KramnikMakrukPage = lazy(() => import('../components/KramnikMakrukPage'));
const AnalysisPage = lazy(loadAnalysisRoute);
const FeedbackMessagesPage = lazy(() => import('../components/FeedbackMessagesPage'));
const FairPlayCasesPage = lazy(() => import('../components/FairPlayCasesPage'));
const LoginPage = lazy(loadLoginRoute);
const AccountPage = lazy(loadAccountRoute);
const TwoFactorRoute = lazy(() => import('./TwoFactorRoute'));
const AppearanceSettingsPage = lazy(() => import('../components/AppearanceSettingsPage'));
const PrivacyPage = lazy(() => import('./PrivacyRoute'));
const TermsPage = lazy(() => import('./TermsRoute'));
const DonatePage = lazy(() => import('./DonateRoute'));
const GameDatabasePage = lazy(loadGameDatabaseRoute);
const OpeningExplorerPage = lazy(loadOpeningExplorerRoute);
const StudyListPage = lazy(loadStudyListRoute);
const StudyViewerPage = lazy(() => import('../components/StudyViewerPage'));
const StudyEditorPage = lazy(() => import('../components/StudyEditorPage'));
const StudyPracticePage = lazy(() => import('../components/StudyPracticePage'));
const NotFoundPage = lazy(() => import('../components/NotFoundPage'));

export function RouteFallback() {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center">
      <div className="text-center">
        <div className="inline-block w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-text-dim text-sm">{t('common.loading')}</p>
      </div>
    </div>
  );
}

function PuzzleIdRedirect() {
  const { id } = useParams<{ id: string }>();
  if (!id || !Number.isFinite(Number(id))) {
    return <Navigate to={routes.puzzles} replace />;
  }
  return <Navigate to={puzzleRoute(id)} replace />;
}

function RandomPuzzleRedirect() {
  const [targetId, setTargetId] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    // Load the puzzle database on demand so it never lands in the entry bundle.
    void import('@shared/puzzlesRuntime').then(({ PUZZLES }) => {
      if (!cancelled) {
        setTargetId(pickRandomPuzzleId(PUZZLES) ?? PUZZLES[0]?.id ?? 1);
      }
    }).catch(() => {
      if (!cancelled) setTargetId(1);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (targetId === null) {
    return <RouteFallback />;
  }
  return <Navigate to={`${puzzleRoute(String(targetId))}?mode=random`} replace />;
}

export interface AppRouteEntry {
  readonly path: string;
  readonly element: ReactElement;
  /** Static guide/article pages keep this undefined so new pages pre-render automatically. */
  readonly prerender?: false;
}

export const APP_ROUTE_ENTRIES: readonly AppRouteEntry[] = [
  { path: routes.home, element: <HomePage />, prerender: false },
  { path: routes.liveGamePattern, element: <GamePage /> },
  { path: routes.spectatorGamePattern, element: <SpectatorPage /> },
  { path: routes.watch, element: <LiveGamesPage /> },
  { path: routes.local, element: <LocalGame />, prerender: false },
  { path: routes.bot, element: <BotGame />, prerender: false },
  { path: routes.puzzles, element: <PuzzleListPage />, prerender: false },
  { path: routes.puzzleRandom, element: <RandomPuzzleRedirect />, prerender: false },
  { path: routes.puzzleStreak, element: <PuzzleStreakPage />, prerender: false },
  { path: routes.coordinateTraining, element: <CoordinateTrainingPage />, prerender: false },
  { path: routes.dailyPuzzle, element: <DailyPuzzlePage />, prerender: false },
  { path: routes.puzzleThemes, element: <Navigate to={routes.puzzles} replace />, prerender: false },
  { path: routes.puzzleLegacyPattern, element: <PuzzleIdRedirect /> },
  { path: routes.lessons, element: <LessonCoursePage />, prerender: false },
  { path: routes.course, element: <LessonCoursePage />, prerender: false },
  { path: routes.coursePath, element: <LessonCoursePage />, prerender: false },
  { path: routes.legacyLearn, element: <LessonCoursePage />, prerender: false },
  { path: routes.lessonPattern, element: <LessonPlayerPage /> },
  { path: routes.coursePattern, element: <LessonPlayerPage /> },
  { path: routes.legacyLessonPattern, element: <LessonPlayerPage /> },
  { path: routes.puzzlePattern, element: <PuzzlePlayer /> },
  { path: routes.quickPlay, element: <QuickPlay />, prerender: false },
  { path: routes.play, element: <Navigate to={routes.quickPlay} replace />, prerender: false },
  { path: routes.about, element: <AboutPage /> },
  { path: routes.games, element: <GamesPage />, prerender: false },
  { path: routes.leaderboard, element: <LeaderboardPage />, prerender: false },
  { path: routes.playerPattern, element: <PlayerProfilePage /> },
  { path: routes.whatIsMakruk, element: <GuidePage slug="what-is-makruk" /> },
  { path: routes.howToPlayMakruk, element: <GuidePage slug="how-to-play-makruk" /> },
  { path: routes.chessToMakruk, element: <ChessToMakrukGuidePage /> },
  { path: routes.makrukStrategy, element: <MakrukStrategyGuidePage /> },
  { path: routes.kramnikMakruk, element: <KramnikMakrukPage /> },
  { path: routes.playMakrukOnline, element: <GuidePage slug="play-makruk-online" /> },
  { path: routes.analysisPattern, element: <AnalysisPage /> },
  { path: routes.analysisRoot, element: <AnalysisPage /> },
  { path: routes.feedback, element: <FeedbackMessagesPage /> },
  { path: routes.fairPlay, element: <FairPlayCasesPage /> },
  { path: routes.login, element: <LoginPage /> },
  { path: routes.twoFactor, element: <TwoFactorRoute /> },
  { path: routes.account, element: <AccountPage /> },
  { path: routes.appearanceSettings, element: <AppearanceSettingsPage /> },
  { path: routes.privacy, element: <PrivacyPage /> },
  { path: routes.terms, element: <TermsPage /> },
  { path: routes.donate, element: <DonatePage /> },
  { path: routes.gameDatabase, element: <GameDatabasePage />, prerender: false },
  { path: routes.openingExplorer, element: <OpeningExplorerPage />, prerender: false },
  { path: routes.studies, element: <StudyListPage />, prerender: false },
  { path: routes.studyEditPattern, element: <StudyEditorPage /> },
  { path: routes.studyChapterEditPattern, element: <StudyEditorPage /> },
  { path: routes.studyPracticePattern, element: <StudyPracticePage /> },
  { path: routes.studyPattern, element: <StudyViewerPage /> },
  { path: routes.studyChapterPattern, element: <StudyViewerPage /> },
  { path: '*', element: <NotFoundPage />, prerender: false },
];
