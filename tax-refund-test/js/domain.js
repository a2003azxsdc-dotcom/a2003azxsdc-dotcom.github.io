import { addDays, datePart, daysBetween, looksLikeCardNumber, parseLocalDateTime, todayISO, uid } from './util.js?v=tfc-test-2026-12-08-4';

export function emptyVault() {
  return {
    v: 2,
    profile: {
      saved: false,
      passportNo: '',
      surname: '',
      givenNames: '',
      nationality: '',
      dob: '',
      sex: '',
      expiry: '',
      email: '',
      addressZh: '',
      addressEn: ''
    },
    accounts: {},
    refundMethod: '',
    vjwAccount: false,
    vjwSticker: false,
    reported: [],
    trip: {
      outboundDate: '',
      arrivalDate: '',
      departJapanAt: '',
      returnHomeDate: '',
      airportId: '',
      flightNo: ''
    },
    bound: {},
    receipts: [],
    dismiss: {},
    settings: { lang: '' },
    icsExportedAt: ''
  };
}

export function profileReady(vault) {
  const profile = vault?.profile || {};
  return Boolean(profile.saved && profile.passportNo && profile.email && profile.addressEn);
}

export const PROFILE_GAPS = ['surname', 'givenNames', 'passportNo', 'nationality', 'expiry', 'email', 'addressEn'];

export function profileGaps(profile) {
  const source = profile || {};
  const surname = String(source.surname || '').trim().toUpperCase();
  const given = String(source.givenNames || '').trim().toUpperCase();
  const passport = String(source.passportNo || '').trim().toUpperCase();
  const nationality = String(source.nationality || '').trim().toUpperCase();
  const email = String(source.email || '').trim();
  const english = String(source.addressEn || source.address?.english || '').trim();
  const gaps = [];
  if (!/^[A-Z]+(?:[ -][A-Z]+)*$/.test(surname)) gaps.push('surname');
  if (!/^[A-Z]+(?:[ -][A-Z]+)*$/.test(given)) gaps.push('givenNames');
  if (!/^[A-Z0-9]{6,9}$/.test(passport)) gaps.push('passportNo');
  if (!/^[A-Z]{3}$/.test(nationality)) gaps.push('nationality');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(source.expiry || '')) gaps.push('expiry');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) gaps.push('email');
  if (!english || /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(english)) gaps.push('addressEn');
  return gaps;
}

export function hasRealReceipt(vault) {
  return (vault?.receipts || []).some((receipt) => !receipt.voided);
}

export function stageOf(vault, now = new Date()) {
  const profileOk = profileReady(vault);
  const receiptOk = hasRealReceipt(vault);
  const departDay = datePart(vault?.trip?.departJapanAt);
  const today = todayISO(now);
  const departAt = parseLocalDateTime(vault?.trip?.departJapanAt || '');
  const soon = departDay === today || (departAt && departAt.getTime() - now.getTime() <= 24 * 3600 * 1000 && departAt.getTime() >= now.getTime() - 6 * 3600 * 1000);
  let stage = 1;
  if (profileOk && receiptOk && soon) stage = 3;
  else if (profileOk && receiptOk) stage = 2;
  else if (profileOk) stage = 1;
  return { stage, profileOk, receiptOk, platformsUnlocked: receiptOk, departing: Boolean(soon) };
}

export function englishName(profile) {
  return [profile?.surname, profile?.givenNames].map((part) => String(part || '').trim()).filter(Boolean).join(' ');
}

export function receiptStatus(receipt, vault, now = new Date()) {
  if (receipt.voided) return 'void';
  if (receipt.refundReceivedAt) return 'refund_received';
  if (receipt.customs === 'not_completed') return 'not_completed';
  if (receipt.customs === 'completed') return 'completed';
  if (!receipt.merchant || !receipt.purchasedOn) return 'needs_setup';
  if (!receipt.platformId) return 'needs_setup';
  const deadline = addDays(receipt.purchasedOn, 90);
  if (deadline && deadline < todayISO(now)) return 'expired';
  return 'awaiting_customs';
}

export function coreChecks(vault) {
  return [
    { id: 'persona', ok: profileReady(vault), href: '#/profile' },
    { id: 'vjw', ok: Boolean(vault?.vjwAccount), href: '#/accounts' },
    { id: 'rehearsal', ok: hasRealReceipt(vault), href: '#/scan' }
  ];
}

export function readyToShop(vault) {
  return Boolean(vault) && coreChecks(vault).every((item) => item.ok);
}

export function readiness(vault) {
  return coreChecks(vault);
}

export function validateProfile(profile) {
  const errors = {};
  const passport = String(profile.passportNo || '').trim().toUpperCase();
  const surname = String(profile.surname || '').trim();
  const given = String(profile.givenNames || '').trim();
  const email = String(profile.email || '').trim();
  const nationality = String(profile.nationality || '').trim().toUpperCase();
  const english = String(profile.addressEn || profile.address?.english || '').trim();
  if (!/^[A-Z0-9]{6,9}$/.test(passport)) errors.passportNo = 'passport';
  if (!/^[A-Z]+(?:[ -][A-Z]+)*$/.test(surname)) errors.surname = 'name';
  if (!/^[A-Z]+(?:[ -][A-Z]+)*$/.test(given)) errors.givenNames = 'name';
  if (!/^[A-Z]{3}$/.test(nationality)) errors.nationality = 'nationality';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'email';
  if (!english || /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(english)) errors.addressEn = 'address';
  if (profile.dob && !/^\d{4}-\d{2}-\d{2}$/.test(profile.dob)) errors.dob = 'date';
  if (profile.expiry && !/^\d{4}-\d{2}-\d{2}$/.test(profile.expiry)) errors.expiry = 'date';
  for (const [id, note] of Object.entries(profile.platformNotes || {})) {
    const blob = `${note?.loginId || ''} ${note?.note || ''} ${note?.password || ''}`;
    if (looksLikeCardNumber(blob)) errors[`note-${id}`] = 'card';
  }
  return errors;
}

export function validateTrip(trip) {
  const errors = {};
  const order = [trip.outboundDate, trip.arrivalDate, datePart(trip.departJapanAt), trip.returnHomeDate].filter(Boolean);
  for (let i = 1; i < order.length; i += 1) {
    if (order[i] < order[i - 1]) errors.order = 'order';
  }
  if (trip.departJapanAt && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(trip.departJapanAt)) errors.departJapanAt = 'date';
  return errors;
}

export function activeBanners({ vault, hasVault, unlocked, online, now = new Date(), triggers = [] }) {
  const today = todayISO(now);
  const found = [];
  const push = (id) => {
    const rule = triggers.find((item) => item.id === id);
    if (!rule) return;
    if (rule.dismiss === 'day' && vault?.dismiss?.[id] === today) return;
    found.push(rule);
  };
  if (!online) push('offline');
  if (!hasVault) {
    push('vault-missing');
    return found;
  }
  if (!unlocked || !vault) {
    push('vault-locked');
    return found;
  }
  const trip = vault.trip || {};
  const untilOut = daysBetween(today, trip.outboundDate);
  const checks = coreChecks(vault);
  if (untilOut != null && untilOut >= 0 && untilOut <= 3 && checks.some((item) => !item.ok)) {
    push('pretrip-3d');
  }
  if (trip.arrivalDate === today && !vault.vjwSticker) push('arrival-sticker');
  const fresh = (vault.receipts || []).filter((receipt) => {
    const status = receiptStatus(receipt, vault, now);
    const day = (receipt.purchasedOn || receipt.createdAt || '').slice(0, 10);
    return status === 'needs_setup' && day === today;
  });
  if (fresh.length) {
    const rule = triggers.find((item) => item.id === 'shop-unbound');
    if (rule && vault.dismiss?.['shop-unbound'] !== today) {
      const merchant = fresh[0].merchant || '';
      found.push({
        ...rule,
        href: fresh[0].platformId ? `#/guide/${fresh[0].platformId}` : '#/receipts',
        vars: { n: fresh.length, shop: merchant || '—' }
      });
    }
  }
  const awaiting = (vault.receipts || []).filter((receipt) => ['awaiting_customs', 'not_completed'].includes(receiptStatus(receipt, vault, now)));
  if (awaiting.length > 1) push('pack-many');
  const departDay = datePart(trip.departJapanAt);
  const departAt = parseLocalDateTime(trip.departJapanAt);
  const within4h = departAt ? (departAt.getTime() - now.getTime()) : null;
  if (departDay === today || (within4h != null && within4h >= 0 && within4h <= 4 * 60 * 60 * 1000) || (departDay === today && awaiting.length)) {
    push('depart-urgent');
  }
  if (trip.returnHomeDate) {
    const since = daysBetween(trip.returnHomeDate, today);
    const waiting = (vault.receipts || []).some((receipt) => receiptStatus(receipt, vault, now) === 'completed');
    if (since != null && since >= 14 && since <= 45 && waiting) push('post-return-14');
  }
  const rank = { danger: 0, warn: 1, info: 2 };
  found.sort((a, b) => (rank[a.severity] ?? 9) - (rank[b.severity] ?? 9));
  return found;
}

export function newReceipt(partial = {}) {
  return {
    id: uid('r'),
    createdAt: new Date().toISOString(),
    platformId: partial.platformId || '',
    unknownLabel: partial.unknownLabel || '',
    qrPayload: partial.qrPayload || '',
    confidence: partial.confidence || '',
    merchant: partial.merchant || '',
    purchasedOn: partial.purchasedOn || todayISO(),
    category: partial.category || 'goods',
    totalIncl: partial.totalIncl || '',
    totalExcl: partial.totalExcl || '',
    items: [{ id: uid('i'), name: '', qty: '1', priceIncl: '', packed: true }],
    receiptPhotoId: partial.receiptPhotoId || '',
    productPhotoId: '',
    bagPacked: false,
    customs: null,
    customsAt: '',
    customsAirport: '',
    voided: false,
    voidReason: '',
    refundReceivedAt: '',
    note: ''
  };
}

export function tabOf(status) {
  if (status === 'needs_setup') return 'unbound';
  if (status === 'awaiting_customs' || status === 'not_completed' || status === 'expired') return 'awaiting';
  if (status === 'completed') return 'waiting_pay';
  if (status === 'refund_received') return 'paid';
  return 'all';
}

export function estimateYen(receipt) {
  const excl = Number(String(receipt.totalExcl || '').replace(/,/g, ''));
  if (excl > 0) return Math.round(excl * 0.1);
  const incl = Number(String(receipt.totalIncl || '').replace(/,/g, ''));
  if (incl > 0) return Math.round(incl * 10 / 110);
  return 0;
}

export const STATUS_TABS = ['all', 'unbound', 'awaiting', 'waiting_pay', 'paid'];

export const REFUND_METHODS = ['card', 'wallet', 'cash', 'bank', 'later'];

export const COPY_FIELDS = ['email', 'passportNo', 'englishName', 'englishAddress'];
