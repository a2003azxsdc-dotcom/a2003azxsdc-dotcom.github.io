// 主動回饋區：依手機裡的資料自動提醒。三個分頁都在同一個位置（內容區下方）。
// 每個分頁的提醒規則各一段：prepare()、japan()、depart()。
import { activeBanners, receiptStatus } from '../../js/domain.js?v=tfc-test-2026-12-15-5';
import { redraw } from '../../js/bus.js?v=tfc-test-2026-12-15-5';
import { tx } from '../../js/blocks.js?v=tfc-test-2026-12-15-5';
import { getLang, t } from '../../js/i18n.js?v=tfc-test-2026-12-15-5';
import { getFlag, setFlag } from '../../js/ui-flags.js?v=tfc-test-2026-12-15-5';
import { addDays, daysBetween, esc, formatDate, todayISO } from '../../js/util.js?v=tfc-test-2026-12-15-5';
import { prepareChecks } from '../shared/checks.js?v=tfc-test-2026-12-15-5';
import { ic } from '../shared/icons.js?v=tfc-test-2026-12-15-5';
import i18n from './i18n.js?v=tfc-test-2026-12-15-5';

const MAX_NAMES = 3;

function note(tone, title, lines = [], extra = '') {
  const list = lines.length ? `<ul>${lines.map((line) => `<li>${line}</li>`).join('')}</ul>` : '';
  return `<div class="b-fb__note is-${tone}">${tone === 'ok' ? ic.party : ic.bell}<div><strong>${title}</strong>${list}</div>${extra}</div>`;
}

function checkName(item) {
  if (item.platform) return esc(t(`platform.${item.platform.id}.name`));
  return tx(`fb.item.${item.id}`);
}

function prepare(ctx) {
  const checks = prepareChecks(ctx.vault, ctx.state.data.platforms || []);
  // 第三批：「懶人包」不算準備項目；剩下的都在底部「資料」裡辦。
  const left = checks.filter((item) => !item.done && item.id !== 'lazy');
  if (!left.length) return note('ok', tx('fb.prep.allTitle'), [tx('fb.prep.allBody')]);
  const names = left.slice(0, MAX_NAMES).map(checkName).join('、');
  const more = left.length > MAX_NAMES ? tx('fb.prep.more', { n: left.length - MAX_NAMES }) : '';
  const title = left.length === 1 ? tx('fb.prep.oneTitle') : tx('fb.prep.title', { n: left.length });
  return note('warn', title, [tx('fb.prep.body', { names: names + more }), tx('fb.prep.start', { name: checkName(left[0]) })]);
}

function japan(ctx) {
  const today = todayISO();
  const live = (ctx.vault?.receipts || []).filter((receipt) => !receipt.voided);
  const todayCount = live.filter((receipt) => (receipt.createdAt || '').slice(0, 10) === today || receipt.purchasedOn === today).length;
  const unknown = live.filter((receipt) => !receipt.platformId).length;
  const lines = [];
  let html = '';
  if (live.length === 1 && !getFlag('firstReceiptNoteClosed')) {
    html += `<div class="b-fb__note is-info"><span class="b-fb__tag" data-k="${'fb.autoOnce'}">${tx('fb.autoOnce')}</span>${ic.bell}<div><strong data-k="${'fb.jp.firstTitle'}">${tx('fb.jp.firstTitle')}</strong><ul><li data-k="${'fb.jp.firstBody'}">${tx('fb.jp.firstBody')}</li></ul></div><button type="button" class="b-fb__x" data-action="feedback-close-first" aria-label="${tx('fb.close')}">${ic.close}</button></div>`;
  }
  if (unknown) lines.push(tx('fb.jp.unknown', { n: unknown }));
  const soon = live
    .map((receipt) => ({ receipt, deadline: addDays(receipt.purchasedOn, 90) }))
    .filter((row) => row.deadline && !row.receipt.customs)
    .map((row) => ({ ...row, days: daysBetween(today, row.deadline) }))
    .filter((row) => row.days != null && row.days >= 0 && row.days <= 14)
    .sort((a, b) => a.days - b.days)[0];
  if (soon) lines.push(tx('fb.jp.deadline', { name: soon.receipt.merchant || t('receipts.unnamed'), bought: formatDate(soon.receipt.purchasedOn, getLang()), date: formatDate(soon.deadline, getLang()) }));
  if (live.some((receipt) => receipt.category === 'food')) lines.push(tx('fb.jp.consumable'));
  const title = live.length ? tx('fb.jp.title', { n: todayCount, m: unknown }) : tx('fb.jp.emptyTitle');
  if (!live.length) lines.push(tx('fb.jp.emptyBody'));
  return html + note(unknown ? 'warn' : 'info', title, lines);
}

function depart(ctx) {
  const vault = ctx.vault || {};
  const live = (vault.receipts || []).filter((receipt) => !receipt.voided);
  const lines = [];
  for (const receipt of live.filter((item) => receiptStatus(item, vault) === 'needs_setup').slice(0, MAX_NAMES)) {
    lines.push(tx('fb.dep.noPlatform', { name: receipt.merchant || t('receipts.unnamed') }));
  }
  const rest = live.filter((item) => receiptStatus(item, vault) === 'needs_setup').length - MAX_NAMES;
  if (rest > 0) lines.push(tx('fb.dep.more', { n: rest }));
  if (!vault.refundMethod || vault.refundMethod === 'later') lines.push(tx('fb.dep.method'));
  if (vault.refundMethod === 'cash' && live.some((receipt) => receipt.platformId === 'jprefund')) lines.push(tx('fb.dep.jprCash'));
  // 第四批：「這趟行程」頁已拿掉，不再提醒填航班。
  if (!live.length) lines.push(tx('fb.dep.noReceipts'));
  if (!lines.length) return note('ok', tx('fb.dep.allTitle'), [tx('fb.dep.allBody')]);
  return note('warn', tx('fb.dep.title'), lines, `<span class="b-fb__auto" data-k="${'fb.auto'}">${tx('fb.auto')}</span>`);
}

function banners(ctx) {
  const notes = activeBanners({ vault: ctx.vault, hasVault: true, unlocked: true, online: ctx.state.online, triggers: ctx.state.data.triggers });
  return notes.map((item) => `<a class="b-fb__banner ${item.severity === 'danger' ? 'is-bad' : ''}" href="${esc(item.href || '#/home')}"><strong data-k="${`banner.${item.id}.title`}" data-kv="1">${tx(`banner.${item.id}.title`, item.vars)}</strong><span data-k="${`banner.${item.id}.body`}" data-kv="1">${tx(`banner.${item.id}.body`, item.vars)}</span></a>`).join('');
}

const RULES = { prepare, japan, depart };

function render(ctx) {
  if (!ctx.vault || !RULES[ctx.tab]) return '';
  return `<div class="b-fb">${banners(ctx)}${RULES[ctx.tab](ctx)}</div>`;
}

export default {
  id: 'feedback',
  i18n,
  render,
  actions: {
    'feedback-close-first': async () => { setFlag('firstReceiptNoteClosed', true); await redraw(); }
  }
};
