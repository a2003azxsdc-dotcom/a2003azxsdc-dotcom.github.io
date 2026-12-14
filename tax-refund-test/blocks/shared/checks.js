// 共用規則：「準備出發」清單每一項怎樣算完成。內容區和主動回饋區都看這一份，兩邊才會一致。
import { englishName, profileReady } from '../../js/domain.js?v=tfc-test-2026-12-15-2';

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
  return items;
}
