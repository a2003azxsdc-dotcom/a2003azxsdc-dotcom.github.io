// 首頁情境 03：不了解出境退稅程序（出境時）
import { scenarioHtml } from '../shared/scenario.js?v=tfc-test-2026-12-15-5';

// 要暫時不顯示這一段，把 true 改成 false。
const ENABLED = true;

const i18n = {
  'zh-TW': { 's03.kicker': '出境時', 's03.title': '到了機場，退稅到底要先做什麼？', 's03.subtitle': '海關退稅機台、託運行李、退款方式……順序錯了就麻煩。',
    's03.body': '新制要先在海關的退稅機台掃護照、完成確認，才能託運行李：畫面顯示綠色就完成，紅色要帶商品給海關看。打開離境模式，選好機場，照順序一步步打勾；退款方式也會依你登錄的方式提醒你。',
    's03.point1': '第一句就提醒：先過海關機台，再託運行李', 's03.point2': '選機場，看退稅機台和 Wi-Fi 手續說明', 's03.point3': '綠色、紅色各有下一步，照著走就好' },
  'zh-CN': { 's03.kicker': '出境时', 's03.title': '到了机场，退税到底要先做什么？', 's03.subtitle': '海关退税机台、托运行李、退款方式……顺序错了就麻烦。',
    's03.body': '新制要先在海关的退税机台扫护照、完成确认，才能托运行李：画面显示绿色就完成，红色要带商品给海关看。打开离境模式，选好机场，按顺序一步步打勾；退款方式也会按你登记的方式提醒你。',
    's03.point1': '第一句就提醒：先过海关机台，再托运行李', 's03.point2': '选机场，看退税机台和 Wi-Fi 手续说明', 's03.point3': '绿色、红色各有下一步，照着走就好' },
  en: { 's03.kicker': 'Departing', 's03.title': 'At the airport, what comes first for the refund?', 's03.subtitle': 'Customs kiosk, checked bags, refund method... get the order wrong and it\'s a hassle.',
    's03.body': 'Under the new system you scan your passport at the customs kiosk before checking bags: green means done, red means showing your items to customs. Open airport mode, pick your airport and tick off each step; it also reminds you of the refund method you registered.',
    's03.point1': 'First line says it: customs kiosk before checked bags', 's03.point2': 'Pick your airport for kiosk and Wi-Fi procedure notes', 's03.point3': 'Green and red each have a clear next step' },
  ja: { 's03.kicker': '出国時', 's03.title': '空港で、還付はまず何をする？', 's03.subtitle': '税関の端末、荷物の預け入れ、還付方法……順番を間違えると面倒です。',
    's03.body': '新制度では、荷物を預ける前に税関の端末で旅券をスキャンして確認します。緑なら完了、赤なら商品を税関に見せます。空港モードを開いて空港を選び、順番どおりにチェック。登録した還付方法もお知らせします。',
    's03.point1': '最初に表示：税関端末が先、預け入れは後', 's03.point2': '空港を選ぶと端末と Wi-Fi 手続きの説明', 's03.point3': '緑・赤それぞれ次にやることがわかる' },
  ko: { 's03.kicker': '출국할 때', 's03.title': '공항에서 환급은 무엇부터 하죠?', 's03.subtitle': '세관 환급 기기, 짐 부치기, 환급 방법… 순서가 틀리면 곤란합니다.',
    's03.body': '새 제도에서는 짐을 부치기 전에 세관 환급 기기에서 여권을 스캔해 확인해야 합니다. 초록이면 완료, 빨강이면 물건을 세관에 보여 줍니다. 공항 모드를 열고 공항을 고른 뒤 순서대로 체크하세요. 등록한 환급 방법도 알려 줍니다.',
    's03.point1': '첫 줄부터 안내: 세관 기기 먼저, 짐은 나중에', 's03.point2': '공항을 고르면 기기와 Wi-Fi 절차 안내', 's03.point3': '초록·빨강마다 다음 할 일이 분명' }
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
/* 首頁情境 03：步驟編號（只作用在 #scenario-03 裡面） */
#scenario-03 .b-s03__step { display: grid; place-items: center; width: 22px; height: 22px; border-radius: 50%; background: var(--pine); color: #fff; font-size: 12.5px; font-weight: 800; line-height: 1; }
#scenario-03 .c-scn__points li { grid-template-columns: 24px 1fr; align-items: center; }
`;

export default {
  id: 'home-scenario-03',
  enabled: ENABLED,
  i18n,
  render: () => {
    addStyle('b-s03-style', CSS);
    // 這一關是操作流程：把共用版型裡的綠色打勾換成步驟編號 1、2、3。
    let step = 0;
    return scenarioHtml('03', 's03').replace(/<li><svg[\s\S]*?<\/svg>/g, () => `<li><span class="b-s03__step" aria-hidden="true">${++step}</span>`);
  }
};
