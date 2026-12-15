// 子頁面：退稅平台帳號（打開官網、存帳號）
import { STATUS_TABS, estimateYen, hasRealReceipt, receiptStatus, tabOf } from '../js/domain.js?v=tfc-test-2026-12-15-5';
import { icons } from '../js/icons.js?v=tfc-test-2026-12-15-5';
import { getLang, t } from '../js/i18n.js?v=tfc-test-2026-12-15-5';
import { state } from '../js/state.js?v=tfc-test-2026-12-15-5';
import { esc, formatDate, formatYen, todayISO } from '../js/util.js?v=tfc-test-2026-12-15-5';
import { backupCard, badge, englishName, field, gapBox, tx, vault } from './parts.js?v=tfc-test-2026-12-15-5';

export function render() {
  const data = vault();
  const cards = (state.data.platforms || []).map((item) => {
    const account = data.accounts?.[item.id] || {};
    return `<article class="card" id="acct-${item.id}">
      <div class="row"><h2 data-k="${`platform.${item.id}.name`}">${tx(`platform.${item.id}.name`)}</h2><span class="badge muted" data-k="${`platform.kind.${item.kind || 'web'}`}">${tx(`platform.kind.${item.kind || 'web'}`)}</span></div>
      <p data-k="${`platform.${item.id}.blurb`}">${tx(`platform.${item.id}.blurb`)}</p>
      <div class="merchant-row">${(item.merchants || []).map((shop) => `<span class="merchant" style="--shop:${esc(shop.color)}">${esc(shop.name)}</span>`).join('')}</div>
      <p class="callout" data-k="${`platform.${item.id}.pain`}">${tx(`platform.${item.id}.pain`)}</p>
      <div class="row"><a class="btn-ghost" href="#/learn/register" data-k="${'accounts.carousel'}">${tx('accounts.carousel')}</a>
        <button type="button" class="btn" data-action="open-site" data-url="${esc(item.officialUrl)}" data-platform="${item.id}" data-k="${'accounts.open'}">${tx('accounts.open')}</button></div>
      <label class="field"><span data-k="${'accounts.login'}">${tx('accounts.login')}</span><input data-field="id" value="${esc(account.loginId || account.email || '')}" placeholder="ID" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
      <label class="field"><span data-k="${'accounts.note'}">${tx('accounts.note')}</span><input data-field="note" value="${esc(account.note || '')}" autocomplete="off"></label>
      <label class="field"><span data-k="${'accounts.password'}">${tx('accounts.password')}</span><input data-field="secret" value="${esc(account.password || '')}" placeholder="${esc(t('accounts.passwordPh'))}" autocomplete="off" spellcheck="false"></label>
      <button type="button" class="btn-ghost" data-action="save-account" data-platform="${item.id}" data-k="${'accounts.save'}">${tx('accounts.save')}</button>
    </article>`;
  }).join('');
  return `<section class="card"><p class="eyebrow" data-k="${'stage.1'}">${tx('stage.1')}</p><h2 data-k="${'accounts.title'}">${tx('accounts.title')}</h2><p class="prose" data-k="${'accounts.lead'}">${tx('accounts.lead')}</p></section>${cards}`;
}
