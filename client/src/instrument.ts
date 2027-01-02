import * as Sentry from '@sentry/react';
import { COOKIE_CONSENT_CHANGE_EVENT, hasAnalyticsConsent } from './lib/cookieConsent';

const dsn = import.meta.env.VITE_SENTRY_DSN?.trim();

function parseSampleRate(rawValue: string | undefined, fallback: number): number {
  const parsed = Number.parseFloat(rawValue ?? '');
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(0, Math.min(parsed, 1));
}

export function isSentryConfigured(): boolean {
  return Boolean(dsn);
}

let initialized = false;

function enableSentry(): void {
  if (initialized || !dsn) return;

  Sentry.init({
    dsn,
    environment: import.meta.env.VITE_SENTRY_ENVIRONMENT || import.meta.env.MODE,
    release: import.meta.env.VITE_SENTRY_RELEASE,
    integrations: [
      Sentry.browserTracingIntegration(),
      Sentry.replayIntegration({ maskAllText: true, blockAllMedia: true }),
    ],
    tracesSampleRate: parseSampleRate(
      import.meta.env.VITE_SENTRY_TRACES_SAMPLE_RATE,
      import.meta.env.PROD ? 0.1 : 1.0,
    ),
    tracePropagationTargets: ['localhost', /^\//],
    replaysSessionSampleRate: import.meta.env.PROD ? 0.1 : 1.0,
    replaysOnErrorSampleRate: 1.0,
  });
  initialized = true;
}

export function syncSentryConsent(): void {
  if (!dsn) return;

  if (hasAnalyticsConsent()) {
    enableSentry();
    return;
  }

  if (initialized) {
    void Sentry.close();
    initialized = false;
  }
}

const CONSENT_HANDLER_KEY = '__thaichessSentryConsentHandler';

if (typeof window !== 'undefined') {
  const globalWindow = window as Window & { [CONSENT_HANDLER_KEY]?: () => void };
  if (globalWindow[CONSENT_HANDLER_KEY]) {
    window.removeEventListener(COOKIE_CONSENT_CHANGE_EVENT, globalWindow[CONSENT_HANDLER_KEY]);
  }
  globalWindow[CONSENT_HANDLER_KEY] = syncSentryConsent;
  syncSentryConsent();
  window.addEventListener(COOKIE_CONSENT_CHANGE_EVENT, syncSentryConsent);
}
