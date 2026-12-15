// 共用零件：首頁「情境」段落的版型（標籤、主標題、副標題、對照圖、內文、三個重點）。
// 每個情境的文字和開關放在各自的 blocks/home-scenario-0X/ 裡。
import { tx } from '../../js/blocks.js?v=tfc-test-2026-12-15-4';
import { compareHtml } from './compare.js?v=tfc-test-2026-12-15-4';
import { ic } from './icons.js?v=tfc-test-2026-12-15-4';

export function scenarioHtml(id, prefix) {
  const points = [1, 2, 3].map((n) => `<li>${ic.check}<span>${tx(`${prefix}.point${n}`)}</span></li>`).join('');
  return `<article class="c-scn" id="scenario-${id}">
    <p class="c-scn__kicker"><b>${id}</b>${tx(`${prefix}.kicker`)}</p>
    <h2 class="c-scn__title">${tx(`${prefix}.title`)}</h2>
    <p class="c-scn__sub">${tx(`${prefix}.subtitle`)}</p>
    ${compareHtml(id, { size: 'full', alt: tx(`${prefix}.title`) })}
    <p class="c-scn__body">${tx(`${prefix}.body`)}</p>
    <ul class="c-scn__points">${points}</ul>
  </article>`;
}
