/*
 * Template for the offline worker. scripts/offlineWorker.js fills in the two
 * placeholders and writes the result to dist/sw.js.
 */
const PREFIX = 'strongroom-';
const CACHE = `${PREFIX}__VERSION__`;
const FILES = __FILES__;
const SHELL = 'index.html';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) =>
        cache.addAll(FILES.map((url) => new Request(url, { cache: 'reload' })))
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter((name) => name.startsWith(PREFIX) && name !== CACHE)
            .map((name) => caches.delete(name))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  if (new URL(request.url).origin !== self.location.origin) return;

  // Pages come from the network first, so a new release shows up on the next
  // visit. Every route is the same shell, so one copy covers them all.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(() =>
        caches.open(CACHE).then((cache) => cache.match(SHELL))
      )
    );
    return;
  }

  event.respondWith(
    caches
      .open(CACHE)
      .then((cache) =>
        cache.match(request).then((copy) => copy ?? fetch(request))
      )
  );
});
