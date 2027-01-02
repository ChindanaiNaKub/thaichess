import * as Sentry from '@sentry/node';

type LogLevel = 'info' | 'warn' | 'error';

interface LogPayload {
  event: string;
  correlationId?: string;
  userId?: string;
  gameId?: string;
  requestId?: string;
  [key: string]: unknown;
}

const SENSITIVE_KEY_PATTERN = /(password|passwd|secret|token|authorization|cookie|api[-_]?key|session)/i;
const REDACTED = '[REDACTED]';

function redact(value: unknown, depth = 0): unknown {
  if (depth > 4 || value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((entry) => redact(entry, depth + 1));

  const result: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
    result[key] = SENSITIVE_KEY_PATTERN.test(key) ? REDACTED : redact(entry, depth + 1);
  }
  return result;
}

function write(level: LogLevel, payload: LogPayload) {
  const redacted = redact({
    ts: new Date().toISOString(),
    level,
    ...payload,
  }) as Record<string, unknown>;
  const line = JSON.stringify(redacted);

  if (Sentry.isInitialized()) {
    const { event, ts: _ts, level: _level, ...rawAttributes } = redacted;
    const attributes = Object.fromEntries(
      Object.entries(rawAttributes).map(([key, value]) => [
        key,
        value !== null && typeof value === 'object' ? JSON.stringify(value) : value,
      ]),
    );
    Sentry.logger[level](String(event), attributes);
  }

  if (level === 'error') {
    console.error(line);
    return;
  }

  if (level === 'warn') {
    console.warn(line);
    return;
  }

  console.log(line);
}

export function logInfo(event: string, details: Record<string, unknown> = {}) {
  write('info', { event, ...details });
}

export function logWarn(event: string, details: Record<string, unknown> = {}) {
  write('warn', { event, ...details });
}

export function logError(event: string, error: unknown, details: Record<string, unknown> = {}) {
  const normalized = error instanceof Error
    ? {
      message: error.message,
      stack: error.stack,
      name: error.name,
    }
    : {
      message: String(error),
    };

  write('error', {
    event,
    error: normalized,
    ...details,
  });
}
