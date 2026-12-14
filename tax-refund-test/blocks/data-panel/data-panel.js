// 資料面板：按底部「資料」從下面升起，列出存在這支手機裡的所有東西。
import { showOverlay } from '../../js/actions.js?v=tfc-test-2026-12-15-1';
import { tx } from '../../js/blocks.js?v=tfc-test-2026-12-15-1';
import { englishName, profileReady } from '../../js/domain.js?v=tfc-test-2026-12-15-1';
import { getLang, t } from '../../js/i18n.js?v=tfc-test-2026-12-15-1';
import { state } from '../../js/state.js?v=tfc-test-2026-12-15-1';
import { getVault } from '../../js/store.js?v=tfc-test-2026-12-15-1';
import { esc, formatDate, formatYen } from '../../js/util.js?v=tfc-test-2026-12-15-1';
import { ic } from '../_shared/icons.js?v=tfc-test-2026-12-15-1';
import i18n from './i18n.js?v=tfc-test-2026-12-15-1';

function mask(value, keepStart = 1, keepEnd = 2) {
  const text = String(value || '');
  if (text.length <= keepStart + keepEnd) return text;
  return text.slice(0, keepStart) + '*'.repeat(Math.max(3, text.length - keepStart - keepEnd)) + text.slice(-keepEnd);
}

function maskEmail(value) {
  const [user, host] = String(value || '').split('@');
  if (!host) return mask(value);
  return `${user.slice(0, 2)}****@${host}`;
}

const badge = (ok, okKey, todoKey) => `<span class="b-data__badge ${ok ? 'is-ok' : 'is-todo'}">${tx(ok ? okKey : todoKey)}</span>`;

function panel() {
  const vault = getVault() || {};
  const p = vault.profile || {};
  const live = (vault.receipts || []).filter((receipt) => !receipt.voided);
  const itemCount = live.reduce((sum, receipt) => sum + (receipt.items || []).length, 0);
  const goods = live.slice(0, 8).map((receipt) => {
    const names = (receipt.items || []).map((item) => item.name).filter(Boolean);
    const label = names.length ? names.slice(0, 2).join('、') + (names.length > 2 ? '…' : '') : (receipt.merchant || t('receipts.unnamed'));
    const plat = receipt.platformId ? esc(t(`platform.${receipt.platformId}.name`)) : tx('data.noPlatform');
    return `<a class="b-data__goods" href="#/receipt/${esc(receipt.id)}"><span class="b-data__gn">${esc(label)}</span><span class="b-data__pr">${esc(formatYen(receipt.totalExcl) || '—')}</span><span class="b-data__gs">${esc(receipt.merchant || '')} · ${esc(formatDate(receipt.purchasedOn, getLang()))} · ${plat}</span></a>`;
  }).join('');
  const platforms = state.data.platforms || [];
  const registered = platforms.filter((item) => vault.accounts?.[item.id]?.loginId || vault.accounts?.[item.id]?.email).length;
  const accounts = platforms.map((item) => {
    const account = vault.accounts?.[item.id] || {};
    const login = account.loginId || account.email || '';
    const name = esc(t(`platform.${item.id}.name`));
    if (!login) return `<div class="b-data__acc"><span class="b-data__pn">${name}</span><button type="button" class="b-data__go" data-action="open-site" data-url="${esc(item.officialUrl)}" data-platform="${item.id}">${tx('data.register')}${ic.ext}</button><span class="b-data__ln">${tx('data.notRegistered')}</span></div>`;
    return `<div class="b-data__acc"><span class="b-data__pn">${name}</span>${badge(true, 'data.done', 'data.todo')}<span class="b-data__ln">${tx('data.account')} <b>${esc(login)}</b>${account.password ? `<span class="b-data__pw">${tx('data.pwSaved')}</span>` : ''}</span></div>`;
  }).join('');
  const flight = vault.trip?.flightNo || (vault.trip?.departJapanAt ? vault.trip.departJapanAt.replace('T', ' ') : '');
  return `<div class="sheet b-data" role="dialog">
    <div class="b-data__grab"></div>
    <div class="b-data__head"><h2>${tx('data.title')}</h2><button type="button" class="b-data__x" data-action="close-overlay" aria-label="${tx('data.close')}">${ic.close}</button></div>
    <section class="b-data__sec">
      <h3>${tx('data.passport')} ${badge(profileReady(vault), 'data.done', 'data.todo')}</h3>
      ${p.saved ? `<dl class="b-data__kv"><dt>${tx('data.name')}</dt><dd>${esc(englishName(p))}</dd><dt>${tx('data.passportNo')}</dt><dd>${esc(mask(p.passportNo))}</dd><dt>${tx('data.email')}</dt><dd>${esc(maskEmail(p.email))}</dd></dl>` : `<p class="b-data__empty">${tx('data.passportEmpty')}</p>`}
      <a class="b-data__link" href="#/profile">${tx(p.saved ? 'data.edit' : 'data.fill')}${ic['chev-r']}</a>
    </section>
    <section class="b-data__sec">
      <h3>${tx('data.goods')} <small>${tx('data.goodsCount', { n: live.length, m: itemCount })}</small></h3>
      ${goods || `<p class="b-data__empty">${tx('data.goodsEmpty')}</p>`}
      ${live.length ? `<a class="b-data__link" href="#/receipts">${tx('data.allReceipts')}${ic['chev-r']}</a>` : ''}
    </section>
    <section class="b-data__sec">
      <h3>${tx('data.accounts')} <small>${tx('data.accCount', { n: registered, total: platforms.length })}</small></h3>
      ${accounts}
      <a class="b-data__link" href="#/accounts">${tx('data.manageAccounts')}${ic['chev-r']}</a>
    </section>
    <section class="b-data__sec">
      <h3>${tx('data.other')}</h3>
      <div class="b-data__acc"><span class="b-data__pn">Visit Japan Web</span>${badge(vault.vjwAccount, 'data.done', 'data.todo')}</div>
      <a class="b-data__acc" href="#/trip"><span class="b-data__pn">${tx('data.flight')}</span><span class="b-data__badge ${flight ? 'is-ok' : 'is-muted'}">${flight ? esc(flight) : tx('data.notFilled')}</span></a>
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

export default {
  id: 'data-panel',
  i18n,
  actions: {
    'open-data-panel': async () => showOverlay(panel())
  }
};
