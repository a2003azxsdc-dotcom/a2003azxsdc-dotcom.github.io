// 網站編輯台：在手機畫面上直接改字、換圖、插入、拖曳、刪除；草稿和版本存在這台電腦的瀏覽器；送出時交給自動程序更新測試站。
// 內容格式見 ./格式說明.md；網站怎麼套用修改見 ../js/content.js。
const HOOK_DEFAULT = 'https://api2.cursor.sh/automations/webhook/935516a1-ea4c-5b40-8388-5589a3fcf645';
const LS_KEY = 'tfc-editor-key';
const LS_DRAFT = 'tfc-editor-draft';
const LS_VERS = 'tfc-editor-versions';
const MAX_SIDE = 1200;
const MAX_BYTES = 250 * 1024;
const SHARED_SEL = '[data-block=header],[data-block=tabs],[data-block=toolbar]';
const COLOR_NAMES = { red: '紅', green: '綠', blue: '藍', orange: '橘' };

const PAGES = [
  { id: 'home', name: '首頁', hash: '#/intro', em: '🏠', g: '主要頁面' },
  { id: 'prepare', name: '準備出發', hash: '#/prepare', em: '🧳', g: '主要頁面' },
  { id: 'japan', name: '人在日本', hash: '#/japan', em: '🛍️', g: '主要頁面' },
  { id: 'depart', name: '我要出境', hash: '#/depart', em: '✈️', g: '主要頁面' },
  { id: 'panel', name: '資料面板', hash: '#/prepare', em: '🗂️', g: '彈出面板', panel: true },
  { id: 'profile', name: '護照資料', hash: '#/profile', em: '🛂', g: '其他頁面' },
  { id: 'accounts', name: '平台帳號', hash: '#/accounts', em: '🔑', g: '其他頁面' },
  { id: 'scan', name: '掃描收據', hash: '#/scan', em: '📷', g: '其他頁面' },
  { id: 'receipts', name: '收據清單', hash: '#/receipts', em: '🧾', g: '其他頁面' },
  { id: 'airport', name: '離境當天', hash: '#/airport', em: '🛫', g: '其他頁面' },
  { id: 'learn', name: '教學說明', hash: '#/learn', em: '📖', g: '其他頁面' },
  { id: 'sources', name: '資料來源', hash: '#/sources', em: '📚', g: '其他頁面' },
  { id: 'receipt', name: '單張收據', em: '🧾', g: '其他頁面', off: '要先有收據才看得到' }
];
const ALL_DOCS = ['shared'].concat(PAGES.map((p) => p.id));
const PAGE_NAME = { shared: '全站共用（頁首、分頁、底部工具列）' };
PAGES.forEach((p) => { PAGE_NAME[p.id] = p.name; });

const $ = (s) => document.querySelector(s);
const frame = $('#frame');
const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const HOOK = (local && new URLSearchParams(location.search).get('hook')) || HOOK_DEFAULT;

let base = {};
let docs = {};
let pending = {};
let undoStack = [];
let redoStack = [];
let cur = PAGES.find((p) => p.id === (new URLSearchParams(location.search).get('page') || 'depart')) || PAGES[3];
let mode = 'edit';
let versionName = '';
let win = null;
let doc = null;
let C = null;
let layer = null;
let hoverEl = null;
let selImg = null;
let editing = null;
let editBefore = '';
let drag = null;
let fileAction = null;

window.__tfcEditorHost = { docs: () => JSON.parse(JSON.stringify(docs)), pendingImage: (path) => pending[path] || null };

const clone = (o) => JSON.parse(JSON.stringify(o));
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
const short = (s, n) => { s = String(s || ''); n = n || 28; return s.length > n ? s.slice(0, n) + '…' : s; };
function emptyDoc(page) { return { page: page, rev: 0, texts: {}, images: {}, hidden: [], added: [], moves: [] }; }
function rid() { return Math.random().toString(36).slice(2, 8); }
function toast(msg, ms) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, ms || 3200); }

/* ---------- 啟動 ---------- */
async function boot() {
  const list = await Promise.all(ALL_DOCS.map((p) => fetch('../content/' + p + '.json', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).catch(() => null)));
  ALL_DOCS.forEach((p, i) => { base[p] = normalize(list[i], p); });
  docs = clone(base);
  restoreDraft();
  buildSide();
  refreshUI();
  frame.src = '../index.html' + cur.hash;
}

function normalize(d, page) {
  const e = emptyDoc(page);
  if (!d || typeof d !== 'object') return e;
  return { page: page, rev: Number(d.rev) || 0, texts: d.texts || {}, images: d.images || {}, hidden: d.hidden || [], added: d.added || [], moves: d.moves || [] };
}

function restoreDraft() {
  let d = null;
  try { d = JSON.parse(localStorage.getItem(LS_DRAFT) || 'null'); } catch (_) { d = null; }
  if (!d || !d.docs) return;
  docs = {};
  ALL_DOCS.forEach((p) => { docs[p] = normalize(d.docs[p] || base[p], p); docs[p].rev = base[p].rev; });
  pending = d.pending || {};
  versionName = d.versionName || '';
  const stale = ALL_DOCS.some((p) => d.baseRevs && (d.baseRevs[p] || 0) !== base[p].rev);
  if (countChanges()) {
    setTimeout(() => toast(stale ? '接回上次的草稿。注意：測試站在那之後有更新過，送出前請再看一次。' : '已接回上次還沒送出的草稿。', 5000), 800);
  }
}

function saveDraft() {
  const baseRevs = {};
  ALL_DOCS.forEach((p) => { baseRevs[p] = base[p].rev; });
  const used = usedImages(docs);
  const keep = {};
  used.forEach((p) => { if (pending[p]) keep[p] = pending[p]; });
  try {
    localStorage.setItem(LS_DRAFT, JSON.stringify({ docs: docs, pending: keep, versionName: versionName, baseRevs: baseRevs, savedAt: new Date().toISOString() }));
    $('#draftline').textContent = '💾 草稿已自動存在這台電腦（' + new Date().toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit' }) + '）' + (versionName ? '・版本「' + versionName + '」' : '');
  } catch (e) {
    $('#draftline').textContent = '⚠️ 這台電腦的瀏覽器空間滿了，草稿沒存到。請先送出，或刪掉舊版本。';
  }
}

function usedImages(d) {
  const set = new Set();
  ALL_DOCS.forEach((p) => {
    Object.values(d[p].images || {}).forEach((v) => set.add(v));
    (d[p].added || []).forEach((a) => { if (a.type === 'img' && a.src) set.add(a.src); });
  });
  return set;
}

/* ---------- 左邊頁面清單 ---------- */
function buildSide() {
  let h = '';
  let g = '';
  PAGES.forEach((p) => {
    if (p.g !== g) { g = p.g; h += '<h4>' + g + '</h4>'; }
    h += '<button class="pg' + (p === cur ? ' on' : '') + (p.off ? ' off' : '') + '" data-id="' + p.id + '"' + (p.off ? ' title="' + p.off + '"' : '') + '><span class="em">' + p.em + '</span>' + p.name + '<span class="dot" id="dot-' + p.id + '"></span></button>';
  });
  h += '<div class="note">💻 用電腦最好改。手機也打得開，改字可以，但拖曳和插圖片會很吃力。</div>';
  $('#side').innerHTML = h;
  $('#side').onclick = (e) => { const b = e.target.closest('.pg'); if (!b) return; const p = PAGES.find((x) => x.id === b.dataset.id); if (p && !p.off) openPage(p); };
}

async function openPage(p) {
  commitEdit();
  clearSel();
  cur = p;
  refreshUI();
  if (!win) return;
  if (win.location.hash === p.hash) win.__tfcRedraw && win.__tfcRedraw();
  else win.location.hash = p.hash;
  if (p.panel) { await wait(600); openPanel(); }
}
function wait(ms) { return new Promise((r) => setTimeout(r, ms)); }
function openPanel() {
  const b = doc && doc.querySelector('[data-action=open-data-panel]');
  if (!b) return;
  const was = mode;
  mode = 'raw';
  b.click();
  mode = was;
}

/* ---------- 網站畫面 ---------- */
const LAYER_CSS = [
  'html.ed-on [data-k]:not([data-kv]):hover{cursor:text}',
  '.ed-hover{outline:2px dashed #3b82f6 !important;outline-offset:3px;background-image:linear-gradient(rgba(59,130,246,.07),rgba(59,130,246,.07))}',
  'img.ed-hover{outline-offset:-2px;cursor:pointer !important}',
  '.ed-lock{outline:2px dashed #9ca3af !important;outline-offset:3px;cursor:not-allowed !important}',
  '.ed-editing{outline:3px solid #2563eb !important;outline-offset:3px;background:#fff !important;cursor:text !important;border-radius:4px}',
  '.ed-sel{outline:4px solid #2563eb !important;outline-offset:-2px}',
  '.ed-dragging{opacity:.35}',
  'html.ed-on .ce-p:empty::before{content:"在這裡輸入新段落…";color:#9aa7a0}',
  'html.ed-on .ce-fig figcaption:empty{display:block;min-height:1.4em}',
  'html.ed-on .ce-fig figcaption:empty::before{content:"圖說（可以不填）";color:#aab}',
  '#ed-layer{position:fixed;inset:0;pointer-events:none;z-index:2147483000;font:14px/1.3 -apple-system,"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif}',
  'html:not(.ed-on) #ed-layer{display:none}',
  '#ed-layer>div{position:fixed;display:none;pointer-events:auto}',
  '#ed-layer .lab{background:#2563eb;color:#fff;border-radius:6px;padding:2px 8px;font-size:12px;font-weight:600;pointer-events:none;white-space:nowrap}',
  '#ed-layer .lab.shared{background:#b45309}#ed-layer .lab.lock{background:#6b7280}',
  '#ed-layer button{border:0;background:none;border-radius:99px;padding:6px 11px;font:600 13px/1.2 inherit;font-family:inherit;color:#1d4ed8;cursor:pointer;white-space:nowrap}',
  '#ed-layer button:hover{background:#dbeafe}',
  '#ed-layer .ins{align-items:center;height:30px;white-space:nowrap}',
  '#ed-layer .ins .plus{width:30px;height:30px;border-radius:99px;background:#2563eb;color:#fff;display:grid;place-items:center;font-size:21px;font-weight:700;box-shadow:0 2px 8px rgba(0,0,0,.3);cursor:pointer;flex:none}',
  '#ed-layer .ins .more{display:none;background:#fff;border:1.5px solid #2563eb;border-radius:99px;padding:2px;margin-right:4px;box-shadow:0 3px 12px rgba(0,0,0,.18);gap:2px}',
  '#ed-layer .ins:hover .more{display:flex}',
  '#ed-layer .del,#ed-layer .grip{width:30px;height:30px;border-radius:99px;background:#fff;border:1.5px solid #cbd5e1;box-shadow:0 2px 8px rgba(0,0,0,.2);display:grid;place-items:center;font-size:15px;cursor:pointer;padding:0;color:#334155}',
  '#ed-layer .del:hover{background:#fee2e2;border-color:#ef4444}',
  '#ed-layer .grip{cursor:grab;font-size:17px;touch-action:none}#ed-layer .grip:active{cursor:grabbing}',
  '#ed-layer .bar{background:#1f2937;border-radius:12px;padding:5px;gap:4px;box-shadow:0 6px 20px rgba(0,0,0,.35)}',
  '#ed-layer .bar button{color:#fff;font-size:15px;padding:9px 14px}#ed-layer .bar button:hover{background:#374151}#ed-layer .bar button.dng{color:#fca5a5}',
  '#ed-layer .fmt{background:#1f2937;color:#fff;border-radius:12px;padding:4px;align-items:center;gap:2px;box-shadow:0 5px 16px rgba(0,0,0,.3);white-space:nowrap}',
  '#ed-layer .fmt button{color:#fff;padding:6px 9px;font-size:13px}#ed-layer .fmt button:hover{background:#374151}',
  '#ed-layer .fmt .sw{width:20px;height:20px;padding:0;border-radius:99px;border:2px solid #fff;margin:0 2px}',
  '#ed-layer .fmt .sep{width:1px;height:20px;background:#4b5563;margin:0 3px}',
  '#ed-layer .fmt .ok{background:#2f7a52}#ed-layer .fmt .dng{color:#fca5a5}',
  '#ed-layer .line{height:4px;background:#2563eb;border-radius:4px;box-shadow:0 0 0 2px #fff;pointer-events:none}',
  '#ed-layer .ghost{background:#2563eb;color:#fff;border-radius:8px;padding:4px 10px;font-size:13px;pointer-events:none;opacity:.92;max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
].join('\n');

frame.addEventListener('load', () => {
  win = frame.contentWindow;
  doc = win.document;
  const st = doc.createElement('style');
  st.textContent = LAYER_CSS;
  doc.head.appendChild(st);
  layer = doc.createElement('div');
  layer.id = 'ed-layer';
  layer.innerHTML = '<div class="lab"></div>'
    + '<div class="ins"><span class="more"><button data-a="p">＋ 插入段落</button><button data-a="img">＋ 插入圖片</button></span><span class="plus" title="在下面插入">＋</span></div>'
    + '<button class="del" data-a="delitem" title="刪除這一項">🗑</button>'
    + '<div class="grip" title="按住拖曳，換位置">⠿</div>'
    + '<div class="bar"><button data-a="swap">🖼 換圖片</button><button class="dng" data-a="delimg">🗑 刪除</button></div>'
    + '<div class="fmt"><button data-a="bold" title="粗體"><b>B</b> 粗體</button><button data-a="br" title="換行（也可以按 Shift+Enter）">↵ 換行</button><span class="sep"></span>'
    + Object.keys(COLOR_NAMES).map((c) => '<button class="sw" data-a="color" data-c="' + c + '" title="' + COLOR_NAMES[c] + '色" style="background:' + colorHex(c) + '"></button>').join('')
    + '<button data-a="nocolor" title="恢復原本顏色">A 原色</button><span class="sep"></span><button class="dng" data-a="deltext">🗑</button><button class="ok" data-a="done">✓ 完成</button></div>'
    + '<div class="line"></div><div class="ghost"></div>';
  doc.body.appendChild(layer);
  // 「刪除」按鈕原本是 button，不在 div 選擇器裡，補上定位
  layer.querySelector('.del').style.position = 'fixed';
  layer.querySelector('.del').style.display = 'none';
  layer.querySelector('.del').style.pointerEvents = 'auto';
  layer.addEventListener('mousedown', (e) => { if (!e.target.closest('.grip')) e.preventDefault(); });
  layer.addEventListener('click', onLayerClick);
  layer.querySelector('.grip').addEventListener('pointerdown', startDrag);
  doc.addEventListener('mousemove', onMove, true);
  doc.addEventListener('click', onClick, true);
  doc.addEventListener('submit', (e) => { if (mode === 'edit') e.preventDefault(); }, true);
  doc.addEventListener('change', (e) => { if (mode === 'edit') e.stopPropagation(); }, true);
  doc.addEventListener('keydown', onKey, true);
  doc.addEventListener('paste', onPaste, true);
  doc.addEventListener('input', () => { if (editing) positionFmt(); }, true);
  win.addEventListener('scroll', () => { hideHover(); positionSel(); if (editing) positionFmt(); }, true);
  win.addEventListener('hashchange', () => {
    const h = win.location.hash;
    if (cur.panel && h === cur.hash) return;
    const p = PAGES.find((x) => x.hash === h && !x.panel);
    if (p && p !== cur) { cur = p; refreshUI(); }
  });
  C = win.__tfcContent || null;
  setMode(mode);
  if (cur.panel) setTimeout(openPanel, 700);
});
function colorHex(c) { return { red: '#c0392b', green: '#1e6b44', blue: '#1d4ed8', orange: '#b45309' }[c]; }

/* ---------- 判斷能改什麼 ---------- */
function rawHtml(key) { const v = C && C.rawText(key); return v == null ? null : String(v); }
function simpleOriginal(key) {
  const v = rawHtml(key);
  if (v == null) return true;
  return !/<(?!\/?(b|strong|br)\b)[a-z]/i.test(v);
}
function isShared(el) { return !!el.closest(SHARED_SEL); }
function itemOf(t) {
  if (!t || t.nodeType !== 1 || t.closest('#ed-layer')) return null;
  const el = t.closest('[data-ce-cap],[data-ce]:not(figure),[data-k]');
  if (!el || el.closest('#ed-layer')) return null;
  return el;
}
function imgAt(x, y) {
  return doc.elementsFromPoint(x, y).find((e) => e.tagName === 'IMG' && e.dataset.img && !e.closest('#ed-layer')) || null;
}
function itemId(el) {
  if (el.tagName === 'IMG') return el.dataset.img;
  if (el.dataset.ceCap) return el.dataset.ceCap;
  return el.dataset.ce || el.dataset.k;
}
function editable(el) {
  if (el.tagName === 'IMG') return true;
  if (el.dataset.kv) return false;
  if (el.dataset.ce || el.dataset.ceCap) return true;
  return simpleOriginal(el.dataset.k);
}
function kindOf(el) {
  if (el.tagName === 'IMG') return '圖片';
  if (el.dataset.ceCap) return '圖說';
  const t = el.tagName;
  if (/^H[1-3]$/.test(t)) return '標題';
  if (/^H[4-6]$/.test(t)) return '小標題';
  if (t === 'P') return el.dataset.ce ? '新段落' : '內文';
  if (t === 'LI') return '清單項目';
  if (t === 'FIGCAPTION') return '圖說';
  if (t === 'A' || t === 'BUTTON') return '按鈕文字';
  if (t === 'SUMMARY') return '展開標題';
  return '文字';
}
function docOf(id) {
  for (const p of ALL_DOCS) if ((docs[p].added || []).some((a) => a.id === id)) return p;
  return null;
}
function pageFor(el) { return isShared(el) ? 'shared' : cur.id; }

/* ---------- 滑鼠 ---------- */
function L(sel) { return layer.querySelector(sel); }
function hideHover() {
  if (hoverEl) hoverEl.classList.remove('ed-hover', 'ed-lock');
  hoverEl = null;
  if (!layer) return;
  ['.lab', '.ins', '.del', '.grip'].forEach((s) => { L(s).style.display = 'none'; });
}
function place(node, x, y) { node.style.display = 'flex'; node.style.left = x + 'px'; node.style.top = y + 'px'; node.style.right = 'auto'; }
function onMove(e) {
  if (mode !== 'edit' || drag) return;
  if (e.target.closest && e.target.closest('#ed-layer')) return;
  if (editing && editing.contains(e.target)) return;
  const el = imgAt(e.clientX, e.clientY) || itemOf(e.target);
  if (el === hoverEl) return;
  hideHover();
  if (!el || el === editing) return;
  hoverEl = el;
  const ok = editable(el);
  el.classList.add(ok ? 'ed-hover' : 'ed-lock');
  const r = el.getBoundingClientRect();
  const lab = L('.lab');
  lab.textContent = ok ? kindOf(el) + (isShared(el) ? '（全站共用）' : '') : '這段有特殊格式或會自動變動，請請窗口改';
  lab.className = 'lab' + (ok ? (isShared(el) ? ' shared' : '') : ' lock');
  place(lab, Math.max(4, r.left), Math.max(2, r.top - 22));
  if (!ok || isShared(el)) return;
  const box = C.ownBox(el.tagName === 'IMG' ? el : (el.dataset.ceCap ? el.closest('figure') : el)) || el;
  const br = box.getBoundingClientRect();
  const W = win.innerWidth;
  const ins = L('.ins');
  ins.style.display = 'flex';
  ins.style.left = 'auto';
  ins.style.right = Math.max(6, W - br.right + 6) + 'px';
  ins.style.top = Math.min(br.bottom - 15, win.innerHeight - 36) + 'px';
  const del = L('.del');
  del.style.display = 'grid';
  del.style.left = Math.min(W - 36, br.right - 18) + 'px';
  del.style.top = Math.max(4, br.top - 14) + 'px';
  const grip = L('.grip');
  grip.style.display = 'grid';
  grip.style.left = Math.max(2, br.left - 16) + 'px';
  grip.style.top = Math.max(4, br.top + Math.min(br.height / 2, 30) - 15) + 'px';
}
function onClick(e) {
  if (mode !== 'edit') return;
  if (e.target.closest && e.target.closest('#ed-layer')) return;
  e.preventDefault();
  e.stopPropagation();
  if (editing && editing.contains(e.target)) return;
  const im = imgAt(e.clientX, e.clientY);
  if (im) { commitEdit(); selectImg(im); return; }
  clearSel();
  const el = itemOf(e.target);
  if (el && editable(el) && el.tagName !== 'IMG') { startEdit(el, e.clientX, e.clientY); return; }
  commitEdit();
}
function onKey(e) {
  if (mode !== 'edit') return;
  if (editing && editing.contains(e.target)) {
    if (e.key === 'Enter' && e.shiftKey) { e.preventDefault(); doc.execCommand('insertLineBreak'); }
    else if (e.key === 'Enter') { e.preventDefault(); commitEdit(); }
    else if (e.key === 'Escape') { e.preventDefault(); editing.innerHTML = editBefore; const x = editing; editing = null; endEditUI(x); }
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') { e.preventDefault(); doc.execCommand('bold'); }
    e.stopPropagation();
    return;
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? doRedo() : doUndo(); return; }
  if (e.key === 'Enter' || e.key === ' ') e.preventDefault();
}
function onPaste(e) {
  if (mode !== 'edit' || !editing) return;
  e.preventDefault();
  const t = (e.clipboardData || win.clipboardData).getData('text/plain').replace(/\r/g, '');
  doc.execCommand('insertText', false, t);
}

/* ---------- 改文字 ---------- */
function startEdit(el, x, y) {
  commitEdit();
  editing = el;
  el.classList.remove('ed-hover');
  el.classList.add('ed-editing');
  editBefore = el.innerHTML;
  el.setAttribute('contenteditable', 'true');
  el.spellcheck = false;
  el.focus();
  try {
    const r = x != null && doc.caretRangeFromPoint ? doc.caretRangeFromPoint(x, y) : null;
    const s = win.getSelection();
    if (r && el.contains(r.startContainer)) { s.removeAllRanges(); s.addRange(r); }
    else { const rr = doc.createRange(); rr.selectNodeContents(el); rr.collapse(false); s.removeAllRanges(); s.addRange(rr); }
  } catch (_) { /* 忽略 */ }
  hideHover();
  positionFmt();
  el.addEventListener('blur', onBlur);
}
function positionFmt() {
  if (!editing) return;
  const fmt = L('.fmt');
  const rc = editing.getBoundingClientRect();
  fmt.style.display = 'flex';
  const w = fmt.offsetWidth || 360;
  fmt.style.left = Math.min(Math.max(4, rc.left), win.innerWidth - w - 4) + 'px';
  fmt.style.top = (rc.top > 50 ? rc.top - 46 : rc.bottom + 8) + 'px';
}
function onBlur() { setTimeout(() => { if (editing && doc.activeElement !== editing) commitEdit(); }, 0); }
function endEditUI(el) {
  el.removeAttribute('contenteditable');
  el.classList.remove('ed-editing');
  el.removeEventListener('blur', onBlur);
  L('.fmt').style.display = 'none';
}
function commitEdit() {
  if (!editing) return;
  const el = editing;
  editing = null;
  const html = C.cleanHtml(el.innerHTML);
  endEditUI(el);
  const before = C.cleanHtml(editBefore);
  if (html === before && !(el.dataset.ce && !html)) return;
  if (el.dataset.ceCap) {
    const id = el.dataset.ceCap;
    change(() => { const a = findAdded(id); if (a) a.caption = html; });
    return;
  }
  if (el.dataset.ce) {
    const id = el.dataset.ce;
    change(() => {
      const p = docOf(id);
      if (!p) return;
      if (!html) docs[p].added = docs[p].added.filter((a) => a.id !== id);
      else findAdded(id).html = html;
    });
    return;
  }
  const key = el.dataset.k;
  const page = pageFor(el);
  const orig = C.cleanHtml(rawHtml(key) || '');
  change(() => {
    ALL_DOCS.forEach((p) => { delete docs[p].texts[key]; });
    if (html !== orig) docs[page].texts[key] = html;
  });
}
function findAdded(id) {
  for (const p of ALL_DOCS) { const a = docs[p].added.find((x) => x.id === id); if (a) return a; }
  return null;
}

/* ---------- 改一次就存一次（可以復原） ---------- */
function snapshot() { return JSON.stringify(docs); }
function change(fn, keepEditing) {
  undoStack.push(snapshot());
  if (undoStack.length > 200) undoStack.shift();
  redoStack = [];
  fn();
  afterChange(keepEditing);
}
function afterChange() {
  render();
  saveDraft();
  refreshUI();
}
function render() {
  if (!C || !win) return;
  C.setDocs(clone(docs));
  if (win.__tfcRedraw) win.__tfcRedraw();
  if (cur.panel) setTimeout(openPanel, 60);
}
function doUndo() { commitEdit(); if (!undoStack.length) return; redoStack.push(snapshot()); docs = JSON.parse(undoStack.pop()); clearSel(); afterChange(); toast('已復原上一步'); }
function doRedo() { commitEdit(); if (!redoStack.length) return; undoStack.push(snapshot()); docs = JSON.parse(redoStack.pop()); clearSel(); afterChange(); toast('已重做'); }
$('#undo').onclick = doUndo;
$('#redo').onclick = doRedo;

/* ---------- 刪除、插入、搬移 ---------- */
function deleteItem(el) {
  const id = itemId(el);
  if (!id) return;
  const addedId = el.tagName === 'IMG' ? (findAdded(id) ? id : null) : (el.dataset.ce || el.dataset.ceCap || null);
  const page = pageFor(el);
  change(() => {
    if (addedId) { const p = docOf(addedId); if (p) docs[p].added = docs[p].added.filter((a) => a.id !== addedId); }
    else if (docs[page].hidden.indexOf(id) < 0) docs[page].hidden.push(id);
  });
  hideHover();
  toast('已刪除。按「復原」可以拿回來。');
}
function anchorId(el) {
  if (el.dataset.ceCap) return el.dataset.ceCap;
  return itemId(el);
}
function insertParagraph(el) {
  commitEdit();
  const after = anchorId(el);
  const id = 'n-' + cur.id + '-' + rid();
  change(() => { docs[cur.id].added.push({ id: id, type: 'p', html: '', after: after }); });
  hideHover();
  setTimeout(() => {
    const p = doc.querySelector('[data-ce="' + id + '"]');
    if (p) { p.scrollIntoView({ block: 'center' }); startEdit(p); }
  }, 120);
}
function insertImage(el, path) {
  const after = anchorId(el);
  const id = 'n-' + cur.id + '-' + rid();
  change(() => { docs[cur.id].added.push({ id: id, type: 'img', src: path, caption: '', after: after }); });
  toast('已插入圖片。點圖片下方可以寫圖說。');
}
function replaceImage(img, path) {
  const id = img.dataset.img;
  const page = pageFor(img);
  change(() => {
    const a = findAdded(id);
    if (a) a.src = path;
    else docs[page].images[id] = path;
  });
  toast('已換圖片。');
}
function moveItem(el, targetEl, where) {
  const id = anchorId(el);
  const tid = anchorId(targetEl);
  if (!id || !tid || id === tid) return;
  const page = pageFor(el);
  change(() => {
    const mv = { id: id };
    mv[where] = tid;
    docs[page].moves = docs[page].moves.filter((m) => m.id !== id);
    docs[page].moves.push(mv);
  });
  toast('已搬移。');
}

/* ---------- 拖曳 ---------- */
function startDrag(e) {
  if (!hoverEl) return;
  e.preventDefault();
  const el = hoverEl;
  const box = C.ownBox(el.tagName === 'IMG' ? el : (el.dataset.ceCap ? el.closest('figure') : el));
  drag = { el: el, box: box, target: null, where: null };
  box.classList.add('ed-dragging');
  const grip = L('.grip');
  grip.setPointerCapture(e.pointerId);
  grip.onpointermove = (ev) => dragMove(ev);
  grip.onpointerup = (ev) => dragEnd(ev);
  const g = L('.ghost');
  g.textContent = '⠿ ' + short(el.tagName === 'IMG' ? '圖片' : el.textContent, 18);
  place(g, e.clientX + 12, e.clientY + 8);
  ['.lab', '.ins', '.del'].forEach((s) => { L(s).style.display = 'none'; });
}
function dragMove(e) {
  if (!drag) return;
  place(L('.ghost'), e.clientX + 12, e.clientY + 8);
  L('.grip').style.display = 'none';
  const under = doc.elementsFromPoint(e.clientX, e.clientY).find((x) => !x.closest('#ed-layer'));
  let t = under ? (under.tagName === 'IMG' && under.dataset.img ? under : itemOf(under)) : null;
  if (t && (drag.box.contains(t) || isShared(t) || !editable(t))) t = null;
  const line = L('.line');
  if (!t) { drag.target = null; line.style.display = 'none'; return; }
  const tb = C.ownBox(t.tagName === 'IMG' ? t : (t.dataset.ceCap ? t.closest('figure') : t));
  const r = tb.getBoundingClientRect();
  const where = e.clientY < r.top + r.height / 2 ? 'before' : 'after';
  drag.target = t;
  drag.where = where;
  line.style.display = 'block';
  line.style.left = r.left + 'px';
  line.style.width = r.width + 'px';
  line.style.top = (where === 'before' ? r.top - 4 : r.bottom + 1) + 'px';
}
function dragEnd() {
  if (!drag) return;
  const d = drag;
  drag = null;
  d.box.classList.remove('ed-dragging');
  L('.line').style.display = 'none';
  L('.ghost').style.display = 'none';
  L('.grip').onpointermove = null;
  L('.grip').onpointerup = null;
  hideHover();
  if (d.target) moveItem(d.el, d.target, d.where);
}

/* ---------- 圖片 ---------- */
function selectImg(im) { clearSel(); selImg = im; im.classList.add('ed-sel'); hideHover(); positionSel(); }
function clearSel() { if (selImg) selImg.classList.remove('ed-sel'); selImg = null; if (layer) L('.bar').style.display = 'none'; }
function positionSel() {
  if (!selImg || !layer) return;
  const bar = L('.bar');
  const r = selImg.getBoundingClientRect();
  if (r.bottom < 0 || r.top > win.innerHeight) { bar.style.display = 'none'; return; }
  bar.style.display = 'flex';
  const w = bar.offsetWidth || 220;
  bar.style.left = Math.min(Math.max(4, r.left + r.width / 2 - w / 2), win.innerWidth - w - 4) + 'px';
  bar.style.top = Math.max(6, Math.min(r.top + 10, win.innerHeight - 60)) + 'px';
}
function chooseFile(action) { fileAction = action; $('#file').value = ''; $('#file').click(); }
$('#file').addEventListener('change', async (e) => {
  const f = e.target.files[0];
  const act = fileAction;
  fileAction = null;
  if (!f || !act) return;
  toast('圖片壓縮中…', 8000);
  try {
    const out = await compressImage(f);
    const name = 'media/edit/' + cur.id + '-' + rid() + '.webp.b64';
    pending[name] = out.dataUrl;
    act(name);
    toast('圖片已壓縮成 ' + Math.round(out.bytes / 1024) + ' KB（' + out.w + '×' + out.h + '）');
  } catch (err) {
    toast('這張圖片打不開，請換一張 JPG 或 PNG。', 5000);
  }
});
async function compressImage(file) {
  const bmp = await createImageBitmap(file);
  let scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
  for (let round = 0; round < 6; round++) {
    const w = Math.max(1, Math.round(bmp.width * scale));
    const h = Math.max(1, Math.round(bmp.height * scale));
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    cv.getContext('2d').drawImage(bmp, 0, 0, w, h);
    for (const q of [0.82, 0.72, 0.62, 0.5, 0.4]) {
      const blob = await new Promise((r) => cv.toBlob(r, 'image/webp', q));
      if (blob && blob.type === 'image/webp' && blob.size <= MAX_BYTES) {
        return { dataUrl: await blobToDataUrl(blob), bytes: blob.size, w: w, h: h };
      }
    }
    scale *= 0.8;
  }
  throw new Error('too big');
}
function blobToDataUrl(blob) { return new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(blob); }); }

/* ---------- 浮動按鈕 ---------- */
function onLayerClick(e) {
  const b = e.target.closest('button');
  if (!b) return;
  const a = b.dataset.a;
  if (a === 'p' && hoverEl) insertParagraph(hoverEl);
  else if (a === 'img' && hoverEl) { const el = hoverEl; chooseFile((path) => insertImage(el, path)); }
  else if (a === 'delitem' && hoverEl) deleteItem(hoverEl);
  else if (a === 'swap' && selImg) { const im = selImg; chooseFile((path) => replaceImage(im, path)); }
  else if (a === 'delimg' && selImg) { const im = selImg; clearSel(); deleteItem(im); }
  else if (editing) {
    if (a === 'bold') doc.execCommand('bold');
    else if (a === 'br') doc.execCommand('insertLineBreak');
    else if (a === 'color') { doc.execCommand('styleWithCSS', false, false); doc.execCommand('foreColor', false, colorHex(b.dataset.c)); }
    else if (a === 'nocolor') { doc.execCommand('styleWithCSS', false, false); doc.execCommand('foreColor', false, '#000001'); }
    else if (a === 'done') commitEdit();
    else if (a === 'deltext') { const el = editing; el.innerHTML = editBefore; editing = null; endEditUI(el); deleteItem(el); }
  }
}

/* ---------- 改了什麼 ---------- */
function plain(html) { const d = document.createElement('div'); d.innerHTML = String(html || '').replace(/<br>/g, ' '); return d.textContent.trim(); }
function labelOf(id) {
  if (!id) return '';
  const a = findAdded(id) || (function () { for (const p of ALL_DOCS) { const x = base[p].added.find((y) => y.id === id); if (x) return x; } return null; })();
  if (a) return a.type === 'img' ? '新圖片' : plain(a.html) || '新段落';
  if (/^(cmp|depart\.photo)\./.test(id)) return '圖片';
  const t = rawHtml(id);
  return t == null ? id : plain(t);
}
function summary() {
  const out = [];
  ALL_DOCS.forEach((p) => {
    const b = base[p];
    const d = docs[p];
    const keys = new Set(Object.keys(b.texts).concat(Object.keys(d.texts)));
    keys.forEach((k) => {
      if (b.texts[k] === d.texts[k]) return;
      const before = b.texts[k] != null ? plain(b.texts[k]) : plain(rawHtml(k) || '');
      const after = d.texts[k] != null ? plain(d.texts[k]) : plain(rawHtml(k) || '');
      const fx = d.texts[k] || ''; const fl = []; if (/<b>/.test(fx)) fl.push('粗體'); if (/tc-/.test(fx)) fl.push('顏色'); if (/<br>/.test(fx)) fl.push('換行'); const fmt = fl.length ? '（含' + fl.join('、') + '）' : '';
      out.push({ page: p, kind: '改字', html: '<del>' + esc(short(before)) + '</del><br><ins>' + esc(short(after)) + '</ins>' + fmt, text: '改字：「' + short(before, 40) + '」→「' + short(after, 40) + '」' + fmt });
    });
    const ik = new Set(Object.keys(b.images).concat(Object.keys(d.images)));
    ik.forEach((k) => { if (b.images[k] !== d.images[k]) out.push({ page: p, kind: '換圖片', html: '換了一張圖片', text: '換圖片：' + k }); });
    d.hidden.filter((h) => b.hidden.indexOf(h) < 0).forEach((h) => out.push({ page: p, kind: '刪除', html: '刪除：<del>' + esc(short(labelOf(h), 22)) + '</del>', text: '刪除：「' + short(labelOf(h), 40) + '」' }));
    b.hidden.filter((h) => d.hidden.indexOf(h) < 0).forEach((h) => out.push({ page: p, kind: '恢復', html: '恢復：' + esc(short(labelOf(h), 22)), text: '恢復先前刪除的：「' + short(labelOf(h), 40) + '」' }));
    const bm = {};
    b.added.forEach((a) => { bm[a.id] = JSON.stringify(a); });
    d.added.forEach((a) => {
      if (bm[a.id] === JSON.stringify(a)) return;
      const isNew = !bm[a.id];
      if (a.type === 'img') out.push({ page: p, kind: isNew ? '新增圖片' : '修改新增的圖片', html: (isNew ? '新增圖片' : '修改圖片／圖說') + (a.caption ? '：' + esc(short(plain(a.caption), 20)) : ''), text: (isNew ? '新增圖片' : '修改先前新增的圖片') + '（放在「' + short(labelOf(a.after), 20) + '」後面）' });
      else out.push({ page: p, kind: isNew ? '新增段落' : '修改段落', html: (isNew ? '新增段落' : '修改新增的段落') + '：<ins>' + esc(short(plain(a.html) || '（空白）', 24)) + '</ins>', text: (isNew ? '新增段落' : '修改先前新增的段落') + '：「' + short(plain(a.html), 40) + '」' });
    });
    const dm = {};
    d.added.forEach((a) => { dm[a.id] = 1; });
    b.added.forEach((a) => { if (!dm[a.id]) out.push({ page: p, kind: '刪除', html: '刪除先前新增的' + (a.type === 'img' ? '圖片' : '段落'), text: '刪除先前新增的' + (a.type === 'img' ? '圖片' : '段落') }); });
    const bmv = b.moves.map((m) => JSON.stringify(m));
    d.moves.forEach((m) => {
      if (bmv.indexOf(JSON.stringify(m)) >= 0) return;
      const t = m.after || m.before;
      out.push({ page: p, kind: '搬移', html: '搬移：「' + esc(short(labelOf(m.id), 14)) + '」到「' + esc(short(labelOf(t), 14)) + '」' + (m.after ? '後面' : '前面'), text: '搬移：「' + short(labelOf(m.id), 30) + '」到「' + short(labelOf(t), 30) + '」' + (m.after ? '後面' : '前面') });
    });
  });
  return out;
}
function countChanges() { return summary().length; }
function changedPages() { return ALL_DOCS.filter((p) => JSON.stringify(base[p]) !== JSON.stringify(docs[p])); }

function refreshUI() {
  const list = summary();
  $('#undo').disabled = !undoStack.length;
  $('#redo').disabled = !redoStack.length;
  const c = $('#count');
  c.textContent = '已修改 ' + list.length + ' 處';
  c.classList.toggle('zero', !list.length);
  document.querySelectorAll('.pg').forEach((b) => b.classList.toggle('on', b.dataset.id === cur.id));
  $('#pname').textContent = cur.name;
  PAGES.forEach((p) => { const n = list.filter((x) => x.page === p.id).length; const d = $('#dot-' + p.id); if (d) { d.textContent = n; d.classList.toggle('show', n > 0); } });
  $('#chg').innerHTML = list.length ? list.slice().reverse().map((x) => '<li data-page="' + x.page + '"><small>' + esc(PAGE_NAME[x.page] || x.page) + ' ・ ' + esc(x.kind) + '</small>' + x.html + '</li>').join('') : '<li class="empty">還沒有修改。點畫面上的文字試試看。</li>';
}
$('#chg').onclick = (e) => { const li = e.target.closest('li[data-page]'); if (!li) return; const p = PAGES.find((x) => x.id === li.dataset.page); if (p && p !== cur) openPage(p); };
$('#count').onclick = () => { const r = $('#rpanel'); if (getComputedStyle(r).display === 'none') openSummary(); else r.scrollTop = r.scrollHeight; };

/* ---------- 模式 ---------- */
function setMode(m) {
  commitEdit();
  clearSel();
  hideHover();
  mode = m;
  $('#m-edit').classList.toggle('on', m === 'edit');
  $('#m-prev').classList.toggle('on', m === 'prev');
  if (doc) {
    doc.documentElement.classList.toggle('ed-on', m === 'edit');
    doc.querySelectorAll('.ed-hover,.ed-sel,.ed-editing,.ed-lock').forEach((e) => e.classList.remove('ed-hover', 'ed-sel', 'ed-editing', 'ed-lock'));
  }
  $('#hint').innerHTML = m === 'edit' ? '📱 這是手機上看到的樣子。<b>直接點文字就能改</b>，點圖片可以換圖。' : '👁 預覽中：和真正的網站一樣可以點按、翻頁。想改字請按「編輯」。';
}
$('#m-edit').onclick = () => setMode('edit');
$('#m-prev').onclick = () => setMode('prev');

/* ---------- 對話窗 ---------- */
function openModal(h) { $('#modalCard').innerHTML = h; $('#modal').classList.add('show'); const i = $('#modalCard input'); if (i) setTimeout(() => i.focus(), 30); }
function closeModal() { $('#modal').classList.remove('show'); }
$('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal' || e.target.closest('[data-close]')) closeModal(); });
$('#verBtn').onclick = (e) => { e.stopPropagation(); $('#verMenu').classList.toggle('show'); };
document.addEventListener('click', () => $('#verMenu').classList.remove('show'));

function stamp(iso) { const d = new Date(iso); return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + d.toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit' }); }
function readVers() { try { return JSON.parse(localStorage.getItem(LS_VERS) || '[]'); } catch (_) { return []; } }
function defaultName() { const d = new Date(); return (d.getMonth() + 1) + '/' + d.getDate() + ' 修改'; }

$('#saveVer').onclick = () => {
  commitEdit();
  openModal('<h2>存成版本</h2><p>幫這次的修改取個名字，之後可以從「載入版本」叫回來。送出時，這個名字也會寫進更新紀錄。</p><label for="vname">版本名稱</label><input type="text" id="vname" maxlength="40" value="' + esc(versionName || defaultName()) + '"><p class="muted">版本只存在這台電腦的這個瀏覽器。</p><div class="row"><button class="btn" data-close>取消</button><button class="btn send" id="vok">存起來</button></div>');
  $('#vok').onclick = () => {
    const name = $('#vname').value.trim() || defaultName();
    const vers = readVers().filter((v) => v.name !== name);
    const keep = {};
    usedImages(docs).forEach((p) => { if (pending[p]) keep[p] = pending[p]; });
    vers.unshift({ name: name, savedAt: new Date().toISOString(), docs: docs, pending: keep, count: countChanges() });
    try { localStorage.setItem(LS_VERS, JSON.stringify(vers.slice(0, 20))); versionName = name; saveDraft(); closeModal(); toast('已存成版本「' + name + '」'); }
    catch (_) { openModal('<h2>存不下</h2><p class="warn">這台電腦的瀏覽器空間滿了（大多是圖片佔的）。請先刪掉幾個舊版本再試。</p><div class="row"><button class="btn" data-close>知道了</button></div>'); }
  };
};
$('#loadVer').onclick = () => {
  commitEdit();
  const vers = readVers();
  openModal('<h2>載入版本</h2>' + (vers.length ? '<p>選一個版本，畫面會換成那時候的樣子（現在的修改會先自動存成草稿，可以按「復原」回來）。</p><ul class="vers">' + vers.map((v, i) => '<li><div><b>' + esc(v.name) + '</b><small>' + stamp(v.savedAt) + '・' + (v.count || 0) + ' 處修改</small></div><button class="btn" data-load="' + i + '">載入</button><button class="btn" data-del="' + i + '" title="刪除這個版本">🗑</button></li>').join('') + '</ul>' : '<p class="muted">還沒有存過版本。改完按「存成版本…」就會出現在這裡。</p>') + '<div class="row"><button class="btn" data-close>關閉</button></div>');
  $('#modalCard').onclick = (e) => {
    const l = e.target.closest('[data-load]');
    const d = e.target.closest('[data-del]');
    if (l) {
      const v = readVers()[Number(l.dataset.load)];
      if (!v) return;
      Object.assign(pending, v.pending || {});
      change(() => { docs = {}; ALL_DOCS.forEach((p) => { docs[p] = normalize(v.docs[p] || base[p], p); docs[p].rev = base[p].rev; }); });
      versionName = v.name;
      saveDraft();
      closeModal();
      toast('已載入版本「' + v.name + '」');
    } else if (d) {
      const vers2 = readVers();
      vers2.splice(Number(d.dataset.del), 1);
      localStorage.setItem(LS_VERS, JSON.stringify(vers2));
      $('#loadVer').onclick();
    }
  };
};
$('#discard').onclick = () => {
  openModal('<h2>捨棄全部修改？</h2><p>畫面會回到測試站現在的樣子。捨棄後還可以按「復原」拿回來，存過的版本也不會被刪。</p><div class="row"><button class="btn" data-close>取消</button><button class="btn send" id="dok">捨棄</button></div>');
  $('#dok').onclick = () => { change(() => { docs = clone(base); }); versionName = ''; saveDraft(); closeModal(); };
};

/* ---------- 送出密碼 ---------- */
function getKey() { try { return localStorage.getItem(LS_KEY) || ''; } catch (_) { return ''; } }
function openKeyDialog(reason, then) {
  const has = !!getKey();
  openModal('<h2>設定送出密碼</h2>' + (reason ? '<p class="warn">' + esc(reason) + '</p>' : '')
    + '<p>第一次送出前要設定一次，之後就不用再填。</p><ol>'
    + '<li>打開 Grok Bot 的「自動程序」面板，找到負責「網站編輯台送出」的那一個。</li>'
    + '<li>在它的設定裡找到「金鑰」（Webhook 的密碼），按「複製」。</li>'
    + '<li>回到這裡，貼到下面的格子，按「儲存」。</li></ol>'
    + '<label for="kin">送出密碼</label><input type="password" id="kin" autocomplete="off" placeholder="' + (has ? '已設定過，要換的話貼上新的' : '把複製的密碼貼在這裡') + '">'
    + '<p class="muted">🔒 密碼只存在這台電腦的這個瀏覽器，不會放到網站上。換電腦或清除瀏覽器資料後，要再設定一次。</p>'
    + '<div class="row">' + (has ? '<button class="btn" id="kclear">清除密碼</button>' : '') + '<button class="btn" data-close>取消</button><button class="btn send" id="kok">儲存</button></div>');
  $('#kok').onclick = () => {
    const v = $('#kin').value.trim();
    if (!v) { $('#kin').focus(); return; }
    localStorage.setItem(LS_KEY, v);
    closeModal();
    toast('送出密碼已儲存');
    if (then) then();
  };
  const kc = $('#kclear');
  if (kc) kc.onclick = () => { localStorage.removeItem(LS_KEY); closeModal(); toast('已清除送出密碼'); };
}
$('#keyBtn').onclick = () => openKeyDialog('');

/* ---------- 送出 ---------- */
function openSummary() {
  const list = summary();
  openModal('<h2>這次改了什麼</h2>' + (list.length ? '<ul class="sum">' + list.map((x) => '<li><b>' + esc(PAGE_NAME[x.page]) + '</b>：' + esc(x.text) + '</li>').join('') + '</ul>' : '<p class="muted">還沒有修改。</p>') + '<div class="row"><button class="btn" data-close>關閉</button></div>');
}
$('#send').onclick = () => {
  commitEdit();
  const list = summary();
  if (!list.length) { openModal('<h2>還沒有修改</h2><p>先在畫面上改點東西，再按送出。</p><div class="row"><button class="btn" data-close>知道了</button></div>'); return; }
  if (!getKey()) { openKeyDialog('', () => $('#send').onclick()); return; }
  const imgs = Array.from(usedImages(docs)).filter((p) => pending[p] && !wasBaseImage(p));
  const bytes = imgs.reduce((n, p) => n + pending[p].length, 0);
  openModal('<h2>送出到測試站</h2><p>確認一下這次的修改（共 ' + list.length + ' 處）：</p><ul class="sum">' + list.map((x) => '<li><b>' + esc(PAGE_NAME[x.page]) + '</b>：' + esc(x.text) + '</li>').join('') + '</ul>'
    + '<label for="sname">這次更新的名稱</label><input type="text" id="sname" maxlength="40" value="' + esc(versionName || defaultName()) + '">'
    + '<p class="muted">送出後，自動程序會把修改放上<b>測試站</b>，大約幾分鐘後生效。正式網站不會動。' + (imgs.length ? '這次含 ' + imgs.length + ' 張新圖片。' : '') + '</p>'
    + (bytes > 3500000 ? '<p class="warn">這次圖片太多太大（超過 3.5 MB），請分兩次送。</p>' : '')
    + '<div class="row"><button class="btn" data-close>先不要</button><button class="btn send" id="sok"' + (bytes > 3500000 ? ' disabled' : '') + '>確認送出</button></div>');
  $('#sok').onclick = () => submit($('#sname').value.trim() || defaultName(), list, imgs);
};
function wasBaseImage(path) { return usedImages(base).has(path); }

function buildPayload(name, list, imgs) {
  const pages = {};
  const baseRevs = {};
  changedPages().forEach((p) => { const d = clone(docs[p]); d.rev = base[p].rev + 1; d.page = p; pages[p] = d; baseRevs[p] = base[p].rev; });
  return {
    kind: 'tfc-editor-submit',
    format: 1,
    site: 'tax-refund-test',
    version_name: name,
    submitted_at: new Date().toISOString(),
    summary: list.map((x) => PAGE_NAME[x.page] + '｜' + x.text),
    base_revs: baseRevs,
    pages: pages,
    images: imgs.map((p) => ({ path: p, b64: pending[p].split(',')[1] }))
  };
}
async function submit(name, list, imgs) {
  const payload = buildPayload(name, list, imgs);
  openModal('<h2>送出中…</h2><p>正在把修改交給自動程序，請稍等，不要關掉這一頁。</p>');
  let res = null;
  try {
    res = await fetch(HOOK, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + getKey() }, body: JSON.stringify(payload) });
  } catch (_) {
    openModal('<h2>送不出去</h2><p class="warn">連不上自動程序。請確認網路，等一下再按一次「送出」。修改都還在，不會不見。</p><div class="row"><button class="btn" data-close>知道了</button></div>');
    return;
  }
  if (res.status === 401 || res.status === 403) {
    openKeyDialog('送出密碼不對，或已經換過了。請重新複製貼上一次。修改都還在。', () => submit(name, list, imgs));
    return;
  }
  if (!res.ok) {
    openModal('<h2>沒有送成功</h2><p class="warn">自動程序回覆錯誤（代碼 ' + res.status + '）。修改都還在，請稍後再試；一直失敗的話，把這個代碼告訴窗口。</p><div class="row"><button class="btn" data-close>知道了</button></div>');
    return;
  }
  // 送出成功：把這次的內容當成新的基準，草稿清掉，版本名稱記在紀錄裡
  ALL_DOCS.forEach((p) => { if (payload.pages[p]) { docs[p].rev = payload.pages[p].rev; } });
  base = clone(docs);
  undoStack = [];
  redoStack = [];
  versionName = '';
  try { localStorage.removeItem(LS_DRAFT); } catch (_) { /* 忽略 */ }
  const sent = JSON.parse(localStorage.getItem('tfc-editor-sent') || '[]');
  sent.unshift({ name: name, at: payload.submitted_at, count: list.length });
  localStorage.setItem('tfc-editor-sent', JSON.stringify(sent.slice(0, 30)));
  refreshUI();
  $('#draftline').textContent = '✅ 「' + name + '」已送出（' + stamp(payload.submitted_at) + '）';
  openModal('<h2>✅ 已送出</h2><p class="ok">「' + esc(name) + '」共 ' + list.length + ' 處修改已交給自動程序。</p><p>大約 3–5 分鐘後，打開測試站（重新整理一次）就會看到。正式網站不會動。</p><div class="row"><a class="btn" href="../" target="_blank" rel="noopener">打開測試站</a><button class="btn send" data-close>好</button></div>');
}

boot();
window.__ed = { get docs() { return docs; }, get base() { return base; }, summary: summary, buildPayload: buildPayload, get pending() { return pending; } };
