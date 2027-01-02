type SentryModule = typeof import('@sentry/react');

let sentryRuntime: SentryModule | null = null;

export function setSentryRuntime(runtime: SentryModule | null): void {
  sentryRuntime = runtime;
}

export function getSentryRuntime(): SentryModule | null {
  return sentryRuntime;
}
