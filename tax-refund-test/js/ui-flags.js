// 介面狀態（看過介紹、上次停在哪一頁…），只存在這支手機，不含個人資料。
const KEY = 'tfc-test-ui';

function readAll() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}') || {};
  } catch {
    return {};
  }
}

export function getFlag(name) {
  return readAll()[name];
}

export function setFlag(name, value) {
  const all = readAll();
  all[name] = value;
  try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* private mode */ }
}
