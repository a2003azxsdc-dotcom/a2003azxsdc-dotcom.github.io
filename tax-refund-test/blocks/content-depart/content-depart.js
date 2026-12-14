// 內容區｜我要出境：出境退稅流程圖＋退款方式＋更多說明。
import { tx } from '../../js/blocks.js?v=tfc-test-2026-12-15-1';
import { ic } from '../_shared/icons.js?v=tfc-test-2026-12-15-1';
import i18n from './i18n.js?v=tfc-test-2026-12-15-1';

const METHODS = [['cash', 'cash'], ['card', 'card'], ['wallet', 'wallet']];

function node(no, icon, title, sub) {
  return `<div class="b-depart__node"><span class="b-depart__no">${no}</span><span class="b-depart__ic">${ic[icon]}</span><span><strong>${tx(title)}</strong><small>${tx(sub)}</small></span></div>`;
}

const arrow = () => `<div class="b-depart__arrow">${ic.chev}</div>`;

function render(ctx) {
  const chosen = ctx.vault?.refundMethod || '';
  const methods = METHODS.map(([id, icon]) => `<button type="button" class="b-depart__m ${chosen === id ? 'is-on' : ''}" data-action="set-method" data-method="${id}" aria-pressed="${chosen === id}">${ic[icon]}<strong>${tx(`dep.m.${id}`)}</strong><small>${tx(`dep.m.${id}.hint`)}</small></button>`).join('');
  return `<div class="b-depart">
    <div class="b-depart__fh"><h2>${tx('dep.title')}</h2><span>${tx('dep.lead')}</span></div>
    ${node(1, 'bag', 'dep.s1', 'dep.s1.sub')}
    ${arrow()}
    ${node(2, 'kiosk', 'dep.s2', 'dep.s2.sub')}
    ${arrow()}
    <div class="b-depart__split">
      <div class="b-depart__res is-green"><span class="b-depart__lamp">${ic.check}</span><strong>${tx('dep.green')}</strong><small>${tx('dep.green.sub')}</small></div>
      <div class="b-depart__res is-red"><span class="b-depart__lamp">${ic.x}</span><strong>${tx('dep.red')}</strong><small>${tx('dep.red.sub')}</small></div>
    </div>
    ${arrow()}
    ${node(3, 'suitcase', 'dep.s3', 'dep.s3.sub')}
    ${arrow()}
    <div class="b-depart__refund">
      <h3><span class="b-depart__no is-inline">4</span>${ic.wallet}${tx('dep.s4')}</h3>
      <div class="b-depart__methods">${methods}</div>
      <p class="b-depart__time">${ic.clock}<span>${tx('dep.time')}</span></p>
      <p class="b-depart__hint">${chosen ? tx('dep.chosen') : tx('dep.choose')}</p>
    </div>
    <details class="b-depart__more"><summary>${tx('dep.more')}</summary><ol>
      <li>${tx('dep.more1')}</li><li>${tx('dep.more2')}</li><li>${tx('dep.more3')}</li><li>${tx('dep.more4')}</li><li>${tx('dep.more5')}</li><li>${tx('dep.more6')}</li>
    </ol></details>
    <div class="b-depart__links">
      <a class="b-depart__btn" href="#/airport">${ic.plane}${tx('dep.airport')}</a>
      <a class="b-depart__btn is-ghost" href="#/trip">${ic.clock}${tx('dep.trip')}</a>
      <button type="button" class="b-depart__btn is-ghost" data-action="open-paste">${ic.doc}${tx('dep.paste')}</button>
    </div>
  </div>`;
}

export default { id: 'content-depart', i18n, render };
