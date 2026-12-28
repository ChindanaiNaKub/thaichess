import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CampArchetypeId, CampBoutOutcome, CampStyle } from '@shared/campMode';
import type { CampBoutReport } from '@shared/campBout';
import type {
  CampNextUnlock,
  CampSpecializationId,
} from '@shared/campTraining';
import type { Move, PieceColor } from '@shared/types';
import { ensureGuestCredentials, getGuestAuthHeaders } from '../lib/socket';

export interface CampDailyBoutDto {
  currentStreak: number;
  longestStreak: number;
  lastDay: string | null;
  qualifiedToday: boolean;
  opponent: {
    botId: string;
    level: number;
    name: string;
    rating: number;
  };
}

export interface CampDto {
  id: string;
  name: string;
  archetype: CampArchetypeId;
  style: CampStyle;
  rating: number;
  level: number;
  division: number;
  wins: number;
  losses: number;
  draws: number;
  trainingPoints: number;
  specialization: CampSpecializationId | null;
  unlockedSpecializations: CampSpecializationId[];
  nextUnlock: CampNextUnlock | null;
  dailyBout: CampDailyBoutDto;
  sitePoints: number;
  createdAt: number | null;
  updatedAt: number | null;
}

export interface CampPointLedgerEntryDto {
  id: string;
  amount: number;
  reason: 'welcome' | 'daily_bout' | 'fixture_stake' | 'fixture_payout' | 'fixture_refund';
  referenceId: string | null;
  balanceAfter: number;
  createdAt: number | null;
}

export interface CampFixtureBetDto {
  id: string;
  fixtureId: string;
  stake: number;
  status: 'pending' | 'won' | 'lost' | 'push';
  payout: number;
  createdAt: number | null;
  settledAt: number | null;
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
  mode: 'sparring' | 'league' | 'daily';
  trainingGained?: number;
  report: CampBoutReport & { moves: Move[] };
  createdAt: number | null;
}

export interface CampFeaturedBoutDto extends CampBoutDto {
  campName: string;
}

export interface CampFixtureDto {
  id: string;
  slot: number;
  weekKey: string;
  division: number;
  opponentCampId: string | null;
  opponentBotId: string | null;
  opponentName: string;
  opponentLevel: number;
  opponentRating: number;
  opponentSpecialization?: CampSpecializationId | null;
  status: 'pending' | 'played';
  gameId: string | null;
  boutId: string | null;
  outcome: CampBoutOutcome | null;
  bet: CampFixtureBetDto | null;
}

export interface CampStandingDto {
  campId: string;
  name: string;
  rating: number;
  played: number;
  wins: number;
  losses: number;
  draws: number;
  points: number;
  rank: number;
}

export interface CampLeagueDto {
  weekKey: string;
  division: number;
  fixtures: CampFixtureDto[];
  standings: CampStandingDto[];
}

export interface CampStateResponse {
  camp: CampDto | null;
  opponents: HouseOpponentDto[];
  bouts: CampBoutDto[];
  league: CampLeagueDto | null;
  pointLedger: CampPointLedgerEntryDto[];
}

export interface CampProfileResponse {
  camp: CampDto;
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

export function useCampProfileQuery(campId: string) {
  return useQuery({
    queryKey: ['camp', 'profile', campId] as const,
    queryFn: () => campFetch<CampProfileResponse>(`/api/camp/profile/${encodeURIComponent(campId)}`),
    enabled: campId.length > 0,
  });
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

export function usePlayFixtureMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (fixtureId: string) => campFetch<{ bout: CampBoutDto; camp: CampDto; league: CampLeagueDto }>(
      `/api/camp/league/${encodeURIComponent(fixtureId)}/play`,
      { method: 'POST' },
    ),
    onSuccess: (data) => {
      queryClient.setQueryData<CampStateResponse>(['camp'], (previous) => {
        if (!previous) return previous;
        return {
          ...previous,
          camp: data.camp,
          league: data.league,
          bouts: [data.bout, ...previous.bouts.filter((bout) => bout.id !== data.bout.id)].slice(0, 8),
        };
      });
      void queryClient.invalidateQueries({ queryKey: ['camp'] });
    },
  });
}

export function useBackFixtureMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ fixtureId, stake }: { fixtureId: string; stake: number }) => campFetch<{
      bet: CampFixtureBetDto;
      camp: CampDto;
      pointLedger: CampPointLedgerEntryDto[];
    }>(
      `/api/camp/league/${encodeURIComponent(fixtureId)}/back`,
      {
        method: 'POST',
        body: JSON.stringify({ stake }),
      },
    ),
    onSuccess: (data) => {
      queryClient.setQueryData<CampStateResponse>(['camp'], (previous) => {
        if (!previous) return previous;
        return {
          ...previous,
          camp: data.camp,
          pointLedger: data.pointLedger,
          league: previous.league
            ? {
              ...previous.league,
              fixtures: previous.league.fixtures.map((fixture) => (
                fixture.id === data.bet.fixtureId ? { ...fixture, bet: data.bet } : fixture
              )),
            }
            : previous.league,
        };
      });
      void queryClient.invalidateQueries({ queryKey: ['camp'] });
    },
  });
}

export function useSetSpecializationMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (specialization: CampSpecializationId | null) => campFetch<{ camp: CampDto }>(
      '/api/camp/specialization',
      {
        method: 'POST',
        body: JSON.stringify({ specialization }),
      },
    ),
    onSuccess: (data) => {
      queryClient.setQueryData<CampStateResponse>(['camp'], (previous) => {
        if (!previous) return previous;
        return { ...previous, camp: data.camp };
      });
      void queryClient.invalidateQueries({ queryKey: ['camp'] });
    },
  });
}

export function useDailyBoutMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => campFetch<{ bout: CampBoutDto; camp: CampDto }>('/api/camp/daily-bout', {
      method: 'POST',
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

export function useFeaturedBoutsQuery() {
  return useQuery({
    queryKey: ['camp', 'featured'] as const,
    queryFn: () => campFetch<{ bouts: CampFeaturedBoutDto[] }>('/api/camp/featured'),
  });
}
