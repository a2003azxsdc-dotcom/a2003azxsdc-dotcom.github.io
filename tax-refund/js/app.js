import { bind, hideOverlay, hydrate, stopCamera, toast } from './actions.js';
import { setRedraw } from './bus.js';
import { initialLang, setLang, t } from './i18n.js';
import { state, parseHash } from './state.js';
import { hasVault, initStore, isUnlocked, lockVault } from './store.js';
import { loadJson } from './util.js';
import { setPinyinMap } from './address.js';
import { headerHtml, pageHtml, tabHtml } from './view.js';

let idleTimer = 0;

function bumpIdle() {
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => {
    if (!isUnlocked()) return;
    lockVault();
    toast(t('vault.autolock'));
    redraw();
  }, 8 * 60 * 1000);
}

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
  } else if (state.ui.focus) {
    document.getElementById(state.ui.focus)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    state.ui.focus = '';
  } else if (previous !== next) {
    window.scrollTo(0, 0);
  }
  await hydrate();
}

async function boot() {
  setRedraw(redraw);
  bind();
  try {
    await setLang(initialLang());
    state.lang = initialLang();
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
  } catch {
    document.getElementById('view').innerHTML = '<section class="card"><h2>無法讀取介面資料</h2><p>Could not load the local config files.</p></section>';
    return;
  }
  if (!location.hash) location.hash = '#/home';
  await redraw();
  window.addEventListener('hashchange', () => redraw());
  window.addEventListener('online', () => { state.online = true; redraw(); });
  window.addEventListener('offline', () => { state.online = false; redraw(); });
  document.addEventListener('pointerdown', bumpIdle);
  document.addEventListener('keydown', bumpIdle);
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}

boot();

export { hasVault };
