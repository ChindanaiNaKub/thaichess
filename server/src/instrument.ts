import * as Sentry from '@sentry/node';

const dsn = process.env.SENTRY_DSN?.trim();

function parseSampleRate(rawValue: string | undefined, fallback: number): number {
  const parsed = Number.parseFloat(rawValue ?? '');
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(0, Math.min(parsed, 1));
}

Sentry.init({
  dsn,
  enabled: Boolean(dsn),
  environment: process.env.SENTRY_ENVIRONMENT || process.env.NODE_ENV || 'development',
  release: process.env.SENTRY_RELEASE,
  tracesSampleRate: parseSampleRate(
    process.env.SENTRY_TRACES_SAMPLE_RATE,
    process.env.NODE_ENV === 'production' ? 0.1 : 1.0,
  ),
});
