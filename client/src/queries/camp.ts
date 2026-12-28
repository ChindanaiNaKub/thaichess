import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CampArchetypeId, CampBoutOutcome, CampStyle } from '@shared/campMode';
import type { CampBoutReport } from '@shared/campBout';
import type { Move, PieceColor } from '@shared/types';
import { ensureGuestCredentials, getGuestAuthHeaders } from '../lib/socket';

export interface CampDto {
  id: string;
  name: string;
  archetype: CampArchetypeId;
  style: CampStyle;
  rating: number;
  level: number;
  wins: number;
  losses: number;
  draws: number;
  createdAt: number | null;
  updatedAt: number | null;
}

export interface HouseOpponentDto {
  botId: string;
  level: number;
  name: string;
  rating: number;
  label: string;
}

export interface CampBoutDto {
  id: string;
  gameId: string;
  opponentBotId: string;
  opponentName: string;
  opponentLevel: number;
  opponentRating: number;
  campSide: PieceColor;
  outcome: CampBoutOutcome;
  ratingBefore: number;
  ratingAfter: number;
  report: CampBoutReport & { moves: Move[] };
  createdAt: number | null;
}

export interface CampStateResponse {
  camp: CampDto | null;
  opponents: HouseOpponentDto[];
  bouts: CampBoutDto[];
}

export interface CampProfileInput {
  name: string;
  archetype: CampArchetypeId;
  aggression: number;
  caution: number;
  trickiness: number;
}

async function campFetch<T>(input: string, init?: RequestInit): Promise<T> {
  await ensureGuestCredentials().catch(() => null);
  const response = await fetch(input, {
    credentials: 'include',
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...getGuestAuthHeaders(),
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    let message = 'Request failed';
    try {
      const body = await response.json() as { error?: string };
      if (body.error) message = body.error;
    } catch {
      // keep generic message
    }
    throw new Error(message);
  }

  return await response.json() as T;
}

export function campQueryOptions() {
  return {
    queryKey: ['camp'] as const,
    queryFn: () => campFetch<CampStateResponse>('/api/camp'),
  };
}

export function useCampQuery() {
  return useQuery(campQueryOptions());
}

export function useSaveCampMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (profile: CampProfileInput) => campFetch<{ camp: CampDto; bouts: CampBoutDto[] }>('/api/camp', {
      method: 'POST',
      body: JSON.stringify(profile),
    }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['camp'] });
    },
  });
}

export function useCampBoutMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (opponentLevel: number) => campFetch<{ bout: CampBoutDto; camp: CampDto }>('/api/camp/bout', {
      method: 'POST',
      body: JSON.stringify({ opponentLevel }),
    }),
    onSuccess: (data) => {
      queryClient.setQueryData<CampStateResponse>(['camp'], (previous) => {
        if (!previous) return previous;
        return {
          ...previous,
          camp: data.camp,
          bouts: [data.bout, ...previous.bouts.filter((bout) => bout.id !== data.bout.id)].slice(0, 8),
        };
      });
      void queryClient.invalidateQueries({ queryKey: ['camp'] });
    },
  });
}
