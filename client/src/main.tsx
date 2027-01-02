import './instrument';
import { StrictMode, lazy, Suspense } from 'react';
import * as Sentry from '@sentry/react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import App from './App';
import ErrorBoundary from './components/ErrorBoundary';
import { attemptChunkReload, isChunkLoadError } from './lib/chunkLoadRecovery';
import { AuthProvider } from './lib/auth';
import { initializeGlobalErrorReporting } from './lib/errorReporting';
import { I18nProvider } from './lib/i18n';
import { preloadDetectedTranslations } from './lib/i18nRuntime';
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

void preloadDetectedTranslations().catch(() => {
  // Keep the app bootable even if a non-default catalog fails to load.
});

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
    onUncaughtError: Sentry.reactErrorHandler(),
    onCaughtError: Sentry.reactErrorHandler(),
    onRecoverableError: Sentry.reactErrorHandler(),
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
