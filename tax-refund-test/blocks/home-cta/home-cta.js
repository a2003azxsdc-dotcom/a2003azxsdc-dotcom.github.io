// 首頁｜最下面的「開始準備」按鈕和隱私說明。
import { tx } from '../../js/blocks.js?v=tfc-test-2026-12-15-5';
import { setFlag } from '../../js/ui-flags.js?v=tfc-test-2026-12-15-5';
import { ic } from '../shared/icons.js?v=tfc-test-2026-12-15-5';

const i18n = {
  'zh-TW': { 'cta.lead': '三關都準備好，退稅就不會卡住。', 'cta.start': '開始準備', 'cta.fine': '不用登入，資料只存在這支手機裡' },
  'zh-CN': { 'cta.lead': '三关都准备好，退税就不会卡住。', 'cta.start': '开始准备', 'cta.fine': '不用登录，资料只存在这部手机里' },
  en: { 'cta.lead': 'Get these three right and your refund won\'t get stuck.', 'cta.start': 'Start preparing', 'cta.fine': 'No login. Your data stays on this phone' },
  ja: { 'cta.lead': 'この3つを押さえれば、還付で止まりません。', 'cta.start': '準備をはじめる', 'cta.fine': 'ログイン不要。データはこのスマホの中だけ' },
  ko: { 'cta.lead': '세 가지만 준비하면 환급이 막히지 않습니다.', 'cta.start': '준비 시작', 'cta.fine': '로그인 없이, 데이터는 이 휴대폰에만' }
};

function render() {
  return `<div class="b-cta">
    <p class="b-cta__lead" data-k="${'cta.lead'}">${tx('cta.lead')}</p>
    <button type="button" class="b-cta__btn" data-action="intro-start"><span data-k="${'cta.start'}">${tx('cta.start')}</span>${ic['chev-r']}</button>
    <p class="b-cta__fine">${ic.lock}<span data-k="${'cta.fine'}">${tx('cta.fine')}</span></p>
  </div>`;
}

export default {
  id: 'home-cta',
  i18n,
  render,
  actions: {
    'intro-start': async () => { setFlag('introSeen', true); location.hash = '#/prepare'; }
  }
};
