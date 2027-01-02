import { describe, expect, it, afterEach } from 'vitest';
import { createElement } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { getIndexablePaths, getPublicSeoRoute, isIndexableSelfCanonicalPath } from '@shared/seo';
import { SEO_PUZZLES } from '@shared/seoPuzzleManifest';
import { seoPuzzleSource } from '@shared/seoPuzzleSource';
import { routes } from '../lib/routes';
import { APP_ROUTE_ENTRIES } from '../routes/appRouteEntries';
import { render, waitFor } from '@testing-library/react';
import { SeoHeadManager } from '../lib/seo';

const managedStructuredDataSelector = 'script[type="application/ld+json"][data-seo-managed="true"]';
const serverStructuredDataSelector = 'script[type="application/ld+json"][data-seo-server="true"]';

afterEach(() => {
  for (const node of document.head.querySelectorAll(`${managedStructuredDataSelector}, ${serverStructuredDataSelector}`)) {
    node.remove();
  }
});

describe('shared SEO routes', () => {
  it('discovers sitemap paths from the route table without a hand-kept list', () => {
    const expectedStaticPaths = [...new Set(
      APP_ROUTE_ENTRIES
        .map((entry) => entry.path)
        .filter((path) => path !== '*' && !path.includes(':') && isIndexableSelfCanonicalPath(path)),
    )];
    const listed = getIndexablePaths(seoPuzzleSource);
    const puzzleUrls = new Set(SEO_PUZZLES.map((puzzle) => `/puzzle/${puzzle.id}`));
    const listedStatic = listed.filter((path) => !puzzleUrls.has(path));

    expect(new Set(listedStatic)).toEqual(new Set(expectedStaticPaths));
    expect(listed.length).toBe(expectedStaticPaths.length + puzzleUrls.size);
    expect(listed).toHaveLength(new Set(listed).size);
    expect(listed).toContain(routes.chessToMakruk);
    expect(listed).toContain(routes.studies);
  });

  it('excludes noindex paths and canonical aliases from indexable discovery', () => {
    expect(isIndexableSelfCanonicalPath('/about')).toBe(true);
    expect(isIndexableSelfCanonicalPath('/course')).toBe(false);
    expect(isIndexableSelfCanonicalPath(routes.legacyLearn)).toBe(false);
    expect(isIndexableSelfCanonicalPath('/login')).toBe(false);
    expect(isIndexableSelfCanonicalPath('/not-a-real-seo-route')).toBe(false);
  });

  it('returns dedicated metadata for the Makruk strategy guide', () => {
    const seo = getPublicSeoRoute(routes.makrukStrategy, 'https://thaichess.dev');

    expect(seo.path).toBe(routes.makrukStrategy);
    expect(seo.type).toBe('article');
    expect(seo.robots).toBeUndefined();
    expect(seo.title).toContain('Makruk Strategy');
  });

  it('returns dedicated coordinate training metadata', () => {
    const seo = getPublicSeoRoute(routes.coordinateTraining, 'https://thaichess.dev');
    expect(seo.path).toBe('/training/coordinate');
    expect(seo.title).toContain('Coordinate Training');
    expect(seo.robots).toBeUndefined();
  });

  it('returns dedicated leaderboard metadata', () => {
    const seo = getPublicSeoRoute('/leaderboard', 'https://thaichess.dev');

    expect(seo.path).toBe('/leaderboard');
    expect(seo.title).toContain('Leaderboard');
    expect(seo.description).toContain('Makruk ratings');
    expect(seo.robots).toBeUndefined();
  });

  it('returns dedicated metadata for the game database and opening explorer', () => {
    const database = getPublicSeoRoute(routes.gameDatabase, 'https://thaichess.dev');
    const openings = getPublicSeoRoute(routes.openingExplorer, 'https://thaichess.dev');

    expect(database.path).toBe(routes.gameDatabase);
    expect(database.title).toContain('Game Database');
    expect(database.description).toContain('finished ThaiChess games');
    expect(database.robots).toBeUndefined();

    expect(openings.path).toBe(routes.openingExplorer);
    expect(openings.title).toContain('Opening Explorer');
    expect(openings.description).toContain('Makruk position');
    expect(openings.robots).toBeUndefined();
  });

  it('returns dedicated guide metadata for the evergreen content pages', () => {
    const whatIs = getPublicSeoRoute(routes.whatIsMakruk, 'https://thaichess.dev');
    const howTo = getPublicSeoRoute(routes.howToPlayMakruk, 'https://thaichess.dev');
    const playOnline = getPublicSeoRoute(routes.playMakrukOnline, 'https://thaichess.dev');

    expect(whatIs.title).toContain('หมากรุกไทยคืออะไร');
    expect(whatIs.title).toContain('What Is Makruk');
    expect(howTo.title).toContain('How to Play Makruk');
    expect(howTo.title).toContain('หมากรุกไทย');
    expect(playOnline.title).toContain('เล่นหมากรุกไทยออนไลน์');
    expect(whatIs.robots).toBeUndefined();
    expect(howTo.robots).toBeUndefined();
    expect(playOnline.robots).toBeUndefined();
  });

  it('returns metadata and a snapshot for public player profiles', () => {
    const seo = getPublicSeoRoute('/player/player-123', 'https://thaichess.dev');

    expect(seo.path).toBe('/player/player-123');
    expect(seo.title).toContain('Player Profile');
    expect(seo.description).toContain('player profile');
    expect(seo.snapshot?.heading?.text).toContain('Player Profile');
    expect(seo.snapshot?.links?.some((link) => link.href === '/leaderboard')).toBe(true);
  });

  it('normalizes trailing slash guide URLs to the canonical sitemap path', () => {
    const howTo = getPublicSeoRoute('/how-to-play-makruk/', 'https://thaichess.dev');

    expect(howTo.path).toBe(routes.howToPlayMakruk);
    expect(howTo.title).toContain('How to Play Makruk');
    expect(howTo.robots).toBeUndefined();
  });

  it('returns dedicated metadata for the lessons section and its aliases', () => {
    const overview = getPublicSeoRoute(routes.lessons, 'https://thaichess.dev');
    const alias = getPublicSeoRoute(routes.coursePath, 'https://thaichess.dev');
    const lesson = getPublicSeoRoute('/lessons/rook-activity', 'https://thaichess.dev');

    expect(overview.path).toBe('/lessons');
    expect(overview.lang).toBe('th');
    expect(overview.title).toContain('บทเรียนหมากรุกไทย');
    expect(overview.snapshot?.heading?.text).toBe('บทเรียนหมากรุกไทย');
    expect(alias.path).toBe('/lessons');
    expect(lesson.path).toBe('/lessons/rook-activity');
    expect(lesson.lang).toBe('th');
    expect(lesson.title).toContain('บทเรียนหมากรุกไทย');
  });

  it('uses the published puzzle catalog for puzzle metadata', () => {
    const puzzle = SEO_PUZZLES[0];
    expect(puzzle).toBeDefined();

    const seo = getPublicSeoRoute(`/puzzle/${puzzle?.id}`, 'https://thaichess.dev', seoPuzzleSource);

    expect(seo.title).toBe(`${puzzle?.title} | ThaiChess Puzzle ${puzzle?.id}`);
    expect(seo.description).toContain(puzzle?.description ?? '');
    expect(seo.robots).toBeUndefined();
    expect(seo.image).toBe('https://thaichess.dev/og-felt-table.jpg');
  });

  it('noindexes puzzle ids that are not in the live SEO catalog', () => {
    const seo = getPublicSeoRoute('/puzzle/7001', 'https://thaichess.dev', seoPuzzleSource);

    expect(seo.robots).toBe('noindex, follow');
    expect(seo.title).toContain('Puzzle 7001');
  });

  it('does not repeat a missing puzzle id in the title', () => {
    const seo = getPublicSeoRoute('/puzzle/999999', 'https://thaichess.dev', seoPuzzleSource);

    expect(seo.title).toBe('Puzzle 999999 | ThaiChess');
    expect(seo.robots).toContain('noindex');
  });

  it('never renders NaN in the title for non-numeric puzzle ids', () => {
    const seo = getPublicSeoRoute('/puzzle/not-a-number', 'https://thaichess.dev', seoPuzzleSource);

    expect(seo.title).not.toContain('NaN');
    expect(seo.title).toContain('Page Not Found');
    expect(seo.robots).toBe('noindex, follow');
  });

  it('gives app routes dedicated descriptions', () => {
    const login = getPublicSeoRoute(routes.login, 'https://thaichess.dev');
    const donate = getPublicSeoRoute(routes.donate, 'https://thaichess.dev');
    const feedback = getPublicSeoRoute(routes.feedback, 'https://thaichess.dev');
    const game = getPublicSeoRoute('/game/abc123', 'https://thaichess.dev');

    expect(login.title).toContain('Sign In');
    expect(login.description).not.toBe('Play ThaiChess online.');
    expect(donate.title).toContain('Donate');
    expect(feedback.title).toContain('Feedback');
    expect(game.title).toContain('Live Makruk Game');
  });

  it('marks non-public app routes as noindex', () => {
    expect(getPublicSeoRoute(routes.feedback, 'https://thaichess.dev').robots).toBe('noindex, nofollow');
    expect(getPublicSeoRoute(routes.login, 'https://thaichess.dev').robots).toBe('noindex, nofollow');
    expect(getPublicSeoRoute(routes.account, 'https://thaichess.dev').robots).toBe('noindex, nofollow');
    expect(getPublicSeoRoute('/game/abc123', 'https://thaichess.dev').robots).toBe('noindex, nofollow');
    expect(getPublicSeoRoute('/analysis/abc123', 'https://thaichess.dev').robots).toBe('noindex, nofollow');
  });

  it('gives app routes dedicated titles instead of the not-found title', () => {
    for (const path of [
      routes.analysisRoot,
      '/analysis/abc123',
      routes.watch,
      '/spectate/abc123',
      routes.puzzleStreak,
      routes.puzzleRandom,
      routes.puzzleThemes,
      routes.twoFactor,
      routes.appearanceSettings,
      routes.login,
      routes.donate,
      routes.feedback,
      '/game/abc123',
    ]) {
      const seo = getPublicSeoRoute(path, 'https://thaichess.dev');
      expect(seo.title, path).not.toContain('Page Not Found');
    }
  });

  it('emits FAQ structured data as a single FAQPage object per script tag', async () => {
    render(
      createElement(
        MemoryRouter,
        { initialEntries: [routes.whatIsMakruk] },
        createElement(SeoHeadManager)
      )
    );

    await waitFor(() => {
      expect(document.head.querySelectorAll(managedStructuredDataSelector)).toHaveLength(2);
    });

    const scripts = Array.from(document.head.querySelectorAll(managedStructuredDataSelector));
    expect(scripts).toHaveLength(2);

    const payloads = scripts.map((script) => JSON.parse(script.textContent ?? '{}'));
    expect(payloads.every((payload) => !Array.isArray(payload))).toBe(true);

    const faqPayloads = payloads.filter((payload) => payload['@type'] === 'FAQPage');
    expect(faqPayloads).toHaveLength(1);
    expect(faqPayloads[0].mainEntity).toHaveLength(3);
  });

  it('replaces server structured data during hydration instead of duplicating FAQPage', async () => {
    const serverScript = document.createElement('script');
    serverScript.type = 'application/ld+json';
    serverScript.setAttribute('data-seo-server', 'true');
    serverScript.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: 'What is ThaiChess?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'ThaiChess is Makruk.',
          },
        },
      ],
    });
    document.head.appendChild(serverScript);

    render(
      createElement(
        MemoryRouter,
        { initialEntries: [routes.home] },
        createElement(SeoHeadManager)
      )
    );

    await waitFor(() => {
      expect(document.head.querySelector(serverStructuredDataSelector)).toBeNull();
      expect(document.head.querySelectorAll(managedStructuredDataSelector).length).toBeGreaterThan(0);
    });

    const scripts = Array.from(document.head.querySelectorAll(managedStructuredDataSelector));
    const faqPayloads = scripts
      .map((script) => JSON.parse(script.textContent ?? '{}'))
      .filter((payload) => payload['@type'] === 'FAQPage');

    expect(faqPayloads).toHaveLength(1);
  });

  it('includes Thai query support in the homepage SEO snapshot', () => {
    const seo = getPublicSeoRoute(routes.home, 'https://thaichess.dev');

    expect(seo.title.startsWith('หมากรุกไทย')).toBe(true);
    expect(seo.keywords).toContain('หมากรุกไทย');
    expect(seo.image).toBe('https://thaichess.dev/og-felt-table.jpg');
    expect(seo.snapshot?.heading?.text).toContain('หมากรุกไทย');
    expect(seo.snapshot?.paragraphs?.some((paragraph) => paragraph.text.includes('หมากรุกไทย'))).toBe(true);
    expect(seo.snapshot?.links?.some((link) => link.href === '/puzzles')).toBe(true);
    expect(seo.structuredData?.some((entry) => {
      return entry['@type'] === 'FAQPage'
        && Array.isArray(entry.mainEntity)
        && entry.mainEntity.some((item) => (
          typeof item === 'object'
          && item !== null
          && 'name' in item
          && item.name === 'เล่นหมากรุกไทยออนไลน์ฟรีได้ไหม?'
        ));
    })).toBe(true);
  });
});
