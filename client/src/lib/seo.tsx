import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { getBaseUrl, scheduleRouteSeo } from './seoManager';

export function SeoHeadManager() {
  const location = useLocation();
  const isFirstRenderRef = useRef(true);

  useEffect(() => {
    const baseUrl = getBaseUrl();
    const canonicalTag = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    const isInitialHomeRoute = isFirstRenderRef.current
      && location.pathname === '/'
      && document.title.length > 0
      && canonicalTag?.href === new URL('/', `${baseUrl}/`).toString();

    isFirstRenderRef.current = false;

    if (isInitialHomeRoute) {
      return;
    }

    return scheduleRouteSeo(location.pathname, baseUrl);
  }, [location.pathname]);

  return null;
}
