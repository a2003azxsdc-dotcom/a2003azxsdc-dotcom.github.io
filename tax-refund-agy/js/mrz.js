/**
 * ICAO Doc 9303 TD3 Passport MRZ Parser + Lazy CDN Tesseract.js OCR Engine
 */

const TESSERACT_CDNS = [
  'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js',
  'https://unpkg.com/tesseract.js@5/dist/tesseract.min.js'
];

let tesseractLoadPromise = null;

/**
 * ICAO 9303 character value mapping:
 * '<' -> 0, '0'-'9' -> 0..9, 'A'-'Z' -> 10..35
 */
export function mrzCharValue(ch) {
  if (ch === '<') return 0;
  const code = ch.charCodeAt(0);
  if (code >= 48 && code <= 57) return code - 48;
  if (code >= 65 && code <= 90) return code - 55;
  return 0;
}

/**
 * Compute ICAO 9303 check digit (weights 7, 3, 1 repeating, mod 10)
 */
export function computeCheckDigit(str) {
  const weights = [7, 3, 1];
  let sum = 0;
  for (let i = 0; i < str.length; i++) {
    sum += mrzCharValue(str[i]) * weights[i % 3];
  }
  return String(sum % 10);
}

/**
 * Normalize a raw MRZ line into uppercase A-Z0-9<
 */
export function normalizeMrzLine(raw) {
  return String(raw || '')
    .toUpperCase()
    .replace(/[«‹⟨]/g, '<')
    .replace(/[»›⟩]/g, '<')
    .replace(/\s+/g, '')
    .replace(/[^A-Z0-9<]/g, '');
}

function fixNumericField(str) {
  // Useful ONLY for heuristic display, NOT for faking check digits
  return str;
}

function inferYear(yyStr, type) {
  const yy = parseInt(yyStr, 10);
  if (Number.isNaN(yy)) return null;
  const currentYear = new Date().getFullYear();
  const currentTwo = currentYear % 100;
  if (type === 'birth') {
    return yy <= currentTwo ? 2000 + yy : 1900 + yy;
  }
  // Expiry date: assume 20xx unless far in the past
  return yy <= currentTwo + 25 ? 2000 + yy : 1900 + yy;
}

function parseMrzDate(yymmdd, type) {
  if (!/^\d{6}$/.test(yymmdd)) return '';
  const yyyy = inferYear(yymmdd.slice(0, 2), type);
  const mm = yymmdd.slice(2, 4);
  const dd = yymmdd.slice(4, 6);
  const mNum = parseInt(mm, 10);
  const dNum = parseInt(dd, 10);
  if (!yyyy || mNum < 1 || mNum > 12 || dNum < 1 || dNum > 31) return '';
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Extract best 2 TD3 lines from freeform text or OCR output.
 */
export function extractTd3Lines(rawText) {
  const lines = String(rawText || '')
    .split(/\r?\n/)
    .map(normalizeMrzLine)
    .filter((l) => l.length >= 30);

  if (lines.length < 2) {
    // Handle case where user pasted 88 chars on one single line
    const joined = normalizeMrzLine(rawText);
    if (joined.length >= 84 && joined.length <= 92) {
      return [joined.slice(0, 44).padEnd(44, '<'), joined.slice(44, 88).padEnd(44, '<')];
    }
    return null;
  }

  let bestPair = null;
  let bestScore = -1;

  for (let i = 0; i < lines.length - 1; i++) {
    const l1 = lines[i].slice(0, 44).padEnd(44, '<');
    const l2 = lines[i + 1].slice(0, 44).padEnd(44, '<');
    let score = 0;
    if (l1.startsWith('P')) score += 4;
    if (l1.includes('<<')) score += 3;
    if (/^[A-Z<]{3}$/.test(l1.slice(2, 5))) score += 2;
    if (/^[A-Z<]{3}$/.test(l2.slice(10, 13))) score += 2;
    if (/^\d{6}$/.test(l2.slice(13, 19))) score += 2;
    if (/^\d{6}$/.test(l2.slice(21, 27))) score += 2;
    if (computeCheckDigit(l2.slice(0, 9)) === l2[9]) score += 4;
    if (computeCheckDigit(l2.slice(13, 19)) === l2[19]) score += 4;
    if (computeCheckDigit(l2.slice(21, 27)) === l2[27]) score += 4;

    if (score > bestScore) {
      bestScore = score;
      bestPair = [l1, l2];
    }
  }

  return bestPair;
}

/**
 * Parse TD3 2-line MRZ strictly per ICAO Doc 9303 with all 5 check digits.
 */
export function parseTD3(rawInput) {
  const pair = Array.isArray(rawInput) && rawInput.length === 2
    ? [normalizeMrzLine(rawInput[0]), normalizeMrzLine(rawInput[1])]
    : extractTd3Lines(rawInput);

  if (!pair || pair.length !== 2) {
    return {
      ok: false,
      errorCode: 'MRZ_NOT_FOUND',
      rawLines: []
    };
  }

  const line1 = pair[0].slice(0, 44).padEnd(44, '<');
  const line2 = pair[1].slice(0, 44).padEnd(44, '<');

  const lengthWarning = pair[0].length !== 44 || pair[1].length !== 44;

  // Line 1 parsing
  const documentType = line1.slice(0, 2).replace(/</g, '');
  const issuingState = line1.slice(2, 5).replace(/</g, '');
  const nameSection = line1.slice(5, 44);
  const [rawSurname = '', rawGiven = ''] = nameSection.split('<<');
  const surname = rawSurname.replace(/<+/g, ' ').trim();
  const givenNames = rawGiven.replace(/<+/g, ' ').trim();

  // Line 2 parsing
  const passportNumberRaw = line2.slice(0, 9);
  const passportCheck = line2[9];
  const nationality = line2.slice(10, 13).replace(/</g, '');
  const birthDateRaw = line2.slice(13, 19);
  const birthCheck = line2[19];
  const sexRaw = line2[20];
  const expiryDateRaw = line2.slice(21, 27);
  const expiryCheck = line2[27];
  const optionalRaw = line2.slice(28, 42);
  const optionalCheck = line2[42];
  const compositeCheck = line2[43];

  // Verify ICAO 9303 check digits
  const passportExpected = computeCheckDigit(passportNumberRaw);
  const birthExpected = computeCheckDigit(birthDateRaw);
  const expiryExpected = computeCheckDigit(expiryDateRaw);

  const optionalAllEmpty = /^<+$/.test(optionalRaw);
  const optionalExpected = optionalAllEmpty && optionalCheck === '<'
    ? '<'
    : computeCheckDigit(optionalRaw);

  const compositeSource = line2.slice(0, 10) + line2.slice(13, 20) + line2.slice(21, 43);
  const compositeExpected = computeCheckDigit(compositeSource);

  const checks = {
    passportNumber: {
      valid: passportExpected === passportCheck,
      expected: passportExpected,
      actual: passportCheck
    },
    birthDate: {
      valid: birthExpected === birthCheck && /^\d{6}$/.test(birthDateRaw),
      expected: birthExpected,
      actual: birthCheck
    },
    expiryDate: {
      valid: expiryExpected === expiryCheck && /^\d{6}$/.test(expiryDateRaw),
      expected: expiryExpected,
      actual: expiryCheck
    },
    optionalData: {
      valid: optionalExpected === optionalCheck || (optionalAllEmpty && (optionalCheck === '<' || optionalCheck === '0')),
      expected: optionalExpected,
      actual: optionalCheck
    },
    composite: {
      valid: compositeExpected === compositeCheck,
      expected: compositeExpected,
      actual: compositeCheck
    }
  };

  const failedChecks = Object.entries(checks)
    .filter(([, result]) => !result.valid)
    .map(([field]) => field);

  const sex = sexRaw === 'M' || sexRaw === 'F' ? sexRaw : 'X';

  return {
    ok: true,
    rawLines: [line1, line2],
    lengthWarning,
    allValid: failedChecks.length === 0 && !lengthWarning,
    failedChecks,
    checks,
    fields: {
      documentType,
      issuingState,
      surname,
      givenNames,
      passportNumber: fixNumericField(passportNumberRaw.replace(/</g, '')),
      nationality: nationality || issuingState,
      birthDate: parseMrzDate(birthDateRaw, 'birth'),
      sex,
      expiryDate: parseMrzDate(expiryDateRaw, 'expiry'),
      personalNumber: optionalRaw.replace(/</g, '')
    }
  };
}

/**
 * Dynamically load Tesseract.js from reputable CDN on first use.
 * Service Worker caches CDN scripts/models automatically under 'tfc-agy-ocr-v1'.
 */
function loadScript(src) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.onload = () => resolve();
    script.onerror = () => {
      script.remove();
      reject(new Error(`Failed to load ${src}`));
    };
    document.head.appendChild(script);
  });
}

export async function ensureTesseractLoaded() {
  if (window.Tesseract && typeof window.Tesseract.createWorker === 'function') {
    return window.Tesseract;
  }
  if (tesseractLoadPromise) return tesseractLoadPromise;

  tesseractLoadPromise = (async () => {
    let lastError = null;
    for (const url of TESSERACT_CDNS) {
      try {
        await loadScript(url);
        if (window.Tesseract && typeof window.Tesseract.createWorker === 'function') {
          return window.Tesseract;
        }
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError || new Error('Unable to load OCR engine from CDN.');
  })().catch((err) => {
    tesseractLoadPromise = null;
    throw err;
  });

  return tesseractLoadPromise;
}

/**
 * Prepare high-contrast grayscale canvas variants (bottom MRZ crop + full image)
 * to improve MRZ OCR accuracy on phone photos.
 */
function preprocessPassportImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read passport photo.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image format.'));
      img.onload = () => {
        const makeProcessedCanvas = (syRatio, shRatio) => {
          const sx = 0;
          const sy = Math.floor(img.height * syRatio);
          const sw = img.width;
          const sh = Math.max(1, Math.floor(img.height * shRatio));

          const targetW = Math.min(1800, Math.max(1100, sw));
          const scale = targetW / sw;
          const targetH = Math.max(1, Math.round(sh * scale));

          const canvas = document.createElement('canvas');
          canvas.width = targetW;
          canvas.height = targetH;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);

          // Grayscale + contrast stretch
          const imageData = ctx.getImageData(0, 0, targetW, targetH);
          const data = imageData.data;
          let min = 255;
          let max = 0;
          for (let i = 0; i < data.length; i += 4) {
            const g = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
            if (g < min) min = g;
            if (g > max) max = g;
          }
          const range = Math.max(1, max - min);
          for (let i = 0; i < data.length; i += 4) {
            const g = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
            let norm = ((g - min) / range) * 255;
            // Mild S-curve contrast boost for OCR-B font
            norm = norm < 135 ? Math.max(0, norm * 0.78) : Math.min(255, 135 + (norm - 135) * 1.35);
            data[i] = data[i + 1] = data[i + 2] = norm;
          }
          ctx.putImageData(imageData, 0, 0);
          return canvas;
        };

        // Pass 1: Bottom 38% where TD3 MRZ lives; Pass 2: Full image fallback
        const bottomCanvas = makeProcessedCanvas(0.62, 0.38);
        const fullCanvas = makeProcessedCanvas(0, 1);
        resolve({ bottomCanvas, fullCanvas });
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Run real OCR on a passport image file using Tesseract.js and parse TD3 MRZ.
 */
export async function scanPassportPhoto(file, onProgress = () => {}) {
  onProgress({ phase: 'loading', progress: 0.08 });
  const Tesseract = await ensureTesseractLoaded();
  onProgress({ phase: 'preprocessing', progress: 0.2 });

  const { bottomCanvas, fullCanvas } = await preprocessPassportImage(file);

  const worker = await Tesseract.createWorker('eng', 1, {
    logger: (m) => {
      if (m && typeof m.progress === 'number') {
        const mapped = 0.25 + m.progress * 0.65;
        onProgress({ phase: m.status || 'recognizing', progress: Math.min(0.95, mapped) });
      }
    }
  });

  try {
    await worker.setParameters({
      tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<',
      preserve_interword_spaces: '0'
    });

    // Try cropped bottom MRZ region first
    const resBottom = await worker.recognize(bottomCanvas);
    let parsed = parseTD3(resBottom.data.text);

    // If not found or check digits failed, try full image and pick the better result
    if (!parsed.ok || !parsed.allValid) {
      const resFull = await worker.recognize(fullCanvas);
      const parsedFull = parseTD3(resFull.data.text);
      if (parsedFull.ok && (!parsed.ok || parsedFull.failedChecks.length < parsed.failedChecks.length)) {
        parsed = parsedFull;
      }
      parsed.ocrRawText = [resBottom.data.text, resFull.data.text].filter(Boolean).join('\n---\n');
    } else {
      parsed.ocrRawText = resBottom.data.text;
    }

    onProgress({ phase: 'done', progress: 1 });
    return parsed;
  } finally {
    await worker.terminate();
  }
}
