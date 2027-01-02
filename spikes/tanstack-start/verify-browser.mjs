// Browser verification of hydration, Query SSR prefetch reuse, intent/client
// navigation RPC, and client-only Socket.IO under COEP headers.
// Usage:
//   PLAYWRIGHT_CORE_PATH=/abs/path/to/playwright-core/index.mjs \
//   CHROMIUM_EXECUTABLE=/abs/path/to/chrome \
//   node verify-browser.mjs
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';

const { chromium } = await import(process.env.PLAYWRIGHT_CORE_PATH ?? 'playwright-core');
const PORT = 3241;
const BASE = `http://127.0.0.1:${PORT}`;

const server = spawn(process.execPath, ['server.mjs'], {
  env: { ...process.env, NODE_ENV: 'production', PORT: String(PORT) },
  stdio: 'ignore',
});

let browser;
const evidence = {};
try {
  for (let i = 0; i < 50; i++) {
    try {
      if ((await fetch(`${BASE}/api/store-check`)).ok) break;
    } catch {}
    await new Promise((r) => setTimeout(r, 100));
  }

  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_EXECUTABLE || undefined,
    headless: true,
  });
  const context = await browser.newContext();
  const page = await context.newPage();

  const consoleErrors = [];
  const failedResponses = [];
  page.on('response', (res) => {
    if (res.status() >= 400) failedResponses.push(`${res.status()} ${res.url()} (${res.headers()['content-type'] ?? ''})`);
  });
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => consoleErrors.push(`pageerror: ${err.message}`));

  // 1. Home full SSR + streaming + hydration without mismatch errors.
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  const slowText = await page.locator('[data-testid="slow-value"]').textContent();
  assert.match(slowText, /streamed after 600ms/);
  evidence.homeHydration = {
    h1: await page.locator('h1').textContent(),
    streamedValueRendered: slowText,
    htmlLang: await page.getAttribute('html', 'lang'),
  };

  // 2. Direct load of /database with hydrated query state: zero RPC refetches.
  let rpcURLs = [];
  page.on('request', (req) => {
    if (req.url().includes('/_serverFn/')) rpcURLs.push(req.url());
  });

  rpcURLs = [];
  await page.goto(`${BASE}/database?page=2&filter=rated`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  const summaryAfterHydration = await page.locator('[data-testid="search-summary"]').textContent();
  assert.match(summaryAfterHydration.replace(/\s+/g, ''), /filter=rated;page=2/);
  const rpcAfterInitialGameLoad = rpcURLs.length;
  assert.equal(rpcAfterInitialGameLoad, 0, `Expected 0 refetches after SSR hydration, saw ${rpcAfterInitialGameLoad}`);

  // 3. SPA navigation without full reload + server function RPC over network.
  await page.evaluate(() => {
    window.__startMarker = 'still-alive-no-reload';
  });
  await page.click('nav a:has-text("หน้าแรก")');
  await page.waitForSelector('[data-testid="server-path-label"]');
  // Navigate to /database?page=1&filter=all through client Link, then filter to rated.
  await page.click('nav a:has-text("ฐานข้อมูลเกม")');
  await page.waitForSelector('[data-testid="search-summary"]');
  rpcURLs = [];
  await page.click('a:has-text("เฉพาะเกมเรตติ้ง")');
  await page.waitForFunction(() =>
    document.querySelector('[data-testid="search-summary"]')?.textContent?.includes('rated'),
  );
  await page.waitForTimeout(300);
  const marker = await page.evaluate(() => window.__startMarker);
  assert.equal(marker, 'still-alive-no-reload', 'navigated with full page reload instead of SPA router');

  evidence.queryAndClientNavigation = {
    rpcRequestsAfterInitialSSRLoad: rpcAfterInitialGameLoad,
    rpcRequestsAfterClickingSearchFilter: rpcURLs.length,
    rpcUrlPrefix: rpcURLs.map((u) => u.split('?')[0]),
    spaSurvivedWithoutFullReloadMarker: marker,
    postNavigationSearchSummary: await page.locator('[data-testid="search-summary"]').textContent(),
  };

  // 4. ssr:false route runs browser-only socket.io-client under COEP require-corp.
  await page.goto(`${BASE}/game/g1`, { waitUntil: 'networkidle' });
  await page.waitForFunction(
    () => document.querySelector('[data-testid="socket-status"]')?.textContent?.startsWith('connected:'),
    null,
    { timeout: 5000 },
  );
  evidence.liveGameClientRoute = {
    guestIdFromLocalStorage: await page.locator('[data-testid="guest-id"]').textContent(),
    socketIoStatus: await page.locator('[data-testid="socket-status"]').textContent(),
    serverFnRequestsDuringLiveGame: rpcURLs.length,
  };

  evidence.consoleErrors = consoleErrors;
  evidence.http4xxOr5xxResponsesDuringNavigation = failedResponses;
  const favicon = await fetch(`${BASE}/favicon.ico`);
  evidence.extensionlessFallbackBehaviorForAssets = {
    url: '/favicon.ico',
    status: favicon.status,
    contentType: favicon.headers.get('content-type'),
  };
  const appErrors = consoleErrors.filter(
    (e) => !e.startsWith('Failed to load resource: the server responded with a status of 404'),
  );
  assert.deepEqual(appErrors, [], `Hydration/runtime errors: ${appErrors.join(' | ')}`);

  console.log(JSON.stringify(evidence, null, 2));
  console.log('\nBROWSER ASSERTIONS PASSED');
} finally {
  await browser?.close();
  server.kill('SIGTERM');
}
