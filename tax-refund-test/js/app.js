import { bind, hideOverlay, hydrate, stopCamera, syncHomeTalk } from './actions.js';
import { setPinyinMap } from './address.js';
import { setRedraw } from './bus.js';
import { initialLang, setLang, t } from './i18n.js';
import { parseHash, state } from './state.js';
import { getStoreError, getVault, initStore, mutateVault } from './store.js';
import { loadJson } from './util.js';
import { headerHtml, pageHtml, tabHtml } from './view.js';

async function redraw() {
  const previous = `${state.route.page}/${state.route.arg || ''}`;
  state.route = parseHash();
  const next = `${state.route.page}/${state.route.arg || ''}`;
  if (previous !== next) hideOverlay();
  if (state.route.page !== 'scan') stopCamera();
  document.getElementById('header').innerHTML = headerHtml();
  document.getElementById('tabbar').innerHTML = tabHtml();
  document.getElementById('view').innerHTML = pageHtml();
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
  } catch {
    document.getElementById('view').innerHTML = '<section class="card"><h2>無法讀取介面資料</h2><p>Could not load the local config files.</p></section>';
    return;
  }
  if (!location.hash) location.hash = '#/home';
  await redraw();
  window.addEventListener('hashchange', () => redraw());
  window.addEventListener('online', () => { state.online = true; redraw(); });
  window.addEventListener('offline', () => { state.online = false; redraw(); });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js', { scope: '/tax-refund-test/' }).catch(() => {});
}

boot();
