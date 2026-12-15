// 子頁面：機場離境模式（Wi-Fi、退稅機台、綠燈紅燈）
import { STATUS_TABS, estimateYen, hasRealReceipt, receiptStatus, tabOf } from '../js/domain.js?v=tfc-test-2026-12-15-5';
import { icons } from '../js/icons.js?v=tfc-test-2026-12-15-5';
import { getLang, t } from '../js/i18n.js?v=tfc-test-2026-12-15-5';
import { state } from '../js/state.js?v=tfc-test-2026-12-15-5';
import { esc, formatDate, formatYen, todayISO } from '../js/util.js?v=tfc-test-2026-12-15-5';
import { backupCard, badge, englishName, field, gapBox, tx, vault } from './parts.js?v=tfc-test-2026-12-15-5';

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
  return `<section class="card airport-head"><p><a href="#/depart" data-action="go-back" data-fallback="#/depart">‹ <span data-k="${'common.back'}">${tx('common.back')}</span></a></p><h2 data-k="${'airport.modeTitle'}">${tx('airport.modeTitle')}</h2><p class="muted" data-k="${'airport.modeLead'}">${tx('airport.modeLead')}</p></section>
    <section class="depart-banner"><strong data-k="${'airport.warnTitle'}">${tx('airport.warnTitle')}</strong><p data-k="${'airport.warnBody'}">${tx('airport.warnBody')}</p></section>
    ${state.ui.airportFlow === 'completed' ? `<section class="light ok"><strong data-k="${'airport.completed'}">${tx('airport.completed')}</strong><p data-k="${'airport.doneLead'}">${tx('airport.doneLead')}</p></section>` : ''}
    ${inspect ? `<section class="light bad"><strong data-k="${'airport.notCompleted'}">${tx('airport.notCompleted')}</strong><p data-k="${'airport.redLead'}">${tx('airport.redLead')}</p></section><section class="card"><h2 data-k="${'airport.inspect'}">${tx('airport.inspect')}</h2>${waiting.map((receipt) => `<article class="choice"><strong>${esc(receipt.merchant || '')}</strong>${receipt.productPhotoId ? `<img class="photo" data-file="${esc(receipt.productPhotoId)}" alt="">` : `<p class="muted" data-k="${'airport.noPhoto'}">${tx('airport.noPhoto')}</p>`}</article>`).join('') || `<p data-k="${'receipts.empty'}">${tx('receipts.empty')}</p>`}<button type="button" class="btn" data-action="pass-inspection" data-k="${'airport.passed'}">${tx('airport.passed')}</button></section>` : ''}
    <section class="card"><label class="field"><span data-k="${'depart.airport'}">${tx('depart.airport')}</span><select id="airport-select" data-action="pick-airport">${options}</select></label>
      <div class="seg"><button type="button" data-action="airport-tab" data-tab="vjw" aria-pressed="${tab === 'vjw'}">VJW</button><button type="button" data-action="airport-tab" data-tab="kiosk" aria-pressed="${tab === 'kiosk'}" data-k="${'airport.kiosk'}">${tx('airport.kiosk')}</button></div></section>
    ${tab === 'kiosk' || !current?.vjw ? `<section class="card"><h2 data-k="${'airport.kioskTitle'}">${tx('airport.kioskTitle')}</h2><a href="#/learn/kiosk" data-k="${'airport.kioskHow'}">${tx('airport.kioskHow')}</a><div class="prose" data-k="${'airport.kioskSteps'}">${tx('airport.kioskSteps')}</div><p>${current?.placeStatus === 'verified' ? tx(`airport.place.${current.id}`) : tx('airport.place.unknown')}</p></section>` : `<section class="card"><h2 data-k="${'airport.wifiTitle'}">${tx('airport.wifiTitle')}</h2><p data-k="${'airport.wifiNote'}">${tx('airport.wifiNote')}</p><p><code>${esc(wifi.ssid || '')}</code></p><p><code>${esc(wifi.password || '')}</code> <button type="button" class="mini" data-action="copy-text" data-text="${esc(wifi.password || '')}" data-k="${'paste.copy'}">${tx('paste.copy')}</button></p><p class="muted"><span data-k="${'common.checked'}">${tx('common.checked')}</span> ${esc(wifi.lastChecked || '')}</p><p data-k="${'airport.esim'}">${tx('airport.esim')}</p><div class="prose" data-k="${'airport.officialInline'}">${tx('airport.officialInline')}</div><p class="muted" data-k="${'airport.signWins'}">${tx('airport.signWins')}</p><button type="button" class="btn" data-action="open-site" data-url="https://www.vjw.digital.go.jp/main/#/" data-k="${'airport.openVjw'}">${tx('airport.openVjw')}</button></section>`}
    <section class="card"><div class="row"><button type="button" class="btn" data-action="apply-customs" data-result="completed" data-k="${'airport.green'}">${tx('airport.green')}</button><button type="button" class="btn-danger" data-action="apply-customs" data-result="not_completed" data-k="${'airport.red'}">${tx('airport.red')}</button></div></section>`;
}
