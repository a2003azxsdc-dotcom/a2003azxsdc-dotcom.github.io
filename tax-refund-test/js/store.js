import { decryptBytes, decryptJson, encryptBytes, encryptJson } from './crypto.js';
import { emptyVault } from './domain.js';

export const TEST_DB = 'tax-free-copilot-test';
export const TEST_KEY_STORE = 'device-key';
const RECORD_STORE = 'records';
const FILE_STORE = 'files-test';

const memory = { db: null, dataKey: null, vault: null, legacy: false, rev: 0 };
const photoUrls = new Map();
let storeError = '';
let chain = Promise.resolve();

function isKey(value) {
  return Boolean(value && value.type === 'secret' && value.algorithm && value.algorithm.name === 'AES-GCM');
}

export function getStoreError() {
  return storeError;
}

export function hasLegacyVault() {
  return memory.legacy;
}

function enqueue(task) {
  const run = chain.then(task, task);
  chain = run.then(() => undefined, () => undefined);
  return run;
}

function openDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(TEST_DB, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(TEST_KEY_STORE)) db.createObjectStore(TEST_KEY_STORE);
      if (!db.objectStoreNames.contains(RECORD_STORE)) db.createObjectStore(RECORD_STORE);
      if (!db.objectStoreNames.contains(FILE_STORE)) db.createObjectStore(FILE_STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function openTransaction(storeNames, mode) {
  const names = Array.isArray(storeNames) ? storeNames : [storeNames];
  if (mode === 'readwrite') {
    try {
      return memory.db.transaction(names, mode, { durability: 'strict' });
    } catch {
      return memory.db.transaction(names, mode);
    }
  }
  return memory.db.transaction(names, mode);
}

function requestDone(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('request'));
  });
}

function txDone(tx) {
  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (fn, value) => {
      if (settled) return;
      settled = true;
      fn(value);
    };
    tx.oncomplete = () => finish(resolve);
    tx.onabort = () => finish(reject, tx.error || new Error('aborted'));
    tx.onerror = () => finish(reject, tx.error || new Error('tx'));
  });
}

function commitWrites(storeName, entries) {
  const tx = openTransaction(storeName, 'readwrite');
  const store = tx.objectStore(storeName);
  const requests = entries.map(([name, value]) => store.put(value, name));
  const writes = requests.map((request) => requestDone(request));
  return Promise.all([Promise.all(writes), txDone(tx)]).then(async () => {
    const readTx = openTransaction(storeName, 'readonly');
    const readStore = readTx.objectStore(storeName);
    const checks = entries.map(([name]) => requestDone(readStore.get(name)));
    const stored = await Promise.all(checks);
    await txDone(readTx);
    stored.forEach((value, index) => {
      if (value == null) throw new Error(`write-missing:${entries[index][0]}`);
    });
    return stored;
  });
}

function readPair() {
  const tx = openTransaction([TEST_KEY_STORE, RECORD_STORE], 'readonly');
  const keyReq = tx.objectStore(TEST_KEY_STORE).get('deviceKey');
  const vaultReq = tx.objectStore(RECORD_STORE).get('vault');
  return Promise.all([requestDone(keyReq), requestDone(vaultReq), txDone(tx)]).then(([deviceKey, vault]) => ({ deviceKey, vault }));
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
  if (!next.accounts || typeof next.accounts !== 'object' || Array.isArray(next.accounts)) {
    next.accounts = next.profile.platformNotes && typeof next.profile.platformNotes === 'object' ? next.profile.platformNotes : {};
  }
  next.settings = next.settings && typeof next.settings === 'object' && !Array.isArray(next.settings) ? next.settings : {};
  next.settings.lang = next.settings.lang || '';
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
  const tx = openTransaction([TEST_KEY_STORE, RECORD_STORE], 'readwrite');
  const keys = tx.objectStore(TEST_KEY_STORE);
  const records = tx.objectStore(RECORD_STORE);
  const keyReq = keys.get('deviceKey');
  const vaultReq = records.get('vault');
  const bag = { decided: false };
  const decide = () => {
    if (bag.decided || !bag.keySeen || !bag.vaultSeen) return;
    bag.decided = true;
    if (bag.packed && !isKey(bag.key)) {
      bag.error = 'key-missing';
      return;
    }
    if (!isKey(bag.key)) {
      bag.put = keys.put(fresh, 'deviceKey');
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
  return txDone(tx).then(() => bag);
}

export async function initStore() {
  storeError = '';
  await requestPersistent();
  memory.db = await openDb();
  memory.legacy = false;
  const found = await readPair();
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
    const confirmed = await readPair();
    if (!isKey(confirmed.deviceKey)) {
      storeError = 'key-missing';
      memory.dataKey = null;
      memory.vault = emptyVault();
      return;
    }
    key = confirmed.deviceKey;
    packed = confirmed.vault;
  }
  memory.dataKey = key;
  memory.rev = packed && packed.rev ? packed.rev : 0;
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
  const rev = memory.rev + 1;
  const packed = await encryptJson(memory.dataKey, memory.vault);
  packed.rev = rev;
  const [stored] = await commitWrites(RECORD_STORE, [['vault', packed]]);
  if (!stored || stored.rev !== rev || !stored.cipher || !stored.cipher.byteLength) throw new Error('write-unconfirmed');
  memory.rev = rev;
}

async function saveVaultNow(next) {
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

export function saveVault(next) {
  return enqueue(() => saveVaultNow(next));
}

export function mutateVault(fn) {
  return enqueue(async () => {
    const next = fn(structuredClone(memory.vault || emptyVault()));
    return saveVaultNow(next);
  });
}

export function putFile(id, bytes) {
  return enqueue(async () => {
    if (storeError || !isKey(memory.dataKey)) throw new Error(storeError || 'key-missing');
    const packed = await encryptBytes(memory.dataKey, bytes);
    await commitWrites(FILE_STORE, [[id, packed]]);
    if (photoUrls.has(id)) {
      URL.revokeObjectURL(photoUrls.get(id));
      photoUrls.delete(id);
    }
  });
}

export async function getFileUrl(id) {
  if (!id || !isKey(memory.dataKey) || storeError) return '';
  if (photoUrls.has(id)) return photoUrls.get(id);
  const tx = openTransaction(FILE_STORE, 'readonly');
  const packed = await requestDone(tx.objectStore(FILE_STORE).get(id));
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

export function deleteFile(id) {
  return enqueue(async () => {
    if (!id || !memory.db) return;
    const tx = openTransaction(FILE_STORE, 'readwrite');
    const request = tx.objectStore(FILE_STORE).delete(id);
    await requestDone(request);
    await txDone(tx);
    if (photoUrls.has(id)) {
      URL.revokeObjectURL(photoUrls.get(id));
      photoUrls.delete(id);
    }
  });
}
