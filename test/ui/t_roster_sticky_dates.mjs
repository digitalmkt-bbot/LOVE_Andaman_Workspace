import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium, webkit } from 'playwright';

// Use the shipped roster styles with enough rows and dates to scroll both ways.
const source = readFileSync('allotment_v2/js/08-app.js', 'utf8');
const css = Function(`return (${source.match(/function paCSS\(\)\{[\s\S]*?\n\}/)[0]})()`)();
const staff = ['no', 'nm2', 'nk', 'rl'].map(c => `<td class="pa-${c}">A</td>`).join('');
const dates = Array.from({ length: 30 }, (_, i) =>
  `<th class="pa-d"><div class="dd">${i+1}</div><div class="dw">THU</div></th>`).join('');
const row = `<tr>${staff}${'<td class="pa-c">SE</td>'.repeat(30)}</tr>`;
for (const engine of [webkit, chromium]) {
  const browser = await engine.launch();
  try {
    const page = await browser.newPage();
    await page.setContent(`<style>*{box-sizing:border-box}${css}</style>
      <div class="pj-host" style="width:980px"><div class="pa-wrap"><table class="pa">
      <thead><tr><th class="pa-h0" colspan="4">CREW DUTY ROSTER</th>
      <th colspan="30" class="pa-mo">NOVEMBER</th></tr>
      <tr>${staff.replaceAll('td','th')}${dates}</tr></thead><tbody>${row.repeat(60)}</tbody>
      </table></div></div>`);
    for (const height of [32, 52]) {
      const result = await page.evaluate(async h => {
        const wrap = document.querySelector('.pa-wrap');
        const rect = sel => document.querySelector(sel).getBoundingClientRect();
        document.querySelector('.pa-mo').style.height = `${h}px`;
        wrap.scrollTo(200, 600);
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const day = rect('th:nth-child(14)');
        return [wrap.scrollTop, wrap.scrollLeft, rect('.pa-mo').top - rect('.pa-wrap').top,
          day.top - rect('.pa-mo').bottom, day.left - rect('td:nth-child(14)').left,
          rect('th.pa-nm2').left - rect('td.pa-nm2').left,
          document.elementFromPoint(day.left+10, day.top+10)?.closest('th')?.className];
      }, height);
      assert.ok(result[0] > 0 && result[1] > 0 && result.slice(2,6).every(n => Math.abs(n) <= 1)
        && result[6] === 'pa-d', `${engine.name()} ${JSON.stringify(result)}`);
    }
    console.log(`${engine.name()}: roster dates stay visible and aligned`);
  } finally {
    await browser.close();
  }
}
