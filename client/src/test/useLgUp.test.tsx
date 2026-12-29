import { describe, expect, it, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { useLgUp } from '../hooks/useLgUp';

function mockMatchMedia(initialMatches: boolean) {
  let matches = initialMatches;
  const listeners = new Set<() => void>();
  const mediaQuery = {
    get matches() { return matches; },
    addEventListener: (_event: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_event: string, listener: () => void) => listeners.delete(listener),
  };
  vi.spyOn(window, 'matchMedia').mockReturnValue(mediaQuery as never);
  return {
    setMatches(next: boolean) {
      matches = next;
      for (const listener of listeners) listener();
    },
    listenerCount: () => listeners.size,
  };
}

describe('useLgUp', () => {
  it('tracks the viewport media query and cleans up its listener', async () => {
    const media = mockMatchMedia(false);
    const { result, unmount } = renderHook(() => useLgUp());
    expect(result.current).toBe(false);

    media.setMatches(true);
    await waitFor(() => expect(result.current).toBe(true));

    unmount();
    expect(media.listenerCount()).toBe(0);
  });
});
