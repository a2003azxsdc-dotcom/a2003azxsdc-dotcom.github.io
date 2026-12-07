/**
 * Standard JSON-based i18n engine
 * Supported: zh-TW (default), zh-CN, en (fallback), ja, ko
 */

export const SUPPORTED_LANGS = [
  { code: 'zh-TW', label: '繁體中文', short: '繁中' },
  { code: 'zh-CN', label: '简体中文', short: '简中' },
  { code: 'en', label: 'English', short: 'EN' },
  { code: 'ja', label: '日本語', short: '日本語' },
  { code: 'ko', label: '한국어', short: '한국어' }
];

export const DEFAULT_LANG = 'zh-TW';
const FALLBACK_LANG = 'en';

const bundles = new Map();
let currentLang = DEFAULT_LANG;

async function fetchBundle(lang) {
  if (bundles.has(lang)) return bundles.get(lang);
  const resp = await fetch(`./i18n/${lang}.json`);
  if (!resp.ok) {
    throw new Error(`Failed to load i18n bundle: ${lang}`);
  }
  const json = await resp.json();
  bundles.set(lang, json);
  return json;
}

export async function initI18n(initialLang = DEFAULT_LANG) {
  const valid = SUPPORTED_LANGS.some((l) => l.code === initialLang) ? initialLang : DEFAULT_LANG;
  await Promise.all([
    fetchBundle(FALLBACK_LANG),
    fetchBundle(valid)
  ]);
  currentLang = valid;
  document.documentElement.lang = valid;
  return currentLang;
}

export async function setLanguage(lang) {
  const valid = SUPPORTED_LANGS.some((l) => l.code === lang) ? lang : DEFAULT_LANG;
  await fetchBundle(valid);
  currentLang = valid;
  document.documentElement.lang = valid;
  return currentLang;
}

export function getLanguage() {
  return currentLang;
}

function getNested(obj, path) {
  if (!obj) return undefined;
  return path.split('.').reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);
}

export function t(key, params = null) {
  const active = bundles.get(currentLang);
  const fallback = bundles.get(FALLBACK_LANG);
  let val = getNested(active, key);
  if (val === undefined) {
    val = getNested(fallback, key);
  }
  if (val === undefined) {
    return key;
  }
  if (typeof val === 'string' && params) {
    return val.replace(/\{(\w+)\}/g, (_, k) => (params[k] !== undefined ? String(params[k]) : `{${k}}`));
  }
  return val;
}
