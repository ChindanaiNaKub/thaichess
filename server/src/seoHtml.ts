import { getOgLocale, getPublicSeoRoute, getSeoImageUrl, type SeoRouteData, type SeoSnapshotBoard, type SeoSnapshotLink, type SeoStudyData, type SeoTextBlock } from '../../shared/seo';
import { seoPuzzleSource } from '../../shared/seoPuzzleSource';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function upsertHeadTag(html: string, pattern: RegExp, replacement: string): string {
  if (pattern.test(html)) {
    return html.replace(pattern, replacement);
  }

  return html.replace('</head>', `  ${replacement}\n  </head>`);
}

function renderLangAttribute(lang?: string): string {
  return lang ? ` lang="${escapeHtml(lang)}"` : '';
}

function renderTextBlock(tagName: string, block: SeoTextBlock): string {
  return `<${tagName}${renderLangAttribute(block.lang)}>${escapeHtml(block.text)}</${tagName}>`;
}

function renderLink(link: SeoSnapshotLink, baseUrl: string): string {
  const href = new URL(link.href, `${baseUrl}/`).toString();
  return `<li><a href="${escapeHtml(href)}"${renderLangAttribute(link.lang)}>${escapeHtml(link.label)}</a></li>`;
}

function renderSnapshotBoardHtml(board: SeoSnapshotBoard): string {
  const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  const cell = 40;
  const pieceBySquare = new Map(board.pieces.map((piece) => [piece.square, piece]));
  const cells: string[] = [];

  for (let rank = 8; rank >= 1; rank -= 1) {
    for (const [fileIndex, file] of files.entries()) {
      const x = fileIndex * cell;
      const y = (8 - rank) * cell;
      const dark = (rank + fileIndex) % 2 === 0;
      cells.push(`<rect x="${x}" y="${y}" width="${cell}" height="${cell}" fill="${dark ? '#8f6b4f' : '#e9dcc3'}"/>`);
      const piece = pieceBySquare.get(`${file}${rank}`);
      if (piece) {
        cells.push(
          `<text x="${x + cell / 2}" y="${y + cell / 2}" text-anchor="middle" dominant-baseline="central" font-size="26" fill="${piece.side === 'white' ? '#1d1612' : '#0d0a08'}">${escapeHtml(piece.glyph)}</text>`
        );
      }
    }
  }

  return [
    '<figure data-seo-board="true">',
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320" width="320" height="320" role="img" aria-label="Makruk puzzle board, ${escapeHtml(board.sideToMove)} to move">${cells.join('')}</svg>`,
    '</figure>',
  ].join('');
}

function renderSnapshotHtml(seo: SeoRouteData, baseUrl: string, pageLang: 'en' | 'th'): string {
  const fallbackLang = pageLang;
  const heading = seo.snapshot?.heading ?? { text: seo.title, lang: fallbackLang };
  const paragraphs = seo.snapshot?.paragraphs?.length ? seo.snapshot.paragraphs : [{ text: seo.description, lang: fallbackLang }];
  const kickerHtml = seo.snapshot?.kicker ? `      ${renderTextBlock('p', seo.snapshot.kicker)}\n` : '';
  const paragraphsHtml = paragraphs.map((paragraph) => `      ${renderTextBlock('p', paragraph)}`).join('\n');
  const bulletsHtml = seo.snapshot?.bullets?.length
    ? `\n      <ul>\n${seo.snapshot.bullets.map((bullet) => `        <li${renderLangAttribute(bullet.lang)}>${escapeHtml(bullet.text)}</li>`).join('\n')}\n      </ul>`
    : '';
  const boardHtml = seo.snapshot?.board
    ? `\n      ${renderSnapshotBoardHtml(seo.snapshot.board)}`
    : '';
  const linksHtml = seo.snapshot?.links?.length
    ? `\n      <nav aria-label="SEO links">\n        <ul>\n${seo.snapshot.links.map((link) => `          ${renderLink(link, baseUrl)}`).join('\n')}\n        </ul>\n      </nav>`
    : '';

  return [
    '<main data-seo-snapshot="true">',
    '  <article>',
    kickerHtml.trimEnd(),
    `      ${renderTextBlock('h1', heading)}`,
    paragraphsHtml,
    bulletsHtml,
    boardHtml,
    linksHtml,
    '  </article>',
    '</main>',
  ].filter(Boolean).join('\n');
}

export function renderSeoHtml(
  template: string,
  pathname: string,
  baseUrl: string,
  study?: SeoStudyData,
  options?: { skipSnapshot?: boolean },
): string {
  const seo = getPublicSeoRoute(pathname, baseUrl, seoPuzzleSource, study);
  const canonicalUrl = new URL(seo.path, `${baseUrl}/`).toString();
  const imageUrl = seo.image ?? getSeoImageUrl(baseUrl);
  const robots = seo.robots ?? 'index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1';
  const keywords = seo.keywords?.join(', ');
  // The page is served in a single language per URL (Thai-primary site), so
  // <html lang> and og:locale must match the dominant content language and no
  // hreflang/og:locale:alternate tags are emitted.
  const pageLang = seo.lang ?? 'th';
  const structuredData = seo.structuredData?.length
    ? JSON.stringify(seo.structuredData.length === 1 ? seo.structuredData[0] : seo.structuredData).replace(/</g, '\\u003c')
    : null;

  let html = template;
  html = /<html[^>]*\blang="[^"]*"[^>]*>/i.test(html)
    ? html.replace(/<html[^>]*\blang="[^"]*"[^>]*>/i, `<html lang="${pageLang}">`)
    : html.replace(/<html(\s*>)/i, `<html lang="${pageLang}"$1`);
  html = html.replace(/<title>.*?<\/title>/s, `<title>${escapeHtml(seo.title)}</title>`);
  html = upsertHeadTag(html, /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i, `<meta name="description" content="${escapeHtml(seo.description)}" />`);
  html = upsertHeadTag(html, /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i, `<meta name="robots" content="${escapeHtml(robots)}" />`);
  html = upsertHeadTag(html, /<meta\s+name="keywords"\s+content="[^"]*"\s*\/?>/i, `<meta name="keywords" content="${escapeHtml(keywords ?? '')}" />`);
  html = upsertHeadTag(html, /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i, `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`);
  html = upsertHeadTag(html, /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:title" content="${escapeHtml(seo.title)}" />`);
  html = upsertHeadTag(html, /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:description" content="${escapeHtml(seo.description)}" />`);
  html = upsertHeadTag(html, /<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:type" content="${escapeHtml(seo.type ?? 'website')}" />`);
  html = upsertHeadTag(html, /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`);
  html = upsertHeadTag(html, /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:image" content="${escapeHtml(imageUrl)}" />`);
  html = upsertHeadTag(html, /<meta\s+property="og:image:alt"\s+content="[^"]*"\s*\/?>/i, '<meta property="og:image:alt" content="ThaiChess Makruk board" />');
  html = upsertHeadTag(html, /<meta\s+property="og:site_name"\s+content="[^"]*"\s*\/?>/i, '<meta property="og:site_name" content="ThaiChess" />');
  html = upsertHeadTag(html, /<meta\s+property="og:locale"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:locale" content="${getOgLocale(pageLang)}" />`);
  html = html.replace(/\s*<meta\s+property="og:locale:alternate"[^>]*\/?>\s*/gi, '');
  html = upsertHeadTag(html, /<meta\s+name="twitter:card"\s+content="[^"]*"\s*\/?>/i, '<meta name="twitter:card" content="summary_large_image" />');
  html = upsertHeadTag(html, /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i, `<meta name="twitter:title" content="${escapeHtml(seo.title)}" />`);
  html = upsertHeadTag(html, /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i, `<meta name="twitter:description" content="${escapeHtml(seo.description)}" />`);
  html = upsertHeadTag(html, /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i, `<meta name="twitter:image" content="${escapeHtml(imageUrl)}" />`);

  // Single language per URL: strip stale hreflang links instead of emitting
  // alternates that point every language at the same address. Order-agnostic:
  // allow rel and hreflang in any order.
  html = html.replace(/\s*<link(?=[^>]*\brel="alternate")(?=[^>]*\bhreflang="[^"]*")[^>]*\/?>\s*/gi, '');

  html = html.replace(/\s*<script[^>]*data-seo-server="true"[^>]*>.*?<\/script>/gs, '');
  if (structuredData) {
    html = html.replace('</head>', `  <script type="application/ld+json" data-seo-server="true">${structuredData}</script>\n  </head>`);
  }

  if (!seo.robots?.includes('noindex') && !options?.skipSnapshot) {
    html = html.replace(/<div id="root"><\/div>/i, `<div id="root">${renderSnapshotHtml(seo, baseUrl, pageLang)}</div>`);
  }

  return html;
}
