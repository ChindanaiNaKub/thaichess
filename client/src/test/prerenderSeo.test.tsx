// @vitest-environment node
import { Suspense, type ReactElement } from 'react';
import { describe, expect, it } from 'vitest';
import { generatePrerenderedMarkup, renderStaticRouteMarkup } from '../prerender/prerenderSeoPages';

const EXPECTED_ROUTES = [
  '/about',
  '/what-is-makruk',
  '/how-to-play-makruk',
  '/chess-to-makruk',
  '/makruk-strategy',
  '/kramnik-plays-makruk',
  '/play-makruk-online',
];

describe('generatePrerenderedMarkup', () => {
  it('renders static editorial pages without browser globals', async () => {
    expect(typeof window).toBe('undefined');

    const markupByPath = await generatePrerenderedMarkup();
    const keys = Object.keys(markupByPath);

    for (const routePath of EXPECTED_ROUTES) {
      expect(keys).toContain(routePath);
    }
    for (const skipped of ['/', '/lessons', '/login', '/terms', '/privacy']) {
      expect(keys).not.toContain(skipped);
    }

    for (const [routePath, markup] of Object.entries(markupByPath)) {
      const withoutComments = markup.replace(/<!--[\s\S]*?-->/g, '');
      const plainText = withoutComments.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

      expect(withoutComments, routePath).toContain('<h1');
      expect(withoutComments, routePath).toContain('<a href=');
      expect(plainText.length, routePath).toBeGreaterThan(200);
      expect(plainText, routePath).not.toContain('about.eyebrow');
      expect(plainText, routePath).not.toContain('about.title');
      expect(plainText, routePath).not.toContain('guide.hero_title');
      expect(plainText, routePath).not.toContain('lessons.course.');
    }

    expect(markupByPath['/about']).toContain('About ThaiChess');
    expect(markupByPath['/chess-to-makruk']).toContain('From chess to Thai chess');
    expect(markupByPath['/kramnik-plays-makruk']).toContain('Kramnik plays Makruk');
  });

  it('times out and aborts renders whose Suspense boundaries never resolve', async () => {
    function NeverReady(): ReactElement {
      throw new Promise(() => {});
    }

    const render = renderStaticRouteMarkup(
      <Suspense fallback={<p>loading</p>}>
        <NeverReady />
      </Suspense>,
      25,
    );

    await expect(render).rejects.toThrow('Timed out after 25ms');
  });
});
