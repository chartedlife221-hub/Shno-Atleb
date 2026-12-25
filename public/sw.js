// Shno Atleb service worker: freshness first.
// Navigations (the index) are network-first with the HTTP cache bypassed, so a
// returning profile never sits on a stale cached index after a deploy; the
// cached index is only an offline fallback. Hashed build assets are
// cache-first (their URL changes every deploy). Media/video is never cached.
const CACHE = 'shno-atleb-v0.2.1';
const INDEX = new URL('./index.html', self.location.href).href;

self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key !== CACHE) await caches.delete(key);
      }
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.headers.has('range')) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const fresh = await fetch(request, { cache: 'no-store' });
          const cache = await caches.open(CACHE);
          await cache.put(INDEX, fresh.clone());
          return fresh;
        } catch {
          const cached = await caches.match(INDEX);
          if (cached) return cached;
          throw new Error('offline and no cached index');
        }
      })(),
    );
    return;
  }

  const cacheable =
    url.pathname.includes('/assets/') ||
    url.pathname.includes('/fonts/') ||
    url.pathname.endsWith('/env.css') ||
    url.pathname.endsWith('/favicon.svg') ||
    url.pathname.endsWith('/manifest.webmanifest');
  if (!cacheable) return;

  event.respondWith(
    (async () => {
      const cached = await caches.match(request);
      if (cached) return cached;
      const fresh = await fetch(request);
      if (fresh.ok) {
        const cache = await caches.open(CACHE);
        await cache.put(request, fresh.clone());
      }
      return fresh;
    })(),
  );
});
