import { queryOptions } from '@tanstack/react-query';
import type { GameEntry } from './games';

export interface PublicPlayerProfile {
  id: string;
  display_name: string;
  rating: number;
  rated_games: number;
  wins: number;
  losses: number;
  draws: number;
  created_at: number;
  recent_games: GameEntry[];
}

async function fetchPlayer(id: string): Promise<PublicPlayerProfile | null> {
  const response = await fetch(`/api/players/${encodeURIComponent(id)}`);
  if (response.status === 404) {
    return null;
  }
  if (!response.ok) {
    throw new Error(`Failed to fetch player: ${response.status}`);
  }
  return response.json();
}

export function playerProfileQueryOptions(id: string) {
  return queryOptions({
    queryKey: ['player', id],
    queryFn: () => fetchPlayer(id),
    staleTime: 1000 * 60,
    retry: false,
  });
}
