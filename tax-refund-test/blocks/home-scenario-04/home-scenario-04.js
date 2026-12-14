// 首頁情境 04：懶人攻略（暫時關閉）
import { scenarioHtml } from '../_shared/scenario.js?v=tfc-test-2026-12-15-1';

// 懶人攻略：「不註冊、只靠護照，在機場現金退稅機領現金」「保底比例」這些說法還在查證，
// 而且網站還沒有懶人模式，所以先關閉。查證完成、Simon 同意後，把 false 改成 true。
const ENABLED = false;

const i18n = {
  'zh-TW': { 's04.kicker': '懶人攻略', 's04.title': '不想註冊平台，也能退稅嗎？', 's04.subtitle': '（內容查證中，暫不公開）', 's04.body': '這一段要等查證完成後再寫。', 's04.point1': '查證中', 's04.point2': '查證中', 's04.point3': '查證中' },
  en: { 's04.kicker': 'Lazy route', 's04.title': 'Refund without signing up?', 's04.subtitle': '(Being verified, not shown yet)', 's04.body': 'To be written after verification.', 's04.point1': 'Being verified', 's04.point2': 'Being verified', 's04.point3': 'Being verified' }
};

export default {
  id: 'home-scenario-04',
  enabled: ENABLED,
  i18n,
  render: () => scenarioHtml('04', 's04')
};
