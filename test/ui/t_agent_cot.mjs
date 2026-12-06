// §agentCotIndependent · real portal UI, mocked API only; no production records.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const server = createServer(async (req, res) => {
  try {
    const path = new URL(req.url, 'http://localhost').pathname;
    const file = path === '/' ? 'index.html' : path.slice(1);
    if (!['index.html', 'agent.js', 'agent.css', 'voucher.js', 'booking-tools.js'].includes(file)) { res.writeHead(404).end(); return; }
    res.setHeader('Content-Type', file.endsWith('.js') ? 'application/javascript' : file.endsWith('.css') ? 'text/css' : 'text/html');
    res.end(await readFile(new URL('../../agent/' + file, import.meta.url)));
  } catch { res.writeHead(500).end(); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const browser = await chromium.launch({ headless: true, channel: 'chrome' });
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => { sessionStorage.setItem('la_agent_token', 'test'); localStorage.setItem('la_agent_lang', 'en'); });
    await page.route('**/v1/**', async route => {
      const url = new URL(route.request().url());
      let data = {};
      if (url.pathname.endsWith('/me')) data = { agent: { name: 'Test Agent' }, user: { name: 'Tester' } };
      else if (url.pathname.endsWith('/routes')) data = { routes: [{ id: 'r1', name: 'Test Trip', pier: 'panwa', times: [] }] };
      else if (url.pathname.endsWith('/pickup-areas')) data = { areas: [] };
      else if (url.pathname.endsWith('/availability')) {
        const days = [];
        for (let d = new Date(url.searchParams.get('from') + 'T00:00:00Z'); d.toISOString().slice(0, 10) <= url.searchParams.get('to'); d.setUTCDate(d.getUTCDate() + 1)) {
          days.push({ service_date: d.toISOString().slice(0, 10), bookable: true, seats: 20, more: false });
        }
        data = { days };
      } else if (url.pathname.endsWith('/quote')) data = { total: 2400, seat: 2400, warnings: [] };
      await route.fulfill({ json: data });
    });
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await page.locator('.lang button[data-lang="en"]:visible').click();
    await page.locator('#routes .route').first().click();
    await page.locator('.pickable.open').first().click();
    await page.locator('[data-mode="self"]').click();
    await page.locator('#f-lead').fill('Test Guest');
    await page.locator('#f-nat').fill('Sweden');
    await page.locator('#g-en').check();
    await page.locator('[data-t="cot_on"]').click();
    for (const amount of [1200, 2400, 7400]) {
      await page.locator('#cot-amt').fill(String(amount));
      await page.waitForFunction(() => !document.querySelector('#submit')?.disabled);
      assert.match(await page.locator('#summary').innerText(), /confirmed by staff after collection/);
      assert.ok(!(await page.locator('#summary').innerText()).includes('cannot be more'));
    }
    await page.locator('#cot-amt').fill('-1');
    assert.equal(await page.locator('#submit').isDisabled(), true);
    await page.locator('.lang button[data-lang="th"]:visible').click();
    assert.match(await page.locator('.cot-help').innerText(), /สามารถสูงกว่าได้/);
    assert.deepEqual(errors, []);
    await page.close();
    console.log(`PASS portal COT UI at ${width}px`);
  }
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
