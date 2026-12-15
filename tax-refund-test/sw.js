const VERSION = "tfc-test-2026-12-15-5";
const CACHE_PREFIX = "tfc-test-";
const RUNTIME = "tfc-test-ocr";
// 編輯台每次送出把這個數字加 1，讓手機上的離線快取更新（見 編輯台/格式說明.md）。
const CONTENT_REV = 0;
const CONTENT_CACHE = "tfc-test-content";
const FILES = [
  "./blocks/content-depart/content-depart.css",
  "./blocks/content-depart/content-depart.js",
  "./blocks/content-depart/i18n.js",
  "./blocks/content-japan/content-japan.css",
  "./blocks/content-japan/content-japan.js",
  "./blocks/content-japan/i18n.js",
  "./blocks/content-prepare/content-prepare.css",
  "./blocks/content-prepare/content-prepare.js",
  "./blocks/content-prepare/i18n.js",
  "./blocks/data-panel/data-panel.css",
  "./blocks/data-panel/data-panel.js",
  "./blocks/data-panel/i18n.js",
  "./blocks/feedback/feedback.css",
  "./blocks/feedback/feedback.js",
  "./blocks/feedback/i18n.js",
  "./blocks/header/header.css",
  "./blocks/header/header.js",
  "./blocks/header/i18n.js",
  "./blocks/home-cta/home-cta.css",
  "./blocks/home-cta/home-cta.js",
  "./blocks/home-hero/home-hero.css",
  "./blocks/home-hero/home-hero.js",
  "./blocks/home-scenario-01/home-scenario-01.js",
  "./blocks/home-scenario-02/home-scenario-02.js",
  "./blocks/home-scenario-03/home-scenario-03.js",
  "./blocks/home-scenario-04/home-scenario-04.js",
  "./blocks/media/i18n.js",
  "./blocks/media/media.css",
  "./blocks/media/media.js",
  "./blocks/shared/checks.js",
  "./blocks/shared/compare.css",
  "./blocks/shared/compare.js",
  "./blocks/shared/icons.js",
  "./blocks/shared/logos.js",
  "./blocks/shared/scenario.css",
  "./blocks/shared/scenario.js",
  "./blocks/tabs/i18n.js",
  "./blocks/tabs/tabs.css",
  "./blocks/tabs/tabs.js",
  "./blocks/toolbar/i18n.js",
  "./blocks/toolbar/toolbar.css",
  "./blocks/toolbar/toolbar.js",
  "./css/app.css",
  "./css/base.css",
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
  "./js/blocks.js",
  "./js/bus.js",
  "./js/content.js",
  "./js/crypto.js",
  "./js/detect.js",
  "./js/domain.js",
  "./js/i18n.js",
  "./js/icons.js",
  "./js/ics.js",
  "./js/layout.js",
  "./js/mrz.js",
  "./js/ocr.js",
  "./js/state.js",
  "./js/store.js",
  "./js/ui-flags.js",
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
  "./media/depart/cash-refund-sign.webp.b64",
  "./media/depart/depart-lobby.webp.b64",
  "./media/depart/kiosk-area.webp.b64",
  "./media/depart/result-green.webp.b64",
  "./media/depart/result-red.webp.b64",
  "./media/depart/taxrefund-sign.webp.b64",
  "./media/depart/vjw-wifi.webp.b64",
  "./media/logos/j-taxrefund.svg",
  "./media/logos/jprefund.png.b64",
  "./media/logos/pie-vat.svg",
  "./media/logos/triplabo.png.b64",
  "./media/logos/vjw.png.b64",
  "./pages/accounts.js",
  "./pages/airport.js",
  "./pages/learn.js",
  "./pages/pages.js",
  "./pages/parts.js",
  "./pages/profile.js",
  "./pages/receipt.js",
  "./pages/receipts.js",
  "./pages/scan.js",
  "./pages/sources.js",
  "./pages/trip.js",
  "./samples/qr-global-blue.svg",
  "./samples/qr-j-taxrefund.svg",
  "./samples/qr-jprefund.svg",
  "./samples/qr-pie-vat.svg",
  "./samples/qr-triplabo.svg",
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
      .filter((key) => key.startsWith(CACHE_PREFIX) && key !== VERSION && key !== RUNTIME && key !== CONTENT_CACHE)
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
  // 編輯台的內容檔和上傳圖片：先上網拿最新的，沒網路才用上次存的。編輯台頁面本身不經過快取。
  if (/\/(content|media\/edit)\//.test(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(CONTENT_CACHE);
      const key = url.origin + url.pathname + "?rev=" + CONTENT_REV;
      try {
        const response = await fetch(request, { cache: "no-store" });
        if (response.ok) await cache.put(key, response.clone());
        return response;
      } catch {
        const cached = await cache.match(key);
        if (cached) return cached;
        throw new Error("offline");
      }
    })());
    return;
  }
  if (decodeURIComponent(url.pathname).includes("/編輯台/")) return;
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
