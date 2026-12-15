// 內容區｜我要出境：出境退稅流程圖＋退款方式＋更多說明。
import { tx } from '../../js/blocks.js?v=tfc-test-2026-12-15-5';
import { ic } from '../shared/icons.js?v=tfc-test-2026-12-15-5';
import { assetUrl } from '../../js/util.js?v=tfc-test-2026-12-15-5';
import i18n from './i18n.js?v=tfc-test-2026-12-15-5';

const METHODS = [['cash', 'cash'], ['card', 'card'], ['wallet', 'wallet']];

function node(no, icon, title, sub) {
  return `<div class="b-depart__node"><span class="b-depart__no">${no}</span><span class="b-depart__ic">${ic[icon]}</span><span><strong>${tx(title)}</strong><small>${tx(sub)}</small></span></div>`;
}

const arrow = () => `<div class="b-depart__arrow">${ic.chev}</div>`;

function renderOld(ctx) {
  const chosen = ctx.vault?.refundMethod || '';
  const methods = METHODS.map(([id, icon]) => `<button type="button" class="b-depart__m ${chosen === id ? 'is-on' : ''}" data-action="set-method" data-method="${id}" aria-pressed="${chosen === id}">${ic[icon]}<strong data-k="${`dep.m.${id}`}">${tx(`dep.m.${id}`)}</strong><small data-k="${`dep.m.${id}.hint`}">${tx(`dep.m.${id}.hint`)}</small></button>`).join('');
  return `<div class="b-depart">
    <div class="b-depart__fh"><h2 data-k="${'dep.title'}">${tx('dep.title')}</h2><span data-k="${'dep.lead'}">${tx('dep.lead')}</span></div>
    ${node(1, 'bag', 'dep.s1', 'dep.s1.sub')}
    ${arrow()}
    ${node(2, 'kiosk', 'dep.s2', 'dep.s2.sub')}
    ${arrow()}
    <div class="b-depart__split">
      <div class="b-depart__res is-green"><span class="b-depart__lamp">${ic.check}</span><strong data-k="${'dep.green'}">${tx('dep.green')}</strong><small data-k="${'dep.green.sub'}">${tx('dep.green.sub')}</small></div>
      <div class="b-depart__res is-red"><span class="b-depart__lamp">${ic.x}</span><strong data-k="${'dep.red'}">${tx('dep.red')}</strong><small data-k="${'dep.red.sub'}">${tx('dep.red.sub')}</small></div>
    </div>
    ${arrow()}
    ${node(3, 'suitcase', 'dep.s3', 'dep.s3.sub')}
    ${arrow()}
    <div class="b-depart__refund">
      <h3><span class="b-depart__no is-inline">4</span>${ic.wallet}<span data-k="${'dep.s4'}">${tx('dep.s4')}</span></h3>
      <div class="b-depart__methods">${methods}</div>
      <p class="b-depart__time">${ic.clock}<span data-k="${'dep.time'}">${tx('dep.time')}</span></p>
      <p class="b-depart__hint">${chosen ? tx('dep.chosen') : tx('dep.choose')}</p>
    </div>
    <details class="b-depart__more"><summary data-k="${'dep.more'}">${tx('dep.more')}</summary><ol>
      <li data-k="${'dep.more1'}">${tx('dep.more1')}</li><li data-k="${'dep.more2'}">${tx('dep.more2')}</li><li data-k="${'dep.more3'}">${tx('dep.more3')}</li><li data-k="${'dep.more4'}">${tx('dep.more4')}</li><li data-k="${'dep.more5'}">${tx('dep.more5')}</li><li data-k="${'dep.more6'}">${tx('dep.more6')}</li>
    </ol></details>
    <div class="b-depart__links">
      <a class="b-depart__btn" href="#/airport">${ic.plane}<span data-k="${'dep.airport'}">${tx('dep.airport')}</span></a>
      <a class="b-depart__btn is-ghost" href="#/trip">${ic.clock}<span data-k="${'dep.trip'}">${tx('dep.trip')}</span></a>
      <button type="button" class="b-depart__btn is-ghost" data-action="open-paste">${ic.doc}<span data-k="${'dep.paste'}">${tx('dep.paste')}</span></button>
    </div>
  </div>`;
}


// ---- 新版（第二批）：出境退稅流程說明頁（只有文字和照片）。 ----
// 舊版（選退款方式、離境模式、填航班、快速貼上的按鈕）的 renderOld 和 METHODS 保留在上面，
// 選退款方式會放進「資料」面板（第三批），離境模式入口和航班的去向在第四批處理。
// 照片是從網路抓來排版用的，來源記在 media/depart/來源清單.md，之後換成自己拍的。
const PHOTOS = {
  lobby: 'media/depart/depart-lobby.webp.b64',
  sign: 'media/depart/taxrefund-sign.webp.b64',
  kiosk: 'media/depart/kiosk-area.webp.b64',
  green: 'media/depart/result-green.webp.b64',
  red: 'media/depart/result-red.webp.b64',
  wifi: 'media/depart/vjw-wifi.webp.b64',
  cash: 'media/depart/cash-refund-sign.webp.b64'
};
const photoCache = new Map();

function loadPhoto(key) {
  if (!photoCache.has(key)) {
    photoCache.set(key, fetch(assetUrl(PHOTOS[key])).then((res) => (res.ok ? res.text() : '')).then((text) => (text ? `data:image/webp;base64,${text.trim()}` : '')).catch(() => ''));
  }
  return photoCache.get(key);
}

// 先放空的 <img>，載好再填入（和官方 logo 的做法一樣）。
function photo(key, captionKey, cls = '') {
  loadPhoto(key).then((url) => {
    for (const img of document.querySelectorAll(`img[data-photo="${key}"]`)) if (url && !img.dataset.ceSrc) img.src = url;
  });
  return `<figure class="b-depart__fig ${cls}"><img data-photo="${key}" data-img="depart.photo.${key}" alt="${tx(captionKey)}" decoding="async"><figcaption>${tx(captionKey)}</figcaption></figure>`;
}

function step(no, title, body, extra = '') {
  return `<section class="b-depart__st"><div class="b-depart__sthead"><span class="b-depart__no2">${no}</span><h3>${title}</h3></div><p>${body}</p>${extra}</section>`;
}

function render() {
  return `<div class="b-depart b-depart--guide">
    <div class="b-depart__intro"><h2 data-k="${'dep.g.title'}">${tx('dep.g.title')}</h2><p data-k="${'dep.g.lead'}">${tx('dep.g.lead')}</p></div>
    ${step(1, tx('dep.g.s1.t'), tx('dep.g.s1.p'), photo('lobby', 'dep.g.cap.lobby') + photo('sign', 'dep.g.cap.sign', 'is-small'))}
    ${step(2, tx('dep.g.s2.t'), tx('dep.g.s2.p'), photo('kiosk', 'dep.g.cap.kiosk') + `<div class="b-depart__duo">${photo('green', 'dep.g.cap.green')}${photo('red', 'dep.g.cap.red')}</div>` + `<ul class="b-depart__res2"><li class="is-green"><b data-k="${'dep.green'}">${tx('dep.green')}</b><span data-k="${'dep.g.green.p'}">${tx('dep.g.green.p')}</span></li><li class="is-red"><b data-k="${'dep.red'}">${tx('dep.red')}</b><span data-k="${'dep.g.red.p'}">${tx('dep.g.red.p')}</span></li></ul>`)}
    ${step(3, tx('dep.g.s3.t'), tx('dep.g.s3.p'))}
    <section class="b-depart__blk"><h3 data-k="${'dep.g.refund.t'}">${tx('dep.g.refund.t')}</h3><p data-k="${'dep.g.refund.p1'}">${tx('dep.g.refund.p1')}</p><p data-k="${'dep.g.refund.p2'}">${tx('dep.g.refund.p2')}</p>${photo('cash', 'dep.g.cap.cash', 'is-small')}</section>
    <section class="b-depart__blk"><h3 data-k="${'dep.g.vjw.t'}">${tx('dep.g.vjw.t')}</h3><p data-k="${'dep.g.vjw.p'}">${tx('dep.g.vjw.p')}</p>${photo('wifi', 'dep.g.cap.wifi', 'is-small')}</section>
    <section class="b-depart__blk is-notes"><h3 data-k="${'dep.g.notes.t'}">${tx('dep.g.notes.t')}</h3><ul>
      <li data-k="${'dep.more2'}">${tx('dep.more2')}</li><li data-k="${'dep.more3'}">${tx('dep.more3')}</li><li data-k="${'dep.more4'}">${tx('dep.more4')}</li><li data-k="${'dep.more5'}">${tx('dep.more5')}</li><li data-k="${'dep.g.n6'}">${tx('dep.g.n6')}</li><li data-k="${'dep.g.n7'}">${tx('dep.g.n7')}</li><li data-k="${'dep.g.n8'}">${tx('dep.g.n8')}</li>
    </ul></section>
    <p class="b-depart__src" data-k="${'dep.g.src'}">${tx('dep.g.src')}</p>
  </div>`;
}

export default { id: 'content-depart', i18n, render };
