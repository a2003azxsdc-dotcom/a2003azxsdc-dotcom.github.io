// 共用：各服務的官方 logo。圖檔放在 media/logos/（點陣圖存成 base64 文字，向量圖直接放 SVG）。
// 來源：J-TaxRefund 官網 favicon（SVG）、JPrefund 官網 apple-touch-icon、Triplabo TaxFree 官網頁首 logo、
// PIE VAT 官網結構化資料裡的 logo（SVG，只取左邊的圖形）、Visit Japan Web 介紹頁（數位廳）的 favicon。
import { assetUrl } from '../../js/util.js?v=tfc-test-2026-12-15-5';

const SRC = {
  vjw: { file: 'media/logos/vjw.png.b64', mime: 'image/png', b64: true },
  'j-taxrefund': { file: 'media/logos/j-taxrefund.svg', mime: 'image/svg+xml' },
  jprefund: { file: 'media/logos/jprefund.png.b64', mime: 'image/png', b64: true },
  triplabo: { file: 'media/logos/triplabo.png.b64', mime: 'image/png', b64: true },
  'pie-vat': { file: 'media/logos/pie-vat.svg', mime: 'image/svg+xml' }
};

const cache = new Map();

function load(id) {
  const src = SRC[id];
  if (!src) return Promise.resolve('');
  if (!cache.has(id)) {
    cache.set(id, fetch(assetUrl(src.file)).then((res) => (res.ok ? res.text() : '')).then((text) => {
      if (!text) return '';
      return src.b64 ? `data:${src.mime};base64,${text.trim()}` : `data:${src.mime};charset=utf-8,${encodeURIComponent(text)}`;
    }).catch(() => ''));
  }
  return cache.get(id);
}

// 先放一個空的 <img>，載好後再填入；載不到就退回字母徽章。
export function logoHtml(id, letter, cls = 'b-prep__logo') {
  if (!SRC[id]) return `<span class="${cls}">${letter}</span>`;
  load(id).then((url) => {
    for (const img of document.querySelectorAll(`img[data-logo="${id}"]`)) {
      if (url) img.src = url;
      else img.replaceWith(Object.assign(document.createElement('span'), { className: cls, textContent: letter }));
    }
  });
  return `<img class="${cls} is-img" data-logo="${id}" alt="" aria-hidden="true">`;
}
