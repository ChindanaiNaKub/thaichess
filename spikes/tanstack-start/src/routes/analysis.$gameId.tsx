import { createFileRoute } from '@tanstack/react-router';
import { getGamesFn } from '@/server/functions';

export const Route = createFileRoute('/analysis/$gameId')({
  ssr: 'data-only',
  loader: async ({ params }) => {
    const result = await getGamesFn({ data: { page: 1, filter: 'all' } });
    return { gameId: params.gameId, seedRows: result.games.length };
  },
  pendingComponent: () => <div data-testid="analysis-pending">กำลังโหลดข้อมูลวิเคราะห์…</div>,
  component: AnalysisPage,
});

function AnalysisPage() {
  const data = Route.useLoaderData();
  // Simulates browser-only canvas / fairy-stockfish WASM / localStorage guest settings.
  if (typeof window === 'undefined') {
    throw new Error('Analysis board must never touch server DOM');
  }
  return (
    <main>
      <h1>วิเคราะห์เกม {data.gameId}</h1>
      <canvas data-testid="analysis-canvas" width={480} height={480} />
    </main>
  );
}
