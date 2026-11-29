// t_vbtype_more · partner van bill (ops mode), the other typed cells of the sheet against a slow stand-in server:
//   codes · the rate per code (เรต / คัน), two codes keyed one after the other
//   per   · the sale per person of the pier, then a row rate at once
//   extra · add an extra line (รถนอก), key note, vans, rate, extra, deduction in a row
//   edit  · ✎ แก้ไข, retype two rates, click ✓ บันทึก with the last cell still open
//   cancel· ✎ แก้ไข, retype a rate, ยกเลิก puts the old one back
//   node test/ui/t_vbtype_more.mjs        SCEN=<one of the above, default all>  LAG=<ms>  KEYDELAY=<ms>
import { serve } from './_harness.mjs';
import { chromium } from 'playwright';

const LAG = +process.env.LAG || 600, KD = +process.env.KEYDELAY || 120;
const PROD = /https:\/\/operationbackend-production\.up\.railway\.app/;
const P = 'P1', M = '2026-11', PER = 3;
const ROWS = [['2026-11-21~r1~v1', 'SL'], ['2026-11-22~r2~v1', 'PP'], ['2026-11-23~r1~v1', 'SL'], ['2026-11-24~r2~v1', 'PP']];
let store, patches, nextId;
const reset = () => { store = { row_overrides: {}, route_rates: {}, extra_lines: [], per_pax: 0, per_pax_by_pier: {}, rate: 0 }; patches = []; nextId = 1; };
function view(pier){
  const rows = ROWS.map(([k, code]) => { const o = store.row_overrides[k] || {}; const rate = o.rate != null ? o.rate : (+store.route_rates[code] || 0), ex = o.ex || 0, cut = o.cut || 0;
    return { key: k, date: k.slice(0, 10), code, route_id: k.split('~')[1], van_id: 'v1', pax: 5, ad: 5, rate, ex, cut, bill: rate + ex - cut, per_pax: 0, sale: 0, pl: 0,
      override: { rate: o.rate ?? null, ex: o.ex ?? null, cut: o.cut ?? null, per: o.per ?? null } }; });
  const extras = store.extra_lines.map((x) => ({ ...x, bill: (x.vans || 0) * (x.rate || 0) + (x.ex || 0) - (x.cut || 0), sale: 0 }));
  const v = { partner: P, month: M, period: PER, state: 'draft', from: '2026-11-21', to: '2026-11-30', rows, by_pier: [{ pier: 'panwa', trips: 4 }],
    codes: [{ code: 'SL', rows: 2 }, { code: 'PP', rows: 2 }], totals: { bill: rows.reduce((s, r) => s + r.bill, 0) }, vans: [{ id: 'v1', name: 'Van One' }],
    ...JSON.parse(JSON.stringify(store)), extra_lines: extras };
  if (pier) v.pier = pier;
  return v;
}
const overview = () => ({ month: M, period: PER, partners: [{ partner: P }], idle_partners: [], piers: [{ pier: 'panwa', partners: [{ partner: P }] }], tabs: [{ pier: 'panwa' }], totals: {} });

const { srv, port } = await serve();
const browser = await chromium.launch();
let bad = 0;
const say = (good, m) => { if (!good) bad++; console.log((good ? '  ✓ ' : '  ✗ ') + m); };

async function fresh(){
  reset();
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
  await ctx.addInitScript(() => { try { sessionStorage.setItem('la_ops_token', 'tok'); } catch (_) {} window.confirm = () => true; });
  await ctx.route(PROD, async (route) => {
    const req = route.request(), u = new URL(req.url()), p = u.pathname, m = req.method();
    let body = {};
    if (p === '/v1/van-bills') body = overview();
    else if (p.startsWith('/v1/van-bills/')) {
      if (m === 'PATCH') { const b = JSON.parse(req.postData() || '{}'); patches.push(b); const c = JSON.parse(JSON.stringify(b)); delete c.mark_seen;
        if (c.extra_lines) c.extra_lines.forEach((x) => { if (!x.id) x.id = 'e' + (nextId++); });
        Object.assign(store, c); }
      body = view(m === 'GET' ? u.searchParams.get('pier') : null);
    } else if (p === '/v1/me' || p === '/v1/login') body = { username: 'tester', role: 'admin', permissions: ['*'] };
    if (p.startsWith('/v1/van-bills')) await new Promise((r) => setTimeout(r, LAG));
    await route.fulfill({ status: 200, headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*' }, body: JSON.stringify(body) });
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  page.on('dialog', (d) => d.accept());
  if (process.env.DBG) page.on('console', (m) => { if (m.text().startsWith('DBG')) console.log('   ', m.text()); });
  await page.goto(`http://127.0.0.1:${port}/allotment_v2.html`);
  await page.waitForFunction(() => typeof window.nav === 'function' && window.laOpsVanBills, null, { timeout: 30000 });
  await page.waitForTimeout(1200);
  // the stand-in answers {} to every other screen's read, whose red toasts would cover the sheet's buttons
  await page.addStyleTag({ content: '#la-savetoast-wrap{display:none!important}' });
  await page.evaluate((a) => { _vb.ym = a.M; _vb.per = a.PER; _vb.mode = 'one'; _vb.sup = a.P; _vb.pier = 'panwa'; _vb.van = ''; _vb.edit = 0; _vb.open = {};
    const el = document.querySelector('.nav-item[data-view="vanbill"]') || { dataset: { view: 'vanbill' }, classList: { add(){}, remove(){} } }; nav(el); }, { M, PER, P });
  await page.waitForSelector(`#vanbill-host input[data-vbk="${ROWS[0][0]}|rate"]`, { timeout: 20000 });
  await page.waitForTimeout(600);
  return { ctx, page, errors };
}
const settle = (page) => page.waitForTimeout(LAG * 10 + 1500);
const S = (k) => `#vanbill-host input[data-vbk="${k}"]`;
async function keyIn(page, k, val, next){
  await page.click(S(k));
  await page.keyboard.press('Control+A');
  await page.keyboard.type(String(val), { delay: KD });
  if (next === 'tab') await page.keyboard.press('Tab');
  await page.waitForTimeout(120);
}
const onScreen = (page, k) => page.evaluate((s) => { const e = document.querySelector(s); return e ? e.value : '(locked)'; }, S(k));

const SC = {
  async codes(page){
    await keyIn(page, '@rate:SL', 1500); await keyIn(page, '@rate:PP', 2200, 'tab'); await settle(page);
    say(store.route_rates.SL === 1500 && store.route_rates.PP === 2200, 'codes · two code rates keyed in a row: ' + JSON.stringify(store.route_rates));
  },
  async per(page){
    await keyIn(page, '@per:panwa', 350); await keyIn(page, ROWS[0][0] + '|rate', 1500, 'tab'); await settle(page);
    say(store.per_pax_by_pier.panwa === 350 && (store.row_overrides[ROWS[0][0]] || {}).rate === 1500, 'per · sale per person then a row rate: ' + JSON.stringify({ per: store.per_pax_by_pier, row: store.row_overrides[ROWS[0][0]] }));
  },
  async extra(page){
    await page.evaluate(() => laOpsVanBills.addExtra ? laOpsVanBills.addExtra() : vbAddExtra());
    await page.waitForSelector('#vanbill-host input[data-vbk="xe1|rate"]', { timeout: 15000 });
    await page.waitForTimeout(200);
    await keyIn(page, 'xe1|note', 'Van Kata'); await keyIn(page, 'xe1|vans', 2); await keyIn(page, 'xe1|rate', 1300); await keyIn(page, 'xe1|ex', 100); await keyIn(page, 'xe1|cut', 40, 'tab');
    await settle(page);
    const x = store.extra_lines[0] || {};
    say(x.note === 'Van Kata' && x.vans === 2 && x.rate === 1300 && x.ex === 100 && x.cut === 40, 'extra · note, vans, rate, extra, deduction of a new line keyed in a row: ' + JSON.stringify(x));
  },
  async edit(page){
    await keyIn(page, ROWS[0][0] + '|rate', 1500, 'tab'); await keyIn(page, ROWS[1][0] + '|rate', 1600, 'tab'); await settle(page);
    await page.evaluate(() => vbEdit()); await page.waitForTimeout(LAG * 3);
    await keyIn(page, ROWS[0][0] + '|rate', 1550); await keyIn(page, ROWS[1][0] + '|rate', 1650);
    const btn = await page.$('#vanbill-host [onclick="vbSave()"]');
    if (!btn) { say(false, 'edit · no ✓ บันทึก button in edit mode'); return; }
    if (process.env.DBG) await page.evaluate(() => { const o = window.vbSave; window.vbSave = function(){ console.log('DBG vbSave'); return o.apply(this, arguments); };
      const h = document.getElementById('vanbill-host'); new MutationObserver(() => console.log('DBG paint pd=' + window._vbPD + ' t=' + Math.round(performance.now()))).observe(h, { childList: true });
      ['pointerdown','pointerup','click'].forEach((t) => document.addEventListener(t, (e) => console.log('DBG ' + t + ' ' + e.target.tagName + '.' + e.target.className + ' ' + ((e.target.closest && e.target.closest('[onclick]')) || {}).outerHTML?.slice(0,120) + ' xy=' + e.clientX + ',' + e.clientY + ' t=' + Math.round(performance.now())), true)); });
    // the button must be the element under the pointer (a sticky bar can cover it near the top of the window)
    await page.evaluate(() => { const b = document.querySelector('#vanbill-host [onclick="vbSave()"]'); b.scrollIntoView({ block: 'center' }); });
    await page.waitForTimeout(100);
    const bb = await btn.boundingBox(); if (process.env.DBG) console.log('    DBG box', JSON.stringify(bb), await page.evaluate((b) => { let e = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2), out = []; for (let i = 0; e && i < 5; i++, e = e.parentElement) out.push(e.tagName + '#' + e.id + '.' + String(e.className).slice(0, 40) + ' z=' + getComputedStyle(e).zIndex + ' pos=' + getComputedStyle(e).position); return out.join(' < ') + ' TEXT=' + (document.getElementById('la-savetoast-wrap') || {}).textContent; }, bb));
    await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await page.mouse.down(); await page.waitForTimeout(90); await page.mouse.up();
    await settle(page);
    const r0 = (store.row_overrides[ROWS[0][0]] || {}).rate, r1 = (store.row_overrides[ROWS[1][0]] || {}).rate;
    const st = await page.evaluate(() => _vb.edit);
    say(r0 === 1550 && r1 === 1650 && !st && patches.some((p) => p.mark_seen), 'edit · retyped two rates, clicked ✓ บันทึก with the last cell open: ' + JSON.stringify({ r0, r1, edit: st, saved: patches.some((p) => p.mark_seen) }));
  },
  async cancel(page){
    await keyIn(page, ROWS[0][0] + '|rate', 1500, 'tab'); await settle(page);
    await page.evaluate(() => vbEdit()); await page.waitForTimeout(LAG * 3);
    await keyIn(page, ROWS[0][0] + '|rate', 9999, 'tab'); await settle(page);
    await page.evaluate(() => vbCancel()); await settle(page);
    const r0 = (store.row_overrides[ROWS[0][0]] || {}).rate, scr = await page.evaluate((k) => { const e = document.querySelector(`#vanbill-host [data-vbk="${k}"]`) || [...document.querySelectorAll('#vanbill-host [data-c="rate"][data-r="0"]')][0]; return e ? (e.value || e.textContent) : null; }, ROWS[0][0] + '|rate');
    say(r0 === 1500 && /1,?500/.test(String(scr)), 'cancel · ยกเลิก puts back 1500 after 9999 was typed: ' + JSON.stringify({ r0, screen: scr }));
  },
};
const pick = process.env.SCEN ? process.env.SCEN.split(',') : Object.keys(SC);
for (const name of pick) {
  const { ctx, page, errors } = await fresh();
  try { await SC[name](page); } catch (e) { say(false, name + ' · threw ' + String(e).slice(0, 200)); }
  if (errors.length) say(false, name + ' · page errors ' + JSON.stringify(errors.slice(0, 3)));
  await ctx.close();
}
await browser.close(); srv.close();
process.exit(bad ? 1 : 0);
