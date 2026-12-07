const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

export const KDF_ITERATIONS = 200000;

export async function deriveWrapKey(passphrase, salt, iterations = KDF_ITERATIONS) {
  const base = await crypto.subtle.importKey(
    'raw',
    textEncoder.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function generateDataKey() {
  return crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
}

export async function exportRawKey(key) {
  return new Uint8Array(await crypto.subtle.exportKey('raw', key));
}

export async function importRawKey(raw) {
  return crypto.subtle.importKey('raw', raw, { name: 'AES-GCM' }, true, ['encrypt', 'decrypt']);
}

export async function encryptBytes(key, bytes) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, bytes));
  return { iv, cipher };
}

export async function decryptBytes(key, iv, cipher) {
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, cipher);
  return new Uint8Array(plain);
}

export async function encryptJson(key, value) {
  const bytes = textEncoder.encode(JSON.stringify(value));
  return encryptBytes(key, bytes);
}

export async function decryptJson(key, packed) {
  const plain = await decryptBytes(key, packed.iv, packed.cipher);
  return JSON.parse(textDecoder.decode(plain));
}

export async function wrapDataKey(wrapKey, dataKey) {
  const raw = await exportRawKey(dataKey);
  return encryptBytes(wrapKey, raw);
}

export async function unwrapDataKey(wrapKey, packed) {
  const raw = await decryptBytes(wrapKey, packed.iv, packed.cipher);
  return importRawKey(raw);
}

export function randomBytes(length) {
  return crypto.getRandomValues(new Uint8Array(length));
}

export function passwordStrength(password) {
  const value = String(password || '');
  let score = 0;
  if (value.length >= 10) score += 1;
  if (value.length >= 16) score += 1;
  if (/[a-z]/.test(value) && /[A-Z]/.test(value)) score += 1;
  if (/\d/.test(value)) score += 1;
  if (/[^A-Za-z0-9]/.test(value)) score += 1;
  return Math.min(score, 4);
}

export function generateSitePassword(length = 20) {
  const sets = ['ABCDEFGHJKLMNPQRSTUVWXYZ', 'abcdefghijkmnopqrstuvwxyz', '23456789', '!@#$%^*-_=+?'];
  const all = sets.join('');
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  const chars = sets.map((set, i) => set[bytes[i] % set.length]);
  for (let i = sets.length; i < length; i += 1) chars.push(all[bytes[i] % all.length]);
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = bytes[i % bytes.length] % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}
