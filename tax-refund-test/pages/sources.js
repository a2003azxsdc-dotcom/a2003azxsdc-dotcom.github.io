// 子頁面：資料來源與查證狀態
import { STATUS_TABS, estimateYen, hasRealReceipt, receiptStatus, tabOf } from '../js/domain.js?v=tfc-test-2026-12-15-5';
import { icons } from '../js/icons.js?v=tfc-test-2026-12-15-5';
import { getLang, t } from '../js/i18n.js?v=tfc-test-2026-12-15-5';
import { state } from '../js/state.js?v=tfc-test-2026-12-15-5';
import { esc, formatDate, formatYen, todayISO } from '../js/util.js?v=tfc-test-2026-12-15-5';
import { backupCard, badge, englishName, field, gapBox, tx, vault } from './parts.js?v=tfc-test-2026-12-15-5';

export function render() {
  const rows = [
    ['fact.wifi', 'verified', 'https://www.customs.go.jp/kaigairyoko/taxrefund/vjw_jpn.html'],
    ['fact.airports', 'verified', 'https://www.nta.go.jp/publication/pamph/shohi/menzei/201805/format/002/onlinetetsuzuki/guidejpn.htm'],
    ['fact.oneItem', 'verified', 'https://www.mlit.go.jp/kankocho/tax-free/page01_000001_00023.html'],
    ['fact.threshold', 'verified', 'https://www.nta.go.jp/publication/pamph/shohi/menzei/201805/pdf/0026006-152_01.pdf'],
    ['fact.ocr', 'verified', ''],
    ['fact.loginId', 'verified', 'https://j-taxrefund.com/welcome']
  ];
  return `<section class="card"><h2 data-k="${'sources.title'}">${tx('sources.title')}</h2><p data-k="${'sources.intro'}">${tx('sources.intro')}</p></section>${rows.map(([key, status]) => `<article class="card"><h3 data-k="${`${key}.title`}">${tx(`${key}.title`)}</h3><span class="badge ${status === 'verified' ? 'ok' : 'warn'}" data-k="${`badge.${status}`}">${tx(`badge.${status}`)}</span><p class="prose" data-k="${`${key}.body`}">${tx(`${key}.body`)}</p></article>`).join('')}`;
}
