import { addressCatalog } from './address.js';
import { COPY_FIELDS, REFUND_METHODS, STATUS_TABS, activeBanners, coreChecks, englishName, estimateYen, readyToShop, receiptStatus, tabOf } from './domain.js';
import { icons } from './icons.js';
import { getLang, t } from './i18n.js';
import { state } from './state.js';
import { getVault, hasPasskey, hasVault, isUnlocked } from './store.js';
import { addDays, daysBetween, esc, formatDate, formatYen, todayISO } from './util.js';

function tx(key, vars) {
  const safe = {};
  if (vars) {
    for (const [name, value] of Object.entries(vars)) safe[name] = esc(value);
  }
  return t(key, safe);
}

function platform(id) {
  return state.data.platforms.find((item) => item.id === id) || null;
}

function airport(id) {
  return state.data.airports.find((item) => item.id === id) || null;
}

function airportName(item) {
  if (!item) return '';
  return item.name?.[getLang()] || item.name?.en || item.id;
}

function badge(status) {
  const tone = {
    verified: 'ok',
    completed: 'ok',
    refund_received: 'ok',
    unverified: 'warn',
    'search-unverified': 'warn',
    needs_setup: 'warn',
    awaiting_customs: 'info',
    not_completed: 'bad',
    void: 'bad',
    expired: 'muted',
    low: 'warn',
    high: 'ok',
    medium: 'info'
  }[status] || 'muted';
  return `<span class="badge ${tone}">${tx(`badge.${status}`)}</span>`;
}

function field(name, label, value, extra = {}) {
  const invalid = state.ui.errors?.[name] ? ' invalid' : '';
  const type = extra.type || 'text';
  const hint = state.ui.errors?.[name] ? `<small class="err">${tx(`err.${state.ui.errors[name]}`)}</small>` : (extra.hint ? `<small class="muted">${tx(extra.hint)}</small>` : '');
  const control = extra.kind === 'textarea'
    ? `<textarea name="${name}" rows="3">${esc(value || '')}</textarea>`
    : extra.kind === 'select'
      ? `<select name="${name}">${extra.options || ''}</select>`
      : `<input name="${name}" type="${type}" value="${esc(value || '')}" ${extra.list ? `list="${extra.list}"` : ''} ${extra.placeholder ? `placeholder="${esc(t(extra.placeholder))}"` : ''} autocomplete="${extra.auto || 'off'}" ${extra.mode ? `inputmode="${extra.mode}"` : ''}>`;
  const copy = extra.copy ? `<button type="button" class="mini" data-action="copy-value" data-name="${name}">${icons.copy}<span>${tx('common.copy')}</span></button>` : '';
  return `<label class="field${invalid}" data-field="${name}"><span>${tx(label)}</span><div class="copy-line">${control}${copy}</div>${hint}</label>`;
}

export function headerHtml() {
  const lang = getLang();
  const menu = state.ui.langOpen ? `<div class="lang-pop" role="menu">${['zh-TW', 'zh-CN', 'en', 'ja', 'ko'].map((id) => {
    const label = { 'zh-TW': '繁體中文', 'zh-CN': '简体中文', en: 'English', ja: '日本語', ko: '한국어' }[id];
    return `<button type="button" data-action="set-lang" data-lang="${id}" role="menuitem" ${id === lang ? 'aria-current="true"' : ''}>${label}</button>`;
  }).join('')}</div>` : '';
  return `<a class="brand" href="#/home"><img src="icons/icon.svg" alt=""><span><strong>${tx('app.name')}</strong><small>${tx('app.short')}</small></span></a>
    <div class="head-actions">
      <button type="button" class="lang-btn" data-action="toggle-lang" aria-expanded="${state.ui.langOpen ? 'true' : 'false'}">${icons.globe}<span>${esc(lang)}</span></button>
      <a class="icon-btn" href="#/vault" aria-label="${tx('nav.vault')}">${icons.vault}</a>
      ${menu}
    </div>`;
}

export function tabHtml() {
  const page = state.route.page === 'receipt' ? 'receipts' : state.route.page;
  const tab = (id, href, icon, label) => `<a href="${href}" ${page === id ? 'aria-current="page"' : ''}>${icon}<span>${tx(label)}</span></a>`;
  return `${tab('home', '#/home', icons.home, 'nav.home')}
    <a class="scan-tab" href="#/scan" ${page === 'scan' ? 'aria-current="page"' : ''} aria-label="${tx('nav.scan')}">${icons.scan}</a>
    ${tab('receipts', '#/receipts', icons.receipts, 'nav.receipts')}
    ${tab('airport', '#/airport', icons.plane, 'nav.airport')}`;
}

function banners() {
  const rules = activeBanners({
    vault: getVault(),
    hasVault: hasVault(),
    unlocked: isUnlocked(),
    online: state.online,
    triggers: state.data.triggers
  });
  const shown = state.ui.moreBanners ? rules : rules.slice(0, 2);
  const html = shown.map((rule) => `<article class="banner ${rule.severity === 'warn' ? 'warn' : rule.severity}">
      ${rule.severity === 'info' ? icons.check : icons.alert}
      <div><strong>${tx(`banner.${rule.id}.title`, rule.vars)}</strong><p>${tx(`banner.${rule.id}.body`, rule.vars)}</p>
        ${rule.href ? `<a href="${rule.href}">${tx('banner.open')}</a>` : ''}</div>
      ${rule.dismiss === 'day' ? `<button type="button" class="linkish" data-action="dismiss-banner" data-id="${rule.id}">${tx('common.close')}</button>` : '<span></span>'}
    </article>`).join('');
  const more = rules.length > 2 ? `<button type="button" class="btn-ghost" data-action="more-banners">${tx(state.ui.moreBanners ? 'common.less' : 'common.more')} (${rules.length})</button>` : '';
  return html + more;
}

function tipsCard() {
  return `<section class="card"><h2>${tx('home.tipsTitle')}</h2><ul class="prose"><li>${tx('home.tipRoaming')}</li><li>${tx('home.tipEsim')}</li></ul></section>`;
}

function homePage() {
  const vault = getVault();
  if (!hasVault() || !isUnlocked() || !vault) {
    return `${banners()}<section class="card"><h2>${tx('home.lockedTitle')}</h2><p class="prose">${tx('home.lockedBody')}</p><a class="btn" href="#/vault">${tx('home.openVault')}</a></section>${tipsCard()}`;
  }
  const items = coreChecks(vault);
  const done = items.filter((item) => item.ok).length;
  const pct = Math.round((done / items.length) * 100);
  const shop = readyToShop(vault);
  const trip = vault.trip || {};
  const until = trip.outboundDate ? daysBetween(todayISO(), trip.outboundDate) : null;
  const checks = items.map((item) => `<li id="check-${item.id}"><a href="${item.href}"><span><i class="dot${item.ok ? ' on' : ''}"></i>${tx(`check.${item.id}`)}</span><span>${item.ok ? tx('ready.ok') : tx('ready.missing')}</span></a></li>`).join('');
  const bar = shop
    ? `<section class="card ready-card"><h2>${tx('home.readyGo')}</h2><p>${tx('home.shopLead')}</p><a class="btn" href="#/scan">${tx('home.scan')}</a></section>`
    : `<section class="card" id="prep-list"><div class="ring-wrap"><div class="ring" style="--p:${pct}"><span>${done}/3</span></div><div><h2>${tx('home.readyTitle')}</h2><p class="muted">${tx('home.progress', { n: done })}</p>${until != null && until >= 0 ? `<p>${tx('home.countdown', { n: until })}</p>` : ''}</div></div><ul class="check">${checks}</ul></section>`;
  const shopBlock = shop ? `<section class="card"><h2>${tx('home.shopTitle')}</h2><p>${tx('home.unboundNow', { n: (vault.receipts || []).filter((receipt) => receiptStatus(receipt, vault) === 'needs_setup').length })}</p><div class="row"><a class="btn" href="#/scan">${tx('home.scan')}</a><a class="btn-ghost" href="#/receipts">${tx('nav.receipts')}</a></div></section>` : '';
  return `${banners()}${bar}
    <section class="card"><h2>${tx('home.tripTitle')}</h2>
      <p>${trip.outboundDate ? esc(formatDate(trip.outboundDate, getLang())) : tx('home.noTrip')}</p>
      <p class="muted">${tx('home.flight')} ${esc(trip.flightNo || '—')} · ${esc(airportName(airport(trip.airportId)) || '—')}</p>
      <div class="row"><a class="btn-ghost" href="#/vault">${tx('home.editTrip')}</a><button type="button" class="btn-ghost" data-action="export-ics">${tx('home.ics')}</button></div>
    </section>
    ${shopBlock}
    ${shop ? '' : `<section class="card"><h2>${tx('home.nextTitle')}</h2><p class="prose">${tx('home.nextBody')}</p><div class="row"><a class="btn" href="#/sandbox">${tx('home.sandbox')}</a><a class="btn-ghost" href="#/manual">${tx('home.manual')}</a></div></section>`}
    ${tipsCard()}
    <p class="muted prose">${tx('home.privacy')} <a href="#/sources">${tx('home.sources')}</a></p>`;
}

function vaultLocked() {
  if (!hasVault()) {
    return `<section class="card"><h2>${tx('vault.createTitle')}</h2><p class="prose">${tx('vault.createBody')}</p>
      <form id="create-form" class="stack">
        ${field('passphrase', 'vault.passphrase', '', { type: 'password', auto: 'new-password' })}
        ${field('confirm', 'vault.confirm', '', { type: 'password', auto: 'new-password' })}
        <button class="btn" type="submit" data-action="create-vault">${tx('vault.create')}</button>
      </form></section>`;
  }
  return `<section class="card"><h2>${tx('vault.unlockTitle')}</h2><p class="prose">${tx('vault.unlockBody')}</p>
    <form id="unlock-form" class="stack">
      ${field('passphrase', 'vault.passphrase', '', { type: 'password', auto: 'current-password' })}
      <button class="btn" type="submit" data-action="unlock">${tx('vault.unlock')}</button>
    </form>
    ${hasPasskey() ? `<button type="button" class="btn-ghost" data-action="passkey-unlock">${tx('vault.passkeyUnlock')}</button>` : `<p class="muted">${tx('vault.passkeyLater')}</p>`}
    <details><summary>${tx('vault.importTitle')}</summary><p class="muted">${tx('vault.importBody')}</p><input id="import-file" type="file" accept="application/json,.json">${field('importPass', 'vault.passphrase', '', { type: 'password' })}<button type="button" class="btn-ghost" data-action="import-backup">${tx('vault.import')}</button></details>
  </section>`;
}

function addressEditor(profile) {
  const address = profile.address || { lang: 'zh-TW', fields: {}, english: '', original: '' };
  const fields = address.fields || {};
  const catalog = addressCatalog();
  const lang = address.lang || 'zh-TW';
  const langOptions = ['zh-TW', 'zh-CN', 'ja', 'ko', 'en'].map((id) => `<option value="${id}" ${id === lang ? 'selected' : ''}>${tx(`addr.lang.${id}`)}</option>`).join('');
  let specific = '';
  if (lang === 'zh-TW') {
    const cities = [`<option value="">${tx('addr.pick')}</option>`].concat(catalog.twCities.map(([value, label]) => `<option value="${esc(value)}" ${fields.city === value ? 'selected' : ''}>${esc(value)} · ${esc(label)}</option>`)).join('');
    const districts = (catalog.twDistricts[fields.city] || []).map((row) => `<option value="${esc(row)}"></option>`).join('');
    specific = `${field('addr_city', 'addr.city', '', { kind: 'select', options: cities })}
      ${field('addr_district', 'addr.district', fields.district, { list: 'district-list', hint: 'addr.districtHint' })}
      <datalist id="district-list">${districts}</datalist>
      ${field('addr_postal', 'addr.postal', fields.postal, { mode: 'numeric' })}
      ${field('addr_road', 'addr.road', fields.road, { hint: 'addr.roadHint' })}
      <div class="grid-2">${field('addr_section', 'addr.section', fields.section)}${field('addr_lane', 'addr.lane', fields.lane)}${field('addr_alley', 'addr.alley', fields.alley)}${field('addr_number', 'addr.number', fields.number)}${field('addr_floor', 'addr.floor', fields.floor)}${field('addr_room', 'addr.room', fields.room)}</div>`;
  } else if (lang === 'zh-CN') {
    const provinces = [`<option value="">${tx('addr.pick')}</option>`].concat(catalog.cnProvinces.map(([value, label]) => `<option value="${esc(value)}" ${fields.province === value ? 'selected' : ''}>${esc(value)} · ${esc(label)}</option>`)).join('');
    specific = `${field('addr_province', 'addr.province', '', { kind: 'select', options: provinces })}
      ${field('addr_city', 'addr.city', fields.city, { hint: 'addr.cnHint' })}
      ${field('addr_district', 'addr.district', fields.district)}
      ${field('addr_street', 'addr.street', fields.street, { hint: 'addr.cnHint' })}
      ${field('addr_number', 'addr.number', fields.number)}${field('addr_room', 'addr.room', fields.room)}${field('addr_postal', 'addr.postal', fields.postal)}`;
  } else if (lang === 'ja') {
    const prefs = [`<option value="">${tx('addr.pick')}</option>`].concat(catalog.jpPrefs.map(([value, label]) => `<option value="${esc(value)}" ${fields.prefecture === value ? 'selected' : ''}>${esc(value)} · ${esc(label)}</option>`)).join('');
    specific = `${field('addr_prefecture', 'addr.prefecture', '', { kind: 'select', options: prefs })}
      ${field('addr_city', 'addr.city', fields.city, { hint: 'addr.jaHint' })}
      ${field('addr_town', 'addr.town', fields.town, { hint: 'addr.jaHint' })}
      <div class="grid-2">${field('addr_chome', 'addr.chome', fields.chome)}${field('addr_ban', 'addr.ban', fields.ban)}${field('addr_go', 'addr.go', fields.go)}${field('addr_postal', 'addr.postal', fields.postal)}</div>`;
  } else if (lang === 'ko') {
    specific = `${field('addr_do', 'addr.do', fields.do, { hint: 'addr.koHint' })}${field('addr_si', 'addr.si', fields.si)}${field('addr_gu', 'addr.gu', fields.gu)}${field('addr_dong', 'addr.dong', fields.dong)}${field('addr_street', 'addr.street', fields.street)}${field('addr_number', 'addr.number', fields.number)}${field('addr_postal', 'addr.postal', fields.postal)}
      <p><button type="button" class="btn-ghost" data-action="open-url" data-url="https://www.juso.go.kr/" data-status="unverified">${tx('addr.juso')}</button></p>`;
  } else {
    specific = `${field('addr_line', 'addr.line', fields.line || address.english, { kind: 'textarea' })}${field('addr_country', 'addr.country', fields.country || '')}`;
  }
  return `<section class="card" id="address-section"><h2>${tx('vault.addressTitle')}</h2><p class="prose">${tx('vault.addressBody')}</p>
    <label class="field"><span>${tx('addr.sourceLang')}</span><select name="addressLang" data-action="address-lang">${langOptions}</select></label>
    ${field('addressOriginal', 'addr.original', address.original, { kind: 'textarea' })}
    ${specific}
    <button type="button" class="btn-ghost" data-action="convert-address">${tx('addr.convert')}</button>
    ${field('addressEnglish', 'addr.english', address.english, { kind: 'textarea', hint: 'addr.englishHint' })}
    <button type="button" class="mini" data-action="copy-value" data-name="addressEnglish">${icons.copy}<span>${tx('common.copy')}</span></button>
  </section>`;
}

function vaultOpen() {
  const vault = getVault();
  const profile = state.ui.vaultDraft || vault.profile;
  const trip = state.ui.tripDraft || vault.trip;
  const methods = REFUND_METHODS.map((id) => `<label class="choice"><input type="radio" name="refundMethod" value="${id}" ${profile.refundMethod === id ? 'checked' : ''}> ${tx(`method.${id}`)}</label>`).join('');
  const notes = state.data.platforms.map((item) => {
    const note = profile.platformNotes?.[item.id] || {};
    return `<fieldset><legend>${tx(`platform.${item.id}.name`)}</legend>
      ${field(`login-${item.id}`, 'vault.loginId', note.loginId || '')}
      ${field(`pass-${item.id}`, 'vault.savedPassword', note.password || '', { type: 'text' })}
      ${field(`text-${item.id}`, 'vault.note', note.note || '')}
    </fieldset>`;
  }).join('');
  const airports = [`<option value="">${tx('addr.pick')}</option>`].concat(state.data.airports.map((item) => `<option value="${item.id}" ${trip.airportId === item.id ? 'selected' : ''}>${esc(airportName(item))}</option>`)).join('');
  const meter = state.ui.generatedPassword ? `<p id="gen-pass"><code>${esc(state.ui.generatedPassword)}</code></p><div class="meter" aria-hidden="true"><b style="width:${(state.ui.passwordScore || 0) * 25}%"></b></div>` : `<p id="gen-pass" class="muted">${tx('vault.passwordEmpty')}</p>`;
  return `<form id="vault-form">
    <section class="card" id="passport-section"><div class="row"><h2>${tx('vault.passportTitle')}</h2><button type="button" class="btn-ghost" data-action="lock">${tx('vault.lock')}</button></div>
      <p class="prose">${tx('vault.passportBody')}</p>
      ${field('passportNo', 'vault.passportNo', profile.passportNo, { mode: 'text', copy: true })}
      <div class="grid-2">${field('surname', 'vault.surname', profile.surname, { copy: true })}${field('givenNames', 'vault.givenNames', profile.givenNames, { copy: true })}</div>
      ${field('nationality', 'vault.nationality', profile.nationality, { hint: 'vault.nationalityHint', placeholder: 'vault.nationalityPh' })}
      <div class="grid-2">${field('dob', 'vault.dob', profile.dob, { type: 'date' })}${field('sex', 'vault.sex', '', { kind: 'select', options: ['', 'F', 'M', 'X'].map((id) => `<option value="${id}" ${profile.sex === id ? 'selected' : ''}>${id ? tx(`sex.${id}`) : tx('addr.pick')}</option>`).join('') })}${field('expiry', 'vault.expiry', profile.expiry, { type: 'date' })}</div>
      ${field('email', 'vault.email', profile.email, { type: 'email', auto: 'email', copy: true })}
      <button type="button" class="btn" data-action="open-ocr">${tx('vault.ocr')}</button>
      <div id="ocr-panel" ${state.ui.ocrOpen ? '' : 'hidden'}><label class="field"><span>${tx('vault.mrz')}</span><textarea name="mrz" rows="3" placeholder="${esc(t('vault.mrzPh'))}"></textarea><small class="muted">${tx('vault.mrzHint')}</small></label>
      <button type="button" class="btn-ghost" data-action="parse-mrz">${tx('vault.mrzApply')}</button>
      <button type="button" class="mini" data-action="fill-specimen">${tx('vault.specimen')}</button></div>
    </section>
    <section class="card"><h2>${tx('vault.methodTitle')}</h2><p class="prose">${tx('vault.methodBody')}</p>${methods}</section>
    ${addressEditor(profile)}
    <section class="card" id="vjw-section"><h2>${tx('vault.vjwTitle')}</h2><p class="prose">${tx('vault.vjwBody')}</p>
      <label class="choice"><input type="checkbox" name="vjwAccount" ${profile.vjwAccount ? 'checked' : ''}> ${tx('check.vjw')}</label>
      <label class="choice"><input type="checkbox" name="vjwSticker" ${profile.vjwSticker ? 'checked' : ''}> ${tx('vault.vjwSticker')}</label>
      <button type="button" class="btn-ghost" data-action="open-url" data-url="https://www.vjw.digital.go.jp/main/#/" data-status="verified">${tx('airport.openVjw')}</button>
    </section>
    <section class="card"><h2>${tx('vault.passwordTitle')}</h2><p class="prose">${tx('vault.passwordBody')}</p>${meter}
      ${field('sitePassword', 'vault.sitePassword', profile.sitePassword || '', { copy: true })}
      <div class="row"><button type="button" class="btn" data-action="generate-password">${tx('vault.generate')}</button><button type="button" class="btn-ghost" data-action="copy-generated">${tx('common.copy')}</button></div>
      <label class="field"><span>${tx('vault.savePasswordTo')}</span><select id="gen-platform">${state.data.platforms.map((item) => `<option value="${item.id}">${tx(`platform.${item.id}.name`)}</option>`).join('')}</select></label>
      <button type="button" class="btn-ghost" data-action="store-password">${tx('vault.storePassword')}</button>
    </section>
    <section class="card"><h2>${tx('vault.notesTitle')}</h2><p class="muted">${tx('vault.notesBody')}</p>${notes}</section>
    <section class="card" id="trip-section"><h2>${tx('vault.tripTitle')}</h2><p class="prose">${tx('vault.tripBody')}</p>
      ${field('outboundDate', 'vault.outbound', trip.outboundDate, { type: 'date' })}
      ${field('arrivalDate', 'vault.arrival', trip.arrivalDate, { type: 'date' })}
      ${field('departJapanAt', 'vault.departJapan', trip.departJapanAt, { type: 'datetime-local' })}
      ${field('returnHomeDate', 'vault.returnHome', trip.returnHomeDate, { type: 'date' })}
      ${field('flightNo', 'vault.flight', trip.flightNo)}
      ${field('airportId', 'vault.airport', '', { kind: 'select', options: airports })}
    </section>
    <section class="card" id="passkey-section"><h2>${tx('vault.passkeyTitle')}</h2><p class="prose">${tx('vault.passkeyBody')}</p>
      <button type="button" class="btn-ghost" data-action="register-passkey">${tx(hasPasskey() ? 'vault.passkeyReplace' : 'vault.passkeyAdd')}</button>
    </section>
    <div class="row"><button class="btn" type="submit" data-action="save-vault">${tx('vault.save')}</button><button type="button" class="btn-ghost" data-action="export-backup">${tx('vault.export')}</button></div>
    <section class="card"><h2>${tx('vault.wipeTitle')}</h2><p class="prose">${tx('vault.wipeBody')}</p><button type="button" class="btn-danger" data-action="ask-wipe">${tx('vault.wipe')}</button></section>
  </form>`;
}

function sandboxList() {
  const vault = getVault();
  const cards = state.data.platforms.map((item) => {
    const done = vault?.sandboxDone?.[item.id];
    const bound = vault?.bound?.[item.id];
    const badges = (item.merchants || []).map((shop) => `<span class="merchant" style="--shop:${esc(shop.color)}">${esc(shop.name)}</span>`).join('');
    return `<article class="platform-card"><div class="row"><h3>${tx(`platform.${item.id}.name`)}</h3><span class="badge muted">${tx(`platform.kind.${item.kind || 'web'}`)}</span>${bound ? badge('completed') : done ? badge('medium') : badge('needs_setup')}</div>
      <div class="merchant-row">${badges}</div>
      <p>${tx(`platform.${item.id}.blurb`)}</p>
      <p class="callout">${tx(`platform.${item.id}.pain`)}</p>
      <p>${badge(item.urlStatus)} <span class="muted">${tx('common.lastChecked')} ${esc(item.urlChecked)}</span></p>
      <div class="row"><a class="btn" href="#/sandbox/${item.id}">${tx('sandbox.open')}</a><a class="btn-ghost" href="#/guide/${item.id}">${tx('home.guide')}</a><a class="btn-ghost" href="#/manual/${item.id}">${tx('home.manual')}</a></div></article>`;
  }).join('');
  return `<section class="card"><h2>${tx('sandbox.title')}</h2><p class="prose">${tx('sandbox.intro')}</p><p class="muted">${tx('sandbox.badgeNote')}</p><a class="btn-ghost" href="#/manual">${tx('manual.all')}</a></section>${cards}`;
}

function sandboxRun(id) {
  const item = platform(id);
  if (!item) return `<p>${tx('common.missing')}</p>`;
  if (!isUnlocked()) return `<section class="card"><p>${tx('sandbox.needUnlock')}</p><a class="btn" href="#/vault">${tx('vault.unlock')}</a></section>`;
  if (!state.ui.sandbox || state.ui.sandbox.platformId !== id) {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const bytes = crypto.getRandomValues(new Uint8Array(4));
    const tail = [...bytes].map((b) => alphabet[b % alphabet.length]).join('');
    state.ui.sandbox = {
      platformId: id,
      step: 0,
      loginId: `JT-DEMO-${tail}`,
      email: getVault()?.profile?.email || '',
      method: getVault()?.profile?.refundMethod || ''
    };
  }
  const box = state.ui.sandbox;
  const steps = item.sandboxSteps;
  const index = Math.min(box?.step || 0, steps.length - 1);
  const step = steps[index];
  const bars = steps.map((_, i) => `<i class="${i <= index ? 'on' : ''}"></i>`).join('');
  return `<p><a href="#/sandbox">${tx('common.back')}</a></p>
    <section class="card"><div class="callout">${tx('sandbox.safety')}</div><h2>${tx(`platform.${id}.name`)}</h2>
    <div class="stepper" aria-hidden="true">${bars}</div>
    <p class="muted">${tx('sandbox.progress', { n: index + 1, total: steps.length })}</p>
    ${sandboxStep(item, step)}
    <div class="row"><button type="button" class="btn-ghost" data-action="sandbox-back" ${index === 0 ? 'disabled' : ''}>${tx('common.back')}</button>
      <button type="button" class="btn" data-action="sandbox-next">${tx(index === steps.length - 1 ? 'sandbox.finish' : 'common.continue')}</button></div>
    </section>`;
}

function sandboxStep(item, step) {
  const vault = getVault();
  const profile = vault.profile;
  const id = item.id;
  if (step === 'intro') return `<h3>${tx('sandbox.s.intro')}</h3><p class="prose">${tx(`platform.${id}.blurb`)}</p>`;
  if (step === 'app') return `<h3>${tx('sandbox.s.app')}</h3><p class="prose">${tx(`platform.${id}.appNote`)}</p>`;
  if (step === 'terms') return `<h3>${tx('sandbox.s.terms')}</h3><p>${tx('sandbox.s.termsBody')}</p><label class="choice"><input type="checkbox" name="sandbox-terms" ${state.ui.sandbox?.terms ? 'checked' : ''}> ${tx('sandbox.ack')}</label>`;
  if (step === 'email') return `<h3>${tx('sandbox.s.email')}</h3>${field('sandboxEmail', 'vault.email', state.ui.sandbox?.email || profile.email)}<button type="button" class="mini" data-action="copy-value" data-name="sandboxEmail">${icons.copy}<span>${tx('common.copy')}</span></button>`;
  if (step === 'code') return `<h3>${tx('sandbox.s.code')}</h3><p class="callout">${tx('sandbox.fakeCode')} <strong>482913</strong></p>${field('sandboxCode', 'sandbox.codeLabel', state.ui.sandbox?.code || '')}`;
  if (step === 'loginid') return `<h3>${tx('sandbox.s.loginid')}</h3><p class="prose">${tx('sandbox.loginReminder')}</p><p><code>${esc(state.ui.sandbox?.loginId || '')}</code></p><button type="button" class="mini" data-action="copy-text" data-text="${esc(state.ui.sandbox?.loginId || '')}">${icons.copy}<span>${tx('common.copy')}</span></button>${field('sandboxLogin', 'vault.loginId', state.ui.sandbox?.loginSaved || '')}<p class="muted">${badge('unverified')} ${tx('sandbox.loginUnverified')}</p>`;
  if (step === 'passport' || step === 'profile') {
    const name = englishName(profile);
    return `<h3>${tx('sandbox.s.passport')}</h3><div class="kvs"><dt>${tx('vault.passportNo')}</dt><dd>${esc(profile.passportNo || '—')}</dd><dt>${tx('guide.englishName')}</dt><dd>${esc(name || '—')}</dd><dt>${tx('vault.nationality')}</dt><dd>${esc(profile.nationality || '—')}</dd></div><p class="muted">${tx('sandbox.passportLocal')}</p>`;
  }
  if (step === 'address') return `<h3>${tx('sandbox.s.address')}</h3><p class="prose">${esc(profile.address?.english || t('common.empty'))}</p><button type="button" class="mini" data-action="copy-text" data-text="${esc(profile.address?.english || '')}">${icons.copy}<span>${tx('common.copy')}</span></button>`;
  if (step === 'method') return `<h3>${tx('sandbox.s.method')}</h3><p>${tx('sandbox.methodBody')}</p>${REFUND_METHODS.map((method) => `<label class="choice"><input type="radio" name="sandboxMethod" value="${method}" ${(state.ui.sandbox?.method || profile.refundMethod) === method ? 'checked' : ''}> ${tx(`method.${method}`)}</label>`).join('')}`;
  if (step === 'sms') return `<h3>${tx('sandbox.s.sms')}</h3><p>${tx('guide.sms.body')}</p><button type="button" class="btn-ghost" data-action="open-sms">${tx('guide.sms.open')}</button><label class="choice"><input type="checkbox" name="sandbox-sms" ${state.ui.sandbox?.sms ? 'checked' : ''}> ${tx('sandbox.ack')}</label>`;
  if (step === 'recaptcha') return `<h3>${tx('sandbox.s.recaptcha')}</h3><p>${tx('guide.recaptcha.body')}</p><label class="choice"><input type="checkbox" name="sandbox-captcha" ${state.ui.sandbox?.captcha ? 'checked' : ''}> ${tx('sandbox.ack')}</label>`;
  if (step === 'ekyc') return `<h3>${tx('sandbox.s.ekyc')}</h3><p>${tx('guide.ekyc.body')}</p><label class="choice"><input type="checkbox" name="sandbox-ekyc" ${state.ui.sandbox?.ekyc ? 'checked' : ''}> ${tx('sandbox.ackOptional')}</label>`;
  if (step === 'submit') return `<h3>${tx('sandbox.s.submit')}</h3><p>${tx('guide.submit.body')}</p>`;
  return `<h3>${tx('sandbox.s.done')}</h3><p class="prose">${tx('sandbox.doneBody')}</p>`;
}

function guidePage(id) {
  const chosen = id && platform(id) ? id : '';
  if (chosen && state.ui.guidePlatform !== chosen) {
    state.ui.guidePlatform = chosen;
    state.ui.guideStep = 0;
  }
  if (!chosen || !platform(chosen)) {
    const links = state.data.platforms.map((item) => `<a class="platform-card" href="#/guide/${item.id}"><strong>${tx(`platform.${item.id}.name`)}</strong><br><span class="muted">${tx(`platform.${item.id}.blurb`)}</span></a>`).join('');
    return `<section class="card"><h2>${tx('guide.title')}</h2><p class="prose">${tx('guide.intro')}</p></section>${links}`;
  }
  const item = platform(chosen);
  const vault = getVault();
  const locked = !isUnlocked() || !vault;
  const profile = locked ? null : vault.profile;
  const values = locked ? {} : {
    email: profile.email,
    passportNo: profile.passportNo,
    englishName: englishName(profile),
    englishAddress: profile.address?.english || ''
  };
  const step = state.ui.guideStep || 0;
  const rows = COPY_FIELDS.map((key, index) => {
    const value = values[key] || '';
    return `<div class="copy-row${index === step ? ' next' : ''}"><div><span>${tx(`guide.field.${key}`)}</span><strong>${value ? esc(value) : tx('common.empty')}</strong></div>
      <button type="button" class="mini" data-action="guide-copy" data-key="${key}" data-index="${index}" ${value ? '' : 'disabled'}>${icons.copy}<span>${tx('common.copy')}</span></button></div>`;
  }).join('');
  const humans = ['terms', 'recaptcha', 'sms', 'ekyc', 'submit'].map((key) => `<article class="step-card human"><h3>${tx(`guide.${key}.title`)}</h3><p>${tx(`guide.${key}.body`)}</p>${key === 'sms' ? `<button type="button" class="btn-ghost" data-action="open-sms">${tx('guide.sms.open')}</button>` : ''}</article>`).join('');
  const appButtons = item.appStatus === 'no-app-page'
    ? `<p class="muted">${tx('guide.noApp')}</p>`
    : `<div class="row">${item.appStore ? `<button type="button" class="btn-ghost" data-action="open-url" data-url="${esc(item.appStore)}" data-status="${item.appStatus}">App Store ${item.appStatus === 'verified' ? '' : badge('unverified')}</button>` : ''}${item.playStore ? `<button type="button" class="btn-ghost" data-action="open-url" data-url="${esc(item.playStore)}" data-status="${item.appStatus}">Google Play ${item.appStatus === 'verified' ? '' : badge('unverified')}</button>` : ''}</div>`;
  return `<p><a href="#/guide">${tx('guide.all')}</a></p>
    <section class="card"><h2>${tx('guide.title')} · ${tx(`platform.${chosen}.name`)}</h2>
      <p class="badge ${item.appStatus === 'no-app-page' ? 'info' : 'warn'}">${tx(item.appStatus === 'no-app-page' ? 'guide.modeWeb' : 'guide.modeApp')}</p>
      <div class="stepper" aria-hidden="true"><i class="on"></i><i class="${state.ui.guideStep > 0 ? 'on' : ''}"></i><i class="${vault?.bound?.[chosen] ? 'on' : ''}"></i></div>
      <p class="muted">${tx('guide.stages')}</p>
      <p class="prose">${tx('guide.fallback')}</p>
      <div class="row"><button type="button" class="btn" data-action="open-url" data-url="${esc(item.officialUrl)}" data-status="${item.urlStatus}">${tx('guide.openSite')}</button>${badge(item.urlStatus)}</div>
      ${appButtons}
      ${chosen === 'j-taxrefund' ? `<div class="callout">${tx('guide.loginReminder')} ${badge('unverified')}</div>` : ''}
      ${!state.online ? `<p class="callout">${tx('guide.offline')}</p>` : ''}
    </section>
    <section class="card"><h2>${tx('guide.copyTitle')}</h2><p class="muted">${tx('guide.copyBody')}</p>${locked ? `<p><a href="#/vault">${tx('guide.unlockToCopy')}</a></p>` : rows}</section>
    <section class="card"><h2>${tx('guide.humanTitle')}</h2>${humans}
      <button type="button" class="btn" data-action="mark-bound" data-platform="${chosen}" ${locked ? 'disabled' : ''}>${tx('guide.markBound')}</button>
    </section>`;
}

function scanPage() {
  const mode = state.ui.scanMode === 'product' ? 'product' : 'new';
  const samples = [
    ['j-taxrefund', 'samples/qr-j-taxrefund.svg'],
    ['jprefund', 'samples/qr-jprefund.svg'],
    ['global-blue', 'samples/qr-global-blue.svg'],
    ['pie-vat', 'samples/qr-pie-vat.svg'],
    ['unknown', 'samples/qr-unknown.svg']
  ];
  const finder = mode === 'product'
    ? `<p class="prose">${tx('scan.productLead')}</p><button type="button" class="btn" data-action="pick-photo">${tx('scan.productShot')}</button>`
    : `<div class="finder" id="finder">${state.ui.scanning ? '<video id="scan-video" playsinline autoplay muted></video>' : `<p class="muted">${tx('scan.idle')}</p>`}</div>
      ${state.ui.cameraError ? `<p class="err">${tx(`scan.cam.${state.ui.cameraError}`)}</p>` : ''}
      <div class="row"><button type="button" class="btn" data-action="start-camera">${icons.camera}<span>${tx('scan.start')}</span></button>
        <button type="button" class="btn-ghost" data-action="stop-camera">${tx('scan.stop')}</button>
        <button type="button" class="btn-ghost" data-action="pick-album">${icons.image}<span>${tx('scan.album')}</span></button></div>
      <h3>${tx('scan.samples')}</h3><p class="muted">${tx('scan.samplesBody')}</p>
      <div class="samples">${samples.map(([id, src]) => `<button type="button" data-action="decode-sample" data-src="${src}" data-sample="${id}"><img src="${src}" alt="${esc(id)}"></button>`).join('')}</div>
      <label class="field"><span>${tx('scan.paste')}</span><input id="paste-qr" type="text" placeholder="https://"></label>
      <button type="button" class="btn-ghost" data-action="use-paste">${tx('scan.usePaste')}</button>`;
  return `<section class="card"><h2>${tx('scan.title')}</h2><p class="prose">${tx('scan.intro')}</p>
    ${finder}
    <canvas id="scan-canvas" hidden></canvas>
    <input id="file-album" type="file" accept="image/*" hidden>
    <input id="file-photo" type="file" accept="image/*" capture="environment" hidden>
    <div class="mode-switch" role="group">
      <button type="button" data-action="scan-mode" data-mode="new" aria-pressed="${mode === 'new'}">${tx('scan.mode.new')}</button>
      <button type="button" data-action="scan-mode" data-mode="product" aria-pressed="${mode === 'product'}">${tx('scan.mode.product')}</button>
    </div>
  </section>`;
}

function receiptCards(list) {
  const vault = getVault();
  if (!list.length) return `<div class="empty card"><h2>${tx('receipts.emptyTitle')}</h2><p>${tx('receipts.emptyBody')}</p><a class="btn" href="#/scan">${tx('nav.scan')}</a></div>`;
  return list.map((receipt) => {
    const status = receiptStatus(receipt, vault);
    const href = status === 'needs_setup' && receipt.platformId ? `#/guide/${receipt.platformId}` : `#/receipt/${receipt.id}`;
    const thumb = receipt.receiptPhotoId ? `<img class="thumb" data-file="${esc(receipt.receiptPhotoId)}" alt="">` : '';
    const lock = tabOf(status) === 'awaiting' ? `<p class="callout">${icons.vault} ${tx('receipts.lockStrip')}</p>` : '';
    return `<article class="receipt-card"><a href="${href}"><div class="row">${thumb}<div><strong>${esc(receipt.merchant || t('receipts.unnamed'))}</strong><p class="muted">${tx(`platform.${receipt.platformId || 'unknown'}.name`)} · ${esc(formatDate(receipt.purchasedOn, getLang()) || '—')}</p><p>${badge(status)} ${esc(formatYen(receipt.totalExcl || receipt.totalIncl) || '')}</p></div></div></a>${lock}<p><a href="#/receipt/${receipt.id}">${tx('receipts.openDetail')}</a></p></article>`;
  }).join('');
}

function receiptsPage() {
  if (!isUnlocked()) return `<section class="card"><p>${tx('receipts.locked')}</p><a class="btn" href="#/vault">${tx('vault.unlock')}</a></section>`;
  const vault = getVault();
  const tab = state.ui.receiptTab || 'all';
  const rows = vault.receipts || [];
  const counts = { unbound: 0, awaiting: 0, waiting_pay: 0, paid: 0 };
  rows.forEach((receipt) => {
    const key = tabOf(receiptStatus(receipt, vault));
    if (counts[key] != null && !receipt.voided) counts[key] += 1;
  });
  const live = rows.filter((receipt) => !receipt.voided);
  const yen = live.reduce((sum, receipt) => sum + estimateYen(receipt), 0);
  const pending = counts.unbound + counts.awaiting;
  const tabs = STATUS_TABS.map((id) => `<button type="button" data-action="receipt-tab" data-tab="${id}" aria-selected="${tab === id ? 'true' : 'false'}">${tx(`status.${id}`)}${id === 'unbound' && counts.unbound ? ` · ${counts.unbound}` : ''}</button>`).join('');
  const list = rows.filter((receipt) => tab === 'all' || tabOf(receiptStatus(receipt, vault)) === tab);
  return `<section class="card stats"><h2>${tx('receipts.title')}</h2><div class="kvs"><dt>${tx('receipts.statCount')}</dt><dd>${live.length}</dd><dt>${tx('receipts.statYen')}</dt><dd>${esc(formatYen(yen) || '—')}</dd><dt>${tx('receipts.statPending')}</dt><dd>${pending}</dd></div><p class="muted">${tx('receipts.estimateNote')}</p><div class="tabs" role="tablist">${tabs}</div></section>${receiptCards(list)}
    <button type="button" class="btn-ghost" data-action="add-manual-receipt">${tx('receipts.manual')}</button>`;
}

function receiptPage(id) {
  const vault = getVault();
  if (!vault) return `<p><a href="#/vault">${tx('vault.unlock')}</a></p>`;
  const receipt = (vault.receipts || []).find((item) => item.id === id);
  if (!receipt) return `<p>${tx('common.missing')}</p>`;
  const status = receiptStatus(receipt, vault);
  const platforms = [`<option value="">${tx('platform.unknown.name')}</option>`].concat(state.data.platforms.map((item) => `<option value="${item.id}" ${receipt.platformId === item.id ? 'selected' : ''}>${tx(`platform.${item.id}.name`)}</option>`)).join('');
  const items = (receipt.items || []).map((item, index) => `<div class="choice" data-item="${item.id}">
      <strong>${tx('receipts.itemN', { n: index + 1 })}</strong>
      ${field(`item-name-${item.id}`, 'receipts.itemName', item.name)}
      <div class="grid-2">${field(`item-qty-${item.id}`, 'receipts.qty', item.qty, { mode: 'numeric' })}${field(`item-price-${item.id}`, 'receipts.price', item.priceIncl, { mode: 'numeric' })}</div>
      <label class="choice"><input type="checkbox" data-action="toggle-packed" data-receipt="${receipt.id}" data-item="${item.id}" ${item.packed ? 'checked' : ''}> ${tx('receipts.itemPacked')}</label>
      <button type="button" class="mini" data-action="remove-item" data-receipt="${receipt.id}" data-item="${item.id}">${tx('common.remove')}</button>
    </div>`).join('');
  const deadline = receipt.purchasedOn ? addDays(receipt.purchasedOn, 90) : '';
  return `<p><a href="#/receipts">${tx('common.back')}</a></p>
    <form id="receipt-form">
      <section class="card"><div class="row"><h2>${tx('receipts.detail')}</h2>${badge(status)}</div>
        <div class="callout">${tx('receipts.voidRule')}</div>
        ${field('merchant', 'receipts.merchant', receipt.merchant)}
        ${field('platformId', 'receipts.platform', '', { kind: 'select', options: platforms })}
        ${field('purchasedOn', 'receipts.date', receipt.purchasedOn, { type: 'date' })}
        <div class="grid-2">${field('totalIncl', 'receipts.incl', receipt.totalIncl, { mode: 'numeric' })}${field('totalExcl', 'receipts.excl', receipt.totalExcl, { mode: 'numeric', hint: 'receipts.exclHint' })}</div>
        <p class="muted">${deadline ? tx('receipts.deadline', { date: formatDate(deadline, getLang()) }) : ''}</p>
        ${receipt.qrPayload ? `<p class="muted">${tx('receipts.qr')} <code>${esc(receipt.qrPayload)}</code></p>` : ''}
        ${receipt.confidence === 'low' ? `<p>${badge('unverified')} ${tx('scan.lowConfidence')}</p>` : ''}
      </section>
      <section class="card"><h2>${tx('receipts.items')}</h2>${items}<button type="button" class="btn-ghost" data-action="add-item" data-receipt="${receipt.id}">${tx('receipts.addItem')}</button></section>
      <section class="card"><h2>${tx('receipts.photos')}</h2>
        <p class="muted">${tx('receipts.photoHint')}</p>
        ${receipt.receiptPhotoId ? `<img class="photo" data-file="${esc(receipt.receiptPhotoId)}" alt="">` : `<p class="muted">${tx('receipts.noReceiptPhoto')}</p>`}
        ${receipt.productPhotoId ? `<img class="photo" data-file="${esc(receipt.productPhotoId)}" alt="">` : ''}
        <div class="row"><button type="button" class="btn-ghost" data-action="shoot" data-kind="receipt" data-receipt="${receipt.id}">${tx('receipts.addReceiptPhoto')}</button>
          <button type="button" class="btn-ghost" data-action="shoot" data-kind="product" data-receipt="${receipt.id}">${tx('receipts.addProductPhoto')}</button></div>
        <input id="shot-receipt" type="file" accept="image/*" capture="environment" hidden>
        <input id="shot-product" type="file" accept="image/*" capture="environment" hidden>
        <label class="choice"><input type="checkbox" name="bagPacked" ${receipt.bagPacked ? 'checked' : ''}> ${tx('receipts.bagPacked')}</label>
      </section>
      <section class="card"><h2>${tx('receipts.statusActions')}</h2>
        <div class="row">
          <button type="button" class="btn" data-action="mark-customs" data-receipt="${receipt.id}" data-result="completed" ${receipt.voided ? 'disabled' : ''}>${tx('airport.markCompleted')}</button>
          <button type="button" class="btn-danger" data-action="mark-customs" data-receipt="${receipt.id}" data-result="not_completed" ${receipt.voided ? 'disabled' : ''}>${tx('airport.markNot')}</button>
          <button type="button" class="btn-ghost" data-action="mark-refund" data-receipt="${receipt.id}">${tx('receipts.markRefund')}</button>
          ${receipt.voided ? `<button type="button" class="btn-ghost" data-action="undo-void" data-receipt="${receipt.id}">${tx('receipts.undoVoid')}</button>` : ''}
        </div>
        ${field('note', 'vault.note', receipt.note, { kind: 'textarea' })}
      </section>
      <div class="row"><button class="btn" type="submit" data-action="save-receipt" data-receipt="${receipt.id}">${tx('common.save')}</button>
        <button type="button" class="btn-danger" data-action="delete-receipt" data-receipt="${receipt.id}">${tx('common.delete')}</button></div>
    </form>`;
}

function airportPage() {
  const vault = getVault();
  const selected = state.ui.airportId || vault?.trip?.airportId || 'NRT';
  const current = airport(selected) || state.data.airports[0];
  const options = state.data.airports.map((item) => `<option value="${item.id}" ${item.id === current?.id ? 'selected' : ''}>${esc(airportName(item))}${item.vjw ? '' : ' · ' + tx('airport.kioskOnly')}</option>`).join('');
  const tab = !current?.vjw && state.ui.airportTab === 'vjw' ? 'kiosk' : (state.ui.airportTab || 'vjw');
  const wifi = state.data.wifi;
  const wifiOn = current?.vjw;
  const place = current?.placeStatus === 'verified'
    ? `<p>${badge('verified')} ${tx(`airport.place.${current.id}`)}</p><p class="muted"><a href="${esc(current.placeSource)}" target="_blank" rel="noopener noreferrer">${tx('common.source')}</a></p>`
    : `<p>${badge('unverified')} ${tx('airport.place.unknown')}</p>`;
  const wifiCard = wifiOn ? `<section class="card"><h2>${tx('airport.wifiTitle')}</h2><p>${badge(wifi.status === 'verified' ? 'verified' : 'unverified')} ${tx('airport.wifiDisclaimer')}</p>
      <div class="kvs"><dt>SSID</dt><dd><code>${esc(wifi.ssid)}</code> <button type="button" class="mini" data-action="copy-text" data-text="${esc(wifi.ssid)}">${tx('common.copy')}</button></dd>
      <dt>${tx('airport.password')}</dt><dd><code>${esc(wifi.password)}</code> <button type="button" class="mini" data-action="copy-text" data-text="${esc(wifi.password)}">${tx('common.copy')}</button></dd></div>
      <p class="callout">${tx('airport.esim')}</p>
      <p class="muted">${tx('common.lastChecked')} ${esc(wifi.lastChecked)} · ${tx('airport.signWins')}</p>
      ${(wifi.sources || []).map((url) => `<p><a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(url)}</a></p>`).join('')}
    </section>` : `<section class="card"><p>${tx('airport.noWifi')}</p></section>`;
  const inspectList = (vault?.receipts || []).filter((receipt) => ['awaiting_customs', 'not_completed'].includes(receiptStatus(receipt, vault)));
  const flow = state.ui.airportFlow === 'completed'
    ? `<section class="light ok"><strong>Completed</strong><p>${tx('airport.completedLead')}</p></section><section class="card prose">${tx('airport.completedBody')}</section>`
    : state.ui.airportFlow === 'inspect' || state.ui.airportFlow === 'not_completed'
      ? `<section class="light bad"><strong>Not Completed</strong><p>${tx('airport.notLead')}</p></section><section class="card"><h2>${tx('airport.inspectTitle')}</h2><p class="prose">${tx('airport.notBody')}</p>${inspectList.map((receipt) => `<article class="choice"><strong>${esc(receipt.merchant || t('receipts.unnamed'))}</strong><p>${tx(`platform.${receipt.platformId || 'unknown'}.name`)}</p>${receipt.receiptPhotoId ? `<img class="photo" data-file="${esc(receipt.receiptPhotoId)}" alt="">` : `<p class="muted">${tx('receipts.noReceiptPhoto')}</p>`}${receipt.productPhotoId ? `<img class="photo" data-file="${esc(receipt.productPhotoId)}" alt="">` : `<p class="muted">${tx('airport.noProduct')}</p>`}</article>`).join('') || `<p>${tx('receipts.emptyBody')}</p>`}<button type="button" class="btn" data-action="pass-inspection">${tx('airport.passed')}</button></section>`
      : '';
  const resultButtons = `<section class="card"><h2>${tx('airport.resultTitle')}</h2><div class="row"><button type="button" class="btn" data-action="apply-customs" data-result="completed">${tx('airport.markCompleted')}</button><button type="button" class="btn-danger" data-action="apply-customs" data-result="not_completed">${tx('airport.markNot')}</button></div></section>`;
  return `<section class="depart-banner"><strong>${tx('airport.warnTitle')}</strong><p>${tx('airport.warnBody')}</p></section>
    ${flow}
    <section class="card"><h2>${tx('airport.title')}</h2>
      <label class="field"><span>${tx('airport.choose')}</span><select id="airport-select" data-action="pick-airport">${options}</select></label>
      ${place}
      <div class="seg">${current?.vjw ? `<button type="button" data-action="airport-tab" data-tab="vjw" aria-pressed="${tab === 'vjw'}">${tx('airport.tabVjw')}</button>` : ''}<button type="button" data-action="airport-tab" data-tab="kiosk" aria-pressed="${tab === 'kiosk'}">${tx('airport.tabKiosk')}</button></div>
    </section>
    ${tab === 'vjw' ? `${wifiCard}<section class="card"><h2>${tx('airport.stickerTitle')}</h2><p class="prose">${tx('airport.stickerBody')}</p><label class="choice"><input type="checkbox" data-action="toggle-sticker" ${vault?.profile?.vjwSticker ? 'checked' : ''}> ${tx('vault.vjwSticker')}</label></section><section class="card"><h2>${tx('airport.vjwTitle')}</h2><div class="prose">${tx('airport.vjwSteps')}</div><svg class="confirm-fig" viewBox="0 0 320 120" role="img" aria-label="Confirm"><rect x="8" y="8" width="304" height="104" rx="12" fill="#fff" stroke="#e3dac8"/><text x="24" y="36" font-size="13" fill="#655e54">Record of Purchase</text><rect x="24" y="64" width="120" height="32" rx="16" fill="#1e4636"/><text x="84" y="85" text-anchor="middle" font-size="14" fill="#f7f3ea">Confirm</text></svg><p class="muted">${tx('airport.confirmFig')}</p><button type="button" class="btn" data-action="open-url" data-url="https://www.vjw.digital.go.jp/main/#/" data-status="verified">${tx('airport.openVjw')}</button></section>` : `<section class="card prose"><h2>${tx('airport.kioskTitle')}</h2>${tx('airport.kioskSteps')}</section>`}
    ${isUnlocked() ? resultButtons : `<section class="card"><a href="#/vault">${tx('vault.unlock')}</a></section>`}
    <p class="muted"><a href="#/sources">${tx('home.sources')}</a></p>`;
}

function manualPage(id) {
  if (!id || !platform(id)) {
    const links = state.data.platforms.map((item) => `<a class="platform-card" href="#/manual/${item.id}"><strong>${tx(`platform.${item.id}.name`)}</strong><br><span class="muted">${tx(`platform.kind.${item.kind || 'web'}`)}</span></a>`).join('');
    return `<section class="card"><h2>${tx('manual.title')}</h2><p class="prose">${tx('manual.intro')}</p></section>${links}`;
  }
  return `<p><a href="#/manual">${tx('manual.all')}</a></p><section class="card"><h2>${tx(`platform.${id}.name`)}</h2><div class="prose">${tx(`manual.${id}`)}</div><a class="btn" href="#/guide/${id}">${tx('home.guide')}</a></section>`;
}

function sourcesPage() {
  const rows = [
    ['fact.wifi', 'verified', 'https://www.customs.go.jp/kaigairyoko/taxrefund/vjw_jpn.html'],
    ['fact.airports', 'verified', 'https://www.nta.go.jp/publication/pamph/shohi/menzei/201805/format/002/onlinetetsuzuki/guidejpn.htm'],
    ['fact.oneItem', 'verified', 'https://www.mlit.go.jp/kankocho/tax-free/page01_000001_00023.html'],
    ['fact.threshold', 'verified', 'https://www.nta.go.jp/publication/pamph/shohi/menzei/201805/pdf/0026006-152_01.pdf'],
    ['fact.ninety', 'verified', 'https://www.nta.go.jp/publication/pamph/shohi/menzei/201805/pdf/0026006-152_01.pdf'],
    ['fact.vjw', 'verified', 'https://services.digital.go.jp/en/visit-japan-web/'],
    ['fact.loginId', 'unverified', ''],
    ['fact.ocr', 'verified', ''],
    ['fact.autofill', 'verified', '']
  ];
  const list = rows.map(([key, status, url]) => `<article class="card"><div class="row"><h3>${tx(`${key}.title`)}</h3>${badge(status)}</div><p class="prose">${tx(`${key}.body`)}</p>${url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(url)}</a>` : ''}</article>`).join('');
  return `<section class="card"><h2>${tx('sources.title')}</h2><p class="prose">${tx('sources.intro')}</p><p class="muted">${tx('common.lastChecked')} 2026-12-07</p></section>${list}`;
}

export function pageHtml() {
  const { page, arg } = state.route;
  if (page === 'home') return homePage();
  if (page === 'vault') return isUnlocked() ? vaultOpen() : vaultLocked();
  if (page === 'sandbox') return arg ? sandboxRun(arg) : sandboxList();
  if (page === 'guide') return guidePage(arg);
  if (page === 'scan') return scanPage();
  if (page === 'receipts') return receiptsPage();
  if (page === 'receipt') return receiptPage(arg);
  if (page === 'airport') return airportPage();
  if (page === 'manual') return manualPage(arg);
  if (page === 'sources') return sourcesPage();
  return homePage();
}

export function smsSheet() {
  return `<div class="sheet" role="dialog" aria-modal="true"><div class="row"><h2>${tx('sms.title')}</h2><button type="button" class="icon-btn" data-action="close-overlay" aria-label="${tx('common.close')}">${icons.close}</button></div>
    <p class="prose">${tx('sms.body')}</p><ol class="prose"><li>${tx('sms.1')}</li><li>${tx('sms.2')}</li><li>${tx('sms.3')}</li><li>${tx('sms.4')}</li></ol>
    <p class="callout">${tx('sms.noCode')}</p><button type="button" class="btn" data-action="close-overlay">${tx('common.close')}</button></div>`;
}

export function voidSheet(receiptId, itemId) {
  return `<div class="sheet" role="dialog" aria-modal="true"><h2>${tx('void.title')}</h2><p class="prose">${tx('void.body')}</p>
    <div class="row"><button type="button" class="btn-danger" data-action="confirm-void" data-receipt="${receiptId}" data-item="${itemId}">${tx('void.confirm')}</button>
    <button type="button" class="btn-ghost" data-action="cancel-void" data-receipt="${receiptId}" data-item="${itemId}">${tx('void.cancel')}</button></div></div>`;
}

export function scanSheet(info) {
  const name = tx(`platform.${info.platformId || 'unknown'}.name`);
  const money = info.estimate ? esc(formatYen(info.estimate)) : tx('scan.noAmount');
  const unknown = !info.platformId;
  return `<div class="sheet" role="dialog" aria-modal="true"><h2>${tx('scan.resultTitle')}</h2>
    <p>${info.platformId ? badge(info.confidence || 'high') : badge('unverified')} ${name}</p>
    <p>${tx('scan.estimate')} ${money}</p>
    <p class="muted"><code>${esc(info.payload)}</code></p>
    ${info.bound ? `<p class="callout ok">${tx('scan.boundNote')}</p>` : ''}
    ${info.low ? `<p>${tx('scan.lowConfidence')}</p>` : ''}
    ${unknown ? `<p class="prose">${tx('scan.longTail')}</p><label class="field"><span>${tx('receipts.platform')}</span><select id="manual-platform"><option value="">${tx('platform.unknown.name')}</option>${state.data.platforms.map((item) => `<option value="${item.id}">${tx(`platform.${item.id}.name`)}</option>`).join('')}</select></label><label class="field"><span>${tx('scan.reportLabel')}</span><input id="report-url" value="${esc(info.payload || '')}"></label><button type="button" class="btn-ghost" data-action="report-platform">${tx('scan.report')}</button><a class="btn-ghost" href="#/guide">${tx('scan.genericHelp')}</a>` : ''}
    <div class="row">
      ${info.platformId && !info.bound ? `<a class="btn" href="#/guide/${info.platformId}" data-action="stage-guide" data-platform="${info.platformId}">${tx('scan.firstTime')}</a>` : ''}
      <button type="button" class="btn" data-action="save-scan">${tx(info.bound ? 'scan.saveBound' : 'scan.saveReceipt')}</button>
      <button type="button" class="btn-ghost" data-action="close-overlay">${tx('common.close')}</button>
    </div></div>`;
}

export function idReminderSheet() {
  return `<div class="sheet" role="dialog" aria-modal="true"><h2>${tx('idcard.title')}</h2><p class="prose">${tx('idcard.body')}</p><a class="btn" href="#/vault">${tx('idcard.save')}</a><button type="button" class="btn-ghost" data-action="close-overlay">${tx('common.close')}</button></div>`;
}

export function wipeSheet() {
  return `<div class="sheet" role="dialog" aria-modal="true"><h2>${tx('vault.wipeTitle')}</h2><p>${tx('vault.wipeConfirm')}</p>
    ${field('wipeWord', 'vault.wipeWord', '')}
    <div class="row"><button type="button" class="btn-danger" data-action="confirm-wipe">${tx('vault.wipe')}</button><button type="button" class="btn-ghost" data-action="close-overlay">${tx('common.cancel')}</button></div></div>`;
}
