// 外框：讀資料、判斷現在是哪個畫面，再把各區塊放進自己的插槽。
// 這裡不寫任何畫面內容；畫面內容都在 blocks/ 和 pages/。
import { bind, hideOverlay, hydrate, stopCamera } from './actions.js?v=tfc-test-2026-12-15-5';
import { setPinyinMap } from './address.js?v=tfc-test-2026-12-15-5';
import { setRedraw } from './bus.js?v=tfc-test-2026-12-15-5';
import { initialLang, setLang, t } from './i18n.js?v=tfc-test-2026-12-15-5';
import { parseHash, state } from './state.js?v=tfc-test-2026-12-15-5';
import { getStoreError, getVault, initStore, mutateVault } from './store.js?v=tfc-test-2026-12-15-5';
import { loadJson } from './util.js?v=tfc-test-2026-12-15-5';
import { getFlag, setFlag } from './ui-flags.js?v=tfc-test-2026-12-15-5';
import { BLOCKS, CONTENT, HOME, TABS } from './layout.js?v=tfc-test-2026-12-15-5';
import { pageHtml, storeBanner } from '../pages/pages.js?v=tfc-test-2026-12-15-5';
import { mountCompares } from '../blocks/shared/compare.js?v=tfc-test-2026-12-15-5';
import { applyContent, loadContent } from './content.js?v=tfc-test-2026-12-15-5';

// 子頁面屬於哪一個分頁（上方分頁會亮哪一個）。
// 第四批：離境當天模式（airport）是獨立的流程，不再掛在「我要出境」分頁下；「這趟行程」（trip）頁已拿掉。
const PAGE_TAB = { profile: 'prepare', accounts: 'prepare', guide: 'prepare', scan: 'japan', receipts: 'japan', receipt: 'japan' };
let lastDepth = 0;

function viewOf(route) {
  if (route.page === 'intro') return 'intro';
  if (TABS.includes(route.page)) return 'tab';
  return 'page';
}

function tabOfRoute(route) {
  if (TABS.includes(route.page)) return route.page;
  return PAGE_TAB[route.page] || getFlag('lastTab') || 'prepare';
}

function fill(id, html) {
  const slot = document.getElementById(id);
  if (!slot) return;
  slot.innerHTML = html || '';
  slot.hidden = !html;
}

function wrap(block, html) {
  return html ? `<section class="blk" data-block="${block.id}">${html}</section>` : '';
}

async function redraw() {
  const previous = `${state.route.page}/${state.route.arg || ''}`;
  state.route = parseHash();
  if (state.route.page === 'home') {
    const target = getFlag('introSeen') ? `#/${getFlag('lastTab') || 'prepare'}` : '#/intro';
    history.replaceState(null, '', target);
    state.route = parseHash();
  }
  // 第四批：每一筆瀏覽紀錄記下它是網站裡的第幾頁，「返回」按鈕靠這個判斷能不能退回上一頁。
  if (history.state && typeof history.state.tfcDepth === 'number') lastDepth = history.state.tfcDepth;
  else { lastDepth += 1; history.replaceState({ tfcDepth: lastDepth }, ''); }
  const next = `${state.route.page}/${state.route.arg || ''}`;
  if (previous !== next) hideOverlay();
  if (state.route.page !== 'scan') stopCamera();
  const view = viewOf(state.route);
  const tab = tabOfRoute(state.route);
  if (view === 'intro') setFlag('introSeen', true);
  if (view === 'tab') setFlag('lastTab', tab);
  const ctx = { view, tab, route: state.route, vault: getVault(), state };
  document.body.dataset.view = view;
  document.body.dataset.tab = tab;

  fill('slot-header', wrap(BLOCKS.header, BLOCKS.header.render(ctx)));
  fill('slot-tabs', view === 'intro' || state.route.page === 'airport' ? '' : wrap(BLOCKS.tabs, BLOCKS.tabs.render(ctx)));
  const blocked = storeBanner();
  if (getStoreError()) {
    fill('slot-home', '');
    fill('slot-media', '');
    fill('slot-content', blocked);
    fill('slot-feedback', '');
  } else if (view === 'intro') {
    fill('slot-home', HOME.filter((block) => block.enabled !== false).map((block) => wrap(block, block.render(ctx))).join(''));
    fill('slot-media', '');
    fill('slot-content', '');
    fill('slot-feedback', '');
  } else if (view === 'tab') {
    fill('slot-home', '');
    fill('slot-media', wrap(BLOCKS.media, BLOCKS.media.render(ctx)));
    fill('slot-content', blocked + wrap(CONTENT[tab], CONTENT[tab].render(ctx)));
    fill('slot-feedback', wrap(BLOCKS.feedback, BLOCKS.feedback.render(ctx)));
  } else {
    fill('slot-home', '');
    fill('slot-media', '');
    fill('slot-content', blocked + pageHtml());
    fill('slot-feedback', '');
  }
  fill('slot-toolbar', view === 'intro' ? '' : wrap(BLOCKS.toolbar, BLOCKS.toolbar.render(ctx)));

  document.title = `${t('app.name')} · ${t('app.short')}`;
  mountCompares(document);
  if (state.ui.scrollInvalid) {
    const field = document.querySelector('.field.invalid');
    field?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    field?.querySelector('input, select, textarea')?.focus();
    state.ui.scrollInvalid = false;
  } else if (previous !== next) {
    window.scrollTo(0, 0);
  }
  applyContent();
  await hydrate();
  setTimeout(() => hydrate(), 300);
}

async function boot() {
  setRedraw(redraw);
  globalThis.__tfcRedraw = redraw;
  bind();
  try {
    const [platforms, airports, rules, wifi, triggers, pinyin] = await Promise.all([
      loadJson('data/platforms.json'),
      loadJson('data/airports.json'),
      loadJson('data/detection-rules.json'),
      loadJson('data/customs-wifi.json'),
      loadJson('data/banner-triggers.json'),
      loadJson('data/pinyin.json'),
      loadContent()
    ]);
    setPinyinMap(pinyin);
    state.data.platforms = platforms.platforms;
    state.data.airports = airports.airports.filter((item) => item.name);
    state.data.rules = rules;
    state.data.wifi = wifi;
    state.data.triggers = triggers.triggers;
    await initStore();
    const storedLang = getVault()?.settings?.lang;
    // 第四批：目前只做繁體中文，一律用繁中顯示（其他語言檔保留，之後要開再改回來）。
    state.lang = await setLang('zh-TW');
    if (!getStoreError() && storedLang !== state.lang) {
      await mutateVault((vault) => {
        vault.settings = { ...(vault.settings || {}), lang: state.lang };
        return vault;
      });
    }
  } catch (error) {
    const blocked = error && error.code === 'blocked';
    document.getElementById('slot-content').innerHTML = blocked
      ? '<section class="card"><h2>請先關掉這個 App 的其他分頁</h2><p>資料庫正在升級。請關掉其他已開啟的退稅總管分頁，再重新打開。護照資料還在這台手機。</p><p>Please close other tabs of this app, then reopen it. Your saved data is kept.</p></section>'
      : '<section class="card"><h2>無法讀取介面資料</h2><p>Could not load the local config files.</p></section>';
    document.documentElement.dataset.tfcBoot = '1';
    return;
  }
  if (!location.hash) history.replaceState(null, '', '#/home');
  await redraw();
  document.documentElement.dataset.tfcBoot = '1';
  window.addEventListener('hashchange', () => redraw());
  window.addEventListener('online', () => { state.online = true; redraw(); });
  window.addEventListener('offline', () => { state.online = false; redraw(); });
  if ('serviceWorker' in navigator) {
    const hadController = Boolean(navigator.serviceWorker.controller);
    if (hadController) {
      navigator.serviceWorker.addEventListener('controllerchange', () => location.reload());
    }
    navigator.serviceWorker.register('sw.js', { scope: '/tax-refund-test/', updateViaCache: 'none' }).catch(() => {});
  }
}

boot();
