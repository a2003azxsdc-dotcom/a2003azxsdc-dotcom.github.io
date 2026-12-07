/**
 * Main Application Controller — Japan Tax-Refund Manager (Antigravity)
 */

import { initI18n, setLanguage, getLanguage, SUPPORTED_LANGS, t } from './i18n.js';
import {
  initStorage,
  getPersistenceStatus,
  saveRecord,
  loadRecord,
  listCollection,
  deleteRecord,
  compressImageFile
} from './storage.js';
import { parseTD3, scanPassportPhoto } from './mrz.js';
import { convertTaiwanAddress } from './tw-address.js';
import { GuideCarouselController } from './carousels.js';
import { buildTripIcs, downloadIcsFile } from './ics.js';

const DEFAULT_PROFILE = {
  surname: '',
  givenNames: '',
  passportNumber: '',
  nationality: 'TWN',
  birthDate: '',
  sex: 'M',
  expiryDate: '',
  refundEmail: '',
  addressZh: '',
  addressEn: ''
};

const DEFAULT_SETTINGS = {
  lang: 'zh-TW',
  activeStage: 1,
  vjwRegistered: false,
  vjwStickerScanned: false,
  departDate: '',
  returnDate: '',
  returnTime: '14:00',
  refundMethod: 'card',
  departureAirport: 'NRT',
  airportTab: 'vjw',
  customOfficialUrl: ''
};

const state = {
  config: null,
  profile: { ...DEFAULT_PROFILE },
  settings: { ...DEFAULT_SETTINGS },
  platforms: {}, // map platformId -> { id, loginId, note, password, registered }
  receipts: [],  // array of receipt objects
  receiptFilter: 'all',
  draftReceipt: {
    photoDataUrl: '',
    productPhotoDataUrl: '',
    qrUrl: '',
    date: new Date().toISOString().slice(0, 10),
    shop: '',
    amount: '',
    category: 'general',
    packed: false
  },
  ocrState: null, // { type: 'info'|'ok'|'warn'|'error', text, rawLines? }
  addressMeta: { fallbackSegments: [], converted: false },
  quickPasteNextIdx: 0,
  lastCopiedIdx: -1,
  showInspectionList: false,
  customsFeedback: null,
  globalError: null
};

let carouselCtrl = null;
let toastTimer = null;

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function showToast(msg) {
  const el = document.getElementById('app-toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

function showGlobalError(msg) {
  state.globalError = msg;
  renderGlobalError();
}

function clearGlobalError() {
  state.globalError = null;
  renderGlobalError();
}

function renderGlobalError() {
  const slot = document.getElementById('global-error-slot');
  if (!slot) return;
  if (!state.globalError) {
    slot.innerHTML = '';
    return;
  }
  slot.innerHTML = `
    <div class="error-banner" role="alert">
      <span>${esc(state.globalError)}</span>
      <button type="button" class="icon-close-btn" id="btn-dismiss-error" aria-label="${esc(t('app.close'))}">✕</button>
    </div>
  `;
  const btn = document.getElementById('btn-dismiss-error');
  if (btn) btn.addEventListener('click', clearGlobalError);
}

async function copyText(text, label) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    showToast(t('app.copied', { label }));
    return true;
  } catch (err) {
    showGlobalError(err.message || 'Clipboard copy failed');
    return false;
  }
}

function isProfileComplete() {
  const p = state.profile;
  return Boolean(
    p.surname.trim() &&
    p.givenNames.trim() &&
    p.passportNumber.trim() &&
    p.refundEmail.trim() &&
    p.addressEn.trim()
  );
}

function hasAnyPlatformRecorded() {
  return Object.values(state.platforms).some((pl) => pl && (pl.registered || (pl.loginId && pl.loginId.trim())));
}

function isPlatformUnlocked() {
  return state.receipts.length >= 1;
}

function todayIso() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function daysBetween(isoA, isoB) {
  const a = new Date(`${isoA}T00:00:00`);
  const b = new Date(`${isoB}T00:00:00`);
  return Math.round((b - a) / 86400000);
}

async function persistSettings(patch) {
  const next = { ...state.settings, ...patch };
  try {
    const saved = await saveRecord('settings', 'main', next);
    state.settings = saved;
    clearGlobalError();
    return true;
  } catch (err) {
    showGlobalError(t('app.saveError', { msg: err.message }));
    return false;
  }
}

/* -------------------- Header & Navigation -------------------- */

function renderChrome() {
  document.title = `${t('app.title')} — ${t('app.badge')}`;
  document.getElementById('header-title').textContent = t('app.title');
  document.getElementById('agy-badge').textContent = t('app.badge');
  document.getElementById('btn-open-guides').textContent = t('app.guidesBtn');
  document.getElementById('btn-open-sources').textContent = t('app.sourcesBtn');

  const langSel = document.getElementById('lang-select');
  langSel.innerHTML = SUPPORTED_LANGS.map((l) =>
    `<option value="${l.code}" ${l.code === getLanguage() ? 'selected' : ''}>${l.short}</option>`
  ).join('');

  const zBar = document.getElementById('zero-finance-bar');
  const persisted = getPersistenceStatus();
  zBar.innerHTML = `
    <div>${esc(t('app.zeroFinanceBanner'))}</div>
    <div class="storage-pill">● ${esc(persisted ? t('app.storagePersisted') : t('app.storageStandard'))} (AES-GCM · IndexedDB)</div>
  `;

  const main = document.getElementById('app-main');
  main.classList.toggle('stage-3-wide', state.settings.activeStage === 3);

  const nav = document.getElementById('bottom-nav');
  const stages = [
    { id: 1, title: t('nav.stage1'), sub: t('nav.stage1Sub') },
    { id: 2, title: t('nav.stage2'), sub: t('nav.stage2Sub') },
    { id: 3, title: t('nav.stage3'), sub: t('nav.stage3Sub') }
  ];
  nav.innerHTML = stages.map((st) => `
    <button type="button" class="nav-btn ${state.settings.activeStage === st.id ? 'active' : ''}" data-nav-stage="${st.id}" aria-current="${state.settings.activeStage === st.id ? 'page' : 'false'}">
      <span class="nav-step-badge">${st.id}</span>
      <span class="nav-label">${esc(st.title)}</span>
      <span class="nav-sub">${esc(st.sub)}</span>
    </button>
  `).join('');

  renderSmartBanner();
}

function renderSmartBanner() {
  const slot = document.getElementById('smart-banner-slot');
  if (!slot) return;

  const today = todayIso();
  const unboundCount = state.receipts.filter((r) => r.status === 'unbound').length;
  const customsCount = state.receipts.filter((r) => r.status === 'customs').length;
  const waitingCount = state.receipts.filter((r) => r.status === 'waiting').length;

  let banner = null;

  // Priority 1: Return day or customs pending on return day
  if (state.settings.returnDate && today === state.settings.returnDate && customsCount > 0) {
    banner = {
      level: 'critical',
      text: t('banner.returnToday'),
      cta: t('banner.returnTodayCta'),
      action: () => switchStage(3)
    };
  } else if (state.settings.returnDate && daysBetween(state.settings.returnDate, today) >= 14 && waitingCount > 0) {
    banner = {
      level: 'warn',
      text: t('banner.refundCheck14d', { count: waitingCount }),
      cta: t('banner.refundCheck14dCta'),
      action: () => {
        state.receiptFilter = 'waiting';
        switchStage(2);
      }
    };
  } else if (!isProfileComplete()) {
    banner = {
      level: 'info',
      text: t('banner.missingProfile'),
      cta: t('banner.missingProfileCta'),
      action: () => {
        switchStage(1);
        setTimeout(() => document.getElementById('passport-form-card')?.scrollIntoView({ behavior: 'smooth' }), 60);
      }
    };
  } else if (state.settings.departDate && today === state.settings.departDate && !state.settings.vjwStickerScanned) {
    banner = {
      level: 'warn',
      text: t('banner.arrivalVjw'),
      cta: t('banner.arrivalVjwCta'),
      action: () => switchStage(3)
    };
  } else if (unboundCount > 0) {
    banner = {
      level: 'warn',
      text: t('banner.pendingBind', { count: unboundCount }),
      cta: t('banner.pendingBindCta'),
      action: () => {
        state.receiptFilter = 'unbound';
        switchStage(2);
      }
    };
  } else if (customsCount > 0) {
    banner = {
      level: 'warn',
      text: t('banner.pendingCustoms', { count: customsCount }),
      cta: t('banner.pendingCustomsCta'),
      action: () => {
        state.receiptFilter = 'customs';
        switchStage(2);
      }
    };
  } else if (isProfileComplete() && state.settings.vjwRegistered && hasAnyPlatformRecorded()) {
    banner = {
      level: 'ok',
      text: t('banner.readyToGo'),
      cta: null
    };
  }

  if (!banner) {
    slot.innerHTML = '';
    return;
  }

  slot.innerHTML = `
    <div class="smart-banner level-${banner.level}">
      <div class="smart-banner-text">${esc(banner.text)}</div>
      ${banner.cta ? `<button type="button" class="smart-banner-cta" id="btn-smart-cta">${esc(banner.cta)}</button>` : ''}
    </div>
  `;
  const ctaEl = document.getElementById('btn-smart-cta');
  if (ctaEl && banner.action) {
    ctaEl.addEventListener('click', banner.action);
  }
}

/* -------------------- Stage 1: Profile, OCR, Taiwan Address, Platforms -------------------- */

function renderStage1() {
  const root = document.getElementById('stage-root');
  const p = state.profile;
  const s = state.settings;

  const check1 = isProfileComplete();
  const check2 = Boolean(s.vjwRegistered);
  const check3 = hasAnyPlatformRecorded();
  const doneCount = [check1, check2, check3].filter(Boolean).length;
  const pct = Math.round((doneCount / 3) * 100);

  const ocrHtml = state.ocrState ? `
    <div class="ocr-status-box ${state.ocrState.type}">
      <div>${esc(state.ocrState.text)}</div>
      ${state.ocrState.rawLines && state.ocrState.rawLines.length
        ? `<div class="mrz-mono">${esc(state.ocrState.rawLines.join('\n'))}</div>`
        : ''}
    </div>
  ` : '';

  let addrStatusHtml = '';
  if (p.addressZh.trim()) {
    if (state.addressMeta.fallbackSegments.length > 0) {
      const pills = state.addressMeta.fallbackSegments
        .map((seg) => `<span class="fallback-pill">${esc(seg.original)} → ${esc(seg.romanized)}</span>`)
        .join('');
      addrStatusHtml = `
        <div class="address-status warn">
          <div>⚠ ${esc(t('stage1.twAddressFallbackWarn'))}</div>
          <div>${pills}</div>
        </div>
      `;
    } else if (p.addressEn.trim()) {
      addrStatusHtml = `<div class="address-status ok">✓ ${esc(t('stage1.twAddressVerified'))}</div>`;
    }
  }

  const platformsList = (state.config?.platforms || []).map((pl) => {
    const saved = state.platforms[pl.id] || { id: pl.id, loginId: '', note: '', password: '', registered: false };
    const merchants = (pl.merchantsSpec || []).map((m) => `<span class="merchant-chip">${esc(m)}</span>`).join('');
    return `
      <div class="platform-card" data-platform-card="${pl.id}">
        <div class="platform-header">
          <span class="platform-badge" style="background:${pl.badgeColor}">${esc(pl.name)}</span>
          ${saved.registered
            ? `<span class="tag-pill registered">✓ ${esc(t('stage1.platformRegistered'))}</span>`
            : `<span class="tag-pill unverified">${esc(t('app.unverifiedTag'))} URL</span>`}
        </div>
        <p class="card-desc" style="margin-bottom:6px;">${esc(t(pl.specialNoteKey))}</p>
        <div style="font-size:11.5px;color:var(--ink-muted);">${esc(t('stage1.platformMerchants'))}</div>
        <div class="merchant-chips">${merchants}</div>
        <div class="field-hint" style="margin-bottom:10px;">${esc(t('stage1.platformUrlPending'))}</div>
        ${pl.id === 'j-taxrefund' ? `<div class="notice-callout" style="margin-bottom:10px;">${esc(t('stage1.jtaxIdReminder'))}</div>` : ''}

        <div class="field">
          <label for="pl-id-${pl.id}">${esc(t('stage1.platformLoginId'))}</label>
          <input type="text" id="pl-id-${pl.id}" value="${esc(saved.loginId)}" placeholder="${esc(t('stage1.platformLoginIdPh'))}" autocomplete="off">
        </div>
        <div class="field">
          <label for="pl-note-${pl.id}">${esc(t('stage1.platformNote'))}</label>
          <input type="text" id="pl-note-${pl.id}" value="${esc(saved.note)}" placeholder="${esc(t('stage1.platformNotePh'))}">
        </div>
        <div class="field">
          <label for="pl-pw-${pl.id}">${esc(t('stage1.platformPassword'))}</label>
          <input type="password" id="pl-pw-${pl.id}" value="${esc(saved.password)}" autocomplete="new-password">
        </div>
        <label class="checklist-item" style="border:none;padding:4px 0 10px;">
          <input type="checkbox" id="pl-reg-${pl.id}" ${saved.registered ? 'checked' : ''}>
          <span>${esc(t('stage1.platformRegistered'))}</span>
        </label>
        <button type="button" class="btn btn-outline btn-sm btn-block" data-save-platform="${pl.id}">
          ${esc(t('stage1.platformSaveBtn'))} (${esc(pl.name)})
        </button>
      </div>
    `;
  }).join('');

  root.innerHTML = `
    <div class="stage-head">
      <h2>${esc(t('stage1.heading'))}</h2>
      <p>${esc(t('stage1.desc'))}</p>
      <div class="guide-chip-row">
        <button type="button" class="guide-trigger" data-open-carousel="passport">📖 ${esc(t('stage1.guidePassport'))}</button>
        <button type="button" class="guide-trigger" data-open-carousel="platform">📖 ${esc(t('stage1.guidePlatform'))}</button>
      </div>
    </div>

    <!-- Pre-trip Readiness & Trip Dates -->
    <section class="card">
      <div class="card-title">
        <span>${esc(t('stage1.readinessTitle'))}</span>
        <span class="tag-pill ${doneCount === 3 ? 'registered' : ''}">${esc(t('stage1.readinessCount', { done: doneCount, total: 3 }))}</span>
      </div>
      <div class="progress-track">
        <div class="progress-fill ${doneCount === 3 ? 'done' : ''}" style="width:${pct}%"></div>
      </div>
      <div class="checklist-item">
        <input type="checkbox" disabled ${check1 ? 'checked' : ''}>
        <span>${esc(t('stage1.checkProfile'))}</span>
      </div>
      <label class="checklist-item">
        <input type="checkbox" id="chk-vjw-reg" ${check2 ? 'checked' : ''}>
        <span>${esc(t('stage1.checkVjw'))}</span>
      </label>
      <div class="checklist-item">
        <input type="checkbox" disabled ${check3 ? 'checked' : ''}>
        <span>${esc(t('stage1.checkPlatform'))}</span>
      </div>
      <div class="tips-box">
        <strong>${esc(t('stage1.checkTips'))}</strong>
        <ul>
          <li>${esc(t('stage1.tipRoaming'))}</li>
          <li>${esc(t('stage1.tipWifi'))}</li>
        </ul>
      </div>
    </section>

    <!-- Passport OCR Card -->
    <section class="card">
      <h3 class="card-title">${esc(t('stage1.ocrTitle'))}</h3>
      <p class="card-desc">${esc(t('stage1.ocrDesc'))}</p>
      <input type="file" id="passport-photo-input" accept="image/*" capture="environment" hidden>
      <button type="button" class="btn btn-primary btn-block" id="btn-passport-ocr">
        📷 ${esc(t('stage1.ocrCameraBtn'))}
      </button>
      <div id="ocr-status-slot">${ocrHtml}</div>
      <details class="manual-mrz">
        <summary>${esc(t('stage1.ocrManualToggle'))}</summary>
        <div class="field" style="margin-top:8px;">
          <textarea id="manual-mrz-input" class="mrz-textarea" rows="3" placeholder="${esc(t('stage1.ocrManualPlaceholder'))}"></textarea>
        </div>
        <button type="button" class="btn btn-secondary btn-sm btn-block" id="btn-parse-manual-mrz">
          ${esc(t('stage1.ocrParseBtn'))}
        </button>
      </details>
    </section>

    <!-- ONE Clean Passport + Email + Taiwan Address Form (NO per-field copy buttons!) -->
    <section class="card" id="passport-form-card">
      <h3 class="card-title">${esc(t('stage1.formTitle'))}</h3>
      <p class="card-desc">${esc(t('stage1.formHint'))}</p>
      <form id="passport-form" novalidate>
        <div class="field-grid-2">
          <div class="field" data-field="surname">
            <label for="f-surname">${esc(t('stage1.surname'))} *</label>
            <input type="text" id="f-surname" name="surname" value="${esc(p.surname)}" placeholder="CHEN" autocapitalize="characters" required>
          </div>
          <div class="field" data-field="givenNames">
            <label for="f-given">${esc(t('stage1.givenNames'))} *</label>
            <input type="text" id="f-given" name="givenNames" value="${esc(p.givenNames)}" placeholder="XIAO MING" autocapitalize="characters" required>
          </div>
        </div>

        <div class="field-grid-2">
          <div class="field" data-field="passportNumber">
            <label for="f-passport">${esc(t('stage1.passportNumber'))} *</label>
            <input type="text" id="f-passport" name="passportNumber" value="${esc(p.passportNumber)}" placeholder="300000000" autocapitalize="characters" required>
          </div>
          <div class="field" data-field="nationality">
            <label for="f-nationality">${esc(t('stage1.nationality'))}</label>
            <input type="text" id="f-nationality" name="nationality" value="${esc(p.nationality)}" placeholder="TWN" maxlength="3" autocapitalize="characters">
          </div>
        </div>

        <div class="field-grid-2">
          <div class="field" data-field="birthDate">
            <label for="f-dob">${esc(t('stage1.birthDate'))}</label>
            <input type="date" id="f-dob" name="birthDate" value="${esc(p.birthDate)}">
          </div>
          <div class="field" data-field="sex">
            <label for="f-sex">${esc(t('stage1.sex'))}</label>
            <select id="f-sex" name="sex">
              <option value="M" ${p.sex === 'M' ? 'selected' : ''}>${esc(t('stage1.sexM'))}</option>
              <option value="F" ${p.sex === 'F' ? 'selected' : ''}>${esc(t('stage1.sexF'))}</option>
              <option value="X" ${p.sex === 'X' ? 'selected' : ''}>${esc(t('stage1.sexX'))}</option>
            </select>
          </div>
        </div>

        <div class="field" data-field="expiryDate">
          <label for="f-expiry">${esc(t('stage1.expiryDate'))}</label>
          <input type="date" id="f-expiry" name="expiryDate" value="${esc(p.expiryDate)}">
        </div>

        <div class="field" data-field="refundEmail">
          <label for="f-email">${esc(t('stage1.refundEmail'))} *</label>
          <input type="email" id="f-email" name="refundEmail" value="${esc(p.refundEmail)}" placeholder="traveler@example.com" required>
        </div>

        <div class="field" data-field="addressZh">
          <label for="f-addr-zh">${esc(t('stage1.twAddressZh'))}</label>
          <input type="text" id="f-addr-zh" name="addressZh" value="${esc(p.addressZh)}" placeholder="${esc(t('stage1.twAddressPlaceholder'))}">
          <div id="addr-status-slot">${addrStatusHtml}</div>
        </div>

        <div class="field" data-field="addressEn">
          <label for="f-addr-en">${esc(t('stage1.twAddressEn'))} *</label>
          <textarea id="f-addr-en" name="addressEn" rows="2" required>${esc(p.addressEn)}</textarea>
          <p class="field-hint">${esc(t('stage1.nonTwHint'))}</p>
        </div>

        <button type="submit" class="btn btn-primary btn-block" id="btn-save-profile">
          🔒 ${esc(t('stage1.saveProfileBtn'))}
        </button>
      </form>
    </section>

    <!-- Trip Dates & ICS Export -->
    <section class="card">
      <h3 class="card-title">${esc(t('stage1.tripTitle'))}</h3>
      <div class="field-grid-2">
        <div class="field">
          <label for="s-depart">${esc(t('stage1.departDate'))}</label>
          <input type="date" id="s-depart" value="${esc(s.departDate)}">
        </div>
        <div class="field">
          <label for="s-return">${esc(t('stage1.returnDate'))}</label>
          <input type="date" id="s-return" value="${esc(s.returnDate)}">
        </div>
      </div>
      <div class="field">
        <label for="s-return-time">${esc(t('stage1.returnTime'))}</label>
        <input type="time" id="s-return-time" value="${esc(s.returnTime || '14:00')}">
      </div>
      <button type="button" class="btn btn-secondary btn-block" id="btn-export-ics">
        📅 ${esc(t('stage1.exportIcs'))}
      </button>
      <p class="field-hint">${esc(t('stage1.icsHint'))}</p>
    </section>

    <!-- Guided Pre-Registration on Japanese Refund Platforms -->
    <section class="card">
      <h3 class="card-title">${esc(t('stage1.platformsTitle'))}</h3>
      <div class="notice-callout">${esc(t('stage1.platformsNotice'))}</div>
      ${platformsList}
    </section>
  `;

  bindStage1Events();
}

function applyParsedMrzToForm(parsed) {
  if (!parsed || !parsed.ok) {
    state.ocrState = { type: 'error', text: t('stage1.ocrErrorNotFound') };
    renderStage1();
    return;
  }

  const f = parsed.fields;
  // Prefill current form inputs for user confirmation (does NOT auto-save!)
  state.profile = {
    ...state.profile,
    surname: f.surname || state.profile.surname,
    givenNames: f.givenNames || state.profile.givenNames,
    passportNumber: f.passportNumber || state.profile.passportNumber,
    nationality: f.nationality || state.profile.nationality,
    birthDate: f.birthDate || state.profile.birthDate,
    sex: f.sex || state.profile.sex,
    expiryDate: f.expiryDate || state.profile.expiryDate
  };

  if (parsed.allValid) {
    state.ocrState = {
      type: 'ok',
      text: t('stage1.ocrSuccessValid'),
      rawLines: parsed.rawLines
    };
  } else {
    state.ocrState = {
      type: 'warn',
      text: t('stage1.ocrSuccessWarn', { fields: parsed.failedChecks.join(', ') || 'length' }),
      rawLines: parsed.rawLines
    };
  }
  renderStage1();
  document.getElementById('passport-form-card')?.scrollIntoView({ behavior: 'smooth' });
}

function bindStage1Events() {
  // VJW registration checkbox
  const chkVjw = document.getElementById('chk-vjw-reg');
  if (chkVjw) {
    chkVjw.addEventListener('change', async () => {
      await persistSettings({ vjwRegistered: chkVjw.checked });
      renderStage1();
      renderSmartBanner();
    });
  }

  // Passport photo OCR
  const photoInput = document.getElementById('passport-photo-input');
  const ocrBtn = document.getElementById('btn-passport-ocr');
  if (ocrBtn && photoInput) {
    ocrBtn.addEventListener('click', () => photoInput.click());
    photoInput.addEventListener('change', async () => {
      const file = photoInput.files && photoInput.files[0];
      if (!file) return;
      const slot = document.getElementById('ocr-status-slot');
      const setInlineStatus = (txt, type = 'info') => {
        if (slot) slot.innerHTML = `<div class="ocr-status-box ${type}">${esc(txt)}</div>`;
      };
      setInlineStatus(t('stage1.ocrStatusLoading'), 'info');
      try {
        const parsed = await scanPassportPhoto(file, ({ phase, progress }) => {
          const pct = Math.round((progress || 0) * 100);
          if (phase === 'loading') {
            setInlineStatus(t('stage1.ocrStatusLoading'), 'info');
          } else {
            setInlineStatus(t('stage1.ocrStatusProcessing', { pct }), 'info');
          }
        });
        applyParsedMrzToForm(parsed);
      } catch (err) {
        state.ocrState = {
          type: 'error',
          text: t('stage1.ocrErrorEngine', { msg: err.message || String(err) })
        };
        renderStage1();
      } finally {
        photoInput.value = '';
      }
    });
  }

  // Manual MRZ paste parser
  const parseManualBtn = document.getElementById('btn-parse-manual-mrz');
  if (parseManualBtn) {
    parseManualBtn.addEventListener('click', () => {
      const raw = document.getElementById('manual-mrz-input')?.value || '';
      const parsed = parseTD3(raw);
      applyParsedMrzToForm(parsed);
    });
  }

  // Live Taiwan address conversion
  const addrZhEl = document.getElementById('f-addr-zh');
  const addrEnEl = document.getElementById('f-addr-en');
  const addrSlot = document.getElementById('addr-status-slot');
  if (addrZhEl && addrEnEl) {
    addrZhEl.addEventListener('input', () => {
      const res = convertTaiwanAddress(addrZhEl.value);
      addrEnEl.value = res.english;
      state.addressMeta = {
        fallbackSegments: res.fallbackSegments,
        converted: Boolean(res.english)
      };
      if (!addrZhEl.value.trim()) {
        addrSlot.innerHTML = '';
      } else if (res.fallbackSegments.length > 0) {
        const pills = res.fallbackSegments
          .map((seg) => `<span class="fallback-pill">${esc(seg.original)} → ${esc(seg.romanized)}</span>`)
          .join('');
        addrSlot.innerHTML = `
          <div class="address-status warn">
            <div>⚠ ${esc(t('stage1.twAddressFallbackWarn'))}</div>
            <div>${pills}</div>
          </div>
        `;
      } else if (res.english) {
        addrSlot.innerHTML = `<div class="address-status ok">✓ ${esc(t('stage1.twAddressVerified'))}</div>`;
      }
    });
  }

  // Auto-uppercase passport English name & number inputs
  ['f-surname', 'f-given', 'f-passport', 'f-nationality'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('blur', () => {
        el.value = el.value.trim().toUpperCase();
      });
    }
  });

  // ONE Save button for Passport + Email + Address form
  const form = document.getElementById('passport-form');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      form.querySelectorAll('.field').forEach((f) => f.classList.remove('has-error'));

      const nextProfile = {
        surname: form.surname.value.trim().toUpperCase(),
        givenNames: form.givenNames.value.trim().toUpperCase(),
        passportNumber: form.passportNumber.value.trim().toUpperCase(),
        nationality: (form.nationality.value.trim().toUpperCase() || 'TWN'),
        birthDate: form.birthDate.value,
        sex: form.sex.value,
        expiryDate: form.expiryDate.value,
        refundEmail: form.refundEmail.value.trim(),
        addressZh: form.addressZh.value.trim(),
        addressEn: form.addressEn.value.trim()
      };

      const missing = [];
      if (!nextProfile.surname) missing.push('surname');
      if (!nextProfile.givenNames) missing.push('givenNames');
      if (!nextProfile.passportNumber) missing.push('passportNumber');
      if (!nextProfile.refundEmail) missing.push('refundEmail');
      if (!nextProfile.addressEn) missing.push('addressEn');

      if (missing.length > 0) {
        missing.forEach((name) => form.querySelector(`[data-field="${name}"]`)?.classList.add('has-error'));
        form.querySelector(`[data-field="${missing[0]}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        showGlobalError(t('stage1.valRequired', { fields: missing.join(', ') }));
        return;
      }

      if (!/^[A-Z\s-]+$/.test(nextProfile.surname) || !/^[A-Z\s-]+$/.test(nextProfile.givenNames)) {
        form.querySelector('[data-field="surname"]')?.classList.add('has-error');
        form.querySelector('[data-field="givenNames"]')?.classList.add('has-error');
        showGlobalError(t('stage1.valUpperEn'));
        return;
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextProfile.refundEmail)) {
        form.querySelector('[data-field="refundEmail"]')?.classList.add('has-error');
        showGlobalError(t('stage1.valEmail'));
        return;
      }

      try {
        const verified = await saveRecord('profile', 'main', nextProfile);
        state.profile = verified;
        clearGlobalError();
        showToast(t('app.savedOk'));
        renderStage1();
        renderSmartBanner();
      } catch (err) {
        showGlobalError(t('app.saveError', { msg: err.message }));
      }
    });
  }

  // Trip dates persistence + ICS export
  const depEl = document.getElementById('s-depart');
  const retEl = document.getElementById('s-return');
  const timeEl = document.getElementById('s-return-time');
  const saveTripDates = async () => {
    await persistSettings({
      departDate: depEl?.value || '',
      returnDate: retEl?.value || '',
      returnTime: timeEl?.value || '14:00'
    });
    renderSmartBanner();
  };
  depEl?.addEventListener('change', saveTripDates);
  retEl?.addEventListener('change', saveTripDates);
  timeEl?.addEventListener('change', saveTripDates);

  document.getElementById('btn-export-ics')?.addEventListener('click', async () => {
    await saveTripDates();
    if (!state.settings.departDate && !state.settings.returnDate) {
      showGlobalError(t('stage1.icsNeedDate'));
      return;
    }
    const ics = buildTripIcs({
      departDate: state.settings.departDate,
      returnDate: state.settings.returnDate,
      returnTime: state.settings.returnTime,
      labels: {
        pre3Summary: t('ics.pre3Summary'),
        pre3Desc: t('ics.pre3Desc'),
        arriveSummary: t('ics.arriveSummary'),
        arriveDesc: t('ics.arriveDesc'),
        returnSummary: t('ics.returnSummary'),
        returnDesc: t('ics.returnDesc')
      }
    });
    downloadIcsFile(ics);
    showToast(t('stage1.icsExported'));
  });

  // Save platform accounts (Login ID, note, optional password, registered)
  document.querySelectorAll('[data-save-platform]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const pid = btn.dataset.savePlatform;
      const record = {
        id: pid,
        loginId: document.getElementById(`pl-id-${pid}`)?.value.trim() || '',
        note: document.getElementById(`pl-note-${pid}`)?.value.trim() || '',
        password: document.getElementById(`pl-pw-${pid}`)?.value || '',
        registered: Boolean(document.getElementById(`pl-reg-${pid}`)?.checked)
      };
      try {
        const verified = await saveRecord('platforms', pid, record);
        state.platforms[pid] = verified;
        clearGlobalError();
        showToast(t('app.savedOk'));
        renderStage1();
        renderSmartBanner();
      } catch (err) {
        showGlobalError(t('app.saveError', { msg: err.message }));
      }
    });
  });
}

/* -------------------- Stage 2: Scan Receipts, ¥5,000 Threshold, Unlock Platforms -------------------- */

async function tryDetectQrInFile(file) {
  if (typeof window.BarcodeDetector !== 'function') return '';
  try {
    const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
    const bitmap = await createImageBitmap(file);
    const codes = await detector.detect(bitmap);
    bitmap.close?.();
    if (codes && codes.length > 0 && codes[0].rawValue) {
      return codes[0].rawValue;
    }
  } catch (_err) {
    // Graceful silent fallback when BarcodeDetector is unsupported
  }
  return '';
}

function computeStoreDayThresholds() {
  const threshold = state.config?.taxThresholdJpy || 5000;
  const map = new Map();

  for (const r of state.receipts) {
    const shopNorm = r.shop.trim().toLowerCase();
    const key = `${r.date}__${shopNorm}`;
    if (!map.has(key)) {
      map.set(key, {
        date: r.date,
        shop: r.shop.trim(),
        general: 0,
        consumable: 0,
        total: 0,
        count: 0
      });
    }
    const g = map.get(key);
    const amt = Number(r.amount) || 0;
    if (r.category === 'consumable') g.consumable += amt;
    else g.general += amt;
    g.total += amt;
    g.count += 1;
  }

  return Array.from(map.values())
    .sort((a, b) => b.date.localeCompare(a.date) || a.shop.localeCompare(b.shop))
    .map((g) => ({
      ...g,
      threshold,
      met: g.total >= threshold,
      diff: Math.max(0, threshold - g.total),
      pct: Math.min(100, Math.round((g.total / threshold) * 100))
    }));
}

function renderStage2() {
  const root = document.getElementById('stage-root');
  const d = state.draftReceipt;
  const unlocked = isPlatformUnlocked();
  const groups = computeStoreDayThresholds();

  const thresholdHtml = groups.length === 0
    ? `<p class="card-desc" style="margin:0;">${esc(t('stage2.thresholdEmpty'))}</p>`
    : groups.map((g) => `
      <div class="threshold-group">
        <div class="threshold-top">
          <span>${esc(g.shop)}</span>
          <span style="color:${g.met ? 'var(--success)' : 'var(--warn)'}">¥${g.total.toLocaleString()}</span>
        </div>
        <div class="progress-track" style="margin:6px 0;">
          <div class="progress-fill ${g.met ? 'done' : ''}" style="width:${g.pct}%"></div>
        </div>
        <div class="threshold-meta">
          <span>${esc(g.date)} · ${g.met ? esc(t('stage2.thresholdMet')) : esc(t('stage2.thresholdNeed', { diff: g.diff.toLocaleString() }))}</span>
          <span>${esc(t('stage2.thresholdGeneral', { val: g.general.toLocaleString() }))} / ${esc(t('stage2.thresholdConsumable', { val: g.consumable.toLocaleString() }))}</span>
        </div>
      </div>
    `).join('');

  let unlockedSectionHtml = '';
  if (!unlocked) {
    unlockedSectionHtml = `
      <section class="locked-box" id="platform-locked-box">
        <div class="locked-icon">🔒</div>
        <h3>${esc(t('stage2.platformLockedTitle'))}</h3>
        <p>${esc(t('stage2.platformLockedDesc'))}</p>
      </section>
    `;
  } else {
    const totalAmt = state.receipts.reduce((acc, r) => acc + (Number(r.amount) || 0), 0);
    const pendingCount = state.receipts.filter((r) => r.status === 'unbound' || r.status === 'customs').length;
    const filtered = state.receiptFilter === 'all'
      ? state.receipts
      : state.receipts.filter((r) => r.status === state.receiptFilter);

    const statusLabelMap = {
      unbound: t('stage2.filterUnbound'),
      customs: t('stage2.filterCustoms'),
      waiting: t('stage2.filterWaiting'),
      refunded: t('stage2.filterRefunded')
    };

    const platformOptions = (selectedId) => {
      const opts = [`<option value="">${esc(t('stage2.platformUnassigned'))}</option>`];
      for (const pl of (state.config?.platforms || [])) {
        opts.push(`<option value="${pl.id}" ${selectedId === pl.id ? 'selected' : ''}>${esc(pl.name)}</option>`);
      }
      opts.push(`<option value="other" ${selectedId === 'other' ? 'selected' : ''}>Other</option>`);
      return opts.join('');
    };

    const cardsHtml = filtered
      .slice()
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((r) => `
        <article class="receipt-card" data-receipt-id="${esc(r.id)}">
          <div class="receipt-top">
            ${r.photoDataUrl
              ? `<img src="${r.photoDataUrl}" alt="" class="receipt-thumb">`
              : `<div class="receipt-thumb" style="display:flex;align-items:center;justify-content:center;font-size:22px;">🧾</div>`}
            <div class="receipt-info">
              <div class="receipt-shop">${esc(r.shop)}</div>
              <div class="receipt-sub">
                ${esc(r.date)} · ${esc(r.category === 'consumable' ? t('stage2.catConsumable').split('（')[0] : t('stage2.catGeneral').split('（')[0])}
              </div>
              <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
                <span class="receipt-amt">¥${Number(r.amount).toLocaleString()}</span>
                <span class="status-badge status-${esc(r.status)}">${esc(statusLabelMap[r.status] || r.status)}</span>
              </div>
            </div>
          </div>

          ${r.status === 'customs' ? `<div class="lock-warning-strip">🔒 ${esc(t('stage2.lockWarning'))}</div>` : ''}

          <div class="receipt-controls">
            <div>
              <label class="field-hint" style="display:block;margin-bottom:2px;">${esc(t('stage2.assignPlatform'))}</label>
              <select data-receipt-platform="${esc(r.id)}">${platformOptions(r.platformId)}</select>
            </div>
            <div>
              <label class="field-hint" style="display:block;margin-bottom:2px;">${esc(t('stage2.statusLabel'))}</label>
              <select data-receipt-status="${esc(r.id)}">
                <option value="unbound" ${r.status === 'unbound' ? 'selected' : ''}>${esc(t('stage2.filterUnbound'))}</option>
                <option value="customs" ${r.status === 'customs' ? 'selected' : ''}>${esc(t('stage2.filterCustoms'))}</option>
                <option value="waiting" ${r.status === 'waiting' ? 'selected' : ''}>${esc(t('stage2.filterWaiting'))}</option>
                <option value="refunded" ${r.status === 'refunded' ? 'selected' : ''}>${esc(t('stage2.filterRefunded'))}</option>
              </select>
            </div>
          </div>

          <div class="receipt-actions">
            <label style="display:inline-flex;align-items:center;gap:6px;font-size:12.5px;font-weight:700;">
              <input type="checkbox" data-receipt-packed="${esc(r.id)}" ${r.packed ? 'checked' : ''} style="width:18px;height:18px;accent-color:var(--success);">
              <span>${esc(r.packed ? t('stage2.packedDone') : t('stage2.packedNot'))}</span>
            </label>
            <div style="display:flex;gap:6px;">
              <button type="button" class="btn btn-secondary btn-sm" data-receipt-add-prod="${esc(r.id)}">📸</button>
              <button type="button" class="btn btn-secondary btn-sm" data-receipt-delete="${esc(r.id)}">${esc(t('app.delete'))}</button>
            </div>
          </div>
          ${r.productPhotoDataUrl ? `<img src="${r.productPhotoDataUrl}" alt="" class="photo-preview" style="margin-top:8px;max-height:110px;">` : ''}
        </article>
      `).join('');

    const filters = [
      { id: 'all', label: `${t('stage2.filterAll')} (${state.receipts.length})` },
      { id: 'unbound', label: t('stage2.filterUnbound') },
      { id: 'customs', label: t('stage2.filterCustoms') },
      { id: 'waiting', label: t('stage2.filterWaiting') },
      { id: 'refunded', label: t('stage2.filterRefunded') }
    ];

    unlockedSectionHtml = `
      <section class="card" id="platform-unlocked-section">
        <div class="card-title">
          <span>${esc(t('stage2.summaryTitle'))}</span>
          <button type="button" class="btn btn-secondary btn-sm" id="btn-sms-help">${esc(t('stage2.smsHelpBtn'))}</button>
        </div>

        <div class="stats-row">
          <div class="stat-box">
            <div class="stat-val">${state.receipts.length}</div>
            <div class="stat-label">${esc(t('stage2.statCount'))}</div>
          </div>
          <div class="stat-box">
            <div class="stat-val">¥${totalAmt.toLocaleString()}</div>
            <div class="stat-label">${esc(t('stage2.statTaxExcl'))}</div>
          </div>
          <div class="stat-box">
            <div class="stat-val">${pendingCount}</div>
            <div class="stat-label">${esc(t('stage2.statPending'))}</div>
          </div>
        </div>

        <div class="filter-tabs">
          ${filters.map((fl) => `
            <button type="button" class="filter-tab ${state.receiptFilter === fl.id ? 'active' : ''}" data-filter="${fl.id}">${esc(fl.label)}</button>
          `).join('')}
        </div>

        <input type="file" id="existing-product-photo-input" accept="image/*" capture="environment" hidden>
        ${cardsHtml || `<p class="card-desc" style="text-align:center;margin:12px 0;">—</p>`}
      </section>
    `;
  }

  root.innerHTML = `
    <div class="stage-head">
      <h2>${esc(t('stage2.heading'))}</h2>
      <p>${esc(t('stage2.desc'))}</p>
      <div class="guide-chip-row">
        <button type="button" class="guide-trigger" data-open-carousel="receipt">📖 ${esc(t('stage2.guideBtn'))}</button>
      </div>
    </div>

    <!-- Add Receipt Form -->
    <section class="card">
      <h3 class="card-title">${esc(t('stage2.addTitle'))}</h3>
      <form id="receipt-form" novalidate>
        <div class="field">
          <label>${esc(t('stage2.photoLabel'))}</label>
          <div class="photo-drop">
            ${d.photoDataUrl ? `<img src="${d.photoDataUrl}" alt="" class="photo-preview">` : ''}
            <input type="file" id="receipt-photo-input" accept="image/*" capture="environment" hidden>
            <button type="button" class="btn btn-outline btn-sm" id="btn-receipt-photo">
              📷 ${esc(d.photoDataUrl ? t('stage2.photoChange') : t('stage2.photoBtn'))}
            </button>
            <div class="field-hint">${esc(t('stage2.qrScanHint'))}</div>
            ${d.qrUrl ? `<div class="address-status ok" style="width:100%;word-break:break-all;">${esc(t('stage2.qrDetected'))} ${esc(d.qrUrl)}</div>` : ''}
          </div>
        </div>

        <div class="field-grid-2">
          <div class="field">
            <label for="r-date">${esc(t('stage2.date'))} *</label>
            <input type="date" id="r-date" value="${esc(d.date)}" required>
          </div>
          <div class="field">
            <label for="r-amount">${esc(t('stage2.amount'))} *</label>
            <input type="number" id="r-amount" inputmode="numeric" min="1" step="1" value="${esc(d.amount)}" placeholder="5500" required>
          </div>
        </div>

        <div class="field">
          <label for="r-shop">${esc(t('stage2.shop'))} *</label>
          <input type="text" id="r-shop" value="${esc(d.shop)}" placeholder="${esc(t('stage2.shopPh'))}" required>
        </div>

        <div class="field">
          <label for="r-category">${esc(t('stage2.category'))}</label>
          <select id="r-category">
            <option value="general" ${d.category === 'general' ? 'selected' : ''}>${esc(t('stage2.catGeneral'))}</option>
            <option value="consumable" ${d.category === 'consumable' ? 'selected' : ''}>${esc(t('stage2.catConsumable'))}</option>
          </select>
        </div>

        <div class="field">
          <label>${esc(t('stage2.productPhoto'))}</label>
          <input type="file" id="product-photo-input" accept="image/*" capture="environment" hidden>
          <button type="button" class="btn btn-secondary btn-sm" id="btn-product-photo">
            🛍️ ${esc(t('stage2.productPhotoBtn'))}
          </button>
          ${d.productPhotoDataUrl ? `<div style="margin-top:8px;"><img src="${d.productPhotoDataUrl}" alt="" class="photo-preview" style="max-height:110px;"></div>` : ''}
        </div>

        <label class="checklist-item" style="border:none;padding:4px 0 12px;">
          <input type="checkbox" id="r-packed" ${d.packed ? 'checked' : ''}>
          <span>${esc(t('stage2.packedCheck'))}</span>
        </label>

        <button type="submit" class="btn btn-primary btn-block" id="btn-save-receipt">
          💾 ${esc(t('stage2.saveReceiptBtn'))}
        </button>
      </form>
    </section>

    <!-- ¥5,000 Per-Store Per-Day Threshold -->
    <section class="card">
      <h3 class="card-title">${esc(t('stage2.thresholdTitle'))}</h3>
      ${thresholdHtml}
      <p class="field-hint" style="margin-top:8px;">${esc(t('stage2.thresholdRuleNote'))}</p>
    </section>

    <!-- Platform Features (Locked until 1st real receipt saved) -->
    ${unlockedSectionHtml}
  `;

  bindStage2Events();
}

function syncDraftReceiptFromDom() {
  const dateEl = document.getElementById('r-date');
  if (!dateEl) return;
  state.draftReceipt.date = dateEl.value;
  state.draftReceipt.shop = document.getElementById('r-shop')?.value || '';
  state.draftReceipt.amount = document.getElementById('r-amount')?.value || '';
  state.draftReceipt.category = document.getElementById('r-category')?.value || 'general';
  state.draftReceipt.packed = Boolean(document.getElementById('r-packed')?.checked);
}

function bindStage2Events() {
  const receiptPhotoInput = document.getElementById('receipt-photo-input');
  document.getElementById('btn-receipt-photo')?.addEventListener('click', () => {
    syncDraftReceiptFromDom();
    receiptPhotoInput?.click();
  });
  receiptPhotoInput?.addEventListener('change', async () => {
    const file = receiptPhotoInput.files && receiptPhotoInput.files[0];
    if (!file) return;
    try {
      const [dataUrl, qrVal] = await Promise.all([
        compressImageFile(file, 1280, 0.78),
        tryDetectQrInFile(file)
      ]);
      state.draftReceipt.photoDataUrl = dataUrl;
      if (qrVal) state.draftReceipt.qrUrl = qrVal;
      renderStage2();
    } catch (err) {
      showGlobalError(err.message || 'Image error');
    }
  });

  const prodPhotoInput = document.getElementById('product-photo-input');
  document.getElementById('btn-product-photo')?.addEventListener('click', () => {
    syncDraftReceiptFromDom();
    prodPhotoInput?.click();
  });
  prodPhotoInput?.addEventListener('change', async () => {
    const file = prodPhotoInput.files && prodPhotoInput.files[0];
    if (!file) return;
    try {
      state.draftReceipt.productPhotoDataUrl = await compressImageFile(file, 1080, 0.75);
      renderStage2();
    } catch (err) {
      showGlobalError(err.message || 'Image error');
    }
  });

  // Save new receipt
  document.getElementById('receipt-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    syncDraftReceiptFromDom();
    const d = state.draftReceipt;
    const amountNum = Number(d.amount);
    if (!d.date || !d.shop.trim() || !Number.isFinite(amountNum) || amountNum <= 0) {
      showGlobalError(t('stage2.valReceipt'));
      return;
    }

    const receipt = {
      id: `rcpt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
      date: d.date,
      shop: d.shop.trim(),
      amount: Math.round(amountNum),
      category: d.category,
      photoDataUrl: d.photoDataUrl,
      productPhotoDataUrl: d.productPhotoDataUrl,
      qrUrl: d.qrUrl,
      packed: d.packed,
      platformId: '',
      status: 'unbound'
    };

    try {
      const verified = await saveRecord('receipts', receipt.id, receipt);
      state.receipts.push(verified);
      state.draftReceipt = {
        photoDataUrl: '',
        productPhotoDataUrl: '',
        qrUrl: '',
        date: todayIso(),
        shop: '',
        amount: '',
        category: 'general',
        packed: false
      };
      clearGlobalError();
      showToast(t('app.savedOk'));
      renderStage2();
      renderSmartBanner();
    } catch (err) {
      showGlobalError(t('app.saveError', { msg: err.message }));
    }
  });

  // Unlocked platform filters & receipt updates
  document.querySelectorAll('[data-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.receiptFilter = btn.dataset.filter;
      renderStage2();
    });
  });

  document.querySelectorAll('[data-receipt-platform]').forEach((sel) => {
    sel.addEventListener('change', async () => {
      const rid = sel.dataset.receiptPlatform;
      const target = state.receipts.find((r) => r.id === rid);
      if (!target) return;
      const updated = {
        ...target,
        platformId: sel.value,
        status: sel.value && target.status === 'unbound' ? 'customs' : target.status
      };
      try {
        const verified = await saveRecord('receipts', rid, updated);
        state.receipts = state.receipts.map((r) => (r.id === rid ? verified : r));
        showToast(t('app.savedOk'));
        renderStage2();
        renderSmartBanner();
      } catch (err) {
        showGlobalError(t('app.saveError', { msg: err.message }));
      }
    });
  });

  document.querySelectorAll('[data-receipt-status]').forEach((sel) => {
    sel.addEventListener('change', async () => {
      const rid = sel.dataset.receiptStatus;
      const target = state.receipts.find((r) => r.id === rid);
      if (!target) return;
      const updated = { ...target, status: sel.value };
      try {
        const verified = await saveRecord('receipts', rid, updated);
        state.receipts = state.receipts.map((r) => (r.id === rid ? verified : r));
        showToast(t('app.savedOk'));
        renderStage2();
        renderSmartBanner();
      } catch (err) {
        showGlobalError(t('app.saveError', { msg: err.message }));
      }
    });
  });

  document.querySelectorAll('[data-receipt-packed]').forEach((chk) => {
    chk.addEventListener('change', async () => {
      const rid = chk.dataset.receiptPacked;
      const target = state.receipts.find((r) => r.id === rid);
      if (!target) return;
      const updated = { ...target, packed: chk.checked };
      try {
        const verified = await saveRecord('receipts', rid, updated);
        state.receipts = state.receipts.map((r) => (r.id === rid ? verified : r));
        showToast(t('app.savedOk'));
        renderStage2();
      } catch (err) {
        showGlobalError(t('app.saveError', { msg: err.message }));
      }
    });
  });

  let pendingProductPhotoReceiptId = null;
  const existingProdInput = document.getElementById('existing-product-photo-input');
  document.querySelectorAll('[data-receipt-add-prod]').forEach((btn) => {
    btn.addEventListener('click', () => {
      pendingProductPhotoReceiptId = btn.dataset.receiptAddProd;
      existingProdInput?.click();
    });
  });
  existingProdInput?.addEventListener('change', async () => {
    const file = existingProdInput.files && existingProdInput.files[0];
    if (!file || !pendingProductPhotoReceiptId) return;
    const rid = pendingProductPhotoReceiptId;
    const target = state.receipts.find((r) => r.id === rid);
    if (!target) return;
    try {
      const dataUrl = await compressImageFile(file, 1080, 0.75);
      const verified = await saveRecord('receipts', rid, { ...target, productPhotoDataUrl: dataUrl });
      state.receipts = state.receipts.map((r) => (r.id === rid ? verified : r));
      showToast(t('app.savedOk'));
      renderStage2();
    } catch (err) {
      showGlobalError(t('app.saveError', { msg: err.message }));
    } finally {
      existingProdInput.value = '';
    }
  });

  document.querySelectorAll('[data-receipt-delete]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const rid = btn.dataset.receiptDelete;
      if (!window.confirm(t('stage2.deleteConfirm'))) return;
      try {
        await deleteRecord('receipts', rid);
        state.receipts = state.receipts.filter((r) => r.id !== rid);
        showToast(t('app.savedOk'));
        renderStage2();
        renderSmartBanner();
      } catch (err) {
        showGlobalError(t('app.saveError', { msg: err.message }));
      }
    });
  });

  document.getElementById('btn-sms-help')?.addEventListener('click', openSmsHelpModal);
}

/* -------------------- Stage 3: Refund Method, Quick-Paste Panel, Airport Mode -------------------- */

function buildQuickPasteItems() {
  const p = state.profile;
  const items = [];
  if (p.surname) items.push({ label: t('stage3.qpSurname'), value: p.surname });
  if (p.givenNames) items.push({ label: t('stage3.qpGiven'), value: p.givenNames });
  if (p.surname && p.givenNames) items.push({ label: t('stage3.qpFullName'), value: `${p.surname} ${p.givenNames}` });
  if (p.passportNumber) items.push({ label: t('stage3.qpPassport'), value: p.passportNumber });
  if (p.nationality) items.push({ label: t('stage3.qpNationality'), value: p.nationality });
  if (p.birthDate) items.push({ label: t('stage3.qpDob'), value: p.birthDate });
  if (p.expiryDate) items.push({ label: t('stage3.qpExpiry'), value: p.expiryDate });
  if (p.refundEmail) items.push({ label: t('stage3.qpEmail'), value: p.refundEmail });
  if (p.addressEn) items.push({ label: t('stage3.qpAddress'), value: p.addressEn });

  for (const pl of (state.config?.platforms || [])) {
    const saved = state.platforms[pl.id];
    if (saved && saved.loginId) {
      items.push({
        label: t('stage3.qpPlatformId', { name: pl.name }),
        value: saved.loginId
      });
    }
  }
  return items;
}

function renderStage3() {
  const root = document.getElementById('stage-root');
  const s = state.settings;
  const wifi = state.config?.customsWifi || { ssid: 'Customs_WiFi_For_TaxRefund', password: 'jcustoms' };
  const airports = state.config?.airports || [];
  const selectedAirport = airports.find((a) => a.id === s.departureAirport) || { id: 'NRT', vjwSupported: true };

  const methods = [
    { id: 'card', title: t('stage3.methodCard'), desc: t('stage3.methodCardDesc') },
    { id: 'cash', title: t('stage3.methodCash'), desc: t('stage3.methodCashDesc') },
    { id: 'epay', title: t('stage3.methodEpay'), desc: t('stage3.methodEpayDesc') },
    { id: 'counter', title: t('stage3.methodCounter'), desc: t('stage3.methodCounterDesc') }
  ];

  const qrUrls = state.receipts
    .filter((r) => r.qrUrl && /^https:\/\//i.test(r.qrUrl))
    .map((r) => ({ shop: r.shop, url: r.qrUrl }));

  const qpItems = buildQuickPasteItems();
  const qpHtml = qpItems.length === 0
    ? `<p class="card-desc">${esc(t('stage3.qpEmpty'))}</p>`
    : `<div class="qp-list">
        ${qpItems.map((it, idx) => `
          <button type="button"
            class="qp-row ${idx === state.quickPasteNextIdx ? 'next-up' : ''} ${idx === state.lastCopiedIdx ? 'copied-just-now' : ''}"
            data-qp-idx="${idx}" data-qp-val="${esc(it.value)}" data-qp-label="${esc(it.label)}">
            <div style="min-width:0;">
              <div class="qp-label">${esc(it.label)}</div>
              <div class="qp-value">${esc(it.value)}</div>
            </div>
            <span class="qp-copy-tag">${idx === state.lastCopiedIdx ? '✓' : 'COPY'}</span>
          </button>
        `).join('')}
      </div>`;

  const airportOptions = airports.map((a) => `
    <option value="${a.id}" ${a.id === selectedAirport.id ? 'selected' : ''}>${esc(t(`stage3.airport${a.id}`))}</option>
  `).join('');

  const vjwBodyHtml = !selectedAirport.vjwSupported
    ? `<div class="notice-callout">${esc(t('stage3.vjwNotSupported'))}</div>`
    : `
      <div class="wifi-card">
        <div class="card-title" style="font-size:14px;margin-bottom:4px;">📶 ${esc(t('stage3.wifiTitle'))}</div>
        <div class="wifi-row">
          <span style="font-size:12.5px;font-weight:700;">${esc(t('stage3.wifiSsid'))}</span>
          <span class="wifi-code">${esc(wifi.ssid)}</span>
        </div>
        <div class="wifi-row">
          <span style="font-size:12.5px;font-weight:700;">${esc(t('stage3.wifiPass'))}</span>
          <div style="display:flex;align-items:center;gap:6px;">
            <span class="wifi-code">${esc(wifi.password)}</span>
            <button type="button" class="btn btn-primary btn-sm" id="btn-copy-wifi-pass">${esc(t('stage3.wifiCopyPass'))}</button>
          </div>
        </div>
        <div class="lock-warning-strip" style="margin-top:8px;">⚠ ${esc(t('stage3.wifiSimWarn'))}</div>
        <p class="field-hint" style="margin-top:6px;">${esc(t('stage3.wifiDisclaimer'))}</p>
      </div>

      <label class="checklist-item" style="border:none;padding:4px 0 8px;">
        <input type="checkbox" id="chk-vjw-sticker" ${s.vjwStickerScanned ? 'checked' : ''}>
        <span>${esc(t('stage3.vjwStickerCheck'))}</span>
      </label>
      ${!s.vjwStickerScanned ? `<div class="notice-callout">${esc(t('stage3.vjwStickerGuide'))}</div>` : ''}
      <p class="card-desc" style="margin-bottom:0;">${esc(t('stage3.vjwSteps'))}</p>
    `;

  const kioskBodyHtml = `
    <div style="background:var(--surface-soft);border:1px solid var(--border);border-radius:12px;padding:12px;">
      <h4 style="margin:0 0 6px;font-size:14.5px;color:var(--primary);">${esc(t('stage3.kioskTitle'))}</h4>
      <p class="card-desc" style="white-space:pre-line;margin:0;">${esc(t('stage3.kioskDesc'))}</p>
    </div>
  `;

  const inspectableReceipts = state.receipts.filter((r) => r.status === 'customs' || r.status === 'unbound');
  const inspectionHtml = state.showInspectionList ? `
    <div class="inspection-card" id="inspection-checklist">
      <h4 style="margin:0 0 4px;color:#991B1B;font-size:15px;">🚨 ${esc(t('stage3.inspectionTitle'))}</h4>
      <p class="card-desc" style="margin-bottom:8px;">${esc(t('stage3.inspectionDesc'))}</p>
      ${inspectableReceipts.length === 0
        ? `<p class="card-desc">${esc(t('stage3.inspectionEmpty'))}</p>`
        : inspectableReceipts.map((r) => `
            <div class="inspection-item">
              <div style="font-weight:800;font-size:14px;">${esc(r.shop)} · ¥${Number(r.amount).toLocaleString()}</div>
              <div class="field-hint">${esc(r.date)} · ${esc(r.packed ? t('stage2.packedDone') : t('stage2.packedNot'))}</div>
              <div class="inspection-photos">
                ${r.photoDataUrl ? `<img src="${r.photoDataUrl}" alt="Receipt">` : ''}
                ${r.productPhotoDataUrl ? `<img src="${r.productPhotoDataUrl}" alt="Products">` : ''}
              </div>
            </div>
          `).join('')}
      <button type="button" class="btn btn-success btn-block" id="btn-inspection-pass" style="margin-top:12px;">
        ✓ ${esc(t('stage3.inspectionPassBtn'))}
      </button>
    </div>
  ` : '';

  root.innerHTML = `
    <div class="stage-head">
      <h2>${esc(t('stage3.heading'))}</h2>
      <p>${esc(t('stage3.desc'))}</p>
      <div class="guide-chip-row">
        <button type="button" class="guide-trigger" data-open-carousel="refund">📖 ${esc(t('stage3.guideRefund'))}</button>
        <button type="button" class="guide-trigger" data-open-carousel="airport">📖 ${esc(t('stage3.guideAirport'))}</button>
      </div>
    </div>

    <div class="critical-red-banner" role="alert">
      ⚠ ${esc(t('stage3.criticalBanner'))}
    </div>

    <div class="departure-split">
      <!-- Left column: Refund Method + Official Site + Airport Mode -->
      <div>
        <section class="card">
          <h3 class="card-title">${esc(t('stage3.methodTitle'))}</h3>
          <p class="card-desc">${esc(t('stage3.methodDesc'))}</p>
          <div class="method-grid">
            ${methods.map((m) => `
              <button type="button" class="method-card ${s.refundMethod === m.id ? 'selected' : ''}" data-refund-method="${m.id}">
                <div class="method-card-title">${s.refundMethod === m.id ? '✓ ' : ''}${esc(m.title)}</div>
                <div class="method-card-desc">${esc(m.desc)}</div>
              </button>
            `).join('')}
          </div>

          <h4 style="margin:8px 0 6px;font-size:14px;color:var(--primary);">${esc(t('stage3.officialSiteTitle'))}</h4>
          <p class="card-desc">${esc(t('stage3.officialUrlNotice'))}</p>
          ${qrUrls.length ? `
            <div style="margin-bottom:10px;">
              <div class="field-hint" style="margin-bottom:4px;">${esc(t('stage3.scannedQrUrls'))}</div>
              ${qrUrls.map((q) => `
                <a href="${esc(q.url)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm btn-block" style="margin-bottom:6px;text-decoration:none;">
                  ↗ ${esc(q.shop)}
                </a>
              `).join('')}
            </div>
          ` : ''}
          <div class="field">
            <label for="f-official-url">${esc(t('stage3.customUrlLabel'))}</label>
            <input type="url" id="f-official-url" value="${esc(s.customOfficialUrl || '')}" placeholder="${esc(t('stage3.customUrlPh'))}">
          </div>
          <button type="button" class="btn btn-primary btn-block" id="btn-open-official">
            ↗ ${esc(t('stage3.openSiteBtn'))}
          </button>
        </section>

        <!-- Airport Customs Confirmation Mode -->
        <section class="card">
          <h3 class="card-title">${esc(t('stage3.airportTitle'))}</h3>
          <div class="field">
            <label for="sel-airport">${esc(t('stage3.airportSelect'))}</label>
            <select id="sel-airport">${airportOptions}</select>
          </div>

          <div class="seg-tabs">
            <button type="button" class="seg-tab ${s.airportTab === 'vjw' ? 'active' : ''}" data-airport-tab="vjw">${esc(t('stage3.tabVjw'))}</button>
            <button type="button" class="seg-tab ${s.airportTab === 'kiosk' ? 'active' : ''}" data-airport-tab="kiosk">${esc(t('stage3.tabKiosk'))}</button>
          </div>

          ${s.airportTab === 'vjw' ? vjwBodyHtml : kioskBodyHtml}

          <hr style="border:none;border-top:1px solid var(--border);margin:14px 0;">

          <h4 style="margin:0 0 4px;font-size:14.5px;color:var(--primary);">${esc(t('stage3.resultTitle'))}</h4>
          <p class="card-desc">${esc(t('stage3.resultDesc'))}</p>
          <div class="result-btn-grid">
            <button type="button" class="btn btn-success" id="btn-customs-completed">✓ ${esc(t('stage3.btnCompleted'))}</button>
            <button type="button" class="btn btn-accent" id="btn-customs-not-completed">! ${esc(t('stage3.btnNotCompleted'))}</button>
          </div>
          ${state.customsFeedback ? `<div class="ocr-status-box ok" style="margin-top:10px;">${esc(state.customsFeedback)}</div>` : ''}
          ${inspectionHtml}
        </section>
      </div>

      <!-- Right / Companion column: Quick-Paste Panel (tap a row to copy) -->
      <aside class="card" id="quick-paste-panel">
        <h3 class="card-title">📋 ${esc(t('stage3.quickPasteTitle'))}</h3>
        <p class="card-desc">${esc(t('stage3.quickPasteDesc'))}</p>
        ${qpHtml}
      </aside>
    </div>
  `;

  bindStage3Events(wifi);
}

async function markPendingReceiptsWaiting() {
  const targets = state.receipts.filter((r) => r.status === 'customs' || (state.showInspectionList && r.status === 'unbound'));
  if (targets.length === 0) {
    state.customsFeedback = t('stage3.completedNone');
    state.showInspectionList = false;
    renderStage3();
    return;
  }

  try {
    for (const r of targets) {
      const verified = await saveRecord('receipts', r.id, { ...r, status: 'waiting' });
      state.receipts = state.receipts.map((item) => (item.id === r.id ? verified : item));
    }
    state.customsFeedback = t('stage3.completedMsg', { count: targets.length });
    state.showInspectionList = false;
    clearGlobalError();
    showToast(t('app.savedOk'));
    renderStage3();
    renderSmartBanner();
  } catch (err) {
    showGlobalError(t('app.saveError', { msg: err.message }));
  }
}

function bindStage3Events(wifi) {
  document.querySelectorAll('[data-refund-method]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await persistSettings({ refundMethod: btn.dataset.refundMethod });
      renderStage3();
    });
  });

  document.getElementById('btn-open-official')?.addEventListener('click', async () => {
    const urlInput = document.getElementById('f-official-url');
    const urlVal = (urlInput?.value || '').trim();
    if (!/^https:\/\/[^\s]+$/i.test(urlVal)) {
      showGlobalError(t('stage3.invalidUrl'));
      return;
    }
    await persistSettings({ customOfficialUrl: urlVal });
    window.open(urlVal, '_blank', 'noopener,noreferrer');
  });

  document.querySelectorAll('[data-qp-idx]').forEach((row) => {
    row.addEventListener('click', async () => {
      const idx = Number(row.dataset.qpIdx);
      const val = row.dataset.qpVal;
      const label = row.dataset.qpLabel;
      const ok = await copyText(val, label);
      if (ok) {
        state.lastCopiedIdx = idx;
        const total = document.querySelectorAll('[data-qp-idx]').length;
        state.quickPasteNextIdx = (idx + 1) % Math.max(1, total);
        renderStage3();
      }
    });
  });

  document.getElementById('sel-airport')?.addEventListener('change', async (e) => {
    const id = e.target.value;
    const airportObj = (state.config?.airports || []).find((a) => a.id === id);
    await persistSettings({
      departureAirport: id,
      airportTab: airportObj && !airportObj.vjwSupported ? 'kiosk' : state.settings.airportTab
    });
    renderStage3();
  });

  document.querySelectorAll('[data-airport-tab]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await persistSettings({ airportTab: btn.dataset.airportTab });
      renderStage3();
    });
  });

  document.getElementById('btn-copy-wifi-pass')?.addEventListener('click', () => {
    copyText(wifi.password, t('stage3.wifiPass'));
  });

  document.getElementById('chk-vjw-sticker')?.addEventListener('change', async (e) => {
    await persistSettings({ vjwStickerScanned: e.target.checked });
    renderStage3();
    renderSmartBanner();
  });

  document.getElementById('btn-customs-completed')?.addEventListener('click', () => {
    state.showInspectionList = false;
    markPendingReceiptsWaiting();
  });

  document.getElementById('btn-customs-not-completed')?.addEventListener('click', () => {
    state.showInspectionList = true;
    state.customsFeedback = null;
    renderStage3();
    document.getElementById('inspection-checklist')?.scrollIntoView({ behavior: 'smooth' });
  });

  document.getElementById('btn-inspection-pass')?.addEventListener('click', () => {
    markPendingReceiptsWaiting();
  });
}

/* -------------------- Modals: Sources & SMS Help -------------------- */

function openSourcesModal() {
  const modal = document.getElementById('sources-modal');
  const cited = t('sources.cited');
  const pending = t('sources.pending');

  modal.innerHTML = `
    <div class="modal-sheet" role="dialog" aria-modal="true" aria-label="${esc(t('sources.title'))}">
      <div class="modal-header">
        <div>
          <h2 class="modal-title">${esc(t('sources.title'))}</h2>
          <p class="modal-sub">${esc(t('sources.subtitle'))}</p>
        </div>
        <button type="button" class="icon-close-btn" data-close-modal aria-label="${esc(t('app.close'))}">✕</button>
      </div>

      <h3 class="card-title" style="font-size:14.5px;">${esc(t('sources.citedHeading'))}</h3>
      <ul class="sources-list">
        ${(Array.isArray(cited) ? cited : []).map((c) => `
          <li>
            <div>${esc(c.item)}</div>
            <span class="source-ref">${esc(c.ref)}</span>
          </li>
        `).join('')}
      </ul>

      <h3 class="card-title" style="font-size:14.5px;color:var(--warn);">${esc(t('sources.pendingHeading'))}</h3>
      <ul class="sources-list">
        ${(Array.isArray(pending) ? pending : []).map((item) => `
          <li>
            <span class="tag-pill unverified" style="margin-right:6px;">${esc(t('app.unverifiedTag'))}</span>
            <span>${esc(item)}</span>
          </li>
        `).join('')}
      </ul>

      <button type="button" class="btn btn-primary btn-block" data-close-modal>${esc(t('app.close'))}</button>
    </div>
  `;
  modal.hidden = false;
  document.body.classList.add('modal-open');
}

function openSmsHelpModal() {
  const modal = document.getElementById('help-modal');
  modal.innerHTML = `
    <div class="modal-sheet" role="dialog" aria-modal="true" aria-label="${esc(t('stage2.smsHelpTitle'))}">
      <div class="modal-header">
        <h2 class="modal-title">${esc(t('stage2.smsHelpTitle'))}</h2>
        <button type="button" class="icon-close-btn" data-close-modal aria-label="${esc(t('app.close'))}">✕</button>
      </div>
      <p style="white-space:pre-line;font-size:14px;color:var(--ink);line-height:1.6;">${esc(t('stage2.smsHelpBody'))}</p>
      <button type="button" class="btn btn-primary btn-block" data-close-modal>${esc(t('app.close'))}</button>
    </div>
  `;
  modal.hidden = false;
  document.body.classList.add('modal-open');
}

function closeSimpleModal(modal) {
  modal.hidden = true;
  document.body.classList.remove('modal-open');
}

/* -------------------- Routing & Bootstrap -------------------- */

function renderActiveStage() {
  renderChrome();
  if (state.settings.activeStage === 1) renderStage1();
  else if (state.settings.activeStage === 2) renderStage2();
  else renderStage3();
}

async function switchStage(stageNum) {
  const target = [1, 2, 3].includes(stageNum) ? stageNum : 1;
  state.settings.activeStage = target;
  renderActiveStage();
  window.scrollTo({ top: 0, behavior: 'instant' });
  await persistSettings({ activeStage: target });
}

function registerGlobalListeners() {
  document.getElementById('bottom-nav').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-nav-stage]');
    if (!btn) return;
    switchStage(Number(btn.dataset.navStage));
  });

  document.getElementById('lang-select').addEventListener('change', async (e) => {
    const lang = e.target.value;
    await setLanguage(lang);
    await persistSettings({ lang });
    renderActiveStage();
  });

  document.getElementById('btn-open-guides').addEventListener('click', () => {
    const defaultTopic = state.settings.activeStage === 1
      ? 'passport'
      : state.settings.activeStage === 2
        ? 'receipt'
        : 'airport';
    carouselCtrl.open(defaultTopic, 0);
  });

  document.getElementById('btn-open-sources').addEventListener('click', openSourcesModal);

  // Delegated carousel triggers inside stage views
  document.getElementById('stage-root').addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-open-carousel]');
    if (trigger) {
      carouselCtrl.open(trigger.dataset.openCarousel, 0);
    }
  });

  ['sources-modal', 'help-modal'].forEach((id) => {
    const modal = document.getElementById(id);
    modal.addEventListener('click', (e) => {
      if (e.target === modal || e.target.closest('[data-close-modal]')) {
        closeSimpleModal(modal);
      }
    });
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      carouselCtrl?.close();
      closeSimpleModal(document.getElementById('sources-modal'));
      closeSimpleModal(document.getElementById('help-modal'));
    }
  });
}

async function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  try {
    await navigator.serviceWorker.register('./sw.js', { scope: './' });
  } catch (err) {
    // Non-fatal in restricted environments
    console.warn('Service worker registration skipped:', err);
  }
}

async function bootstrap() {
  try {
    const [configResp] = await Promise.all([
      fetch('./data/customs-config.json'),
      initStorage()
    ]);
    state.config = await configResp.json();

    const [savedSettings, savedProfile, savedPlatforms, savedReceipts] = await Promise.all([
      loadRecord('settings', 'main'),
      loadRecord('profile', 'main'),
      listCollection('platforms'),
      listCollection('receipts')
    ]);

    if (savedSettings) state.settings = { ...DEFAULT_SETTINGS, ...savedSettings };
    if (savedProfile) {
      state.profile = { ...DEFAULT_PROFILE, ...savedProfile };
      if (state.profile.addressZh) {
        const conv = convertTaiwanAddress(state.profile.addressZh);
        state.addressMeta = { fallbackSegments: conv.fallbackSegments, converted: true };
      }
    }
    if (Array.isArray(savedPlatforms)) {
      for (const pl of savedPlatforms) {
        if (pl && pl.id) state.platforms[pl.id] = pl;
      }
    }
    if (Array.isArray(savedReceipts)) {
      state.receipts = savedReceipts;
    }

    await initI18n(state.settings.lang || 'zh-TW');
    carouselCtrl = new GuideCarouselController(document.getElementById('carousel-modal'));
    registerGlobalListeners();
    renderActiveStage();
    registerServiceWorker();
  } catch (err) {
    console.error('Bootstrap failed:', err);
    await initI18n('zh-TW').catch(() => {});
    showGlobalError(`Initialization error: ${err.message || err}`);
  }
}

bootstrap();
