import { describe, expect, it } from 'vitest';
import { getCanonicalRedirectUrl } from '../urlCanonicalization';
import { getLegacyRedirectPath } from '../legacyRedirects';

describe('getCanonicalRedirectUrl', () => {
  it('redirects trailing-slash app routes to the sitemap URL', () => {
    expect(getCanonicalRedirectUrl({
      host: 'thaichess.dev',
      protocol: 'https',
      originalUrl: '/how-to-play-makruk/',
    })).toBe('https://thaichess.dev/how-to-play-makruk');
  });

  it('preserves query strings when removing trailing slashes', () => {
    expect(getCanonicalRedirectUrl({
      host: 'thaichess.dev',
      protocol: 'https',
      originalUrl: '/how-to-play-makruk/?utm_source=gsc',
    })).toBe('https://thaichess.dev/how-to-play-makruk?utm_source=gsc');
  });

  it('keeps root and static file URLs unchanged', () => {
    expect(getCanonicalRedirectUrl({
      host: 'thaichess.dev',
      protocol: 'https',
      originalUrl: '/',
    })).toBeNull();
    expect(getCanonicalRedirectUrl({
      host: 'thaichess.dev',
      protocol: 'https',
      originalUrl: '/assets/piece.svg',
    })).toBeNull();
  });

  it('ignores malformed host headers instead of throwing', () => {
    expect(getCanonicalRedirectUrl({
      host: 'bad host',
      protocol: 'http',
      originalUrl: '/quick-play',
    })).toBeNull();
  });
});

describe('getLegacyRedirectPath', () => {
  it('redirects the retired quick-play entry path', () => {
    expect(getLegacyRedirectPath('/play')).toBe('/quick-play');
    expect(getLegacyRedirectPath('/play/')).toBe('/quick-play');
  });

  it('redirects legacy lesson aliases to the lessons section', () => {
    expect(getLegacyRedirectPath('/learn')).toBe('/lessons');
    expect(getLegacyRedirectPath('/course')).toBe('/lessons');
    expect(getLegacyRedirectPath('/course-path')).toBe('/lessons');
    expect(getLegacyRedirectPath('/learn/rook-activity')).toBe('/lessons/rook-activity');
    expect(getLegacyRedirectPath('/course/rook-activity')).toBe('/lessons/rook-activity');
    expect(getLegacyRedirectPath('/settings')).toBe('/settings/board-pieces');
    expect(getLegacyRedirectPath('/settings/appearance')).toBe('/settings/board-pieces');
    expect(getLegacyRedirectPath('/guides')).toBe('/how-to-play-makruk');
    expect(getLegacyRedirectPath('/import')).toBe('/analysis?mode=editor');
    expect(getLegacyRedirectPath('/kramnik')).toBe('/kramnik-plays-makruk');
    expect(getLegacyRedirectPath('/guides/kramnik')).toBe('/kramnik-plays-makruk');
    expect(getLegacyRedirectPath('/makruk-kramnik')).toBe('/kramnik-plays-makruk');
  });

  it('redirects legacy puzzle paths to the canonical puzzle route', () => {
    expect(getLegacyRedirectPath('/puzzles/7001')).toBe('/puzzle/7001');
    expect(getLegacyRedirectPath('/puzzles/7001/')).toBe('/puzzle/7001');
    expect(getLegacyRedirectPath('/puzzles/unknown')).toBe('/puzzles');
    expect(getLegacyRedirectPath('/puzzles')).toBeNull();
    expect(getLegacyRedirectPath('/puzzles/themes')).toBe('/puzzles');
  });

  it('keeps canonical puzzle pages out of the legacy puzzle redirect', () => {
    expect(getLegacyRedirectPath('/puzzles/daily')).toBeNull();
    expect(getLegacyRedirectPath('/puzzles/random')).toBeNull();
    expect(getLegacyRedirectPath('/puzzles/streak')).toBeNull();
  });

  it('leaves canonical paths and nested unknown paths untouched', () => {
    expect(getLegacyRedirectPath('/lessons')).toBeNull();
    expect(getLegacyRedirectPath('/quick-play')).toBeNull();
    expect(getLegacyRedirectPath('/learn/a/b')).toBeNull();
  });
});
