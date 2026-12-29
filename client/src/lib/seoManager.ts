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

async function applyRouteSeo(pathname: string, baseUrl: string, isCancelled: () => boolean) {
  const needsPuzzles = pathname.startsWith('/puzzle/');
  const [{ getPublicSeoRoute, getSeoImageUrl, getOgLocale }, puzzleSource] = await Promise.all([
    import('@shared/seo'),
    needsPuzzles ? import('@shared/seoPuzzleSource') : Promise.resolve(undefined),
  ]);
  if (isCancelled()) return;

  const study = await fetchStudySeo(pathname);
  if (isCancelled()) return;

  const seo = getPublicSeoRoute(pathname, baseUrl, puzzleSource?.seoPuzzleSource, study);
  const canonicalUrl = new URL(seo.path, `${baseUrl}/`).toString();
  const imageUrl = seo.image ?? getSeoImageUrl(baseUrl);

  document.title = seo.title;
  upsertMeta('description', seo.description);
  upsertMeta('robots', seo.robots ?? 'index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1');
  upsertMeta('keywords', seo.keywords?.join(', ') ?? '');
  upsertMeta('og:title', seo.title, 'property');
  upsertMeta('og:description', seo.description, 'property');
  upsertMeta('og:type', seo.type ?? 'website', 'property');
  upsertMeta('og:url', canonicalUrl, 'property');
  upsertMeta('og:image', imageUrl, 'property');
  upsertMeta('og:image:alt', 'ThaiChess Makruk board', 'property');
  upsertMeta('og:site_name', 'ThaiChess', 'property');
  upsertMeta('og:locale', getOgLocale(seo.lang ?? 'th'), 'property');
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
  upsertMeta('twitter:title', seo.title, 'name');
  upsertMeta('twitter:description', seo.description, 'name');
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

export function scheduleRouteSeo(pathname: string, baseUrl: string): () => void {
  let cancelled = false;
  void applyRouteSeo(pathname, baseUrl, () => cancelled);
  return () => {
    cancelled = true;
  };
}
