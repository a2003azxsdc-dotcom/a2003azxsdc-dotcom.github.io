// 子頁面：退款方式、離境日期與航班、機場
import { STATUS_TABS, estimateYen, hasRealReceipt, receiptStatus, tabOf } from '../js/domain.js?v=tfc-test-2026-12-15-1';
import { icons } from '../js/icons.js?v=tfc-test-2026-12-15-1';
import { getLang, t } from '../js/i18n.js?v=tfc-test-2026-12-15-1';
import { state } from '../js/state.js?v=tfc-test-2026-12-15-1';
import { esc, formatDate, formatYen, todayISO } from '../js/util.js?v=tfc-test-2026-12-15-1';
import { backupCard, badge, englishName, field, gapBox, tx, vault } from './_parts.js?v=tfc-test-2026-12-15-1';

export function render() {
  const data = vault();
  const trip = data.trip || {};
  const methods = ['card', 'cash', 'wallet', 'later'].map((id) => `<button type="button" class="choice big ${data.refundMethod === id ? 'on' : ''}" data-action="set-method" data-method="${id}"><strong>${tx(`method.${id}`)}</strong><span>${tx(`method.${id}.hint`)}</span></button>`).join('');
  const links = (state.data.platforms || []).map((item) => `<button type="button" class="btn-ghost" data-action="open-site" data-url="${esc(item.officialUrl)}" data-platform="${item.id}">${tx(`platform.${item.id}.name`)}</button>`).join('');
  return `<section class="card"><p><a href="#/depart">${tx('common.back')}</a></p><p class="eyebrow">${tx('stage.3')}</p><h2>${tx('depart.title')}</h2><p class="prose">${tx('depart.lead')}</p>
    <a class="text-link" href="#/learn/refund">${tx('depart.how')}</a>
    <h3>${tx('depart.method')}</h3>${methods}
    <button type="button" class="btn" data-action="open-paste">${tx('paste.open')}</button>
    <div class="row">${links}</div></section>
    <form id="trip-form"><section class="card"><h2>${tx('depart.when')}</h2>
      ${field('outboundDate', 'depart.outbound', trip.outboundDate, { type: 'date' })}
      ${field('arrivalDate', 'depart.arrival', trip.arrivalDate, { type: 'date' })}
      ${field('departJapanAt', 'depart.flightTime', trip.departJapanAt, { type: 'datetime-local' })}
      ${field('returnHomeDate', 'depart.return', trip.returnHomeDate, { type: 'date' })}
      ${field('flightNo', 'depart.flight', trip.flightNo)}
      <label class="field"><span>${tx('depart.airport')}</span><select name="airportId">${(state.data.airports || []).map((item) => `<option value="${item.id}" ${trip.airportId === item.id ? 'selected' : ''}>${esc(item.name?.[getLang()] || item.name?.en || item.id)}</option>`).join('')}</select></label>
      <label class="choice"><input type="checkbox" name="vjwSticker" ${data.vjwSticker ? 'checked' : ''}> ${tx('depart.sticker')}</label>
      <button class="btn btn-block" type="submit" data-action="save-trip">${tx('depart.save')}</button>
      <a class="btn-ghost" href="#/airport">${tx('depart.airportMode')}</a>
    </section></form>`;
}
