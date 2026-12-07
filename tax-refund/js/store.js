import { decryptBytes, decryptJson, deriveWrapKey, encryptBytes, encryptJson, generateDataKey, KDF_ITERATIONS, randomBytes, unwrapDataKey, wrapDataKey } from './crypto.js';
import { emptyVault } from './domain.js';
import { b64ToBytes, bytesToB64 } from './util.js';

const memory = {
  db: null,
  dataKey: null,
  vault: null,
  hasVault: false,
  passkey: false
};
const photoUrls = new Map();

function openDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('tax-free-copilot', 1);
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

export function isUnlocked() {
  return Boolean(memory.dataKey && memory.vault);
}

export function getVault() {
  return memory.vault;
}

export function hasVault() {
  return memory.hasVault;
}

export function hasPasskey() {
  return memory.passkey;
}

export async function initStore() {
  memory.db = await openDb();
  const meta = await kvGet('meta');
  memory.hasVault = Boolean(meta?.vault && meta?.wrapped);
  memory.passkey = Boolean(meta?.passkey?.cipher);
}

async function readMeta() {
  const meta = await kvGet('meta');
  if (!meta) throw new Error('missing-vault');
  return meta;
}

async function persistVault() {
  const meta = await readMeta();
  meta.vault = await encryptJson(memory.dataKey, memory.vault);
  await kvSet('meta', meta);
}

export async function createVault(passphrase) {
  const salt = randomBytes(16);
  const wrapKey = await deriveWrapKey(passphrase, salt, KDF_ITERATIONS);
  const dataKey = await generateDataKey();
  const wrapped = await wrapDataKey(wrapKey, dataKey);
  memory.dataKey = dataKey;
  memory.vault = emptyVault();
  const vault = await encryptJson(dataKey, memory.vault);
  await kvSet('meta', {
    kdf: { name: 'PBKDF2', hash: 'SHA-256', iterations: KDF_ITERATIONS, salt },
    wrapped,
    vault,
    passkey: null
  });
  memory.hasVault = true;
  memory.passkey = false;
}

export async function unlockVault(passphrase) {
  const meta = await readMeta();
  const wrapKey = await deriveWrapKey(passphrase, meta.kdf.salt, meta.kdf.iterations);
  const dataKey = await unwrapDataKey(wrapKey, meta.wrapped);
  const vault = await decryptJson(dataKey, meta.vault);
  memory.dataKey = dataKey;
  memory.vault = vault;
  return vault;
}

export function lockVault() {
  memory.dataKey = null;
  memory.vault = null;
  for (const url of photoUrls.values()) URL.revokeObjectURL(url);
  photoUrls.clear();
}

export async function saveVault(next) {
  if (!memory.dataKey) throw new Error('locked');
  memory.vault = next;
  await persistVault();
}

export async function mutateVault(fn) {
  if (!memory.vault) throw new Error('locked');
  const next = fn(structuredClone(memory.vault));
  await saveVault(next);
  return memory.vault;
}

export async function putFile(id, bytes) {
  if (!memory.dataKey) throw new Error('locked');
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

function packBytes(packed) {
  return { iv: bytesToB64(packed.iv), cipher: bytesToB64(packed.cipher) };
}

function unpackBytes(packed) {
  return { iv: b64ToBytes(packed.iv), cipher: b64ToBytes(packed.cipher) };
}

export async function exportBackup() {
  const meta = await readMeta();
  const files = {};
  const keys = await requestToPromise(memory.db.transaction('files', 'readonly').objectStore('files').getAllKeys());
  for (const key of keys) {
    const packed = await requestToPromise(memory.db.transaction('files', 'readonly').objectStore('files').get(key));
    if (packed) files[key] = packBytes(packed);
  }
  return {
    kind: 'tax-free-copilot-backup',
    version: 1,
    exportedAt: new Date().toISOString(),
    meta: {
      kdf: {
        name: meta.kdf.name,
        hash: meta.kdf.hash,
        iterations: meta.kdf.iterations,
        salt: bytesToB64(meta.kdf.salt)
      },
      wrapped: packBytes(meta.wrapped),
      vault: packBytes(meta.vault),
      passkey: meta.passkey ? {
        idB64: meta.passkey.idB64,
        prfSalt: meta.passkey.prfSalt,
        ...packBytes(meta.passkey)
      } : null
    },
    files
  };
}

export async function importBackup(payload, passphrase) {
  if (payload?.kind !== 'tax-free-copilot-backup' || !payload.meta) throw new Error('bad-backup');
  const salt = b64ToBytes(payload.meta.kdf.salt);
  const wrapKey = await deriveWrapKey(passphrase, salt, payload.meta.kdf.iterations);
  const dataKey = await unwrapDataKey(wrapKey, unpackBytes(payload.meta.wrapped));
  const vault = await decryptJson(dataKey, unpackBytes(payload.meta.vault));
  const meta = {
    kdf: { name: 'PBKDF2', hash: 'SHA-256', iterations: payload.meta.kdf.iterations, salt },
    wrapped: unpackBytes(payload.meta.wrapped),
    vault: unpackBytes(payload.meta.vault),
    passkey: payload.meta.passkey ? {
      idB64: payload.meta.passkey.idB64,
      prfSalt: payload.meta.passkey.prfSalt,
      ...unpackBytes(payload.meta.passkey)
    } : null
  };
  await kvSet('meta', meta);
  const tx = memory.db.transaction('files', 'readwrite');
  tx.objectStore('files').clear();
  for (const [id, packed] of Object.entries(payload.files || {})) tx.objectStore('files').put(unpackBytes(packed), id);
  await new Promise((resolve, reject) => {
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
  memory.dataKey = dataKey;
  memory.vault = vault;
  memory.hasVault = true;
  memory.passkey = Boolean(meta.passkey);
  return vault;
}

export async function wipeStore() {
  lockVault();
  const tx = memory.db.transaction(['kv', 'files'], 'readwrite');
  tx.objectStore('kv').clear();
  tx.objectStore('files').clear();
  await new Promise((resolve, reject) => {
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
  memory.hasVault = false;
  memory.passkey = false;
}

export async function changePassphrase(current, next) {
  const meta = await readMeta();
  const wrapKey = await deriveWrapKey(current, meta.kdf.salt, meta.kdf.iterations);
  const dataKey = await unwrapDataKey(wrapKey, meta.wrapped);
  const salt = randomBytes(16);
  const nextWrap = await deriveWrapKey(next, salt, KDF_ITERATIONS);
  meta.kdf = { name: 'PBKDF2', hash: 'SHA-256', iterations: KDF_ITERATIONS, salt };
  meta.wrapped = await wrapDataKey(nextWrap, dataKey);
  await kvSet('meta', meta);
  memory.dataKey = dataKey;
}

function prfBytes(credential) {
  const first = credential.getClientExtensionResults?.().prf?.results?.first;
  return first ? new Uint8Array(first) : null;
}

export async function registerPasskey() {
  if (!memory.dataKey) throw new Error('locked');
  if (!window.PublicKeyCredential || !window.isSecureContext) return { ok: false, reason: 'unavailable' };
  const prfSalt = randomBytes(32);
  const userId = randomBytes(16);
  let credential;
  try {
    credential = await navigator.credentials.create({
      publicKey: {
        challenge: randomBytes(32),
        rp: { name: 'Tax-Free Copilot' },
        user: { id: userId, name: 'local-vault', displayName: 'Tax-Free Copilot' },
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
        authenticatorSelection: { residentKey: 'preferred', userVerification: 'required', authenticatorAttachment: 'platform' },
        timeout: 60000,
        attestation: 'none',
        extensions: { prf: { eval: { first: prfSalt } } }
      }
    });
  } catch (error) {
    return { ok: false, reason: error?.name === 'NotAllowedError' ? 'cancelled' : 'failed' };
  }
  const secret = prfBytes(credential);
  if (!secret || secret.byteLength < 32) return { ok: false, reason: 'no-prf' };
  const prfKey = await crypto.subtle.importKey('raw', secret.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']);
  const wrapped = await wrapDataKey(prfKey, memory.dataKey);
  const meta = await readMeta();
  meta.passkey = { idB64: bytesToB64(new Uint8Array(credential.rawId)), prfSalt: bytesToB64(prfSalt), ...wrapped };
  await kvSet('meta', meta);
  memory.passkey = true;
  return { ok: true };
}

export async function unlockWithPasskey() {
  const meta = await readMeta();
  if (!meta.passkey) return { ok: false, reason: 'missing' };
  if (!window.PublicKeyCredential || !window.isSecureContext) return { ok: false, reason: 'unavailable' };
  let assertion;
  try {
    assertion = await navigator.credentials.get({
      publicKey: {
        challenge: randomBytes(32),
        allowCredentials: [{ type: 'public-key', id: b64ToBytes(meta.passkey.idB64) }],
        userVerification: 'required',
        timeout: 60000,
        extensions: { prf: { eval: { first: b64ToBytes(meta.passkey.prfSalt) } } }
      }
    });
  } catch (error) {
    return { ok: false, reason: error?.name === 'NotAllowedError' ? 'cancelled' : 'failed' };
  }
  const secret = prfBytes(assertion);
  if (!secret || secret.byteLength < 32) return { ok: false, reason: 'no-prf' };
  try {
    const prfKey = await crypto.subtle.importKey('raw', secret.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']);
    const dataKey = await unwrapDataKey(prfKey, meta.passkey);
    memory.dataKey = dataKey;
    memory.vault = await decryptJson(dataKey, meta.vault);
    return { ok: true };
  } catch {
    return { ok: false, reason: 'no-prf' };
  }
}
