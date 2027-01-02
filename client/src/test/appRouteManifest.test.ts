import { describe, expect, it } from 'vitest';
import { APP_ROUTE_ENTRIES } from '../routes/appRouteEntries';
import { routes } from '../lib/routes';
import { isKnownAppPath } from '@shared/appRoutePaths';
import { selectPrerenderPaths } from '../prerender/selectPrerenderPaths';

describe('app route manifest', () => {
  it('keeps Routes, route constants, and shared server patterns in parity', () => {
    const entryPaths = APP_ROUTE_ENTRIES.map((entry) => entry.path);
    const nonStarPaths = entryPaths.filter((path) => path !== '*');

    expect(new Set(entryPaths).size).toBe(entryPaths.length);
    expect(new Set(nonStarPaths)).toEqual(new Set(Object.values(routes)));
    expect(nonStarPaths).toContain('/puzzles/:id');
    expect(isKnownAppPath('/puzzles/7001')).toBe(true);
    expect(isKnownAppPath('/puzzles/7001/extra')).toBe(false);
  });

  it('auto-selects new indexable static routes unless opted out', () => {
    expect(selectPrerenderPaths([{ path: '/about' }])).toEqual(['/about']);
    expect(selectPrerenderPaths([{ path: '/puzzles' }])).toEqual(['/puzzles']);
    expect(selectPrerenderPaths([{ path: '/about', prerender: false }])).toEqual([]);
  });

  it('skips parameterized, wildcard, and noindex routes', () => {
    expect(selectPrerenderPaths([{ path: '/guide/:slug' }])).toEqual([]);
    expect(selectPrerenderPaths([{ path: '*' }])).toEqual([]);
    expect(selectPrerenderPaths([{ path: '/login' }])).toEqual([]);
    expect(selectPrerenderPaths([{ path: '/terms' }])).toEqual([]);
  });
});
