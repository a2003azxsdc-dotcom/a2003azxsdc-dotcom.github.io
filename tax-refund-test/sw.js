const VERSION = "tfc-test-2026-12-08-2";
const CACHE_PREFIX = "tfc-test-";
const FILES = [
  "./css/app.css",
  "./data/PINYIN-NOTICE.txt",
  "./data/airports.json",
  "./data/banner-triggers.json",
  "./data/customs-wifi.json",
  "./data/detection-rules.json",
  "./data/pinyin.json",
  "./data/platforms.json",
  "./icons/icon.svg",
  "./icons/maskable.svg",
  "./index.html",
  "./js/actions.js",
  "./js/address.js",
  "./js/app.js",
  "./js/bus.js",
  "./js/crypto.js",
  "./js/detect.js",
  "./js/domain.js",
  "./js/i18n.js",
  "./js/icons.js",
  "./js/ics.js",
  "./js/mascot.js",
  "./js/mrz.js",
  "./js/ocr.js",
  "./js/state.js",
  "./js/store.js",
  "./js/util.js",
  "./js/vendor/LICENSE-jsQR.txt",
  "./js/vendor/NOTICE-jsQR.txt",
  "./js/vendor/jsQR.js",
  "./js/view.js",
  "./locales/en.json",
  "./locales/ja.json",
  "./locales/ko.json",
  "./locales/zh-CN.json",
  "./locales/zh-TW.json",
  "./manifest.webmanifest",
  "./samples/qr-global-blue.svg",
  "./samples/qr-j-taxrefund.svg",
  "./samples/qr-jprefund.svg",
  "./samples/qr-pie-vat.svg",
  "./samples/qr-unknown.svg",
  "./sw.js"
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    await cache.addAll(FILES.map((path) => new URL(path, self.location).href));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith(CACHE_PREFIX) && key !== VERSION).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

const OCR_HOSTS = new Set(['cdn.jsdelivr.net']);

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (OCR_HOSTS.has(url.hostname)) {
    event.respondWith((async () => {
      const cache = await caches.open(VERSION);
      const cached = await cache.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response && (response.ok || response.type === 'opaque')) {
        await cache.put(request, response.clone());
      }
      return response;
    })());
    return;
  }
  if (url.origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response.ok) cache.put(request, response.clone());
      return response;
    } catch (error) {
      if (request.mode === 'navigate') {
        const shell = await cache.match(new URL('./index.html', self.location).href);
        if (shell) return shell;
      }
      throw error;
    }
  })());
});
