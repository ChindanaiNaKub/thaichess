import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { getBaseUrl, scheduleRouteSeo } from './seoManager';
import { useCatalogVersion, useCurrentLanguage } from './i18n';

export function SeoHeadManager() {
  const location = useLocation();
  const lang = useCurrentLanguage();
  const catalogVersion = useCatalogVersion();
  const isFirstRenderRef = useRef(true);

  useEffect(() => {
    const baseUrl = getBaseUrl();
    const canonicalTag = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    const isInitialHomeRoute = isFirstRenderRef.current
      && location.pathname === '/'
      && lang === 'th'
      && document.title.length > 0
      && canonicalTag?.href === new URL('/', `${baseUrl}/`).toString();

    isFirstRenderRef.current = false;

    if (isInitialHomeRoute) {
      return;
    }

    return scheduleRouteSeo(location.pathname, baseUrl, lang);
  }, [location.pathname, lang, catalogVersion]);

  return null;
}
