# Home hot-path consumer table

Scope: anonymous first visit to `/` in production, default Thai locale, empty localStorage.
Includes the Express `/` HTML response, static `/assets/*`, initial module download/eval,
React render/providers/effects, first paint, `window.load`, and early post-load work.

| Work on hot path | Result produced | Consumer(s) in code | Action (remove / run once / defer / optimize / keep) and why |
| --- | --- | --- | --- |
| Express middleware chain for `/` (CORS, JSON parser, correlation id, security headers, canonical redirect, COOP/COEP, static, SEO router) | Security/trust headers, correlation id, canonical redirect, WASM isolation headers | Browser, `index.ts` error handler, WASM engine workers, crawlers | keep — trust-boundary, COOP/COEP isolation, and canonical/SEO behavior must stay. |
| Cold-process `seo-prerender.json` manifest read/parse in `createSpaRouter` (original closure memoizes after first non-home prerender check, but `/` also touched `readPrerenderMap()` when there was no home markup) | Parsed prerender markup map (~834 KB JSON) | Prerendered non-home SEO routes (`/how-to-play-makruk`, etc.); `normalizedPath !== '/'` is only checked on routes with markup | defer — never load or consult the manifest on `/` (`prerender: false`); still lazy-load it once only when a non-home route needs prerender lookup. |
| `renderSeoHtml(template, '/', baseUrl)` runs per request | Final HTML head + Thai SEO snapshot + JSON-LD | Browser first response, Googlebot/crawlers | run once — cache rendered home HTML per `baseUrl` (host) and serve cached brotli/gzip variants so repeated visits skip SEO rendering and keep identical canonical output. |
| `entityExists('/')` runs four entity regexes per request | Boolean/null for dynamic entity routes | SPA 404 handling for `/puzzle/:id`, `/game/:id`, `/player/:id`, `/study/:id` | optimize — short-circuit paths that cannot be entity routes. |
| Static `/assets/*` served raw by `express.static` | Entry JS (660 KB), CSS (161 KB), lazy chunks, fonts | Browser module download/eval, styles, lazy routes | optimize — emit `.br`/`.gz` at build and serve the negotiated precompressed variant; keep immutable cache headers. |
| `main.tsx` + `i18nRuntime.ts` both call `preloadDetectedTranslations()` | Thai catalog promise/import | `I18nProvider`, `translate` consumers | remove duplicate — keep one promise chain. |
| Full Thai/English translation catalog chunk (318 KB / 199 KB) loaded at boot | 2452-key catalog | `I18nProvider` translations on home and other routes | defer — bootstrap catalog covers all home-visible copy; wait for load + idle or first user intent on `/`, and load immediately on route change / language switch. |
| `HomePage` imports `isDailyPuzzleDone` from `lib/dailyPuzzle.ts` | One localStorage boolean for `dailyPuzzleDone:<day>` | `HomePage` state for progress strip/hero | optimize — `dailyPuzzle.ts` statically imports `PUZZLES` (`generatedPuzzleCandidates`, 779 KB); split a lightweight reader so the puzzle catalog is not in the entry bundle. |
| `HomePage` renders `LessonProgressProvider` + `HomeProgressStrip` | Start/continue lesson row and streak line | Home progress section below hero | optimize + defer — full strip pulls `lessons.ts` (124 KB), `lessonContent.th.ts` (88 KB), engine/analysis; empty-progress hot path now renders a lightweight summary from `lessonHomeSummary.ts`, and stored progress lazy-loads the full section. |
| `HomeHeroBoard` calls `buildHomeDemoLine()` after load+idle | Deterministic 22-ply legal demo line | Decorative hero board animation only | run once — precompute the deterministic line as static data; remove engine/analysis from entry and runtime idle compute. |
| `HomeHeroBoard` rebuilds 64 `squares` elements on every render | Board square/grid/coordinate JSX | Hero board render on each demo move | optimize — memoize squares by board theme/lang/coordinates. |
| `HomePage` idle prefetch of games + leaderboard (`usePrefetchQueries`) | React Query cache for `/games` and `/leaderboard` | Only `GamesPage`/`LeaderboardPage` after user navigation | remove — nobody on home waits for these; keep hover prefetch handlers and `usePrefetchQueries` module for documented consumers. |
| `HomePage` `scheduleIdlePrimaryNavPrefetch()` 10 s after load | Six lazy route chunks (`lessons`, `studies`, `puzzles`, `bot`, `analysis`, `live games`) | Only future navigation; Header/buttons already prefetch on hover/focus | remove from home — avoid early post-load background downloads; keep exported helper and routePrefetch tests. |
| `SeoHeadManager` after Thai catalog loads (`catalogVersion` change) calls `scheduleRouteSeo('/')` | Rewrites title/meta/canonical and dynamically imports `@shared/seo` | Browser head; already rendered by server for Thai home | optimize — skip repeated SEO work on initial Thai home when only catalogVersion changes; keep route/language change behavior and server `<html lang>`/meta semantics. |
| `PieceStyleProvider` reads ~13 localStorage keys and parses site theme JSON 5x on mount; 10 effects write defaults on mount | Appearance context values and persistence | `Header`, `HomeHeroSection`, `HomeHeroBoard`, `SiteBackdrop`, appearance page | optimize — read initial state once per mount and skip initial default writes; keep writes on user changes and `applySiteTheme` pre-paint contract. |
| `Header` `useLayoutEffect` measures rect + `getComputedStyle` + ResizeObserver + resize listener on mount | Header height and wide-screen menu close | Mobile menu panel (`menuOpen`) | defer — only needed when mobile menu is open; run measurement/observer on menu open, keep focus/Escape behavior. |
| `Sentry` static imports in `main.tsx`, `instrument.ts`, `errorReporting.ts` | Consent-gated Sentry SDK init + React error handlers | Error reporting when analytics consent exists; `/api/client-errors` fallback | defer — load the `instrument` chunk only when consent exists or is granted; keep `sentryConsent` behavior/tests and lightweight root error handlers. |
| `CookieConsent` 500 ms timer | Consent banner visibility | First-visit consent UI | keep — required consent UX. |
| `PrivacyAnalytics` consent listener + `disablePrivacyAnalytics` | PostHog enabled only with consent | Consent state | keep — consent gating. |
| `AuthProvider` initial `/api/auth/me` refresh | Session user | Header account state, `DailyStreakBadge` | keep — already deferred via `scheduleOnUserIntent` (12 s / user intent) on `/`. |
| `usePublicLiveGames` fetch `/api/live-games` | Live game cards | `HomeLiveSection` visible after load/intersection | keep — already gated by `useHomeDeferredContent` and lazy panel. |
| `useDailyStreak` subscription on home | Cached guest/signed-in streak | Hero streak badge, progress strip | keep — returns null without network for anonymous first visit; needed for signed-in users. |
| `App` translation loader / scroll-to-top / perf route logger / online listeners | Route UX, scroll, perf debug | App shell | keep — small effects with existing behavior. |
| `HomeLearnSection`, `Footer`, `HomeHeroSection` copy/icons | Static content and CTAs | First paint home content | keep — needed for visible home content. |

## Subagent provenance and review notes

- Executed via T3 `delegate_task` with `role: "implementation"`, `isolation: "worktree"`, `mode: "async"`, provider instance `opencode`, and model `fireworks-ai/accounts/fireworks/routers/deepseek-v4p1-flash-1214-ultrafast` (DeepSeek V4.1 Flash 1214 Ultra-fast).
- Orchestrator status after completion: `status = completed`, `terminalStatus = completed`, `model = fireworks-ai/accounts/fireworks/routers/deepseek-v4p1-flash-1214-ultrafast`, `options = [{ id: "variant", value: "high" }]` (OpenCode's default `variant` for this router was resolved automatically). Provider does not report a separate `executedModel` slot (`executedModel: null`).
- The implementation child worked from clean base commit `01ea4851b5f7afc2aa107b2296c91e6866694b67` in an isolated T3 checkout and left edits for review. Its diff left each existing test file unchanged and added 3 client test files plus server tests.

### Post-completion review by parent agent
Two small correctness hardening changes were applied after the child finished and before re-measuring the delivered working tree (so final numbers reflect final delivered code):
1. `client/src/lib/lessonProgressStorage.ts` (`hasStoredLessonRecords`): replaced string check `trimmed !== '[]'` with `JSON.parse` inside `try/catch` and `Array.isArray(parsed) && parsed.length > 0`. Previously values such as `'null'`, `'{}'`, `'"text"'`, or malformed JSON `'[broken'` returned `true` and triggered lazy loading into `LessonProgressProvider` (which expects an array) instead of the lightweight summary. Added corrupt-input test cases in `client/src/test/lessonHomeSummary.test.ts`.
2. `server/src/routes/spa.ts`: moved `res.vary('Accept-Encoding')` before the content-encoding check on cached `/` HTML so uncompressed (`identity`) home responses also emit `Vary: Accept-Encoding`, matching cached br/gzip home responses for shared caches. Added header assertion in `server/src/test/spaPrerender.test.ts`.

These two reviewed fixes were applied on top of the implementation, and the final paired browser and server benchmarks below were run on that exact final code.

## Before and after benchmark

### Methodology and conditions
- Base (`before`): clean `git archive` of committed `HEAD` `01ea4851` unpacked into an isolated temporary directory, installed with `npm ci --no-audit --no-fund` and built with `npm run build` (same production build settings, Node `22.22.0`).
- Candidate (`after`): the final working-tree code in the active session checkout (subagent implementation plus the two small review fixes above), built with `npm run build`.
- Each run of the measurement harness launched the **actual compiled production Express server** (`server/dist/server/src/index.js`) with:
  - `NODE_ENV=production`, `ALLOW_PRODUCTION_LOCAL_DB_FOR_SMOKE=1` (existing explicit smoke-server override so local SQLite can be used with `DATA_DIR` pointed at a fresh private temp directory per server process — parent/user data untouched), `HOST=127.0.0.1`, ephemeral loopback `PORT`, and `SITE_URL` set to that exact origin so server canonical URLs and `<html lang>` match what real clients see.
  - Local smoke `BETTER_AUTH_SECRET`/`AUTH_SECRET`. `TURSO_DATABASE_URL`, `FAIRY_STOCKFISH_SERVICE_URL`, and `FAIRY_STOCKFISH_BINARY_PATH` unset, so `warmUpReviewEngine()` returns early and no external stockfish process runs during timing.
  - Harness waits for HTTP `/` = 200 and `/api/health` with `startupState === 'ready'` before running any timed round.
- Benchmark build environment for browser/Express runs: default repo-root environment (`VITE_SENTRY_DSN` unset, so Sentry initialization builds out under the default build just as in `vite build` without deploy secrets). A **separate Sentry-DSN configured initial-bundle section and real browser Sentry consent smoke test** are documented below so Sentry-configured deploys are also measured directly.
- **Browser sections** (Playwright Chromium, headless):
  - Fresh browser context per run, HTTP cache disabled (`Network.setCacheDisabled`), viewport `1440 × 900`, `locale: 'th-TH'`; empty initial `localStorage`/`sessionStorage` so language defaults to Thai `th`.
  - Chrome DevTools Protocol throttles: **4× CPU** (`Emulation.setCPUThrottlingRate`), **375,000 bytes/s** download (~2.86 Mbps decimal / ~3 Mbps), **75,000 bytes/s** upload, **80 ms** network RTT (`Network.emulateNetworkConditions`).
  - `page.goto('/', { waitUntil: 'load' })`, then **3.5 s additional observation window after `load`** (`page.waitForTimeout(3500)`).
  - Injection via `addInitScript` before page scripts for LCP, CLS (`hadRecentInput` filtered), and `longtask` durations. Payload sums use `PerformanceResourceTiming.encodedBodySize` (network encoded bodies, excluding HTTP headers); HTML size from navigation timing `encodedBodySize`.
  - Observation counts:
    - `earlyJsKB`: JS resources whose loader `startTime` is before navigation `domContentLoadedEventEnd` (all the statically loaded shell module graph).
    - `totalJsKB` and `jsCount`: all loaded JS modules inside the full `load + 3.5 s` window (the candidate already loaded `i18n.th` lazily after load, adding a 17th JS script ~56 KB Brotli; still included in the `after` total!).
  - **8 fresh runs per scenario**, run sequentially (`before` server 8 runs, then `after` server 8 runs) after all builds completed and no tests/servers were running. That pair was then **re-run** after applying the two post-review fixes so the table below comes from a single matched 8-run cyber run of exact final bits.
- **Server loopback microbenchmarks** on the same running production Express servers:
  - Two modes (`Accept-Encoding: gzip` and `Accept-Encoding: identity`), preceded by 40 warm-up requests per mode.
  - 3 rounds of **2,000 requests each** at concurrency **4** with HTTP keep-alive. Measure wall throughput (`requests/sec`) and the server process's `utime + stime` from `/proc/<pid>/stat` (normalized by system `CLK_TCK`) to report true **server CPU milliseconds per request** (eliminates Node client CPU / network RTT cost from CPU metric). Also measure mean response body bytes (`Content-Length`/received bytes). Report median round by CPU ms/request.

### Browser results (8-run medians with interquartile ranges in brackets)

| Metric | Before (`01ea4851`) | After (delivered DeepSeek implementation) | Relative change |
|---|---:|---:|---:|
| First Contentful Paint (FCP) | **2,266.4 ms** [IQR 2,265.9 – 2,270.6] | **651.1 ms** [IQR 644.1 – 652.4] | **−71.3%** (3.48× faster) |
| Largest Contentful Paint (LCP) | **3,995.7 ms** [IQR 3,992.8 – 4,005.1] | **1,086.7 ms** [IQR 1,080.9 – 1,089.7] | **−72.8%** (3.68× faster) |
| Time-to-first-byte (`nav.responseStart`) | 81.0 ms [IQR 80.8 – 81.0] | 81.0 ms [IQR 81.0 – 81.0] | ~0% (equal to simulated 80 ms link latency) |
| DOMContentLoaded event end | 3,807.4 ms [IQR 3,803.4 – 3,810.6] | 897.2 ms [IQR 895.7 – 900.4] | **−76.4%** |
| Window `load` wall time (`page.goto` completion) | **3,809.5 ms** [IQR 3,806.5 – 3,812.8] | **900.0 ms** [IQR 898.0 – 902.8] | **−76.4%** (4.23× faster) |
| HTML body bytes (encoded over network) | 17.2 KB (17,617 B) | 3.9 KB (br compressed) | **−77.2%** |
| Early shell JS payload KB (before DCL end) | **1,352.6 KB** (IQR identical: ±0) | **140.2 KB** (IQR identical) | **−89.6%** |
| Total JS payload KB through `load + 3.5 s` | **1,399.8 KB** | **196.6 KB** *(includes deferred post-load `i18n.th` already loaded!)* | **−86.0%** |
| JS resources loaded in that window | 20 scripts | 17 scripts | **−15% count** |
| Browser `ScriptDuration` (V8/JS time metric from CDP `Performance.getMetrics`) | **225.0 ms** [IQR 224.1 – 232.9] | **143.5 ms** [IQR 142.1 – 146.8] | **−36.2%** |
| Browser `TaskDuration` (main-thread task duration) | **594.6 ms** [IQR 591.0 – 605.4] | **451.4 ms** [IQR 449.7 – 457.5] | **−24.1%** |
| Long-task time (>50 ms tasks) total | **236.5 ms** [IQR 232.8 – 241.3] | **164.5 ms** [IQR 158.8 – 167.8] | **−30.4%** (2 long tasks in every run of both) |
| Layout duration (`Performance.getMetrics` `LayoutDuration`) | 96.9 ms [IQR 96.0 – 100.6] | 99.3 ms [IQR 96.8 – 101.0] | +2.5% (overlapping IQR ranges; noise — flat overall) |
| CSS payload KB | ~47.2 KB | ~47.2 KB | ~0% rounded (`<0.01 KB` delta; CSS asset hash changed slightly from Tailwind scanning new progress classes) |
| Font files requested | 9 | 9 | **0%** (unchanged; all 9 font faces were subsequently consumed by CSS) |
| Cumulative Layout Shift (CLS, un-throttled text-move tiny font swap fraction) | `0.0000738` in all 8 runs | `0.0000379` in all 8 runs | Decreases further (−48% of a near-zero `~0.0001` value; both well under 0.01) |
| Wasted idle-prefetch API requests fired in window per run (`/api/games/recent?page=1&limit=10&filter=all` + `/api/leaderboard?limit=50&page=0`) | **2 requests in each of 8/8 runs** (16 total) | **0 requests in each of 0/8 runs** (0 total) | Eliminated |
| Asset/network ≥400 responses and uncaught page errors | 0 in all 8 runs | **0 in all 8 runs** | None introduced |
| DOM verification after `load + 3.5 s` | Thai `h1` `หมากรุกไทย เล่นออนไลน์ได้ทันที`; 32 `.home-demo-piece` nodes | Identical Thai `h1` and 32 `.home-demo-piece` nodes in every run | Preserved |

Browser results also had very low variance: early JS bytes had identical values (`1,352.6 KB` before vs `140.2 KB` after) in all 8 before / 8 after runs respectively. FCP IQR bands had zero overlap, separated by **1,613.5 ms**.

### Server loopback microbenchmark results (median of 3 rounds × 2,000 requests, concurrency 4)

| Server scenario (`GET /`) | Before | After | Change |
|---|---:|---:|---:|
| `Accept-Encoding: gzip` requests/second | 1,502.3 req/s | 5,225.8 req/s | **+247.8%** (~3.48× throughput) |
| `Accept-Encoding: gzip` server CPU per request | 0.745 ms CPU/req | 0.280 ms CPU/req | **−62.4%** |
| `Accept-Encoding: gzip` response body bytes | 17,617 B (uncompressed!) | 4,864 B (gzip compressed) | **−72.4%** |
| `Accept-Encoding: identity` requests/second | 1,658.4 req/s | 5,814.5 req/s | **+250.6%** (~3.51× throughput) |
| `Accept-Encoding: identity` server CPU per request | 0.640 ms CPU/req | 0.205 ms CPU/req | **−68.0%** |
| `Accept-Encoding: identity` response body bytes | 17,617 B | 17,464 B | −0.87% (−153 B: two removed static `modulepreload` tags only; SEO body identical) |

Even with compression disabled (`identity`), throughput triples and server CPU drops ~68%: that cleanly isolates the benefit of caching static home HTML outside the request loop from the benefit of compression.

### Initial JS bundle byte size (Vite minification report, no `VITE_SENTRY_DSN` in `.env`)
- Main `index-*.js` chunk: **660.56 kB raw (118.68 kB gzip)** → **96.35 kB raw (30.35 kB gzip)** (**−85.4% raw, −74.4% gzip**).
- Static `<script type="module">` + `<link rel="modulepreload">` JS module tag count in served HTML: **18 modules before → 16 after**.

### Production-like `VITE_SENTRY_DSN` build initial static JS check
Both `before` and `after` production client bundles were also built with `VITE_SENTRY_DSN="https://publickeytest@o0.ingest.sentry.io/1"` and `VITE_SENTRY_TRACES_SAMPLE_RATE="0.1"` (same env value in both) to verify the case where deploy secrets do ship Sentry. Sum across all static `<script type="module">` and `<link rel="modulepreload">` `.js` assets in `index.html`:

| Initial static JS list metric | Before with Sentry DSN | After with Sentry DSN | Change |
|---|---:|---:|---:|
| Count of referenced JS module files | 18 files | 17 files | −1 static chunk |
| Raw uncompressed JS bytes sum | 1,340,059 B (1,309 KB) | 490,296 B (479 KB) | **−63.4%** |
| Concatenated-independent gzip-9 bytes sum | 333,525 B (325.7 KB gz) | 153,098 B (149.5 KB gz) | **−54.1%** |
| Concatenated-independent Brotli-9 bytes sum | 304,309 B (297.2 KB br) | 142,712 B (139.4 KB br) | **−53.1%** |

Note: this static reference sum sums `brotliCompressSync` per chunk (the way sidecars are actually stored), while browser transfer compression in Chromium uses browser's own negotiated brotli stream settings (hence 139.4 KB static sum vs 140.2 KB in observed starting load list, close match).

### SEO output, precomputed demo data, and Sentry consent safety verification

1. **Server HTML SEO lines byte-identical**:
   - Ran `renderSeoHtml` from each checkout's compiled server build against its own `client/dist/index.html` (`baseUrl = "https://bench.example"`), stripped `<script type="module">`, `<link rel="modulepreload">`, and `<link rel="stylesheet" href="/assets/...">` elements, and compared every non-blank line.
   - Assertion **passed with exact equality**: `<html lang="th">`, `<title>`, `<meta name="description">`, robots, keywords, canonical URL, all Open Graph/Twitter tags, `data-seo-server` JSON-LD blocks, inline `<style>` and theme boot script, fonts, and the `<main data-seo-snapshot>` snapshot HTML are all identical on output. Only asset bundle filenames and modulepreload tag list differ.
2. **Precomputed hero demo line matches generated demo line exactly**:
   - Loaded original `buildHomeDemoLine()` and `createDemoPieces()` through original module rules and compared to candidate precomputed implementation: **22 of 22 plies deep-identical** (`diffCount = 0`, every `from`, `to`, `movingType`, `movingColor`, `capturedType`, `promotedType` identical), `HOME_DEMO_PLY_COUNT` both 22, and full piece arrays (`id`, `row`, `col`, `type`, `color`, `captured`) matched for generations `0` and `5` (`32` pieces each). The precomputed line was not fabricated or wrong.
3. **Sentry lazy load consent safety smoke test (real `VITE_SENTRY_DSN` build)**:
   - Built client into a separate temporary output directory with a valid-shaped dummy Sentry DSN.
   - Served from local Express/Node HTTP static server. Playwright blocked all non-origin network so no traffic could ever reach real Sentry. Sentry `o0.ingest.sentry.io` requests were intercepted in-browser via route fulfillment and recorded (`otherExternalAborted` list: 0 requests — nothing else attempted external network). To render the real `CookieConsent` button for clicking, the page init script overrode only the getter `navigator.webdriver` to `undefined` (App intentionally suppresses consent UI under webdriver).
   - Before consent (`~1.8 s` after `load`, after deliberately throwing a `setTimeout` test error `'expected-pre-consent-error-smoke'`):
     - `localStorage['thaichess-cookie-consent'] === null`
     - Loaded scripts matching `instrument-`: **0**
     - `window.__SENTRY__` keys: **0** (Sentry runtime not loaded at all)
     - Sentry ingest network attempts: **0** (zero Sentry sends before consent)
   - Clicked the **actual Thai button** `'ยอมรับการวิเคราะห์และการวินิจฉัย'` in the UI:
     - Consent stored in `localStorage` becomes `"analytics"`.
     - Lazy chunk `/assets/instrument-*.js` dynamically fetched and executed.
     - Sentry initialized and listened to global error handlers: a subsequent test error `'expected-post-consent-error-smoke'` produced **Sentry envelope POST requests to `/api/1/envelope/`** (intercepted locally and fulfilled with status 200 all inside Playwright route handler; zero traffic left the browser).
     - Page stayed healthy with Thai `h1` intact. Consent revocation/event re-enable listener registered by `instrument.ts` remains intact when SDK chunk already loaded.

### Full verification run notes

- **Raw DeepSeek subagent checkout verification (before review fixes, before parent copy)**:
  - `npm run lint` pass; `npm run typecheck` pass; `npm run build` pass.
  - `npm test` full suite passed: client 186 files / 1,087 tests, server 61 files / 335 tests. Subagent reported one early run hit the known `analysisReviewAccuracy.test.ts` PBT duplicate-position fixture flake, then focused rerun (32/32) and the final full run passed.
- **Independent re-run on delivered active checkout after integrating and applying the two review fixes**:
  - `npm run typecheck` pass.
  - `npm run lint` pass.
  - `npm test` pass: client **186 files / 1,088 tests** (includes the added corrupt-storage test), server **61 files / 335 tests**. No `analysisReviewAccuracy` flake occurred in this full run.
  - `npm run build` pass (includes HTML prerender and `.br`+`.gz` sidecar generation: 94 asset files compressed).
- **Full Playwright E2E on final code**:
  - `CI=1 npm run test:e2e` (project configs `chromium` and `Mobile Chrome`, 4 workers, 1 retry under CI): exit code **0 — 121 passed, 52 skipped, 0 failed**, **1 flaky**.
  - The 1 flaky was `client/e2e/live-multiplayer.spec.ts:113` quick-play test clicking `getByRole('button', { name: /5\+0/i })`, which matched 2 elements while `/quick-play` displayed its "Play a bot · 5+0" button alongside the `'5+0 Blitz'` time preset (`strict mode violation`). Playwright's single CI retry passed it. `live-multiplayer.spec.ts` and `/quick-play` were **not changed** by this implementation; the flake is UI/selector timing on QuickPlay's existing fallback banner, surfaced once.

### Trade-offs and remaining risks the user should know

1. **Sentry deferral tradeoff for already-consented returning users**:
   - If an earlier session consented to analytics (`localStorage` already contains `'analytics'`), Sentry is loaded dynamically after `window.load` plus `requestIdleCallback` (up to 2 s timeout; Safari/fallback `setTimeout` after `load` + 1 s).
   - Consent stays strictly respected (verified above) and server `/api/client-errors` reporting in `errorReporting.ts` values is still registered main-thread immediately via `initializeGlobalErrorReporting()`, and thrown React root errors call `reportClientError`.
   - However, while Sentry is not yet loaded on the hot path of a returning consented visit, **Sentry itself will not capture initial page-load `browserTracingIntegration` spans, replay samples, breadcrumbs, or exceptions for errors thrown before `instrument` loads**. It also changes `createRoot` callbacks from `Sentry.reactErrorHandler()` to custom handlers that call `reportClientError` on server and `captureException` only when Sentry runtime is non-null. Treat as a deliberate telemetry/start time tradeoff to confirm before deploying.
2. Homepage bootstrap translations must remain in sync with homepage-visible strings (tests added by child keep core `i18n` bootstrap checks consistent; an unsupported key missing from bootstrap will use temporary fallback copy until the deferred catalog loads on intent/idle). Home client-side SEO tags canonical/meta are now skipped after initial server-rendered `<html>`, so SEO changes belong on the server HTML renderer for `/`.
3. `hasStoredLessonRecords()` loads the full lesson progress widget for guests who already have localStorage lesson history, so those specific visits after first paint may lazy-load the progress chunk and fill a small placeholder (`min-h-[7rem]` inside `<Suspense>`) before showing per-lesson progress. An empty-storage first visit (the benchmark population) neither loads that chunk nor shifts that card.
4. Measurement reproducibility: rerun `npm run build` (or rebuild both client and server workspaces) on `01ea4851` and this PR branch, start each compiled Express server with a fresh local smoke database and the conditions listed under Methodology, and compare medians over 8 fresh browser contexts with 4× CPU and the stated throttled network profile.
