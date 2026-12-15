// 資料面板：按底部「資料」從下面升起。這裡是所有「登記資料」的家：
// 護照、Visit Japan Web、四個退稅平台（去註冊、帳號、密碼）、退款方式備忘、備份。
// 已完成的項目都可以點開，看當初登記了什麼。密碼直接顯示（資料只存在這支手機裡）。
// 第三批：「已購買商品」移到「掃描」頁下方的「已掃描收據」；離境航班（這趟行程）整個拿掉。
import { showOverlay, toast } from '../../js/actions.js?v=tfc-test-2026-12-15-4';
import { redraw } from '../../js/bus.js?v=tfc-test-2026-12-15-4';
import { tx } from '../../js/blocks.js?v=tfc-test-2026-12-15-4';
import { englishName, profileReady } from '../../js/domain.js?v=tfc-test-2026-12-15-4';
import { t } from '../../js/i18n.js?v=tfc-test-2026-12-15-4';
import { state } from '../../js/state.js?v=tfc-test-2026-12-15-4';
import { getVault, mutateVault } from '../../js/store.js?v=tfc-test-2026-12-15-4';
import { esc, looksLikeCardNumber } from '../../js/util.js?v=tfc-test-2026-12-15-4';
import { VJW_URL } from '../shared/checks.js?v=tfc-test-2026-12-15-4';
import { logoHtml } from '../shared/logos.js?v=tfc-test-2026-12-15-4';
import { ic } from '../shared/icons.js?v=tfc-test-2026-12-15-4';
import i18n from './i18n.js?v=tfc-test-2026-12-15-4';

const METHODS = ['cash', 'card', 'wallet'];

const badge = (ok) => `<span class="b-data__badge ${ok ? 'is-ok' : 'is-todo'}">${tx(ok ? 'data.done' : 'data.todo')}</span>`;
const openHint = () => `<span class="b-data__badge is-ok">${tx('data.doneOpen')}</span>`;

function kv(rows) {
  return `<dl class="b-data__kv">${rows.filter(([, v]) => v).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>`;
}

function accountForm(key, account, saveAction) {
  return `<div class="b-data__form" id="dacc-${key}">
    <label><span>${tx('data.f.login')}</span><input data-field="id" value="${esc(account.loginId || account.email || '')}" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
    <label><span>${tx('data.f.password')}</span><input data-field="secret" type="text" value="${esc(account.password || '')}" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
    <label><span>${tx('data.f.note')}</span><input data-field="note" value="${esc(account.note || '')}" autocomplete="off"></label>
    <button type="button" class="b-data__go" data-action="${saveAction}" data-key="${key}">${tx('data.f.save')}</button>
  </div>`;
}

function passportSec(vault) {
  const p = vault.profile || {};
  const ok = profileReady(vault);
  if (!p.saved) {
    return `<section class="b-data__sec"><h3>${tx('data.passport')} ${badge(false)}</h3><p class="b-data__empty">${tx('data.passportEmpty')}</p><div class="b-data__row"><a class="b-data__go" href="#/profile">${tx('data.fill')}${ic['chev-r']}</a></div></section>`;
  }
  return `<section class="b-data__sec"><h3>${tx('data.passport')} ${badge(ok)}</h3>
    <details class="b-data__item" id="dd-passport"><summary><span class="b-data__pn">${esc(englishName(p) || tx('data.passport'))}</span>${openHint()}</summary>
      ${kv([[tx('data.name'), englishName(p)], [tx('data.passportNo'), p.passportNo], [tx('data.nationality'), p.nationality], [tx('data.expiry'), p.expiry], [tx('data.email'), p.email], [tx('data.addressEn'), p.addressEn]])}
      <div class="b-data__row"><a class="b-data__go is-ghost" href="#/profile">${tx('data.edit')}${ic['chev-r']}</a></div>
    </details></section>`;
}

function vjwSec(vault) {
  const done = Boolean(vault.vjwAccount);
  const login = vault.vjwLogin || {};
  const head = `<h3><span class="b-data__pt">${logoHtml('vjw', 'V', 'b-data__logo')}Visit Japan Web</span> ${badge(done)}</h3>`;
  if (!done) {
    return `<section class="b-data__sec">${head}<p class="b-data__empty">${tx('data.vjwLead')}</p>
      <div class="b-data__row"><button type="button" class="b-data__go" data-action="open-site" data-url="${VJW_URL}">${tx('data.vjwGo')}${ic.ext}</button><button type="button" class="b-data__go is-ghost" data-action="data-vjw-set" data-value="1">${tx('data.vjwMark')}</button></div>
      <details class="b-data__item b-data__edit" id="dd-vjw-form"><summary>${tx('data.vjwSaveAcc')}</summary>${accountForm('vjw', login, 'data-save-vjw')}</details>
    </section>`;
  }
  return `<section class="b-data__sec">${head}
    <details class="b-data__item" id="dd-vjw"><summary><span class="b-data__pn">${esc(login.loginId || tx('data.vjwMarked'))}</span>${openHint()}</summary>
      ${login.loginId || login.password ? kv([[tx('data.f.login'), login.loginId], [tx('data.f.password'), login.password], [tx('data.f.note'), login.note]]) : `<p class="b-data__empty">${tx('data.vjwNoAcc')}</p>`}
      <p class="b-data__empty">${tx('data.vjwLead')}</p>
      <div class="b-data__row"><button type="button" class="b-data__go is-ghost" data-action="open-site" data-url="${VJW_URL}">${tx('data.openSite')}${ic.ext}</button><button type="button" class="b-data__go is-ghost" data-action="data-vjw-set" data-value="0">${tx('data.vjwUnmark')}</button></div>
      <details class="b-data__edit" id="dd-vjw-form"><summary>${tx('data.editAcc')}</summary>${accountForm('vjw', login, 'data-save-vjw')}</details>
    </details></section>`;
}

function platformRow(item, vault) {
  const account = vault.accounts?.[item.id] || {};
  const login = account.loginId || account.email || '';
  const name = esc(t(`platform.${item.id}.name`));
  const title = `<span class="b-data__pt">${logoHtml(item.id, name.slice(0, 1), 'b-data__logo')}${name}</span>`;
  const note = item.id === 'triplabo' ? `<p class="b-data__note">${tx('data.triplaboNote')}</p>` : '';
  const go = `<button type="button" class="b-data__go" data-action="open-site" data-url="${esc(item.officialUrl)}" data-platform="${item.id}">${tx('data.register')}${ic.ext}</button>`;
  if (!login) {
    return `<div class="b-data__plat"><div class="b-data__prow">${title}${go}</div>${note}
      <details class="b-data__edit" id="dd-acc-${item.id}"><summary>${tx('data.saveAcc')}</summary>${accountForm(item.id, account, 'data-save-account')}</details></div>`;
  }
  return `<div class="b-data__plat"><details class="b-data__item" id="dd-p-${item.id}"><summary>${title}${openHint()}</summary>
    ${kv([[tx('data.f.login'), login], [tx('data.f.password'), account.password], [tx('data.f.note'), account.note]])}
    ${note}
    <div class="b-data__row"><button type="button" class="b-data__go is-ghost" data-action="open-site" data-url="${esc(item.officialUrl)}" data-platform="${item.id}">${tx('data.openSite')}${ic.ext}</button></div>
    <details class="b-data__edit" id="dd-acc-${item.id}"><summary>${tx('data.editAcc')}</summary>${accountForm(item.id, account, 'data-save-account')}</details>
  </details></div>`;
}

function panel() {
  const vault = getVault() || {};
  const platforms = state.data.platforms || [];
  const registered = platforms.filter((item) => vault.accounts?.[item.id]?.loginId || vault.accounts?.[item.id]?.email).length;
  const chosen = vault.refundMethod || '';
  const methods = METHODS.map((id) => `<button type="button" class="b-data__m ${chosen === id ? 'is-on' : ''}" data-action="data-set-method" data-method="${id}" aria-pressed="${chosen === id}">${ic[id] || ''}<span>${tx(`data.m.${id}`)}</span></button>`).join('');
  return `<div class="sheet b-data" role="dialog">
    <div class="b-data__grab"></div>
    <div class="b-data__head"><h2>${tx('data.title')}</h2><button type="button" class="b-data__x" data-action="close-overlay" aria-label="${tx('data.close')}">${ic.close}</button></div>
    <p class="b-data__lead">${tx('data.lead')}</p>
    ${passportSec(vault)}
    ${vjwSec(vault)}
    <section class="b-data__sec"><h3>${tx('data.accounts')} <small>${tx('data.accCount', { n: registered, total: platforms.length })}</small></h3>
      ${platforms.map((item) => platformRow(item, vault)).join('')}
    </section>
    <section class="b-data__sec"><h3>${tx('data.method')} ${chosen ? `<span class="b-data__badge is-ok">${tx(`data.m.${chosen}`)}</span>` : ''}</h3>
      <p class="b-data__empty">${tx('data.methodLead')}</p>
      <div class="b-data__methods">${methods}</div>
    </section>
    <section class="b-data__sec">
      <h3>${tx('backup.title')}</h3>
      <p class="b-data__empty">${tx('backup.lead')}</p>
      <div class="b-data__row"><button type="button" class="b-data__go is-ghost" data-action="export-backup">${tx('backup.export')}</button><button type="button" class="b-data__go is-ghost" data-action="pick-backup">${tx('backup.import')}</button></div>
      <input id="backup-file" type="file" accept="application/json,.json" hidden>
    </section>
    <p class="b-data__privacy">${ic.lock}<span>${tx('data.privacy')}</span></p>
  </div>`;
}

// 面板裡改了資料：先更新背後的畫面，再原地重畫面板（保留捲動位置和已點開的項目）。
async function refresh(extraOpen = []) {
  const sheet = document.querySelector('#overlay .b-data');
  const top = sheet ? sheet.scrollTop : 0;
  const outer = document.getElementById('overlay')?.scrollTop || 0;
  const open = [...document.querySelectorAll('#overlay details[open]')].map((el) => el.id).filter(Boolean);
  await redraw();
  showOverlay(panel());
  for (const id of [...open, ...extraOpen]) { const el = document.getElementById(id); if (el) el.open = true; }
  const next = document.querySelector('#overlay .b-data');
  if (next) next.scrollTop = top;
  const ov = document.getElementById('overlay');
  if (ov) ov.scrollTop = outer;
}

function readForm(key) {
  const root = document.getElementById(`dacc-${key}`);
  return {
    loginId: root?.querySelector('[data-field="id"]')?.value.trim() || '',
    password: root?.querySelector('[data-field="secret"]')?.value || '',
    note: root?.querySelector('[data-field="note"]')?.value.trim() || ''
  };
}

export default {
  id: 'data-panel',
  i18n,
  actions: {
    'open-data-panel': async () => showOverlay(panel()),
    'data-save-account': async (el) => {
      const id = el.dataset.key;
      const form = readForm(id);
      if (looksLikeCardNumber(`${form.loginId} ${form.note} ${form.password}`)) return toast(t('err.card'));
      await mutateVault((vault) => {
        vault.accounts = vault.accounts && typeof vault.accounts === 'object' ? vault.accounts : {};
        vault.accounts[id] = form;
        return vault;
      });
      toast(tx('data.saved'));
      await refresh(form.loginId ? [`dd-p-${id}`] : []);
      const box = document.getElementById(`dd-acc-${id}`); if (box) box.open = false;
    },
    'data-save-vjw': async () => {
      const form = readForm('vjw');
      if (looksLikeCardNumber(`${form.loginId} ${form.note} ${form.password}`)) return toast(t('err.card'));
      await mutateVault((vault) => {
        vault.vjwLogin = form;
        if (form.loginId) vault.vjwAccount = true;
        return vault;
      });
      toast(tx('data.saved'));
      await refresh(['dd-vjw']);
      const box = document.getElementById('dd-vjw-form'); if (box) box.open = false;
    },
    'data-vjw-set': async (el) => {
      await mutateVault((vault) => { vault.vjwAccount = el.dataset.value === '1'; return vault; });
      await refresh();
    },
    'data-set-method': async (el) => {
      await mutateVault((vault) => { vault.refundMethod = el.dataset.method; return vault; });
      await refresh();
    }
  }
};
