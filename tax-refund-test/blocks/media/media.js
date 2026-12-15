// 圖片／影片區：分頁上方的「沒有它／有了它」對照圖。
// 哪個分頁放哪一組，看下面 MEDIA 表；某分頁沒有素材就刪掉那一行，整塊會自動隱藏、不留空白。
import { showOverlay } from '../../js/actions.js?v=tfc-test-2026-12-15-5';
import { tx } from '../../js/blocks.js?v=tfc-test-2026-12-15-5';
import { compareHtml, mountCompares } from '../shared/compare.js?v=tfc-test-2026-12-15-5';
import { ic } from '../shared/icons.js?v=tfc-test-2026-12-15-5';
import i18n from './i18n.js?v=tfc-test-2026-12-15-5';

const MEDIA = {
  prepare: '01',
  japan: '02',
  depart: '03'
};

function render(ctx) {
  const id = MEDIA[ctx.tab];
  if (ctx.view !== 'tab' || !id) return '';
  return `<div class="b-media">
    <div class="b-media__thumb">${compareHtml(id, { size: 'thumb', alt: tx(`media.${id}.title`) })}</div>
    <div class="b-media__text">
      <span class="b-media__kicker" data-k="${`media.${id}.kicker`}">${tx(`media.${id}.kicker`)}</span>
      <strong data-k="${`media.${id}.title`}">${tx(`media.${id}.title`)}</strong>
      <p data-k="${`media.${id}.body`}">${tx(`media.${id}.body`)}</p>
      <button type="button" class="b-media__zoom" data-action="media-zoom" data-id="${id}" data-k="${'cmp.zoomHint'}">${tx('cmp.zoomHint')}</button>
    </div>
  </div>`;
}

export default {
  id: 'media',
  i18n,
  render,
  actions: {
    'media-zoom': async (el) => {
      const id = el.dataset.id;
      showOverlay(`<div class="sheet b-media__sheet" role="dialog"><div class="b-media__sheet-head"><strong data-k="${`media.${id}.title`}">${tx(`media.${id}.title`)}</strong><button type="button" class="b-media__x" data-action="close-overlay" aria-label="${tx('cmp.close')}">${ic.close}</button></div>${compareHtml(id, { size: 'sheet', alt: tx(`media.${id}.title`) })}</div>`);
      mountCompares(document);
    }
  }
};
