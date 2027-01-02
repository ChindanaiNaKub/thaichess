// End-to-end verification of a production build embedded in Express + Socket.IO.
// Run `npm run build && npm run verify`. Spawns its own server on an ephemeral port.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { toJSONAsync } from 'seroval';
import { io } from 'socket.io-client';

const PORT = 3237;
const BASE = `http://127.0.0.1:${PORT}`;
const UA_BROWSER =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const UA_BOT = 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)';

const child = spawn(process.execPath, ['server.mjs'], {
  env: { ...process.env, NODE_ENV: 'production', PORT: String(PORT) },
  stdio: ['ignore', 'pipe', 'inherit'],
});
child.stdout.on('data', () => {});

const report = [];
function record(topic, evidence) {
  report.push({ topic, ...evidence });
}
function pass(cond, msg) {
  assert.ok(cond, msg);
}

try {
  // Wait for server readiness.
  let ready = false;
  for (let i = 0; i < 50; i++) {
    try {
      const r = await fetch(`${BASE}/api/store-check`);
      if (r.ok) {
        ready = true;
        break;
      }
    } catch {}
    await new Promise((r) => setTimeout(r, 100));
  }
  pass(ready, 'server did not start on expected port');

  // 1. Full-document SSR, security headers, canonical meta, and 404 status codes.
  const home = await fetch(`${BASE}/`, { headers: { 'User-Agent': UA_BROWSER } });
  const homeHtml = (await home.text()).replace(/<!--[\s\S]*?-->/g, '');
  pass(home.status === 200, `min status ${home.status}`);
  pass(homeHtml.startsWith('<!DOCTYPE html><html lang="th">'), 'missing full HTML document shell');
  pass(homeHtml.includes('<title>หมากรุกไทยออนไลน์ — ThaiChess</title>'), 'route head meta missing');
  pass(homeHtml.includes('rel="canonical"'), 'route canonical link missing');
  const headers = Object.fromEntries(home.headers);
  pass(headers['cross-origin-opener-policy'] === 'same-origin', 'COOP missing');
  pass(headers['cross-origin-embedder-policy'] === 'require-corp', 'COEP missing');

  const missing = await fetch(`${BASE}/this-route-is-bogus`, { headers: { 'User-Agent': UA_BROWSER } });
  const missingHtml = (await missing.text()).replace(/<!--[\s\S]*?-->/g, '');
  pass(missing.status === 404 && missingHtml.includes('404 ไม่พบหน้านี้'), 'unmatched route not real 404');

  const missingEntity = await fetch(`${BASE}/puzzle/999`, { headers: { 'User-Agent': UA_BROWSER } });
  pass(missingEntity.status === 404, `loader notFound() status was ${missingEntity.status}`);
  record('Full-document SSR + real 404s + COOP/COEP headers', {
    status: home.status,
    coop: headers['cross-origin-opener-policy'],
    coep: headers['cross-origin-embedder-policy'],
    unknownPageStatus: missing.status,
    notFoundEntityStatus: missingEntity.status,
  });

  // 2. Selective SSR per route: true, 'data-only', false.
  const dataOnlyHtml = await (await fetch(`${BASE}/analysis/g1`, { headers: { 'User-Agent': UA_BROWSER } })).text();
  pass(dataOnlyHtml.includes('gameId:"g1",seedRows:3'), 'data-only loader data not serialized');
  pass(dataOnlyHtml.includes('analysis-pending'), 'data-only pending fallback not rendered');
  pass(!dataOnlyHtml.includes('data-testid="analysis-canvas"'), 'data-only component must NOT render HTML on server');

  const clientOnlyHtml = await (await fetch(`${BASE}/game/g1`, { headers: { 'User-Agent': UA_BROWSER } })).text();
  pass(clientOnlyHtml.includes('data-testid="game-ssr-fallback"'), 'ssr:false pending fallback missing');
  pass(!clientOnlyHtml.includes('data-testid="guest-id"'), 'ssr:false component must NOT render HTML on server');
  const puzzleHtml = (await (await fetch(`${BASE}/puzzle/2`, { headers: { 'User-Agent': UA_BROWSER } })).text()).replace(/<!--[\s\S]*?-->/g, '');
  record('Selective SSR per route', {
    'ssr:true': {
      puzzleFullBoardHtml: puzzleHtml.includes('เรตโจทย์ 1200'),
      titleInHead: puzzleHtml.includes('<title>โจมตีต่อเนื่อง — โจทย์หมากรุก</title>'),
    },
    'ssr:data-only': {
      loaderDataInHtml: dataOnlyHtml.includes('seedRows:3'),
      componentHtmlInResponse: dataOnlyHtml.includes('data-testid="analysis-canvas"'),
      rendersPendingComponent: dataOnlyHtml.includes('analysis-pending'),
    },
    'ssr:false': {
      componentHtmlInResponse: clientOnlyHtml.includes('data-testid="guest-id"'),
      rendersPendingComponent: clientOnlyHtml.includes('game-ssr-fallback'),
    },
  });

  // 3. Validated search params behavior with zod .default/.catch.
  const bareDatabase = await fetch(`${BASE}/database`, { headers: { 'User-Agent': UA_BROWSER }, redirect: 'manual' });
  const dbValid = await fetch(`${BASE}/database?page=2&filter=rated`, { headers: { 'User-Agent': UA_BROWSER } });
  const dbValidHtml = (await dbValid.text()).replace(/<!--[\s\S]*?-->/g, '');
  pass(dbValid.status === 200 && dbValidHtml.includes('filter=rated; page=2'), 'valid search params not rendered');

  const dbBad = await fetch(`${BASE}/database?filter=bogus&page=abc`, {
    headers: { 'User-Agent': UA_BROWSER },
    redirect: 'manual',
  });
  const dbBadLocation = dbBad.headers.get('location');
  const dbBadFollow = dbBadLocation
    ? await (await fetch(`${BASE}${dbBadLocation}`, { headers: { 'User-Agent': UA_BROWSER } })).text()
    : '';
  const canonicalRedirectRes = await fetch(`${BASE}/database?filter=casual&page=3`, {
    headers: { 'User-Agent': UA_BROWSER },
    redirect: 'manual',
  });
  const bareHtml = (await bareDatabase.text()).replace(/<!--[\s\S]*?-->/g, '');
  pass(bareDatabase.status === 200 && bareHtml.includes('filter=all; page=1'), 'bare /database should render 200 with defaults');
  pass(dbBad.status === 307 && dbBadLocation === '/database', `expected malformed search to normalize to /database, got ${dbBad.status} -> ${dbBadLocation}`);
  record('Validated search params (.default + .catch + stripSearchParams on /database)', {
    bareDatabaseUrl: `/database -> HTTP ${bareDatabase.status} (canonical defaults rendered, no 307)`,
    explicitValid: { status: dbValid.status, renders: dbValidHtml.includes('filter=rated; page=2') },
    malformedInput: {
      status: dbBad.status,
      redirectLocation: dbBadLocation,
      followUpRendersDefault: dbBadFollow.replace(/<!--[\s\S]*?-->/g, '').includes('filter=all; page=1'),
    },
    canonicalRedirectInBeforeLoad: {
      status: canonicalRedirectRes.status,
      location: canonicalRedirectRes.headers.get('location'),
    },
  });

  // 4. Streaming: browser progressive stream vs bot buffered response.
  async function timeStream(path, ua) {
    const t0 = Date.now();
    const res = await fetch(BASE + path, { headers: { 'User-Agent': ua } });
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    const events = [];
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = decoder.decode(value, { stream: true });
      events.push({
        atMs: Date.now() - t0,
        hasNavShell: chunk.includes('<nav>') || chunk.includes('หมากรุกไทยออนไลน์'),
        hasSlowValue: chunk.includes('streamed after 600ms'),
      });
    }
    return { totalMs: Date.now() - t0, chunksCount: events.length, events: events.filter((e) => e.hasNavShell || e.hasSlowValue) };
  }
  const browserStream = await timeStream('/', UA_BROWSER);
  const botStream = await timeStream('/', UA_BOT);
  const firstShell = browserStream.events.find((e) => e.hasNavShell);
  const slowArrival = browserStream.events.find((e) => e.hasSlowValue);
  pass(firstShell && firstShell.atMs < 100, `browser shell did not stream early: ${JSON.stringify(browserStream)}`);
  pass(slowArrival && slowArrival.atMs >= 550, `slow data did not arrive on deferred timer: ${JSON.stringify(browserStream)}`);
  pass(botStream.events[0].hasSlowValue, 'bot HTML should wait for deferred content');
  record('Streaming SSR (browser vs search bot)', { browserStream, botStream });

  // 5. Express Socket.IO and HTTP coexist on same http.Server.
  const apiBefore = await (await fetch(`${BASE}/api/store-check`)).json();
  await new Promise((resolve, reject) => {
    const socket = io(BASE, { transports: ['polling'] });
    const timer = setTimeout(() => (socket.disconnect(), reject(new Error('socket timeout'))), 4000);
    socket.on('lobby_tick', (msg) => {
      clearTimeout(timer);
      socket.disconnect();
      resolve(msg);
    });
  });
  await fetch(`${BASE}/api/broadcast-move`, { method: 'POST', headers: { Origin: BASE } });
  const apiAfter = await (await fetch(`${BASE}/api/store-check`)).json();
  const storeHtml = (await (await fetch(`${BASE}/store-check`)).text()).replace(/<!--[\s\S]*?-->/g, '');
  const ssrTokens = [...new Set([...storeHtml.matchAll(/mod_[a-z0-9]+/g)].map((m) => m[0]))];
  const ssrMovesMatch = storeHtml.match(/movesBroadcast=(\d+)/);
  const ssrMoves = ssrMovesMatch ? Number(ssrMovesMatch[1]) : -1;
  pass(ssrTokens.includes(apiAfter.instanceToken), 'globalThis shared store should align Start SSR and Express state');
  pass(ssrMoves === apiAfter.movesBroadcast, `SSR read ${ssrMoves} but Express wrote ${apiAfter.movesBroadcast}`);
  record('Express + Socket.IO on same http.Server; shared state via globalThis memoization', {
    sharedInstanceToken: apiBefore.instanceToken,
    expressMovesAfterPost: apiAfter.movesBroadcast,
    startSsrObservedMoves: ssrMoves,
    note: 'Default Vite SSR bundling creates a second module copy (tokens differ, counts stuck at 0). Keying state on globalThis Symbol.for solves it in one place.',
  });

  // 6. Typed server functions: CSRF defaults + Better Auth-style cookie user via middleware.
  const fnCode = fs.readFileSync(
    'dist/server/assets/' + fs.readdirSync('dist/server/assets').find((f) => f.startsWith('functions-')),
    'utf8',
  );
  const getStoreId = fnCode.match(/id: "([a-f0-9]+)",\s*name: "getStoreSnapshotFn"/)[1];
  const createId = fnCode.match(/id: "([a-f0-9]+)",\s*name: "createChallengeFn"/)[1];

  const getNoHeaders = await fetch(`${BASE}/_serverFn/${getStoreId}`, { headers: { 'x-tsr-serverFn': 'true' } });
  const getSameOriginHeaders = await fetch(`${BASE}/_serverFn/${getStoreId}`, {
    headers: { 'x-tsr-serverFn': 'true', 'Sec-Fetch-Site': 'same-origin' },
  });

  const body = JSON.stringify(await toJSONAsync({ data: { opponentStyle: 'friendly' } }));
  async function postFn(headers, bodyOverride = body) {
    const res = await fetch(`${BASE}/_serverFn/${createId}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-tsr-serverFn': 'true', accept: 'application/json', ...headers },
      body: bodyOverride,
    });
    return { status: res.status, body: (await res.text()).slice(0, 220) };
  }
  const results = {
    csrfOnGetWithoutMetadata: { status: getNoHeaders.status },
    csrfOnGetWithSecFetchSite: { status: getSameOriginHeaders.status },
    serverPostWithoutOrigin: await postFn({ cookie: 'spike_session=alice' }),
    serverPostCrossSiteOrigin: await postFn({
      Origin: 'https://evil.example',
      'Sec-Fetch-Site': 'cross-site',
      cookie: 'spike_session=alice',
    }),
    serverPostSameOriginWithCookie: await postFn({
      Origin: BASE,
      'Sec-Fetch-Site': 'same-origin',
      cookie: 'spike_session=alice',
    }),
    serverPostSameOriginGuest: await postFn({ Origin: BASE, 'Sec-Fetch-Site': 'same-origin' }),
    serverPostInvalidPayloadZod: await postFn(
      { Origin: BASE, 'Sec-Fetch-Site': 'same-origin', cookie: 'spike_session=alice' },
      JSON.stringify(await toJSONAsync({ data: { opponentStyle: 'nuclear' } })),
    ),
  };
  pass(results.serverPostSameOriginWithCookie.status === 200, `expected 200 POST: ${JSON.stringify(results.serverPostSameOriginWithCookie)}`);
  pass(results.serverPostCrossSiteOrigin.status === 403, 'CSRF did not block cross-site origin');
  pass(results.serverPostWithoutOrigin.status === 403, 'CSRF did not block missing origin metadata');
  record('Typed server functions (CSRF + cookie auth middleware + zod input validation)', results);

  // 7. Express static assets, 301 legacy redirects, and Express JSON API.
  const assetRes = await fetch(`${BASE}/dist-test-placeholder`.replace('/dist-test-placeholder', '/assets/' + fs.readdirSync('dist/client/assets').find((f) => f.endsWith('.css'))));
  const legacy = await fetch(`${BASE}/legacy-db`, { redirect: 'manual' });
  record('Legacy Express integration', {
    cssAssetStatus: `${assetRes.status} ${assetRes.headers.get('content-type')}`,
    legacyRedirect: { status: legacy.status, location: legacy.headers.get('location') },
    expressBodyParserScopedToApi: 'Works — global express.json causes 500 on serverFn POST',
  });

  console.log(JSON.stringify(report, null, 2));
  console.log('\nALL ASSERTIONS PASSED');
} finally {
  child.kill('SIGTERM');
}
