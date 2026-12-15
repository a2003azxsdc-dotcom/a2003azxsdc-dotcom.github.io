// 子頁面：圖解說明（左右滑）
import { STATUS_TABS, estimateYen, hasRealReceipt, receiptStatus, tabOf } from '../js/domain.js?v=tfc-test-2026-12-15-5';
import { icons } from '../js/icons.js?v=tfc-test-2026-12-15-5';
import { getLang, t } from '../js/i18n.js?v=tfc-test-2026-12-15-5';
import { state } from '../js/state.js?v=tfc-test-2026-12-15-5';
import { esc, formatDate, formatYen, todayISO } from '../js/util.js?v=tfc-test-2026-12-15-5';
import { backupCard, badge, englishName, field, gapBox, tx, vault } from './parts.js?v=tfc-test-2026-12-15-5';

const ART = { passport: 'passport', register: 'form', scan: 'scan', refund: 'depart', kiosk: 'kiosk' };

const SCENES = {
  passport: `<svg viewBox="0 0 280 160" class="art"><rect width="280" height="160" rx="18" fill="#f4f0e6"/><rect x="78" y="28" width="124" height="104" rx="8" fill="#1e4636"/><rect x="90" y="42" width="46" height="58" rx="4" fill="#f7f3ea"/><circle cx="113" cy="62" r="10" fill="#c45c26"/><path d="M96 92h34" stroke="#1e4636" stroke-width="3"/><path d="M148 50h40M148 66h40M148 82h28" stroke="#f7f3ea" stroke-width="4" stroke-linecap="round"/></svg>`,
  form: `<svg viewBox="0 0 280 160" class="art"><rect width="280" height="160" rx="18" fill="#f4f0e6"/><rect x="70" y="22" width="90" height="116" rx="10" fill="#24362f"/><rect x="80" y="36" width="70" height="88" rx="4" fill="#f7f3ea"/><path d="M90 52h50M90 66h40M90 80h46" stroke="#1e4636" stroke-width="3" stroke-linecap="round"/><rect x="168" y="48" width="52" height="64" rx="8" fill="#8f2d2a"/><path d="M182 80l8 8 16-18" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg>`,
  scan: `<svg viewBox="0 0 280 160" class="art"><rect width="280" height="160" rx="18" fill="#f4f0e6"/><rect x="96" y="18" width="88" height="124" rx="12" fill="#1c1915"/><rect x="106" y="32" width="68" height="86" rx="4" fill="#f7f3ea"/><path d="M118 48h44M118 62h36M118 92h44" stroke="#1e4636" stroke-width="3" stroke-linecap="round"/><circle cx="196" cy="108" r="22" fill="#8f2d2a"/><circle cx="196" cy="108" r="8" fill="none" stroke="#fff" stroke-width="3"/></svg>`,
  depart: `<svg viewBox="0 0 280 160" class="art"><rect width="280" height="160" rx="18" fill="#f4f0e6"/><path d="M40 108h200" stroke="#1e4636" stroke-width="3"/><path d="M70 108l40-46 18 10 36-28 10 8-28 22 16 10z" fill="#1e4636"/><rect x="168" y="36" width="70" height="44" rx="8" fill="#8f2d2a"/><path d="M182 58h42" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg>`,
  kiosk: `<svg viewBox="0 0 280 160" class="art"><rect width="280" height="160" rx="18" fill="#f4f0e6"/><rect x="108" y="24" width="64" height="112" rx="8" fill="#1e4636"/><rect x="118" y="36" width="44" height="36" rx="4" fill="#e7f5ec"/><circle cx="140" cy="54" r="8" fill="#1d6b45"/><rect x="122" y="84" width="36" height="28" rx="3" fill="#f7f3ea"/><path d="M128 98h24" stroke="#1e4636" stroke-width="3"/></svg>`
};

function carousel(id) {
  const total = 3;
  const index = state.ui.slide?.id === id ? state.ui.slide.index : 0;
  const dots = [0, 1, 2].map((n) => `<button type="button" class="dot${n === index ? ' on' : ''}" data-action="slide-go" data-id="${id}" data-index="${n}" aria-label="${n + 1}"></button>`).join('');
  return `<section class="carousel" data-carousel="${id}">
    <div class="art-wrap">${SCENES[ART[id]] || SCENES.form}</div>
    <h2 data-k="${`slide.${id}.${index}.title`}">${tx(`slide.${id}.${index}.title`)}</h2>
    <p class="prose" data-k="${`slide.${id}.${index}.body`}">${tx(`slide.${id}.${index}.body`)}</p>
    <div class="dots">${dots}</div>
    <button type="button" class="btn" data-action="slide-next" data-id="${id}" data-total="${total}">${tx(index === total - 1 ? 'slide.done' : 'slide.next')}</button>
  </section>`;
}

export function render(id) {
  const key = ['passport', 'register', 'scan', 'refund', 'kiosk'].includes(id) ? id : 'passport';
  return `<p><a href="#/home" data-k="${'common.back'}">${tx('common.back')}</a></p>${carousel(key)}`;
}
