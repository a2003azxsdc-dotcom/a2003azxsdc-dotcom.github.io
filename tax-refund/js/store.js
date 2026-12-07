import { decryptJson, encryptBytes, encryptJson, decryptBytes } from './crypto.js';
import { emptyVault } from './domain.js';

const memory = { db: null, dataKey: null, vault: null };
const photoUrls = new Map();

function openDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('tax-free-copilot-v2', 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
      if (!db.objectStoreNames.contains('files')) db.createObjectStore('files');
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function requestToPromise(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function kvGet(key) {
  return requestToPromise(memory.db.transaction('kv', 'readonly').objectStore('kv').get(key));
}

async function kvSet(key, value) {
  return requestToPromise(memory.db.transaction('kv', 'readwrite').objectStore('kv').put(value, key));
}

function normalize(vault) {
  const next = vault && typeof vault === 'object' ? vault : emptyVault();
  next.profile = next.profile || emptyVault().profile;
  if (!next.profile.addressZh && next.profile.address) {
    next.profile.addressZh = next.profile.address.original || '';
    next.profile.addressEn = next.profile.address.english || '';
  }
  next.profile.addressZh = next.profile.addressZh || '';
  next.profile.addressEn = next.profile.addressEn || '';
  next.accounts = next.accounts || next.profile.platformNotes || {};
  next.refundMethod = next.refundMethod || next.profile.refundMethod || '';
  next.receipts = next.receipts || [];
  next.reported = next.reported || [];
  next.trip = next.trip || emptyVault().trip;
  next.vjwAccount = Boolean(next.vjwAccount || next.profile.vjwAccount);
  next.vjwSticker = Boolean(next.vjwSticker || next.profile.vjwSticker);
  return next;
}

export function getVault() {
  return memory.vault;
}

export async function initStore() {
  memory.db = await openDb();
  let key = await kvGet('deviceKey');
  if (!key) {
    key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    await kvSet('deviceKey', key);
  }
  memory.dataKey = key;
  const packed = await kvGet('vault');
  memory.vault = normalize(packed ? await decryptJson(key, packed) : emptyVault());
  if (!packed) await persistVault();
}

async function persistVault() {
  const packed = await encryptJson(memory.dataKey, memory.vault);
  await kvSet('vault', packed);
}

export async function saveVault(next) {
  memory.vault = normalize(next);
  await persistVault();
  return memory.vault;
}

export async function mutateVault(fn) {
  const next = fn(structuredClone(memory.vault));
  return saveVault(next);
}

export async function putFile(id, bytes) {
  const packed = await encryptBytes(memory.dataKey, bytes);
  await requestToPromise(memory.db.transaction('files', 'readwrite').objectStore('files').put(packed, id));
  if (photoUrls.has(id)) {
    URL.revokeObjectURL(photoUrls.get(id));
    photoUrls.delete(id);
  }
}

export async function getFileUrl(id) {
  if (!id || !memory.dataKey) return '';
  if (photoUrls.has(id)) return photoUrls.get(id);
  const packed = await requestToPromise(memory.db.transaction('files', 'readonly').objectStore('files').get(id));
  if (!packed) return '';
  const bytes = await decryptBytes(memory.dataKey, packed.iv, packed.cipher);
  const url = URL.createObjectURL(new Blob([bytes], { type: 'image/jpeg' }));
  photoUrls.set(id, url);
  return url;
}

export async function deleteFile(id) {
  if (!id) return;
  await requestToPromise(memory.db.transaction('files', 'readwrite').objectStore('files').delete(id));
  if (photoUrls.has(id)) {
    URL.revokeObjectURL(photoUrls.get(id));
    photoUrls.delete(id);
  }
}
