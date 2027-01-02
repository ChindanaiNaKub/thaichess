import { createFileRoute, Link, redirect, stripSearchParams } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { gamesQueryOptions } from '@/queries/games';

// .catch() recovers malformed query values into defaults so they never throw an HTTP 500.
export const gamesSearchSchema = z.object({
  page: z.coerce.number().int().min(1).default(1).catch(1),
  filter: z.enum(['all', 'rated', 'casual']).default('all').catch('all'),
});

export type DatabaseSearch = z.infer<typeof gamesSearchSchema>;

export const Route = createFileRoute('/database')({
  validateSearch: gamesSearchSchema,
  // Strip default values from URLs so `/database` stays canonical instead of 307ing to `?page=1&filter=all`.
  search: {
    middlewares: [stripSearchParams({ page: 1, filter: 'all' })],
  },
  loaderDeps: ({ search }) => ({ page: search.page, filter: search.filter }),
  beforeLoad: ({ search }) => {
    // Non-looping canonicalization: shallow highest page=0 once (condition false at page 1).
    if (search.filter === 'casual' && search.page > 1) {
      throw redirect({ to: '/database', search: { page: 1, filter: 'casual' }, statusCode: 301 });
    }
  },
  loader: ({ context: { queryClient }, deps }) => {
    return queryClient.ensureQueryData(gamesQueryOptions(deps));
  },
  head: ({ loaderData }) => ({
    meta: [{ title: `ฐานข้อมูลเกม หน้า ${loaderData?.page ?? 1} — ThaiChess` }],
  }),
  component: DatabaseResults,
});

function DatabaseResults() {
  const search = Route.useSearch();
  const { data } = useSuspenseQuery(gamesQueryOptions(search));

  return (
    <main>
      <h1>ฐานข้อมูลเกม</h1>
      <p data-testid="search-summary">
        filter={data.filter}; page={data.page}; source={data.sourceLabel}
      </p>
      <ul data-testid="games-list">
        {data.games.map((game) => (
          <li key={game.id}>
            {game.players} ({game.timeControl})
          </li>
        ))}
      </ul>
      <Link to="/database" search={{ filter: 'rated', page: 1 }}>
        เฉพาะเกมเรตติ้ง
      </Link>
    </main>
  );
}
