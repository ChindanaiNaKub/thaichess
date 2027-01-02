type Loader<TModule> = () => Promise<TModule>;

function once<TModule>(loader: Loader<TModule>): Loader<TModule> {
  let promise: Promise<TModule> | null = null;
  return () => {
    promise ??= loader();
    return promise;
  };
}

export const loadQuickPlayRoute = once(() => import('../components/QuickPlay'));
export const loadLocalGameRoute = once(() => import('../components/LocalGame'));
export const loadBotGameRoute = once(() => import('../components/BotGame'));
export const loadDailyPuzzleRoute = once(() => import('../routes/DailyPuzzleRoute'));
export const loadLessonCourseRoute = once(() => import('../routes/LessonCourseRoute'));
export const loadStudyListRoute = once(() => import('../components/StudyListPage'));
export const loadPuzzleListRoute = once(() => import('../routes/PuzzleLessonsRoute'));
export const loadPuzzleStreakRoute = once(() => import('../routes/PuzzleStreakRoute'));
export const loadCoordinateTrainingRoute = once(() => import('../routes/CoordinateTrainingRoute'));
export const loadLiveGamesRoute = once(() => import('../components/LiveGamesPage'));
export const loadAnalysisRoute = once(() => import('../components/AnalysisPage'));
export const loadGameDatabaseRoute = once(() => import('../routes/GameDatabaseRoute'));
export const loadOpeningExplorerRoute = once(() => import('../routes/OpeningExplorerRoute'));
export const loadGamesRoute = once(() => import('../components/GamesPage'));
export const loadAboutRoute = once(() => import('../components/AboutPage'));
export const loadLoginRoute = once(() => import('../components/LoginPage'));
export const loadAccountRoute = once(() => import('../routes/AccountRoute'));

const PRIMARY_NAV_PREFETCHERS: Array<() => Promise<unknown>> = [
  loadLessonCourseRoute,
  loadStudyListRoute,
  loadPuzzleListRoute,
  loadBotGameRoute,
  loadAnalysisRoute,
  loadLiveGamesRoute,
];

function shouldSkipPrefetch(): boolean {
  if (typeof navigator === 'undefined') return false;
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  return Boolean(connection?.saveData)
    || connection?.effectiveType === 'slow-2g'
    || connection?.effectiveType === '2g';
}

export function prefetchRoute(path: string): void {
  const pathname = path.split('?')[0] ?? path;

  if (pathname === '/' || pathname === '') return;
  if (pathname === '/quick-play' || pathname === '/play') {
    void loadQuickPlayRoute();
    return;
  }
  if (pathname === '/local') {
    void loadLocalGameRoute();
    return;
  }
  if (pathname === '/bot') {
    void loadBotGameRoute();
    return;
  }
  if (pathname === '/lessons' || pathname.startsWith('/lessons/') || pathname === '/course' || pathname.startsWith('/course/') || pathname === '/learn' || pathname.startsWith('/learn/')) {
    void loadLessonCourseRoute();
    return;
  }
  if (pathname === '/studies' || pathname.startsWith('/study/')) {
    void loadStudyListRoute();
    return;
  }
  if (pathname === '/puzzles' || pathname === '/puzzles/themes') {
    void loadPuzzleListRoute();
    return;
  }
  if (pathname === '/puzzles/daily') {
    void loadDailyPuzzleRoute();
    return;
  }
  if (pathname === '/puzzles/streak') {
    void loadPuzzleStreakRoute();
    return;
  }
  if (pathname === '/puzzles/random' || pathname.startsWith('/puzzle/')) {
    void loadPuzzleListRoute();
    return;
  }
  if (pathname === '/training/coordinate') {
    void loadCoordinateTrainingRoute();
    return;
  }
  if (pathname === '/watch') {
    void loadLiveGamesRoute();
    return;
  }
  if (pathname === '/analysis' || pathname.startsWith('/analysis')) {
    void loadAnalysisRoute();
    return;
  }
  if (pathname === '/database') {
    void loadGameDatabaseRoute();
    return;
  }
  if (pathname === '/openings') {
    void loadOpeningExplorerRoute();
    return;
  }
  if (pathname === '/games') {
    void loadGamesRoute();
    return;
  }
  if (pathname === '/about') {
    void loadAboutRoute();
    return;
  }
  if (pathname === '/login') {
    void loadLoginRoute();
    return;
  }
  if (pathname === '/account') {
    void loadAccountRoute();
  }
}

export function prefetchPrimaryNavRoutes(): void {
  if (shouldSkipPrefetch()) return;
  for (const load of PRIMARY_NAV_PREFETCHERS) {
    void load();
  }
}

export function scheduleIdlePrimaryNavPrefetch(): () => void {
  if (typeof window === 'undefined' || shouldSkipPrefetch()) {
    return () => undefined;
  }

  let cancelled = false;
  let delayId: ReturnType<typeof setTimeout> | undefined;
  let idleId: number | undefined;
  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  const run = () => {
    if (!cancelled) prefetchPrimaryNavRoutes();
  };

  const schedule = () => {
    if (cancelled) return;
    if ('requestIdleCallback' in window) {
      idleId = window.requestIdleCallback(run, { timeout: 4000 });
    } else {
      timeoutId = setTimeout(run, 2000);
    }
  };

  // Wait for load plus a quiet period so prefetching never competes with first paint.
  const scheduleLater = () => {
    if (!cancelled) delayId = setTimeout(schedule, 10000);
  };

  if (document.readyState === 'complete') {
    scheduleLater();
  } else {
    window.addEventListener('load', scheduleLater, { once: true });
  }

  return () => {
    cancelled = true;
    window.removeEventListener('load', scheduleLater);
    if (delayId !== undefined) clearTimeout(delayId);
    if (idleId !== undefined) window.cancelIdleCallback?.(idleId);
    if (timeoutId !== undefined) clearTimeout(timeoutId);
  };
}

export function routePrefetchHandlers(path: string): {
  onMouseEnter: () => void;
  onFocus: () => void;
  onTouchStart: () => void;
} {
  const prefetch = () => prefetchRoute(path);
  return {
    onMouseEnter: prefetch,
    onFocus: prefetch,
    onTouchStart: prefetch,
  };
}
