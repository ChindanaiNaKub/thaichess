import { describe, expect, it } from 'vitest';
import { renderSeoHtml } from '../seoHtml';
import { getIndexablePaths, getStudySitemapPaths } from '../../../shared/seo';

const template = `<!DOCTYPE html>
<html lang="en">
  <head>
    <title>ThaiChess</title>
    <meta name="description" content="" />
    <meta name="robots" content="index, follow" />
    <meta name="keywords" content="" />
    <link rel="canonical" href="https://thaichess.dev/" />
    <meta property="og:title" content="" />
    <meta property="og:description" content="" />
    <meta property="og:type" content="website" />
    <meta property="og:url" content="https://thaichess.dev/" />
    <meta property="og:image" content="" />
    <meta name="twitter:card" content="summary" />
    <meta name="twitter:title" content="" />
    <meta name="twitter:description" content="" />
    <meta name="twitter:image" content="" />
  </head>
  <body>
    <div id="root"></div>
  </body>
</html>`;

describe('renderSeoHtml', () => {
  it('injects a crawlable snapshot for indexable routes', () => {
    const html = renderSeoHtml(template, '/what-is-makruk', 'https://thaichess.dev');

    expect(html).toContain('<div id="root"><main data-seo-snapshot="true">');
    expect(html).toContain('หมากรุกไทยคืออะไร | กติกาและที่มาของหมากรุกไทย | What Is Makruk');
    expect(html).toContain('หมากรุกไทยเป็นหมากรุกดั้งเดิมของไทย');
    expect(html).toContain('application/ld+json');
    expect(html).toContain('<meta property="og:image" content="https://thaichess.dev/og-felt-table.jpg" />');
    expect(html).toContain('<meta name="twitter:card" content="summary_large_image" />');
    expect(html).toContain('href="https://thaichess.dev/how-to-play-makruk"');
  });

  it('renders trailing-slash guide requests with canonical guide metadata', () => {
    const html = renderSeoHtml(template, '/how-to-play-makruk/', 'https://thaichess.dev');

    expect(html).toContain('<link rel="canonical" href="https://thaichess.dev/how-to-play-makruk" />');
    expect(html).toContain('วิธีเล่นหมากรุกไทย');
    expect(html).toContain('"@type":"HowTo"');
    expect(html).toContain('<div id="root"><main data-seo-snapshot="true">');
  });

  it('does not inject a snapshot for noindex routes', () => {
    const html = renderSeoHtml(template, '/login', 'https://thaichess.dev');

    expect(html).toContain('<meta name="robots" content="noindex, nofollow" />');
    expect(html).toContain('<div id="root"></div>');
    expect(html).not.toContain('data-seo-snapshot="true"');
  });

  it('marks unpublished puzzle ids as noindex', () => {
    const html = renderSeoHtml(template, '/puzzle/7001', 'https://thaichess.dev');

    expect(html).toContain('<meta name="robots" content="noindex, follow" />');
    expect(html).not.toContain('data-seo-snapshot="true"');
  });

  it('serves privacy and terms as real noindex pages instead of not-found', () => {
    const privacy = renderSeoHtml(template, '/privacy', 'https://thaichess.dev');
    const terms = renderSeoHtml(template, '/terms', 'https://thaichess.dev');

    expect(privacy).toContain('<title>Privacy Policy | ThaiChess</title>');
    expect(privacy).toContain('<meta name="robots" content="noindex, follow" />');
    expect(privacy).not.toContain('Page Not Found');
    expect(terms).toContain('<title>Terms of Service | ThaiChess</title>');
    expect(terms).not.toContain('Page Not Found');
  });

  it('renders unknown paths as a noindex not-found route', () => {
    const html = renderSeoHtml(template, '/nonexistent-page-xyz', 'https://thaichess.dev');

    expect(html).toContain('<title>Page Not Found | ThaiChess</title>');
    expect(html).toContain('<meta name="robots" content="noindex, follow" />');
    expect(html).not.toContain('data-seo-snapshot="true"');
  });

  it('renders a board snapshot with puzzle coaching copy for indexable puzzles', () => {
    const html = renderSeoHtml(template, '/puzzle/9600', 'https://thaichess.dev');

    expect(html).toContain('data-seo-board="true"');
    expect(html).toContain('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320"');
    expect(html).toContain('Side to move:');
    expect(html).toContain('Goal:');
    expect(html).toContain('Key idea:');
    expect(html).toContain('Takeaway:');
  });

  it('sets html lang and og:locale per route and strips hreflang/alternate', () => {
    const lessons = renderSeoHtml(template, '/lessons', 'https://thaichess.dev');
    expect(lessons).toContain('<html lang="th">');
    expect(lessons).toContain('<meta property="og:locale" content="th_TH" />');
    expect(lessons).toContain('บทเรียนหมากรุกไทย');
    expect(lessons).not.toContain('Study Thai chess through a structured course');

    const home = renderSeoHtml(template, '/', 'https://thaichess.dev');
    expect(home).toContain('<html lang="th">');
    expect(home).toContain('<meta property="og:locale" content="th_TH" />');
    expect(home).not.toContain('og:locale:alternate');
    expect(home).not.toContain('hreflang');
    // Home snapshot must be Thai-only (AC 4 — single bilingual page vs /th split: Thai-primary)
    expect(home).toContain('หมากรุกไทยหรือ Makruk');
    expect(home).not.toContain('Makruk, or Thai chess, is the traditional chess game of Thailand.');
    expect(home).not.toContain('Play with friends, quick matchmaking');
    expect(home).toContain('เล่นกับบอท');

    const guideThIntro = renderSeoHtml(template, '/what-is-makruk', 'https://thaichess.dev');
    expect(guideThIntro).toContain('<html lang="th">');
    expect(guideThIntro).toContain('<meta property="og:locale" content="th_TH" />');
    expect(guideThIntro).not.toContain('og:locale:alternate');
    expect(guideThIntro).not.toContain('hreflang');

    const guideTh = renderSeoHtml(template, '/how-to-play-makruk', 'https://thaichess.dev');
    expect(guideTh).toContain('<html lang="th">');
    expect(guideTh).toContain('<meta property="og:locale" content="th_TH" />');
  });

  it('renders chess-to-makruk as an indexable English guide', () => {
    const html = renderSeoHtml(template, '/chess-to-makruk', 'https://thaichess.dev');

    expect(html).not.toContain('<title>Page Not Found | ThaiChess</title>');
    expect(html).toContain('<title>Chess to Makruk: Guide for Chess Players | ThaiChess</title>');
    expect(html).toContain('<link rel="canonical" href="https://thaichess.dev/chess-to-makruk" />');
    expect(html).toContain('<meta name="robots" content="index, follow');
    expect(html).not.toContain('noindex');
    expect(html).toContain('<html lang="en">');
    expect(html).toContain('application/ld+json');
    expect(html).toContain('data-seo-snapshot="true"');
    expect(getIndexablePaths()).toContain('/chess-to-makruk');
  });

  it('can skip snapshot injection while keeping per-route head metadata', () => {
    const html = renderSeoHtml(template, '/about', 'https://thaichess.dev', undefined, { skipSnapshot: true });

    expect(html).toContain('<div id="root"></div>');
    expect(html).not.toContain('data-seo-snapshot="true"');
    expect(html).toContain('<title>About ThaiChess | Learn Makruk and the Mission Behind the Site</title>');
    expect(html).toContain('<link rel="canonical" href="https://thaichess.dev/about" />');
    expect(html).toContain('application/ld+json');
  });

  it('strips stale hreflang/alternate tags already present in the template', () => {
    const staleTemplate = template.replace('</head>', '  <link rel="alternate" hreflang="en" href="https://thaichess.dev/" />\n  <link rel="alternate" hreflang="th" href="https://thaichess.dev/" />\n  <meta property="og:locale:alternate" content="th_TH" />\n  </head>');
    const html = renderSeoHtml(staleTemplate, '/', 'https://thaichess.dev');
    expect(html).not.toContain('hreflang');
    expect(html).not.toContain('og:locale:alternate');
  });
});

describe('study SEO', () => {
  it('indexes public studies with escaped title and description', () => {
    const html = renderSeoHtml(template, '/study/study-1', 'https://thaichess.dev', {
      id: 'study-1',
      name: 'Tactics <script>alert(1)</script>',
      description: 'Learn "Makruk" & tactics <b>fast</b>',
      visibility: 'public',
    });

    expect(html).toContain('<title>Tactics &lt;script&gt;alert(1)&lt;/script&gt; • Study • ThaiChess</title>');
    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).toContain('Learn &quot;Makruk&quot; &amp; tactics &lt;b&gt;fast&lt;/b&gt;');
    expect(html).toContain('<meta name="robots" content="index, follow');
    expect(html).toContain('data-seo-snapshot="true"');
  });

  it('noindexes unlisted and private studies and excludes them from the sitemap list', () => {
    const unlisted = renderSeoHtml(template, '/study/study-2', 'https://thaichess.dev', {
      id: 'study-2',
      name: 'Unlisted Study',
      description: '',
      visibility: 'unlisted',
    });
    expect(unlisted).toContain('<meta name="robots" content="noindex, follow" />');
    expect(unlisted).not.toContain('data-seo-snapshot="true"');

    const privateHtml = renderSeoHtml(template, '/study/study-3', 'https://thaichess.dev', {
      id: 'study-3',
      name: 'Private Study',
      description: '',
      visibility: 'private',
    });
    expect(privateHtml).toContain('<meta name="robots" content="noindex, follow" />');

    const unknown = renderSeoHtml(template, '/study/unknown', 'https://thaichess.dev');
    expect(unknown).toContain('noindex, nofollow');

    expect(getIndexablePaths()).toContain('/studies');
    expect(getIndexablePaths()).toContain('/training/coordinate');
    expect(getStudySitemapPaths([{ id: 'study-1' }, { id: 'study-2' }])).toEqual([
      '/study/study-1',
      '/study/study-2',
    ]);
  });
});
