/**
 * Legacy path redirects (SEO). Served as 301 before canonicalization so
 * Googlebot's "Page with redirect" entries resolve to live indexable URLs.
 */
const LEGACY_PATH_REDIRECTS: Record<string, string> = {
  '/play': '/quick-play',
  '/learn': '/lessons',
  '/course': '/lessons',
  '/course-path': '/lessons',
  '/settings': '/settings/board-pieces',
  '/settings/appearance': '/settings/board-pieces',
  '/guides': '/how-to-play-makruk',
  '/import': '/analysis?mode=editor',
  '/kramnik': '/kramnik-plays-makruk',
  '/guides/kramnik': '/kramnik-plays-makruk',
  '/makruk-kramnik': '/kramnik-plays-makruk',
  '/puzzles/themes': '/puzzles',
};

const LEGACY_SEGMENT_REDIRECT = /^\/(learn|course)\/([^/]+)$/;
const LEGACY_PUZZLE_REDIRECT = /^\/puzzles\/([^/]+)$/;
// Canonical /puzzles/* pages that must not be treated as legacy puzzle IDs.
const PUZZLE_PAGE_SEGMENTS = new Set(['daily', 'random', 'streak']);

export function getLegacyRedirectPath(pathname: string): string | null {
  const normalized = pathname.length > 1 ? pathname.replace(/\/+$/, '') || '/' : pathname;

  const staticTarget = LEGACY_PATH_REDIRECTS[normalized];
  if (staticTarget) return staticTarget;

  const segmentMatch = LEGACY_SEGMENT_REDIRECT.exec(normalized);
  if (segmentMatch) return `/lessons/${segmentMatch[2]}`;

  // Matches the client PuzzleIdRedirect so crawlers get a 301 instead of the old 404.
  const puzzleMatch = LEGACY_PUZZLE_REDIRECT.exec(normalized);
  if (puzzleMatch) {
    const id = puzzleMatch[1];
    if (PUZZLE_PAGE_SEGMENTS.has(id)) return null;
    if (id.trim().length > 0 && Number.isFinite(Number(id))) {
      return `/puzzle/${id}`;
    }
    return '/puzzles';
  }

  return null;
}
