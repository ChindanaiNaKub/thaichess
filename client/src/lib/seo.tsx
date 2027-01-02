import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { getBaseUrl, scheduleRouteSeo } from './seoManager';
import { useCatalogVersion, useCurrentLanguage } from './i18n';

export function SeoHeadManager() {
  const location = useLocation();
  const lang = useCurrentLanguage();
  const catalogVersion = useCatalogVersion();
  const skippedInitialHomeRef = useRef(false);
  const skippedHomeKeyRef = useRef<string | null>(null);

  useEffect(() => {
    const routeKey = `${location.pathname}\0${lang}`;

    // The server already renders canonical Thai home metadata. A later catalog
    // load only bumps catalogVersion; skip the redundant client rewrite.
    if (skippedInitialHomeRef.current && skippedHomeKeyRef.current === routeKey) {
      return;
    }

    const baseUrl = getBaseUrl();
    const canonicalTag = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    const isInitialHomeRoute = !skippedInitialHomeRef.current
      && location.pathname === '/'
      && lang === 'th'
      && document.title.length > 0
      && canonicalTag?.href === new URL('/', `${baseUrl}/`).toString();

    if (isInitialHomeRoute) {
      skippedInitialHomeRef.current = true;
      skippedHomeKeyRef.current = routeKey;
      return;
    }

    skippedHomeKeyRef.current = null;

    return scheduleRouteSeo(location.pathname, baseUrl, lang);
  }, [location.pathname, lang, catalogVersion]);

  return null;
}
