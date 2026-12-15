// 共用零件：首頁「情境」段落的版型（標籤、主標題、副標題、對照圖、內文、三個重點）。
// 每個情境的文字和開關放在各自的 blocks/home-scenario-0X/ 裡。
import { tx } from '../../js/blocks.js?v=tfc-test-2026-12-15-5';
import { compareHtml } from './compare.js?v=tfc-test-2026-12-15-5';
import { ic } from './icons.js?v=tfc-test-2026-12-15-5';

export function scenarioHtml(id, prefix) {
  const points = [1, 2, 3].map((n) => `<li>${ic.check}<span data-k="${`${prefix}.point${n}`}">${tx(`${prefix}.point${n}`)}</span></li>`).join('');
  return `<article class="c-scn" id="scenario-${id}">
    <p class="c-scn__kicker"><b>${id}</b><span data-k="${`${prefix}.kicker`}">${tx(`${prefix}.kicker`)}</span></p>
    <h2 class="c-scn__title" data-k="${`${prefix}.title`}">${tx(`${prefix}.title`)}</h2>
    <p class="c-scn__sub" data-k="${`${prefix}.subtitle`}">${tx(`${prefix}.subtitle`)}</p>
    ${compareHtml(id, { size: 'full', alt: tx(`${prefix}.title`) })}
    <p class="c-scn__body" data-k="${`${prefix}.body`}">${tx(`${prefix}.body`)}</p>
    <ul class="c-scn__points">${points}</ul>
  </article>`;
}
