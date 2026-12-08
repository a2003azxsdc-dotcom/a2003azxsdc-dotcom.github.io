import { decryptBytes, decryptJson, encryptBytes, encryptJson } from './crypto.js?v=tfc-test-2026-12-08-4';
import { emptyVault } from './domain.js?v=tfc-test-2026-12-08-4';

// Stable for every future test revision. Do not put a version, date, or URL path in this name.
// IndexedDB is per origin, so a new name looks like a blank phone even though the old database is still there.
export const TEST_DB = 'tax-free-copilot-test';
export const TEST_KEY_STORE = 'device-key';
const RECORD_STORE = 'records';
const FILE_STORE = 'files-test';
const DB_VERSION = 2;
const PREVIOUS_KV = ['tax-free-copilot-v2', 'tax-free-copilot'];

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
    const request = indexedDB.open(TEST_DB, DB_VERSION);
    let settled = false;
    const finish = (fn, value) => {
      if (settled) return;
      settled = true;
      fn(value);
    };
    request.onupgradeneeded = () => {
      const db = request.result;
      // Create anything new. Never deleteObjectStore: old passport data stays readable.
      if (!db.objectStoreNames.contains(TEST_KEY_STORE)) db.createObjectStore(TEST_KEY_STORE);
      if (!db.objectStoreNames.contains(RECORD_STORE)) db.createObjectStore(RECORD_STORE);
      if (!db.objectStoreNames.contains(FILE_STORE)) db.createObjectStore(FILE_STORE);
    };
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => db.close();
      finish(resolve, db);
    };
    request.onerror = () => finish(reject, request.error || new Error('idb'));
    request.onblocked = () => {
      const error = new Error('blocked');
      error.code = 'blocked';
      finish(reject, error);
    };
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

function requestPersistent() {
  try {
    const pending = navigator.storage && navigator.storage.persist && navigator.storage.persist();
    if (pending && typeof pending.then === 'function') {
      Promise.race([
        pending,
        new Promise((resolve) => setTimeout(resolve, 1000))
      ]).catch(() => {});
    }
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

function openExisting(name) {
  return new Promise((resolve) => {
    const request = indexedDB.open(name);
    let created = false;
    request.onupgradeneeded = () => {
      created = true;
      try { request.transaction.abort(); } catch { /* already closing */ }
    };
    request.onsuccess = () => {
      const db = request.result;
      if (created) {
        db.close();
        resolve(null);
        return;
      }
      resolve(db);
    };
    request.onerror = () => resolve(null);
  });
}

async function knownDatabases() {
  try {
    if (!indexedDB.databases) return null;
    const list = await indexedDB.databases();
    return new Set(list.map((item) => item && item.name).filter(Boolean));
  } catch {
    return null;
  }
}

async function readStore(db, storeName, key) {
  const tx = db.transaction(storeName, 'readonly');
  const value = await requestDone(tx.objectStore(storeName).get(key));
  await txDone(tx);
  return value;
}

async function copyKvDatabase(name) {
  const db = await openExisting(name);
  if (!db || !db.objectStoreNames.contains('kv')) {
    db?.close();
    return false;
  }
  try {
    const key = await readStore(db, 'kv', 'deviceKey');
    const vault = await readStore(db, 'kv', 'vault');
    if (!vault || !isKey(key)) return false;
    const files = [];
    if (db.objectStoreNames.contains('files')) {
      const tx = db.transaction('files', 'readonly');
      const ids = await requestDone(tx.objectStore('files').getAllKeys());
      await txDone(tx);
      const tx2 = db.transaction('files', 'readonly');
      const store = tx2.objectStore('files');
      const values = await Promise.all(ids.map((id) => requestDone(store.get(id))));
      await txDone(tx2);
      ids.forEach((id, index) => {
        if (values[index] != null) files.push([id, values[index]]);
      });
    }
    await commitWrites(TEST_KEY_STORE, [['deviceKey', key]]);
    await commitWrites(RECORD_STORE, [['vault', vault]]);
    if (files.length) await commitWrites(FILE_STORE, files);
    return true;
  } finally {
    db.close();
  }
}

function agyToVault(profile, platforms, settings) {
  const next = emptyVault();
  const source = profile || {};
  next.profile = {
    ...next.profile,
    surname: source.surname || '',
    givenNames: source.givenNames || '',
    passportNo: source.passportNumber || source.passportNo || '',
    nationality: source.nationality || '',
    dob: source.birthDate || source.dob || '',
    sex: source.sex || '',
    expiry: source.expiryDate || source.expiry || '',
    email: source.refundEmail || source.email || '',
    addressZh: source.addressZh || '',
    addressEn: source.addressEn || '',
    saved: Boolean(source.passportNumber || source.passportNo)
  };
  for (const item of platforms || []) {
    if (!item || !item.id) continue;
    next.accounts[item.id] = { loginId: item.loginId || '', note: item.note || '', password: item.password || '' };
  }
  if (settings?.lang) next.settings.lang = settings.lang;
  if (settings?.refundMethod) next.refundMethod = settings.refundMethod === 'card' ? 'card' : settings.refundMethod;
  return next;
}

async function importAgy() {
  const db = await openExisting('tax-free-copilot-agy');
  if (!db || !db.objectStoreNames.contains('crypto_keys') || !db.objectStoreNames.contains('encrypted_records')) {
    db?.close();
    return false;
  }
  try {
    const keyRec = await readStore(db, 'crypto_keys', 'master-aes-gcm-v1');
    const profileRec = await readStore(db, 'encrypted_records', 'profile:main');
    if (!keyRec?.key || !profileRec?.ciphertext) return false;
    const decode = async (record) => {
      const plain = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: new Uint8Array(record.iv) },
        keyRec.key,
        record.ciphertext
      );
      return JSON.parse(new TextDecoder().decode(plain));
    };
    const profile = await decode(profileRec);
    const settingsRec = await readStore(db, 'encrypted_records', 'settings:main');
    const settings = settingsRec?.ciphertext ? await decode(settingsRec) : null;
    const tx = db.transaction('encrypted_records', 'readonly');
    const all = await requestDone(tx.objectStore('encrypted_records').getAll());
    await txDone(tx);
    const platforms = [];
    for (const record of all || []) {
      if (record?.collection !== 'platforms' || !record.ciphertext) continue;
      try { platforms.push(await decode(record)); } catch { /* leave that record in the agy database */ }
    }
    const vault = agyToVault(profile, platforms, settings);
    if (!vault.profile.passportNo && !vault.profile.email && !vault.profile.surname) return false;
    const fresh = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    await commitWrites(TEST_KEY_STORE, [['deviceKey', fresh]]);
    memory.dataKey = fresh;
    memory.vault = vault;
    memory.rev = 0;
    await persistVault();
    return true;
  } catch {
    return false;
  } finally {
    db.close();
  }
}

async function migrateFromPrevious() {
  const names = await knownDatabases();
  const exists = (name) => !names || names.has(name);
  try {
    if (exists('tax-free-copilot-agy')) {
      const brought = await importAgy();
      if (brought) return true;
    }
    for (const name of PREVIOUS_KV) {
      if (!exists(name)) continue;
      const brought = await copyKvDatabase(name);
      if (brought) return true;
    }
  } catch {
    return false;
  }
  return false;
}

export async function initStore() {
  storeError = '';
  requestPersistent();
  memory.db = await openDb();
  memory.legacy = false;
  let found = await readPair();
  if (!found.vault) {
    await migrateFromPrevious();
    found = await readPair();
  }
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
