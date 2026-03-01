// ═══════════════════════════════════════════════════════════
//  GROUP FINANCIAL PORTAL — Service Worker
//  Caches all three app files for full offline use
// ═══════════════════════════════════════════════════════════

const CACHE_NAME    = 'group-portal-v1';
const OFFLINE_FILES = [
  './portal.html',
  './app.html',
  './personal.html',
  './manifest.json'
];

// ── Install: cache all core files ──────────────────────────
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return cache.addAll(OFFLINE_FILES);
    })
  );
  self.skipWaiting();
});

// ── Activate: clear old caches ─────────────────────────────
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

// ── Fetch: serve from cache, fall back to network ──────────
self.addEventListener('fetch', event => {
  // Only handle same-origin requests
  if (!event.request.url.startsWith(self.location.origin)) {
    return;
  }

  event.respondWith(
    caches.match(event.request).then(cached => {
      if (cached) return cached;

      // Not in cache — try network, then cache the response
      return fetch(event.request).then(response => {
        if (!response || response.status !== 200 || response.type !== 'basic') {
          return response;
        }
        const clone = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
        return response;
      }).catch(() => {
        // Network failed and not in cache — return offline fallback for HTML
        if (event.request.destination === 'document') {
          return caches.match('./portal.html');
        }
      });
    })
  );
});
