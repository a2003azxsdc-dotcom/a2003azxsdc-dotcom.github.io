// 子頁面總表：網址 #/頁面名稱 對應到 pages/ 裡的哪一個檔。
import { getStoreError, hasLegacyVault } from '../js/store.js?v=tfc-test-2026-12-15-1';
import { state } from '../js/state.js?v=tfc-test-2026-12-15-1';
import { tx, vault } from './_parts.js?v=tfc-test-2026-12-15-1';
import * as Profile from './profile.js?v=tfc-test-2026-12-15-1';
import * as Accounts from './accounts.js?v=tfc-test-2026-12-15-1';
import * as Scan from './scan.js?v=tfc-test-2026-12-15-1';
import * as Receipts from './receipts.js?v=tfc-test-2026-12-15-1';
import * as Receipt from './receipt.js?v=tfc-test-2026-12-15-1';
import * as Trip from './trip.js?v=tfc-test-2026-12-15-1';
import * as Airport from './airport.js?v=tfc-test-2026-12-15-1';
import * as Learn from './learn.js?v=tfc-test-2026-12-15-1';
import * as Sources from './sources.js?v=tfc-test-2026-12-15-1';

const PAGES = { profile: Profile, accounts: Accounts, guide: Accounts, scan: Scan, receipts: Receipts, receipt: Receipt, trip: Trip, airport: Airport, learn: Learn, sources: Sources };

export function storeBanner() {
  const err = getStoreError();
  if (err) {
    return `<section class="card callout bad"><h2>${tx('store.errTitle')}</h2><p>${tx(err === 'decrypt' ? 'store.errDecrypt' : 'store.errKey')}</p></section>`;
  }
  if (hasLegacyVault() && !vault()?.profile?.saved) {
    return `<section class="card callout"><h2>${tx('store.legacyTitle')}</h2><p>${tx('store.legacyBody')}</p></section>`;
  }
  return '';
}

export function pageHtml() {
  const { page, arg } = state.route;
  const mod = PAGES[page];
  return mod ? mod.render(arg) : '';
}
