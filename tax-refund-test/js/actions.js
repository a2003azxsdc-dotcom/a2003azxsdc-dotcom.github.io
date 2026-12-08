import { parseTaiwanAddress } from './address.js?v=tfc-test-2026-12-08-3';
import { redraw } from './bus.js?v=tfc-test-2026-12-08-3';
import { detectPlatform } from './detect.js?v=tfc-test-2026-12-08-3';
import { hasRealReceipt, newReceipt, profileGaps, receiptStatus, validateProfile, validateTrip } from './domain.js?v=tfc-test-2026-12-08-3';
import { t } from './i18n.js?v=tfc-test-2026-12-08-3';
import { parseMrz } from './mrz.js?v=tfc-test-2026-12-08-3';
import { readPassportImage } from './ocr.js?v=tfc-test-2026-12-08-3';
import { state } from './state.js?v=tfc-test-2026-12-08-3';
import { deleteFile, getFileUrl, getStoreError, getVault, mutateVault, putFile, saveVault } from './store.js?v=tfc-test-2026-12-08-3';
import { copyText, looksLikeCardNumber, openExternal, todayISO, uid } from './util.js?v=tfc-test-2026-12-08-3';
import { gapBox, gapNames, pasteSheet } from './view.js?v=tfc-test-2026-12-08-3';

let stream = null;
let scanTimer = 0;
let toastTimer = 0;
let talkTimer = 0;
let touchX = 0;

const SPECIMEN = 'L898902C3';
const BACK = { passport: '#/profile', register: '#/accounts', scan: '#/scan', refund: '#/depart', kiosk: '#/airport' };

export function toast(message) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = message;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 2800);
}

export function hideOverlay() {
  const el = document.getElementById('overlay');
  if (!el) return;
  el.hidden = true;
  el.innerHTML = '';
  document.body.classList.remove('overlay-open');
}

function showOverlay(html) {
  const el = document.getElementById('overlay');
  el.innerHTML = html;
  el.hidden = false;
  document.body.classList.add('overlay-open');
}

export function stopCamera() {
  clearTimeout(scanTimer);
  stream?.getTracks().forEach((track) => track.stop());
  stream = null;
  state.ui.scanning = false;
}

function values(form) {
  const data = {};
  if (!form) return data;
  for (const el of form.elements) {
    if (!el.name || el.disabled) continue;
    if (el.type === 'checkbox') data[el.name] = el.checked;
    else data[el.name] = String(el.value || '').trim();
  }
  return data;
}

function readProfileForm() {
  const data = values(document.getElementById('profile-form'));
  const prev = { ...(getVault()?.profile || {}), ...(state.ui.profileDraft || {}) };
  if (!document.getElementById('profile-form')) return prev;
  return {
    ...prev,
    passportNo: (data.passportNo || '').toUpperCase(),
    surname: (data.surname || '').toUpperCase(),
    givenNames: (data.givenNames || '').toUpperCase(),
    nationality: (data.nationality || '').toUpperCase(),
    dob: data.dob || '',
    sex: (data.sex || '').toUpperCase(),
    expiry: data.expiry || '',
    email: data.email || '',
    addressZh: data.addressZh || '',
    addressEn: data.addressEn || '',
    saved: false
  };
}

function readTripForm() {
  const data = values(document.getElementById('trip-form'));
  const prev = getVault()?.trip || {};
  if (!document.getElementById('trip-form')) return prev;
  return {
    ...prev,
    outboundDate: data.outboundDate || '',
    arrivalDate: data.arrivalDate || '',
    departJapanAt: data.departJapanAt || '',
    returnHomeDate: data.returnHomeDate || '',
    airportId: data.airportId || '',
    flightNo: (data.flightNo || '').toUpperCase()
  };
}

function setOcrStatus(code) {
  state.ui.ocrStatus = code;
  const node = document.querySelector('[data-ocr-status]');
  if (!node) return;
  node.hidden = !code;
  node.textContent = code ? t(`ocr.${code}`) : '';
}

async function fileToJpeg(file) {
  const bitmap = await createImageBitmap(file);
  const max = 1600;
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.82));
  bitmap.close?.();
  return new Uint8Array(await blob.arrayBuffer());
}

function loadImg(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

async function decodeImage(source) {
  const img = source instanceof Blob ? await createImageBitmap(source) : await loadImg(source);
  const width = img.naturalWidth || img.width;
  const height = img.naturalHeight || img.height;
  const canvas = document.getElementById('scan-canvas') || document.createElement('canvas');
  const scale = width < 400 ? 3 : 2;
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
  if ('BarcodeDetector' in window) {
    try {
      const found = await new BarcodeDetector({ formats: ['qr_code'] }).detect(canvas);
      if (found?.[0]?.rawValue) return found[0].rawValue;
    } catch { /* jsQR below */ }
  }
  return window.jsQR?.(image.data, image.width, image.height, { inversionAttempts: 'attemptBoth' })?.data || '';
}

function moneyFrom(payload) {
  const match = String(payload || '').match(/(?:JPY|¥)\s*([0-9][0-9,]{2,})/i);
  return match ? match[1].replace(/,/g, '') : '';
}

async function stageDraft(payload, photoId) {
  const hit = payload ? detectPlatform(payload, state.data.rules) : null;
  const trusted = Boolean(hit && hit.verified !== false && hit.confidence !== 'low');
  const platform = trusted ? state.data.platforms.find((item) => item.id === hit.platformId) : null;
  state.ui.draft = {
    ...(state.ui.draft || {}),
    merchant: platform ? t(`platform.${platform.id}.name`) : (state.ui.draft?.merchant || ''),
    purchasedOn: state.ui.draft?.purchasedOn || todayISO(),
    totalExcl: moneyFrom(payload) || state.ui.draft?.totalExcl || '',
    category: state.ui.draft?.category || 'goods',
    platformId: trusted ? hit.platformId : (state.ui.draft?.platformId || ''),
    qrPayload: payload || '',
    confidence: hit?.confidence || '',
    receiptPhotoId: photoId || state.ui.draft?.receiptPhotoId || ''
  };
  toast(payload ? (trusted ? t('scan.recognized', { name: t(`platform.${hit.platformId}.name`) }) : t('scan.unknownQr')) : t('scan.photoOnly'));
  await redraw();
}

async function tick() {
  const video = document.getElementById('scan-video');
  if (!stream) return;
  if (!video || video.readyState < 2) {
    scanTimer = setTimeout(tick, 200);
    return;
  }
  const canvas = document.getElementById('scan-canvas');
  const width = 480;
  const height = Math.max(1, Math.round(video.videoHeight * (width / Math.max(1, video.videoWidth))));
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(video, 0, 0, width, height);
  let payload = '';
  if ('BarcodeDetector' in window) {
    try {
      payload = (await new BarcodeDetector({ formats: ['qr_code'] }).detect(canvas))?.[0]?.rawValue || '';
    } catch { payload = ''; }
  }
  if (!payload && window.jsQR) {
    const image = ctx.getImageData(0, 0, width, height);
    payload = window.jsQR(image.data, width, height, { inversionAttempts: 'attemptBoth' })?.data || '';
  }
  if (payload) {
    stopCamera();
    let photoId = '';
    try {
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.82));
      photoId = uid('p');
      await putFile(photoId, new Uint8Array(await blob.arrayBuffer()));
    } catch { photoId = ''; }
    await stageDraft(payload, photoId);
    return;
  }
  scanTimer = setTimeout(tick, 180);
}

async function onStartCamera() {
  if (!navigator.mediaDevices?.getUserMedia) {
    state.ui.cameraError = 'missing';
    await redraw();
    return;
  }
  state.ui.scanning = true;
  state.ui.cameraError = '';
  await redraw();
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' } } });
    const video = document.getElementById('scan-video');
    video.srcObject = stream;
    await video.play();
    tick();
  } catch (error) {
    stopCamera();
    state.ui.cameraError = error?.name === 'NotAllowedError' ? 'denied' : 'failed';
    await redraw();
  }
}

function applyFields(fields, soft) {
  const current = readProfileForm();
  state.ui.profileDraft = {
    ...current,
    passportNo: fields.passportNo || current.passportNo,
    surname: fields.surname || current.surname,
    givenNames: fields.givenNames || current.givenNames,
    nationality: fields.nationality || current.nationality,
    dob: fields.dob || current.dob,
    sex: fields.sex || current.sex,
    expiry: fields.expiry || current.expiry
  };
  state.ui.editing = true;
  state.ui.ocrStatus = soft ? 'soft' : 'ok';
  state.ui.errors = {};
}

async function onPassportFile(input) {
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  setOcrStatus('engine');
  try {
    const { parsed } = await readPassportImage(file, (code) => setOcrStatus(code));
    if (state.route.page !== 'profile') return;
    if (!parsed?.fields?.passportNo) {
      setOcrStatus('empty');
      toast(t('ocr.empty'));
      return;
    }
    applyFields(parsed.fields, !parsed.ok);
    toast(parsed.ok ? t('ocr.ok') : t('ocr.soft'));
    await redraw();
  } catch {
    setOcrStatus('fail');
    toast(t('ocr.fail'));
  }
}

async function onAlbum(input) {
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  try {
    const payload = await decodeImage(file);
    const photoId = uid('p');
    await putFile(photoId, await fileToJpeg(file));
    await stageDraft(payload, photoId);
  } catch {
    toast(t('err.generic'));
  }
}

async function onShot(input) {
  const file = input.files?.[0];
  input.value = '';
  const shot = state.ui.shot;
  if (!file || !shot) return;
  try {
    const photoId = uid('p');
    await putFile(photoId, await fileToJpeg(file));
    await mutateVault((vault) => {
      vault.receipts = vault.receipts.map((receipt) => receipt.id === shot.receipt ? { ...receipt, productPhotoId: photoId } : receipt);
      return vault;
    });
    toast(t('receipts.photoSaved'));
    await redraw();
  } catch {
    toast(t('err.generic'));
  }
}

function readReceipt(receipt) {
  const data = values(document.getElementById('receipt-form'));
  if (!document.getElementById('receipt-form')) return receipt;
  return {
    ...receipt,
    merchant: data.merchant ?? receipt.merchant,
    purchasedOn: data.purchasedOn || receipt.purchasedOn,
    totalExcl: data.totalExcl ?? receipt.totalExcl,
    category: data.category || receipt.category || 'goods',
    bagPacked: Boolean(data.bagPacked)
  };
}

async function saveDraft() {
  const data = values(document.getElementById('draft-form'));
  const draft = state.ui.draft || {};
  if (!data.merchant) {
    state.ui.errors = { merchant: 'merchant' };
    state.ui.scrollInvalid = true;
    toast(t('err.merchant'));
    await redraw();
    return;
  }
  if (looksLikeCardNumber(`${data.merchant} ${data.totalExcl}`)) return toast(t('err.card'));
  const first = !hasRealReceipt(getVault());
  const receipt = newReceipt({
    merchant: data.merchant,
    purchasedOn: data.purchasedOn || todayISO(),
    totalExcl: data.totalExcl || '',
    category: data.category || 'goods',
    platformId: data.platformId || draft.platformId || '',
    qrPayload: draft.qrPayload || '',
    confidence: draft.confidence || '',
    receiptPhotoId: draft.receiptPhotoId || ''
  });
  receipt.category = data.category || 'goods';
  await mutateVault((vault) => {
    vault.receipts.unshift(receipt);
    return vault;
  });
  state.ui.draft = null;
  state.ui.errors = {};
  toast(first ? t('scan.firstUnlock') : (Number(receipt.totalExcl) > 0 && Number(receipt.totalExcl) < 5000 ? t('receipts.underFloor') : t('scan.saved')));
  location.hash = `#/receipt/${receipt.id}`;
}

function slideBy(id, delta) {
  const index = state.ui.slide?.id === id ? state.ui.slide.index : 0;
  const next = Math.min(2, Math.max(0, index + delta));
  state.ui.slide = { id, index: next };
  return redraw();
}

async function run(action, el) {
  if (action === 'toggle-lang') {
    state.ui.langOpen = !state.ui.langOpen;
    await redraw();
    return;
  }
  if (action === 'set-lang') {
    state.ui.profileDraft = document.getElementById('profile-form') ? readProfileForm() : state.ui.profileDraft;
    const { setLang } = await import('./i18n.js?v=tfc-test-2026-12-08-3');
    state.lang = await setLang(el.dataset.lang);
    state.ui.langOpen = false;
    await mutateVault((vault) => {
      vault.settings = { ...(vault.settings || {}), lang: state.lang };
      return vault;
    });
    await redraw();
    return;
  }
  if (action === 'close-overlay') {
    hideOverlay();
    return;
  }
  if (action === 'copy-text') {
    const ok = await copyText(el.dataset.text || '');
    toast(ok ? t('paste.copied') : t('paste.copyFail'));
    return;
  }
  if (action === 'open-paste') {
    showOverlay(pasteSheet());
    return;
  }
  if (action === 'open-site') {
    const url = el.dataset.url;
    if (!url) return toast(t('paste.noUrl'));
    if (!openExternal(url)) toast(t('paste.offline'));
    showOverlay(pasteSheet());
    return;
  }
  if (action === 'slide-go') {
    state.ui.slide = { id: el.dataset.id, index: Number(el.dataset.index) || 0 };
    await redraw();
    return;
  }
  if (action === 'slide-next') {
    const id = el.dataset.id;
    const index = state.ui.slide?.id === id ? state.ui.slide.index : 0;
    if (index >= 2) {
      location.hash = BACK[id] || '#/home';
      return;
    }
    state.ui.slide = { id, index: index + 1 };
    await redraw();
    return;
  }
  if (action === 'talk-skip') {
    const node = document.querySelector('[data-talk]');
    if (!node) return;
    const full = node.dataset.full || '';
    if (Number(node.dataset.shown || 0) >= full.length) return;
    clearInterval(talkTimer);
    node.textContent = full;
    node.dataset.shown = String(full.length);
    state.ui.talk = { index: state.ui.talk?.index || 0, shown: full.length };
    const button = document.querySelector('[data-action="talk-next"]');
    if (button) button.hidden = false;
    return;
  }
  if (action === 'talk-next') {
    const node = document.querySelector('[data-talk]');
    const full = node?.dataset.full || '';
    if (node && Number(node.dataset.shown || 0) < full.length) {
      clearInterval(talkTimer);
      node.textContent = full;
      node.dataset.shown = String(full.length);
      state.ui.talk = { index: state.ui.talk?.index || 0, shown: full.length };
      el.hidden = false;
      return;
    }
    const current = state.ui.talk?.index || 0;
    if (current >= 4) {
      state.ui.talk = null;
      if (!getVault()?.settings?.introSeen && !getStoreError()) {
        await mutateVault((vault) => {
          vault.settings = { ...(vault.settings || {}), introSeen: true };
          return vault;
        });
      }
      await redraw();
      return;
    }
    state.ui.talk = { index: current + 1, shown: 0 };
    await redraw();
    return;
  }
  if (action === 'talk-replay') {
    state.ui.talk = { index: 0, shown: 0 };
    await redraw();
    return;
  }
  if (action === 'soon') {
    const names = gapNames();
    toast(names.length ? t('home.need', { list: names.join('、') }) : t('home.soon'));
    return;
  }
  if (action === 'export-backup') {
    if (getStoreError()) return toast(t('store.errTitle'));
    const payload = {
      kind: 'tax-free-copilot-backup',
      v: 1,
      exportedAt: new Date().toISOString(),
      vault: getVault()
    };
    const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'tax-refund-backup.json';
    link.click();
    URL.revokeObjectURL(url);
    toast(t('backup.done'));
    return;
  }
  if (action === 'pick-backup') {
    document.getElementById('backup-file')?.click();
    return;
  }
  if (action === 'edit-profile') {
    state.ui.editing = true;
    state.ui.profileDraft = { ...getVault().profile };
    await redraw();
    return;
  }
  if (action === 'pick-passport') {
    document.getElementById('passport-file')?.click();
    return;
  }
  if (action === 'apply-mrz') {
    const parsed = parseMrz(document.getElementById('mrz-paste')?.value || '');
    if (!parsed.fields) return toast(t('ocr.empty'));
    applyFields(parsed.fields, !parsed.ok);
    await redraw();
    return;
  }
  if (action === 'convert-tw') {
    const draft = readProfileForm();
    const result = parseTaiwanAddress(draft.addressZh);
    draft.addressEn = result.english;
    state.ui.profileDraft = draft;
    const box = document.querySelector('[name="addressEn"]');
    if (box) box.value = result.english;
    toast(result.warnings.length ? t('profile.addrWarn') : t('profile.converted'));
    return;
  }
  if (action === 'save-profile') {
    const profile = readProfileForm();
    if (!profile.addressEn && profile.addressZh) profile.addressEn = parseTaiwanAddress(profile.addressZh).english;
    if (profile.passportNo === SPECIMEN) return toast(t('profile.specimen'));
    const errors = validateProfile(profile);
    state.ui.profileDraft = profile;
    if (Object.keys(errors).length) {
      state.ui.errors = errors;
      state.ui.scrollInvalid = true;
      await redraw();
      return;
    }
    profile.saved = true;
    await mutateVault((vault) => {
      vault.profile = profile;
      return vault;
    });
    state.ui.errors = {};
    state.ui.editing = false;
    state.ui.profileDraft = null;
    toast(t('profile.saved'));
    await redraw();
    return;
  }
  if (action === 'save-account') {
    const id = el.dataset.platform;
    const root = document.getElementById(`acct-${id}`);
    const loginId = root?.querySelector('[data-field="id"]')?.value.trim() || '';
    const note = root?.querySelector('[data-field="note"]')?.value.trim() || '';
    const password = root?.querySelector('[data-field="secret"]')?.value || '';
    if (looksLikeCardNumber(`${loginId} ${note} ${password}`)) return toast(t('err.card'));
    await mutateVault((vault) => {
      vault.accounts = vault.accounts && typeof vault.accounts === 'object' ? vault.accounts : {};
      vault.accounts[id] = { loginId, note, password };
      return vault;
    });
    toast(t('accounts.saved'));
    await redraw();
    return;
  }
  if (action === 'start-camera') return onStartCamera();
  if (action === 'stop-camera') {
    stopCamera();
    await redraw();
    return;
  }
  if (action === 'pick-album') return document.getElementById('file-album')?.click();
  if (action === 'decode-sample') {
    const payload = await decodeImage(el.dataset.src);
    if (!payload) return toast(t('scan.notFound'));
    await stageDraft(payload, '');
    return;
  }
  if (action === 'save-draft') return saveDraft();
  if (action === 'receipt-tab') {
    state.ui.receiptTab = el.dataset.tab;
    await redraw();
    return;
  }
  if (action === 'save-receipt') {
    const id = el.dataset.receipt;
    await mutateVault((vault) => {
      vault.receipts = vault.receipts.map((receipt) => receipt.id === id ? readReceipt(receipt) : receipt);
      return vault;
    });
    toast(t('profile.saved'));
    await redraw();
    return;
  }
  if (action === 'add-item') {
    await mutateVault((vault) => {
      vault.receipts = vault.receipts.map((receipt) => {
        if (receipt.id !== el.dataset.receipt) return receipt;
        receipt.items.push({ id: uid('i'), name: '', qty: '1', priceIncl: '', packed: true });
        return receipt;
      });
      return vault;
    });
    await redraw();
    return;
  }
  if (action === 'toggle-packed') {
    if (el.checked) {
      await mutateVault((vault) => {
        vault.receipts = vault.receipts.map((receipt) => {
          if (receipt.id !== el.dataset.receipt) return receipt;
          receipt.items = receipt.items.map((item) => item.id === el.dataset.item ? { ...item, packed: true } : item);
          return receipt;
        });
        return vault;
      });
      return;
    }
    showOverlay(`<div class="sheet" role="dialog"><h2>${t('receipts.void')}</h2><p>${t('receipts.voidConfirm')}</p><div class="row"><button type="button" class="btn-danger" data-action="confirm-void" data-receipt="${el.dataset.receipt}" data-item="${el.dataset.item}">${t('receipts.void')}</button><button type="button" class="btn-ghost" data-action="close-overlay">${t('common.cancel')}</button></div></div>`);
    return;
  }
  if (action === 'void-receipt' || action === 'confirm-void') {
    if (action === 'void-receipt') {
      showOverlay(`<div class="sheet" role="dialog"><h2>${t('receipts.void')}</h2><p>${t('receipts.voidConfirm')}</p><div class="row"><button type="button" class="btn-danger" data-action="confirm-void" data-receipt="${el.dataset.receipt}">${t('receipts.void')}</button><button type="button" class="btn-ghost" data-action="close-overlay">${t('common.cancel')}</button></div></div>`);
      return;
    }
    await mutateVault((vault) => {
      vault.receipts = vault.receipts.map((receipt) => {
        if (receipt.id !== el.dataset.receipt) return receipt;
        return {
          ...receipt,
          voided: true,
          voidReason: 'missing-item',
          customs: null,
          items: receipt.items.map((item) => item.id === el.dataset.item ? { ...item, packed: false } : item)
        };
      });
      return vault;
    });
    hideOverlay();
    toast(t('receipts.voided'));
    await redraw();
    return;
  }
  if (action === 'shoot') {
    state.ui.shot = { receipt: el.dataset.receipt };
    document.getElementById('shot-product')?.click();
    return;
  }
  if (action === 'set-method') {
    await mutateVault((vault) => {
      vault.refundMethod = el.dataset.method;
      return vault;
    });
    await redraw();
    return;
  }
  if (action === 'save-trip') {
    const trip = readTripForm();
    const sticker = Boolean(values(document.getElementById('trip-form')).vjwSticker);
    const errors = validateTrip(trip);
    if (Object.keys(errors).length) {
      state.ui.errors = errors;
      state.ui.scrollInvalid = true;
      toast(t(`err.${errors.order || errors.departJapanAt || 'date'}`));
      await redraw();
      return;
    }
    await mutateVault((vault) => {
      vault.trip = trip;
      vault.vjwSticker = sticker;
      return vault;
    });
    state.ui.errors = {};
    toast(t('depart.saved'));
    await redraw();
    return;
  }
  if (action === 'pick-airport') {
    state.ui.airportId = el.value;
    const found = state.data.airports.find((item) => item.id === el.value);
    if (found && !found.vjw) state.ui.airportTab = 'kiosk';
    await redraw();
    return;
  }
  if (action === 'airport-tab') {
    state.ui.airportTab = el.dataset.tab;
    state.ui.airportFlow = '';
    await redraw();
    return;
  }
  if (action === 'pass-inspection' || action === 'apply-customs') {
    const result = action === 'pass-inspection' ? 'completed' : el.dataset.result;
    const airportId = document.getElementById('airport-select')?.value || getVault()?.trip?.airportId || '';
    await mutateVault((vault) => {
      vault.receipts = vault.receipts.map((receipt) => {
        const status = receiptStatus(receipt, vault);
        const hit = result === 'not_completed' ? status === 'awaiting_customs' : ['awaiting_customs', 'not_completed'].includes(status);
        if (!hit || receipt.voided) return receipt;
        return { ...receipt, customs: result, customsAt: new Date().toISOString(), customsAirport: airportId };
      });
      return vault;
    });
    state.ui.airportFlow = result === 'not_completed' ? 'inspect' : 'completed';
    state.ui.airportId = airportId;
    toast(result === 'completed' ? t('airport.passedToast') : t('airport.redLead'));
    await redraw();
  }
}

export function bind() {
  document.addEventListener('click', (event) => {
    const el = event.target.closest('[data-action]');
    if (!el) {
      if (state.ui.langOpen && !event.target.closest('.lang-pop') && !event.target.closest('.lang-btn')) {
        state.ui.langOpen = false;
        redraw();
      }
      return;
    }
    if (el.tagName === 'SELECT' || el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') return;
    if (el.tagName === 'BUTTON' && el.getAttribute('type') === 'submit') return;
    event.preventDefault();
    run(el.dataset.action, el).catch(() => toast(t('err.generic')));
  });
  document.addEventListener('submit', (event) => {
    event.preventDefault();
    const action = event.submitter?.dataset?.action;
    if (action) run(action, event.submitter).catch(() => toast(t('err.generic')));
  });
  document.addEventListener('change', (event) => {
    const target = event.target;
    if (target.id === 'backup-file') return onBackupFile(target);
    if (target.id === 'passport-file') return onPassportFile(target);
    if (target.id === 'file-album') return onAlbum(target);
    if (target.id === 'shot-product') return onShot(target);
    const el = target.closest('[data-action]');
    if (el) run(el.dataset.action, el).catch(() => toast(t('err.generic')));
  });
  document.addEventListener('input', (event) => {
    if (!event.target.closest('#profile-form')) return;
    state.ui.profileDraft = readProfileForm();
    const box = document.getElementById('profile-gaps');
    if (box) box.innerHTML = gapBox(state.ui.profileDraft);
  });
  document.addEventListener('touchstart', (event) => {
    if (event.target.closest('.carousel')) touchX = event.changedTouches[0].clientX;
  }, { passive: true });
  document.addEventListener('touchend', (event) => {
    const box = event.target.closest('.carousel');
    if (!box) return;
    const dx = event.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) < 48) return;
    slideBy(box.dataset.carousel, dx < 0 ? 1 : -1);
  }, { passive: true });
}

async function onBackupFile(input) {
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  if (getStoreError()) return toast(t('store.errTitle'));
  try {
    const data = JSON.parse(await file.text());
    if (data?.kind !== 'tax-free-copilot-backup' || !data.vault?.profile) return toast(t('backup.bad'));
    if (!window.confirm(t('backup.confirm'))) return;
    await saveVault(data.vault);
    state.ui.profileDraft = null;
    state.ui.editing = false;
    toast(t('backup.imported'));
    await redraw();
  } catch {
    toast(t('backup.bad'));
  }
}

export function syncHomeTalk() {
  clearInterval(talkTimer);
  const node = document.querySelector('[data-talk]');
  if (!node) return;
  const full = node.dataset.full || '';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const paint = (count) => {
    node.textContent = full.slice(0, count);
    node.dataset.shown = String(count);
    const index = state.ui.talk?.index || 0;
    state.ui.talk = { index, shown: count };
    const button = document.querySelector('[data-action="talk-next"]');
    if (button) button.hidden = count < full.length;
  };
  let count = Number(node.dataset.shown || 0);
  if (reduced || count >= full.length) {
    paint(full.length);
    return;
  }
  talkTimer = setInterval(() => {
    count += 1;
    paint(count);
    if (count >= full.length) clearInterval(talkTimer);
  }, 38);
}

function restoreAccountFields() {
  const data = getVault();
  for (const [id, account] of Object.entries(data?.accounts || {})) {
    const root = document.getElementById(`acct-${id}`);
    if (!root || !account) continue;
    const pairs = [
      ['id', account.loginId || account.email || ''],
      ['note', account.note || ''],
      ['secret', account.password || '']
    ];
    for (const [field, value] of pairs) {
      const input = root.querySelector(`[data-field="${field}"]`);
      if (!input || !value || document.activeElement === input || input.value === value) continue;
      input.value = value;
    }
  }
}

export async function hydrate() {
  restoreAccountFields();
  for (const img of document.querySelectorAll('img[data-file]')) {
    const url = await getFileUrl(img.dataset.file);
    if (url) img.src = url;
  }
}

export { deleteFile };
