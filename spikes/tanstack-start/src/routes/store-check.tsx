import { createFileRoute } from '@tanstack/react-router';
import { getStoreSnapshotFn } from '@/server/functions';

export const Route = createFileRoute('/store-check')({
  loader: () => getStoreSnapshotFn(),
  component: StorePage,
});

function StorePage() {
  const data = Route.useLoaderData();
  return (
    <main>
      <h1>store snapshot</h1>
      <p data-testid="store-token">instanceToken={data.instanceToken}</p>
      <p data-testid="store-count">movesBroadcast={data.movesBroadcast}</p>
    </main>
  );
}
