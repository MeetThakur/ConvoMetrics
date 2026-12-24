/*
 * ConvoMetrics service worker, generated at build time from scripts/sw-template.js.
 *
 * It caches the app's own files so the app opens and analyses chats with no connection:
 *   - the current build (page, scripts, styles, fonts, icons), saved on install;
 *   - the Python runtime under /analysis/, saved the first time it loads and kept across app
 *     updates because its folder name carries its version.
 * Chat files never pass through here: the browser reads them from disk with the File API.
 * Only same-origin GET requests for those paths are handled; everything else goes to the network.
 */
const BUILD = '__BUILD__';
const APP_CACHE = `convometrics-app-${BUILD}`;
const RUNTIME_CACHE = 'convometrics-__RUNTIME__';
const PRECACHE = __PRECACHE__;
const SHELL = '/';

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(APP_CACHE).then((cache) => cache.addAll(PRECACHE)));
  // No skipWaiting: an open tab keeps the files it started with until every tab closes.
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keep = new Set([APP_CACHE, RUNTIME_CACHE]);
      for (const name of await caches.keys()) {
        if (name.startsWith('convometrics-') && !keep.has(name)) await caches.delete(name);
      }
      await self.clients.claim();
    })(),
  );
});

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(request);
  if (hit) return hit;
  const response = await fetch(request);
  if (response.ok && response.type === 'basic') cache.put(request, response.clone());
  return response;
}

async function networkFirstPage(request) {
  try {
    const response = await fetch(request);
    if (response.ok) (await caches.open(APP_CACHE)).put(SHELL, response.clone());
    return response;
  } catch (error) {
    const cached = await caches.match(SHELL);
    if (cached) return cached;
    throw error;
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.search) return;

  if (request.mode === 'navigate') {
    event.respondWith(networkFirstPage(request));
  } else if (url.pathname.startsWith('/analysis/pyodide-')) {
    event.respondWith(cacheFirst(request, RUNTIME_CACHE));
  } else if (url.pathname.startsWith('/assets/')) {
    event.respondWith(cacheFirst(request, APP_CACHE));
  }
});
