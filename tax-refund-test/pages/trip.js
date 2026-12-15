// 子頁面：退款方式、離境日期與航班、機場
import { STATUS_TABS, estimateYen, hasRealReceipt, receiptStatus, tabOf } from '../js/domain.js?v=tfc-test-2026-12-15-5';
import { icons } from '../js/icons.js?v=tfc-test-2026-12-15-5';
import { getLang, t } from '../js/i18n.js?v=tfc-test-2026-12-15-5';
import { state } from '../js/state.js?v=tfc-test-2026-12-15-5';
import { esc, formatDate, formatYen, todayISO } from '../js/util.js?v=tfc-test-2026-12-15-5';
import { backupCard, badge, englishName, field, gapBox, tx, vault } from './parts.js?v=tfc-test-2026-12-15-5';

export function render() {
  const data = vault();
  const trip = data.trip || {};
  const methods = ['card', 'cash', 'wallet', 'later'].map((id) => `<button type="button" class="choice big ${data.refundMethod === id ? 'on' : ''}" data-action="set-method" data-method="${id}"><strong data-k="${`method.${id}`}">${tx(`method.${id}`)}</strong><span data-k="${`method.${id}.hint`}">${tx(`method.${id}.hint`)}</span></button>`).join('');
  const links = (state.data.platforms || []).map((item) => `<button type="button" class="btn-ghost" data-action="open-site" data-url="${esc(item.officialUrl)}" data-platform="${item.id}" data-k="${`platform.${item.id}.name`}">${tx(`platform.${item.id}.name`)}</button>`).join('');
  return `<section class="card"><p><a href="#/depart" data-k="${'common.back'}">${tx('common.back')}</a></p><p class="eyebrow" data-k="${'stage.3'}">${tx('stage.3')}</p><h2 data-k="${'depart.title'}">${tx('depart.title')}</h2><p class="prose" data-k="${'depart.lead'}">${tx('depart.lead')}</p>
    <a class="text-link" href="#/learn/refund" data-k="${'depart.how'}">${tx('depart.how')}</a>
    <h3 data-k="${'depart.method'}">${tx('depart.method')}</h3>${methods}
    <button type="button" class="btn" data-action="open-paste" data-k="${'paste.open'}">${tx('paste.open')}</button>
    <div class="row">${links}</div></section>
    <form id="trip-form"><section class="card"><h2 data-k="${'depart.when'}">${tx('depart.when')}</h2>
      ${field('outboundDate', 'depart.outbound', trip.outboundDate, { type: 'date' })}
      ${field('arrivalDate', 'depart.arrival', trip.arrivalDate, { type: 'date' })}
      ${field('departJapanAt', 'depart.flightTime', trip.departJapanAt, { type: 'datetime-local' })}
      ${field('returnHomeDate', 'depart.return', trip.returnHomeDate, { type: 'date' })}
      ${field('flightNo', 'depart.flight', trip.flightNo)}
      <label class="field"><span data-k="${'depart.airport'}">${tx('depart.airport')}</span><select name="airportId">${(state.data.airports || []).map((item) => `<option value="${item.id}" ${trip.airportId === item.id ? 'selected' : ''}>${esc(item.name?.[getLang()] || item.name?.en || item.id)}</option>`).join('')}</select></label>
      <label class="choice"><input type="checkbox" name="vjwSticker" ${data.vjwSticker ? 'checked' : ''}> <span data-k="${'depart.sticker'}">${tx('depart.sticker')}</span></label>
      <button class="btn btn-block" type="submit" data-action="save-trip" data-k="${'depart.save'}">${tx('depart.save')}</button>
      <a class="btn-ghost" href="#/airport" data-k="${'depart.airportMode'}">${tx('depart.airportMode')}</a>
    </section></form>`;
}
