export const routes = {
  home: '/',
  local: '/local',
  bot: '/bot',
  camp: '/camp',
  campProfilePattern: '/camp/:campId',
  puzzles: '/puzzles',
  dailyPuzzle: '/puzzles/daily',
  puzzleRandom: '/puzzles/random',
  puzzleStreak: '/puzzles/streak',
  puzzleThemes: '/puzzles/themes',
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

const GAME_CODE_PATTERN = /^(?:[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}|[0-9a-f]{8})$/i;

export function isValidGameCode(value: string): boolean {
  return GAME_CODE_PATTERN.test(value.trim());
}

export function liveGameRoute(gameId: string): string {
  return `/game/${gameId}`;
}

export function spectatorGameRoute(gameId: string): string {
  return `/spectate/${gameId}`;
}

export function campProfileRoute(campId: string): string {
  return `/camp/${encodeURIComponent(campId)}`;
}


export function savedGameAnalysisRoute(gameId: string): string {
  return `/analysis/${gameId}`;
}

export function playerRoute(playerId: string): string {
  return `/player/${encodeURIComponent(playerId)}`;
}

export function lessonRoute(id: string): string {
  return `/lessons/${id}`;
}

export function puzzleRoute(id: string): string {
  return `/puzzle/${id}`;
}

export function studyRoute(id: string): string {
  return `/study/${encodeURIComponent(id)}`;
}

export function studyChapterRoute(studyId: string, chapterId: string): string {
  return `/study/${encodeURIComponent(studyId)}/${encodeURIComponent(chapterId)}`;
}

export function studyEditRoute(studyId: string): string {
  return `/study/${encodeURIComponent(studyId)}/edit`;
}

export function studyChapterEditRoute(studyId: string, chapterId: string): string {
  return `/study/${encodeURIComponent(studyId)}/edit/${encodeURIComponent(chapterId)}`;
}

export function studyPracticeRoute(studyId: string, chapterId: string): string {
  return `/study/${encodeURIComponent(studyId)}/${encodeURIComponent(chapterId)}/practice`;
}
