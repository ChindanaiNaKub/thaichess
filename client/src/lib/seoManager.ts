import { translate, type Language } from './i18nRuntime';

const META_KEY = 'data-seo-managed';
const STRUCTURED_DATA_SELECTOR = 'script[type="application/ld+json"][data-seo-managed="true"], script[type="application/ld+json"][data-seo-server="true"]';

export function getBaseUrl(): string {
  if (typeof window !== 'undefined' && window.location.origin) {
    return window.location.origin;
  }

  return 'https://thaichess.dev';
}

function upsertMeta(name: string, content: string, attribute: 'name' | 'property' = 'name') {
  const selector = `meta[${attribute}="${name}"][${META_KEY}="true"]`;
  let tag = document.head.querySelector(selector) as HTMLMetaElement | null;

  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attribute, name);
    tag.setAttribute(META_KEY, 'true');
    document.head.appendChild(tag);
  }

  tag.content = content;
}

function upsertLink(rel: string, href: string) {
  const selector = `link[rel="${rel}"][${META_KEY}="true"]`;
  let tag = document.head.querySelector(selector) as HTMLLinkElement | null;

  if (!tag) {
    tag = document.createElement('link');
    tag.rel = rel;
    tag.setAttribute(META_KEY, 'true');
    document.head.appendChild(tag);
  }

  tag.href = href;
}

function upsertStructuredData(entries: Record<string, unknown>[]) {
  const existing = Array.from(document.head.querySelectorAll(STRUCTURED_DATA_SELECTOR));

  for (const node of existing) {
    node.remove();
  }

  for (const entry of entries) {
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.setAttribute(META_KEY, 'true');
    script.textContent = JSON.stringify(entry);
    document.head.appendChild(script);
  }
}

interface StudySeoData {
  id: string;
  name: string;
  description: string;
  visibility: 'public' | 'unlisted' | 'private';
}

async function fetchStudySeo(pathname: string): Promise<StudySeoData | undefined> {
  const match = pathname.match(/^\/study\/([^/]+)/);
  if (!match) return undefined;
  try {
    const response = await fetch(`/api/studies/${encodeURIComponent(match[1])}`);
    if (!response.ok) return undefined;
    const data = await response.json() as {
      id?: string;
      name?: string;
      description?: string;
      visibility?: 'public' | 'unlisted' | 'private';
    };
    if (data.id && data.name && data.visibility && data.visibility !== 'private') {
      return {
        id: data.id,
        name: data.name,
        description: data.description ?? '',
        visibility: data.visibility,
      };
    }
  } catch {
    return undefined;
  }
  return undefined;
}

const SEO_ROUTE_PATTERNS: Array<[RegExp, string]> = [
  [/^\/study\/[^/]+\/edit(?:\/|$)/, 'study_edit'],
  [/^\/study\/[^/]+\/[^/]+\/practice\/?$/, 'study_practice'],
  [/^\/study(?:\/|$)/, 'study'],
  [/^\/lessons\/[^/]+$/, 'lesson'],
  [/^\/course\/[^/]+$/, 'lesson'],
  [/^\/learn\/[^/]+$/, 'lesson'],
  [/^\/(?:lessons|course|course-path|learn)\/?$/, 'lessons'],
  [/^\/puzzles\/streak\/?$/, 'puzzle_streak'],
  [/^\/puzzles\/daily\/?$/, 'daily_puzzle'],
  [/^\/(?:puzzles(?:\/(?:random|themes))?)\/?$/, 'puzzles'],
  [/^\/puzzle\/[^/]+$/, 'puzzle'],
  [/^\/training\/coordinate\/?$/, 'coordinate_training'],
  [/^\/player\/[^/]+$/, 'player'],
  [/^\/spectate\/[^/]+$/, 'spectate'],
  [/^\/game\/[^/]+$/, 'game'],
  [/^\/analysis(?:\/[^/]+)?\/?$/, 'analysis'],
  [/^\/(?:quick-play|play)\/?$/, 'quick_play'],
  [/^\/about\/?$/, 'about'],
  [/^\/games\/?$/, 'games'],
  [/^\/leaderboard\/?$/, 'leaderboard'],
  [/^\/database\/?$/, 'database'],
  [/^\/openings\/?$/, 'openings'],
  [/^\/what-is-makruk\/?$/, 'what_is_makruk'],
  [/^\/how-to-play-makruk\/?$/, 'how_to_play_makruk'],
  [/^\/play-makruk-online\/?$/, 'play_makruk_online'],
  [/^\/makruk-strategy\/?$/, 'makruk_strategy'],
  [/^\/chess-to-makruk\/?$/, 'chess_to_makruk'],
  [/^\/kramnik-plays-makruk\/?$/, 'kramnik_makruk'],
  [/^\/bot\/?$/, 'bot'],
  [/^\/local\/?$/, 'local'],
  [/^\/watch\/?$/, 'watch'],
  [/^\/studies\/?$/, 'studies'],
  [/^\/2fa\/?$/, 'two_factor'],
  [/^\/settings\/board-pieces\/?$/, 'appearance'],
  [/^\/privacy\/?$/, 'privacy'],
  [/^\/terms\/?$/, 'terms'],
  [/^\/fair-play\/?$/, 'fair_play'],
  [/^\/feedback\/?$/, 'feedback'],
  [/^\/donate\/?$/, 'donate'],
  [/^\/login\/?$/, 'login'],
  [/^\/account\/?$/, 'account'],
  [/^\/$/, 'home'],
];

function getSeoRouteKey(pathname: string): string {
  const cleanPath = pathname.split('?')[0].split('#')[0] || '/';
  for (const [pattern, key] of SEO_ROUTE_PATTERNS) {
    if (pattern.test(cleanPath)) return key;
  }
  return 'not_found';
}

function localizeSeoTitleAndDescription(
  title: string,
  description: string,
  pathname: string,
  lang: Language,
): { title: string; description: string } {
  if (title === 'Page Not Found | ThaiChess') {
    return { title, description };
  }
  const key = getSeoRouteKey(pathname);
  const titleKey = `seo.title.${key}`;
  const descriptionKey = `seo.description.${key}`;
  const titleVars: Record<string, string> = {};
  const descriptionVars: Record<string, string> = {};

  if (key === 'puzzle') {
    const titleMatch = title.match(/^(.*) \| ThaiChess Puzzle (\d+)$/);
    if (titleMatch) {
      titleVars.title = titleMatch[1];
      titleVars.id = titleMatch[2];
    }
    const descriptionMatch = description.match(/^(.*) Practice this ThaiChess puzzle online and improve your Makruk calculation\.$/);
    if (descriptionMatch) {
      descriptionVars.description = descriptionMatch[1];
    }
    if (!titleVars.title) {
      return { title, description };
    }
  }

  const translatedTitle = translate(titleKey, titleVars, lang);
  const translatedDescription = translate(descriptionKey, descriptionVars, lang);
  return {
    title: translatedTitle === titleKey ? title : translatedTitle,
    description: translatedDescription === descriptionKey ? description : translatedDescription,
  };
}

async function applyRouteSeo(pathname: string, baseUrl: string, lang: Language, isCancelled: () => boolean) {
  const needsPuzzles = pathname.startsWith('/puzzle/');
  const [{ getPublicSeoRoute, getSeoImageUrl, getOgLocale }, puzzleSource] = await Promise.all([
    import('@shared/seo'),
    needsPuzzles ? import('@shared/seoPuzzleSource') : Promise.resolve(undefined),
  ]);
  if (isCancelled()) return;

  const study = await fetchStudySeo(pathname);
  if (isCancelled()) return;

  const seo = getPublicSeoRoute(pathname, baseUrl, puzzleSource?.seoPuzzleSource, study);
  const localized = localizeSeoTitleAndDescription(seo.title, seo.description, pathname, lang);
  const canonicalUrl = new URL(seo.path, `${baseUrl}/`).toString();
  const imageUrl = seo.image ?? getSeoImageUrl(baseUrl);

  document.documentElement.lang = lang;
  document.title = localized.title;
  upsertMeta('description', localized.description);
  upsertMeta('robots', seo.robots ?? 'index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1');
  upsertMeta('keywords', seo.keywords?.join(', ') ?? '');
  upsertMeta('og:title', localized.title, 'property');
  upsertMeta('og:description', localized.description, 'property');
  upsertMeta('og:type', seo.type ?? 'website', 'property');
  upsertMeta('og:url', canonicalUrl, 'property');
  upsertMeta('og:image', imageUrl, 'property');
  upsertMeta('og:image:alt', 'ThaiChess Makruk board', 'property');
  upsertMeta('og:site_name', 'ThaiChess', 'property');
  upsertMeta('og:locale', getOgLocale(lang), 'property');
  // og:locale:alternate is intentionally not emitted — the site serves one
  // language per URL, so hreflang/alternate would be invalid if both values
  // pointed at the same canonical.
  for (const stale of document.head.querySelectorAll('meta[property="og:locale:alternate"]')) {
    stale.remove();
  }
  for (const stale of document.head.querySelectorAll('link[rel="alternate"][hreflang]')) {
    stale.remove();
  }
  upsertMeta('twitter:card', 'summary_large_image', 'name');
  upsertMeta('twitter:title', localized.title, 'name');
  upsertMeta('twitter:description', localized.description, 'name');
  upsertMeta('twitter:image', imageUrl, 'name');
  upsertLink('canonical', canonicalUrl);

  if (seo.structuredData?.length) {
    upsertStructuredData(seo.structuredData);
    return;
  }

  const existing = Array.from(document.head.querySelectorAll(STRUCTURED_DATA_SELECTOR));
  for (const node of existing) {
    node.remove();
  }
}

export function scheduleRouteSeo(pathname: string, baseUrl: string, lang: Language = 'th'): () => void {
  let cancelled = false;
  void applyRouteSeo(pathname, baseUrl, lang, () => cancelled);
  return () => {
    cancelled = true;
  };
}
