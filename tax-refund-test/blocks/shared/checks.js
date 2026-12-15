// 共用規則：「準備出發」清單每一項怎樣算完成。內容區和主動回饋區都看這一份，兩邊才會一致。
import { englishName, profileReady } from '../../js/domain.js?v=tfc-test-2026-12-15-4';
import { getFlag } from '../../js/ui-flags.js?v=tfc-test-2026-12-15-4';

export const VJW_URL = 'https://services.digital.go.jp/visit-japan-web';

export function prepareChecks(vault, platforms = []) {
  const accounts = vault?.accounts || {};
  const items = [
    { id: 'passport', done: profileReady(vault), detail: englishName(vault?.profile) },
    { id: 'vjw', done: Boolean(vault?.vjwAccount) }
  ];
  for (const platform of platforms) {
    const account = accounts[platform.id] || {};
    const login = account.loginId || account.email || '';
    items.push({ id: `platform:${platform.id}`, platform, done: Boolean(login), detail: login });
  }
  // 第 7 項：超級懶人包。按「打開」看過一次就算完成（記在這支手機的介面狀態裡）。
  items.push({ id: 'lazy', done: Boolean(getFlag('lazyPackSeen')) });
  return items;
}
