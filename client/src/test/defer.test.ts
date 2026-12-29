import { describe, expect, it, vi } from 'vitest';
import { scheduleOnUserIntent } from '../lib/defer';

describe('scheduleOnUserIntent', () => {
  it('runs once on the first user intent and unregisters listeners', () => {
    vi.useFakeTimers();
    const task = vi.fn();
    const cleanup = scheduleOnUserIntent(task, { allowTimeout: false });

    window.dispatchEvent(new Event('keyup'));
    window.dispatchEvent(new Event('keyup'));
    vi.runOnlyPendingTimers();

    expect(task).toHaveBeenCalledTimes(1);
    cleanup();
    vi.useRealTimers();
  });

  it('does not run after cleanup is called', () => {
    vi.useFakeTimers();
    const task = vi.fn();
    const cleanup = scheduleOnUserIntent(task, { timeoutMs: 500 });
    cleanup();
    vi.advanceTimersByTime(1000);
    window.dispatchEvent(new Event('scroll'));
    vi.runOnlyPendingTimers();

    expect(task).not.toHaveBeenCalled();
    vi.useRealTimers();
  });
});
