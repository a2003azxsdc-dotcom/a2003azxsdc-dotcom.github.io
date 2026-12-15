// 版頭區下方的三個分頁按鈕：準備出發／人在日本／我要出境。
import { tx } from '../../js/blocks.js?v=tfc-test-2026-12-15-5';
import i18n from './i18n.js?v=tfc-test-2026-12-15-5';

const TABS = ['prepare', 'japan', 'depart'];

function render(ctx) {
  return `<nav class="b-tabs" aria-label="${tx('tabs.label')}">${TABS.map((id) => `<a href="#/${id}" class="b-tabs__tab" ${ctx.tab === id ? 'aria-current="page"' : ''} data-k="${`tabs.${id}`}">${tx(`tabs.${id}`)}</a>`).join('')}</nav>`;
}

export default { id: 'tabs', i18n, render };
