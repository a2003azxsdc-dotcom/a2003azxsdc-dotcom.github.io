// 內容區｜人在日本：第一次先看購物重點，之後顯示「收據整理」。
import { redraw } from '../../js/bus.js?v=tfc-test-2026-12-15-1';
import { tx } from '../../js/blocks.js?v=tfc-test-2026-12-15-1';
import { getLang, t } from '../../js/i18n.js?v=tfc-test-2026-12-15-1';
import { getFlag, setFlag } from '../../js/ui-flags.js?v=tfc-test-2026-12-15-1';
import { esc, formatDate, formatYen } from '../../js/util.js?v=tfc-test-2026-12-15-1';
import { ic } from '../_shared/icons.js?v=tfc-test-2026-12-15-1';
import i18n from './i18n.js?v=tfc-test-2026-12-15-1';

const LIST_MAX = 5;

function guide() {
  return `<section class="b-japan__doc">
    <p class="b-japan__tag">${ic.book}${tx('jp.firstTag')}</p>
    <h2>${tx('jp.guideTitle')}</h2>
    <div class="b-japan__tiles">
      <div class="b-japan__tile">${ic.receipt}<span><strong>${tx('jp.tileReceipt')}</strong><small>${tx('jp.tileReceiptHint')}</small></span></div>
      <div class="b-japan__tile is-seal">${ic.qr}<span><strong>${tx('jp.tileQr')}</strong><small>${tx('jp.tileQrHint')}</small></span></div>
    </div>
    <ol class="b-japan__steps">
      <li><span>1</span><p>${tx('jp.step1')}</p></li>
      <li><span>2</span><p>${tx('jp.step2')}</p></li>
      <li><span>3</span><p>${tx('jp.step3')}</p></li>
    </ol>
    <div class="b-japan__caution"><h3>${ic.alert}${tx('jp.cautionTitle')}</h3><ul>
      <li>${tx('jp.caution1')}</li><li>${tx('jp.caution2')}</li><li>${tx('jp.caution3')}</li><li>${tx('jp.caution4')}</li>
    </ul></div>
    <button type="button" class="b-japan__btn" data-action="japan-guide-done">${tx('jp.guideDone')}</button>
  </section>`;
}

function receiptRow(receipt) {
  const plat = receipt.platformId
    ? `<span class="b-japan__plat">${esc(t(`platform.${receipt.platformId}.name`))}</span>`
    : `<span class="b-japan__plat is-unknown">${tx('jp.noPlatform')}</span>`;
  const auto = receipt.platformId && receipt.qrPayload ? `<small class="b-japan__auto">${ic.check}${tx('jp.autoTag')}</small>` : '';
  return `<a class="b-japan__rc" href="#/receipt/${esc(receipt.id)}">
    <span class="b-japan__thumb"><i></i><i></i><i class="s"></i><i></i></span>
    <span><strong>${esc(receipt.merchant || t('receipts.unnamed'))}</strong><small>${esc(formatDate(receipt.purchasedOn, getLang()))} · ${esc(formatYen(receipt.totalExcl) || '—')}</small>${auto}</span>
    ${plat}
  </a>`;
}

function list(ctx) {
  const live = (ctx.vault?.receipts || []).filter((receipt) => !receipt.voided);
  const matched = live.filter((receipt) => receipt.platformId).length;
  const rows = live.slice(0, LIST_MAX).map(receiptRow).join('');
  return `<section class="b-japan__doc">
    <div class="b-japan__head"><h2>${tx('jp.listTitle')}</h2><span>${tx('jp.total', { n: live.length })}</span></div>
    <div class="b-japan__sum"><div><b>${live.length}</b>${tx('jp.sumRecorded')}</div><div><b>${matched}</b>${tx('jp.sumMatched')}</div></div>
    ${rows || `<p class="b-japan__empty">${tx('jp.empty')}</p>`}
    <div class="b-japan__row">
      <a class="b-japan__btn is-small" href="#/scan">${ic.scan}${tx('jp.scanNew')}</a>
      ${live.length ? `<a class="b-japan__btn is-small is-ghost" href="#/receipts">${tx('jp.all')}</a>` : ''}
    </div>
    <button type="button" class="b-japan__again" data-action="japan-guide-again">${ic.book}${tx('jp.again')}</button>
  </section>`;
}

function render(ctx) {
  return `<div class="b-japan">${getFlag('japanGuideSeen') ? list(ctx) : guide()}</div>`;
}

export default {
  id: 'content-japan',
  i18n,
  render,
  actions: {
    'japan-guide-done': async () => { setFlag('japanGuideSeen', true); await redraw(); window.scrollTo(0, 0); },
    'japan-guide-again': async () => { setFlag('japanGuideSeen', false); await redraw(); window.scrollTo(0, 0); }
  }
};
