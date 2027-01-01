const CACHE_VERSION = 'thaichess-static-v4';
const SHELL_URLS = ['/', '/offline.html', '/manifest.json', '/favicon.svg', '/icon-192.png', '/icon-512.png'];

async function precacheShell() {
  const cache = await caches.open(CACHE_VERSION);
  await cache.addAll(SHELL_URLS).catch(() => undefined);
  try {
    const response = await fetch('/');
    if (!response.ok) return;
    const html = await response.clone().text();
    await cache.put('/', response);
    const entryAssets = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((match) => match[1]);
    await cache.addAll(entryAssets).catch(() => undefined);
  } catch {
    // Offline during install: the static shell URLs are still cached above.
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(precacheShell().catch(() => undefined));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_VERSION).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

function isBypassedRequest(url) {
  return url.origin !== self.location.origin
    || url.pathname.startsWith('/api/')
    || url.pathname.startsWith('/socket.io')
    || url.pathname === '/sw.js';
}

function isCacheableAsset(pathname) {
  return pathname.startsWith('/assets/')
    || pathname.startsWith('/fonts/')
    || pathname.startsWith('/sounds/')
    || pathname.startsWith('/engines/')
    || /\.(?:png|jpg|jpeg|svg|webp|ico|wasm|woff2?)$/i.test(pathname);
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (isBypassedRequest(url)) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.status === 200 && response.type === 'basic') {
            const copy = response.clone();
            void caches
              .open(CACHE_VERSION)
              .then((cache) => cache.put('/', copy))
              .catch(() => undefined);
          }
          return response;
        })
        .catch(async () => {
          const cache = await caches.open(CACHE_VERSION);
          return (await cache.match('/offline.html')) || (await cache.match('/')) || Response.error();
        }),
    );
    return;
  }

  if (!isCacheableAsset(url.pathname)) return;

  event.respondWith(
    caches
      .open(CACHE_VERSION)
      .then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        const response = await fetch(request);
        if (response.status === 200 && response.type === 'basic') {
          void cache.put(request, response.clone()).catch(() => undefined);
        }
        return response;
      })
      .catch(() => fetch(request)),
  );
});
