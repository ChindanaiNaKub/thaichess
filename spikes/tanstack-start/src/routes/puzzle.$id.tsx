import { createFileRoute, notFound } from '@tanstack/react-router';
import { getPuzzleFn } from '@/server/functions';

export const Route = createFileRoute('/puzzle/$id')({
  ssr: true,
  loader: async ({ params }) => {
    const { puzzle } = await getPuzzleFn({ data: { id: params.id } });
    if (!puzzle) throw notFound({ data: { missingId: params.id } });
    return { puzzle };
  },
  head: ({ loaderData }) => ({
    meta: [{ title: loaderData ? `${loaderData.puzzle.title} — โจทย์หมากรุก` : 'ไม่พบโจทย์' }],
  }),
  notFoundComponent: () => <h1 data-testid="puzzle-not-found">ไม่พบโจทย์นี้ (notFoundComponent)</h1>,
  component: PuzzlePage,
});

function PuzzlePage() {
  const { puzzle } = Route.useLoaderData();
  return (
    <main>
      <h1>{puzzle.title}</h1>
      <p data-testid="puzzle-rating">เรตโจทย์ {puzzle.rating} · ฝ่าย {puzzle.sideToMove} เดิน</p>
    </main>
  );
}
