const WEIGHTS = [7, 3, 1];

function charValue(ch) {
  if (ch === '<') return 0;
  if (ch >= '0' && ch <= '9') return ch.charCodeAt(0) - 48;
  if (ch >= 'A' && ch <= 'Z') return ch.charCodeAt(0) - 55;
  return null;
}

export function checkDigit(input) {
  let sum = 0;
  for (let i = 0; i < input.length; i += 1) {
    const value = charValue(input[i]);
    if (value == null) return null;
    sum += value * WEIGHTS[i % 3];
  }
  return String(sum % 10);
}

function cleanLine(raw) {
  return String(raw || '')
    .toUpperCase()
    .replace(/[\s\u3000]/g, '')
    .replace(/[–—−]/g, '<');
}

function pad44(line) {
  return (line + '<'.repeat(44)).slice(0, 44);
}

function titleName(raw) {
  return raw.replace(/</g, ' ').replace(/\s+/g, ' ').trim();
}

export function parseMrz(text) {
  const lines = String(text || '')
    .split(/\r?\n/)
    .map(cleanLine)
    .filter(Boolean);
  const errors = [];
  if (lines.length < 2) {
    return { ok: false, errors: ['lines'], fields: null };
  }
  const line1 = pad44(lines[0]);
  const line2 = pad44(lines[1]);
  if (lines[0].length !== 44) errors.push('line1-length');
  if (lines[1].length !== 44) errors.push('line2-length');

  const number = line2.slice(0, 9).replace(/<+$/g, '');
  const numberCheck = line2[9];
  const nationality = line2.slice(10, 13).replace(/</g, '');
  const birth = line2.slice(13, 19);
  const birthCheck = line2[19];
  const sex = line2[20];
  const expiry = line2.slice(21, 27);
  const expiryCheck = line2[27];
  const optional = line2.slice(28, 42);
  const optionalCheck = line2[42];
  const composite = line2[43];

  if (checkDigit(line2.slice(0, 9)) !== numberCheck) errors.push('number-check');
  if (checkDigit(birth) !== birthCheck) errors.push('birth-check');
  if (checkDigit(expiry) !== expiryCheck) errors.push('expiry-check');
  if (optionalCheck !== '<' && checkDigit(optional) !== optionalCheck) errors.push('optional-check');
  const compositeSource = line2.slice(0, 10) + line2.slice(13, 20) + line2.slice(21, 43);
  if (checkDigit(compositeSource) !== composite) errors.push('composite-check');

  const nameBody = line1.slice(5);
  const [surnameRaw, givenRaw = ''] = nameBody.split('<<');
  const surname = titleName(surnameRaw);
  const givenNames = titleName(givenRaw);
  const iso = (yymmdd, kind) => {
    if (!/^\d{6}$/.test(yymmdd)) return '';
    const yy = Number(yymmdd.slice(0, 2));
    const nowYY = new Date().getFullYear() % 100;
    const year = kind === 'expiry' ? 2000 + yy : (yy > nowYY ? 1900 + yy : 2000 + yy);
    const month = yymmdd.slice(2, 4);
    const day = yymmdd.slice(4, 6);
    const dt = new Date(year, Number(month) - 1, Number(day));
    if (dt.getMonth() !== Number(month) - 1 || dt.getDate() !== Number(day)) return '';
    return `${year}-${month}-${day}`;
  };

  const fields = {
    documentType: line1.slice(0, 2).replace(/</g, ''),
    issuingState: line1.slice(2, 5).replace(/</g, ''),
    surname,
    givenNames,
    passportNo: number,
    nationality,
    sex: sex === '<' ? '' : sex,
    dob: iso(birth, 'birth'),
    expiry: iso(expiry, 'expiry')
  };

  if (!/^P/.test(line1)) errors.push('not-td3');
  if (!fields.surname) errors.push('surname');
  return { ok: errors.length === 0, errors, fields, line1, line2 };
}

export const SPECIMEN_MRZ = [
  'P<UTOERIKSSON<<ANNA<MARIA<<<<<<<<<<<<<<<<<<<',
  'L898902C36UTO7408122F1204159ZE184226B<<<<<10'
].join('\n');
