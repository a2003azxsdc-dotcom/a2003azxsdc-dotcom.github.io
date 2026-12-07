const bundles = new Map();
let current = 'zh-TW';
let dict = {};
let fallback = {};

export const LANGS = [
  { id: 'zh-TW', label: '繁體中文', html: 'zh-Hant' },
  { id: 'zh-CN', label: '简体中文', html: 'zh-Hans' },
  { id: 'en', label: 'English', html: 'en' },
  { id: 'ja', label: '日本語', html: 'ja' },
  { id: 'ko', label: '한국어', html: 'ko' }
];

async function load(lang) {
  if (bundles.has(lang)) return bundles.get(lang);
  const response = await fetch(`locales/${lang}.json`);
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
  localStorage.setItem('tfc-lang', next);
  document.documentElement.lang = LANGS.find((item) => item.id === next).html;
  return next;
}

export function getLang() {
  return current;
}

export function t(key, vars) {
  let text = dict[key] ?? fallback[key];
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
  const saved = localStorage.getItem('tfc-lang');
  if (saved && LANGS.some((item) => item.id === saved)) return saved;
  const browser = (navigator.language || '').toLowerCase();
  if (browser.startsWith('zh')) return browser.includes('cn') || browser.includes('hans') || browser.endsWith('-sg') ? 'zh-CN' : 'zh-TW';
  if (browser.startsWith('ja')) return 'ja';
  if (browser.startsWith('ko')) return 'ko';
  if (browser.startsWith('en')) return 'en';
  return 'zh-TW';
}
