# TanStack Start spike for ThaiChess

Standalone proof-of-spike used by [`docs/tanstack-start-research.md`](../../docs/tanstack-start-research.md).
It is **not** part of the root npm workspaces. Root `package.json` and root `package-lock.json` are untouched.

## What it demonstrates

- File-based TanStack Router routes (`src/routes/*.tsx` → generated `src/routeTree.gen.ts`).
- Validated search params with Zod (`src/routes/database.tsx` `validateSearch` + `.catch` + `stripSearchParams`).
- Route loaders integrated with TanStack Query (`@tanstack/react-router-ssr-query`, per-request `QueryClient` in `src/router.tsx`).
- Typed server functions (`createServerFn` `GET`/`POST`, `.validator(zodSchema)`, `.middleware([sessionMiddleware])`) in `src/server/functions.ts`.
- Full-document SSR (`src/routes/__root.tsx` `shellComponent` with `<html lang="th">`, `<HeadContent />`, `<Scripts />`, and per-route `head()` title/meta/canonical).
- Streaming SSR (`src/routes/index.tsx` loader returns an unawaited promise rendered behind `<Suspense>` + `<Await>`).
- Explicit server-only work (`src/server/catalog.server.ts` `.server.ts` naming + `server-only` marker, `createServerOnlyFn`, build-time Import Protection and `server-only` build check). Better Auth replacement demo uses cookie-verifying middleware.
- Selective SSR per route: `ssr: true` (`/puzzle/$id`), `ssr: 'data-only'` (`/analysis/$gameId`), `ssr: false` (`/game/$gameId`).
- Single-process Node deployment target with Express + Socket.IO without Nitro build adapters (`server.mjs` + `vite build` → `dist/server/server.js` web `fetch` handler bridged via `srvx/node` `toNodeHandler`). Route files do not change.
- Shared module-singleton state between Express and Vite SSR bundles via `globalThis` (`mockBackend/store.mjs`).

## Commands

Run inside `spikes/tanstack-start` (Node ≥ 22; Build-tested here on Vite `8.4.6`, `@tanstack/react-start` `1.170.3`):

```sh
npm ci
npm run build                      # vite build && tsc --noEmit
npm run verify                     # spawns prod server; checks HTTP SSR, SSR modes, streaming chunk timing, search params, Socket.IO, CSRF/auth/RPC
npm run verify:import-protection   # asserts client leak of *.server.ts fails vite build, then rebuilds clean
npm run dev                        # dev Express + Vite middleware SSR (PORT env; default 3222)
npm start                          # prod Express + Start on dist/

# Optional browser checks (uses your local Playwright core + Chromium, no new npm deps required):
PLAYWRIGHT_CORE_PATH=/abs/path/to/playwright-core/index.mjs \
CHROMIUM_EXECUTABLE=/abs/path/to/chromium-binary \
npm run verify:browser
```

## Notes for reading the code

- `@tanstack/query-core` is pinned explicitly beside `@tanstack/react-query` so a single copy dedupes (`5.108.10`). Without it npm 11 auto-installs hoisted `query-core@5.109.0` alongside nested `5.108.10`, causing `TS2322` `#private` `QueryClient` compile errors.

- Default Zod `.default()` **without** `.catch()` returned HTTP **500** on malformed search URLs during spike runs. With `.catch()` alone, missing `.default()` search values still produced 307 normalization redirects (`/database` → `/database?page=1&filter=all`). Adding `stripSearchParams` keeps `/database` canonical (200) and clean (`/database?filter=bogus&page=abc` → 307 `/database`).
- Global Express `express.json()` before Start **breaks** `createServerFn` POST bodies (`500 Body is unusable: Body has already been read`). Scope Express JSON parsing to `/api`.
- Express's `/api` rate limiter (`server/src/index.ts:150`) does not run on Start's `/_serverFn/` endpoints. Start's default CSRF middleware applies to server functions (`Sec-Fetch-Site`/`Origin`/`Referer` check, `403` for cross-site or headerless requests unless configured), and only auto-installs when `src/start.ts` is absent. This spike keeps no `src/start.ts` on purpose to preserve default CSRF behavior.
