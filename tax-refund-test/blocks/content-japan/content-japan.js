// 內容區｜人在日本：第一次先看購物重點，之後顯示「收據整理」。
import { redraw } from '../../js/bus.js?v=tfc-test-2026-12-15-5';
import { tx } from '../../js/blocks.js?v=tfc-test-2026-12-15-5';
import { getLang, t } from '../../js/i18n.js?v=tfc-test-2026-12-15-5';
import { getFlag, setFlag } from '../../js/ui-flags.js?v=tfc-test-2026-12-15-5';
import { esc, formatDate, formatYen } from '../../js/util.js?v=tfc-test-2026-12-15-5';
import { ic } from '../shared/icons.js?v=tfc-test-2026-12-15-5';
import i18n from './i18n.js?v=tfc-test-2026-12-15-5';

const LIST_MAX = 5;

function guide() {
  return `<section class="b-japan__doc">
    <p class="b-japan__tag">${ic.book}<span data-k="${'jp.firstTag'}">${tx('jp.firstTag')}</span></p>
    <h2 data-k="${'jp.guideTitle'}">${tx('jp.guideTitle')}</h2>
    <div class="b-japan__tiles">
      <div class="b-japan__tile">${ic.receipt}<span><strong data-k="${'jp.tileReceipt'}">${tx('jp.tileReceipt')}</strong><small data-k="${'jp.tileReceiptHint'}">${tx('jp.tileReceiptHint')}</small></span></div>
      <div class="b-japan__tile is-seal">${ic.qr}<span><strong data-k="${'jp.tileQr'}">${tx('jp.tileQr')}</strong><small data-k="${'jp.tileQrHint'}">${tx('jp.tileQrHint')}</small></span></div>
    </div>
    <ol class="b-japan__steps">
      <li><span>1</span><p data-k="${'jp.step1'}">${tx('jp.step1')}</p></li>
      <li><span>2</span><p data-k="${'jp.step2'}">${tx('jp.step2')}</p></li>
      <li><span>3</span><p data-k="${'jp.step3'}">${tx('jp.step3')}</p></li>
    </ol>
    <div class="b-japan__caution"><h3>${ic.alert}<span data-k="${'jp.cautionTitle'}">${tx('jp.cautionTitle')}</span></h3><ul>
      <li data-k="${'jp.caution1'}">${tx('jp.caution1')}</li><li data-k="${'jp.caution2'}">${tx('jp.caution2')}</li><li data-k="${'jp.caution3'}">${tx('jp.caution3')}</li><li data-k="${'jp.caution4'}">${tx('jp.caution4')}</li>
    </ul></div>
    <button type="button" class="b-japan__btn" data-action="japan-guide-done" data-k="${'jp.guideDone'}">${tx('jp.guideDone')}</button>
  </section>`;
}

function receiptRow(receipt) {
  const plat = receipt.platformId
    ? `<span class="b-japan__plat">${esc(t(`platform.${receipt.platformId}.name`))}</span>`
    : `<span class="b-japan__plat is-unknown" data-k="${'jp.noPlatform'}">${tx('jp.noPlatform')}</span>`;
  const auto = receipt.platformId && receipt.qrPayload ? `<small class="b-japan__auto">${ic.check}<span data-k="${'jp.autoTag'}">${tx('jp.autoTag')}</span></small>` : '';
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
    <div class="b-japan__head"><h2 data-k="${'jp.listTitle'}">${tx('jp.listTitle')}</h2><span data-k="${'jp.total'}" data-kv="1">${tx('jp.total', { n: live.length })}</span></div>
    <div class="b-japan__sum"><div><b>${live.length}</b>${tx('jp.sumRecorded')}</div><div><b>${matched}</b><span data-k="${'jp.sumMatched'}">${tx('jp.sumMatched')}</span></div></div>
    ${rows || `<p class="b-japan__empty" data-k="${'jp.empty'}">${tx('jp.empty')}</p>`}
    <div class="b-japan__row">
      <a class="b-japan__btn is-small" href="#/scan">${ic.scan}<span data-k="${'jp.scanNew'}">${tx('jp.scanNew')}</span></a>
      ${live.length ? `<a class="b-japan__btn is-small is-ghost" href="#/receipts" data-k="${'jp.all'}">${tx('jp.all')}</a>` : ''}
    </div>
    <button type="button" class="b-japan__again" data-action="japan-guide-again">${ic.book}<span data-k="${'jp.again'}">${tx('jp.again')}</span></button>
  </section>`;
}

function renderWithList(ctx) {
  return `<div class="b-japan">${getFlag('japanGuideSeen') ? list(ctx) : guide()}</div>`;
}


// ---- 新版（第二批）：只有文字的購物說明頁，永遠顯示說明，不再出現收據清單和任何按鈕。 ----
// 收據清單（receiptRow / list）、「知道了，開始記錄」「再看一次」等程式碼保留在上面，
// 收據清單會改由工具列的「資料」面板（已購買商品）進入，在第三批處理。
function render() {
  return `<div class="b-japan b-japan--guide">
    <section class="b-japan__g-head"><h2 data-k="${'jp.guideTitle'}">${tx('jp.guideTitle')}</h2><p data-k="${'jp.g.lead'}">${tx('jp.g.lead')}</p></section>
    <div class="b-japan__tiles">
      <div class="b-japan__tile">${ic.receipt}<span><strong data-k="${'jp.tileReceipt'}">${tx('jp.tileReceipt')}</strong><small data-k="${'jp.tileReceiptHint'}">${tx('jp.tileReceiptHint')}</small></span></div>
      <div class="b-japan__tile is-seal">${ic.qr}<span><strong data-k="${'jp.tileQr'}">${tx('jp.tileQr')}</strong><small data-k="${'jp.tileQrHint'}">${tx('jp.tileQrHint')}</small></span></div>
    </div>
    <ol class="b-japan__gsteps">
      <li><span>1</span><p data-k="${'jp.step1'}">${tx('jp.step1')}</p></li>
      <li><span>2</span><p data-k="${'jp.g.step2'}">${tx('jp.g.step2')}</p></li>
      <li><span>3</span><p data-k="${'jp.step2'}">${tx('jp.step2')}</p></li>
      <li><span>4</span><p data-k="${'jp.step3'}">${tx('jp.step3')}</p></li>
    </ol>
    <section class="b-japan__gcaution"><h3>${ic.alert}<span data-k="${'jp.cautionTitle'}">${tx('jp.cautionTitle')}</span></h3><ul>
      <li data-k="${'jp.caution1'}">${tx('jp.caution1')}</li><li data-k="${'jp.caution2'}">${tx('jp.caution2')}</li><li data-k="${'jp.caution3'}">${tx('jp.caution3')}</li><li data-k="${'jp.caution4'}">${tx('jp.caution4')}</li><li data-k="${'jp.g.caution5'}">${tx('jp.g.caution5')}</li>
    </ul></section>
  </div>`;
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
