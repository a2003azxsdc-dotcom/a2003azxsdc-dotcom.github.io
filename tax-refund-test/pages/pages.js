// 子頁面總表：網址 #/頁面名稱 對應到 pages/ 裡的哪一個檔。
import { getStoreError, hasLegacyVault } from '../js/store.js?v=tfc-test-2026-12-15-5';
import { state } from '../js/state.js?v=tfc-test-2026-12-15-5';
import { tx, vault } from './parts.js?v=tfc-test-2026-12-15-5';
import * as Profile from './profile.js?v=tfc-test-2026-12-15-5';
import * as Accounts from './accounts.js?v=tfc-test-2026-12-15-5';
import * as Scan from './scan.js?v=tfc-test-2026-12-15-5';
import * as Receipts from './receipts.js?v=tfc-test-2026-12-15-5';
import * as Receipt from './receipt.js?v=tfc-test-2026-12-15-5';
// 第四批：「這趟行程」頁（trip.js）不再使用，檔案先保留。
import * as Airport from './airport.js?v=tfc-test-2026-12-15-5';
import * as Learn from './learn.js?v=tfc-test-2026-12-15-5';
import * as Sources from './sources.js?v=tfc-test-2026-12-15-5';

const PAGES = { profile: Profile, accounts: Accounts, guide: Accounts, scan: Scan, receipts: Receipts, receipt: Receipt, airport: Airport, learn: Learn, sources: Sources };

export function storeBanner() {
  const err = getStoreError();
  if (err) {
    return `<section class="card callout bad"><h2 data-k="${'store.errTitle'}">${tx('store.errTitle')}</h2><p>${tx(err === 'decrypt' ? 'store.errDecrypt' : 'store.errKey')}</p></section>`;
  }
  if (hasLegacyVault() && !vault()?.profile?.saved) {
    return `<section class="card callout"><h2 data-k="${'store.legacyTitle'}">${tx('store.legacyTitle')}</h2><p data-k="${'store.legacyBody'}">${tx('store.legacyBody')}</p></section>`;
  }
  return '';
}

export function pageHtml() {
  const { page, arg } = state.route;
  const mod = PAGES[page];
  return mod ? mod.render(arg) : '';
}
