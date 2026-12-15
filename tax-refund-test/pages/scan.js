// 子頁面：掃描收據 QR、記下一張收據
import { STATUS_TABS, estimateYen, hasRealReceipt, receiptStatus, tabOf } from '../js/domain.js?v=tfc-test-2026-12-15-5';
import { icons } from '../js/icons.js?v=tfc-test-2026-12-15-5';
import { getLang, t } from '../js/i18n.js?v=tfc-test-2026-12-15-5';
import { state } from '../js/state.js?v=tfc-test-2026-12-15-5';
import { esc, formatDate, formatYen, todayISO } from '../js/util.js?v=tfc-test-2026-12-15-5';
import { backupCard, badge, englishName, field, gapBox, tx, vault } from './parts.js?v=tfc-test-2026-12-15-5';

// 第三批：已掃描收據清單（最新的在上面，最多列 10 張，其餘到「看全部收據」）
function scannedList(data) {
  const live = (data.receipts || []).filter((receipt) => !receipt.voided)
    .slice().sort((a, b) => String(b.createdAt || b.purchasedOn || '').localeCompare(String(a.createdAt || a.purchasedOn || '')));
  const rows = live.slice(0, 10).map((receipt) => `<li><a href="#/receipt/${esc(receipt.id)}"><span><strong>${esc(receipt.merchant || t('receipts.unnamed'))}</strong><small>${esc(formatDate(receipt.purchasedOn, getLang()) || '')}</small></span><span class="scan-list__yen">${receipt.totalExcl ? esc(formatYen(receipt.totalExcl)) : ''} ›</span></a></li>`).join('');
  return `<section class="card scan-list" id="scanned">
    <h2 data-k="${'scan.listTitle'}" data-kv="1">${tx('scan.listTitle', { n: live.length })}</h2>
    ${live.length ? `<ul class="check scan-list__ul">${rows}</ul>` : `<p class="muted" data-k="${'scan.listEmpty'}">${tx('scan.listEmpty')}</p>`}
    ${live.length ? `<a class="btn-ghost btn-block" href="#/receipts" data-k="${'scan.listAll'}">${tx('scan.listAll')}</a>` : ''}
  </section>`;
}

export function render() {
  const data = vault();
  const unlocked = hasRealReceipt(data);
  const draft = state.ui.draft || {};
  return `<section class="card">
    <p class="eyebrow" data-k="${'stage.2'}">${tx('stage.2')}</p>
    <h2 data-k="${'scan.title'}">${tx('scan.title')}</h2>
    <p class="prose">${tx(unlocked ? 'scan.unlocked' : 'scan.locked')}</p>
    <a class="text-link" href="#/learn/scan" data-k="${'scan.how'}">${tx('scan.how')}</a>
    <div class="finder">${state.ui.scanning ? '<video id="scan-video" playsinline autoplay muted></video>' : `<p class="muted" data-k="${'scan.idle'}">${tx('scan.idle')}</p>`}</div>
    <canvas id="scan-canvas" hidden></canvas>
    ${state.ui.cameraError ? `<p class="err" data-k="${`scan.cam.${state.ui.cameraError}`}">${tx(`scan.cam.${state.ui.cameraError}`)}</p>` : ''}
    <div class="row"><button type="button" class="btn" data-action="start-camera">${icons.camera}<span data-k="${'scan.start'}">${tx('scan.start')}</span></button>
      <button type="button" class="btn-ghost" data-action="stop-camera" data-k="${'scan.stop'}">${tx('scan.stop')}</button>
      <button type="button" class="btn-ghost" data-action="pick-album" data-k="${'scan.album'}">${tx('scan.album')}</button></div>
    <input id="file-album" type="file" accept="image/*" hidden>
    <div class="samples">${[['j-taxrefund','samples/qr-j-taxrefund.svg'],['jprefund','samples/qr-jprefund.svg'],['triplabo','samples/qr-triplabo.svg'],['pie-vat','samples/qr-pie-vat.svg'],['unknown','samples/qr-unknown.svg']].map(([id, src]) => `<button type="button" data-action="decode-sample" data-src="${src}"><img src="${src}" alt="${esc(id)}"></button>`).join('')}</div>
    <form id="draft-form">
      ${field('merchant', 'receipts.merchant', draft.merchant || '')}
      ${field('purchasedOn', 'receipts.date', draft.purchasedOn || todayISO(), { type: 'date' })}
      ${field('totalExcl', 'receipts.excl', draft.totalExcl || '', { mode: 'numeric' })}
      <label class="field"><span data-k="${'receipts.category'}">${tx('receipts.category')}</span><select name="category">${['goods', 'food', 'other'].map((id) => `<option value="${id}" ${draft.category === id ? 'selected' : ''} data-k="${`cat.${id}`}">${tx(`cat.${id}`)}</option>`).join('')}</select></label>
      ${unlocked ? `<label class="field"><span data-k="${'scan.platform'}">${tx('scan.platform')}</span><select name="platformId"><option value="" data-k="${'scan.platformNone'}">${tx('scan.platformNone')}</option>${(state.data.platforms || []).map((item) => `<option value="${item.id}" ${draft.platformId === item.id ? 'selected' : ''} data-k="${`platform.${item.id}.name`}">${tx(`platform.${item.id}.name`)}</option>`).join('')}</select></label>` : `<p class="muted" data-k="${'scan.platformLater'}">${tx('scan.platformLater')}</p>`}
      <button class="btn btn-block" type="submit" data-action="save-draft" data-k="${'scan.save'}">${tx('scan.save')}</button>
    </form>
    <p class="muted" data-k="${'scan.threshold'}">${tx('scan.threshold')}</p>
  </section>
  ${scannedList(data)}`;
}
