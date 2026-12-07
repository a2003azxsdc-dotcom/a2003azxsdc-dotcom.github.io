import { convertAddress } from './address.js';
import { redraw } from './bus.js';
import { generateSitePassword, passwordStrength } from './crypto.js';
import { detectPlatform } from './detect.js';
import { estimateYen, newReceipt, receiptStatus, validateProfile, validateTrip } from './domain.js';
import { buildIcs, buildReminders } from './ics.js';
import { t } from './i18n.js';
import { SPECIMEN_MRZ, parseMrz } from './mrz.js';
import { state } from './state.js';
import { changePassphrase, createVault, deleteFile, exportBackup, getFileUrl, getVault, hasVault, importBackup, isUnlocked, lockVault, mutateVault, putFile, registerPasskey, saveVault, unlockVault, unlockWithPasskey, wipeStore } from './store.js';
import { copyText, downloadText, looksLikeCardNumber, openExternal, todayISO } from './util.js';
import { idReminderSheet, scanSheet, smsSheet, voidSheet, wipeSheet } from './view.js';

let stream = null;
let scanTimer = 0;
let toastTimer = 0;

export function toast(message) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = message;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 2600);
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
    if (el.type === 'radio') {
      if (el.checked) data[el.name] = el.value;
      else if (!(el.name in data)) data[el.name] = '';
    } else if (el.type === 'checkbox') data[el.name] = el.checked;
    else data[el.name] = el.value.trim();
  }
  return data;
}

function captureVaultDraft() {
  const data = values(document.getElementById('vault-form'));
  if (!data.passportNo && !document.getElementById('vault-form')) return;
  const current = getVault();
  if (!current) return;
  state.ui.vaultDraft = profileFromForm(data, current.profile);
  state.ui.tripDraft = tripFromForm(data, current.trip);
}

function profileFromForm(data, prev) {
  const notes = {};
  for (const item of state.data.platforms) {
    notes[item.id] = {
      loginId: data[`login-${item.id}`] || '',
      password: data[`pass-${item.id}`] || '',
      note: data[`text-${item.id}`] || ''
    };
  }
  const fields = {};
  for (const [key, value] of Object.entries(data)) {
    if (key.startsWith('addr_')) fields[key.slice(5)] = value;
  }
  return {
    ...prev,
    passportNo: (data.passportNo || '').toUpperCase(),
    surname: (data.surname || '').toUpperCase(),
    givenNames: (data.givenNames || '').toUpperCase(),
    sitePassword: data.sitePassword || prev.sitePassword || '',
    vjwAccount: Boolean(data.vjwAccount),
    vjwSticker: Boolean(data.vjwSticker),
    nationality: (data.nationality || '').toUpperCase(),
    dob: data.dob || '',
    sex: data.sex || '',
    expiry: data.expiry || '',
    email: data.email || '',
    refundMethod: data.refundMethod || '',
    address: {
      lang: data.addressLang || prev.address?.lang || 'zh-TW',
      original: data.addressOriginal || '',
      english: data.addressEnglish || '',
      fields
    },
    platformNotes: notes
  };
}

function tripFromForm(data, prev) {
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

function notesHaveCard(profile) {
  const blob = JSON.stringify(profile.platformNotes || {});
  return looksLikeCardNumber(blob);
}

function showErrors(errors) {
  state.ui.errors = errors;
  state.ui.scrollInvalid = true;
}

async function onCreate() {
  const data = values(document.getElementById('create-form'));
  if ((data.passphrase || '').length < 10) return toast(t('err.shortPass'));
  if (data.passphrase !== data.confirm) return toast(t('err.passMismatch'));
  state.ui.busy = 'key';
  await redraw();
  try {
    await createVault(data.passphrase);
    toast(t('vault.created'));
  } catch {
    toast(t('err.generic'));
  }
  state.ui.busy = '';
  await redraw();
}

async function onUnlock() {
  const data = values(document.getElementById('unlock-form'));
  try {
    await unlockVault(data.passphrase || '');
    toast(t('vault.unlocked'));
    await redraw();
  } catch {
    toast(t('err.badPass'));
  }
}

async function onSaveVault() {
  const current = getVault();
  const data = values(document.getElementById('vault-form'));
  const profile = profileFromForm(data, current.profile);
  const trip = tripFromForm(data, current.trip);
  if (profile.passportNo === 'L898902C3') {
    showErrors({ passportNo: 'specimen' });
    await redraw();
    return;
  }
  if (notesHaveCard(profile)) {
    toast(t('err.card'));
    return;
  }
  const errors = { ...validateProfile(profile), ...validateTrip(trip) };
  if (errors.english) errors.addressEnglish = errors.english;
  if (errors.order) errors.outboundDate = 'order';
  if (Object.keys(errors).length) {
    showErrors(errors);
    toast(t('err.fix'));
    await redraw();
    return;
  }
  state.ui.errors = {};
  state.ui.vaultDraft = null;
  state.ui.tripDraft = null;
  await saveVault({ ...current, profile, trip });
  toast(t('vault.saved'));
  await redraw();
}

function addressFieldsFromForm() {
  const data = values(document.getElementById('vault-form'));
  const fields = {};
  for (const [key, value] of Object.entries(data)) {
    if (key.startsWith('addr_')) fields[key.slice(5)] = value;
  }
  return { lang: data.addressLang || 'zh-TW', fields, data };
}

async function onConvert() {
  const { lang, fields } = addressFieldsFromForm();
  const result = convertAddress(lang, fields);
  const box = document.querySelector('[name="addressEnglish"]');
  if (box) box.value = result.english;
  toast(result.warnings.length ? t('addr.warn') : t('addr.converted'));
}

async function onParseMrz(sample) {
  const area = document.querySelector('[name="mrz"]');
  if (sample && area) area.value = SPECIMEN_MRZ;
  const parsed = parseMrz(area?.value || '');
  if (!parsed.fields) return toast(t('vault.mrzFail'));
  const map = {
    passportNo: parsed.fields.passportNo,
    surname: parsed.fields.surname,
    givenNames: parsed.fields.givenNames,
    nationality: parsed.fields.nationality,
    dob: parsed.fields.dob,
    sex: parsed.fields.sex,
    expiry: parsed.fields.expiry
  };
  for (const [name, value] of Object.entries(map)) {
    const input = document.querySelector(`[name="${name}"]`);
    if (input && value) {
      if (input.tagName === 'SELECT') input.value = value;
      else input.value = value;
    }
  }
  toast(parsed.ok ? (sample ? t('vault.specimenDone') : t('vault.mrzOk')) : t('vault.mrzSoft', { n: parsed.errors.length }));
}

async function fileToJpeg(file) {
  const bitmap = await createImageBitmap(file);
  const max = 1600;
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext('2d');
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.82));
  bitmap.close?.();
  return new Uint8Array(await blob.arrayBuffer());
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
      const detector = new BarcodeDetector({ formats: ['qr_code'] });
      const found = await detector.detect(canvas);
      if (found?.[0]?.rawValue) return found[0].rawValue;
    } catch {
      /* jsQR below */
    }
  }
  const code = window.jsQR?.(image.data, image.width, image.height, { inversionAttempts: 'attemptBoth' });
  return code?.data || '';
}

function loadImg(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function requireUnlock() {
  if (isUnlocked()) return true;
  toast(t('receipts.locked'));
  location.hash = '#/vault';
  return false;
}

async function openScanResult(payload, extra = {}) {
  const hit = detectPlatform(payload, state.data.rules);
  const trusted = Boolean(hit && hit.verified !== false && hit.confidence !== 'low');
  const vault = getVault();
  const money = String(payload).match(/(?:JPY|¥)\s*([0-9][0-9,]{2,})/i);
  state.ui.pendingScan = {
    payload,
    platformId: trusted ? hit.platformId : '',
    suggested: hit?.platformId || '',
    confidence: hit?.confidence || '',
    low: !trusted,
    estimate: money ? Number(money[1].replace(/,/g, '')) : estimateYen({ totalExcl: '', totalIncl: '' }) || 0,
    bound: Boolean(trusted && vault?.bound?.[hit.platformId]),
    photoId: extra.photoId || ''
  };
  showOverlay(scanSheet(state.ui.pendingScan));
}

async function persistPending(markBound, nextHash) {
  if (!requireUnlock()) return false;
  const pending = state.ui.pendingScan;
  if (!pending) return;
  const picked = document.getElementById('manual-platform')?.value || pending.platformId;
  if (markBound && picked) {
    await mutateVault((vault) => {
      vault.bound[picked] = { at: new Date().toISOString(), via: 'scan' };
      return vault;
    });
  }
  const receipt = newReceipt({
    platformId: picked,
    qrPayload: pending.payload,
    confidence: pending.low ? 'low' : (pending.confidence || 'high'),
    receiptPhotoId: pending.photoId || ''
  });
  await mutateVault((vault) => {
    vault.receipts.unshift(receipt);
    return vault;
  });
  hideOverlay();
  state.ui.pendingScan = null;
  location.hash = nextHash || `#/receipt/${receipt.id}`;
  return true;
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
  const height = Math.max(1, Math.round(video.videoHeight * (width / video.videoWidth)));
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(video, 0, 0, width, height);
  let payload = '';
  if ('BarcodeDetector' in window) {
    try {
      const detector = new BarcodeDetector({ formats: ['qr_code'] });
      const found = await detector.detect(canvas);
      payload = found?.[0]?.rawValue || '';
    } catch {
      payload = '';
    }
  }
  if (!payload && window.jsQR) {
    const image = ctx.getImageData(0, 0, width, height);
    payload = window.jsQR(image.data, width, height, { inversionAttempts: 'attemptBoth' })?.data || '';
  }
  if (payload) {
    stopCamera();
    if (navigator.vibrate) navigator.vibrate(20);
    await openScanResult(payload);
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

function readReceipt(receipt) {
  const data = values(document.getElementById('receipt-form'));
  if (!data.merchant && !document.getElementById('receipt-form')) return receipt;
  const items = (receipt.items || []).map((item) => ({
    ...item,
    name: data[`item-name-${item.id}`] ?? item.name,
    qty: data[`item-qty-${item.id}`] ?? item.qty,
    priceIncl: data[`item-price-${item.id}`] ?? item.priceIncl
  }));
  return {
    ...receipt,
    merchant: data.merchant ?? receipt.merchant,
    platformId: data.platformId ?? receipt.platformId,
    purchasedOn: data.purchasedOn ?? receipt.purchasedOn,
    totalIncl: data.totalIncl ?? receipt.totalIncl,
    totalExcl: data.totalExcl ?? receipt.totalExcl,
    note: data.note ?? receipt.note,
    bagPacked: typeof data.bagPacked === 'boolean' ? data.bagPacked : receipt.bagPacked,
    items
  };
}

async function updateReceipt(id, fn) {
  let updated = null;
  await mutateVault((vault) => {
    vault.receipts = vault.receipts.map((receipt) => {
      if (receipt.id !== id) return receipt;
      const base = document.getElementById('receipt-form') ? readReceipt(receipt) : receipt;
      updated = fn(base);
      return updated;
    });
    return vault;
  });
  return updated;
}

function icsText() {
  const vault = getVault();
  return buildIcs(buildReminders(vault, {
    pretripSummary: t('ics.pretripSummary'),
    pretripBody: t('ics.pretripBody'),
    arrivalSummary: t('ics.arrivalSummary'),
    arrivalBody: t('ics.arrivalBody'),
    departSummary: t('ics.departSummary'),
    departBody: t('ics.departBody'),
    returnSummary: t('ics.returnSummary'),
    returnBody: t('ics.returnBody')
  }));
}

async function sandboxAdvance(dir) {
  const box = state.ui.sandbox;
  if (!box) return;
  const platform = state.data.platforms.find((item) => item.id === box.platformId);
  const step = platform.sandboxSteps[box.step];
  if (dir > 0) {
    if (step === 'terms' && !document.querySelector('[name="sandbox-terms"]')?.checked) return toast(t('sandbox.needAck'));
    if (step === 'email') {
      const email = document.querySelector('[name="sandboxEmail"]')?.value.trim() || '';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return toast(t('err.email'));
      box.email = email;
    }
    if (step === 'code' && (document.querySelector('[name="sandboxCode"]')?.value || '').trim() !== '482913') return toast(t('sandbox.badCode'));
    if (step === 'loginid') {
      const typed = document.querySelector('[name="sandboxLogin"]')?.value.trim();
      if (typed) {
        await mutateVault((vault) => {
          vault.profile.platformNotes[box.platformId] = {
            ...(vault.profile.platformNotes[box.platformId] || {}),
            loginId: typed
          };
          return vault;
        });
      }
    }
    if (step === 'method') {
      const picked = document.querySelector('[name="sandboxMethod"]:checked')?.value || '';
      if (!picked) return toast(t('sandbox.needMethod'));
      box.method = picked;
      await mutateVault((vault) => {
        vault.profile.refundMethod = vault.profile.refundMethod || picked;
        return vault;
      });
    }
    if (step === 'sms' && !document.querySelector('[name="sandbox-sms"]')?.checked) return toast(t('sandbox.needAck'));
    if (step === 'recaptcha' && !document.querySelector('[name="sandbox-captcha"]')?.checked) return toast(t('sandbox.needAck'));
    if (box.step >= platform.sandboxSteps.length - 1) {
      await mutateVault((vault) => {
        vault.sandboxDone[box.platformId] = new Date().toISOString();
        return vault;
      });
      toast(t('sandbox.finished'));
      if (box.platformId === 'j-taxrefund') {
        showOverlay(idReminderSheet());
        return;
      }
      location.hash = '#/sandbox';
      return;
    }
    box.step += 1;
  } else if (box.step > 0) box.step -= 1;
  await redraw();
}

async function run(action, el) {
  try {
    await handle(action, el);
  } catch {
    toast(t('err.generic'));
  }
}

async function handle(action, el) {
  if (action === 'toggle-lang') {
    if (document.getElementById('vault-form')) captureVaultDraft();
    state.ui.langOpen = !state.ui.langOpen;
    await redraw();
    return;
  }
  if (action === 'set-lang') {
    if (document.getElementById('vault-form')) captureVaultDraft();
    const { setLang } = await import('./i18n.js');
    await setLang(el.dataset.lang);
    state.ui.langOpen = false;
    await redraw();
    return;
  }
  if (action === 'close-overlay') return hideOverlay();
  if (action === 'open-sms') return showOverlay(smsSheet());
  if (action === 'ask-wipe') return showOverlay(wipeSheet());
  if (action === 'more-banners') {
    state.ui.moreBanners = !state.ui.moreBanners;
    await redraw();
    return;
  }
  if (action === 'dismiss-banner') {
    const id = el.dataset.id;
    await mutateVault((vault) => {
      vault.dismiss[id] = todayISO();
      return vault;
    });
    await redraw();
    return;
  }
  if (action === 'create-vault') return onCreate();
  if (action === 'unlock') return onUnlock();
  if (action === 'lock') {
    lockVault();
    toast(t('vault.locked'));
    await redraw();
    return;
  }
  if (action === 'save-vault') return onSaveVault();
  if (action === 'convert-address') return onConvert();
  if (action === 'address-lang') {
    captureVaultDraft();
    if (state.ui.vaultDraft) state.ui.vaultDraft.address.lang = el.value;
    await redraw();
    return;
  }
  if (action === 'parse-mrz') return onParseMrz(false);
  if (action === 'fill-specimen') return onParseMrz(true);
  if (action === 'generate-password') {
    const password = generateSitePassword(20);
    state.ui.generatedPassword = password;
    state.ui.passwordScore = passwordStrength(password);
    const slot = document.getElementById('gen-pass');
    if (slot) slot.innerHTML = `<code></code>`;
    if (slot) slot.querySelector('code').textContent = password;
    const site = document.querySelector('[name="sitePassword"]');
    if (site && !site.value) site.value = password;
    const meter = slot?.parentElement?.querySelector('.meter b');
    if (meter) meter.style.width = `${state.ui.passwordScore * 25}%`;
    return;
  }
  if (action === 'copy-generated') {
    if (!state.ui.generatedPassword) return;
    await copyText(state.ui.generatedPassword);
    toast(t('common.copied'));
    return;
  }
  if (action === 'store-password') {
    const id = document.getElementById('gen-platform')?.value;
    const input = document.querySelector(`[name="pass-${id}"]`);
    if (!state.ui.generatedPassword || !input) return toast(t('vault.passwordEmpty'));
    if (looksLikeCardNumber(state.ui.generatedPassword)) return toast(t('err.card'));
    input.value = state.ui.generatedPassword;
    toast(t('vault.passwordStaged'));
    return;
  }
  if (action === 'copy-value') {
    const input = document.querySelector(`[name="${el.dataset.name}"]`);
    if (!input?.value) return;
    await copyText(input.value);
    toast(t('common.copied'));
    return;
  }
  if (action === 'copy-text') {
    const value = el.dataset.text || '';
    if (!value) return;
    await copyText(value);
    toast(t('common.copied'));
    return;
  }
  if (action === 'guide-copy') {
    const key = el.dataset.key;
    const vault = getVault();
    const value = {
      email: vault?.profile.email,
      passportNo: vault?.profile.passportNo,
      englishName: [vault?.profile.surname, vault?.profile.givenNames].filter(Boolean).join(' '),
      englishAddress: vault?.profile.address?.english
    }[key] || '';
    if (!value) return;
    await copyText(value);
    state.ui.guideStep = Number(el.dataset.index) + 1;
    toast(t('common.copied'));
    await redraw();
    document.querySelector('.copy-row.next')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }
  if (action === 'mark-bound') {
    if (!requireUnlock()) return;
    const id = el.dataset.platform;
    await mutateVault((vault) => {
      vault.bound[id] = { at: new Date().toISOString(), via: 'guide' };
      return vault;
    });
    toast(t('guide.boundSaved'));
    if (id === 'j-taxrefund') showOverlay(idReminderSheet());
    await redraw();
    return;
  }
  if (action === 'open-url') {
    if (!state.online) return toast(t('guide.offline'));
    if (el.dataset.status && el.dataset.status !== 'verified') toast(t('common.unverifiedLink'));
    openExternal(el.dataset.url);
    return;
  }
  if (action === 'export-ics') {
    if (!requireUnlock()) return;
    const vault = getVault();
    const events = buildReminders(vault, {
      pretripSummary: t('ics.pretripSummary'),
      pretripBody: t('ics.pretripBody'),
      arrivalSummary: t('ics.arrivalSummary'),
      arrivalBody: t('ics.arrivalBody'),
      departSummary: t('ics.departSummary'),
      departBody: t('ics.departBody'),
      returnSummary: t('ics.returnSummary'),
      returnBody: t('ics.returnBody')
    });
    if (!events.length) {
      state.ui.focus = 'trip-section';
      location.hash = '#/vault';
      toast(t('ics.needDates'));
      return;
    }
    downloadText('tax-free-copilot-reminders.ics', buildIcs(events), 'text/calendar;charset=utf-8');
    await mutateVault((next) => {
      next.icsExportedAt = new Date().toISOString();
      return next;
    });
    toast(t('ics.saved'));
    await redraw();
    return;
  }
  if (action === 'export-backup') {
    const payload = await exportBackup();
    downloadText(`tax-free-copilot-backup-${todayISO()}.json`, JSON.stringify(payload), 'application/json');
    toast(t('vault.exported'));
    return;
  }
  if (action === 'import-backup') {
    const file = document.getElementById('import-file')?.files?.[0];
    const pass = document.querySelector('[name="importPass"]')?.value || '';
    if (!file || !pass) return toast(t('vault.importNeed'));
    try {
      const payload = JSON.parse(await file.text());
      await importBackup(payload, pass);
      toast(t('vault.imported'));
      await redraw();
    } catch {
      toast(t('err.badPass'));
    }
    return;
  }
  if (action === 'confirm-wipe') {
    const word = document.querySelector('[name="wipeWord"]')?.value.trim();
    if (word !== 'DELETE') return toast(t('vault.wipeMismatch'));
    await wipeStore();
    hideOverlay();
    toast(t('vault.wiped'));
    location.hash = '#/home';
    await redraw();
    return;
  }
  if (action === 'register-passkey') {
    const result = await registerPasskey();
    toast(t(result.ok ? 'vault.passkeyOn' : `vault.passkey.${result.reason}`));
    await redraw();
    return;
  }
  if (action === 'passkey-unlock') {
    const result = await unlockWithPasskey();
    toast(t(result.ok ? 'vault.unlocked' : `vault.passkey.${result.reason}`));
    await redraw();
    return;
  }
  if (action === 'sandbox-next') return sandboxAdvance(1);
  if (action === 'sandbox-back') return sandboxAdvance(-1);
  if (action === 'scan-mode') {
    state.ui.scanMode = el.dataset.mode;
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
  if (action === 'pick-photo') return document.getElementById('file-photo')?.click();
  if (action === 'decode-sample') {
    const payload = await decodeImage(el.dataset.src);
    if (!payload) return toast(t('scan.notFound'));
    await openScanResult(payload);
    return;
  }
  if (action === 'use-paste') {
    const payload = document.getElementById('paste-qr')?.value.trim();
    if (!payload) return;
    await openScanResult(payload);
    return;
  }
  if (action === 'save-scan') return persistPending(false);
  if (action === 'stage-bound') return persistPending(true);
  if (action === 'stage-guide') {
    await persistPending(false, `#/guide/${el.dataset.platform}`);
    return;
  }
  if (action === 'receipt-tab') {
    state.ui.receiptTab = el.dataset.tab;
    await redraw();
    return;
  }
  if (action === 'add-manual-receipt') {
    if (!requireUnlock()) return;
    const receipt = newReceipt();
    await mutateVault((vault) => {
      vault.receipts.unshift(receipt);
      return vault;
    });
    location.hash = `#/receipt/${receipt.id}`;
    return;
  }
  if (action === 'save-receipt') {
    const id = el.dataset.receipt;
    await updateReceipt(id, (receipt) => receipt);
    if (Number(getVault().receipts.find((item) => item.id === id)?.totalExcl) > 0 && Number(getVault().receipts.find((item) => item.id === id).totalExcl) < 5000) toast(t('receipts.underMin'));
    else toast(t('vault.saved'));
    await redraw();
    return;
  }
  if (action === 'add-item') {
    const id = el.dataset.receipt;
    await updateReceipt(id, (receipt) => {
      receipt.items.push({ id: `i${Date.now().toString(36)}`, name: '', qty: '1', priceIncl: '', packed: true });
      return receipt;
    });
    await redraw();
    return;
  }
  if (action === 'remove-item') {
    const { receipt, item } = el.dataset;
    await updateReceipt(receipt, (row) => {
      row.items = row.items.filter((entry) => entry.id !== item);
      if (!row.items.length) row.items.push({ id: `i${Date.now().toString(36)}`, name: '', qty: '1', priceIncl: '', packed: true });
      return row;
    });
    await redraw();
    return;
  }
  if (action === 'toggle-packed') {
    const { receipt, item } = el.dataset;
    if (el.checked) {
      await updateReceipt(receipt, (row) => {
        row.items = row.items.map((entry) => entry.id === item ? { ...entry, packed: true } : entry);
        return row;
      });
      return;
    }
    showOverlay(voidSheet(receipt, item));
    return;
  }
  if (action === 'confirm-void') {
    await updateReceipt(el.dataset.receipt, (row) => {
      row.voided = true;
      row.voidReason = 'missing-item';
      row.customs = null;
      row.items = row.items.map((entry) => entry.id === el.dataset.item ? { ...entry, packed: false } : entry);
      return row;
    });
    hideOverlay();
    toast(t('void.done'));
    await redraw();
    return;
  }
  if (action === 'cancel-void') {
    hideOverlay();
    await redraw();
    return;
  }
  if (action === 'undo-void') {
    await updateReceipt(el.dataset.receipt, (row) => {
      row.voided = false;
      row.voidReason = '';
      row.items = row.items.map((entry) => ({ ...entry, packed: true }));
      return row;
    });
    toast(t('receipts.restored'));
    await redraw();
    return;
  }
  if (action === 'delete-receipt') {
    const id = el.dataset.receipt;
    const receipt = getVault().receipts.find((item) => item.id === id);
    if (receipt?.receiptPhotoId) await deleteFile(receipt.receiptPhotoId);
    if (receipt?.productPhotoId) await deleteFile(receipt.productPhotoId);
    await mutateVault((vault) => {
      vault.receipts = vault.receipts.filter((item) => item.id !== id);
      return vault;
    });
    location.hash = '#/receipts';
    return;
  }
  if (action === 'shoot') {
    state.ui.shot = { kind: el.dataset.kind, receipt: el.dataset.receipt };
    document.getElementById(el.dataset.kind === 'product' ? 'shot-product' : 'shot-receipt')?.click();
    return;
  }
  if (action === 'open-ocr') {
    captureVaultDraft();
    state.ui.ocrOpen = !state.ui.ocrOpen;
    await redraw();
    return;
  }
  if (action === 'toggle-sticker') {
    if (!requireUnlock()) return;
    await mutateVault((vault) => {
      vault.profile.vjwSticker = Boolean(el.checked);
      return vault;
    });
    return;
  }
  if (action === 'report-platform') {
    if (!requireUnlock()) return;
    const url = document.getElementById('report-url')?.value.trim();
    if (!url) return toast(t('scan.reportNeed'));
    await mutateVault((vault) => {
      vault.reported = vault.reported || [];
      vault.reported.push({ url, at: new Date().toISOString() });
      return vault;
    });
    toast(t('scan.reported'));
    return;
  }
  if (action === 'pass-inspection') {
    const airportId = document.getElementById('airport-select')?.value || getVault()?.trip?.airportId || '';
    await mutateVault((vault) => {
      vault.receipts = vault.receipts.map((receipt) => {
        const status = receiptStatus(receipt, vault);
        if (!['not_completed', 'awaiting_customs'].includes(status) || receipt.voided) return receipt;
        return { ...receipt, customs: 'completed', customsAt: new Date().toISOString(), customsAirport: airportId };
      });
      return vault;
    });
    state.ui.airportFlow = 'completed';
    toast(t('airport.passedToast'));
    await redraw();
    return;
  }
  if (action === 'mark-customs' || action === 'apply-customs') {
    const result = el.dataset.result;
    const airportId = document.getElementById('airport-select')?.value || getVault()?.trip?.airportId || '';
    if (result === 'not_completed') {
      await mutateVault((vault) => {
        vault.receipts = vault.receipts.map((receipt) => {
          const current = document.getElementById('receipt-form') && receipt.id === el.dataset.receipt ? readReceipt(receipt) : receipt;
          const status = receiptStatus(current, vault);
          const hit = action === 'mark-customs' ? current.id === el.dataset.receipt : status === 'awaiting_customs';
          if (!hit || current.voided) return current;
          return { ...current, customs: 'not_completed', customsAt: new Date().toISOString(), customsAirport: airportId };
        });
        return vault;
      });
      state.ui.airportFlow = 'inspect';
      state.ui.airportId = airportId;
      if (action === 'mark-customs') location.hash = '#/airport';
      else await redraw();
      return;
    }
    let touched = 0;
    await mutateVault((vault) => {
      vault.receipts = vault.receipts.map((receipt) => {
        const current = document.getElementById('receipt-form') && receipt.id === el.dataset.receipt ? readReceipt(receipt) : receipt;
        const status = receiptStatus(current, vault);
        const hit = action === 'mark-customs' ? current.id === el.dataset.receipt : ['awaiting_customs', 'not_completed'].includes(status);
        if (!hit || current.voided) return current;
        if (action === 'mark-customs') {
          const named = current.items.some((item) => item.name.trim());
          const packed = current.items.every((item) => item.packed);
          if (!named || !packed) return current;
        }
        touched += 1;
        return { ...current, customs: 'completed', customsAt: new Date().toISOString(), customsAirport: airportId };
      });
      return vault;
    });
    if (!touched) return toast(t('airport.blocked'));
    state.ui.airportFlow = 'completed';
    state.ui.airportId = airportId;
    if (action === 'mark-customs') location.hash = '#/airport';
    else await redraw();
    return;
  }
  if (action === 'mark-refund') {
    await updateReceipt(el.dataset.receipt, (receipt) => ({ ...receipt, refundReceivedAt: new Date().toISOString() }));
    toast(t('receipts.refundSaved'));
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
}

async function onFile(input, mode) {
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  try {
    const payload = await decodeImage(file);
    let photoId = '';
    if (state.ui.scanMode === 'product') {
      if (!requireUnlock()) return;
      photoId = `p${Date.now().toString(36)}`;
      await putFile(photoId, await fileToJpeg(file));
      const vault = getVault();
      const target = [...(vault.receipts || [])].find((receipt) => !receipt.productPhotoId) || vault.receipts?.[0];
      if (target) {
        await updateReceipt(target.id, (receipt) => ({ ...receipt, productPhotoId: photoId }));
        toast(t('receipts.photoSaved'));
        location.hash = `#/receipt/${target.id}`;
        return;
      }
      const receipt = newReceipt({ productPhotoId: photoId });
      await mutateVault((next) => {
        next.receipts.unshift(receipt);
        return next;
      });
      location.hash = `#/receipt/${receipt.id}`;
      return;
    }
    if (isUnlocked() && (mode === 'photo' || !payload)) {
      photoId = `p${Date.now().toString(36)}`;
      await putFile(photoId, await fileToJpeg(file));
    }
    if (payload) {
      await openScanResult(payload, { photoId });
      return;
    }
    if (!requireUnlock()) return;
    if (!photoId) {
      photoId = `p${Date.now().toString(36)}`;
      await putFile(photoId, await fileToJpeg(file));
    }
    const receipt = newReceipt({ receiptPhotoId: photoId });
    await mutateVault((vault) => {
      vault.receipts.unshift(receipt);
      return vault;
    });
    toast(payload ? t('scan.savedPhoto') : t('scan.noQrSaved'));
    location.hash = `#/receipt/${receipt.id}`;
  } catch {
    toast(t('scan.notFound'));
  }
}

async function onShot(input) {
  const file = input.files?.[0];
  input.value = '';
  const shot = state.ui.shot;
  if (!file || !shot) return;
  try {
    const photoId = `p${Date.now().toString(36)}`;
    await putFile(photoId, await fileToJpeg(file));
    await updateReceipt(shot.receipt, (receipt) => {
      if (shot.kind === 'product') receipt.productPhotoId = photoId;
      else receipt.receiptPhotoId = photoId;
      return receipt;
    });
    toast(t('receipts.photoSaved'));
    await redraw();
  } catch {
    toast(t('err.generic'));
  }
}

export function bind() {
  document.addEventListener('click', (event) => {
    const el = event.target.closest('[data-action]');
    if (!el) {
      if (state.ui.langOpen && !event.target.closest('.lang-pop')) {
        state.ui.langOpen = false;
        redraw();
      }
      return;
    }
    if (el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA') return;
    if (el.tagName === 'BUTTON' && el.getAttribute('type') === 'submit') return;
    if (el.tagName === 'BUTTON') event.preventDefault();
    event.preventDefault();
    run(el.dataset.action, el);
  });
  document.addEventListener('submit', (event) => {
    event.preventDefault();
    const action = event.submitter?.dataset?.action;
    if (action) run(action, event.submitter);
  });
  document.addEventListener('change', (event) => {
    const target = event.target;
    if (target.id === 'file-album') return onFile(target, 'album');
    if (target.id === 'file-photo') return onFile(target, 'photo');
    if (target.id === 'shot-receipt' || target.id === 'shot-product') return onShot(target);
    const el = target.closest('[data-action]');
    if (el) run(el.dataset.action, el);
  });
}

export async function hydrate() {
  for (const img of document.querySelectorAll('img[data-file]')) {
    const url = await getFileUrl(img.dataset.file);
    if (url) img.src = url;
  }
}

export { icsText, changePassphrase };
