// t_vbkeepx · partner van bill (วางบิลรถร่วม, ops mode), staff 2026-12-02: "ช้า และเด้ง".
//   1 §vbKeepX     the sheet scrolled sideways (its own box, .vbx-xlw) stays where it was after a cell is saved
//   2 §vbNoWaitOv  the sheet draws after its own read, not after the slow overview of every owner (OVLAG)
//   3 §vbStaleKeep another person's save elsewhere (laOps.changed) does not put "Loading van bills…" over the sheet
//   node test/ui/t_vbkeepx.mjs     LAG=<ms per bill answer>  OVLAG=<ms per overview answer>  PW_CHROME=<chromium path, optional>
// Before the fix: scrollLeft 600 → 0 after each save; the save showed after LAG*3+OVLAG; a change elsewhere showed the loading screen.
import { serve } from './_harness.mjs';
import { chromium } from 'playwright';

const LAG = +process.env.LAG || 300, OVLAG = +process.env.OVLAG || 2500;
const PROD = /https:\/\/operationbackend-production\.up\.railway\.app/;
const P = 'P1', M = '2026-11', PER = 3;
const KEYS = ['2026-11-21~r1~v1', '2026-11-22~r1~v1', '2026-11-23~r1~v1', '2026-11-24~r1~v1'];
const store = { row_overrides: {}, route_rates: {}, extra_lines: [], per_pax: 0, per_pax_by_pier: {}, rate: 0 };
let ovReads = 0;
function view(pier){
  const rows = KEYS.map((k) => { const o = store.row_overrides[k] || {}; const rate = o.rate != null ? o.rate : 0, ex = o.ex || 0, cut = o.cut || 0;
    return { key: k, date: k.slice(0, 10), code: 'SL', route_id: 'r1', van_id: 'v1', pax: 5, ad: 5, rate, ex, cut, bill: rate + ex - cut, per_pax: o.per || 0, sale: 0, pl: -(rate + ex - cut), override: { rate: o.rate ?? null, ex: o.ex ?? null, cut: o.cut ?? null, per: o.per ?? null } }; });
  const v = { partner: P, month: M, period: PER, state: 'draft', from: '2026-11-21', to: '2026-11-30', rows, by_pier: [{ pier: 'panwa', trips: 4 }], totals: { bill: rows.reduce((s, r) => s + r.bill, 0) },
    vans: [{ id: 'v1', name: 'Van One' }], ...JSON.parse(JSON.stringify(store)) };
  if (pier) v.pier = pier;
  return v;
}
const overview = () => ({ month: M, period: PER, partners: [{ partner: P, bill: view().totals.bill }], idle_partners: [], piers: [{ pier: 'panwa', partners: [{ partner: P, bill: view().totals.bill }] }], tabs: [{ pier: 'panwa' }], totals: { bill: view().totals.bill } });

const { srv, port } = await serve();
const browser = await chromium.launch(process.env.PW_CHROME ? { executablePath: process.env.PW_CHROME } : {});
const ctx = await browser.newContext({ viewport: { width: 1100, height: 800 } });   // narrow: the sheet scrolls sideways
await ctx.addInitScript(() => { try { sessionStorage.setItem('la_ops_token', 'tok'); } catch (_) {} });
await ctx.route(PROD, async (route) => {
  const req = route.request(), u = new URL(req.url()), p = u.pathname, m = req.method();
  let body = {}, lag = 0;
  if (p === '/v1/van-bills') { ovReads++; lag = OVLAG; body = overview(); }
  else if (p.startsWith('/v1/van-bills/')) {
    lag = LAG;
    if (m === 'PATCH') { const b = JSON.parse(req.postData() || '{}'); Object.assign(store, JSON.parse(JSON.stringify(b))); delete store.mark_seen; }
    body = view(m === 'GET' ? u.searchParams.get('pier') : null);
  } else if (p === '/v1/me' || p === '/v1/login') body = { username: 'tester', role: 'admin', permissions: ['*'] };
  if (lag) await new Promise((r) => setTimeout(r, lag));
  if (p === '/v1/van-bills') body = overview();   // the figures as they are when it answers
  await route.fulfill({ status: 200, headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*' }, body: JSON.stringify(body) });
});
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
await page.goto(`http://127.0.0.1:${port}/allotment_v2.html`);
await page.waitForFunction(() => typeof window.nav === 'function' && window.laOpsVanBills, null, { timeout: 30000 });
await page.waitForTimeout(1500);
await page.evaluate((a) => { _vb.ym = a.M; _vb.per = a.PER; _vb.mode = 'one'; _vb.sup = a.P; _vb.pier = 'panwa'; _vb.van = ''; _vb.edit = 0; _vb.open = {};
  const el = document.querySelector('.nav-item[data-view="vanbill"]') || { dataset: { view: 'vanbill' }, classList: { add(){}, remove(){} } }; nav(el); }, { M, PER, P });
const cell = (i, f) => `#vanbill-host input[data-vbk="${KEYS[i]}|${f}"]`;
await page.waitForSelector(cell(0, 'rate'), { timeout: 20000 });
await page.waitForTimeout(OVLAG + 500);
let fails = 0;
const say = (ok, msg) => { if (!ok) fails++; console.log((ok ? '  ✓ ' : '  ✗ ') + msg); };
// watch for the loading screen and count the draws of the sheet
await page.evaluate(() => { window.__loading = 0; window.__draws = []; const h = document.getElementById('vanbill-host');
  new MutationObserver(() => { if (/Loading van bills/.test(h.textContent)) window.__loading++; window.__draws.push(Date.now()); }).observe(h, { childList: true }); });

// 1 · scroll the sheet's box to the right, type the rate of row 2 (Tab saves it), wait for the save and its redraw
const box = '#vanbill-host .vbx-xlw';
const sw = await page.evaluate((b) => { const x = document.querySelector(b); return x ? x.scrollWidth - x.clientWidth : -1; }, box);
if (sw <= 0) { console.log('  (sheet does not scroll sideways at this width: scrollable ' + sw + ')'); }
await page.evaluate((b) => { document.querySelector(b).scrollLeft = 400; }, box);
const x0 = await page.evaluate((b) => document.querySelector(b).scrollLeft, box);
await page.focus(cell(1, 'rate'));
await page.evaluate((b) => { document.querySelector(b).scrollLeft = 400; }, box);
const t0 = Date.now();
await page.keyboard.type('1600', { delay: 60 });
await page.keyboard.press('Tab');
await page.waitForFunction((s) => { const e = document.querySelector(s); return e && /1,?600/.test(e.closest('tr').textContent) && window.__draws.length > 0; }, cell(1, 'rate'), { timeout: 15000 }).catch(() => {});
const firstDraw = await page.evaluate(() => window.__draws[0] || 0);
await page.waitForTimeout(OVLAG + LAG * 4 + 800);
const x1 = await page.evaluate((b) => document.querySelector(b).scrollLeft, box);
say(sw <= 0 || (x0 > 0 && Math.abs(x1 - x0) < 2), `§vbKeepX · sideways scroll kept over the save: before ${x0} after ${x1}`);
const shownMs = firstDraw ? firstDraw - t0 : -1;
say(shownMs > 0 && shownMs < OVLAG, `§vbNoWaitOv · the saved figure is drawn ${shownMs} ms after Tab (overview takes ${OVLAG} ms)`);
const ovChips = await page.evaluate(() => document.getElementById('vanbill-host').textContent.includes('1,600'));
say(ovChips, '§vbNoWaitOv · the figures still show once the overview lands');

// 3 · someone else saves something (any change): then this person saves a cell; no loading screen in between
await page.evaluate(() => { window.__loading = 0; if (window.laOps && laOps.changed) laOps.changed({ kind: 'booking', action: 'updated', entity_id: 'x' }); });
await page.focus(cell(2, 'rate'));
await page.keyboard.type('1700', { delay: 60 });
await page.keyboard.press('Tab');
await page.waitForTimeout(OVLAG + LAG * 4 + 800);
const loading = await page.evaluate(() => window.__loading);
const v2 = (store.row_overrides[KEYS[2]] || {}).rate;
say(loading === 0 && v2 === 1700, `§vbStaleKeep · after a change elsewhere the save draws without "Loading van bills…" (loading screens ${loading}, saved ${v2})`);
const x2 = await page.evaluate((b) => document.querySelector(b).scrollLeft, box);
say(sw <= 0 || Math.abs(x2 - x0) < 2, `§vbKeepX · still kept after the second save: ${x2}`);
if (errors.length) console.log('  page errors:', errors.slice(0, 5));
await browser.close(); srv.close();
process.exit(fails ? 1 : 0);
