export const routes = {
  home: '/',
  local: '/local',
  bot: '/bot',
  puzzles: '/puzzles',
  dailyPuzzle: '/puzzles/daily',
  puzzleRandom: '/puzzles/random',
  puzzleStreak: '/puzzles/streak',
  coordinateTraining: '/training/coordinate',
  puzzleThemes: '/puzzles/themes',
  puzzleLegacyPattern: '/puzzles/:id',
  lessons: '/lessons',
  course: '/course',
  coursePath: '/course-path',
  learn: '/lessons',
  legacyLearn: '/learn',
  watch: '/watch',
  play: '/play',
  quickPlay: '/quick-play',
  about: '/about',
  games: '/games',
  leaderboard: '/leaderboard',
  playerPattern: '/player/:id',
  whatIsMakruk: '/what-is-makruk',
  howToPlayMakruk: '/how-to-play-makruk',
  chessToMakruk: '/chess-to-makruk',
  makrukStrategy: '/makruk-strategy',
  kramnikMakruk: '/kramnik-plays-makruk',
  playMakrukOnline: '/play-makruk-online',
  feedback: '/feedback',
  fairPlay: '/fair-play',
  privacy: '/privacy',
  terms: '/terms',
  donate: '/donate',
  login: '/login',
  twoFactor: '/2fa',
  account: '/account',
  appearanceSettings: '/settings/board-pieces',
  analysisRoot: '/analysis',
  liveGamePattern: '/game/:gameId',
  spectatorGamePattern: '/spectate/:gameId',
  lessonPattern: '/lessons/:id',
  coursePattern: '/course/:id',
  legacyLessonPattern: '/learn/:id',
  puzzlePattern: '/puzzle/:id',
  analysisPattern: '/analysis/:gameId',
  gameDatabase: '/database',
  openingExplorer: '/openings',
  studies: '/studies',
  studyPattern: '/study/:studyId',
  studyChapterPattern: '/study/:studyId/:chapterId',
  studyEditPattern: '/study/:studyId/edit',
  studyChapterEditPattern: '/study/:studyId/edit/:chapterId',
  studyPracticePattern: '/study/:studyId/:chapterId/practice',
} as const;

// Compile route templates once at module load so request-time matching is a
// plain regex test with no per-request compilation.
const KNOWN_ROUTE_REGEXES = (Object.values(routes) as string[])
  .filter((routePath) => routePath !== '*')
  .map((routePath) => {
    const pattern = routePath
      .split('/')
      .map((segment) => (segment.startsWith(':') ? '[^/]+' : segment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
      .join('/');
    return new RegExp(`^${pattern}$`);
  });

export function isKnownAppPath(pathname: string): boolean {
  return KNOWN_ROUTE_REGEXES.some((pattern) => pattern.test(pathname));
}
