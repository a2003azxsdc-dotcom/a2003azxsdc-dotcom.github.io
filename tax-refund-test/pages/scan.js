// 子頁面：掃描收據 QR、記下一張收據
import { STATUS_TABS, estimateYen, hasRealReceipt, receiptStatus, tabOf } from '../js/domain.js?v=tfc-test-2026-12-15-1';
import { icons } from '../js/icons.js?v=tfc-test-2026-12-15-1';
import { getLang, t } from '../js/i18n.js?v=tfc-test-2026-12-15-1';
import { state } from '../js/state.js?v=tfc-test-2026-12-15-1';
import { esc, formatDate, formatYen, todayISO } from '../js/util.js?v=tfc-test-2026-12-15-1';
import { backupCard, badge, englishName, field, gapBox, tx, vault } from './_parts.js?v=tfc-test-2026-12-15-1';

export function render() {
  const data = vault();
  const unlocked = hasRealReceipt(data);
  const draft = state.ui.draft || {};
  return `<section class="card">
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
