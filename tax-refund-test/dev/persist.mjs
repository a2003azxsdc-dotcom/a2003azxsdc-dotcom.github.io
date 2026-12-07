import { createRequire } from 'node:module';
import { existsSync } from 'node:fs';
import { execSync } from 'node:child_process';

function loadPlaywright() {
  const fromEnv = process.env.PLAYWRIGHT_CORE;
  if (fromEnv && existsSync(fromEnv)) return createRequire(fromEnv)(fromEnv);
  try {
    return createRequire(import.meta.url)('playwright-core');
  } catch {
    const fallback = '/tmp/pw/node_modules/playwright-core/index.js';
    if (existsSync(fallback)) return createRequire(fallback)(fallback);
    throw new Error('playwright-core is required to run dev/persist.mjs');
  }
}

const { chromium } = loadPlaywright();

const base = process.env.TFC_BASE || 'http://127.0.0.1:8765/tax-refund-test/';
const profileDir = process.env.TFC_PROFILE || '/tmp/pw/tax-refund-test-persist';
const accounts = {
  'j-taxrefund': { id: 'JT-1001', note: 'jt-note', secret: 'jt-secret' },
  jprefund: { id: 'JP-2002', note: 'jp-note', secret: 'jp-secret' },
  'global-blue': { id: 'GB-3003', note: 'gb-note', secret: 'gb-secret' },
  'pie-vat': { id: 'PV-4004', note: 'pv-note', secret: 'pv-secret' }
};

const opts = {
  executablePath: process.env.CHROME || '/usr/local/bin/google-chrome',
  headless: true,
  locale: 'zh-TW',
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
  args: ['--disable-dev-shm-usage']
};

function fail(message) {
  console.error('FAIL', message);
  process.exitCode = 1;
  throw new Error(message);
}

async function open() {
  const context = await chromium.launchPersistentContext(profileDir, opts);
  const page = context.pages()[0] || await context.newPage();
  page.on('pageerror', (err) => console.log('PAGEERROR', err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') console.log('CONSOLE', msg.text());
  });
  return { context, page };
}

async function goto(page, hash) {
  const url = new URL(base);
  url.hash = hash;
  if (page.url().startsWith(url.origin + url.pathname)) {
    await page.evaluate((next) => { location.hash = next; }, hash);
  } else {
    await page.goto(url.href, { waitUntil: 'networkidle' });
  }
  await page.waitForSelector('.test-badge', { timeout: 15000 });
}

async function snapshot(page) {
  return page.evaluate(async () => {
    const store = await import('./js/store.js');
    await new Promise((resolve) => setTimeout(resolve, 400));
    const vault = store.getVault();
    const fields = {};
    for (const id of ['j-taxrefund', 'jprefund', 'global-blue', 'pie-vat']) {
      const root = document.getElementById(`acct-${id}`);
      fields[id] = {
        id: root?.querySelector('[data-field="id"]')?.value || '',
        note: root?.querySelector('[data-field="note"]')?.value || '',
        secret: root?.querySelector('[data-field="secret"]')?.value || ''
      };
    }
    const names = indexedDB.databases ? (await indexedDB.databases()).map((item) => item && item.name) : [];
    const stores = await new Promise((resolve, reject) => {
      const request = indexedDB.open('tax-free-copilot-test');
      request.onsuccess = () => {
        const list = [...request.result.objectStoreNames];
        request.result.close();
        resolve(list);
      };
      request.onerror = () => reject(request.error);
    });
    const regs = await navigator.serviceWorker.getRegistrations();
    return {
      lang: document.querySelector('.lang-btn span')?.textContent || '',
      badge: document.querySelector('.test-badge')?.textContent || '',
      profileText: document.querySelector('main')?.innerText?.slice(0, 500) || '',
      merchant: document.querySelector('#receipt-form [name="merchant"]')?.value || '',
      accounts: vault?.accounts || {},
      fields,
      settings: vault?.settings || {},
      receiptCount: (vault?.receipts || []).length,
      receiptMerchant: vault?.receipts?.[0]?.merchant || '',
      profile: {
        saved: vault?.profile?.saved || false,
        passportNo: vault?.profile?.passportNo || '',
        email: vault?.profile?.email || ''
      },
      dbNames: names,
      stores,
      scopes: regs.map((reg) => reg.scope),
      pain: document.querySelector('#acct-j-taxrefund .callout')?.textContent || '',
      loginLabel: document.querySelector('#acct-j-taxrefund .field span')?.textContent || ''
    };
  });
}

function expectSaved(data, where) {
  if (data.badge !== 'TEST') fail(`${where} badge ${data.badge}`);
  if (data.lang !== 'zh-TW') fail(`${where} lang ${data.lang}`);
  if (data.loginLabel !== '登入 ID') fail(`${where} label ${data.loginLabel}`);
  if (!data.pain.includes('已確認') || !data.pain.includes('驗證碼') || data.pain.includes('待確認')) fail(`${where} pain ${data.pain}`);
  if (!data.profile.saved || data.profile.passportNo !== 'E12345678' || data.profile.email !== 'mei@example.com') fail(`${where} profile ${JSON.stringify(data.profile)}`);
  if (!data.profileText.includes('CHEN') || !data.profileText.includes('mei@example.com')) fail(`${where} profile text missing`);
  for (const [id, expect] of Object.entries(accounts)) {
    const saved = data.accounts[id] || {};
    const shown = data.fields[id] || {};
    if (saved.loginId !== expect.id || saved.note !== expect.note || saved.password !== expect.secret) fail(`${where} vault ${id} ${JSON.stringify(saved)}`);
    if (shown.id !== expect.id || shown.note !== expect.note || shown.secret !== expect.secret) fail(`${where} field ${id} ${JSON.stringify(shown)}`);
  }
  if (data.accounts['parallel-a']?.loginId !== 'PA' || data.accounts['parallel-b']?.loginId !== 'PB') fail(`${where} parallel ${JSON.stringify(data.accounts)}`);
  if (data.receiptCount < 1 || data.receiptMerchant !== 'Don Quijote Test') fail(`${where} receipt ${data.receiptCount} ${data.receiptMerchant}`);
  if (data.settings.lang !== 'zh-TW') fail(`${where} settings ${JSON.stringify(data.settings)}`);
  if (!data.dbNames.includes('tax-free-copilot-test')) fail(`${where} db ${data.dbNames}`);
  if (data.dbNames.includes('tax-free-copilot') || data.dbNames.includes('tax-free-copilot-v2')) fail(`${where} production db present ${data.dbNames}`);
  if (!data.stores.includes('device-key') || !data.stores.includes('records') || !data.stores.includes('files-test')) fail(`${where} stores ${data.stores}`);
  if (!data.scopes.length || data.scopes.some((scope) => !scope.endsWith('/tax-refund-test/'))) fail(`${where} scopes ${data.scopes}`);
}

async function fillProfile(page) {
  await goto(page, '#/profile');
  await page.waitForSelector('[name="surname"]');
  await page.fill('[name="surname"]', 'CHEN');
  await page.fill('[name="givenNames"]', 'MEILING');
  await page.fill('[name="passportNo"]', 'E12345678');
  await page.fill('[name="nationality"]', 'TWN');
  await page.fill('[name="email"]', 'mei@example.com');
  await page.fill('[name="addressEn"]', 'No 7 Sec 5 Xinyi Rd Taipei');
  await page.click('button[data-action="save-profile"]');
  await page.waitForFunction(() => document.body.innerText.includes('mei@example.com'));
}

async function fillAccounts(page) {
  await goto(page, '#/accounts');
  await page.waitForSelector('#acct-j-taxrefund [data-field="id"]');
  for (const [id, value] of Object.entries(accounts)) {
    await page.fill(`#acct-${id} [data-field="id"]`, value.id);
    await page.fill(`#acct-${id} [data-field="note"]`, value.note);
    await page.fill(`#acct-${id} [data-field="secret"]`, value.secret);
    await page.evaluate(() => {
      const toast = document.getElementById('toast');
      if (toast) toast.hidden = true;
    });
    await page.locator(`#acct-${id} [data-action="save-account"]`).tap();
    await page.waitForFunction(() => {
      const toast = document.getElementById('toast');
      return Boolean(toast && !toast.hidden && (toast.textContent || '').includes('帳號'));
    });
    await page.locator(`#acct-${id} [data-field="id"]`).waitFor();
    const shown = await page.inputValue(`#acct-${id} [data-field="id"]`);
    if (shown !== value.id) fail(`save ${id} showed ${shown}`);
  }
}

async function fillReceipt(page) {
  await goto(page, '#/scan');
  await page.waitForSelector('#draft-form [name="merchant"]');
  await page.fill('#draft-form [name="merchant"]', 'Don Quijote Test');
  await page.fill('#draft-form [name="totalExcl"]', '8000');
  await page.click('#draft-form button[data-action="save-draft"]');
  await page.waitForSelector('#receipt-form [name="merchant"]');
}

const first = await open();
try {
  await goto(first.page, '#/accounts');
  await first.page.click('.lang-btn');
  await first.page.click('button[data-lang="zh-TW"]');
  await first.page.waitForFunction(() => document.body.innerText.includes('登入 ID'));
  const pain = await first.page.locator('#acct-j-taxrefund .callout').innerText();
  if (pain.includes('待確認') || !pain.includes('驗證碼')) fail(`copy ${pain}`);
  await fillProfile(first.page);
  await fillAccounts(first.page);
  await fillReceipt(first.page);
  await first.page.evaluate(async () => {
    const store = await import('./js/store.js');
    await Promise.all([
      store.mutateVault((vault) => {
        vault.accounts['parallel-a'] = { loginId: 'PA', note: 'na', password: '' };
        return vault;
      }),
      store.mutateVault((vault) => {
        vault.accounts['parallel-b'] = { loginId: 'PB', note: 'nb', password: '' };
        return vault;
      })
    ]);
  });
  await goto(first.page, '#/accounts');
  await goto(first.page, '#/profile');
  const reloaded = await (async () => {
    await first.page.reload({ waitUntil: 'networkidle' });
    await goto(first.page, '#/accounts');
    const accountsView = await snapshot(first.page);
    await goto(first.page, '#/profile');
    const profileView = await snapshot(first.page);
    await goto(first.page, '#/receipts');
    await first.page.waitForSelector('text=Don Quijote Test');
    return { ...accountsView, profileText: profileView.profileText, merchant: 'Don Quijote Test' };
  })();
  expectSaved(reloaded, 'reload');
  console.log('reload ok');
} catch (error) {
  console.error(error);
  const text = await first.page.locator('main').innerText().catch(() => '');
  console.error(text.slice(0, 800));
  process.exitCode = process.exitCode || 1;
  try { await first.context.close(); } catch { /* already dead */ }
  process.exit(process.exitCode);
}

execSync('pkill -9 -f "[t]ax-refund-test-persist"', { stdio: 'ignore' });
await new Promise((resolve) => setTimeout(resolve, 400));

const second = await open();
try {
  await goto(second.page, '#/accounts');
  const accountsView = await snapshot(second.page);
  await goto(second.page, '#/profile');
  const profileView = await snapshot(second.page);
  await goto(second.page, '#/receipts');
  await second.page.waitForSelector('text=Don Quijote Test');
  expectSaved({ ...accountsView, profileText: profileView.profileText, merchant: 'Don Quijote Test' }, 'new-process');
  console.log('new-process ok');
  console.log('PASS');
} catch (error) {
  console.error(error);
  const text = await second.page.locator('main').innerText().catch(() => '');
  console.error(text.slice(0, 800));
  process.exitCode = process.exitCode || 1;
} finally {
  await second.context.close();
}
if (process.exitCode) process.exit(process.exitCode);
