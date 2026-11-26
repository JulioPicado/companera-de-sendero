/* Companera de sendero — cache name must match js/app.js */
const CACHE = 'companera-v2';

self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

function isHeavy(pathname) {
  return /\.(wav|png)$/.test(pathname);
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (url.searchParams.get('descarga') === '1') {
    event.respondWith(storeFresh(request, url));
    return;
  }

  if (isHeavy(url.pathname)) {
    event.respondWith(cacheFirst(request));
    return;
  }

  event.respondWith(networkFirst(request));
});

async function storeFresh(request, url) {
  const cache = await caches.open(CACHE);
  const response = await fetch(request);
  if (response && response.ok) {
    const clean = new URL(url.toString());
    clean.search = '';
    await cache.put(clean.toString(), response.clone());
  }
  return response;
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response && response.ok) await cache.put(request, response.clone());
  return response;
}

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    if (response && response.ok) await cache.put(request, response.clone());
    return response;
  } catch (error) {
    const cached = await cache.match(request)
      || (request.mode === 'navigate' ? await cache.match('./index.html') || await cache.match('./') : null);
    if (cached) return cached;
    throw error;
  }
}
