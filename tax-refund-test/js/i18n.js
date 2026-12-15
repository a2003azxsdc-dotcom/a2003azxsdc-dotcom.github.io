import { assetUrl } from './util.js?v=tfc-test-2026-12-15-5';

const bundles = new Map();
let current = 'zh-TW';
let dict = {};
let fallback = {};
const extra = new Map();
// 網站編輯台的改字（只在繁中畫面套用，見 js/content.js）。
let overrides = {};

export function setTextOverrides(map) {
  overrides = map || {};
}

// 原本文字表裡的字（不含編輯台的修改），給編輯台比對用。
export function rawText(key) {
  return extra.get(current)?.[key] ?? dict[key] ?? extra.get('en')?.[key] ?? fallback[key] ?? null;
}

// 各區塊自己的文字（blocks/*/i18n.js）在這裡合併，查字時優先用區塊的版本。
export function addBundle(bundle) {
  for (const [lang, entries] of Object.entries(bundle || {})) {
    extra.set(lang, { ...(extra.get(lang) || {}), ...entries });
  }
}

export const LANGS = [
  { id: 'zh-TW', label: '繁體中文', html: 'zh-Hant' },
  { id: 'zh-CN', label: '简体中文', html: 'zh-Hans' },
  { id: 'en', label: 'English', html: 'en' },
  { id: 'ja', label: '日本語', html: 'ja' },
  { id: 'ko', label: '한국어', html: 'ko' }
];

async function load(lang) {
  if (bundles.has(lang)) return bundles.get(lang);
  const response = await fetch(assetUrl(`locales/${lang}.json`), { cache: 'reload' });
  if (!response.ok) throw new Error(`locale ${lang}`);
  const json = await response.json();
  bundles.set(lang, json);
  return json;
}

export async function setLang(lang) {
  const next = LANGS.some((item) => item.id === lang) ? lang : 'en';
  fallback = await load('en');
  dict = next === 'en' ? fallback : await load(next);
  current = next;
  document.documentElement.lang = LANGS.find((item) => item.id === next).html;
  return next;
}

export function getLang() {
  return current;
}

export function t(key, vars) {
  let text = (current === 'zh-TW' && !vars && overrides[key] != null) ? overrides[key] : (extra.get(current)?.[key] ?? dict[key] ?? extra.get('en')?.[key] ?? fallback[key]);
  if (text == null) {
    const bag = globalThis.__missingKeys || (globalThis.__missingKeys = new Set());
    bag.add(key);
    text = fallback[key] ?? key;
  }
  if (vars) {
    for (const [name, value] of Object.entries(vars)) {
      text = text.replaceAll(`{${name}}`, String(value ?? ''));
    }
  }
  return text;
}

export function initialLang() {
  const browser = (navigator.language || '').toLowerCase();
  if (browser.startsWith('zh')) return browser.includes('cn') || browser.includes('hans') || browser.endsWith('-sg') ? 'zh-CN' : 'zh-TW';
  if (browser.startsWith('ja')) return 'ja';
  if (browser.startsWith('ko')) return 'ko';
  if (browser.startsWith('en')) return 'en';
  return 'zh-TW';
}
