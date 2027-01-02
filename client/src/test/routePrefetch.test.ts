import { afterEach, describe, expect, it, vi } from 'vitest';
import { scheduleIdlePrimaryNavPrefetch } from '../lib/routePrefetch';

function setConnection(connection: Record<string, unknown> | undefined): void {
  Object.defineProperty(navigator, 'connection', { value: connection, configurable: true });
}

describe('scheduleIdlePrimaryNavPrefetch', () => {
  const readyState = Object.getOwnPropertyDescriptor(document, 'readyState');

  afterEach(() => {
    Reflect.deleteProperty(navigator, 'connection');
    if (readyState) Object.defineProperty(document, 'readyState', readyState);
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('waits for the load event and a quiet period before scheduling prefetch', () => {
    vi.useFakeTimers();
    setConnection({ effectiveType: '4g' });
    Object.defineProperty(document, 'readyState', { value: 'interactive', configurable: true });
    const idle = vi.fn(() => 1);
    vi.stubGlobal('requestIdleCallback', idle);
    vi.stubGlobal('cancelIdleCallback', vi.fn());

    const cleanup = scheduleIdlePrimaryNavPrefetch();
    expect(idle).not.toHaveBeenCalled();

    window.dispatchEvent(new Event('load'));
    vi.advanceTimersByTime(9999);
    expect(idle).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(idle).toHaveBeenCalledTimes(1);

    cleanup();
  });

  it('skips prefetch on save-data or slow connections', () => {
    setConnection({ effectiveType: '2g' });
    const idle = vi.fn(() => 1);
    vi.stubGlobal('requestIdleCallback', idle);

    scheduleIdlePrimaryNavPrefetch();

    expect(idle).not.toHaveBeenCalled();
  });
});
