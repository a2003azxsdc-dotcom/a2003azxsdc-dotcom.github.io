// 共用零件：「沒有它／有了它」對照圖。首頁情境和分頁的圖片區都用它。
// 圖片放在 media/，用到才下載（滑到才載入），每 3.5 秒自動切換，也可以左右滑或按按鈕切換。
import { tx } from '../../js/blocks.js?v=tfc-test-2026-12-15-5';
import { assetUrl } from '../../js/util.js?v=tfc-test-2026-12-15-5';

// 情境編號 → 圖檔。換圖只要換 media/ 裡的檔案，或改這張表。
export const SCENES = {
  '01': { before: 'media/s01-before.webp.b64', after: 'media/s01-after.webp.b64' },
  '02': { before: 'media/s02-before.webp.b64', after: 'media/s02-after.webp.b64' },
  '03': { before: 'media/s03-before.webp.b64', after: 'media/s03-after.webp.b64' },
  '04': { before: 'media/s04-before.webp.b64', after: 'media/s04-after.webp.b64' }
};

const AUTO_MS = 3500;
const PAUSE_AFTER_TOUCH_MS = 9000;
const cache = new Map();
let timers = [];
let observer = null;

export function compareHtml(id, { size = 'full', alt = '' } = {}) {
  const scene = SCENES[id];
  if (!scene) return '';
  const img = (side) => `<img class="c-compare__img c-compare__img--${side}" data-img="cmp.${id}.${side}" data-src="${scene[side]}" alt="${alt} · ${tx(`cmp.${side}`)}" decoding="async">`;
  return `<div class="c-compare c-compare--${size}" data-compare="${id}" data-side="before">
    <div class="c-compare__stage" data-action="${size === 'thumb' ? 'media-zoom' : 'compare-flip'}" data-id="${id}">
      ${img('before')}${img('after')}
      <span class="c-compare__spin" aria-hidden="true"></span>
    </div>
    <div class="c-compare__switch" role="group">
      <button type="button" data-action="compare-show" data-side="before" data-k="${'cmp.before'}">${tx('cmp.before')}</button>
      <button type="button" data-action="compare-show" data-side="after" data-k="${'cmp.after'}">${tx('cmp.after')}</button>
    </div>
  </div>`;
}

async function loadImage(img) {
  const path = img.dataset.src;
  if (!path || img.dataset.loaded) return;
  img.dataset.loaded = '1';
  try {
    if (!cache.has(path)) {
      cache.set(path, fetch(assetUrl(path)).then((res) => {
        if (!res.ok) throw new Error(path);
        return res.text();
      }).then((text) => `data:image/webp;base64,${text.trim()}`));
    }
    img.src = await cache.get(path);
    img.closest('.c-compare')?.classList.add('is-ready');
  } catch {
    cache.delete(path);
    delete img.dataset.loaded;
  }
}

function setSide(box, side) {
  box.dataset.side = side;
  for (const btn of box.querySelectorAll('.c-compare__switch button')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.side === side));
  }
}

function hold(box) {
  box.dataset.holdUntil = String(Date.now() + PAUSE_AFTER_TOUCH_MS);
}

export function mountCompares(root = document) {
  for (const id of timers) clearInterval(id);
  timers = [];
  observer?.disconnect();
  const boxes = [...root.querySelectorAll('.c-compare')];
  if (!boxes.length) return;
  observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const box = entry.target;
      box.dataset.visible = entry.isIntersecting ? '1' : '';
      if (entry.isIntersecting) box.querySelectorAll('img[data-src]').forEach(loadImage);
    }
  }, { rootMargin: '300px 0px' });
  for (const box of boxes) {
    setSide(box, box.dataset.side || 'before');
    observer.observe(box);
    let startX = 0;
    box.addEventListener('touchstart', (event) => { startX = event.changedTouches[0].clientX; }, { passive: true });
    box.addEventListener('touchend', (event) => {
      const dx = event.changedTouches[0].clientX - startX;
      if (Math.abs(dx) < 40) return;
      hold(box);
      setSide(box, dx < 0 ? 'after' : 'before');
    }, { passive: true });
  }
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (!reduce) {
    timers.push(setInterval(() => {
      for (const box of boxes) {
        if (!box.isConnected || box.dataset.visible !== '1' || !box.classList.contains('is-ready')) continue;
        if (Number(box.dataset.holdUntil || 0) > Date.now()) continue;
        setSide(box, box.dataset.side === 'before' ? 'after' : 'before');
      }
    }, AUTO_MS));
  }
}

const i18n = {
  'zh-TW': { 'cmp.before': '沒有它', 'cmp.after': '有了它', 'cmp.zoomHint': '點圖放大', 'cmp.close': '關閉' },
  'zh-CN': { 'cmp.before': '没有它', 'cmp.after': '有了它', 'cmp.zoomHint': '点图放大', 'cmp.close': '关闭' },
  en: { 'cmp.before': 'Without it', 'cmp.after': 'With it', 'cmp.zoomHint': 'Tap to enlarge', 'cmp.close': 'Close' },
  ja: { 'cmp.before': 'これがないと', 'cmp.after': 'これがあれば', 'cmp.zoomHint': 'タップで拡大', 'cmp.close': '閉じる' },
  ko: { 'cmp.before': '이게 없으면', 'cmp.after': '이게 있으면', 'cmp.zoomHint': '눌러서 크게 보기', 'cmp.close': '닫기' }
};

export default {
  id: 'compare',
  i18n,
  actions: {
    'compare-show': async (el) => {
      const box = el.closest('.c-compare');
      if (!box) return;
      hold(box);
      setSide(box, el.dataset.side);
    },
    'compare-flip': async (el) => {
      const box = el.closest('.c-compare');
      if (!box) return;
      hold(box);
      setSide(box, box.dataset.side === 'before' ? 'after' : 'before');
    }
  }
};
