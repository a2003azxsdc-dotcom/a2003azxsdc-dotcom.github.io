import { STATUS_TABS, estimateYen, hasRealReceipt, profileGaps, receiptStatus, tabOf } from './domain.js?v=tfc-test-2026-12-08-3';
import { icons } from './icons.js?v=tfc-test-2026-12-08-3';
import { mascotSvg } from './mascot.js?v=tfc-test-2026-12-08-3';
import { getLang, t } from './i18n.js?v=tfc-test-2026-12-08-3';
import { state } from './state.js?v=tfc-test-2026-12-08-3';
import { getStoreError, getVault, hasLegacyVault } from './store.js?v=tfc-test-2026-12-08-3';
import { esc, formatDate, formatYen, todayISO } from './util.js?v=tfc-test-2026-12-08-3';

function tx(key, vars) {
  const safe = {};
  if (vars) for (const [name, value] of Object.entries(vars)) safe[name] = esc(value);
  return t(key, safe);
}

function vault() {
  return getVault();
}

export function shownProfile() {
  return state.ui.profileDraft || vault()?.profile || {};
}

export function gapNames(profile = shownProfile()) {
  return profileGaps(profile).map((id) => t(`gap.${id}`));
}

export function gapBox(profile) {
  const gaps = profileGaps(profile);
  if (!gaps.length) return `<p class="gap-done">${tx('home.gapDone')}</p>`;
  return `<div class="gap-card"><p>${tx('home.gapLead')}</p><ul class="gap-list">${gaps.map((id) => `<li>${tx(`gap.${id}`)}</li>`).join('')}</ul></div>`;
}

export function mountPetals() {
  if (document.getElementById('petals')) return;
  document.body.insertAdjacentHTML('beforeend', petals());
}

function petals() {
  const bits = Array.from({ length: 12 }, (_, index) => {
    const left = (index * 8.3 + 3).toFixed(1);
    const delay = (index * 0.28).toFixed(2);
    const duration = (6.2 + (index % 4) * 0.6).toFixed(1);
    const size = 10 + (index % 3) * 3;
    return `<i class="petal" style="left:${left}%;animation-delay:${delay}s;animation-duration:${duration}s;width:${size}px;height:${size + 3}px"></i>`;
  }).join('');
  return `<div class="petals" id="petals" aria-hidden="true">${bits}</div>`;
}

function englishName(profile) {
  return [profile?.surname, profile?.givenNames].filter(Boolean).join(' ');
}

function field(name, label, value, extra = {}) {
  const invalid = state.ui.errors?.[name] ? ' invalid' : '';
  const control = extra.kind === 'area'
    ? `<textarea name="${name}" rows="${extra.rows || 3}" placeholder="${esc(extra.placeholder || '')}">${esc(value || '')}</textarea>`
    : `<input name="${name}" type="${extra.type || 'text'}" value="${esc(value || '')}" placeholder="${esc(extra.placeholder || '')}" autocomplete="off" ${extra.mode ? `inputmode="${extra.mode}"` : ''}>`;
  const hint = state.ui.errors?.[name] ? `<small class="err">${tx(`err.${state.ui.errors[name]}`)}</small>` : (extra.hint ? `<small class="muted">${tx(extra.hint)}</small>` : '');
  return `<label class="field${invalid}" data-field="${name}"><span>${tx(label)}</span>${control}${hint}</label>`;
}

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
    <h2>${tx(`slide.${id}.${index}.title`)}</h2>
    <p class="prose">${tx(`slide.${id}.${index}.body`)}</p>
    <div class="dots">${dots}</div>
    <button type="button" class="btn" data-action="slide-next" data-id="${id}" data-total="${total}">${tx(index === total - 1 ? 'slide.done' : 'slide.next')}</button>
  </section>`;
}

function stageBar(active) {
  const items = [1, 2, 3].map((n) => `<a href="${['#/profile', '#/scan', '#/depart'][n - 1]}" class="${active === n ? 'on' : ''}"><b>${n}</b><span>${tx(`stage.${n}`)}</span></a>`).join('');
  return `<nav class="stages" aria-label="${tx('stage.label')}">${items}</nav>`;
}

export function headerHtml() {
  const lang = getLang();
  const menu = state.ui.langOpen ? `<div class="lang-pop">${['zh-TW', 'zh-CN', 'en', 'ja', 'ko'].map((id) => {
    const label = { 'zh-TW': '繁體中文', 'zh-CN': '简体中文', en: 'English', ja: '日本語', ko: '한국어' }[id];
    return `<button type="button" data-action="set-lang" data-lang="${id}" ${id === lang ? 'aria-current="true"' : ''}>${label}</button>`;
  }).join('')}</div>` : '';
  return `<a class="brand" href="#/home"><span class="logo-mark" aria-hidden="true">退</span><span><strong>${tx('app.brand')}</strong></span></a>
    <div class="head-actions"><span class="test-badge">TEST</span><button type="button" class="lang-btn" data-action="toggle-lang">${icons.globe}<span>${esc(lang)}</span></button>${menu}</div>`;
}

export function tabHtml() {
  const introDone = Boolean(vault()?.settings?.introSeen) && !state.ui.talk;
  const pulse = introDone && profileGaps(shownProfile()).length ? ' tab-pulse' : '';
  return `<a class="tab-link${pulse}" href="#/profile" aria-current="${state.route.page === 'profile' ? 'page' : 'false'}">${icons.vault}<span>${tx('nav.passport')}</span></a>
    <button type="button" class="scan-tab" data-action="soon"><span class="scan-orb">${icons.scan}</span><span>${tx('nav.scanTrip')}</span></button>
    <button type="button" class="tab-link" data-action="soon">${icons.plane}<span>${tx('nav.departReg')}</span></button>`;
}

function homePage() {
  const data = vault() || {};
  const introSeen = Boolean(data.settings?.introSeen);
  const talk = state.ui.talk;
  const showScript = Boolean(talk) || !introSeen;
  const index = talk?.index || 0;
  const full = t(`home.talk.${index}`);
  const shown = talk?.shown || 0;
  const script = showScript ? `<div class="vn-wrap">
      ${mascotSvg()}
      <div class="vn-box" data-action="talk-skip">
        <p class="vn-text" data-talk data-full="${esc(full)}" data-shown="${shown}">${esc(full.slice(0, shown))}</p>
        <button type="button" class="btn" data-action="talk-next" ${shown < full.length ? 'hidden' : ''}>${tx('home.talkNext')}</button>
      </div>
    </div>` : `<div class="vn-wrap remind">
      ${mascotSvg()}
      <div class="vn-box"><p class="vn-text">${profileGaps(shownProfile()).length ? tx('home.gapInvite') : tx('home.gapDone')}</p></div>
    </div>`;
  return `${script}
    <div id="home-gaps" ${showScript ? 'hidden' : ''}>${gapBox(shownProfile())}</div>
    <p class="home-links"><button type="button" class="text-link" data-action="talk-replay">${tx('home.replay')}</button>
      <a href="#/sources">${tx('home.sources')}</a></p>`;
}

function profilePage() {
  const data = vault();
  const draft = state.ui.profileDraft || data.profile;
  const viewing = data.profile.saved && state.ui.editing !== true;
  if (viewing) {
    const p = data.profile;
    return `${stageBar(1)}<section class="card"><p class="eyebrow">${tx('stage.1')}</p><h2>${tx('profile.savedTitle')}</h2>
      <dl class="kvs"><dt>${tx('profile.name')}</dt><dd>${esc(englishName(p))}</dd>
      <dt>${tx('profile.passportNo')}</dt><dd>${esc(p.passportNo)}</dd>
      <dt>${tx('profile.email')}</dt><dd>${esc(p.email)}</dd>
      <dt>${tx('profile.addressEn')}</dt><dd>${esc(p.addressEn)}</dd></dl>
      <div class="row"><button type="button" class="btn" data-action="edit-profile">${tx('profile.edit')}</button><a class="btn-ghost" href="#/accounts">${tx('profile.toAccounts')}</a></div>
      <div id="profile-gaps">${gapBox(p)}</div>
    </section>${backupCard()}`;
  }
  return `${stageBar(1)}<form id="profile-form">
    <section class="card">
      <p class="eyebrow">${tx('stage.1')}</p>
      <h2>${tx('profile.title')}</h2>
      <p class="prose">${tx('profile.lead')}</p>
      <a class="text-link" href="#/learn/passport">${tx('profile.how')}</a>
      <button type="button" class="btn" data-action="pick-passport">${tx('profile.ocr')}</button>
      <input id="passport-file" type="file" accept="image/*" capture="environment" hidden>
      <p class="callout" data-ocr-status ${state.ui.ocrStatus ? '' : 'hidden'}>${state.ui.ocrStatus ? tx(`ocr.${state.ui.ocrStatus}`) : ''}</p>
      <details><summary>${tx('profile.mrzToggle')}</summary>
        <label class="field"><span>${tx('profile.mrz')}</span><textarea id="mrz-paste" rows="3" placeholder="P<..."></textarea></label>
        <button type="button" class="btn-ghost" data-action="apply-mrz">${tx('profile.mrzApply')}</button>
      </details>
    </section>
    <section class="card">
      <h2>${tx('profile.passport')}</h2>
      <div class="grid-2">${field('surname', 'profile.surname', draft.surname, { placeholder: 'CHEN' })}${field('givenNames', 'profile.given', draft.givenNames, { placeholder: 'MEI LING' })}</div>
      ${field('passportNo', 'profile.passportNo', draft.passportNo)}
      ${field('nationality', 'profile.nationality', draft.nationality, { placeholder: 'TWN', hint: 'profile.natHint' })}
      <div class="grid-2">${field('dob', 'profile.dob', draft.dob, { type: 'date' })}${field('expiry', 'profile.expiry', draft.expiry, { type: 'date' })}</div>
      ${field('sex', 'profile.sex', draft.sex, { placeholder: 'F' })}
    </section>
    <section class="card">
      <h2>${tx('profile.mailTitle')}</h2>
      ${field('email', 'profile.email', draft.email, { type: 'email', placeholder: 'you@example.com' })}
    </section>
    <section class="card">
      <h2>${tx('profile.addrTitle')}</h2>
      <p class="muted">${tx('profile.addrLead')}</p>
      ${field('addressZh', 'profile.addressZh', draft.addressZh, { kind: 'area', placeholder: '110臺北市大安區信義路五段7號' })}
      <button type="button" class="btn-ghost" data-action="convert-tw">${tx('profile.convert')}</button>
      ${field('addressEn', 'profile.addressEn', draft.addressEn, { kind: 'area', hint: 'profile.addrHint' })}
    </section>
    <div id="profile-gaps">${gapBox(draft)}</div>
    <button class="btn btn-block" type="submit" data-action="save-profile">${tx('profile.save')}</button>
  </form>${backupCard()}`;
}

function backupCard() {
  return `<section class="card"><h2>${tx('backup.title')}</h2><p class="muted">${tx('backup.lead')}</p>
    <div class="row"><button type="button" class="btn-ghost" data-action="export-backup">${tx('backup.export')}</button>
      <button type="button" class="btn-ghost" data-action="pick-backup">${tx('backup.import')}</button></div>
    <input id="backup-file" type="file" accept="application/json,.json" hidden></section>`;
}

function accountsPage() {
  const data = vault();
  const cards = (state.data.platforms || []).map((item) => {
    const account = data.accounts?.[item.id] || {};
    return `<article class="card" id="acct-${item.id}">
      <div class="row"><h2>${tx(`platform.${item.id}.name`)}</h2><span class="badge muted">${tx(`platform.kind.${item.kind || 'web'}`)}</span></div>
      <p>${tx(`platform.${item.id}.blurb`)}</p>
      <div class="merchant-row">${(item.merchants || []).map((shop) => `<span class="merchant" style="--shop:${esc(shop.color)}">${esc(shop.name)}</span>`).join('')}</div>
      <p class="callout">${tx(`platform.${item.id}.pain`)}</p>
      <div class="row"><a class="btn-ghost" href="#/learn/register">${tx('accounts.carousel')}</a>
        <button type="button" class="btn" data-action="open-site" data-url="${esc(item.officialUrl)}" data-platform="${item.id}">${tx('accounts.open')}</button></div>
      <label class="field"><span>${tx('accounts.login')}</span><input data-field="id" value="${esc(account.loginId || account.email || '')}" placeholder="ID" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
      <label class="field"><span>${tx('accounts.note')}</span><input data-field="note" value="${esc(account.note || '')}" autocomplete="off"></label>
      <label class="field"><span>${tx('accounts.password')}</span><input data-field="secret" value="${esc(account.password || '')}" placeholder="${esc(t('accounts.passwordPh'))}" autocomplete="off" spellcheck="false"></label>
      <button type="button" class="btn-ghost" data-action="save-account" data-platform="${item.id}">${tx('accounts.save')}</button>
    </article>`;
  }).join('');
  return `${stageBar(1)}<section class="card"><p class="eyebrow">${tx('stage.1')}</p><h2>${tx('accounts.title')}</h2><p class="prose">${tx('accounts.lead')}</p>
    <button type="button" class="btn" data-action="open-paste">${tx('paste.open')}</button></section>${cards}`;
}

function scanPage() {
  const data = vault();
  const unlocked = hasRealReceipt(data);
  const draft = state.ui.draft || {};
  return `${stageBar(2)}<section class="card">
    <p class="eyebrow">${tx('stage.2')}</p>
    <h2>${tx('scan.title')}</h2>
    <p class="prose">${tx(unlocked ? 'scan.unlocked' : 'scan.locked')}</p>
    <a class="text-link" href="#/learn/scan">${tx('scan.how')}</a>
    <div class="finder">${state.ui.scanning ? '<video id="scan-video" playsinline autoplay muted></video>' : `<p class="muted">${tx('scan.idle')}</p>`}</div>
    <canvas id="scan-canvas" hidden></canvas>
    ${state.ui.cameraError ? `<p class="err">${tx(`scan.cam.${state.ui.cameraError}`)}</p>` : ''}
    <div class="row"><button type="button" class="btn" data-action="start-camera">${icons.camera}<span>${tx('scan.start')}</span></button>
      <button type="button" class="btn-ghost" data-action="stop-camera">${tx('scan.stop')}</button>
      <button type="button" class="btn-ghost" data-action="pick-album">${tx('scan.album')}</button></div>
    <input id="file-album" type="file" accept="image/*" hidden>
    <div class="samples">${[['j-taxrefund','samples/qr-j-taxrefund.svg'],['jprefund','samples/qr-jprefund.svg'],['global-blue','samples/qr-global-blue.svg'],['pie-vat','samples/qr-pie-vat.svg'],['unknown','samples/qr-unknown.svg']].map(([id, src]) => `<button type="button" data-action="decode-sample" data-src="${src}"><img src="${src}" alt="${esc(id)}"></button>`).join('')}</div>
    <form id="draft-form">
      ${field('merchant', 'receipts.merchant', draft.merchant || '')}
      ${field('purchasedOn', 'receipts.date', draft.purchasedOn || todayISO(), { type: 'date' })}
      ${field('totalExcl', 'receipts.excl', draft.totalExcl || '', { mode: 'numeric' })}
      <label class="field"><span>${tx('receipts.category')}</span><select name="category">${['goods', 'food', 'other'].map((id) => `<option value="${id}" ${draft.category === id ? 'selected' : ''}>${tx(`cat.${id}`)}</option>`).join('')}</select></label>
      ${unlocked ? `<label class="field"><span>${tx('scan.platform')}</span><select name="platformId"><option value="">${tx('scan.platformNone')}</option>${(state.data.platforms || []).map((item) => `<option value="${item.id}" ${draft.platformId === item.id ? 'selected' : ''}>${tx(`platform.${item.id}.name`)}</option>`).join('')}</select></label>` : `<p class="muted">${tx('scan.platformLater')}</p>`}
      <button class="btn btn-block" type="submit" data-action="save-draft">${tx('scan.save')}</button>
    </form>
    <p class="muted">${tx('scan.threshold')}</p>
  </section>`;
}

function receiptsPage() {
  const data = vault();
  const rows = data.receipts || [];
  const live = rows.filter((receipt) => !receipt.voided);
  const yen = live.reduce((sum, receipt) => sum + estimateYen(receipt), 0);
  const excl = live.reduce((sum, receipt) => sum + (Number(receipt.totalExcl) || 0), 0);
  const tab = state.ui.receiptTab || 'all';
  const tabs = STATUS_TABS.map((id) => `<button type="button" data-action="receipt-tab" data-tab="${id}" aria-selected="${tab === id}">${tx(`status.${id}`)}</button>`).join('');
  const list = rows.filter((receipt) => tab === 'all' || tabOf(receiptStatus(receipt, data)) === tab);
  const cards = list.map((receipt) => {
    const status = receiptStatus(receipt, data);
    const href = status === 'needs_setup' && data && hasRealReceipt(data) && receipt.platformId ? `#/guide/${receipt.platformId}` : `#/receipt/${receipt.id}`;
    return `<a class="receipt-card" href="${href}"><div class="row"><div><strong>${esc(receipt.merchant || t('receipts.unnamed'))}</strong><p class="muted">${esc(formatDate(receipt.purchasedOn, getLang()))} · ${tx(`cat.${receipt.category || 'goods'}`)}</p></div>${badge(status)}</div>
      <p>${esc(formatYen(receipt.totalExcl) || '—')} ${tx('receipts.exclShort')}</p>
      ${tabOf(status) === 'awaiting' ? `<p class="callout">${tx('receipts.lockStrip')}</p>` : ''}</a>`;
  }).join('') || `<p class="muted">${tx('receipts.empty')}</p>`;
  return `${stageBar(2)}<section class="card"><p class="eyebrow">${tx('stage.2')}</p><h2>${tx('receipts.title')}</h2>
    <div class="kvs"><dt>${tx('receipts.statCount')}</dt><dd>${live.length}</dd><dt>${tx('receipts.statYen')}</dt><dd>${esc(formatYen(yen) || '—')}</dd><dt>${tx('receipts.statExcl')}</dt><dd>${esc(formatYen(excl) || '—')}</dd></div>
    <p class="muted">${excl > 0 && excl < 5000 ? tx('receipts.underFloor') : tx('receipts.floorNote')}</p>
    <div class="tabs">${tabs}</div></section>${cards}`;
}

function badge(status) {
  const tone = { needs_setup: 'warn', awaiting_customs: 'warn', not_completed: 'bad', completed: 'info', refund_received: 'ok', void: 'muted', expired: 'muted' }[status] || 'muted';
  return `<span class="badge ${tone}">${tx(`badge.${status}`)}</span>`;
}

function receiptPage(id) {
  const data = vault();
  const receipt = (data.receipts || []).find((item) => item.id === id);
  if (!receipt) return `<p>${tx('common.missing')}</p>`;
  return `<p><a href="#/receipts">${tx('common.back')}</a></p><form id="receipt-form"><section class="card"><h2>${esc(receipt.merchant || t('receipts.unnamed'))}</h2>
    ${field('merchant', 'receipts.merchant', receipt.merchant)}
    ${field('purchasedOn', 'receipts.date', receipt.purchasedOn, { type: 'date' })}
    ${field('totalExcl', 'receipts.excl', receipt.totalExcl, { mode: 'numeric' })}
    <label class="field"><span>${tx('receipts.category')}</span><select name="category">${['goods','food','other'].map((id) => `<option value="${id}" ${receipt.category === id ? 'selected' : ''}>${tx(`cat.${id}`)}</option>`).join('')}</select></label>
    <p class="callout">${tx('receipts.lockStrip')}</p>
    ${receipt.platformId ? `<button type="button" class="btn" data-action="open-site" data-platform="${esc(receipt.platformId)}" data-url="${esc((state.data.platforms || []).find((item) => item.id === receipt.platformId)?.officialUrl || '')}">${tx('receipts.openPlatform', { name: tx(`platform.${receipt.platformId}.name`) })}</button>` : ''}
    <label class="choice"><input type="checkbox" name="bagPacked" ${receipt.bagPacked ? 'checked' : ''}> ${tx('receipts.packed')}</label>
    ${(receipt.items || []).map((item) => `<label class="choice"><input type="checkbox" data-action="toggle-packed" data-receipt="${receipt.id}" data-item="${item.id}" ${item.packed ? 'checked' : ''}> ${esc(item.name || t('receipts.item'))}</label>`).join('')}
    <button type="button" class="btn-ghost" data-action="add-item" data-receipt="${receipt.id}">${tx('receipts.addItem')}</button>
    ${receipt.productPhotoId ? `<img class="photo" data-file="${esc(receipt.productPhotoId)}" alt="">` : ''}
    <button type="button" class="btn-ghost" data-action="shoot" data-receipt="${receipt.id}">${tx('receipts.addPhoto')}</button>
    <input id="shot-product" type="file" accept="image/*" capture="environment" hidden>
    <div class="row"><button class="btn" type="submit" data-action="save-receipt" data-receipt="${receipt.id}">${tx('common.save')}</button>
      ${receipt.voided ? '' : `<button type="button" class="btn-danger" data-action="void-receipt" data-receipt="${receipt.id}">${tx('receipts.void')}</button>`}</div>
  </section></form>`;
}

function departPage() {
  const data = vault();
  const trip = data.trip || {};
  const methods = ['card', 'cash', 'wallet', 'later'].map((id) => `<button type="button" class="choice big ${data.refundMethod === id ? 'on' : ''}" data-action="set-method" data-method="${id}"><strong>${tx(`method.${id}`)}</strong><span>${tx(`method.${id}.hint`)}</span></button>`).join('');
  const links = (state.data.platforms || []).map((item) => `<button type="button" class="btn-ghost" data-action="open-site" data-url="${esc(item.officialUrl)}" data-platform="${item.id}">${tx(`platform.${item.id}.name`)}</button>`).join('');
  return `${stageBar(3)}<section class="card"><p class="eyebrow">${tx('stage.3')}</p><h2>${tx('depart.title')}</h2><p class="prose">${tx('depart.lead')}</p>
    <a class="text-link" href="#/learn/refund">${tx('depart.how')}</a>
    <h3>${tx('depart.method')}</h3>${methods}
    <button type="button" class="btn" data-action="open-paste">${tx('paste.open')}</button>
    <div class="row">${links}</div></section>
    <form id="trip-form"><section class="card"><h2>${tx('depart.when')}</h2>
      ${field('outboundDate', 'depart.outbound', trip.outboundDate, { type: 'date' })}
      ${field('arrivalDate', 'depart.arrival', trip.arrivalDate, { type: 'date' })}
      ${field('departJapanAt', 'depart.flightTime', trip.departJapanAt, { type: 'datetime-local' })}
      ${field('returnHomeDate', 'depart.return', trip.returnHomeDate, { type: 'date' })}
      ${field('flightNo', 'depart.flight', trip.flightNo)}
      <label class="field"><span>${tx('depart.airport')}</span><select name="airportId">${(state.data.airports || []).map((item) => `<option value="${item.id}" ${trip.airportId === item.id ? 'selected' : ''}>${esc(item.name?.[getLang()] || item.name?.en || item.id)}</option>`).join('')}</select></label>
      <label class="choice"><input type="checkbox" name="vjwSticker" ${data.vjwSticker ? 'checked' : ''}> ${tx('depart.sticker')}</label>
      <button class="btn btn-block" type="submit" data-action="save-trip">${tx('depart.save')}</button>
      <a class="btn-ghost" href="#/airport">${tx('depart.airportMode')}</a>
    </section></form>`;
}

function airportPage() {
  const data = vault();
  const wifi = state.data.wifi || {};
  const selected = state.ui.airportId || data.trip?.airportId || 'NRT';
  const current = (state.data.airports || []).find((item) => item.id === selected) || state.data.airports?.[0];
  const options = (state.data.airports || []).map((item) => `<option value="${item.id}" ${item.id === current?.id ? 'selected' : ''}>${esc(item.name?.[getLang()] || item.name?.en)}</option>`).join('');
  const tab = state.ui.airportTab || (current?.vjw ? 'vjw' : 'kiosk');
  const inspect = state.ui.airportFlow === 'inspect';
  const waiting = (data.receipts || []).filter((receipt) => ['awaiting_customs', 'not_completed'].includes(receiptStatus(receipt, data)));
  return `${stageBar(3)}<section class="depart-banner"><strong>${tx('airport.warnTitle')}</strong><p>${tx('airport.warnBody')}</p></section>
    ${state.ui.airportFlow === 'completed' ? `<section class="light ok"><strong>Completed</strong><p>${tx('airport.doneLead')}</p></section>` : ''}
    ${inspect ? `<section class="light bad"><strong>Not Completed</strong><p>${tx('airport.redLead')}</p></section><section class="card"><h2>${tx('airport.inspect')}</h2>${waiting.map((receipt) => `<article class="choice"><strong>${esc(receipt.merchant || '')}</strong>${receipt.productPhotoId ? `<img class="photo" data-file="${esc(receipt.productPhotoId)}" alt="">` : `<p class="muted">${tx('airport.noPhoto')}</p>`}</article>`).join('') || `<p>${tx('receipts.empty')}</p>`}<button type="button" class="btn" data-action="pass-inspection">${tx('airport.passed')}</button></section>` : ''}
    <section class="card"><label class="field"><span>${tx('depart.airport')}</span><select id="airport-select" data-action="pick-airport">${options}</select></label>
      <div class="seg"><button type="button" data-action="airport-tab" data-tab="vjw" aria-pressed="${tab === 'vjw'}">VJW</button><button type="button" data-action="airport-tab" data-tab="kiosk" aria-pressed="${tab === 'kiosk'}">${tx('airport.kiosk')}</button></div></section>
    ${tab === 'kiosk' || !current?.vjw ? `<section class="card"><h2>${tx('airport.kioskTitle')}</h2><a href="#/learn/kiosk">${tx('airport.kioskHow')}</a><div class="prose">${tx('airport.kioskSteps')}</div><p>${current?.placeStatus === 'verified' ? tx(`airport.place.${current.id}`) : tx('airport.place.unknown')}</p></section>` : `<section class="card"><h2>${tx('airport.wifiTitle')}</h2><p>${tx('airport.wifiNote')}</p><p><code>${esc(wifi.ssid || '')}</code></p><p><code>${esc(wifi.password || '')}</code> <button type="button" class="mini" data-action="copy-text" data-text="${esc(wifi.password || '')}">${tx('paste.copy')}</button></p><p class="muted">${tx('common.checked')} ${esc(wifi.lastChecked || '')}</p><p>${tx('airport.esim')}</p>${(wifi.sources || []).map((url) => `<p><a href="${esc(url)}" target="_blank" rel="noopener">${tx('airport.official')}</a></p>`).join('')}<button type="button" class="btn" data-action="open-site" data-url="https://www.vjw.digital.go.jp/main/#/">${tx('airport.openVjw')}</button></section>`}
    <section class="card"><div class="row"><button type="button" class="btn" data-action="apply-customs" data-result="completed">${tx('airport.green')}</button><button type="button" class="btn-danger" data-action="apply-customs" data-result="not_completed">${tx('airport.red')}</button></div></section>`;
}

function learnPage(id) {
  const key = ['passport', 'register', 'scan', 'refund', 'kiosk'].includes(id) ? id : 'passport';
  return `<p><a href="#/home">${tx('common.back')}</a></p>${carousel(key)}`;
}

function sourcesPage() {
  const rows = [
    ['fact.wifi', 'verified', 'https://www.customs.go.jp/kaigairyoko/taxrefund/vjw_jpn.html'],
    ['fact.airports', 'verified', 'https://www.nta.go.jp/publication/pamph/shohi/menzei/201805/format/002/onlinetetsuzuki/guidejpn.htm'],
    ['fact.oneItem', 'verified', 'https://www.mlit.go.jp/kankocho/tax-free/page01_000001_00023.html'],
    ['fact.threshold', 'verified', 'https://www.nta.go.jp/publication/pamph/shohi/menzei/201805/pdf/0026006-152_01.pdf'],
    ['fact.ocr', 'verified', ''],
    ['fact.loginId', 'verified', 'https://j-taxrefund.com/welcome']
  ];
  return `<section class="card"><h2>${tx('sources.title')}</h2><p>${tx('sources.intro')}</p></section>${rows.map(([key, status]) => `<article class="card"><h3>${tx(`${key}.title`)}</h3><span class="badge ${status === 'verified' ? 'ok' : 'warn'}">${tx(`badge.${status}`)}</span><p class="prose">${tx(`${key}.body`)}</p></article>`).join('')}`;
}

function storeBanner() {
  const err = getStoreError();
  if (err) {
    return `<section class="card callout bad"><h2>${tx('store.errTitle')}</h2><p>${tx(err === 'decrypt' ? 'store.errDecrypt' : 'store.errKey')}</p></section>`;
  }
  if (hasLegacyVault() && !vault()?.profile?.saved) {
    return `<section class="card callout"><h2>${tx('store.legacyTitle')}</h2><p>${tx('store.legacyBody')}</p></section>`;
  }
  return '';
}

export function pageHtml() {
  const blocked = storeBanner();
  if (getStoreError()) return blocked;
  const { page, arg } = state.route;
  const body = pageBody(page, arg);
  return `${blocked}${body}`;
}

function pageBody(page, arg) {
  if (page === 'profile') return profilePage();
  if (page === 'accounts') return accountsPage();
  if (page === 'scan') return scanPage();
  if (page === 'receipts') return receiptsPage();
  if (page === 'receipt') return receiptPage(arg);
  if (page === 'depart') return departPage();
  if (page === 'airport') return airportPage();
  if (page === 'learn') return learnPage(arg);
  if (page === 'sources') return sourcesPage();
  if (page === 'guide') return accountsPage();
  return homePage();
}

export function pasteSheet() {
  const data = vault();
  const profile = data.profile || {};
  const rows = [
    [tx('paste.email'), profile.email],
    [tx('paste.passportNo'), profile.passportNo],
    [tx('paste.name'), englishName(profile)],
    [tx('paste.addressEn'), profile.addressEn]
  ];
  for (const [id, account] of Object.entries(data.accounts || {})) {
    const name = tx(`platform.${id}.name`);
    if (account.loginId) rows.push([tx('paste.login', { name }), account.loginId]);
    if (account.password) rows.push([tx('paste.pass', { name }), account.password]);
  }
  const filled = rows.filter((row) => row[1]);
  return `<div class="sheet" role="dialog"><div class="row"><h2>${tx('paste.title')}</h2><button type="button" class="icon-btn" data-action="close-overlay">${icons.close}</button></div>
    <p class="muted">${tx('paste.lead')}</p>
    ${filled.length ? filled.map(([label, value]) => `<button type="button" class="copy-row" data-action="copy-text" data-text="${esc(value)}"><span>${label}</span><strong>${esc(value)}</strong></button>`).join('') : `<p>${tx('paste.empty')}</p>`}</div>`;
}
