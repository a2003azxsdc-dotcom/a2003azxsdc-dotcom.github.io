// 內容區｜準備出發：開頭說明＋「出發前必辦清單」。
import { mutateVault } from '../../js/store.js?v=tfc-test-2026-12-15-1';
import { redraw } from '../../js/bus.js?v=tfc-test-2026-12-15-1';
import { tx } from '../../js/blocks.js?v=tfc-test-2026-12-15-1';
import { t } from '../../js/i18n.js?v=tfc-test-2026-12-15-1';
import { esc } from '../../js/util.js?v=tfc-test-2026-12-15-1';
import { prepareChecks, VJW_URL } from '../_shared/checks.js?v=tfc-test-2026-12-15-1';
import { ic } from '../_shared/icons.js?v=tfc-test-2026-12-15-1';
import i18n from './i18n.js?v=tfc-test-2026-12-15-1';

function status(done, action = '') {
  const tag = action ? 'button type="button" data-action="' + action + '"' : 'span';
  const close = action ? 'button' : 'span';
  return `<${tag} class="b-prep__st ${done ? 'is-done' : ''}" aria-label="${done ? tx('prep.done') : tx('prep.todo')}">${done ? ic.check : ''}</${close}>`;
}

function row({ done, title, sub, right, statusAction = '' }) {
  return `<div class="b-prep__item">${status(done, statusAction)}<div><div class="b-prep__t">${title}</div><div class="b-prep__s">${sub}</div></div><div class="b-prep__right">${right}</div></div>`;
}

const doneBadge = () => `<span class="b-prep__badge">${tx('prep.done')}</span>`;

function render(ctx) {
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
      title: `<span class="b-prep__logo">${name.slice(0, 1)}</span>${name}`,
      sub: item.done ? tx('prep.platSaved', { id: item.detail }) : tx('prep.platTodo'),
      right: item.done ? doneBadge() : `<button type="button" class="b-prep__go" data-action="open-site" data-url="${esc(item.platform.officialUrl)}" data-platform="${item.platform.id}">${tx('prep.register')}${ic.ext}</button>`
    });
  }).join('');
  return `<div class="b-prep">
    <div class="b-prep__explain"><strong>${ic.doc}${tx('prep.explainTitle')}</strong><p>${tx('prep.explainBody')}</p></div>
    <section class="b-prep__doc">
      <div class="b-prep__head"><h2>${tx('prep.listTitle')}</h2><span class="b-prep__cnt">${tx('prep.count', { n: doneCount, total: checks.length })}</span></div>
      <div class="b-prep__prog"><span style="width:${Math.round((doneCount / Math.max(1, checks.length)) * 100)}%"></span></div>
      ${row({
        done: pass.done,
        title: tx('prep.passport'),
        sub: pass.done ? tx('prep.passportSaved', { name: pass.detail }) : tx('prep.passportTodo'),
        right: pass.done ? `<a class="b-prep__go is-ghost" href="#/profile">${tx('prep.view')}</a>` : `<a class="b-prep__go" href="#/profile">${tx('prep.fill')}${ic.chev}</a>`
      })}
      ${row({
        done: vjw.done,
        statusAction: 'prep-vjw-toggle',
        title: `<span class="b-prep__logo is-vjw">V</span>${tx('prep.vjw')}`,
        sub: vjw.done ? tx('prep.vjwDone') : tx('prep.vjwTodo'),
        right: vjw.done ? doneBadge() : `<button type="button" class="b-prep__go" data-action="open-site" data-url="${VJW_URL}">${tx('prep.vjwGo')}${ic.ext}</button><button type="button" class="b-prep__mark" data-action="prep-vjw-toggle">${tx('prep.vjwMark')}</button>`
      })}
      <div class="b-prep__group">
        <div class="b-prep__group-h"><span>${tx('prep.platTitle', { n: plats.length })}</span><span>${tx('prep.platCount', { n: platDone, total: plats.length })}</span></div>
        ${platRows}
        <a class="b-prep__save" href="#/accounts">${tx('prep.saveAccounts')}${ic['chev-r']}</a>
      </div>
    </section>
    <details class="b-prep__tips"><summary>${tx('home.tipsTitle')}</summary><p>${tx('home.tipRoaming')}</p><p>${tx('home.tipEsim')}</p></details>
  </div>`;
}

export default {
  id: 'content-prepare',
  i18n,
  render,
  actions: {
    'prep-vjw-toggle': async () => {
      await mutateVault((vault) => {
        vault.vjwAccount = !vault.vjwAccount;
        return vault;
      });
      await redraw();
    }
  }
};
