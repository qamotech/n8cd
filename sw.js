/* N8 Command Deck Mobile — service worker (offline-first)
   Bump VERSION whenever the shell changes so phones pick up the new build.
   v23 (v1.12.0): version-string fix (VERSION constant + registry dates).
   v22 (v1.12.0): weather expansion shell. v21 (v1.11.0): CORE precaches the
   shell only — the big art (muse.png, the 512px icons) runtime-caches on
   first use via the fetch handler below. */
const VERSION = 'n8cd-v23';
const CORE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './favicon.ico',
  './icons/icon-192.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-64.png',
  './muse-face.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(VERSION).then((cache) => cache.addAll(CORE)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  // Weather + anything cross-origin: network only, the page keeps its own
  // last-good copy in localStorage for offline display.
  if (url.origin !== self.location.origin) return;
  // Same-origin: cache-first, then network (and refresh the cache).
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then((hit) => {
      const network = fetch(event.request).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(VERSION).then((cache) => cache.put(event.request, copy));
        }
        return res;
      }).catch(() => hit);
      return hit || network;
    })
  );
});
