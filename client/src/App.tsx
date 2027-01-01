import { lazy, Suspense, useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom';
import CookieConsent from './components/CookieConsent';
import PrivacyAnalytics from './components/PrivacyAnalytics';
import SiteBackdrop from './components/SiteBackdrop';
import HomePage from './components/HomePage';
import { useTranslation } from './lib/i18n';
import { logClientPerfEvent } from './lib/perfDebug';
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
} from './lib/routePrefetch';
import { puzzleRoute, routes } from './lib/routes';
import { SeoHeadManager } from './lib/seo';
import { pickRandomPuzzleId } from './lib/randomPuzzles';

// Lazy load route components for code splitting
const GamePage = lazy(() => import('./components/GamePage'));
const SpectatorPage = lazy(() => import('./components/SpectatorPage'));
const LiveGamesPage = lazy(loadLiveGamesRoute);
const LocalGame = lazy(loadLocalGameRoute);
const QuickPlay = lazy(loadQuickPlayRoute);
const BotGame = lazy(loadBotGameRoute);
const PuzzleStreakPage = lazy(loadPuzzleStreakRoute);
const CoordinateTrainingPage = lazy(loadCoordinateTrainingRoute);
const DailyPuzzlePage = lazy(loadDailyPuzzleRoute);
const PuzzleListPage = lazy(loadPuzzleListRoute);
const LessonCoursePage = lazy(loadLessonCourseRoute);
const LessonPlayerPage = lazy(() => import('./routes/LessonPlayerRoute'));
const PuzzlePlayer = lazy(() => import('./routes/PuzzlePlayerRoute'));
const AboutPage = lazy(loadAboutRoute);
const GamesPage = lazy(loadGamesRoute);
const LeaderboardPage = lazy(() => import('./components/LeaderboardPage'));
const PlayerProfilePage = lazy(() => import('./components/PlayerProfilePage'));
const GuidePage = lazy(() => import('./components/GuidePage'));
const ChessToMakrukGuidePage = lazy(() => import('./components/ChessToMakrukGuidePage'));
const MakrukStrategyGuidePage = lazy(() => import('./components/MakrukStrategyGuidePage'));
const KramnikMakrukPage = lazy(() => import('./components/KramnikMakrukPage'));
const AnalysisPage = lazy(loadAnalysisRoute);
const FeedbackMessagesPage = lazy(() => import('./components/FeedbackMessagesPage'));
const FairPlayCasesPage = lazy(() => import('./components/FairPlayCasesPage'));
const LoginPage = lazy(loadLoginRoute);
const AccountPage = lazy(loadAccountRoute);
const TwoFactorRoute = lazy(() => import('./routes/TwoFactorRoute'));
const AppearanceSettingsPage = lazy(() => import('./components/AppearanceSettingsPage'));
const PrivacyPage = lazy(() => import('./routes/PrivacyRoute'));
const TermsPage = lazy(() => import('./routes/TermsRoute'));
const DonatePage = lazy(() => import('./routes/DonateRoute'));
const GameDatabasePage = lazy(loadGameDatabaseRoute);
const OpeningExplorerPage = lazy(loadOpeningExplorerRoute);
const StudyListPage = lazy(loadStudyListRoute);
const StudyViewerPage = lazy(() => import('./components/StudyViewerPage'));
const StudyEditorPage = lazy(() => import('./components/StudyEditorPage'));
const StudyPracticePage = lazy(() => import('./components/StudyPracticePage'));
const NotFoundPage = lazy(() => import('./components/NotFoundPage'));

function RouteFallback() {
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

function isAutomatedBrowser() {
  return typeof navigator !== 'undefined' && navigator.webdriver;
}

function RouteTranslationLoader() {
  const location = useLocation();
  const { lang, setLang } = useTranslation();

  useEffect(() => {
    if (lang === 'en' && location.pathname !== routes.home) {
      setLang('en');
    }
  }, [lang, location.pathname, setLang]);

  return null;
}

function ScrollToTopOnRouteChange() {
  const location = useLocation();

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return null;
}

function PerfRouteLogger() {
  const location = useLocation();

  useEffect(() => {
    logClientPerfEvent('route_change', {
      pathname: location.pathname,
      search: location.search,
    });
  }, [location.pathname, location.search]);

  return null;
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

export default function App() {
  const { t } = useTranslation();
  const [online, setOnline] = useState(() => typeof navigator === 'undefined' || navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return (
    <div className="min-h-screen bg-surface">
      <SeoHeadManager />
      <SiteBackdrop />
      {!online ? (
        <div role="status" className="sticky top-0 z-50 bg-danger px-3 py-1.5 text-center text-xs font-semibold text-white">
          {t('app.offline_banner')}
        </div>
      ) : null}
      <a href="#main-content" className="skip-to-content">
        {t('app.skip_to_content')}
      </a>
      <Suspense fallback={<RouteFallback />}>
        <RouteTranslationLoader />
        <ScrollToTopOnRouteChange />
        <PerfRouteLogger />
        <Routes>
          <Route path={routes.home} element={<HomePage />} />
          <Route path={routes.liveGamePattern} element={<GamePage />} />
          <Route path={routes.spectatorGamePattern} element={<SpectatorPage />} />
          <Route path={routes.watch} element={<LiveGamesPage />} />
          <Route path={routes.local} element={<LocalGame />} />
          <Route path={routes.bot} element={<BotGame />} />
          <Route path={routes.puzzles} element={<PuzzleListPage />} />
          <Route path={routes.puzzleRandom} element={<RandomPuzzleRedirect />} />
          <Route path={routes.puzzleStreak} element={<PuzzleStreakPage />} />
          <Route path={routes.coordinateTraining} element={<CoordinateTrainingPage />} />
          <Route path={routes.dailyPuzzle} element={<DailyPuzzlePage />} />
          <Route path={routes.puzzleThemes} element={<Navigate to={routes.puzzles} replace />} />
          <Route path="/puzzles/:id" element={<PuzzleIdRedirect />} />
          <Route path={routes.lessons} element={<LessonCoursePage />} />
          <Route path={routes.course} element={<LessonCoursePage />} />
          <Route path={routes.coursePath} element={<LessonCoursePage />} />
          <Route path={routes.legacyLearn} element={<LessonCoursePage />} />
          <Route path={routes.lessonPattern} element={<LessonPlayerPage />} />
          <Route path={routes.coursePattern} element={<LessonPlayerPage />} />
          <Route path={routes.legacyLessonPattern} element={<LessonPlayerPage />} />
          <Route path={routes.puzzlePattern} element={<PuzzlePlayer />} />
          <Route path={routes.quickPlay} element={<QuickPlay />} />
          <Route path={routes.play} element={<Navigate to={routes.quickPlay} replace />} />
          <Route path={routes.about} element={<AboutPage />} />
          <Route path={routes.games} element={<GamesPage />} />
          <Route path={routes.leaderboard} element={<LeaderboardPage />} />
          <Route path={routes.playerPattern} element={<PlayerProfilePage />} />
          <Route path={routes.whatIsMakruk} element={<GuidePage slug="what-is-makruk" />} />
          <Route path={routes.howToPlayMakruk} element={<GuidePage slug="how-to-play-makruk" />} />
          <Route path={routes.chessToMakruk} element={<ChessToMakrukGuidePage />} />
          <Route path={routes.makrukStrategy} element={<MakrukStrategyGuidePage />} />
          <Route path={routes.kramnikMakruk} element={<KramnikMakrukPage />} />
          <Route path={routes.playMakrukOnline} element={<GuidePage slug="play-makruk-online" />} />
          <Route path={routes.analysisPattern} element={<AnalysisPage />} />
          <Route path={routes.analysisRoot} element={<AnalysisPage />} />
          <Route path={routes.feedback} element={<FeedbackMessagesPage />} />
          <Route path={routes.fairPlay} element={<FairPlayCasesPage />} />
          <Route path={routes.login} element={<LoginPage />} />
          <Route path={routes.twoFactor} element={<TwoFactorRoute />} />
          <Route path={routes.account} element={<AccountPage />} />
          <Route path={routes.appearanceSettings} element={<AppearanceSettingsPage />} />
          <Route path={routes.privacy} element={<PrivacyPage />} />
          <Route path={routes.terms} element={<TermsPage />} />
          <Route path={routes.donate} element={<DonatePage />} />
          <Route path={routes.gameDatabase} element={<GameDatabasePage />} />
          <Route path={routes.openingExplorer} element={<OpeningExplorerPage />} />
          <Route path={routes.studies} element={<StudyListPage />} />
          <Route path={routes.studyEditPattern} element={<StudyEditorPage />} />
          <Route path={routes.studyChapterEditPattern} element={<StudyEditorPage />} />
          <Route path={routes.studyPracticePattern} element={<StudyPracticePage />} />
          <Route path={routes.studyPattern} element={<StudyViewerPage />} />
          <Route path={routes.studyChapterPattern} element={<StudyViewerPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
      {!isAutomatedBrowser() ? (
        <>
          <PrivacyAnalytics />
          <CookieConsent />
        </>
      ) : null}
    </div>
  );
}
