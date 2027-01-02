import { Await, createFileRoute } from '@tanstack/react-router';
import { Suspense } from 'react';
import { getHomeFn, getSlowActivityFn } from '@/server/functions';

export const Route = createFileRoute('/')({
  // ssr: true (Start default). Explicit for clarity.
  ssr: true,
  head: () => ({
    meta: [
      { title: 'หมากรุกไทยออนไลน์ — ThaiChess' },
      { name: 'description', content: 'เล่นหมากรุกไทยออนไลน์ฟรี พร้อมโจทย์และการ์ดวิเคราะห์' },
    ],
    links: [{ rel: 'canonical', href: 'https://spike.local/' }],
  }),
  loader: async () => {
    // Await the critical data, hand the slow promise to the stream unawaited.
    // Attach a no-op catch immediately so early rejection cannot kill Node.js.
    const slow = getSlowActivityFn();
    void slow.catch(() => {});
    return { fast: await getHomeFn(), slow };
  },
  component: HomeComponent,
});

function HomeComponent() {
  const { fast, slow } = Route.useLoaderData();
  return (
    <main>
      <h1>{fast.onlineLabel}</h1>
      <p data-testid="server-path-label">Loader invoked via: {fast.fetchPath}</p>
      <Suspense fallback={<p data-testid="slow-fallback">กำลังสรุปโต๊ะที่กำลังเล่น…</p>}>
        <Await promise={slow} fallback={<p>fallback</p>}>
          {(value) => (
            <p data-testid="slow-value" data-has-value="true">
              {String(value)}
            </p>
          )}
        </Await>
      </Suspense>
    </main>
  );
}
