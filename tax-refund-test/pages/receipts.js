// 子頁面：全部收據清單
import { STATUS_TABS, estimateYen, hasRealReceipt, receiptStatus, tabOf } from '../js/domain.js?v=tfc-test-2026-12-15-5';
import { icons } from '../js/icons.js?v=tfc-test-2026-12-15-5';
import { getLang, t } from '../js/i18n.js?v=tfc-test-2026-12-15-5';
import { state } from '../js/state.js?v=tfc-test-2026-12-15-5';
import { esc, formatDate, formatYen, todayISO } from '../js/util.js?v=tfc-test-2026-12-15-5';
import { backupCard, badge, englishName, field, gapBox, tx, vault } from './parts.js?v=tfc-test-2026-12-15-5';

export function render() {
  const data = vault();
  const rows = data.receipts || [];
  const live = rows.filter((receipt) => !receipt.voided);
  const yen = live.reduce((sum, receipt) => sum + estimateYen(receipt), 0);
  const excl = live.reduce((sum, receipt) => sum + (Number(receipt.totalExcl) || 0), 0);
  const tab = state.ui.receiptTab || 'all';
  const tabs = STATUS_TABS.map((id) => `<button type="button" data-action="receipt-tab" data-tab="${id}" aria-selected="${tab === id}" data-k="${`status.${id}`}">${tx(`status.${id}`)}</button>`).join('');
  const list = rows.filter((receipt) => tab === 'all' || tabOf(receiptStatus(receipt, data)) === tab);
  const cards = list.map((receipt) => {
    const status = receiptStatus(receipt, data);
    const href = status === 'needs_setup' && data && hasRealReceipt(data) && receipt.platformId ? `#/guide/${receipt.platformId}` : `#/receipt/${receipt.id}`;
    return `<a class="receipt-card" href="${href}"><div class="row"><div><strong>${esc(receipt.merchant || t('receipts.unnamed'))}</strong><p class="muted">${esc(formatDate(receipt.purchasedOn, getLang()))} · <span data-k="${`cat.${receipt.category || 'goods'}`}">${tx(`cat.${receipt.category || 'goods'}`)}</span></p></div>${badge(status)}</div>
      <p>${esc(formatYen(receipt.totalExcl) || '—')} <span data-k="${'receipts.exclShort'}">${tx('receipts.exclShort')}</span></p>
      ${tabOf(status) === 'awaiting' ? `<p class="callout" data-k="${'receipts.lockStrip'}">${tx('receipts.lockStrip')}</p>` : ''}</a>`;
  }).join('') || `<p class="muted" data-k="${'receipts.empty'}">${tx('receipts.empty')}</p>`;
  return `<section class="card"><p class="eyebrow" data-k="${'stage.2'}">${tx('stage.2')}</p><h2 data-k="${'receipts.title'}">${tx('receipts.title')}</h2>
    <div class="kvs"><dt data-k="${'receipts.statCount'}">${tx('receipts.statCount')}</dt><dd>${live.length}</dd><dt data-k="${'receipts.statYen'}">${tx('receipts.statYen')}</dt><dd>${esc(formatYen(yen) || '—')}</dd><dt data-k="${'receipts.statExcl'}">${tx('receipts.statExcl')}</dt><dd>${esc(formatYen(excl) || '—')}</dd></div>
    <p class="muted">${excl > 0 && excl < 5000 ? tx('receipts.underFloor') : tx('receipts.floorNote')}</p>
    <div class="tabs">${tabs}</div></section>${cards}`;
}
