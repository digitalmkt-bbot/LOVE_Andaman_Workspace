// t_vbtype_ops · partner van bill (วางบิลรถร่วม, ops mode): a figure typed in one cell must stay when the next cell is typed in,
// with the server slow to answer (owner 2026-11-29: "กรอกข้อมูลค่ารถตู้ไม่ได้เลย พอกรอกแล้วเด้ง พอเลื่อนไปใส่ช่องถัดไป ช่องที่กรอกแล้วข้อมูลก็หาย").
// The backend is a stateful stand-in served through page.route with LAG ms on every answer; typing goes through the real keyboard.
//   node test/ui/t_vbtype_ops.mjs            MODE=tab|enter|click  LAG=<ms per answer>  KEYDELAY=<ms per key>
// Before the fix (2026-11-29): enter LAG=300 KEYDELAY=250 gave [1500,0,17,0] for [1500,1600,1700,1800].
import { serve } from './_harness.mjs';
import { chromium } from 'playwright';

const LAG = +process.env.LAG || 700;
const PROD = /https:\/\/operationbackend-production\.up\.railway\.app/;
const P = 'P1', M = '2026-11', PER = 3;
const KEYS = ['2026-11-21~r1~v1', '2026-11-22~r1~v1', '2026-11-23~r1~v1', '2026-11-24~r1~v1'];
const store = { row_overrides: {}, route_rates: {}, extra_lines: [], per_pax: 0, per_pax_by_pier: {}, rate: 0 };
const patches = [];
function view(pier){
  const rows = KEYS.map((k) => { const o = store.row_overrides[k] || {}; const rate = o.rate != null ? o.rate : 0, ex = o.ex || 0, cut = o.cut || 0;
    return { key: k, date: k.slice(0, 10), code: 'SL', route_id: 'r1', van_id: 'v1', pax: 5, ad: 5, rate, ex, cut, bill: rate + ex - cut, per_pax: 0, sale: 0, pl: -(rate + ex - cut), override: { rate: o.rate ?? null, ex: o.ex ?? null, cut: o.cut ?? null, per: o.per ?? null } }; });
  const v = { partner: P, month: M, period: PER, state: 'draft', from: '2026-11-21', to: '2026-11-30', rows, by_pier: [{ pier: 'panwa', trips: 4 }], totals: { bill: rows.reduce((s, r) => s + r.bill, 0) },
    vans: [{ id: 'v1', name: 'Van One' }], ...JSON.parse(JSON.stringify(store)) };
  if (pier) v.pier = pier;
  return v;
}
const overview = () => ({ month: M, period: PER, partners: [{ partner: P }], idle_partners: [], piers: [{ pier: 'panwa', partners: [{ partner: P }] }], tabs: [{ pier: 'panwa' }], totals: {} });

const { srv, port } = await serve();
const browser = await chromium.launch();   // headless Chromium (no channel: runs in CI and the cloud box too)
const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
await ctx.addInitScript(() => { try { sessionStorage.setItem('la_ops_token', 'tok'); } catch (_) {} });
await ctx.route(PROD, async (route) => {
  const req = route.request(), u = new URL(req.url()), p = u.pathname, m = req.method();
  let body = {};
  if (p === '/v1/van-bills') body = overview();
  else if (p.startsWith('/v1/van-bills/')) {
    if (m === 'PATCH') { const b = JSON.parse(req.postData() || '{}'); patches.push(b); Object.assign(store, JSON.parse(JSON.stringify(b))); delete store.mark_seen; }
    body = view(m === 'GET' ? u.searchParams.get('pier') : null);
  } else if (p === '/v1/me' || p === '/v1/login') body = { username: 'tester', role: 'admin', permissions: ['*'] };
  if (p.startsWith('/v1/van-bills')) await new Promise((r) => setTimeout(r, LAG));
  await route.fulfill({ status: 200, headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*' }, body: JSON.stringify(body) });
});
const page = await ctx.newPage();
if (process.env.DBG) page.on('console', (m) => { if (m.text().startsWith('DBG')) console.log('   ', m.text()); });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
await page.goto(`http://127.0.0.1:${port}/allotment_v2.html`);
await page.waitForFunction(() => typeof window.nav === 'function' && window.laOpsVanBills, null, { timeout: 30000 });
await page.waitForTimeout(1500);
await page.evaluate((a) => { _vb.ym = a.M; _vb.per = a.PER; _vb.mode = 'one'; _vb.sup = a.P; _vb.pier = 'panwa'; _vb.van = ''; _vb.edit = 0; _vb.open = {};
  const el = document.querySelector('.nav-item[data-view="vanbill"]') || { dataset: { view: 'vanbill' }, classList: { add(){}, remove(){} } }; nav(el); }, { M, PER, P });
await page.waitForSelector(`#vanbill-host input[data-vbk="${KEYS[0]}|rate"]`, { timeout: 20000 });
await page.waitForTimeout(800);

// a person keying the figures one cell after the other without waiting for the screen: Tab across a row, Enter down a column, a click
const MODE = process.env.MODE || 'tab';
const cells = MODE === 'tab' ? [[0, 'rate', 1500], [0, 'ex', 200], [0, 'cut', 50]]
  : [[0, 'rate', 1500], [1, 'rate', 1600], [2, 'rate', 1700], [3, 'rate', 1800]];
const sel = (c) => `#vanbill-host input[data-vbk="${KEYS[c[0]]}|${c[1]}"]`;
if (process.env.DBG) await page.evaluate(() => { const o = laOpsVanBills.setRow; laOpsVanBills.setRow = function(k, f, v){ console.log('DBG setRow ' + k.slice(8,10) + ' ' + f + ' ' + v + ' focus=' + (document.activeElement && document.activeElement.getAttribute('data-vbk'))); return o.apply(this, arguments); }; });
await page.click(sel(cells[0]));
for (let i = 0; i < cells.length; i++) {
  await page.keyboard.type(String(cells[i][2]), { delay: +process.env.KEYDELAY || 90 });
  if (MODE === 'click' && cells[i + 1]) { await page.click(sel(cells[i + 1])).catch(() => {}); }
  else if (MODE === 'enter') await page.keyboard.press('Enter');
  else await page.keyboard.press('Tab');
  await page.waitForTimeout(+process.env.GAP || 150);
}
await page.keyboard.press('Tab');
await page.waitForTimeout(LAG * 10 + 2000);
const got = cells.map((c) => (store.row_overrides[KEYS[c[0]]] || {})[c[1]] ?? null);
const want = cells.map((c) => c[2]);
const onScreen = await page.evaluate((ss) => ss.map((s) => { const e = document.querySelector(s); return e ? e.value : '(locked)'; }), cells.map(sel));
const okAll = got.every((x, i) => x === want[i]);
console.log((okAll ? '  ✓ ' : '  ✗ ') + MODE + ' · every typed figure is saved: want ' + JSON.stringify(want) + ' got ' + JSON.stringify(got) + ' · screen ' + JSON.stringify(onScreen) + ' · patches ' + patches.length);
if (errors.length) console.log('  page errors:', errors.slice(0, 5));
await browser.close(); srv.close();
process.exit(okAll ? 0 : 1);
