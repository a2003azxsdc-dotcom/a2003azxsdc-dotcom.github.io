// 排版設定：每一種畫面要放哪些區塊、放在哪個插槽。
// 想調整首頁段落順序、或分頁要顯示哪些區塊，只改這個檔。
import header from '../blocks/header/header.js?v=tfc-test-2026-12-15-1';
import tabs from '../blocks/tabs/tabs.js?v=tfc-test-2026-12-15-1';
import media from '../blocks/media/media.js?v=tfc-test-2026-12-15-1';
import contentPrepare from '../blocks/content-prepare/content-prepare.js?v=tfc-test-2026-12-15-1';
import contentJapan from '../blocks/content-japan/content-japan.js?v=tfc-test-2026-12-15-1';
import contentDepart from '../blocks/content-depart/content-depart.js?v=tfc-test-2026-12-15-1';
import feedback from '../blocks/feedback/feedback.js?v=tfc-test-2026-12-15-1';
import toolbar from '../blocks/toolbar/toolbar.js?v=tfc-test-2026-12-15-1';
import dataPanel from '../blocks/data-panel/data-panel.js?v=tfc-test-2026-12-15-1';
import homeHero from '../blocks/home-hero/home-hero.js?v=tfc-test-2026-12-15-1';
import homeScenario01 from '../blocks/home-scenario-01/home-scenario-01.js?v=tfc-test-2026-12-15-1';
import homeScenario02 from '../blocks/home-scenario-02/home-scenario-02.js?v=tfc-test-2026-12-15-1';
import homeScenario03 from '../blocks/home-scenario-03/home-scenario-03.js?v=tfc-test-2026-12-15-1';
import homeScenario04 from '../blocks/home-scenario-04/home-scenario-04.js?v=tfc-test-2026-12-15-1';
import homeCta from '../blocks/home-cta/home-cta.js?v=tfc-test-2026-12-15-1';
import compare from '../blocks/_shared/compare.js?v=tfc-test-2026-12-15-1';
import { registerBlock } from './blocks.js?v=tfc-test-2026-12-15-1';

// 首頁：一頁滑到底，由上到下。
export const HOME = [homeHero, homeScenario01, homeScenario02, homeScenario03, homeScenario04, homeCta];

// 三個分頁的內容區。
export const CONTENT = { prepare: contentPrepare, japan: contentJapan, depart: contentDepart };

export const TABS = ['prepare', 'japan', 'depart'];

export const BLOCKS = { header, tabs, media, feedback, toolbar, dataPanel };

for (const block of [header, tabs, media, contentPrepare, contentJapan, contentDepart, feedback, toolbar, dataPanel, homeHero, homeScenario01, homeScenario02, homeScenario03, homeScenario04, homeCta, compare]) {
  registerBlock(block);
}
