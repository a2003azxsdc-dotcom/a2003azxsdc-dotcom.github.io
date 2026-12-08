const VERSION = "tfc-test-2026-12-08-3";
const CACHE_PREFIX = "tfc-test-";
const RUNTIME = "tfc-test-ocr";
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
  "./samples/qr-unknown.svg"
];

function versioned(path) {
  const url = new URL(path, self.location);
  url.searchParams.set("v", VERSION);
  return url.href;
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    await Promise.all(FILES.map(async (path) => {
      const href = versioned(path);
      const response = await fetch(new Request(href, { cache: "reload" }));
      if (!response.ok) throw new Error(path);
      await cache.put(href, response);
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((key) => key.startsWith(CACHE_PREFIX) && key !== VERSION && key !== RUNTIME)
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

const OCR_HOSTS = new Set(["cdn.jsdelivr.net"]);

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin === self.location.origin && url.pathname.endsWith("/sw.js")) return;
  if (OCR_HOSTS.has(url.hostname)) {
    event.respondWith((async () => {
      const cache = await caches.open(RUNTIME);
      const cached = await cache.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response && (response.ok || response.type === "opaque")) {
        await cache.put(request, response.clone());
      }
      return response;
    })());
    return;
  }
  if (url.origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(VERSION);
    if (request.mode === "navigate") {
      try {
        return await fetch(request);
      } catch {
        const shell = await cache.match(versioned("./index.html"));
        if (shell) return shell;
        throw new Error("offline");
      }
    }
    const cached = await cache.match(request);
    if (cached) return cached;
    return fetch(request);
  })());
});
