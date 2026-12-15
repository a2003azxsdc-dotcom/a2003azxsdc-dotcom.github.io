// 子頁面：機場離境模式（Wi-Fi、退稅機台、綠燈紅燈）
import { STATUS_TABS, estimateYen, hasRealReceipt, receiptStatus, tabOf } from '../js/domain.js?v=tfc-test-2026-12-15-4';
import { icons } from '../js/icons.js?v=tfc-test-2026-12-15-4';
import { getLang, t } from '../js/i18n.js?v=tfc-test-2026-12-15-4';
import { state } from '../js/state.js?v=tfc-test-2026-12-15-4';
import { esc, formatDate, formatYen, todayISO } from '../js/util.js?v=tfc-test-2026-12-15-4';
import { backupCard, badge, englishName, field, gapBox, tx, vault } from './parts.js?v=tfc-test-2026-12-15-4';

export function render() {
  const data = vault();
  const wifi = state.data.wifi || {};
  const selected = state.ui.airportId || data.trip?.airportId || 'NRT';
  const current = (state.data.airports || []).find((item) => item.id === selected) || state.data.airports?.[0];
  const options = (state.data.airports || []).map((item) => `<option value="${item.id}" ${item.id === current?.id ? 'selected' : ''}>${esc(item.name?.[getLang()] || item.name?.en)}</option>`).join('');
  const tab = state.ui.airportTab || (current?.vjw ? 'vjw' : 'kiosk');
  const inspect = state.ui.airportFlow === 'inspect';
  const waiting = (data.receipts || []).filter((receipt) => ['awaiting_customs', 'not_completed'].includes(receiptStatus(receipt, data)));
  // 第四批：離境當天模式是獨立流程（從底部「離境當天」進來），上方固定有「返回」；原本的「官方說明」外部連結改成直接寫在頁面上。
  return `<section class="card airport-head"><p><a href="#/depart" data-action="go-back" data-fallback="#/depart">‹ ${tx('common.back')}</a></p><h2>${tx('airport.modeTitle')}</h2><p class="muted">${tx('airport.modeLead')}</p></section>
    <section class="depart-banner"><strong>${tx('airport.warnTitle')}</strong><p>${tx('airport.warnBody')}</p></section>
    ${state.ui.airportFlow === 'completed' ? `<section class="light ok"><strong>Completed</strong><p>${tx('airport.doneLead')}</p></section>` : ''}
    ${inspect ? `<section class="light bad"><strong>Not Completed</strong><p>${tx('airport.redLead')}</p></section><section class="card"><h2>${tx('airport.inspect')}</h2>${waiting.map((receipt) => `<article class="choice"><strong>${esc(receipt.merchant || '')}</strong>${receipt.productPhotoId ? `<img class="photo" data-file="${esc(receipt.productPhotoId)}" alt="">` : `<p class="muted">${tx('airport.noPhoto')}</p>`}</article>`).join('') || `<p>${tx('receipts.empty')}</p>`}<button type="button" class="btn" data-action="pass-inspection">${tx('airport.passed')}</button></section>` : ''}
    <section class="card"><label class="field"><span>${tx('depart.airport')}</span><select id="airport-select" data-action="pick-airport">${options}</select></label>
      <div class="seg"><button type="button" data-action="airport-tab" data-tab="vjw" aria-pressed="${tab === 'vjw'}">VJW</button><button type="button" data-action="airport-tab" data-tab="kiosk" aria-pressed="${tab === 'kiosk'}">${tx('airport.kiosk')}</button></div></section>
    ${tab === 'kiosk' || !current?.vjw ? `<section class="card"><h2>${tx('airport.kioskTitle')}</h2><a href="#/learn/kiosk">${tx('airport.kioskHow')}</a><div class="prose">${tx('airport.kioskSteps')}</div><p>${current?.placeStatus === 'verified' ? tx(`airport.place.${current.id}`) : tx('airport.place.unknown')}</p></section>` : `<section class="card"><h2>${tx('airport.wifiTitle')}</h2><p>${tx('airport.wifiNote')}</p><p><code>${esc(wifi.ssid || '')}</code></p><p><code>${esc(wifi.password || '')}</code> <button type="button" class="mini" data-action="copy-text" data-text="${esc(wifi.password || '')}">${tx('paste.copy')}</button></p><p class="muted">${tx('common.checked')} ${esc(wifi.lastChecked || '')}</p><p>${tx('airport.esim')}</p><div class="prose">${tx('airport.officialInline')}</div><p class="muted">${tx('airport.signWins')}</p><button type="button" class="btn" data-action="open-site" data-url="https://www.vjw.digital.go.jp/main/#/">${tx('airport.openVjw')}</button></section>`}
    <section class="card"><div class="row"><button type="button" class="btn" data-action="apply-customs" data-result="completed">${tx('airport.green')}</button><button type="button" class="btn-danger" data-action="apply-customs" data-result="not_completed">${tx('airport.red')}</button></div></section>`;
}
