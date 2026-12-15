// 子頁面共用的小零件（表單欄位、狀態標籤、快速貼上面板…）。
import { icons } from '../js/icons.js?v=tfc-test-2026-12-15-5';
import { getLang, t } from '../js/i18n.js?v=tfc-test-2026-12-15-5';
import { state } from '../js/state.js?v=tfc-test-2026-12-15-5';
import { getVault } from '../js/store.js?v=tfc-test-2026-12-15-5';
import { esc } from '../js/util.js?v=tfc-test-2026-12-15-5';
import { profileGaps } from '../js/domain.js?v=tfc-test-2026-12-15-5';

export function tx(key, vars) {
  const safe = {};
  if (vars) for (const [name, value] of Object.entries(vars)) safe[name] = esc(value);
  return t(key, safe);
}

export function vault() {
  return getVault();
}

export function shownProfile() {
  return state.ui.profileDraft || vault()?.profile || {};
}

export function gapBox(profile) {
  const gaps = profileGaps(profile);
  if (!gaps.length) return `<p class="gap-done" data-k="${'home.gapDone'}">${tx('home.gapDone')}</p>`;
  return `<div class="gap-card"><p data-k="${'home.gapLead'}">${tx('home.gapLead')}</p><ul class="gap-list">${gaps.map((id) => `<li data-k="${`gap.${id}`}">${tx(`gap.${id}`)}</li>`).join('')}</ul></div>`;
}

export function englishName(profile) {
  return [profile?.surname, profile?.givenNames].filter(Boolean).join(' ');
}

export function field(name, label, value, extra = {}) {
  const invalid = state.ui.errors?.[name] ? ' invalid' : '';
  const control = extra.kind === 'area'
    ? `<textarea name="${name}" rows="${extra.rows || 3}" placeholder="${esc(extra.placeholder || '')}">${esc(value || '')}</textarea>`
    : `<input name="${name}" type="${extra.type || 'text'}" value="${esc(value || '')}" placeholder="${esc(extra.placeholder || '')}" autocomplete="off" ${extra.mode ? `inputmode="${extra.mode}"` : ''}>`;
  const hint = state.ui.errors?.[name] ? `<small class="err" data-k="${`err.${state.ui.errors[name]}`}">${tx(`err.${state.ui.errors[name]}`)}</small>` : (extra.hint ? `<small class="muted">${tx(extra.hint)}</small>` : '');
  return `<label class="field${invalid}" data-field="${name}"><span>${tx(label)}</span>${control}${hint}</label>`;
}

export function backupCard() {
  return `<section class="card"><h2 data-k="${'backup.title'}">${tx('backup.title')}</h2><p class="muted" data-k="${'backup.lead'}">${tx('backup.lead')}</p>
    <div class="row"><button type="button" class="btn-ghost" data-action="export-backup" data-k="${'backup.export'}">${tx('backup.export')}</button>
      <button type="button" class="btn-ghost" data-action="pick-backup" data-k="${'backup.import'}">${tx('backup.import')}</button></div>
    <input id="backup-file" type="file" accept="application/json,.json" hidden></section>`;
}

export function badge(status) {
  const tone = { needs_setup: 'warn', awaiting_customs: 'warn', not_completed: 'bad', completed: 'info', refund_received: 'ok', void: 'muted', expired: 'muted' }[status] || 'muted';
  return `<span class="badge ${tone}" data-k="${`badge.${status}`}">${tx(`badge.${status}`)}</span>`;
}

export function pasteSheet() {
  const data = vault();
  const profile = data.profile || {};
  const rows = [
    [tx('paste.email'), profile.email],
    [tx('paste.passportNo'), profile.passportNo],
    [tx('paste.name'), englishName(profile)],
    [tx('paste.addressEn'), profile.addressEn]
  ];
  for (const [id, account] of Object.entries(data.accounts || {})) {
    const name = tx(`platform.${id}.name`);
    if (account.loginId) rows.push([tx('paste.login', { name }), account.loginId]);
    if (account.password) rows.push([tx('paste.pass', { name }), account.password]);
  }
  const filled = rows.filter((row) => row[1]);
  return `<div class="sheet" role="dialog"><div class="row"><h2 data-k="${'paste.title'}">${tx('paste.title')}</h2><button type="button" class="icon-btn" data-action="close-overlay">${icons.close}</button></div>
    <p class="muted" data-k="${'paste.lead'}">${tx('paste.lead')}</p>
    ${filled.length ? filled.map(([label, value]) => `<button type="button" class="copy-row" data-action="copy-text" data-text="${esc(value)}"><span>${label}</span><strong>${esc(value)}</strong></button>`).join('') : `<p data-k="${'paste.empty'}">${tx('paste.empty')}</p>`}</div>`;
}

