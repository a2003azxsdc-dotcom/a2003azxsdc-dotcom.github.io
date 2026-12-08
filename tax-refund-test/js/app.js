import { bind, hideOverlay, hydrate, stopCamera, syncHomeTalk } from './actions.js?v=tfc-test-2026-12-08-3';
import { setPinyinMap } from './address.js?v=tfc-test-2026-12-08-3';
import { setRedraw } from './bus.js?v=tfc-test-2026-12-08-3';
import { initialLang, setLang, t } from './i18n.js?v=tfc-test-2026-12-08-3';
import { parseHash, state } from './state.js?v=tfc-test-2026-12-08-3';
import { getStoreError, getVault, initStore, mutateVault } from './store.js?v=tfc-test-2026-12-08-3';
import { loadJson } from './util.js?v=tfc-test-2026-12-08-3';
import { headerHtml, mountPetals, pageHtml, tabHtml } from './view.js?v=tfc-test-2026-12-08-3';

async function redraw() {
  const previous = `${state.route.page}/${state.route.arg || ''}`;
  state.route = parseHash();
  const next = `${state.route.page}/${state.route.arg || ''}`;
  if (previous !== next) hideOverlay();
  if (state.route.page !== 'scan') stopCamera();
  document.getElementById('header').innerHTML = headerHtml();
  document.getElementById('tabbar').innerHTML = tabHtml();
  document.getElementById('view').innerHTML = pageHtml();
  if (state.route.page === 'home') mountPetals();
  document.title = `${t('app.name')} · ${t('app.short')}`;
  if (state.ui.scrollInvalid) {
    const field = document.querySelector('.field.invalid');
    field?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    field?.querySelector('input, select, textarea')?.focus();
    state.ui.scrollInvalid = false;
  } else if (previous !== next) {
    window.scrollTo(0, 0);
  }
  await hydrate();
  syncHomeTalk();
  setTimeout(() => hydrate(), 300);
}

async function boot() {
  setRedraw(redraw);
  bind();
  try {
    const [platforms, airports, rules, wifi, triggers, pinyin] = await Promise.all([
      loadJson('data/platforms.json'),
      loadJson('data/airports.json'),
      loadJson('data/detection-rules.json'),
      loadJson('data/customs-wifi.json'),
      loadJson('data/banner-triggers.json'),
      loadJson('data/pinyin.json')
    ]);
    setPinyinMap(pinyin);
    state.data.platforms = platforms.platforms;
    state.data.airports = airports.airports.filter((item) => item.name);
    state.data.rules = rules;
    state.data.wifi = wifi;
    state.data.triggers = triggers.triggers;
    await initStore();
    const storedLang = getVault()?.settings?.lang;
    state.lang = await setLang(storedLang || initialLang());
    if (!getStoreError() && storedLang !== state.lang) {
      await mutateVault((vault) => {
        vault.settings = { ...(vault.settings || {}), lang: state.lang };
        return vault;
      });
    }
  } catch (error) {
    const blocked = error && error.code === 'blocked';
    document.getElementById('view').innerHTML = blocked
      ? '<section class="card"><h2>請先關掉這個 App 的其他分頁</h2><p>資料庫正在升級。請關掉其他已開啟的退稅總管分頁，再重新打開。護照資料還在這台手機。</p><p>Please close other tabs of this app, then reopen it. Your saved data is kept.</p></section>'
      : '<section class="card"><h2>無法讀取介面資料</h2><p>Could not load the local config files.</p></section>';
    document.documentElement.dataset.tfcBoot = '1';
    return;
  }
  if (!location.hash) location.hash = '#/home';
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
