import { parseMrz } from './mrz.js?v=tfc-test-2026-12-08-4';

const CDN = {
  script: 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js',
  workerPath: 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/worker.min.js',
  corePath: 'https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.1/tesseract-core-simd-lstm.wasm.js',
  langPath: 'https://cdn.jsdelivr.net/npm/@tesseract.js-data/eng@1.0.0/4.0.0'
};

let loader = null;

function loadScript() {
  if (window.Tesseract) return Promise.resolve(window.Tesseract);
  if (loader) return loader;
  loader = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = CDN.script;
    script.async = true;
    script.onload = () => resolve(window.Tesseract);
    script.onerror = () => reject(new Error('cdn'));
    document.head.appendChild(script);
  });
  return loader;
}

function cropBottom(bitmap, ratio) {
  const start = Math.floor(bitmap.height * (1 - ratio));
  const sourceHeight = bitmap.height - start;
  const scale = bitmap.width < 1400 ? 2 : 1;
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width * scale;
  canvas.height = Math.max(1, sourceHeight * scale);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(bitmap, 0, start, bitmap.width, sourceHeight, 0, 0, canvas.width, canvas.height);
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = image.data;
  for (let i = 0; i < data.length; i += 4) {
    const gray = data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11;
    const value = gray > 150 ? 255 : 0;
    data[i] = value;
    data[i + 1] = value;
    data[i + 2] = value;
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

function extractLines(text) {
  return String(text || '')
    .toUpperCase()
    .split(/\n/)
    .map((line) => line.replace(/[^A-Z0-9<]/g, ''))
    .filter((line) => line.length >= 20);
}

export async function readPassportImage(file, onStatus) {
  onStatus?.('engine');
  const Tesseract = await loadScript();
  onStatus?.('worker');
  const worker = await Tesseract.createWorker('eng', 1, {
    workerPath: CDN.workerPath,
    corePath: CDN.corePath,
    langPath: CDN.langPath
  });
  try {
    await worker.setParameters({
      tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<',
      tessedit_pageseg_mode: '6'
    });
    const bitmap = await createImageBitmap(file);
    let parsed = null;
    let raw = '';
    const ratios = bitmap.height / bitmap.width < 0.55 ? [1] : [0.32, 0.45, 1];
    for (const ratio of ratios) {
      onStatus?.('read');
      const canvas = cropBottom(bitmap, ratio);
      const result = await worker.recognize(canvas);
      raw = result?.data?.text || '';
      const lines = extractLines(raw);
      const first = lines.findIndex((line) => line.startsWith('P'));
      const pair = first >= 0 ? lines.slice(first, first + 2).join('\n') : lines.slice(0, 2).join('\n');
      parsed = parseMrz(pair);
      if (parsed?.fields?.passportNo) break;
    }
    bitmap.close?.();
    return { parsed, raw };
  } finally {
    await worker.terminate();
  }
}
