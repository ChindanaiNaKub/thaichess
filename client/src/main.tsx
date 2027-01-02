import { StrictMode, lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import App from './App';
import ErrorBoundary from './components/ErrorBoundary';
import { attemptChunkReload, isChunkLoadError } from './lib/chunkLoadRecovery';
import { AuthProvider } from './lib/auth';
import { initializeGlobalErrorReporting, reportClientError } from './lib/errorReporting';
import { COOKIE_CONSENT_CHANGE_EVENT, hasAnalyticsConsent, type CookieConsentChoice } from './lib/cookieConsent';
import { getSentryRuntime } from './lib/sentryRuntime';
import { I18nProvider } from './lib/i18n';
import { initializeClientPerfDebug, logClientPerfEvent } from './lib/perfDebug';
import { PieceStyleProvider } from './lib/pieceStyle';
import { ToastProvider } from './lib/toast';
import { CelebrationProvider } from './lib/celebration';
import { queryClient } from './lib/queryClient';
import { registerServiceWorker } from './lib/serviceWorker';
import './index.css';

initializeGlobalErrorReporting();
initializeClientPerfDebug();
registerServiceWorker();

function loadSentryInstrument() {
  void import('./instrument');
}

function scheduleSentryInstrument() {
  const load = () => loadSentryInstrument();
  const schedule = () => {
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(load, { timeout: 2000 });
    } else {
      setTimeout(load, 1000);
    }
  };
  if (document.readyState === 'complete') {
    schedule();
  } else {
    window.addEventListener('load', schedule, { once: true });
  }
}

if (hasAnalyticsConsent()) {
  scheduleSentryInstrument();
} else {
  window.addEventListener(COOKIE_CONSENT_CHANGE_EVENT, (event) => {
    if ((event as CustomEvent<CookieConsentChoice>).detail === 'analytics') {
      loadSentryInstrument();
    }
  });
}

function handleReactRootError(
  error: unknown,
  errorInfo: { componentStack?: string | null } | undefined,
  reportToServer: boolean,
) {
  const normalized = error instanceof Error ? error : new Error(String(error));
  const componentStack = errorInfo?.componentStack ?? undefined;
  getSentryRuntime()?.captureException(normalized, {
    contexts: { react: { componentStack } },
  });
  if (reportToServer) {
    void reportClientError({
      source: 'react_root_error',
      error: normalized,
      componentStack,
    });
  }
}

window.addEventListener('vite:preloadError', (event) => {
  const payload = (event as Event & { payload?: unknown }).payload;
  const error = payload instanceof Error ? payload : new Error('Failed to preload dynamically imported module');
  if (!isChunkLoadError(error)) return;
  if (attemptChunkReload(error)) {
    event.preventDefault();
  }
});

// Dev-only: dynamic import keeps @tanstack/react-query-devtools out of production bundles.
const ReactQueryDevtools = import.meta.env.DEV
  ? lazy(() =>
    import('@tanstack/react-query-devtools').then(({ ReactQueryDevtools }) => ({
      default: ReactQueryDevtools,
    })),
  )
  : null;

function bootstrap() {
  logClientPerfEvent('bootstrap_start', {
    readyState: document.readyState,
  });

  createRoot(document.getElementById('root')!, {
    onUncaughtError: (error, errorInfo) => handleReactRootError(error, errorInfo, true),
    onCaughtError: (error, errorInfo) => handleReactRootError(error, errorInfo, false),
    onRecoverableError: (error, errorInfo) => handleReactRootError(error, errorInfo, true),
  }).render(
    <StrictMode>
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <I18nProvider>
            <AuthProvider>
              <PieceStyleProvider>
                <ToastProvider>
                  <CelebrationProvider>
                    <BrowserRouter>
                      <App />
                    </BrowserRouter>
                  </CelebrationProvider>
                </ToastProvider>
              </PieceStyleProvider>
            </AuthProvider>
          </I18nProvider>
          {ReactQueryDevtools ? (
            <Suspense fallback={null}>
              <ReactQueryDevtools initialIsOpen={false} />
            </Suspense>
          ) : null}
        </QueryClientProvider>
      </ErrorBoundary>
    </StrictMode>,
  );

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      logClientPerfEvent('bootstrap_rendered', {
        readyState: document.readyState,
      });
    });
  });

}

void bootstrap();
