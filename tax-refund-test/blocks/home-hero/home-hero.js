// 首頁｜開頭（新制標籤、大標題、副標題）。
import { tx } from '../../js/blocks.js?v=tfc-test-2026-12-15-1';
import { ic } from '../_shared/icons.js?v=tfc-test-2026-12-15-1';

const i18n = {
  'zh-TW': { 'hero.badge': '日本退稅新制・2026/11/1 起', 'hero.title': '出國退稅，<br>一個網站幫你顧到底', 'hero.sub': '新制上路，最容易卡住的是這三關：平台沒先註冊、收據不知道去哪一家申報、出境不知道先做什麼。往下滑，一關一關看它怎麼幫你。', 'hero.scroll': '往下看三個情境' },
  'zh-CN': { 'hero.badge': '日本退税新制・2026/11/1 起', 'hero.title': '出国退税，<br>一个网站帮你管到底', 'hero.sub': '新制上路，最容易卡住的是这三关：平台没先注册、收据不知道去哪一家申报、出境不知道先做什么。往下滑，一关一关看它怎么帮你。', 'hero.scroll': '往下看三个情境' },
  en: { 'hero.badge': 'Japan\'s new tax refund system · from 2026/11/1', 'hero.title': 'Your tax refund,<br>handled start to finish', 'hero.sub': 'The new system trips people up in three places: no platform account, not knowing where to file a receipt, and not knowing what to do first at departure. Scroll to see how each one is handled.', 'hero.scroll': 'See the three situations' },
  ja: { 'hero.badge': '日本の新しい免税還付制度・2026/11/1 から', 'hero.title': '免税の還付、<br>ひとつのサイトで最後まで', 'hero.sub': '新制度でつまずきやすいのは3つ：サービス未登録、レシートをどこで申請するかわからない、出国時に何から始めるかわからない。下にスクロールして、それぞれの解決を見てください。', 'hero.scroll': '3つの場面を見る' },
  ko: { 'hero.badge': '일본 새 면세 환급 제도 · 2026/11/1부터', 'hero.title': '해외 면세 환급,<br>한 사이트로 끝까지', 'hero.sub': '새 제도에서 가장 막히기 쉬운 세 곳: 플랫폼 미가입, 영수증을 어디에 신청할지 모름, 출국 때 무엇부터 할지 모름. 아래로 내려 하나씩 어떻게 돕는지 보세요.', 'hero.scroll': '세 가지 상황 보기' }
};

function render() {
  return `<div class="b-hero">
    <span class="b-hero__badge">${tx('hero.badge')}</span>
    <h1>${tx('hero.title')}</h1>
    <p>${tx('hero.sub')}</p>
    <a class="b-hero__scroll" href="#scenario-01" data-action="hero-scroll">${tx('hero.scroll')}${ic.chev}</a>
  </div>`;
}

export default {
  id: 'home-hero',
  i18n,
  render,
  actions: {
    'hero-scroll': async () => document.getElementById('scenario-01')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
};
