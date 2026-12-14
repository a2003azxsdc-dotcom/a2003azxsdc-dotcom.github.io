// 版頭區：網站名稱、語言切換、ⓘ 說明按鈕（裡面有「再看一次介紹」）。
import { showOverlay } from '../../js/actions.js?v=tfc-test-2026-12-15-1';
import { tx } from '../../js/blocks.js?v=tfc-test-2026-12-15-1';
import { getLang, t } from '../../js/i18n.js?v=tfc-test-2026-12-15-1';
import { state } from '../../js/state.js?v=tfc-test-2026-12-15-1';
import { getFlag } from '../../js/ui-flags.js?v=tfc-test-2026-12-15-1';
import { esc } from '../../js/util.js?v=tfc-test-2026-12-15-1';
import { ic } from '../_shared/icons.js?v=tfc-test-2026-12-15-1';
import i18n from './i18n.js?v=tfc-test-2026-12-15-1';

const LANG_LABEL = { 'zh-TW': '繁體中文', 'zh-CN': '简体中文', en: 'English', ja: '日本語', ko: '한국어' };

function render(ctx) {
  const lang = getLang();
  const home = ctx.view === 'intro' ? '#/intro' : `#/${getFlag('lastTab') || 'prepare'}`;
  const menu = state.ui.langOpen ? `<div class="b-header__pop lang-pop">${Object.keys(LANG_LABEL).map((id) => `<button type="button" data-action="set-lang" data-lang="${id}" ${id === lang ? 'aria-current="true"' : ''}>${LANG_LABEL[id]}</button>`).join('')}</div>` : '';
  return `<div class="b-header">
    <a class="b-header__brand" href="${home}"><img src="icons/icon.svg" alt=""><span><strong>${esc(t('app.name'))}</strong><small>${esc(t('app.short'))} · <b class="b-header__test">TEST</b></small></span></a>
    <div class="b-header__actions">
      <button type="button" class="b-header__icon lang-btn" data-action="toggle-lang" aria-label="${tx('hdr.lang')}">${ic.globe}<span>${esc(lang)}</span></button>
      <button type="button" class="b-header__icon b-header__icon--round" data-action="header-info" aria-label="${tx('hdr.info')}">${ic.info}</button>
      ${menu}
    </div>
  </div>`;
}

function infoSheet() {
  return `<div class="sheet b-header__sheet" role="dialog">
    <div class="b-header__sheet-head"><h2>${tx('hdr.infoTitle')}</h2><button type="button" class="b-header__icon b-header__icon--round" data-action="close-overlay" aria-label="${tx('hdr.close')}">${ic.close}</button></div>
    <p class="b-header__lead">${tx('hdr.infoLead')}</p>
    <a class="b-header__row" href="#/intro">${ic.book}<span><strong>${tx('hdr.replay')}</strong><small>${tx('hdr.replayHint')}</small></span>${ic['chev-r']}</a>
    <a class="b-header__row" href="#/sources">${ic.doc}<span><strong>${tx('hdr.sources')}</strong><small>${tx('hdr.sourcesHint')}</small></span>${ic['chev-r']}</a>
    <p class="b-header__fine">${ic.lock}<span>${tx('hdr.privacy')}</span></p>
  </div>`;
}

export default {
  id: 'header',
  i18n,
  render,
  actions: {
    'header-info': async () => showOverlay(infoSheet())
  }
};
