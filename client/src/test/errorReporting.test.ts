import { afterEach, describe, expect, it, vi } from 'vitest';
import { reportClientError } from '../lib/errorReporting';

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  vi.restoreAllMocks();
});

describe('reportClientError', () => {
  it('posts client error details', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await reportClientError({ source: 'window_error', error: new Error('first failure') });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/client-errors');
    expect(init.method).toBe('POST');
    expect(JSON.parse(String(init.body))).toMatchObject({
      source: 'window_error',
      message: 'first failure',
    });
  });

  it('deduplicates identical errors reported more than once', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    const error = new Error('duplicate failure');

    await reportClientError({ source: 'window_error', error });
    await reportClientError({ source: 'window_error', error });

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
