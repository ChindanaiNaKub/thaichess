import { queryOptions } from '@tanstack/react-query';
import { getGamesFn } from '@/server/functions';

export type GamesSearch = {
  page: number;
  filter: 'all' | 'rated' | 'casual';
};

export function gamesQueryOptions(search: GamesSearch) {
  return queryOptions({
    queryKey: ['games', search.page, search.filter] as const,
    queryFn: () => getGamesFn({ data: search }),
    staleTime: 30_000,
  });
}
