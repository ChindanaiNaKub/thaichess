import { Suspense, type ReactElement } from 'react';
import { renderToPipeableStream } from 'react-dom/server';
import { Writable } from 'node:stream';
import { Route, Routes, StaticRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { getPublicSeoRoute } from '@shared/seo';
import { AuthProvider } from '../lib/auth';
import { I18nProvider } from '../lib/i18n';
import { ensureTranslations } from '../lib/i18nRuntime';
import { LessonProgressProvider } from '../lib/lessonProgress';
import { PieceStyleProvider } from '../lib/pieceStyle';
import { APP_ROUTE_ENTRIES } from '../routes/appRouteEntries';
import { selectPrerenderPaths } from './selectPrerenderPaths';

const DEFAULT_PRERENDER_TIMEOUT_MS = 15_000;

// Route components are React.lazy, so stream the render and wait for onAllReady
// instead of using renderToString, which does not wait for suspended components.
// Bound each render so an unresolved Suspense promise cannot hang npm run build.
export function renderStaticRouteMarkup(
  element: ReactElement,
  timeoutMs = DEFAULT_PRERENDER_TIMEOUT_MS,
): Promise<string> {
  return new Promise((resolve, reject) => {
    let settled = false;
    const chunks: Buffer[] = [];
    let abortStream: () => void = () => {};

    function settleError(error: unknown): void {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(error);
    }

    const writable = new Writable({
      write(chunk, _encoding, callback) {
        if (!settled) chunks.push(Buffer.from(chunk));
        callback();
      },
    });

    writable.on('finish', () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      const result = Buffer.concat(chunks).toString('utf8');
      chunks.length = 0;
      resolve(result);
    });
    writable.on('error', (error) => {
      settleError(error);
      chunks.length = 0;
    });
    writable.on('close', () => {
      chunks.length = 0;
    });

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(new Error(`Timed out after ${timeoutMs}ms`));
      abortStream();
      writable.destroy();
    }, timeoutMs);

    const stream = renderToPipeableStream(element, {
      onAllReady() {
        if (settled) return;
        stream.pipe(writable);
      },
      onError(error) {
        if (settled) return;
        settleError(error);
        writable.destroy();
      },
    });
    abortStream = stream.abort;
  });
}

// Build-time only: Express serves the cached markup without running React per request.
export async function generatePrerenderedMarkup(): Promise<Record<string, string>> {
  await Promise.all([ensureTranslations('th'), ensureTranslations('en')]);

  const markupByPath: Record<string, string> = {};
  const paths = selectPrerenderPaths(APP_ROUTE_ENTRIES);

  for (const pathname of paths) {
    const entry = APP_ROUTE_ENTRIES.find((candidate) => candidate.path === pathname);
    if (!entry) continue;

    const lang = getPublicSeoRoute(pathname, 'https://thaichess.dev').lang ?? 'th';
    // Fresh query cache per page keeps server-render queries isolated.
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    try {
      const markup = await renderStaticRouteMarkup(
        <QueryClientProvider client={queryClient}>
          <I18nProvider initialLang={lang}>
            <AuthProvider>
              <PieceStyleProvider>
                <LessonProgressProvider>
                  <StaticRouter location={pathname}>
                    <Suspense fallback={null}>
                      <Routes>
                        <Route path={entry.path} element={entry.element} />
                      </Routes>
                    </Suspense>
                  </StaticRouter>
                </LessonProgressProvider>
              </PieceStyleProvider>
            </AuthProvider>
          </I18nProvider>
        </QueryClientProvider>,
      );
      if (!markup.trim()) {
        console.warn(`[prerender] skipped ${pathname}: empty markup`);
        continue;
      }
      markupByPath[pathname] = markup;
    } catch (error) {
      console.warn(`[prerender] skipped ${pathname}: ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      queryClient.clear();
    }
  }

  return markupByPath;
}
