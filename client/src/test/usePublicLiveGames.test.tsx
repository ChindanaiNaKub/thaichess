import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { usePublicLiveGames } from '../hooks/usePublicLiveGames';

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  vi.restoreAllMocks();
});

describe('usePublicLiveGames', () => {
  it('loads live games from the API', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ games: [{ id: 'game-1' }] }),
    }) as unknown as typeof fetch;

    const { result } = renderHook(() => usePublicLiveGames({ status: 'live', limit: 5 }));
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.games).toEqual([{ id: 'game-1' }]);
    expect(globalThis.fetch).toHaveBeenCalledWith('/api/live-games?status=live&limit=5');
  });

  it('returns an empty list on request failures', async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new Error('offline')) as unknown as typeof fetch;

    const { result } = renderHook(() => usePublicLiveGames());
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.games).toEqual([]);
  });

  it('does not fetch when disabled', () => {
    globalThis.fetch = vi.fn() as unknown as typeof fetch;
    const { result } = renderHook(() => usePublicLiveGames({ enabled: false }));

    expect(result.current.loading).toBe(false);
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });
});
