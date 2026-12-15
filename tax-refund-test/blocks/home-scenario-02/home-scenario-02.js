// 首頁情境 02：收據不知道去哪個平台申報（購物中）
import { scenarioHtml } from '../shared/scenario.js?v=tfc-test-2026-12-15-4';

// 要暫時不顯示這一段，把 true 改成 false。
const ENABLED = true;

const i18n = {
  'zh-TW': { 's02.kicker': '在日本購物', 's02.title': '收據拿在手上，該去哪一家申報？', 's02.subtitle': '不同店家用不同退稅平台，光看收據，看不出是哪一家。',
    's02.body': '用下方「掃描」對準收據上的 QR Code，網站會試著從 QR Code 認出是哪個退稅平台；認得出來的，直接幫你打開那一家，再把手機裡的資料貼上。暫時認不出來的收據會標出來，不會混在一起。',
    's02.point1': '掃收據上的 QR Code，記下一張收據', 's02.point2': '認得出的平台自動標上，認不出的另外標示', 's02.point3': '直接打開那一家，資料一鍵貼上' },
  'zh-CN': { 's02.kicker': '在日本购物', 's02.title': '收据拿在手上，该去哪一家申报？', 's02.subtitle': '不同店家用不同退税平台，光看收据，看不出是哪一家。',
    's02.body': '用下方「扫描」对准收据上的 QR Code，网站会尝试从 QR Code 认出是哪个退税平台；认得出的，直接帮你打开那一家，再把手机里的资料粘贴上。暂时认不出的收据会标出来，不会混在一起。',
    's02.point1': '扫收据上的 QR Code，记下一张收据', 's02.point2': '认得出的平台自动标上，认不出的另外标示', 's02.point3': '直接打开那一家，资料一键粘贴' },
  en: { 's02.kicker': 'Shopping in Japan', 's02.title': 'Receipt in hand. Which platform do you file it on?', 's02.subtitle': 'Shops use different refund platforms, and the receipt alone doesn\'t tell you which.',
    's02.body': 'Point "Scan" at the QR code on the receipt and the app tries to tell which refund platform it belongs to. When it can, it opens that platform for you and your saved details are ready to paste. Receipts it can\'t place yet are flagged, not mixed in.',
    's02.point1': 'Scan the QR code to record the receipt', 's02.point2': 'Known platforms are labeled; unknown ones are flagged', 's02.point3': 'Open that platform and paste your details in one tap' },
  ja: { 's02.kicker': '日本で買い物', 's02.title': 'レシートを手に、どこで申請する？', 's02.subtitle': '店によって還付サービスが違い、レシートを見てもどこかわかりません。',
    's02.body': '下の「スキャン」でレシートの QRコードを読むと、どの還付サービスかの判別を試みます。判別できればそのサービスを開き、保存したデータを貼り付けるだけ。判別できないレシートは別に表示し、混ざりません。',
    's02.point1': 'QRコードをスキャンしてレシートを記録', 's02.point2': '判別できたサービスは自動表示、できないものは別表示', 's02.point3': 'そのサービスを開いてワンタップで貼り付け' },
  ko: { 's02.kicker': '일본에서 쇼핑', 's02.title': '영수증을 들고, 어디에 신청하죠?', 's02.subtitle': '가게마다 환급 플랫폼이 달라 영수증만 봐서는 어느 곳인지 모릅니다.',
    's02.body': '아래 "스캔"으로 영수증의 QR 코드를 비추면 어느 환급 플랫폼인지 알아내려고 시도합니다. 알아내면 그 플랫폼을 바로 열고, 저장해 둔 정보를 붙여 넣으면 됩니다. 아직 모르는 영수증은 따로 표시되어 섞이지 않습니다.',
    's02.point1': 'QR 코드를 스캔해 영수증 기록', 's02.point2': '알아낸 플랫폼은 자동 표시, 모르는 것은 따로 표시', 's02.point3': '그 플랫폼을 열고 정보를 한 번에 붙여넣기' }
};

// 這一區自己的樣式：第一次顯示時放進頁面，只作用在這一區，不用改外框 index.html。
function addStyle(id, css) {
  if (document.getElementById(id)) return;
  const el = document.createElement('style');
  el.id = id;
  el.textContent = css;
  document.head.appendChild(el);
}

const CSS = `
/* 首頁情境 02：步驟編號（只作用在 #scenario-02 裡面） */
#scenario-02 .b-s02__step { display: grid; place-items: center; width: 22px; height: 22px; border-radius: 50%; background: var(--pine); color: #fff; font-size: 12.5px; font-weight: 800; line-height: 1; }
#scenario-02 .c-scn__points li { grid-template-columns: 24px 1fr; align-items: center; }
`;

export default {
  id: 'home-scenario-02',
  enabled: ENABLED,
  i18n,
  render: () => {
    addStyle('b-s02-style', CSS);
    // 這一關是操作流程：把共用版型裡的綠色打勾換成步驟編號 1、2、3。
    let step = 0;
    return scenarioHtml('02', 's02').replace(/<li><svg[\s\S]*?<\/svg>/g, () => `<li><span class="b-s02__step" aria-hidden="true">${++step}</span>`);
  }
};
