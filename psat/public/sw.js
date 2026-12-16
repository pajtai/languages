// Service worker: keeps a copy of the app and both word lists so the cards work offline.
//
// VERSION is stamped when the app is served: by the deploy workflow on GitHub Pages and by
// server.js locally. A new value makes the browser install this worker again, which downloads
// every file into a new cache and deletes the old one. The page shows the version in its footer.
const VERSION = '__VERSION__';
const CACHE = `psat-${VERSION}`;
const FILES = [
  './',
  'index.html',
  'app.js',
  'style.css',
  'manifest.json',
  'icon-192.png',
  'icon-512.png',
  'apple-touch-icon.png',
  'psat-words.csv',
  'psat-word-parts.csv',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      // 'reload' skips the HTTP cache, so a new version never stores files left over from the old one.
      .then((cache) => cache.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('psat-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Cache first: the saved copy is used even when online. Files only change with a new VERSION.
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.open(CACHE)
      .then((cache) => cache.match(event.request, { ignoreSearch: true }))
      .then((hit) => hit || fetch(event.request))
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'version' && event.ports[0]) event.ports[0].postMessage(VERSION);
});
