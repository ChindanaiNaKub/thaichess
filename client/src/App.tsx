import { Suspense, useEffect, useState } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import CookieConsent from './components/CookieConsent';
import PrivacyAnalytics from './components/PrivacyAnalytics';
import SiteBackdrop from './components/SiteBackdrop';
import { useTranslation } from './lib/i18n';
import { logClientPerfEvent } from './lib/perfDebug';
import { routes } from './lib/routes';
import { SeoHeadManager } from './lib/seo';
import { APP_ROUTE_ENTRIES } from './routes/appRouteEntries';
import { RouteFallback } from './routes/routeEntries';

function isAutomatedBrowser() {
  return typeof navigator !== 'undefined' && navigator.webdriver;
}

function RouteTranslationLoader() {
  const location = useLocation();
  const { lang, setLang, ensureCatalog } = useTranslation();

  useEffect(() => {
    if (location.pathname === routes.home) return;
    ensureCatalog?.();
    if (lang === 'en') {
      setLang('en');
    }
  }, [lang, location.pathname, setLang, ensureCatalog]);

  return null;
}

function ScrollToTopOnRouteChange() {
  const location = useLocation();

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return null;
}

function PerfRouteLogger() {
  const location = useLocation();

  useEffect(() => {
    logClientPerfEvent('route_change', {
      pathname: location.pathname,
      search: location.search,
    });
  }, [location.pathname, location.search]);

  return null;
}

export default function App() {
  const { t } = useTranslation();
  const [online, setOnline] = useState(() => typeof navigator === 'undefined' || navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return (
    <div className="min-h-screen bg-surface">
      <SeoHeadManager />
      <SiteBackdrop />
      {!online ? (
        <div role="status" className="sticky top-0 z-50 bg-danger px-3 py-1.5 text-center text-xs font-semibold text-white">
          {t('app.offline_banner')}
        </div>
      ) : null}
      <a href="#main-content" className="skip-to-content">
        {t('app.skip_to_content')}
      </a>
      <Suspense fallback={<RouteFallback />}>
        <RouteTranslationLoader />
        <ScrollToTopOnRouteChange />
        <PerfRouteLogger />
        <Routes>
          {APP_ROUTE_ENTRIES.map((entry) => (
            <Route key={entry.path} path={entry.path} element={entry.element} />
          ))}
        </Routes>
      </Suspense>
      {!isAutomatedBrowser() ? (
        <>
          <PrivacyAnalytics />
          <CookieConsent />
        </>
      ) : null}
    </div>
  );
}
