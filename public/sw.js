const CACHE_PREFIX = 'monotheist-library-';
const CACHE_NAME = `${CACHE_PREFIX}shell-v2`;
const APP_SHELL = ['/', '/index.html', '/manifest.webmanifest'];
const MAX_RUNTIME_ENTRIES = 80;

async function trimRuntimeCache(cache) {
  const keys = await cache.keys();
  const excess = keys.length - MAX_RUNTIME_ENTRIES;
  if (excess <= 0) return;
  await Promise.all(keys.slice(0, excess).map((request) => cache.delete(request)));
}

async function cacheResponse(request, response) {
  if (!response || !response.ok || response.type !== 'basic') return;
  try {
    const cache = await caches.open(CACHE_NAME);
    await cache.put(request, response);
    await trimRuntimeCache(cache);
  } catch (error) {
    // Cache quota/private-mode failures must never break a successful network response.
    console.warn('Library offline cache skipped:', error);
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // API responses and third-party font/CDN requests are deliberately not cached.
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(async (response) => {
          if (response.ok) await cacheResponse('/index.html', response.clone());
          return response;
        })
        .catch(async () => (await caches.match('/index.html')) || (await caches.match('/')))
    );
    return;
  }

  // Vite production assets are content-hashed. Cache-first keeps the current
  // application bundle available offline; bounded entries prevent unbounded growth.
  if (/\/assets\//.test(url.pathname) || /\.(?:js|css|woff2?|png|jpe?g|svg|webp|ico)$/.test(url.pathname)) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then(async (response) => {
          await cacheResponse(request, response.clone());
          return response;
        });
      })
    );
  }
});