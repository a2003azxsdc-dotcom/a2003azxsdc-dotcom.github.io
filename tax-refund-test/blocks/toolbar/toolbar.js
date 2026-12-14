// 工具區（底部功能列）：資料／掃描／離境。首頁不顯示。
// 鎖定規則：在「準備出發」按掃描會先提醒；還沒有任何收據時，「離境」是灰色鎖住。
import { showOverlay } from '../../js/actions.js?v=tfc-test-2026-12-15-1';
import { tx } from '../../js/blocks.js?v=tfc-test-2026-12-15-1';
import { hasRealReceipt } from '../../js/domain.js?v=tfc-test-2026-12-15-1';
import { ic } from '../_shared/icons.js?v=tfc-test-2026-12-15-1';
import i18n from './i18n.js?v=tfc-test-2026-12-15-1';

function render(ctx) {
  const page = ctx.route.page;
  const hasReceipt = hasRealReceipt(ctx.vault);
  const scanGate = ctx.tab === 'prepare' && !hasReceipt && page !== 'scan';
  const departLocked = !hasReceipt;
  const scan = scanGate
    ? `<button type="button" class="b-tool__scan is-gated" data-action="toolbar-scan-gate">${ic.scan}<span>${tx('tool.scan')}</span></button>`
    : `<a class="b-tool__scan" href="#/scan" ${page === 'scan' ? 'aria-current="page"' : ''}>${ic.scan}<span>${tx('tool.scan')}</span></a>`;
  const depart = departLocked
    ? `<button type="button" class="b-tool__item is-locked" data-action="toolbar-depart-locked"><span class="b-tool__lock">${ic.lock}</span>${ic.plane}<span>${tx('tool.depart')}</span><small>${tx('tool.departLocked')}</small></button>`
    : `<a class="b-tool__item" href="#/airport" ${page === 'airport' ? 'aria-current="page"' : ''}>${ic.plane}<span>${tx('tool.depart')}</span></a>`;
  return `<nav class="b-tool" aria-label="${tx('tool.label')}">
    <button type="button" class="b-tool__item" data-action="open-data-panel">${ic.vault}<span>${tx('tool.data')}</span></button>
    ${scan}
    ${depart}
  </nav>`;
}

function dialog(tag, title, body, buttons) {
  return `<div class="b-tool__dialog" role="dialog"><span class="b-tool__dlg-ic">${ic.lock}</span><span class="b-tool__dlg-tag">${tag}</span><h3>${title}</h3><p>${body}</p>${buttons}</div>`;
}

export default {
  id: 'toolbar',
  i18n,
  render,
  actions: {
    'toolbar-scan-gate': async () => showOverlay(dialog(tx('tool.scanGateTag'), tx('tool.scanGateTitle'), tx('tool.scanGateBody'),
      `<a class="b-tool__dlg-btn" href="#/japan">${tx('tool.scanGateGo')}</a><button type="button" class="b-tool__dlg-btn is-ghost" data-action="close-overlay">${tx('tool.ok')}</button>`)),
    'toolbar-depart-locked': async () => showOverlay(dialog(tx('tool.departLockTag'), tx('tool.departLockTitle'), tx('tool.departLockBody'),
      `<a class="b-tool__dlg-btn" href="#/depart">${tx('tool.departLockGo')}</a><button type="button" class="b-tool__dlg-btn is-ghost" data-action="close-overlay">${tx('tool.ok')}</button>`))
  }
};
