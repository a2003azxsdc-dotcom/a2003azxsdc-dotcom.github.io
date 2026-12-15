// 區塊登記處：每個區塊把自己的文字和按鈕動作登記在這裡，外框只負責排版。
import { addBundle, t } from './i18n.js?v=tfc-test-2026-12-15-4';
import { esc } from './util.js?v=tfc-test-2026-12-15-4';

const actions = new Map();

export function registerBlock(block) {
  if (block.i18n) addBundle(block.i18n);
  for (const [name, fn] of Object.entries(block.actions || {})) actions.set(name, fn);
  return block;
}

export function blockAction(name) {
  return actions.get(name);
}

// 區塊用的翻譯：帶入的變數會先跳脫，避免把使用者資料當成 HTML。
export function tx(key, vars) {
  const safe = {};
  if (vars) for (const [name, value] of Object.entries(vars)) safe[name] = esc(value);
  return t(key, safe);
}
