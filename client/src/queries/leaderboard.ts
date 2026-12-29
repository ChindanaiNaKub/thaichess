import { queryOptions } from '@tanstack/react-query';
import type { TimePace } from '@shared/timePace';

import type { LeaderboardEntry } from '@shared/contracts';

export type { LeaderboardEntry };

export interface LeaderboardResponse {
  players: LeaderboardEntry[];
  total: number;
  page: number;
  limit: number;
  active_players: LeaderboardEntry[];
}

async function fetchLeaderboard(limit: number, page: number, pace: TimePace | null): Promise<LeaderboardResponse> {
  const paceQuery = pace ? `&pace=${pace}` : '';
  const response = await fetch(`/api/leaderboard?limit=${limit}&page=${page}${paceQuery}`);

  if (!response.ok) {
    throw new Error(`Failed to fetch leaderboard: ${response.status}`);
  }

  return response.json();
}

export function leaderboardQueryOptions(limit: number = 50, page: number = 0, pace: TimePace | null = null) {
  return queryOptions({
    queryKey: ['leaderboard', { limit, page, pace }],
    queryFn: () => fetchLeaderboard(limit, page, pace),
    // Leaderboard changes less frequently, cache for 2 minutes
    staleTime: 1000 * 60 * 2,
    // Keep data for 10 minutes even when not in use
    gcTime: 1000 * 60 * 10,
  });
}
