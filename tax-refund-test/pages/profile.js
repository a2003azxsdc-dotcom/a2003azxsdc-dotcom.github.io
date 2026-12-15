// 子頁面：護照與個人資料（填寫／檢視）、備份
import { STATUS_TABS, estimateYen, hasRealReceipt, receiptStatus, tabOf } from '../js/domain.js?v=tfc-test-2026-12-15-5';
import { icons } from '../js/icons.js?v=tfc-test-2026-12-15-5';
import { getLang, t } from '../js/i18n.js?v=tfc-test-2026-12-15-5';
import { state } from '../js/state.js?v=tfc-test-2026-12-15-5';
import { esc, formatDate, formatYen, todayISO } from '../js/util.js?v=tfc-test-2026-12-15-5';
import { backupCard, badge, englishName, field, gapBox, tx, vault } from './parts.js?v=tfc-test-2026-12-15-5';

export function render() {
  const data = vault();
  const draft = state.ui.profileDraft || data.profile;
  const viewing = data.profile.saved && state.ui.editing !== true;
  if (viewing) {
    const p = data.profile;
    return `<section class="card"><p class="eyebrow" data-k="${'stage.1'}">${tx('stage.1')}</p><h2 data-k="${'profile.savedTitle'}">${tx('profile.savedTitle')}</h2>
      <dl class="kvs"><dt data-k="${'profile.name'}">${tx('profile.name')}</dt><dd>${esc(englishName(p))}</dd>
      <dt data-k="${'profile.passportNo'}">${tx('profile.passportNo')}</dt><dd>${esc(p.passportNo)}</dd>
      <dt data-k="${'profile.email'}">${tx('profile.email')}</dt><dd>${esc(p.email)}</dd>
      <dt data-k="${'profile.addressEn'}">${tx('profile.addressEn')}</dt><dd>${esc(p.addressEn)}</dd></dl>
      <div class="row"><button type="button" class="btn" data-action="edit-profile" data-k="${'profile.edit'}">${tx('profile.edit')}</button><a class="btn-ghost" href="#/accounts" data-k="${'profile.toAccounts'}">${tx('profile.toAccounts')}</a></div>
      <div id="profile-gaps">${gapBox(p)}</div>
    </section>${backupCard()}`;
  }
  return `<form id="profile-form">
    <section class="card">
      <p class="eyebrow" data-k="${'stage.1'}">${tx('stage.1')}</p>
      <h2 data-k="${'profile.title'}">${tx('profile.title')}</h2>
      <p class="prose" data-k="${'profile.lead'}">${tx('profile.lead')}</p>
      <a class="text-link" href="#/learn/passport" data-k="${'profile.how'}">${tx('profile.how')}</a>
      <button type="button" class="btn" data-action="pick-passport" data-k="${'profile.ocr'}">${tx('profile.ocr')}</button>
      <input id="passport-file" type="file" accept="image/*" capture="environment" hidden>
      <p class="callout" data-ocr-status ${state.ui.ocrStatus ? '' : 'hidden'}>${state.ui.ocrStatus ? tx(`ocr.${state.ui.ocrStatus}`) : ''}</p>
      <details><summary data-k="${'profile.mrzToggle'}">${tx('profile.mrzToggle')}</summary>
        <label class="field"><span data-k="${'profile.mrz'}">${tx('profile.mrz')}</span><textarea id="mrz-paste" rows="3" placeholder="P<..."></textarea></label>
        <button type="button" class="btn-ghost" data-action="apply-mrz" data-k="${'profile.mrzApply'}">${tx('profile.mrzApply')}</button>
      </details>
    </section>
    <section class="card">
      <h2 data-k="${'profile.passport'}">${tx('profile.passport')}</h2>
      <div class="grid-2">${field('surname', 'profile.surname', draft.surname, { placeholder: 'CHEN' })}${field('givenNames', 'profile.given', draft.givenNames, { placeholder: 'MEI LING' })}</div>
      ${field('passportNo', 'profile.passportNo', draft.passportNo)}
      ${field('nationality', 'profile.nationality', draft.nationality, { placeholder: 'TWN', hint: 'profile.natHint' })}
      <div class="grid-2">${field('dob', 'profile.dob', draft.dob, { type: 'date' })}${field('expiry', 'profile.expiry', draft.expiry, { type: 'date' })}</div>
      ${field('sex', 'profile.sex', draft.sex, { placeholder: 'F' })}
    </section>
    <section class="card">
      <h2 data-k="${'profile.mailTitle'}">${tx('profile.mailTitle')}</h2>
      ${field('email', 'profile.email', draft.email, { type: 'email', placeholder: 'you@example.com' })}
    </section>
    <section class="card">
      <h2 data-k="${'profile.addrTitle'}">${tx('profile.addrTitle')}</h2>
      <p class="muted" data-k="${'profile.addrLead'}">${tx('profile.addrLead')}</p>
      ${field('addressZh', 'profile.addressZh', draft.addressZh, { kind: 'area', placeholder: '110臺北市大安區信義路五段7號' })}
      <button type="button" class="btn-ghost" data-action="convert-tw" data-k="${'profile.convert'}">${tx('profile.convert')}</button>
      ${field('addressEn', 'profile.addressEn', draft.addressEn, { kind: 'area', hint: 'profile.addrHint' })}
    </section>
    <div id="profile-gaps">${gapBox(draft)}</div>
    <button class="btn btn-block" type="submit" data-action="save-profile" data-k="${'profile.save'}">${tx('profile.save')}</button>
  </form>${backupCard()}`;
}
