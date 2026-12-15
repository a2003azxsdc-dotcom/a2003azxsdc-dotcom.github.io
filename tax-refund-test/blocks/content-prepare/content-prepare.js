// 內容區｜準備出發：開頭說明＋「出發前必辦清單」。
import { mutateVault } from '../../js/store.js?v=tfc-test-2026-12-15-5';
import { showOverlay, hideOverlay } from '../../js/actions.js?v=tfc-test-2026-12-15-5';
import { setFlag } from '../../js/ui-flags.js?v=tfc-test-2026-12-15-5';
import { logoHtml } from '../shared/logos.js?v=tfc-test-2026-12-15-5';
import { redraw } from '../../js/bus.js?v=tfc-test-2026-12-15-5';
import { tx } from '../../js/blocks.js?v=tfc-test-2026-12-15-5';
import { t } from '../../js/i18n.js?v=tfc-test-2026-12-15-5';
import { esc } from '../../js/util.js?v=tfc-test-2026-12-15-5';
import { prepareChecks, VJW_URL } from '../shared/checks.js?v=tfc-test-2026-12-15-5';
import { ic } from '../shared/icons.js?v=tfc-test-2026-12-15-5';
import i18n from './i18n.js?v=tfc-test-2026-12-15-5';

function status(done, action = '') {
  const tag = action ? 'button type="button" data-action="' + action + '"' : 'span';
  const close = action ? 'button' : 'span';
  return `<${tag} class="b-prep__st ${done ? 'is-done' : ''}" aria-label="${done ? tx('prep.done') : tx('prep.todo')}">${done ? ic.check : ''}</${close}>`;
}

function row({ done, title, sub, right, statusAction = '' }) {
  return `<div class="b-prep__item">${status(done, statusAction)}<div><div class="b-prep__t">${title}</div><div class="b-prep__s">${sub}</div></div><div class="b-prep__right">${right}</div></div>`;
}

const doneBadge = () => `<span class="b-prep__badge" data-k="${'prep.done'}">${tx('prep.done')}</span>`;

// 第 7 項：超級懶人包。網站裡還沒有專門的「懶人包」內容，所以「打開」先開一張整理頁，
// 把網站現有的圖解說明（learn 子頁）串起來，不另外寫新的規定。
function lazyRow(lazy) {
  return row({
    done: lazy.done,
    title: tx('prep.lazy'),
    sub: lazy.done ? tx('prep.lazyDone') : tx('prep.lazyTodo'),
    right: `<button type="button" class="b-prep__go is-ghost" data-action="prep-lazy-open">${lazy.done ? tx('prep.lazyAgain') : tx('prep.lazyOpen')}${ic.chev}</button>`
  });
}

function lazySheet() {
  const links = [['register', 'prep.lazyLinkRegister'], ['scan', 'prep.lazyLinkScan'], ['refund', 'prep.lazyLinkRefund'], ['kiosk', 'prep.lazyLinkKiosk']];
  return `<div class="sheet b-prep__lazy" role="dialog">
    <h2 data-k="${'prep.lazy'}">${tx('prep.lazy')}</h2>
    <p class="b-prep__lazy-lead" data-k="${'prep.lazyLead'}">${tx('prep.lazyLead')}</p>
    ${links.map(([id, key]) => `<button type="button" class="b-prep__lazy-row" data-action="prep-lazy-go" data-id="${id}"><span>${tx(key)}</span>${ic['chev-r']}</button>`).join('')}
    <button type="button" class="b-prep__go b-prep__lazy-ok" data-action="close-overlay" data-k="${'prep.lazyClose'}">${tx('prep.lazyClose')}</button>
  </div>`;
}

function renderChecklist(ctx) {
  const platforms = ctx.state.data.platforms || [];
  const checks = prepareChecks(ctx.vault, platforms);
  const doneCount = checks.filter((item) => item.done).length;
  const byId = Object.fromEntries(checks.map((item) => [item.id, item]));
  const pass = byId.passport;
  const vjw = byId.vjw;
  const plats = checks.filter((item) => item.platform);
  const platDone = plats.filter((item) => item.done).length;
  const platRows = plats.map((item) => {
    const name = esc(t(`platform.${item.platform.id}.name`));
    return row({
      done: item.done,
      title: `${logoHtml(item.platform.id, name.slice(0, 1))}${name}`,
      sub: item.done ? tx('prep.platSaved', { id: item.detail }) : tx('prep.platTodo'),
      right: item.done ? doneBadge() : `<button type="button" class="b-prep__go" data-action="open-site" data-url="${esc(item.platform.officialUrl)}" data-platform="${item.platform.id}"><span data-k="${'prep.register'}">${tx('prep.register')}</span>${ic.ext}</button>`
    });
  }).join('');
  return `<div class="b-prep">
    <div class="b-prep__explain"><strong>${ic.doc}<span data-k="${'prep.explainTitle'}">${tx('prep.explainTitle')}</span></strong><p data-k="${'prep.explainBody'}">${tx('prep.explainBody')}</p></div>
    <section class="b-prep__doc">
      <div class="b-prep__head"><h2 data-k="${'prep.listTitle'}">${tx('prep.listTitle')}</h2><span class="b-prep__cnt" data-k="${'prep.count'}" data-kv="1">${tx('prep.count', { n: doneCount, total: checks.length })}</span></div>
      <div class="b-prep__prog"><span style="width:${Math.round((doneCount / Math.max(1, checks.length)) * 100)}%"></span></div>
      ${row({
        done: pass.done,
        title: tx('prep.passport'),
        sub: pass.done ? tx('prep.passportSaved', { name: pass.detail }) : tx('prep.passportTodo'),
        right: pass.done ? `<a class="b-prep__go is-ghost" href="#/profile" data-k="${'prep.view'}">${tx('prep.view')}</a>` : `<a class="b-prep__go" href="#/profile"><span data-k="${'prep.fill'}">${tx('prep.fill')}</span>${ic.chev}</a>`
      })}
      ${row({
        done: vjw.done,
        statusAction: 'prep-vjw-toggle',
        title: `${logoHtml('vjw', 'V')}<span data-k="${'prep.vjw'}">${tx('prep.vjw')}</span>`,
        sub: vjw.done ? tx('prep.vjwDone') : tx('prep.vjwTodo'),
        right: vjw.done ? doneBadge() : `<button type="button" class="b-prep__go" data-action="open-site" data-url="${VJW_URL}"><span data-k="${'prep.vjwGo'}">${tx('prep.vjwGo')}</span>${ic.ext}</button><button type="button" class="b-prep__mark" data-action="prep-vjw-toggle" data-k="${'prep.vjwMark'}">${tx('prep.vjwMark')}</button>`
      })}
      <div class="b-prep__group">
        <div class="b-prep__group-h"><span data-k="${'prep.platTitle'}" data-kv="1">${tx('prep.platTitle', { n: plats.length })}</span><span>${tx('prep.platCount', { n: platDone, total: plats.length })}</span></div>
        ${platRows}
        <a class="b-prep__save" href="#/accounts"><span data-k="${'prep.saveAccounts'}">${tx('prep.saveAccounts')}</span>${ic['chev-r']}</a>
      </div>
      ${lazyRow(byId.lazy)}
    </section>
    <details class="b-prep__tips"><summary data-k="${'home.tipsTitle'}">${tx('home.tipsTitle')}</summary><p data-k="${'home.tipRoaming'}">${tx('home.tipRoaming')}</p><p data-k="${'home.tipEsim'}">${tx('home.tipEsim')}</p></details>
  </div>`;
}


// ---- 新版（第二批）：只有文字和圖片的說明頁。沒有表單、沒有外部連結、沒有按鈕。 ----
// 舊版「出發前必辦清單」（填護照、去註冊、打勾、超級懶人包）的程式碼還留在上面的 renderChecklist 和下面的 actions，
// 第三批會搬到工具列的「資料」面板；這裡只是不再把它畫在這一頁。
const PLATS = [['j-taxrefund', 'J-TaxRefund', 'J'], ['jprefund', 'JPrefund', 'P'], ['triplabo', 'Triplabo', 'T'], ['pie-vat', 'PIE VAT', 'V']];

function guideStep(no, title, body, extra = '') {
  return `<section class="b-prep__step"><span class="b-prep__no">${no}</span><div><h3>${title}</h3><p>${body}</p>${extra}</div></section>`;
}

function render() {
  const plats = PLATS.map(([id, name, letter]) => `<li>${logoHtml(id, letter, 'b-prep__plogo')}<span>${name}</span></li>`).join('');
  return `<div class="b-prep b-prep--guide">
    <div class="b-prep__intro"><h2 data-k="${'prep.g.title'}">${tx('prep.g.title')}</h2><p data-k="${'prep.g.lead'}">${tx('prep.g.lead')}</p></div>
    ${guideStep(1, tx('prep.g.s1.t'), tx('prep.g.s1.p'))}
    ${guideStep(2, tx('prep.g.s2.t'), tx('prep.g.s2.p'))}
    ${guideStep(3, tx('prep.g.s3.t'), tx('prep.g.s3.p'), `<ul class="b-prep__plats">${plats}</ul><p class="b-prep__note" data-k="${'prep.g.s3.note'}">${tx('prep.g.s3.note')}</p>`)}
    <section class="b-prep__tips2"><h3 data-k="${'home.tipsTitle'}">${tx('home.tipsTitle')}</h3><p data-k="${'home.tipRoaming'}">${tx('home.tipRoaming')}</p><p data-k="${'home.tipEsim'}">${tx('home.tipEsim')}</p></section>
  </div>`;
}

export default {
  id: 'content-prepare',
  i18n,
  render,
  actions: {
    'prep-lazy-go': async (el) => {
      hideOverlay();
      location.hash = `#/learn/${el.dataset.id}`;
    },
    'prep-lazy-open': async () => {
      setFlag('lazyPackSeen', true);
      showOverlay(lazySheet());
      await redraw();
    },
    'prep-vjw-toggle': async () => {
      await mutateVault((vault) => {
        vault.vjwAccount = !vault.vjwAccount;
        return vault;
      });
      await redraw();
    }
  }
};
