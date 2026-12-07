/* Service Worker for Japan Tax-Refund Manager (Antigravity)
 * Cache prefix strictly 'tfc-agy-'. Scope './'. Never touches other caches.
 */
const CACHE_PREFIX = 'tfc-agy-';
const SHELL_CACHE = `${CACHE_PREFIX}shell-v1`;
const OCR_CACHE = `${CACHE_PREFIX}ocr-v1`;

const SHELL_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon.svg',
  './css/styles.css',
  './data/customs-config.json',
  './i18n/zh-TW.json',
  './i18n/zh-CN.json',
  './i18n/en.json',
  './i18n/ja.json',
  './i18n/ko.json',
  './js/i18n.js',
  './js/storage.js',
  './js/mrz.js',
  './js/tw-address.js',
  './js/carousels.js',
  './js/ics.js',
  './js/app.js'
];

const OCR_CDN_HOSTS = [
  'cdn.jsdelivr.net',
  'unpkg.com',
  'tessdata.projectnaptha.com'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE)
      .then((cache) => cache.addAll(SHELL_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  const validCaches = new Set([SHELL_CACHE, OCR_CACHE]);
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && !validCaches.has(key))
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Cache OCR CDN assets (tesseract.js, worker, core, traineddata) on first use
  if (OCR_CDN_HOSTS.includes(url.hostname)) {
    event.respondWith(
      caches.open(OCR_CACHE).then(async (cache) => {
        const cached = await cache.match(req);
        if (cached) return cached;
        const response = await fetch(req);
        if (response && (response.ok || response.type === 'opaque')) {
          cache.put(req, response.clone()).catch(() => {});
        }
        return response;
      })
    );
    return;
  }

  // Only handle same-origin requests within our SW registration scope
  if (url.origin !== self.location.origin) return;
  const scopePath = new URL(self.registration.scope).pathname;
  if (!url.pathname.startsWith(scopePath)) return;

  // Network-first for JSON configs/i18n so updates reflect cleanly, cache-first fallback for offline
  if (url.pathname.endsWith('.json')) {
    event.respondWith(
      fetch(req)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(SHELL_CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
          }
          return response;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  // Stale-while-revalidate for app shell assets
  event.respondWith(
    caches.open(SHELL_CACHE).then(async (cache) => {
      const cached = await cache.match(req, { ignoreSearch: true });
      const networkPromise = fetch(req)
        .then((response) => {
          if (response && response.ok) {
            cache.put(req, response.clone()).catch(() => {});
          }
          return response;
        })
        .catch(() => null);

      if (cached) {
        return cached;
      }
      const networkResp = await networkPromise;
      if (networkResp) return networkResp;
      if (req.mode === 'navigate') {
        return cache.match('./index.html');
      }
      return new Response('Offline', { status: 503, statusText: 'Offline' });
    })
  );
});
