import { isIndexableSelfCanonicalPath, type SeoPuzzleSource } from '@shared/seo';

export interface PrerenderRouteEntry {
  readonly path: string;
  readonly prerender?: false;
}

export function selectPrerenderPaths(
  entries: readonly PrerenderRouteEntry[],
  baseUrl = 'https://thaichess.dev',
  puzzles?: SeoPuzzleSource,
): string[] {
  const selected: string[] = [];
  const seen = new Set<string>();

  for (const entry of entries) {
    if (entry.prerender === false) continue;
    if (entry.path === '*' || entry.path.includes(':')) continue;
    if (seen.has(entry.path)) continue;

    if (!isIndexableSelfCanonicalPath(entry.path, baseUrl, puzzles)) continue;

    seen.add(entry.path);
    selected.push(entry.path);
  }

  return selected;
}
