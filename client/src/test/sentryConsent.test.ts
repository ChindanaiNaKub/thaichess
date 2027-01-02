import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const sentryInit = vi.hoisted(() => vi.fn());
const sentryClose = vi.hoisted(() => vi.fn(() => Promise.resolve(true)));

vi.mock('@sentry/react', () => ({
  init: sentryInit,
  close: sentryClose,
  browserTracingIntegration: vi.fn(() => ({ name: 'BrowserTracing' })),
  replayIntegration: vi.fn(() => ({ name: 'Replay' })),
}));

import { COOKIE_CONSENT_KEY, setCookieConsent } from '../lib/cookieConsent';

async function loadInstrument() {
  vi.resetModules();
  return import('../instrument');
}

describe('Sentry consent gating', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_SENTRY_DSN', 'https://test@example.ingest.sentry.io/1');
    localStorage.removeItem(COOKIE_CONSENT_KEY);
    sentryInit.mockClear();
    sentryClose.mockClear();
  });

  afterEach(() => {
    localStorage.removeItem(COOKIE_CONSENT_KEY);
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('does not initialize without consent', async () => {
    setCookieConsent('essential');
    await loadInstrument();
    expect(sentryInit).not.toHaveBeenCalled();
  });

  it('initializes after analytics consent and closes on withdrawal', async () => {
    await loadInstrument();
    setCookieConsent('analytics');
    expect(sentryInit).toHaveBeenCalledTimes(1);
    expect(sentryInit).toHaveBeenCalledWith(expect.objectContaining({
      dsn: 'https://test@example.ingest.sentry.io/1',
    }));

    setCookieConsent('essential');
    expect(sentryClose).toHaveBeenCalledTimes(1);
  });

  it('initializes immediately when consent was already stored', async () => {
    setCookieConsent('analytics');
    sentryInit.mockClear();
    await loadInstrument();
    expect(sentryInit).toHaveBeenCalledTimes(1);
  });
});
