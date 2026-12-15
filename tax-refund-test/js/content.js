// 內容覆寫：網站編輯台存下的修改（content/*.json）在這裡套到畫面上。
// 每個可改的文字都有固定代號（畫面上的 data-k，等於文字表的 key），每張可換的圖有 data-img。
// 修改種類：改字（texts）、換圖（images）、刪除（hidden）、在某項後面新增段落或圖片（added）、搬移（moves）。
// 格式規則寫在 編輯台/格式說明.md；只有繁體中文（zh-TW）畫面會套用改字。
import { rawText, setTextOverrides } from './i18n.js?v=tfc-test-2026-12-15-5';

// 在網站編輯台裡打開時，內容由編輯台提供（還沒送出的修改也看得到）。
function editorHost() {
  try { return window.parent !== window ? window.parent.__tfcEditorHost || null : null; } catch { return null; }
}

export const CONTENT_PAGES = ['shared', 'home', 'prepare', 'japan', 'depart', 'panel', 'profile', 'accounts', 'scan', 'receipts', 'receipt', 'airport', 'learn', 'sources'];
export const COLORS = { red: '#c0392b', green: '#1e6b44', blue: '#1d4ed8', orange: '#b45309' };
export const ITEM_SEL = '[data-k],[data-img],[data-ce]';

let docs = {};
let merged = { texts: {}, images: {}, hidden: [], added: [], moves: [] };
let observer = null;
let scheduled = false;
const imageCache = new Map();

export function emptyDoc(page) {
  return { page, rev: 0, texts: {}, images: {}, hidden: [], added: [], moves: [] };
}

function escText(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// 只留粗體、換行、四種預設顏色；其他標籤拿掉、只留文字。輸出不含引號，可安全放進任何地方。
export function cleanHtml(html) {
  const tpl = document.createElement('template');
  tpl.innerHTML = String(html ?? '');
  const walk = (node) => {
    let out = '';
    for (const child of node.childNodes) {
      if (child.nodeType === 3) { out += escText(child.textContent); continue; }
      if (child.nodeType !== 1) continue;
      const tag = child.tagName;
      if (tag === 'BR') { out += '<br>'; continue; }
      const inner = walk(child);
      if (tag === 'B' || tag === 'STRONG') { out += inner ? '<b>' + inner + '</b>' : ''; continue; }
      let color = '';
      if (tag === 'SPAN') color = [...child.classList].map((c) => c.replace(/^tc-/, '')).find((c) => COLORS[c]) || '';
      if (tag === 'FONT' || (tag === 'SPAN' && !color)) {
        const raw = (child.getAttribute('color') || child.style?.color || '').toLowerCase().replace(/\s/g, '');
        color = Object.keys(COLORS).find((k) => sameColor(raw, COLORS[k])) || '';
      }
      if (color && inner) { out += '<span class=tc-' + color + '>' + inner + '</span>'; continue; }
      if (tag === 'DIV' || tag === 'P') { out += (out && !out.endsWith('<br>') ? '<br>' : '') + inner; continue; }
      out += inner;
    }
    return out;
  };
  return walk(tpl.content).replace(/(<br>)+$/, '').trim();
}

function sameColor(raw, hex) {
  if (!raw) return false;
  if (raw === hex) return true;
  const m = raw.match(/^rgb\((\d+),(\d+),(\d+)\)$/);
  if (!m) return false;
  const h = '#' + m.slice(1, 4).map((n) => Number(n).toString(16).padStart(2, '0')).join('');
  return h === hex;
}

export function plainText(html) {
  const tpl = document.createElement('template');
  tpl.innerHTML = String(html ?? '').replace(/<br\s*\/?>/gi, ' ');
  return tpl.content.textContent;
}

function mergeDocs() {
  const m = { texts: {}, images: {}, hidden: [], added: [], moves: [] };
  for (const page of CONTENT_PAGES) {
    const d = docs[page];
    if (!d) continue;
    Object.assign(m.texts, d.texts || {});
    Object.assign(m.images, d.images || {});
    m.hidden.push(...(d.hidden || []));
    m.added.push(...(d.added || []));
    m.moves.push(...(d.moves || []));
  }
  merged = m;
  const plain = {};
  for (const [k, v] of Object.entries(m.texts)) plain[k] = escText(plainText(cleanHtml(v)));
  setTextOverrides(plain);
}

export async function loadContent() {
  const host = editorHost();
  if (host) { setDocs(host.docs()); return; }
  const list = await Promise.all(CONTENT_PAGES.map((page) => fetch('content/' + page + '.json', { cache: 'no-store' })
    .then((res) => (res.ok ? res.json() : null)).catch(() => null)));
  const next = {};
  CONTENT_PAGES.forEach((page, i) => { if (list[i]) next[page] = list[i]; });
  setDocs(next);
}

export function setDocs(next) {
  docs = next || {};
  mergeDocs();
  startObserver();
}

export function getDocs() {
  return docs;
}

function hasAny() {
  return Object.keys(merged.texts).length || Object.keys(merged.images).length || merged.hidden.length || merged.added.length || merged.moves.length;
}

export function findItem(id) {
  if (!id) return null;
  const q = CSS.escape(id);
  return document.querySelector('[data-ce="' + q + '"]') || document.querySelector('[data-k="' + q + '"]:not([data-ce])') || document.querySelector('[data-img="' + q + '"]');
}

function isStop(el) {
  return !el || el === document.body || el.id === 'overlay' || (el.id || '').startsWith('slot-') || el.hasAttribute('data-block') || el.classList.contains('sheet');
}

function countItems(el) {
  return el.querySelectorAll(ITEM_SEL).length + (el.matches(ITEM_SEL) ? 1 : 0);
}

// 一個項目「自己的外框」：往外找，只要外層只包著它自己（例如步驟標題連同前面的數字），就把外層一起算進來。
export function ownBox(el) {
  if (!el) return null;
  if (el.hasAttribute('data-ce')) return el;
  if (el.tagName === 'IMG') {
    const fig = el.closest('figure');
    return fig && countItems(fig) <= 2 && !fig.querySelector('figure') ? fig : el;
  }
  let box = el;
  while (!isStop(box.parentElement)) {
    const p = box.parentElement;
    const cs = getComputedStyle(p);
    const rowish = cs.display.startsWith('inline') || (cs.display.includes('flex') && !cs.flexDirection.startsWith('column'));
    if (!rowish || countItems(p) !== 1) break;
    box = p;
  }
  return box;
}

// 新項目要放在哪個元素後面：該項目的外框；如果外框是行內元素，就往外找到整段。
export function insertBox(el) {
  let box = ownBox(el);
  while (box && !isStop(box.parentElement) && getComputedStyle(box).display.startsWith('inline')) box = box.parentElement;
  return box;
}

export function imageUrl(path) {
  const pending = editorHost()?.pendingImage(path);
  if (pending) return Promise.resolve(pending);
  if (!imageCache.has(path)) {
    imageCache.set(path, fetch(path, { cache: 'no-store' }).then((res) => (res.ok ? res.text() : ''))
      .then((text) => (text ? 'data:image/webp;base64,' + text.trim() : '')).catch(() => ''));
  }
  return imageCache.get(path);
}

function setImage(img, path) {
  img.dataset.ceSrc = path;
  if (img.dataset.src !== undefined) img.dataset.src = path;
  imageUrl(path).then((url) => { if (url && img.getAttribute('src') !== url) img.src = url; });
}

function makeAdded(item, anchorBox) {
  let node;
  if (item.type === 'img') {
    node = document.createElement('figure');
    node.className = 'ce-fig';
    node.innerHTML = '<img alt="" decoding="async"><figcaption></figcaption>';
    const img = node.querySelector('img');
    img.dataset.img = item.id;
    const cap = node.querySelector('figcaption');
    cap.dataset.k = item.id + '.cap';
    cap.dataset.ceCap = item.id;
    cap.innerHTML = cleanHtml(item.caption || '');
    if (item.src) setImage(img, item.src);
  } else {
    const li = anchorBox.tagName === 'LI';
    node = document.createElement(li ? 'li' : 'p');
    const same = anchorBox.tagName === node.tagName;
    node.className = ((same ? anchorBox.className : '') + ' ce-p').trim();
    node.dataset.k = item.id;
    node.innerHTML = cleanHtml(item.html || '');
  }
  node.dataset.ce = item.id;
  return node;
}

export function applyContent() {
  if (!hasAny()) return;
  observer?.disconnect();
  try {
    for (const item of merged.added) {
      if (document.querySelector('[data-ce="' + CSS.escape(item.id) + '"]')) continue;
      const anchor = findItem(item.after);
      if (!anchor) continue;
      let box = insertBox(anchor);
      if (item.type === 'img' && box.tagName === 'LI') box = box.parentElement;
      box.after(makeAdded(item, box));
    }
    for (const el of document.querySelectorAll('[data-k]:not([data-kv]):not([data-ce]):not([data-ce-cap]):not([contenteditable])')) {
      const v = merged.texts[el.dataset.k];
      if (v == null) continue;
      const html = cleanHtml(v);
      if (el.innerHTML !== html) el.innerHTML = html;
    }
    for (const img of document.querySelectorAll('img[data-img]')) {
      const path = merged.images[img.dataset.img];
      if (path && img.dataset.ceSrc !== path) setImage(img, path);
    }
    for (const mv of merged.moves) {
      const el = findItem(mv.id);
      const target = findItem(mv.after || mv.before);
      if (!el || !target) continue;
      const box = ownBox(el);
      const tbox = mv.after ? insertBox(target) : ownBox(target);
      if (box === tbox || box.contains(tbox) || tbox.contains(box)) continue;
      if (mv.after) { if (tbox.nextElementSibling !== box) tbox.after(box); }
      else if (tbox.previousElementSibling !== box) tbox.before(box);
    }
    for (const id of merged.hidden) {
      const el = findItem(id);
      if (el) ownBox(el).remove();
    }
  } finally {
    observer?.observe(document.body, { childList: true, subtree: true });
  }
}

function startObserver() {
  if (observer || (!hasAny() && !editorHost())) { applyContent(); return; }
  observer = new MutationObserver(() => {
    if (scheduled) return;
    scheduled = true;
    queueMicrotask(() => { scheduled = false; applyContent(); });
  });
  observer.observe(document.body, { childList: true, subtree: true });
  applyContent();
}

globalThis.__tfcContent = { rawText, setDocs, getDocs, applyContent, cleanHtml, plainText, ownBox, insertBox, findItem, imageUrl, emptyDoc, CONTENT_PAGES, COLORS, ITEM_SEL };
