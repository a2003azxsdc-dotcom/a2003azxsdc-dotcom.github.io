export const state = {
  lang: 'zh-TW',
  online: typeof navigator === 'undefined' ? true : navigator.onLine,
  route: { page: 'home', arg: null },
  data: {
    platforms: [],
    airports: [],
    rules: { rules: [] },
    wifi: null,
    triggers: []
  },
  ui: {
    langOpen: false,
    toast: '',
    overlay: null,
    scanMode: 'new',
    ocrOpen: false,
    scanning: false,
    cameraError: '',
    receiptTab: 'all',
    airportTab: 'vjw',
    airportFlow: '',
    guideStep: 0,
    sandbox: null,
    generatedPassword: '',
    busy: '',
    focus: ''
  }
};

export function parseHash(hash = location.hash) {
  const match = (hash || '#/home').match(/^#\/([a-z-]+)(?:\/([A-Za-z0-9-]+))?\/?$/);
  if (!match) return { page: 'home', arg: null };
  const page = match[1];
  const known = ['intro', 'home', 'prepare', 'japan', 'depart', 'profile', 'accounts', 'scan', 'guide', 'receipts', 'receipt', 'trip', 'airport', 'learn', 'sources'];
  if (!known.includes(page)) return { page: 'home', arg: null };
  return { page, arg: match[2] || null };
}
