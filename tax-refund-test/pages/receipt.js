// 子頁面：單張收據的詳細資料
import { STATUS_TABS, estimateYen, hasRealReceipt, receiptStatus, tabOf } from '../js/domain.js?v=tfc-test-2026-12-15-5';
import { icons } from '../js/icons.js?v=tfc-test-2026-12-15-5';
import { getLang, t } from '../js/i18n.js?v=tfc-test-2026-12-15-5';
import { state } from '../js/state.js?v=tfc-test-2026-12-15-5';
import { esc, formatDate, formatYen, todayISO } from '../js/util.js?v=tfc-test-2026-12-15-5';
import { backupCard, badge, englishName, field, gapBox, tx, vault } from './parts.js?v=tfc-test-2026-12-15-5';

export function render(id) {
  const data = vault();
  const receipt = (data.receipts || []).find((item) => item.id === id);
  if (!receipt) return `<p data-k="${'common.missing'}">${tx('common.missing')}</p>`;
  return `<p><a href="#/receipts" data-action="go-back" data-fallback="#/receipts" data-k="${'common.back'}">${tx('common.back')}</a></p><form id="receipt-form"><section class="card"><h2>${esc(receipt.merchant || t('receipts.unnamed'))}</h2>
    ${field('merchant', 'receipts.merchant', receipt.merchant)}
    ${field('purchasedOn', 'receipts.date', receipt.purchasedOn, { type: 'date' })}
    ${field('totalExcl', 'receipts.excl', receipt.totalExcl, { mode: 'numeric' })}
    <label class="field"><span data-k="${'receipts.category'}">${tx('receipts.category')}</span><select name="category">${['goods','food','other'].map((id) => `<option value="${id}" ${receipt.category === id ? 'selected' : ''} data-k="${`cat.${id}`}">${tx(`cat.${id}`)}</option>`).join('')}</select></label>
    <p class="callout" data-k="${'receipts.lockStrip'}">${tx('receipts.lockStrip')}</p>
    ${receipt.platformId ? `<button type="button" class="btn" data-action="open-site" data-platform="${esc(receipt.platformId)}" data-url="${esc((state.data.platforms || []).find((item) => item.id === receipt.platformId)?.officialUrl || '')}" data-k="${'receipts.openPlatform'}" data-kv="1">${tx('receipts.openPlatform', { name: tx(`platform.${receipt.platformId}.name`) })}</button>` : ''}
    <label class="choice"><input type="checkbox" name="bagPacked" ${receipt.bagPacked ? 'checked' : ''}> <span data-k="${'receipts.packed'}">${tx('receipts.packed')}</span></label>
    ${(receipt.items || []).map((item) => `<label class="choice"><input type="checkbox" data-action="toggle-packed" data-receipt="${receipt.id}" data-item="${item.id}" ${item.packed ? 'checked' : ''}> ${esc(item.name || t('receipts.item'))}</label>`).join('')}
    <button type="button" class="btn-ghost" data-action="add-item" data-receipt="${receipt.id}" data-k="${'receipts.addItem'}">${tx('receipts.addItem')}</button>
    ${receipt.productPhotoId ? `<img class="photo" data-file="${esc(receipt.productPhotoId)}" alt="">` : ''}
    <button type="button" class="btn-ghost" data-action="shoot" data-receipt="${receipt.id}" data-k="${'receipts.addPhoto'}">${tx('receipts.addPhoto')}</button>
    <input id="shot-product" type="file" accept="image/*" capture="environment" hidden>
    <div class="row"><button class="btn" type="submit" data-action="save-receipt" data-receipt="${receipt.id}" data-k="${'common.save'}">${tx('common.save')}</button>
      ${receipt.voided ? '' : `<button type="button" class="btn-danger" data-action="void-receipt" data-receipt="${receipt.id}" data-k="${'receipts.void'}">${tx('receipts.void')}</button>`}</div>
  </section></form>`;
}
