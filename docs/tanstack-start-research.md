# TanStack Start research and trade-offs for ThaiChess frontend

Date: 2027-01-02
Status: Research + working proof-of-spike. No production code changed.

Companion spike: [`spikes/tanstack-start/`](../spikes/tanstack-start/README.md).
Claims marked **Measured** below were verified against the compiled production build of that spike (Express + Socket.IO + TanStack Start Vite output over HTTP, and a real Chromium browser run for hydration and Socket.IO). Claims marked **Doc** come from official TanStack Start / Router docs or GitHub security advisories (linked inline).

---

## 1. Executive summary and recommendation

**TanStack Start 1.x is stable and matches our React 19, Vite 8, Zod, and TanStack Query stack. It can run inside our current Express + Socket.IO Node process without changing routes, and it offers selectable SSR (`true` / `'data-only'` / `false`) per route. A big-bang rewrite of `client/` and `server/` is not worth it for this repo. Selective SSR embedded into Express for public read-only pages is the only deployment shape that preserves our application model.**

### Where it genuinely helps ThaiChess

Our strongest reason to adopt Start is not its server functions or streaming — it is replacing our hand-built violation-free **SEO HTML string pipeline**.

Today ThaiChess serves an SPA that injects a second, static SEO HTML document into `<div id="root">` before React mounts:

1. `server/src/routes/spa.ts` handles extensionless non-API GET requests. It checks `isKnownAppPath` (`server/src/appRoutes.ts`), runs DB lookups in `entityExists` (lines 23–44: `getGame`, `getPublicPlayer`, `getStudyDetails`, plus `gameManager.getGame`), reads `client/dist/index.html` from disk with `fs.readFileSync` on every request (line 63), and calls `renderSeoHtml`.
2. `server/src/appRoutes.ts` maintains a static route path list and regex list that duplicates `client/src/lib/routes.ts` — the file's own comment says *"Mirrors client/src/lib/routes.ts"*.
3. `server/src/seoHtml.ts` regex-replaces `<html lang>`, `<title>`, `meta`, `canonical`, Open Graph, Twitter tags, JSON-LD, and injects `<main data-seo-snapshot="true">` inside `#root` (line 147), styled by separate snapshot rules in `client/index.html:49–74`. Routes marked `noindex` or unknown get a real 404 status already (`spa.ts:78`). **We already send real HTTP 404s today — Start giving real 404s is parity, not a new win.**
4. After the bundle downloads, `client/src/main.tsx:53` calls `createRoot` (not `hydrateRoot`) and renders the real app from scratch into `#root`, replacing the snapshot DOM. Humans on slower mobile connections literally see a simplified static SEO page first, then a hard full-page DOM swap.
5. Five places (`shared/seo.ts`, `client/src/lib/seo.tsx`, `client/src/lib/seoManager.ts`, `server/src/routes/seo.ts`, and `seoHtml.ts`/`appRoutes.ts`) must stay aligned on titles, descriptions, canonical URLs, and valid paths.

Replacing that pipeline with **one route tree + `head()` + real component markup on `ssr: true` routes** removes duplicated SEO logic and eliminates the snapshot-to-SPA DOM swap. That is where Start pays off for us.

### Where it does NOT help (our hard architectural constraints)

- **Live games are stateful Socket.IO** (`server/src/index.ts:196` `GameManager`, `MatchmakingQueue`, `OnlinePresence`, board state machine in `shared/`, per-socket Zod schemas and `SocketRateLimiter` in `server/src/security.ts`, identity model in `docs/adr/0001-realtime-identity-and-rated-game-persistence.md`). `createServerFn` is HTTP request/response RPC; it does not stream moves over a socket, run room presence, handle countdown clocks, or broadcast live draws.
- **Bot play and game review run in browser WASM pools on clients, not on the server** (`docs/ops-production-readiness.md:39–47`). Loading game review data on SSR must read stored database results only. Never run engine searches inside SSR loaders on our server.
- **Production compute budget is small and fixed** (`docs/ops-production-readiness.md:1–25`):
  - Northflank Developer Sandbox, **free tier: 1 instance, 0.2 vCPU, 512 MB RAM**, Turso DB, Northflank + `istio-envoy` edge, port **3000**, health check **`/api/health`**.
  - Docker build from the tracked Git branch directly on push; **CI does not deploy**.
  - Adding SSR React rendering in that process consumes CPU on the exact single-threaded event loop that drives live chess clocks and Socket.IO pings.
- **Identity & globals:**
  - Guest identity (`guest_*` persistent ID + credentials stored via `client/src/lib/guestProfile.ts` / `guestCredentials.ts`, validated in `server/src/auth.ts`) and Better Auth cookie sessions (`server/src/betterAuth.ts`).
  - Local-storage/IndexedDB stored user progress (puzzle progress, lesson progress, settings, theme, language).
  - Browser-only WASM threads needing COOP/COEP (`client/vite.config.ts` dev headers and `server/src/index.ts:220–221` production headers: `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Embedder-Policy: require-corp`).
  - Service worker `client/public/sw.js`.

### Three sensible options to weigh

| Option | Summary | Effort & risk | When to pick it |
|---|---|---|---|
| **A. Keep React Router SPA; improve current SEO server HTML** | Keep Vite SPA + Express. Replace `seoHtml.ts` regex/snapshot and manual `appRoutes.ts`PathSync with one shared route-metadata table + server `renderToStaticMarkup` (or `renderToString` + `hydrateRoot`) for public SEO trees reusing our real board & text components. | Low-medium engineering cost. Preserves all routes, hooks, 73 router test files, SW assumptions, and zero server framework lock-in. Still bundles two serving paths unless careful. | **Best value/cost if our real goal is SEO, social cards, and no snapshot swap.** |
| **B. Adopt TanStack Start embedded in Express on Node, with phased route migration** | Keep `http.createServer(expressApp)` + Socket.IO + Better Auth + `/api/*` routers. Express delegates document requests to Start's universal `fetch` handler after `/api/*` and static files. Convert routes to file-based TanStack Router routes; give public pages `ssr: true` and game/browser-bound screens `ssr: false` or `'data-only'`. Server functions added where they replace thin REST CRUD calls. | High total effort for full router cutover (`53` routes in `client/src/App.tsx`, `81` files importing `react-router-dom`, `73` test files wrapping Browser/MemoryRouter). Can be phased by Express path allowlist during migration (public pages on Start first; game routes still served legacy SPA `client/index.html`, crossing surfaces causes a full browser navigation). Zero change to runtime model. | **Recommended architecture *if* the team decides to adopt TanStack Start on our platform.** Use Option B-incremental first. |
| **C. Replace `client/` wholesale or deploy Start to serverless/edge** | Full cutover on one branch to Next-like architecture (all routes Start, server functions everywhere), or Cloudflare Workers / Vercel deployment. | High risk regardless of surface polish. Workers/edge target **cannot run** our Socket.IO `Server` attached to an HTTP server, in-memory `GameManager` rooms between requests, `worker_threads` bot pool, or Better Auth/Express middleware stack unchanged. Full cutover risks breaking rated identity and 14 Playwright suites at once. | **Avoid** for ThaiChess. The claim "target the runtime without changing the app model" only holds when the runtime stays long-lived Node on one process — or when all backend logic moves to external services (which *is* a backend change). |

---

## 2. TanStack Start state as of 2027-01-02 (research facts)

### 2.1 Versions, packaging, and compatibility with our repo

- Product version **1.0** was declared stable on **2026-10-13** ([announcement](https://tanstack.com/blog/tanstack-start-1-0)). On npm, first stable package is `@tanstack/react-start@1.169.0` (**not** `1.0.0`; package versions were already `1.16x` during RCs). Current npm `latest` we installed: **`@tanstack/react-start@1.170.3`** (published Dec 23, 2026).
- Build tool peer dependency: **`vite >=8.0.0`** for Vite builds (or `@rsbuild/core ^2.0.5` for Rsbuild). Our client already uses `vite ^8.4.6` and `@vitejs/plugin-react ^6.4.0` — **compatible**. The Start plugin relies on Vite 8 Environments API + Rolldown.
- Peer React range: `>=18.0.0 || >=19.0.0`; our repo pins `react ^19.0.0`.
- Seroval serialization replaces plain JSON for loader data and server function results. Supports Dates, Maps, promises streams; strict return type check enforces serializable returns (`ServerFnStrict`, expensive serialization surface if huge review trees or Maps serialized).
- Minimal spike client bundle size (built with exact repo-lockfile `react@19.2.4` and `@tanstack/react-query@5.108.10`): main `index` chunk **418.8 kB raw / 134.3 kB gzip** (includes React DOM + Router + Start client runtime + Query hydration bridge). Live-game chunk with `socket.io-client` is **41.9 kB raw / 13.18 kB gzip** and is split lazily out of main. Full ThaiChess route graph will be larger than this minimal spike — measure main bundle carefully since our Vite 8 `react-vendor` grouping config in `client/vite.config.ts:36–43` is inside Rollup/Rolldown `rolldownOptions.codeSplitting` and Start's multi-environment build may organize vendor chunks differently (verify chunking rules on real graph).

Internal dependency cadence facts from installed tree (`npm ls`):
- `@tanstack/react-start@1.170.3` depends on `@tanstack/react-router@1.172.1`, `@tanstack/react-start-server@1.167.55`, `@tanstack/react-start-client@1.168.48`, `@tanstack/start-plugin-core@1.173.3`. Subpackages do **not** share a lockstep version number.
- `@tanstack/react-query` integration is a separate package: `@tanstack/react-router-ssr-query` (`1.167.4` in our tree). Official docs explicitly note per-request `QueryClient` requirement and `@tanstack/react-query` freshness handoff (`defaultPreloadStaleTime: 0` with Query `staleTime: 30_000`).
- Rooted-development versions compared with `package-lock.json` at repo root: our spike was pinned after first pass to `react@19.2.4`, `react-dom@19.2.4`, `@tanstack/react-query@5.108.10`, `@tanstack/query-core@5.108.10`, `zod@4.6.7`, `express@4.22.3`, `socket.io@4.8.4` — exact matches to our committed root `package-lock.json` — and our final green verification suite ran on those exact versions, plus `@tanstack/react-start@1.170.3` and `vite@8.4.6`.

### 2.2 Security and supply-chain maturity

- **[GHSA-qx66-fv34-fjm8 / CVE-2026-102989](https://github.com/advisories/GHSA-qx66-fv34-fjm8)** (Critical, unauthenticated reflected XSS in Start server-function responses):
  - Published **2026-10-15** — two days after the 1.0 stable announcement.
  - Affected `@tanstack/react-start` `>=1.143.12, <1.168.60` (`@tanstack/start-server-core >=1.143.12, <1.169.39`).
  - Our spike pins `1.170.3` (unaffected), but advisory note is instructive: **upgrading `package.json` locally does not patch a deployed SSR server until you rebuild and redeploy** because server function serializers/handlers are bundled into server output.
- **[GHSA-g7cv-rxg3-hmpx / CVE-2026-45321](https://github.com/advisories/GHSA-g7cv-rxg3-hmpx)** (Critical malware advisory):
  - May/June 2026 supply-chain attack published many malicious `@tanstack/*` versions (including specific `@tanstack/react-start` versions such as `1.167.68` and `1.167.71` alongside dozens of exact versions in `1.161.*`, `1.166.*`, `1.168.*`, `1.169.*`).
  - Starter repos tend to have fast dependency churn (`react-start` 1.x ships many weekly/beta patches). **Keep lockfile committed, use `npm ci`, review release notes and advisories**, and treat bulk `@tanstack` upgrades like framework P0 changes (full test gate including `npm run test:e2e`).
- Constraint: `.validator(...)` on server functions validates **input type**, not output shape. Do not return raw Drizzle/database row objects from `createServerFn` handlers; map to `@shared/contracts` types or Zod output schemas (we already follow Zod-at-boundaries policy per `docs/zod-validation-system.md`).

### 2.3 Deployment targets: Nitro, plain Node, or Express

Docs currently default Node/Docker/major-cloud deployment instructions to **`nitro()`** from `nitro/vite`, with top-level `start` scripts `node .output/server/index.mjs`. Official docs (`hosting` guide and `start-basic` example `nitro: ^3.0.260903-beta`) still carry warnings that `nitro/vite` (Vite Environments integration) is "under active development". NPM `nitro` latest tag is now date-stamped `3.0.26123000` (v3 release line rather than `-beta` on `latest`), but plugin docs warning persists.

**Important finding (measured in our spike): you do not need Nitro for ThaiChess.**
- Official TanStack e2e test `e2e/react-start/custom-basepath/express-server.ts` embeds Start into Express directly:
  - Production code imports `./dist/server/server.js` default export `{ fetch(request): Promise<Response> }` (standard Web `Request` → Web `Response`).
  - Bridge to Node HTTP `IncomingMessage`/`ServerResponse` via `toNodeHandler` from `srvx/node`.
  - Serve `dist/client` static files with `express.static`, falling everything extensionless through to `handler.fetch`.
  - In dev: `vite.createServer({ server: { middlewareMode: true } })` mounted as Express middleware (requires `tanstackStart({ vite: { installDevServerMiddleware: true } })` in `vite.config.ts` — without that flag or `appType: 'custom'`, our first attempt returned **404** for `/` in dev instead of reaching Start's SSR handler. We configured `installDevServerMiddleware: true` and verified dev SSR returns 200 HTML).
- Result for us: deployment output changes (Express handler vs Nitro `.output` vs fetch host bundle), while `createFileRoute`, `loader`, `validateSearch`, `ssr` mode, and `createServerFn` route code stay identical. The Start claim *"The framework does not replace the application model"* is accurate for **route authoring** — routes, params, search schemas, loaders, links, pending/error boundaries stay TanStack Router — and deployment config can switch targets without rewriting route files.

**Where the claim breaks down in our app:**
- Target portability covers **route code and server functions that do not assume host sticky memory**.
- It does **not** make Express-session cookies, Socket.IO, `GameManager`, or DB file paths portable to Cloudflare Workers/Vercel Edge. On Workers you can build route files identically and still get runtime `Environment Not Supported` on imports. Change of runtime config without code changes only holds within Node-compatible environments (Node on Northflank, Docker containers, Node cloud VMs).

---

## 3. Requirement-by-requirement trade-offs

We built a Makruk-themed spike implementing all 8 technical requirements. Where to look in [`spikes/tanstack-start/`](../spikes/tanstack-start/):

| Requirement | Implementation in spike |
|---|---|
| File-based routes | `src/routes/__root.tsx`, `index.tsx`, `database.tsx`, `puzzle.$id.tsx`, `analysis.$gameId.tsx`, `game.$gameId.tsx`, `store-check.tsx`; generated `src/routeTree.gen.ts` |
| Validated search params | `src/routes/database.tsx` (`validateSearch: gamesSearchSchema` Zod schema + `search.middlewares` `stripSearchParams`) |
| Route loaders | `loader` with `loaderDeps` and `context.queryClient.ensureQueryData` (`/database`), `loader` throwing `notFound()` (`/puzzle/$id`), parallel awaited + unawaited (`/`), `ssr: false` client-side behavior on `/game/$gameId` |
| Typed server functions | `src/server/functions.ts`: `createServerFn({ method: 'GET' / 'POST' })` with `.validator(z.object(...))`, `.middleware([sessionMiddleware])`, `.handler(...)` |
| Full-document SSR | `src/routes/__root.tsx` `shellComponent` with `<html lang="th">`, `<head><HeadContent /></head>`, `<body>` + `<Scripts />`; per-route `head()` titles/descriptions/canonical links |
| Streaming | `src/routes/index.tsx` loader returns unawaited promise; component renders `<Suspense>` wrapping `<Await promise={slow}>` |
| Server-only work behind boundaries | `.server.ts` module `src/server/catalog.server.ts` with `import '@tanstack/react-start/server-only'`, `createServerOnlyFn` helper, and `createServerFn` RPC boundary; verified import protection blocks leaks at build time |
| Selective SSR per route | `ssr: true` home/puzzle/database/store-check, `ssr: 'data-only'` `/analysis/$gameId`, `ssr: false` `/game/$gameId` |
| Runtime target without changing app model | Plain `vite build` (no `nitro()`) emits `dist/server/server.js` fetch entry + `dist/client` static assets; run by same Express `http.createServer` that listens for Socket.IO, on port 3000/HTTP |

### 3.1 File-based TanStack Router routes

**What works well**
- `createFileRoute` generates route IDs, path params, build targets, and code-splitting chunks automatically. Route components get `type`-safe hooks: `Route.useParams()`, `Route.useSearch()`, `Route.useLoaderData()`, and `<Link to="/puzzle/$id" params={{ id: '2' }}>`.
- TypeScript compilation caught string-literal hand-typed links to `/puzzle/2` as errors until corrected to `to="/puzzle/$id" params={{ id: '2' }}`. That catches dead links at compile time rather than runtime.

**Costs and trade-offs for our repo**
- **API migration scale:** `client/src/App.tsx` lists **53** `<Route path>` entries. `grep` of `client/src` shows **81** files importing `react-router-dom`: `48` files use `useNavigate`, `14` render `<Link`, `8` call `useSearchParams`. Hooks like `useGamePageScreen.tsx` and `useBotGameScreen.tsx` use `useParams` / `useNavigate` / `useSearchParams` and will require changing each hook switch from string-returning `useNavigate()(to)` to `useNavigate()` or `router.navigate({ to, search, params })`.
  - Imperative string paths to `navigate()` (`navigate('/game/' + id)`) lose literal typing unless route nodes with typed `to` and `params` are called explicitly: `navigate({ to: '/game/$gameId', params: { gameId } })`. This is an improvement in reliability and a mechanical rewrite across dozens of files.
  - `<Link to="/game/g1">` is **not** assignable to template-typed `to` unless it matches a registered path pattern (we hit `TS2322` on `<Link to="/puzzle/2">` and fixed by `to="/puzzle/$id" params={{ id: '2' }}`). Legacy redirects (`/play` → `/quick-play`, `/puzzles/:id` → `/puzzle/:id?mode=random`, `/puzzles/themes` → `/puzzles`) become typed `throw redirect({ to, params, search, statusCode })` in `beforeLoad`/`loader` — or stay as Express 301/302 redirects if they must be visible as HTTP 301 for crawlers without extra client hops.
  - File naming maps `$`: `/game/$gameId.tsx`, `/puzzle/$id.tsx`, splat becomes `$.tsx` (`*` splat syntax is deprecated/removed in Router v2 docs notes).
- **Pathless layouts vs current flat `App.tsx` siblings:**
  - Today every screen sits flat inside `App.tsx` with per-route manual guards (`UserMustLogin` pattern or `<Navigate to={...}/>`) and manual `<Suspense>` CSS `RouteFallback` (`App.tsx:72`, `App.tsx:188`).
  - File-based router gives nested layouts (layout route `<Outlet/>` + per-branch `beforeLoad` guards). Clean once refactored, but every router layout wrapper can impose `errorComponent`, `pendingComponent`, and `pendingMinMs` inheritance effects (new pending component flash rules). Our `/login`, `/2fa`, `/account` guards cannot rely on `beforeLoad` redirect alone for data protection — see 3.4.
- **Route preloading benefits (measured):**
  - `defaultPreload: 'intent'` preloads route modules and data on link hover; simultaneous route loaders run in parallel. With `ssr: false` client-only routes, hovering `<Link>` preloads the link's JS chunk; clicking `/game/$gameId` mounts quickly with route `pendingComponent` already provided by server HTML.

### 3.2 Validated search params (`validateSearch`)

**What works well (measured)**
- Zod 4 schema passed directly to `validateSearch` gives parsed, narrowed search (`number` for `page`, union `'all' | 'rated' | 'casual'` for `filter`) inside `loaderDeps` and `Route.useSearch()`, plus `<Link to="/database" search={{ filter: 'rated', page: 1 }}>` types `search` object against full route search schema at compile time.
- `stripSearchParams` middleware from `@tanstack/react-router` keeps canonical URLs short without changing typed values inside components (values default in schema, URL omits defaults).

**Sharp edges we hit on live HTTP requests (measured production SSR):**
1. **Invalid search params become HTTP 500, not 200-with-defaults or 400:**
   - With `page: z.coerce.number().int().min(1).default(1)` and `filter: z.enum(...).default('all')` (without `.catch()`), `/database?filter=bogus&page=abc` returned **status `500`** and route error HTML, **including a `<title>` derived from fallback loaderData (`ฐานข้อมูลเกม หน้า 1`) and error handling HTML — and failed to trigger any Express error logging middleware**.
   - Today `useSearchParams().get('filter')` simply returns invalid strings that our switch statements fall back from. Naively moving Zod into `validateSearch` without error policy makes garbage query URLs (from messy user-shared URLs, bots probes) produce HTTP 5xx pages.
2. **`.default()` causes HTTP 307 redirects on bare URLs:**
   - `/database` (no query) returned **HTTP 307 `location: /database?page=1&filter=all`** with an empty body. Adding `.catch` on fields still produced `307`.
   - Bad input (`?filter=bogus&page=abc`) with `.catch()` redirected with **307** to `/database?filter=all&page=1` before rendering.
3. **Our recommended pattern (verified in browser & HTTP):**
   - Schema fields `.default(1).catch(1)` and `.default('all').catch('all')` so values always resolve to safe fallbacks, plus `search: { middlewares: [stripSearchParams({ page: 1, filter: 'all' })] }`.
   - Measured results with that exact combination:
     - `/database` → **200**, HTML shows `filter=all; page=1`, no redirect.
     - `/database?filter=bogus&page=abc` → **307 `Location: /database`** (framework normalizes invalid values to stripped empty search URL), follow-up gets **200**.
     - `/database?page=2&filter=rated` → **200** with exact HTML content `filter=rated; page=2` (Zod coercion converts string `"2"` to number `2`).
4. **Search-change re-run rule:** if a route's `loader` depends on search values, list them in `loaderDeps: ({ search }) => ({ page: search.page, filter: search.filter })`. Without `loaderDeps`, TanStack Router's loader caching defaults may serve stale search data or rerun at unexpected times depending on `loaderStaleTime` — Query options federating keys (`queryKey: ['games', page, filter]`) makes cache keying explicit.

**Trade-off:** better typed URL state and compile-checked filter links vs hidden URL normalization redirects and 500-on-invalid-schema behavior if not paired with `.catch()`/`stripSearchParams` and error components. Use strict non-redirecting validation only on uncommon private form params; on public filterable URLs prefer forgiving `.catch()` defaults + `stripSearchParams` so users never land on 500 pages from shared URLs.

### 3.3 Route loaders

**What works well (measured)**
- `loader` runs on first SSR request on server, and `loader` results are serialized into the HTML stream so the browser hydrates with data already loaded — no browser refetch on initial load.
- Returned data is typed from loader, integrate cleanly with `head({ loaderData })` for `<title>` and description (`head` on `/database` and `/puzzle/$id` showed dynamic titles in HTTP HTML).

**Trade-offs and real friction**
- **Loaders are isomorphic — they must not do `import fs from 'fs'` or query SQLite directly.**
  - For `ssr: true` / `'data-only'`: initial `loader` runs on server, client navigations run `loader` **in browser** (unless data is fetched via `createServerFn` or fetch URL)! A relative `fetch('/api/...')` inside a `loader` works in browser but throws `Failed to parse URL` inside Node SSR if Node global `fetch` is pointed at `'/api/...'` without an origin — and pointing it at `http://localhost:3000/api/...` causes **HTTP self-fetch overhead + forwarding problems + cookie/auth header forwarding**.
  - Official TanStack guidance: call `createServerFn` from `loader` (`tanstack.com` skill `start-core`). On server, compiler rewrites `serverFn()` call to direct in-process handler execution (zero HTTP hop). We verified `getHomeFn()` called from `/`'s loader executed server-only handler directly (`fetchPath: 'direct-handler-execution'`), and on browser navigation the exact same function returned by walking React route code executed via `/_serverFn/<id>` POST/GET RPC.
  - **Consequence:** migrating our `client/src/queries/*.ts` (`fetch(`${API}/games/recent?...`)`) to Start loaders means either routing through `createServerFn` wrappers (query code keeps query keys, `queryOptions`, cached `staleTime` of 30s from our `queryClient.ts`) or tolerating browser-only fetch on `ssr: false` routes. Do not move raw `process.env` / DB queries into route `loader` bodies directly.
- **`'/game/$gameId'` (`ssr: false`) loader still runs in the browser.**
  - If you define `loader` on an `ssr: false` route, reviewer must know it still blocks client render on first visit and navigations (client awaits `loader` on browser during hydration). If it does live-game fetch (e.g., initial game state over REST), it will race with Socket.IO snapshot delivery unless removed. For live games, omit `loader` or use `ssr: false` without gating loader and keep Socket.IO state flow.
- **Combining route loaders with our existing TanStack Query setup (measured in Chromium + lockfile gotcha caught):**
  - We used the official modern bridge `@tanstack/react-router-ssr-query` (`setupRouterSsrQueryIntegration` from its own package; *not* the older frozen `routerWithQueryClient` or `@tanstack/react-router-with-query`). **Setup that passed:**
    1. `src/router.tsx` builds `new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 2 } } })` **inside `getRouter()`** per invocation (Start calls `getRouter()` once per SSR HTTP request, so a browser module-level `queryClient` singleton like today's `client/src/lib/queryClient.ts` would **leak users' cached data between visitors** if reused on server), passes `context: { queryClient }`, `defaultPreloadStaleTime: 0` so Query's own `staleTime` governs freshness (Router's example docs recommend `0`), and calls `setupRouterSsrQueryIntegration({ router, queryClient })`. We left integration `wrapQueryClient` default `true` (it installs `<QueryClientProvider>` via `router.options.Wrap` into dehydrated `Wrap` so cached client + context QueryClient are always one instance — if you wrap QueryClientProvider yourself manually, pass `wrapQueryClient: false` pointing at that exact same instance).
    2. Root route typed with `createRootRouteWithContext<{ queryClient: QueryClient }>()(...)` so child loaders read `{ queryClient }` from `handlerContext`.
    3. Route `loader` runs `queryClient.ensureQueryData(gamesQueryOptions(deps))` and component reads `useSuspenseQuery(gamesQueryOptions(search))` (`src/routes/database.tsx` in spike). Note: integration streams/dehydrates **suspense queries and loader queries**; plain client-only `useQuery` outside a loader prefetch runs only in browser, so on an `ssr: true` route its SSR HTML renders pending states unless the loader prefetches its query key.
  - Measured in Chromium (`verify-browser.mjs` evidence JSON):
    - Direct load of `/database?page=2&filter=rated`: **0** requests to `/_serverFn/` after hydration + 500ms settle (`rpcRequestsAfterInitialSSRLoad: 0`), and `filter=rated;page=2` already in loaded data. Loader data and Query cache both arrived in SSR HTML without double-fetching.
    - Clicking a `<Link search={{ filter: 'rated', page: 1 }}>` from another client page fired **exactly 1** network request to `/_serverFn/<functionId>` and updated `search-summary` text. Same `getGamesFn({ data })` call ran in-process during SSR loader and via RPC fetch during browser navigation. SPA navigation stayed in same document without full reload (`window` marker remained identical across `Link` clicks), and streamed home loader value `<Await>` hydrated without mismatch console errors.
  - **Node dependency trap specific to our repo's pinned Query version (root `package-lock.json` has `@tanstack/react-query@5.108.10` and `@tanstack/query-core@5.108.10`):**
    - When we pinned `@tanstack/react-query` to exact `5.108.10` without declaring `@tanstack/query-core` at top level, npm 11 auto-installed the peer range of `@tanstack/react-router-ssr-query` (`@tanstack/query-core >=5.102.0`) as **5.109.0** hoisted at root, while nesting **5.108.10** under `@tanstack/react-query/node_modules` — two distinct `@tanstack/query-core` copies on disk with two distinct `QueryClient` class identities (`npm ls @tanstack/query-core` showed two un-deduped branches).
    - `tsc --noEmit` (so `npm run build`, since client build runs `tsc -b`) **failed with TS2322** on `QueryClient` argument: *"Property '#private' in type 'QueryClient' refers to a different member that cannot be accessed from within type 'QueryClient'."* Those `#private` fields are real JS `#queryCache` / `#mutationCache` private fields in `query-core` runtime — cross-instance type mismatch reflects actual package duplication.
    - **Fix (`npm run build` + all HTTP/browser tests passed after fix, re-installed clean from scratch deleting node_modules and lockfile first):** add `"@tanstack/query-core": "5.108.10"` explicitly alongside `"@tanstack/react-query": "5.108.10"` in package dependencies (keep them in exact lockstep; optionally add root `overrides` if dedupe ever splits again). Verified `npm ls @tanstack/query-core` then collapses every branch to `5.108.10 deduped`.
    - Lockfile risk rule for any migration requiring `client/` package: pin exactly, use committed lockfile + `npm ci`, and check `npm ls @tanstack/query-core` after adding `@tanstack/react-router-ssr-query` so CI fails noisily if hoisting ever creates two. (Latest Query `5.109.0` also works with recently released integration packages, or upgrade all three together deliberately.)

- **Sentry error reporting blind spot unless wired explicitly (serious operational issue):**
  - Our invalid-search request producing HTTP 500 was rendered by Start as an error HTML document and Express's global error middleware never logged it. `createStartHandler` (`createServerEntry` in Start 1.x) catches errors inside its `fetch(request)` before returning `Response`, so Express `app.use((err, req, res, next) => ...)` (`server/src/index.ts:463`) **never sees loader/render/search-validation exceptions**.
  - To retain Sentry visibility (recently enabled in commits `2fb78cc0` / `231fba26`), wire both stacks explicitly:
    - **Browser/runtime errors and client navigations** (`client` chunk errors, hydration errors, browser loader rejections): `errorComponent` on routes plus a route-tree/root `ErrorComponent` composition reporting via `@sentry/react`'s `captureException` / `reactErrorHandler` options. Note `createRoot(..., { onRecoverableError: Sentry.reactErrorHandler() })` lives in `main.tsx` today; Start uses its own client mount entry — equivalent error hooks must be registered on the router's error/SSR client handling path or router `onCatch` options.
    - **Server request / SSR render errors**: wrap `startEntry.fetch` in `server.mjs` or `src/server.ts` with `try/catch` + `Sentry.captureException(error)` via `@sentry/node` (or handler options/middleware reporting), attach `route.options.onCatch` (`onCatch` exists on `UpdatableRouteOptions` in `router-core/route.d.ts`) or `errorComponent` reporting that branches on server vs client environment, and add a server function middleware logging handler errors to our existing `logError` util before rethrowing. Also add global `unhandledRejection` protection for non-void processes only for logging (remember Node's default unhandled-rejection throw behavior must still be respected — handle deferred promises per loader rules). Without explicit wiring, production regressions return 500 pages silently while Sentry stays empty.

### 3.4 Typed server functions (`createServerFn`)

**Pros over our current hand-rolled `fetch('/api/...')` + Express router path**
- End-to-end TypeScript inference without keeping shared types in sync manually: `.validator(z.object({...}))` infers typed `data` in `.handler`, and calling `getGamesFn({ data })` from components/`queries` is typed on the return payload and input shape. No `fetch(url, { method, body: JSON.stringify })` boilerplate, no manual `res.status(...).json(...)` envelope handling on client, Seroval handles Dates/Map/undefined cleanly.
- Express keeps ownership of `/api/*` for external callers, webhooks, Better Auth (`server/src/betterAuth.ts`), telemetry, SSR `entityExists` style need-by-GET-endpoints like SEO feeds/sitemaps (`server/src/routes/seo.ts`).

**Trade-offs and behavior verified in spike (`verify.mjs`):**

1. **Built-in CSRF protection (different surface from `requireTrustedWriteOrigin`):**
   - If `src/start.ts` is **absent**, Start automatically installs server-function CSRF protection (Doc: [Server Functions → Same-Origin Requests](https://tanstack.com/start/latest/docs/framework/react/guide/server-functions)). We deliberately left `src/start.ts` absent in spike and tested real HTTP serverFn endpoints:
     - `POST` with **no** `Origin`, `Referer`, `Sec-Fetch-Site` → **403 `Forbidden`**.
     - `POST` with malicious cross-site `Origin: https://evil.example`, `Sec-Fetch-Site: cross-site` → **403 `Forbidden`**.
     - `POST` with matching `Origin` + `Sec-Fetch-Site: same-origin` → passes CSRF to handler.
     - **`GET` server function with only `x-tsr-serverFn: true` (no Sec-Fetch/Origin/Referer) also returned `403`!** Same call with `Sec-Fetch-Site: same-origin` returned `200`.
     - Impact: curl / scripts / cross-site integrations **cannot** call GET server functions without manually supplying origin/fetch-site headers unless you configure `createCsrfMiddleware({ allowRequestsWithoutOriginCheck: true })` — whereas browser navigation/action inside our app works naturally. Good for protecting internal RPC endpoints; breaks direct machine callers expecting to reuse them like `/api/*` REST routes.
   - Trap (Doc): **creating `src/start.ts` disables automatic CSRF middleware installation.** In `src/start.ts` then you must explicitly add `createCsrfMiddleware({ filter: (ctx) => ctx.handlerType === 'serverFn' })` to `requestMiddleware` in `createStart(...)`. Note: keeping `src/start.ts` out also means you cannot easily customize default router options through `createStart` (`defaultSsr`, `defaultFunctionalPlugins`) — trade-off: configure options on `createRouter` (`src/router.tsx`) instead where possible (e.g. `defaultPreload`, `scrollRestoration`, context).
   - Our Express `requireTrustedWriteOrigin` (`server/src/security.ts`) and `/api` rate limits (`index.ts:150`) still only apply to Express routes. `/_serverFn/` endpoints do **not** pass through `/api/` rate-limit middleware — for server functions you must apply own rate-limit/auth middleware or mount rate-limit Express middleware on `/_serverFn/` before Start handler bridge (`app.use('/_serverFn/', apiLimiter)` in `server.mjs` — a one-line Express bridge if we choose!). Simple recommendation: if using `createServerFn`, mount sensitive Express rate limiter middleware (or a Start request middleware calling our existing limiter store) on `/_serverFn` prefix in Express so RPC endpoints do not outpace our credential-stuffing protections (`guestCredentialLimiter` at `index.ts:162`) — and never put guest credential verification solely inside RPC endpoints without matching rate limits.

2. **Cookie session auth works with Better Auth pattern (verified mechanism)**
   - Handler / middleware receives `request.headers` via `getRequest()`. Better Auth's server API `auth.api.getSession({ headers: getRequest()!.headers })` can be called inside a function middleware (`.server(async ({ next }) => ...)` adding `{ user }` to `context`, then downstream `context.user` is fully typed for subsequent middleware/handlers — official [Authentication Server Primitives](https://tanstack.com/start/latest/docs/framework/react/guide/authentication-server-primitives) pattern, mirrored in our `sessionMiddleware` test).
   - Tested: `cookie: spike_session=alice` (`sessionMiddleware` read it via `getRequest().headers.get('cookie')`) returned `context.user = { id: 'alice' }` and mutation succeeded.
3. **Error-to-HTTP-status semantics differ from Express JSON APIs**
   - Throwing `new Error('Unauthorized')` in the handler returned **HTTP 200** with a seroval error envelope body (measured literal string on the wire):
     ```json
     {"t":10,"i":0,"p":{"k":["error"],"v":[{"t":25,"i":1,"s":{"message":{"t":1,"s":"Unauthorized"}},"c":"$TSR/Error"}}],"o":0}
     ```
     The client bridge (`serverFnFetcher`) recognizes this serialized error envelope and **rejects** the returned promise with the `Error`. Doc ([Migrate from the Release Candidate](https://tanstack.com/start/latest/docs/framework/react/migrate-from-release-candidate)): *"A server-function call rejects with whatever was thrown, including a Response and falsy values such as undefined. Return a Response to resolve the call with it. ... Return a Response when an endpoint needs a specific error payload/status."*
   - Measured in our spike:
     - Missing guest auth throwing `Unauthorized` → HTTP **200** seroval reply containing `{ error: { message: "Unauthorized", name: "$TSR/Error" ... } }` (client RPC decrypts and **rejects** promise with that thrown error — typed/unexpected if comparing like `Error` `instanceof` client `Error` with falsy prototype preservation handled by client runtime).
     - Failing Zod `.validator` (`opponentStyle: "nuclear"`) → HTTP **200** seroval reply carrying the Zod error message; client rejects.
   - Also RC migration notes (earlier client sanitation):
     - `response.headers.get('set-cookie')` via `setResponseHeader('set-cookie', cookie)` replaces **all** outgoing cookies. Use `setCookie` or `appendResponseHeader('set-cookie', ...)` for multiple cookies. Matters when our Better Auth flows or login/OTP write-plus-clear cookies.
     - If you want HTTP 4xx codes emitted over RPC for monitoring, throwing `Response` or returning `Response.json(..., { status })` is possible (`Throw Response` / raw responses supported in Start), but standard convention is typed discriminated union returns (`{ ok: true, value } | { ok: false, error: 'UNAUTHORIZED' }` using schemas from `shared/contracts.ts`) — which looks almost identical to today's JSON `{ ok, data, error }` style.

4. **Server-only RPC paths and `createServerOnlyFn`**
   - Server functions become HTTP routes *anyway*, just automatically generated. The "typed function" feel does not make them private to routes. `beforeLoad` route guards (`navigate({ to: '/login' })` in `beforeLoad`) only steer routers; client-only or unguarded component code can still call the RPC endpoint directly. Every server function touching private user data must run its own auth middleware — verified by our guest case: authenticated cookie + middleware context allowed, missing cookie rejected by own handler.

5. **Input validation mismatch between Socket.IO and RPC**
   - Existing Socket.IO events (`make_move`, `join_game`, `find_game`, etc.) validate payloads with `CreateGamePayloadSchema`, `MakeMovePayloadSchema` from `shared/` (`docs/zod-validation-system.md`):
   - Moving non-live data mutations into `createServerFn` lets us reuse the exact same Zod schemas via `.validator(CreateGamePayloadSchema)` — keeps one schema per operation. Same validator code, different transport layer.

---

### 3.5 Full-document SSR

**What works (measured)**
- Real SSR document `<!DOCTYPE html><html lang="th">` with head metadata, OpenGraph/robots/canonical per-route via `head()`, and server-rendered route component HTML.
- Unlike current `spaHtmlCache.ts` string templating (regex replacements risking `404` strings or regex mismatches if markup drifts), `head()` output is real React-managed `<head>` tags rendered by TanStack Router, deduplicated and merged along route hierarchy automatically.
- Unsafe script / HTML characters: `seoHtml.ts:102` escapes JSON-LD `<` as `\u003c`. Keep that exact safety practice if you pass `JSON.stringify(...)` into `head({ scripts: [{ type: 'application/ld+json', children: JSON.stringify(data).replace(/</g, '\\u003c') }] })`, because inline script contents can terminate early on `</script>` embedded inside a user study name unless `<` is escaped.

**Trade-offs for ThaiChess**

1. **Personalized HTML & private data leakage risk (largest governance trade-off):**
   - Today `spaHtmlCache.ts` guarantees HTML is user-agnostic (no session-specific CSRF tokens, no user name markup, `no-cache, no-store`). That is what lets Express serve one HTML string safely to guests and users.
   - Full-document SSR **with `AuthProvider` running user session query in root `beforeLoad` / server context** turns every route into potentially user-specific HTML (embedded names, streak counts in dehydrated router state, user session info serialized into scripts — plus read on fast navigation caching).
   - Options and costs:
     - Keep auth/user identity entirely client-rendered after hydration (nav user badge loads via existing `authClient.useSession()` on mount as today; server HTML renders signed-out nav fallback). Then public HTML stays shareable/cacheable, but signed-in users see guest navbar briefly and `AuthProvider` hooked into root context needs care (`client/src/hooks` not throwing due to route context mismatches during signed-in real time snapshots).
     - Or SSR signed-in user data from session cookie and mark personalized responses `Cache-Control: private, no-store` (and ensure CDN/proxy on Northflank `istio-envoy` does not cache HTML for everyone). Never serve one user's SSR HTML from a shared URL cache to another.
2. **Provider context and hooks dependencies:**
   - Our component tree assumes `useAuth()`, `useI18n()` / `t()` from `I18nProvider`, `usePieceStyle`, `useToast`, `useCelebration` exist above routed components (`client/src/main.tsx:60–72` nesting order matters: Query > I18n > Auth > PieceStyle > Toast > Celebration > Router).
   - Start replaces `BrowserRouter` + `main.tsx` mount. Root `Wrap` or root route `component` wrapping `<Outlet />` inside `shellComponent` must preserve provider hierarchy. Put stateful providers (`QueryClientProvider`, `I18nProvider`, `AuthProvider`, `PieceStyleProvider`, `ToastProvider`, `CelebrationProvider`) inside root route's normal component inside RouterProvider provider context (or in router's `Wrap` passed into `createRouter` / `setupRouterSsrQueryIntegration({ wrapQueryClient: false })`, taking care never to mount two different `QueryClientProvider` instances nested over the same tree).
   - **Do NOT put module-singleton `queryClient` (`client/src/lib/queryClient.ts`) into `createRouter({ context })` for SSR:** it must be constructed **inside `getRouter()`** so each HTTP request gets a fresh `QueryClient`. Otherwise User A's cached private studies or profile data remain in User B's SSR dehydration payload (`setupRouterSsrQueryIntegration` serializes cache entries to HTML). We implemented this per-request factory in `src/router.tsx`, which is the officially documented pattern.
3. **COOP/COEP/CORP headers survive Start streaming, and Socket.IO works under them (measured):**
   - Express middleware setting `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Embedder-Policy: require-corp`, `Cross-Origin-Resource-Policy: same-origin` (`X-Content-Type-Options`, `X-Frame-Options: DENY`) stays on Start HTML responses (headers sent with `Transfer-Encoding: chunked`) — all six headers observed on every SSR response.
   - Static CSS files in `dist/client/assets/` served by `express.static` returned `200 text/css` with same headers. Chromium loaded CSS and module scripts cleanly (only favicon `404` console resource noise — which **Start turns into an HTML 404 page with `<html>` markup** — see below).
   - Real Chromium loaded `/game/g1` on a document served with `require-corp`, read `localStorage` guest ID, and connected `socket.io-client` to the existing Express Socket.IO server (`socket-status` reported `connected:<id>`). Therefore Start + Express + our existing COEP setup works together, provided that external cross-origin scripts/pixels/fonts still satisfy `require-corp` (same-origin files like `/theme-boot.js`, `/manifest.json`, local fonts, local WASM workers are all fine; third-party scripts loaded through CORS need `crossorigin="anonymous"` link where applicable — audit PostHog script loading if using `posthog-js` snippet vs npm package, today `posthog-js` package runs with standard fetch/XHR).
   - Our spike Chromium run reported zero hydration mismatches and zero `pageerror`s. (Only `favicon.ico` 404 resource log in console.)
4. **pathname/middleware effects (Express interplay):**
   - Express's `app.use(express.json())` globally must be scoped to `/api` or mounted *after* delegating Start HTML/serverFn responses (`toNodeHandler` reads raw Node stream: once Express body parser consumed `req` data stream, Start returns 500 `"Body is unusable: Body has already been read"` — **measured twice, stack trace confirms** at `srvx` adapter; global `express.json` today at `server/src/index.ts:87` is a direct conflict). Move body parser to `app.use('/api', express.json(...))` or mount Express routes first and JSON parser only inside routers.
   - Request body size limits: with Express body parser removed from Start paths, Start's `Request.json()` reads whole body with no 32kb cap — add a lightweight size guard middleware (`Content-Length` cap plus stream byte counting on `/_serverFn` POST bodies, mirroring the 32kb default and 256kb `/api/analysis/game/cache` rule in `server/src/index.ts:80-87`).
   - Must preserve JSON 404s for `/api/*` and cheap plain 404s for missing file-like URLs:
     - Mount Express `app.use('/api', ...)` JSON `404` handler **before** Start's catch-all handler. Otherwise `GET /api/typo` reaches Start's router and returns `404` with `content-type: text/html` (we observed this same HTML 404 behavior on `/favicon.ico` in our spike) instead of Express's today's `{ error: 'Not found' }` JSON (`server/src/routes/spa.ts:56-58`).
     - Missing asset URLs with extensions (`/.env`, `/wp-config.php`, missing `/favicon.ico`) get routed to Start's document matcher and render a full HTML 404 document (`text/html`), unlike today's `shouldServeSpaShell` (`path.extname === ''` in `server/src/spa.ts:4`, returning `res.status(404).type('text/plain')`). Forward to Start in Express only when `req.path.startsWith('/_serverFn/')` or (`path.extname(req.path) === ''` AND `req.method`/`GET` document paths match desired SSR surface). Crawler file probes then return cheap `text/plain` 404 from Express and never run SSR on the 0.2 vCPU box.
   - Legacy canonical redirects (`getLegacyRedirectPath`, `getCanonicalRedirectUrl` in `index.ts:120–137`): keep mounted **before** Start handler (with `http.createServer(app)` in front); Express middleware runs first and returns 301. We verified Express route `/legacy-db` returned real HTTP `301` `location: /database` immediately and never hit Start.

### 3.6 Streaming SSR

**What it adds over buffered `renderToString`**
- Server flushes the document shell and above-the-fold route markup as soon as awaited loader data and initial render boundary are ready, while slower non-critical data continues resolving on the server and is streamed later in the same response. `<Suspense>` + `<Await>` (or React 19 `use()`) renders fallback immediately, replacing it when resolved — without client-side refetching and without giving bots placeholder-only content (by default).

**Measured details from spike:**
- Browser request `/`: chunk 1 containing `<nav>` and document `<head>` arrived at **2 ms**; second arrival with `slow-value` arrived at **~604 ms** (6 readable stream chunks in first group, 8 total). Browser sees immediate full document header and hero content; slow panel resolves later in stream (`<script>` updates Stream's deferred promise resolver AND sends patch markup).
- Googlebot request `/`: bot-detection policy held first byte until ~606ms and served complete content all at once. `defaultStreamHandler` default bot detection handles Googlebot semantics fine for simple UA strings (`bot`/`Googlebot` user agent detection by Start) — ensure legitimate crawlers must not be spoofed into wrong cache entries at CDN edge (private/public cache `Vary` — no shared caching of HTML currently, `no-store` matches). Overriding bot policy uses `createStartHandler({ handler: defaultStreamHandler, ssr: { streaming: ... } })` — **flagged experimental** in current official docs.
- Rendering `notFound()` in loader vs slow stream:
  - Loader-thrown `notFound()` after one suspense stream has already begun HTTP response (status sent as 200) risks **status already committed = cannot become 404**.
  - Because TanStack Router waits for route loaders to resolve before rendering component and starting `defaultStreamHandler`, awaiting an entity lookup in `loader` before returning (and throwing `notFound()` / `redirect()` there) happens before HTML header/stream commits (we verified `/puzzle/999` returned real 404 status and rendered `notFoundComponent`). Only promises *returned unawaited* inside loader data defer HTML/body past commit. Rule: put not-found / auth checks on awaited loader `Promise`s, never inside a deferred background promise.

**Trade-offs**

- Full streaming only helps where content on page genuinely has slow independent server sources. ThaiChess per-user work is mostly localStorage (`puzzleProgress`, `lessonProgress`) and tiny indexed Turso queries — queries resolve in ~tens of ms. Splitting static puzzles/leaderboards into streaming Suspense boundaries adds **complexity, extra inline script stream payload, and re-layout risk (CLS)** for little perceived gain on 0.2 vCPU unless a specific loader is genuinely slow (e.g., external AI tablebase/opening stats cache miss).
- Font/CSS head order: streamed chunks can insert CSS/links things inside streamed boundaries — keep critical `@fontsource` font URLs and root CSS link in root `head()` stable (we used standard `?url` CSS import like official `start-basic`, which emitted `<link rel="stylesheet" href="/assets/app-...css">`).
- If Northflank's `istio-envoy` edge or response buffering delays flush until completion, streaming offers little client-visible benefit; verify with `curl -N` on preview deployment before promising streaming UX wins.

---

### 3.7 Explicit server-only boundaries and leak protection

**What worked in spike (verified)**
- File `src/server/catalog.server.ts` starts with `import '@tanstack/react-start/server-only'`.
- `createServerFn` handlers import it directly. Client bundles get RPC stubs (`i0(url) -> fetch('/_serverFn/...')` function in minified client JS), and those imports are pruned from client bundles.
- We grepped all emitted `dist/client` JS for server-only catalog strings and `server-only-nonce-ok`: **none present**, while SSR HTML included server-side handler result strings.
- Helper `createServerOnlyFn` inside `src/server/functions.ts` loaded private helper `getInternalNonce()` inside server loader and threw on client execution if ever called from client bundle — exact client-side stub `createServerOnlyFn() functions can only be called on the server!` seen in bundle.

**Caveats teams underestimate (Doc + measured)**

1. **Import protection defaults:** dev mode (`import.meta.env.DEV` / Vite dev server) uses **`mock` behavior** (replaces violated import with mock Proxy and warns, does not fail dev), whereas **build mode fails with an error** (`build: 'error'` default). Running `npm run build` in CI catches real leaks, and we verified `npm run verify:import-protection` failing build on a deliberately leaked import (`listGames` called directly inside client component render). We also found config schema supports `importProtection: { behavior: { dev: 'error', build: 'error' } }` — recommended aligning both modes to `'error'` so developers see errors immediately instead of "mock functions" working spuriously during dev and failing in production build.
2. **Compiler pruning vs residual reference:** official Import Protection docs show a trap:
   - Inside `createServerFn().handler(...)` (or `createServerOnlyFn(() => ...)`), server-only imports are inside compiler-recognized boundaries tree-shaken away in client bundle.
   - A normal helper function in the same file (outside `createServerFn`) that calls server DB code **stays in module graph and leaks server code into bundle even if only imported by one component elsewhere** unless all its callers are inside server boundaries. Import protection is your safety net for this — which is why keeping `.server.*` suffix naming on all DB/domain modules imported from route folders matters.
3. **The `GameManager` module-instance duplication trap (major measured gotcha):**
   - `server/src` is compiled with `tsc` **`module: "commonjs"`** (`server/tsconfig.json` — 22 lines, confirm line 4 `"module": "commonjs"`).
   - Start's SSR build output (`dist/server/server.js`) is an **ES module** built by Vite 8 rolldown which **bundles local TypeScript imports** (`../../server/src/gameManager.ts`, `mockBackend/store.mjs` etc.) into its own bundle chunks instead of importing Node's CJS `require('./gameManager')`.
   - Result in our spike when `server.mjs` and a server function both imported `mockBackend/store.mjs` without special sharing:
     ```
     Express instanceToken: "mod_ae03bbld", movesBroadcast bumped to 1 through Express POST
     Start SSR rendered instanceToken: "mod_kp737uj8", movesBroadcast still 0
     ```
     Two **different module instances** of the `store` existed inside one Node process! If Start SSR loaders or server functions import `gameManager.ts` or module-scope `const gameManager = new GameManager()` state directly, they will not see the live games created over Socket.IO in Express's instance.
   - Fixes (choose deliberately per module):
     - Prefer **shared stateless service modules** for request data (pure SQL functions on `server/src/database/*`), with `db` `@libsql/client` either externalized (`ssr.noExternal` omit Node `@libsql/client` which Vite externalizes by default because it stays in `node_modules`) or instantiated via shared module URL / global symbol so libsql connection pool is shared too.
     - For truly process-singleton runtime state like `GameManager` (`server/src/index.ts:196` `new GameManager()`): instantiate or expose it from **one owner in `globalThis[Symbol.for('thaichess.gameManager')]`** (or inject Express `gameManager` instance into a mutable holder consulted by Start server functions/domain services, set after Express creates `gameManager` before accepting requests) — proven in spike: memoizing on `globalThis` Symbol made Start SSR read `movesBroadcast = 1` matching Express's exact `instanceToken`.
     - Alternative: don't import `gameManager.ts` into Start functions at all. Let `ssr` for game state call Express DB read model (`getSavedGame(id)` from DB) and let sockets/live room state merge on client (game for spectators/replay already DB-backed after completion). Cleanest separation: Start loaders read persisted data; Express/Socket handles live memory.

4. **CJS + ESM output packaging subtlety for Docker/migration PR:**
   - Plain `vite build` writes `dist/server/server.js` (without `.mjs`). It is ESM syntax (`export default server`).
   - Node identifies module format of `.js` from nearest `package.json` `type`.
   - Output `server.js` sits under binary choice:
     - under `client/dist/server/server.js`, nearest package.json is `client/package.json` (which already has `"type": "module"` — confirmed at `client/package.json:5`) → treated as ESM naturally;
     - under a hoisted root path (`server/dist/...` or `dist/server/server.js` outside `client/`), root `package.json` has **no** `"type": "module"` → Node treats `.js` as CommonJS and import fails on ESM syntax.
     - Always make format explicit via an explicit absolute file URL passed to dynamic `import()` (or write `package.json` `{"type":"module"}` or configure output extension `.mjs`) inside our CJS `server/dist/server/src/index.js`. Node 22 supports dynamic `import()` of ESM from CJS (our `await import('./dist/server/server.js')` pattern is inside an async function / top-level ESM in our `.mjs` server script). Verify Node 22 `tsc` CJS runtime path in Docker — avoids trivial deployment startup `SyntaxError: Cannot use import statement outside a module` crashes.

---

### 3.8 SSR mode per route (`ssr: true | 'data-only' | false`)

Selective SSR control (`ssr` route property, `defaultSsr` global Start option in `src/start.ts`, functional callback form) is one of Start's clearest strengths.

**Measured mechanics in our spike** (plus official [Selective SSR doc](https://tanstack.com/start/latest/docs/framework/react/guide/selective-ssr)):

| Route | Option | Loader runs on server? | Component markup in initial HTML? | Initial HTML shows |
|---|---|---|---|---|
| `/puzzle/$id` | `ssr: true` | Yes | Yes (board title, rating, side-to-move) | Full page markup + `<title>` from loaderData, serialized `loaderData` for hydration |
| `/analysis/$gameId` | `ssr: 'data-only'` | Yes | **No** | Route `pendingComponent` HTML (`analysis-pending`), **serialized loader data IS embedded** (`l: { gameId: 'g1', seedRows: 3 }`), client renders component after mount with `useLoaderData()` |
| `/game/$gameId` | `ssr: false` | **No** (runs on client during hydration if defined) | **No** | Generic/pending markup: Start rendered route's `pendingComponent` (`game-ssr-fallback`) even though loader absent. In dehydrated router state route status serialized as `"pending", ssr: false`. Component runs purely in browser (`localStorage` read succeeded, Socket.IO connected). |

Made in real Chromium:
- Both `ssr: 'data-only'` and `ssr: false` rendered `pendingComponent` into server HTML (`analysis-pending`, `game-ssr-fallback`). Navigation of route links in client (`<Link>`) also triggered correct route loading and status states without full document reload.

**Important rules and limitations (Doc)**
- **Mode inheritance only tightens downward.** If a parent route sets `ssr: false` (or `defaultSsr: false` in `start.ts` exists, except inheritance nuance: `defaultSsr` is global default, parent `ssr: false` makes child inherit `false` even if child explicitly writes `ssr: true`!), descendant routes CANNOT override back to `true`. Therefore **do not put `ssr: false` on `__root.tsx`** if you want any SSR at root — always keep root default `ssr: true` (or omit) and set specific `ssr: false` on leaf lay-outing. Also note inheritance trap for layout-only modules (`createFileRoute('/play')`) that wrap child routes: setting `false` on a layout silently disables SSR on every nested child.
- **Functional `ssr` receives `{ params, search }` with status union** (`{ status: 'success', value } | { status: 'error', error }`), runs only on server, stripped from client bundle. Useful for a route like `/viewmode` depending on `?mode=print`/`?embed=1` (`search.value?.print ? 'data-only' : true` under `if (search.status === 'success')`), or deciding bot-only SSR dynamically. Use sparingly: conditional HTML can add cache variance if behind a CDN, though our HTML is `no-store`.
- **`pendingComponent` required for good `ssr: false` loading UX + SEO on false routes:**
  - First route with `ssr: false` or `ssr: 'data-only'` renders `pendingComponent` (or `defaultPendingComponent`) as server fallback, and that fallback stays up on client for at least `minPendingMs` / `defaultPendingMinMs` (Official Selective SSR Fallback Rendering note: fallback displayed at least `minPendingMs` on client during hydration to avoid flash). If neither is set, server HTML renders empty shell fragment — terrible on first load for live game. Define realistic `defaultPendingComponent` or per-route skeleton that matches client layout dimensions (avoid board-size shift / CLS!).
- **Selective SSR is NOT partial SPA mode for URL loaders on `ssr: true` children underneath `ssr: false` parent** — inheritance prevents descendant upgrades, so route tree grouping matters.

---

### 3.9 "Target the deployment runtime without changing the application model"

**What is genuinely true (verified):**
- Route modules (`createFileRoute`, `validateSearch`, `loader`, `head`, `ssr`, components) are **runtime-agnostic** because Start compiles for two environments (browser + SSR `fetch`) and delegates hosting concerns to build adapters (plain `vite build` + Node adapter / `srvx`, or `nitro()` targeting Node/Railway/Vercel/Vercel Functions, or `@cloudflare/vite-plugin` for Cloudflare Workers).
- In our spike we did not write `nitro()`; we copied official `custom-basepath` Express embedding pattern (`toNodeHandler` on `serverEntry.fetch`), and all feature tests (routing, loader, serverFn, SSR modes, streaming, search params, CSRF) worked on a standard Node `http.createServer` on port 3000 alongside Socket.IO.
- Nitro's build-once target switching would similarly change `vite.config.ts` and `start` script without changing route code.

**What is NOT promised (and fails on ThaiChess)**
- Server functions and loaders run using **the host runtime's capabilities**:
  - Socket.IO `new Server(httpServer)` (`server/src/index.ts:71`) requires a long-lived Node TCP HTTP server with upgrade handling — not available in Cloudflare Workers or Vercel Edge isolates (which offer `Request -> Response` only, plus specialized Durable Objects for WebSockets that require a different server design).
  - Server code imports Node-only modules in reachable engine graph: `node:worker_threads` in `server/src/botSearchPool.ts:1` and `botSearchWorker.ts:1` and `child_process.spawn` in `server/src/fairyStockfishBinary.ts:3`, all imported via `server/src/engineGateway.ts:31–33` even when those server-engine features are gated off in production by env flags. `fs` and local `DATA_DIR` file SQLite modes (`server/src/database/connection.ts`) likewise tie code to a persistent filesystem machine. Remote Turso (`@libsql/client` over network) works on Workers in its Web client mode, so Turso DB itself is *not* the blocker — the Node HTTP/socket/process model is.
  - Optimistic route-level portability (`createFileRoute`, `head`) still fails for backend routes importing `server` Domains unless server boundaries are refactored to use host-appropriate packages and injected services — *that* code change is changing the backend side of the application model.
- Even staying on Node, **process model (single process vs multi-instance horizontal scale) IS part of our application model**: `GameManager`, matchmaking queues, presence sockets, bot search pool are in-process singletons. Moving from Northflank 1 container to horizontally scaled or serverless Node containers breaks sticky room assumptions. TanStack Start's runtime portability slogan works **when your backend capabilities match the target**. Keep Northflank 1-instance Node container and that requirement stays intact — specifically because Northflank runs Docker with long-lived Node.

---

## 4. Recommended `ssr` mode per route for ThaiChess

Grounded in `client/src/lib/routes.ts`, `client/src/App.tsx`, and `server/src/appRoutes.ts` + `server/src/routes/spa.ts` (`entityExists` 404 contract we must preserve so Google doesn't re-index soft-404s):

| Route family (current paths) | Recommended `ssr` mode | Loader / data boundary rule | Why |
|---|---|---|---|
| `/`, public marketing/how-to pages (`/about`, `/what-is-makruk`, `/how-to-play-makruk`, `/chess-to-makruk`, `/makruk-strategy`, `/kramnik-plays-makruk`, `/play-makruk-online`) | **`ssr: true`** | Loader reads only public static data / cached leaderboard counters. `head()` maps existing `shared/seo.ts` specs for path. | Core SEO traffic + real rich HTML matching our React tree. Replace `seoHtml.ts` snapshot strings & regex with real component render. |
| `/puzzles`, `/puzzle/$id` (public puzzle viewer) | **`ssr: true`** for `/puzzles` and `/puzzle/$id` | Loader awaits `getPuzzleFn` (reads `seoPuzzleSource` / server puzzle lookup, no user-specific learning progress). Throw `notFound()` for non-numeric or missing ID (preserve `spa.ts` 404 behavior). User `puzzleProgress`/hint state loaded client-side after mount only. | SEO pages get real board and puzzle metadata in HTML without embedding user-specific localStorage state in hydration payload. |
| `/puzzles/daily`, `/puzzles/streak`, `/training/coordinate` | **`ssr: false`** (or `'data-only'` on `/puzzles/daily` later once loader data stable) | Avoid loaders or loaders returning non-critical stub data; local streak/progress hydrate client-only via localStorage inside effects. Give accurate skeleton `pendingComponent`. | Daily streak timing, `mode` query behavior (`mode=random` redirects), browser audio/progress files, localStorage guest session. Saves SSR complexity and hydration mismatch risk. |
| `/lessons`, `/lessons/$id` (and `/course`, `/course-path`, `/learn` redirects remain Express 301s to canonical path) | `/lessons` **`ssr: true`**; `/lessons/$id` **`ssr: true`** if lesson body renders from static copy without `localStorage` during initial render, otherwise `ssr: false` in first pass | Lesson copy is deterministic static text (`lessonContent.th.ts`, `lessonCopy.ts`), while progress/unlock flags live in browser storage. Load progress only after client mount. | Static lesson text indexable; progress/unlock state local. |
| `/games`, `/leaderboard`, `/database` (game database) | **`ssr: true`** (or `'data-only'` if pagination relies on interactive filters with heavy state)| Loader preloads existing query keys via `queryClient.ensureQueryData(gamesQueryOptions({ search }))`, `validateSearch` Zod with `.catch` + `stripSearchParams` (see 3.2). Do NOT use relative `fetch('/api/...')` directly in server loader — wrap `games` DB query in `createServerFn` importing DB logic from externalized/shared module. | Fast first render and SEO visibility of latest games & top players; query filters become real deep-linkable URLs with typed guards. |
| `/player/$id`, public `/study/$studyId` (and `/study/$studyId/$chapterId` public viewer) | **`ssr: true`** (viewer) | `beforeLoad`/loader checks DB existence (`getPublicPlayer`, `getStudyDetails` with `visibility !== 'private'`) and throws `notFound()` — keep the `spa.ts` `entityExists` semantic. Public-only fields, no private study fields. `head()` builds existing `shared/seo.ts` title/canonical for study & players. | Preserves verified public metadata and 404s while showing real public profile/study header. |
| `/studies` (study list), `/openings` | **`ssr: true`** or **`'data-only'`** (whichever proves simpler in components) | `validateSearch` schemas for query/filter tabs; private saved studies sections gated client-only (`ssr: false` subcomponent or `ClientOnly` via conditional render inside component after `useEffect` mount — use `<ClientOnly>` helper from TanStack Router). | Filters and public list benefit from SSR; private saved draft chips stay client-only. |
| `/analysis`, `/analysis/$gameId`, `/study/* /edit` | **`'data-only'`** (after verifying component works on client hydration without loader conflicts) or **`ssr: false`** | Loader only fetches persisted game PGN or saved analysis cache from DB — **zero engine analysis**. Browser-only board review analysis pool runs in effect via existing client WASM logic. | Board editor/analysis uses localStorage/IndexedDB, WASM workers, canvas. If `analysis` client logic expects mount-first before touching `localStorage`, `ssr: false` plus `pendingComponent` is simplest and safer. |
| Live games and live rooms: `/game/$gameId`, `/spectate/$gameId`, `/local`, `/bot`, `/quick-play`, `/watch` | **`ssr: false`** | Omit route `loader` so Socket.IO owns game state join on mount; no `localStorage` reads during render; join room on client socket connect as today. Meaningful `pendingComponent` skeleton with fixed board dimensions and Thai status text. | Gameplay state comes from sockets. SSR cannot see live `GameManager` properly anyway (see singleton duplication risk) and adds latency to initial game join. For social-OG titles on game URLs, use lightweight server `head` metadata from a simple DB title lookup even while `ssr: false`. |
| Auth/account: `/login`, `/2fa`, `/account`, `/settings/board-pieces` | **`ssr: false`** | Login/status form reads search `?redirect=` safely (open-redirect protection existing in `loginReturn.ts`), localStorage last user identifiers loaded only on client. User account private query never enters SSR HTML hydration payload. | Zero private user data serialized into shared HTML; complete avoidance of session-cookie cache leak. Forms remain small JS loads. |
| Unmatched routes / unknown entities | Router default 404 via `notFound()` / `.notFoundComponent` with `head()` `robots: 'noindex, follow'` meta | Express must NOT swallow 404s into 200 SPA shell. Express 404 fallback handler for `/api/*` must respond JSON before Start handler (see 3.5) and extensionless-only delegation to Start prevents `.php`/file probes burning SSR CPU. | Preserves hard-earned Google Search Console health behavior documented in `server/src/routes/spa.ts:53–56`. |

---

## 5. How hybrid routing in one Express process would look if we adopt Start incrementally

No need to throw away `client/index.html` on day one when moving public pages only. Two clean phases inside one `http.createServer(app)` process:

1. Express begins with all existing middleware:
   - `trust proxy`, `getAllowedCorsOrigins` CORS on API/socket only (Start same-origin requests don't need permissive CORS), security headers (`nosniff`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `CORP: same-origin`) and COOP/COEP on HTML doc responses (note COOP/COEP not needed on `/api/json`? Today `index.ts:220` applies COOP/COEP globally — keep exact current header behavior until verified).
   - `/api/health`, `/api/auth/*`, all `create*Router` router mounts in `server/src/index.ts:431–457`, `createSeoRouter()` (`/robots.txt`, `/sitemap.xml`, SEO endpoints). Legacy alias API for Express browsers/tools untouched.
   - `express-rate-limit` API limiter for `/api/` plus (if Start uses server functions) `app.use('/_serverFn', rpcLimiter)` for RPC endpoints.
   - **Route-scoped** `app.use('/api', express.json({ limit: '32kb' }))` (not global!) — fixes the `Body is unusable: Body has already been read` conflict with Start serialization. Also add body-size cap guards on `/_serverFn` requests (or middleware inside Start).
2. Express serves `dist/client` static assets (`express.static(clientAssetsDir, { index: false })`).
   - Legacy SPA static assets already keyed with hashed filenames under `/assets` — note legacy `SPA_HTML_CACHE_CONTROL` forbids caching HTML because hashed `/assets/*` nodes get removed by deploys. Same rule applies to Start HTML: keep `Cache-Control: no-cache, no-store, must-revalidate` (or `private` if personalized) via Express or `src/server.ts` response header wrapper. Do **not** put `immutable` on HTML.
3. Request handler table:
   - Dev: Express calls Vite `middlewareMode: true` and delegates HTML paths via `vite.middlewares` / `ssrLoadModule`.
   - Prod: `const { default: startEntry } = await import(pathToFileURL(resolve(startServerBundle)).href)`.
   - Path allowlist: Express handler checks:
     - `req.method === 'GET' || req.method === 'HEAD'` for documents; allow body methods through to Start too **only** if `req.path.startsWith('/_serverFn')` (Start server functions POST to `/_serverFn/...`!).
     - For documents: if `req.path` matches migrated Start public route allowlist, or prefix matches Start paths, forward to `toNodeHandler(startEntry.fetch)`; else if `!path.extname(req.path)` or `req.path` search paths, serve legacy `client/dist/index.html` via `renderSeoHtml` and `isKnownAppPath` as today (so `/game/*`, `/local`, `/bot` run old fast zero-SSR `GamePage` unchanged!).
     - Start's router claims only its mounted file routes; **don't** let Start's catch-all 404 start erroring on legacy-only routes served by legacy SPA: use the Express path allowlist as the splitter *before* Start receives the request. That allows `/puzzle/2` to be SSR'd by Start while `/game/abc` still serves legacy Vite React app seamlessly in Phase 1!
   - Downside of Phase 1 split shells: clicking `<a>`/`Link` from a Start-rendered page into a legacy path triggers **full page reload** (browser goes through Express to old SPA `index.html`). That's acceptable even desirable for transitions from public catalog (`/puzzles`) into a live play session (`/quick-play` or `/game/...`) where a clean player mount handshake happens anyway — and avoids two routers coexisting inside one DOM. Accept explicitly; plan final cutover phase only when ready to port leftover routes or keep long-term split if clean public/app separation serves product.

**Two-build packaging detail for Express-allowlist split:** plain Start `vite build` without route `index.html` output does **not** produce `dist/index.html` for legacy SPA routes (`ls dist/client` in our spike showed only `assets/`). If Phase 1 uses an Express path allowlist to route somepaths to Start SSR and others to today's full React Router SPA (`App.tsx` with its `BrowserRouter`), you must produce two browser builds (e.g., keep a separate `vite.spa.config.ts` emitting `client/dist-spa` with `index.html`, and a `vite.start.config.ts` emitting `client/dist`) — or assign `express.static` for all static/public assets once and pass user routes to their respective HTML renderers. You cannot drop an existing `react-router-dom` component subtree inside a TanStack `RouterProvider` tree: its `useParams`/`useNavigate`/`BrowserRouter` hooks would throw without a `react-router-dom` Router context above it. Keep SPA-only subtrees mounted inside legacy `BrowserRouter` inside the SPA `index.html` document, and split them from Express per URL during transition.

Extra data-access constraint in Option B / incremental phases:
- Start server functions live in their own server bundle. Vite externalizes `node_modules` (`@libsql/client`, `better-auth`, `drizzle-orm`), so Turso connection objects come from standard runtime if initialized in server bundle (`@libsql/client` uses native `.node` addon / native bindings which aren't imported into client bundle due to server-only imports stripped by `createServerFn`). Verify `.server.ts` DB modules use `createClient` from `@libsql/client` cleanly and do **not** share raw `stateful sqlite connections` across CJS boundaries unexpectedly.
- When importing functions from `server/src/database/*` inside `src/server/*.server.ts` handlers:
  - Keep all module singleton instantiation (`initDatabase()`, migration runs, `ensureIndexes`) owned by `server/src/index.ts` startup and **idempotent** before HTTP starts — do NOT call `initDatabase()` inside every server function.
  - Remember `GameManager` instances should not be imported for ephemeral runtime state from both places (use shared injected singleton reference as described in 3.7 point 3, or query DB). Verified principle in spike with `globalThis` symbol.

---

## 6. Testing, CI, and tooling impact

### What must be updated when moving from Spa to file routes

- `package.json` root workspaces / CI:
  - In Option B single workspace conversion, `@tanstack/react-router` and `@tanstack/react-start` move into `client/package.json` and `react-router-dom` can be removed once last import gone. Our spike intentionally used an isolated `spikes/tanstack-start/package.json` and `package-lock.json` so root workspace lockfile was not altered during research.
  - Keep Node `>=22 <23` engine constraint. We tested locally on system Node `26.7.0` (environment default); recommend also doing one Docker build check on Node `22` before targeting production — Start 1.x supports Node 22 (official Node 22 `.nvmrc`/`engines` baseline widely documented; AI note: verify `srvx` Node 22 compatibility in actual Docker build — `srvx` ^1 supports Node `>=20`/`22` fine; flag we ran containers locally on Node 26 and have not run Docker build). Do not let that uncertainty pass unchecked: call it out in verification report.
- `Dockerfile`:
  - Currently `RUN npm run build --workspace=client && npm run build --workspace=server`, copies `client/dist` and `server/dist`, runs `node server/dist/server/src/index.js`.
  - If client emits `dist/server` + `dist/client`, Dockerfile must copy **`client/dist` (the whole folder, including `server/` subfolder)** — currently `COPY --from=builder /app/client/dist ./client/dist` already copies the whole `client/dist` directory, including our nested `dist/server/server.js` and `dist/client/` — paths then shift to `client/dist/client` + `client/dist/server/server.js` if nested layout. Configure Start build output or Express paths explicitly so `clientDist` looks at `client/dist/client`. Keep `client/public/engines` and `/fonts` copied by Vite publicDir (Vite's `publicDir` for client workspace root resolves relative to `client/`, so building from `client` cwd puts public copies in expected location).
  - Run `prepare:engine` before client build (already in client `build` script — point script to run `prepare:engine && vite build` rather than `vite build` alone so `public/engines/stockfish.wasm` is created/copied into `dist/client/engines`!).
  - Sentry sourcemap flow: client sourcemap upload plugin environment-scoped; server bundle upload include `client/dist/server` source maps into server Sentry project (`makruk-server` exists in `${LOG}` Docker line 38 `project: makruk-server` upload `server/dist` uses CLI upload path, so upload SSR server bundle to same `makruk-server` project or a dedicated SSR project with clean release tag, and ensure `tsc` sourceRoot comments don't clash when bundling SSR).
- Existing test commands required by `AGENTS.md`:
  - `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run test:e2e`.
  - For Start: `tsc` on client must have `src/routeTree.gen.ts` generated before typecheck, or routeTree committed. `tsr generate` (from `@tanstack/router-cli`) can run in `pretypecheck`/`prepare` step if not committing generated tree. Keeping `routeTree.gen.ts` gitignored (our spike `.gitignore` ignores `src/routeTree.gen.ts`) means running bare `tsc -b client` in fresh checkout/CI without running `vite build` first will fail with "Cannot find module './routeTree.gen.ts'" — **CI order must run `# Generate route tree` before `typecheck` or commit generated file. Do decide this governance choice up front.**
  - Tests: 73 test files use `MemoryRouter`/`BrowserRouter`; Vitest browser mode vs jsdom SSR warnings (`renderToReadableStream` tests separate). Component tests can use TanStack Router's `createRouter({ routeTree: createRootRoute().addChildren... })` or `createMemoryHistory` wrapper utility (`getRouter({ history: createMemoryHistory({ initialEntries: ['/...'] }) })` pattern).
  - E2E: 14 Playwright spec files in `client/e2e`. Add targeted specs:
    - SSR HTML from server for `/` and `/puzzle/2` has `<h1>` and `<title>` before JS runs (`page.route` block JS OR `curl`-style `request.get` check).
    - Hard reload direct load of `/database?page=2&filter=rated` hydrates without console errors and shows exact search summary.
    - Live socket game create → join → move → clock tick → rematch end-to-end (must pass unchanged with COOP/COEP active and `ssr: false`). Existing `client/e2e` game tests cover much of this — run them as gate.
    - Service worker update path test: install new SW version, navigate between Start SSR route and legacy SPA route offline/online, confirm no cache-data bleed between users and no infinite chunk reload loop (`client/src/lib/chunkLoadRecovery.ts`).

### Specific QA follow-ups before any SSR cutover

1. **Service Worker overwrites its offline `'/'` cache key with every 200 navigation (`client/public/sw.js:59-66`) — fix BEFORE any personalized SSR:**
   ```js
   if (request.mode === 'navigate') {
     event.respondWith(
       fetch(request).then((response) => {
         if (response.status === 200 && response.type === 'basic') {
           const copy = response.clone();
           void caches.open(CACHE_VERSION).then((cache) => cache.put('/', copy));
         }
         return response;
       })
       // ... offline fallback does: cache.match('/offline.html') || cache.match('/')
     );
   }
   ```
   Today that overwrites `'/'` with user-agnostic SPA shell HTML (safe because HTML never carries user-specific content). If we ever server-render session-specific HTML (e.g. a signed-in `/account` page with profile data in HTML or dehydrated Query/loader payload), visiting `/account` stores *that HTML* under the `'/'` key. Later an offline navigation on the same browser profile to another page falls back to `cache.match('/')`, serving the signed-in user's cached HTML to whoever opens the browser offline. Also on cold cache `sw.js` precaches `/` HTML fine (`sw.js:8-11`) using old entry asset parsing `/assets/*` — our Start asset paths live under `/assets/` (kept consistent), which works with that regex.
   - Fix plan: keep SSR'd root chrome HTML **public-only** (user session UI loads client-side), or change navigation caching to key by `request` (`cache.put(request, copy)` only for explicitly public non-personalized routes) and bump `CACHE_VERSION` (`thaichess-static-v4` → new name) so old cached entries expire cleanly.
   - Fallback `cache.match('/offline.html') || cache.match('/')` (`sw.js:73`) already exists and returns real `offline.html` first for network error, so worst case offline fallback is `/offline.html` when precached successfully; the `'/'` key risk shows when offline cache lookup or code paths request `'/'`, and avoids stale SSR HTML drift. Either way, keep cached HTML strictly non-personalized.

2. **Pending fallback minimum display time (`minPendingMs` / `defaultPendingMinMs`):**
   - Official [Selective SSR](https://tanstack.com/start/latest/docs/framework/react/guide/selective-ssr) docs note: for the first route with `ssr: false` or `ssr: 'data-only'`, SSR renders `pendingComponent` (or `defaultPendingComponent`), and on the client during hydration that fallback is displayed for **at least `minPendingMs`** (or `defaultPendingMinMs` if not configured), even if the route has no `beforeLoad` and no `loader`. We confirmed server-rendered fallback HTML in our spike; verify `defaultPendingMinMs` configured (or set explicitly e.g. `defaultPendingMinMs: 0`/`100` after testing) on Northflank production build so fast board loads don't hold an arbitrary artificial splash delay. Useful place to preserve Theme/layout smoothness on live game entry: keep `game.$gameId` `pendingComponent` a board-frame skeleton that appears immediately and melts into the real board without geometry shift.

3. **Theme boot script (`theme-boot.js` class-attribute sync):** `client/public/theme-boot.js` sets pre-paint theme classes/flags on `<html>` before React. Keep `suppressHydrationWarning` on `<html>` in `shellComponent` and `<link rel="stylesheet">` refs in `head()` stable so React does not warn on `html` className mismatch when theme-boot adds classes to `<html>`.

4. **i18n + cookie consent determinism at hydration:**
   - Resolve language from request cookie (set alongside `localStorage['thaichess-lang']`) on SSR and client first render — never from `navigator.language` or `localStorage` during `useState` initial value when SSR markup already rendered a different language.
   - Render AnalyticsConsent banner / PostHog init only after client effect mount (transient SSR banner consistency) and keep PostHog opt-in behavior exactly matching ADR-0003 (`docs/adr/0003-posthog-privacy-analytics.md`) regardless of SSR. Disable PostHog/autocapture on SSR shared public documents by default.

---

## 7. Verification summary for this research

To reproduce every measured result above:

```bash
cd spikes/tanstack-start
npm ci
npm run build                      # client + ssr Vite production build + tsc --noEmit
node verify.mjs                    # Node HTTP + Socket.IO client: SSR modes, 404s, search params, streaming timing, CSRF/auth/Zod errors, singleton sharing
node verify-import-protection.mjs  # expects build failure on server-only import leak + clean rebuild
PLAYWRIGHT_CORE_PATH=... CHROMIUM_EXECUTABLE=... node verify-browser.mjs  # real Chromium hydration, 0 SSR re-fetches, SPA RPC click, Socket.IO game route
```

Spike environment when measured:
- Node `v26.7.0` (`npm` `11.19.0`), Linux x64.
- Vite `8.4.6`, `@tanstack/react-start` `1.170.3`, `@tanstack/react-router` `1.172.1`, `@tanstack/react-query` `5.108.10`, `@tanstack/query-core` `5.108.10` (deduped single copy), `@tanstack/react-router-ssr-query` `1.167.4`, `react` `19.2.4`, `react-dom` `19.2.4`, `zod` `4.6.7`, `express` `4.22.3`, `socket.io` `4.8.4`, `srvx` `1.0.11`, `seroval` `1.9.14`. React, Query, Zod, Express, Socket.IO versions here are all identical to root `package-lock.json`.
- Chromium 1255 via Playwright core 1.65.2 binary, headless, against production `NODE_ENV=production` server.

Also checked and not modified:
- Root `package.json` workspaces unchanged; root `package-lock.json` unchanged.
- `client/`, `server/`, `shared/`, `Dockerfile`, `.github/` left untouched.
- Remaining root AGENTS.md required checks (`npm run lint`, `npm run typecheck`, `npm test`, `npm run build`) were not run over the repo because root `node_modules` is not installed in this worktree and we changed no workspace code; `spikes/tanstack-start` ran its own `tsc --noEmit`, `vite build` and all verification scripts green.
