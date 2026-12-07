import { decryptBytes, decryptJson, encryptBytes, encryptJson } from './crypto.js';
import { emptyVault } from './domain.js';

const DB_NAME = 'tax-free-copilot-v2';
const LEGACY_DB = 'tax-free-copilot';

const memory = { db: null, dataKey: null, vault: null, legacy: false };
const photoUrls = new Map();
let storeError = '';

function isKey(value) {
  return Boolean(value && value.type === 'secret' && value.algorithm && value.algorithm.name === 'AES-GCM');
}

export function getStoreError() {
  return storeError;
}

export function hasLegacyVault() {
  return memory.legacy;
}

function openDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
      if (!db.objectStoreNames.contains('files')) db.createObjectStore('files');
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function transaction(storeName, mode) {
  if (mode === 'readwrite') {
    try {
      return memory.db.transaction(storeName, mode, { durability: 'strict' });
    } catch {
      return memory.db.transaction(storeName, mode);
    }
  }
  return memory.db.transaction(storeName, mode);
}

function txDone(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error || new Error('aborted'));
    tx.onerror = () => reject(tx.error || new Error('tx'));
  });
}

function readKeys(names) {
  const tx = transaction('kv', 'readonly');
  const store = tx.objectStore('kv');
  const requests = names.map((name) => store.get(name));
  const bag = {};
  requests.forEach((request, index) => {
    request.onsuccess = () => {
      bag[names[index]] = request.result;
    };
  });
  return txDone(tx).then(() => bag);
}

function writeKv(entries) {
  const tx = transaction('kv', 'readwrite');
  const store = tx.objectStore('kv');
  for (const [name, value] of entries) store.put(value, name);
  return txDone(tx);
}

async function legacyExists() {
  if (!indexedDB.databases) return false;
  const list = await indexedDB.databases();
  return list.some((item) => item && item.name === LEGACY_DB);
}

async function requestPersistent() {
  try {
    if (navigator.storage && navigator.storage.persist) await navigator.storage.persist();
  } catch {
    /* a denied persist request must not block the vault */
  }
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

function adoptFreshKey(fresh) {
  return new Promise((resolve, reject) => {
    const tx = transaction('kv', 'readwrite');
    const store = tx.objectStore('kv');
    const keyReq = store.get('deviceKey');
    const vaultReq = store.get('vault');
    const bag = { decided: false };
    const decide = () => {
      if (bag.decided || !bag.keySeen || !bag.vaultSeen) return;
      bag.decided = true;
      if (bag.packed && !isKey(bag.key)) {
        bag.error = 'key-missing';
        return;
      }
      if (!isKey(bag.key)) {
        store.put(fresh, 'deviceKey');
        bag.key = fresh;
      }
    };
    keyReq.onsuccess = () => {
      bag.key = keyReq.result;
      bag.keySeen = true;
      decide();
    };
    vaultReq.onsuccess = () => {
      bag.packed = vaultReq.result;
      bag.vaultSeen = true;
      decide();
    };
    tx.oncomplete = () => resolve(bag);
    tx.onabort = () => reject(tx.error || new Error('aborted'));
    tx.onerror = () => reject(tx.error || new Error('tx'));
  });
}

export async function initStore() {
  storeError = '';
  await requestPersistent();
  memory.db = await openDb();
  memory.legacy = await legacyExists();
  const found = await readKeys(['deviceKey', 'vault']);
  let key = found.deviceKey;
  let packed = found.vault;
  if (!isKey(key)) {
    if (packed) {
      storeError = 'key-missing';
      memory.dataKey = null;
      memory.vault = emptyVault();
      return;
    }
    const fresh = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    const adopted = await adoptFreshKey(fresh);
    if (adopted.error) {
      storeError = adopted.error;
      memory.dataKey = null;
      memory.vault = emptyVault();
      return;
    }
    key = adopted.key;
    packed = adopted.packed;
  }
  memory.dataKey = key;
  if (!packed) {
    memory.vault = emptyVault();
    return;
  }
  try {
    memory.vault = normalize(await decryptJson(key, packed));
  } catch {
    storeError = 'decrypt';
    memory.dataKey = key;
    memory.vault = emptyVault();
  }
}

async function persistVault() {
  if (storeError) throw new Error(storeError);
  if (!isKey(memory.dataKey)) throw new Error('key-missing');
  const packed = await encryptJson(memory.dataKey, memory.vault);
  await writeKv([['vault', packed]]);
}

export async function saveVault(next) {
  if (storeError) throw new Error(storeError);
  const normalized = normalize(next);
  const previous = memory.vault;
  memory.vault = normalized;
  try {
    await persistVault();
  } catch (error) {
    memory.vault = previous;
    throw error;
  }
  return memory.vault;
}

export async function mutateVault(fn) {
  const next = fn(structuredClone(memory.vault || emptyVault()));
  return saveVault(next);
}

export async function putFile(id, bytes) {
  if (storeError || !isKey(memory.dataKey)) throw new Error(storeError || 'key-missing');
  const packed = await encryptBytes(memory.dataKey, bytes);
  const tx = transaction('files', 'readwrite');
  tx.objectStore('files').put(packed, id);
  await txDone(tx);
  if (photoUrls.has(id)) {
    URL.revokeObjectURL(photoUrls.get(id));
    photoUrls.delete(id);
  }
}

export async function getFileUrl(id) {
  if (!id || !isKey(memory.dataKey) || storeError) return '';
  if (photoUrls.has(id)) return photoUrls.get(id);
  const tx = transaction('files', 'readonly');
  const request = tx.objectStore('files').get(id);
  const packed = await new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  await txDone(tx);
  if (!packed) return '';
  try {
    const bytes = await decryptBytes(memory.dataKey, packed.iv, packed.cipher);
    const url = URL.createObjectURL(new Blob([bytes], { type: 'image/jpeg' }));
    photoUrls.set(id, url);
    return url;
  } catch {
    return '';
  }
}

export async function deleteFile(id) {
  if (!id || !memory.db) return;
  const tx = transaction('files', 'readwrite');
  tx.objectStore('files').delete(id);
  await txDone(tx);
  if (photoUrls.has(id)) {
    URL.revokeObjectURL(photoUrls.get(id));
    photoUrls.delete(id);
  }
}
