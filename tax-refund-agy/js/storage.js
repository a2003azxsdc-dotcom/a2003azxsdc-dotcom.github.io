/**
 * Encrypted IndexedDB storage layer for Japan Tax-Refund Manager (Antigravity)
 *
 * Requirements:
 * - IndexedDB database name: 'tax-free-copilot-agy'
 * - Transparent background encryption with non-extractable WebCrypto AES-GCM key stored in IndexedDB
 * - No passphrase lock/unlock
 * - Writes use transaction durability 'strict'
 * - Waits for transaction 'complete'
 * - Reads back and verifies decrypted content before resolving
 * - Calls navigator.storage.persist()
 */

export const DB_NAME = 'tax-free-copilot-agy';
export const DB_VERSION = 1;

const STORE_KEYS = 'crypto_keys';
const STORE_RECORDS = 'encrypted_records';
const MASTER_KEY_ID = 'master-aes-gcm-v1';

const encoder = new TextEncoder();
const decoder = new TextDecoder();

let dbPromise = null;
let keyPromise = null;
let storagePersisted = null;

function openTransaction(db, storeNames, mode) {
  if (mode === 'readwrite') {
    try {
      return db.transaction(storeNames, mode, { durability: 'strict' });
    } catch (_err) {
      // Fallback only if browser rejects options object
      return db.transaction(storeNames, mode);
    }
  }
  return db.transaction(storeNames, mode);
}

function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not supported in this browser.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_KEYS)) {
        db.createObjectStore(STORE_KEYS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_RECORDS)) {
        const store = db.createObjectStore(STORE_RECORDS, { keyPath: 'key' });
        store.createIndex('collection', 'collection', { unique: false });
      }
    };
    req.onsuccess = () => {
      const db = req.result;
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      resolve(db);
    };
    req.onerror = () => {
      dbPromise = null;
      reject(req.error || new Error('Failed to open IndexedDB.'));
    };
    req.onblocked = () => {
      reject(new Error('IndexedDB open blocked by another tab.'));
    };
  });
  return dbPromise;
}

function getRawRecord(db, storeName, key) {
  return new Promise((resolve, reject) => {
    const tx = openTransaction(db, [storeName], 'readonly');
    const store = tx.objectStore(storeName);
    const req = store.get(key);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error || new Error('IndexedDB read failed.'));
    tx.onerror = () => reject(tx.error || new Error('IndexedDB read transaction failed.'));
  });
}

function putRawStrict(db, storeName, value) {
  return new Promise((resolve, reject) => {
    const tx = openTransaction(db, [storeName], 'readwrite');
    const store = tx.objectStore(storeName);
    const req = store.put(value);
    req.onerror = () => reject(req.error || new Error('IndexedDB put request failed.'));
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('IndexedDB write transaction error.'));
    tx.onabort = () => reject(tx.error || new Error('IndexedDB write transaction aborted.'));
  });
}

function deleteRawStrict(db, storeName, key) {
  return new Promise((resolve, reject) => {
    const tx = openTransaction(db, [storeName], 'readwrite');
    const store = tx.objectStore(storeName);
    const req = store.delete(key);
    req.onerror = () => reject(req.error || new Error('IndexedDB delete request failed.'));
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('IndexedDB delete transaction error.'));
    tx.onabort = () => reject(tx.error || new Error('IndexedDB delete transaction aborted.'));
  });
}

async function getOrCreateMasterKey() {
  if (keyPromise) return keyPromise;
  keyPromise = (async () => {
    if (!window.crypto || !window.crypto.subtle) {
      throw new Error('WebCrypto API requires HTTPS or localhost.');
    }
    const db = await openDB();
    const existing = await getRawRecord(db, STORE_KEYS, MASTER_KEY_ID);
    if (existing && existing.key instanceof CryptoKey) {
      return existing.key;
    }

    // Generate non-extractable AES-GCM 256-bit key
    const cryptoKey = await window.crypto.subtle.generateKey(
      { name: 'AES-GCM', length: 256 },
      false, // non-extractable
      ['encrypt', 'decrypt']
    );

    const record = {
      id: MASTER_KEY_ID,
      key: cryptoKey,
      createdAt: new Date().toISOString()
    };

    await putRawStrict(db, STORE_KEYS, record);

    // Read back to verify key persisted
    const verify = await getRawRecord(db, STORE_KEYS, MASTER_KEY_ID);
    if (!verify || !(verify.key instanceof CryptoKey)) {
      throw new Error('Encryption key persistence verification failed.');
    }
    return verify.key;
  })().catch((err) => {
    keyPromise = null;
    throw err;
  });
  return keyPromise;
}

async function computeDigestHex(text) {
  const buf = await window.crypto.subtle.digest('SHA-256', encoder.encode(text));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function encryptPayload(key, data) {
  const plaintextJson = JSON.stringify(data);
  const digest = await computeDigestHex(plaintextJson);
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await window.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    encoder.encode(plaintextJson)
  );
  return { iv, ciphertext, digest };
}

async function decryptPayload(key, iv, ciphertext) {
  const plainBuf = await window.crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: new Uint8Array(iv) },
    key,
    ciphertext
  );
  const plaintextJson = decoder.decode(plainBuf);
  const digest = await computeDigestHex(plaintextJson);
  return { data: JSON.parse(plaintextJson), digest };
}

export async function initStorage() {
  const db = await openDB();
  await getOrCreateMasterKey();

  if (navigator.storage && typeof navigator.storage.persist === 'function') {
    try {
      const already = typeof navigator.storage.persisted === 'function'
        ? await navigator.storage.persisted()
        : false;
      storagePersisted = already ? true : await navigator.storage.persist();
    } catch (_err) {
      storagePersisted = false;
    }
  } else {
    storagePersisted = false;
  }

  return { dbName: DB_NAME, persisted: storagePersisted, ready: !!db };
}

export function getPersistenceStatus() {
  return storagePersisted;
}

/**
 * Encrypts, writes with durability:'strict', waits for tx complete,
 * and reads back + decrypts + verifies SHA-256 digest before resolving.
 */
export async function saveRecord(collection, id, data) {
  const db = await openDB();
  const key = await getOrCreateMasterKey();
  const compositeKey = `${collection}:${id}`;
  const rev = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

  const { iv, ciphertext, digest } = await encryptPayload(key, data);

  const envelope = {
    key: compositeKey,
    collection,
    id,
    rev,
    digest,
    updatedAt: new Date().toISOString(),
    iv,
    ciphertext
  };

  await putRawStrict(db, STORE_RECORDS, envelope);

  // Read back in a fresh transaction and verify
  const readBack = await getRawRecord(db, STORE_RECORDS, compositeKey);
  if (!readBack || readBack.rev !== rev || readBack.digest !== digest) {
    throw new Error(`Readback verification failed for ${compositeKey}.`);
  }

  const verified = await decryptPayload(key, readBack.iv, readBack.ciphertext);
  if (verified.digest !== digest) {
    throw new Error(`Decrypted digest mismatch for ${compositeKey}.`);
  }

  return verified.data;
}

export async function loadRecord(collection, id) {
  const db = await openDB();
  const key = await getOrCreateMasterKey();
  const compositeKey = `${collection}:${id}`;
  const raw = await getRawRecord(db, STORE_RECORDS, compositeKey);
  if (!raw) return null;
  const { data } = await decryptPayload(key, raw.iv, raw.ciphertext);
  return data;
}

export async function listCollection(collection) {
  const db = await openDB();
  const key = await getOrCreateMasterKey();

  const raws = await new Promise((resolve, reject) => {
    const tx = openTransaction(db, [STORE_RECORDS], 'readonly');
    const store = tx.objectStore(STORE_RECORDS);
    const index = store.index('collection');
    const req = index.getAll(IDBKeyRange.only(collection));
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error || new Error('IndexedDB index read failed.'));
    tx.onerror = () => reject(tx.error || new Error('IndexedDB list transaction failed.'));
  });

  const results = [];
  for (const raw of raws) {
    const { data } = await decryptPayload(key, raw.iv, raw.ciphertext);
    results.push(data);
  }
  return results;
}

export async function deleteRecord(collection, id) {
  const db = await openDB();
  const compositeKey = `${collection}:${id}`;
  await deleteRawStrict(db, STORE_RECORDS, compositeKey);

  // Verify deletion via readback
  const check = await getRawRecord(db, STORE_RECORDS, compositeKey);
  if (check !== null) {
    throw new Error(`Delete verification failed for ${compositeKey}.`);
  }
}

/**
 * Compress an uploaded image file to a clean JPEG data URL so it encrypts
 * and stores reliably in IndexedDB even on mobile devices.
 */
export function compressImageFile(file, maxDimension = 1280, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          const ratio = Math.min(maxDimension / width, maxDimension / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        try {
          const dataUrl = canvas.toDataURL('image/jpeg', quality);
          resolve(dataUrl);
        } catch (err) {
          reject(err);
        }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
