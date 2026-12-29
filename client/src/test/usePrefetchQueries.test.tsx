import { describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { usePrefetchQueries } from '../hooks/usePrefetchQueries';

describe('usePrefetchQueries', () => {
  it('prefetches each destination query', () => {
    const queryClient = new QueryClient();
    const prefetchSpy = vi.spyOn(queryClient, 'prefetchQuery').mockResolvedValue(undefined);
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    const { result } = renderHook(() => usePrefetchQueries(), { wrapper });

    result.current.prefetchGames();
    result.current.prefetchLeaderboard();
    result.current.prefetchHomeStats();
    result.current.prefetchAboutStats();
    result.current.prefetchFairPlayCases();
    result.current.prefetchFeedback();

    expect(prefetchSpy).toHaveBeenCalledTimes(6);
  });
});
