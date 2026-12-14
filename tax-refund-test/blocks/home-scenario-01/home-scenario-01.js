// 首頁情境 01：沒註冊（出發前）
import { scenarioHtml } from '../_shared/scenario.js?v=tfc-test-2026-12-15-1';

// 要暫時不顯示這一段，把 true 改成 false。
const ENABLED = true;

const i18n = {
  'zh-TW': { 's01.kicker': '出發前', 's01.title': '退稅平台有好幾家，你都註冊了嗎？', 's01.subtitle': '退稅要先有平台帳號。拖到現場才註冊，就卡在第一步。',
    's01.body': '日本退稅新制下，每家店配合的退稅平台不一樣，各自要先註冊帳號。退稅總管把官方註冊頁一鍵打開，註冊好就打勾；護照號碼、英文姓名、英文地址存在手機裡，到官網點一下就複製貼上。',
    's01.point1': '官方註冊頁一鍵打開（目前整理 J-TaxRefund、JPrefund、Global Blue、PIE VAT）', 's01.point2': '註冊好就打勾，還差哪家一眼看出', 's01.point3': '個資點一下就複製，不用在現場一格一格打' },
  'zh-CN': { 's01.kicker': '出发前', 's01.title': '退税平台有好几家，你都注册了吗？', 's01.subtitle': '退税要先有平台账号。拖到现场才注册，就卡在第一步。',
    's01.body': '日本退税新制下，每家店合作的退税平台不一样，各自要先注册账号。退税总管一键打开官方注册页，注册好就打勾；护照号码、英文姓名、英文地址存在手机里，到官网点一下就复制粘贴。',
    's01.point1': '官方注册页一键打开（目前整理 J-TaxRefund、JPrefund、Global Blue、PIE VAT）', 's01.point2': '注册好就打勾，还差哪家一眼看出', 's01.point3': '个人资料点一下就复制，不用在现场一格一格打' },
  en: { 's01.kicker': 'Before the trip', 's01.title': 'Several refund platforms. Signed up for yours?', 's01.subtitle': 'You need a platform account to get a refund. Leave it to the last minute and you\'re stuck at step one.',
    's01.body': 'Under Japan\'s new system, shops work with different refund platforms, and each needs its own account. Tax-Free Copilot opens each official sign-up page in one tap and ticks it off when you\'re done. Your passport number, English name and address stay on the phone, ready to copy.',
    's01.point1': 'Official sign-up pages in one tap (J-TaxRefund, JPrefund, Global Blue, PIE VAT for now)', 's01.point2': 'Tick each one off and see what\'s left at a glance', 's01.point3': 'Copy your details in one tap instead of typing them on the spot' },
  ja: { 's01.kicker': '出発前', 's01.title': '還付サービスは複数。もう登録しましたか？', 's01.subtitle': '還付にはサービスのアカウントが必要。現地で登録しようとすると最初でつまずきます。',
    's01.body': '日本の新制度では、店ごとに提携する還付サービスが違い、それぞれアカウント登録が必要です。公式の登録ページをワンタップで開き、終わったらチェック。旅券番号・英字氏名・英字住所はスマホに保存して、タップでコピーできます。',
    's01.point1': '公式登録ページをワンタップ（現在 J-TaxRefund・JPrefund・Global Blue・PIE VAT）', 's01.point2': '登録したらチェック、残りがひと目でわかる', 's01.point3': '個人情報はタップでコピー、現地で一つずつ入力しなくていい' },
  ko: { 's01.kicker': '출발 전', 's01.title': '환급 플랫폼이 여러 곳, 다 가입했나요?', 's01.subtitle': '환급하려면 먼저 플랫폼 계정이 있어야 합니다. 현장에서 가입하려면 첫 단계에서 막힙니다.',
    's01.body': '일본 새 제도에서는 가게마다 함께하는 환급 플랫폼이 달라 각각 가입해야 합니다. 공식 가입 페이지를 한 번에 열고, 가입하면 체크하세요. 여권 번호·영문 이름·영문 주소는 휴대폰에 저장해 두고 눌러서 복사합니다.',
    's01.point1': '공식 가입 페이지를 한 번에(현재 J-TaxRefund, JPrefund, Global Blue, PIE VAT)', 's01.point2': '가입하면 체크, 남은 곳이 한눈에', 's01.point3': '개인 정보는 눌러서 복사, 현장에서 한 칸씩 입력할 필요 없음' }
};

export default {
  id: 'home-scenario-01',
  enabled: ENABLED,
  i18n,
  render: () => scenarioHtml('01', 's01')
};
