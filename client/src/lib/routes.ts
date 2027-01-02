import { routes } from '@shared/appRoutePaths';

export { routes };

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
