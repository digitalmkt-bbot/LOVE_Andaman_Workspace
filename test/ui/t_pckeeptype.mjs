// t_pckeeptype · §pcKeepType (2026-11-30) · staff: "พิมพ์ๆ แล้วมันก็ขึ้นเซฟวิ่งแล้วก็เด้งๆ" on เงินสดย่อย.
// Real seeded operation-backend (OPS_BACKEND_DIR), answers slowed by DELAY ms.
//   WHAT=ledger : new line + Enter, then type the next line straight away → kept, focused, first line saved
//   WHAT=lt     : long-tail cell, Tab, type the next cell during Saving → kept, focused, both saved
//   FAILPOST=1  : the line is refused → its text is in the error, the next line's typing is kept
import { serve } from './_harness.mjs';
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const OPS_DIR = process.env.OPS_BACKEND_DIR || '/home/user/ob';
const PROD = /https:\/\/operationbackend-production\.up\.railway\.app/;
const DELAY = +(process.env.DELAY || 600);   // server answer delay, ms (production ~0.3-1 s)
const backend = spawn(process.execPath, ['--import', 'tsx', path.join(HERE, '../helpers/ops-backend-local.mjs')], { cwd: OPS_DIR, stdio: ['ignore', 'pipe', 'pipe'] });
let log = '';
const opsPort = await new Promise((ok, bad) => { const t = setTimeout(() => bad(new Error('no backend\n' + log)), 60000);
  backend.stdout.on('data', (b) => { log += b; const m = /OPS_LISTENING (\d+)/.exec(log); if (m) { clearTimeout(t); ok(+m[1]); } }); backend.stderr.on('data', (b) => { log += b; }); });
const OPS = `http://127.0.0.1:${opsPort}`;
const token = (await (await fetch(OPS + '/v1/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username: 'tester', password: 'pw' }) })).json()).access_token;
const raw = async (p, init = {}) => { const r = await fetch(OPS + p, { ...init, headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' } }); const t = await r.text(); return { status: r.status, body: t ? JSON.parse(t) : null }; };
const seed = async (m, p, b) => { const r = await raw(p, { method: m, body: b ? JSON.stringify(b) : undefined }); if (r.status >= 300) throw new Error(m + ' ' + p + ' ' + JSON.stringify(r.body)); return r.body; };
const bkk = (n = 0) => { const d = new Date(Date.now() + 7 * 3600000); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const T0 = bkk(0);
for (const [b, r] of [['b1', 'r4'], ['b6', 'r5'], ['b7', 'r4']]) await seed('POST', '/operations/deployments', { boat_id: b, route_id: r, service_date: T0, capacity: 40, deploy_anyway: true });
for (let i = 0; i < 25; i++) await seed('POST', `/v1/pier-cash/tublamu/days/${T0}/rows`, { kind: 'out', description: 'seed row ' + i, amount: 100 + i, time: '08:' + String(10 + i).padStart(2, '0') });
const { srv, port } = await serve();
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 800 } });
await ctx.addInitScript((t) => { try { sessionStorage.setItem('la_ops_token', t); } catch (_) {} }, token);
const calls = [];
await ctx.route(PROD, async (route) => {
  const req = route.request(), u = new URL(req.url()); const hd = req.headers(), fwd = {};
  for (const k of ['authorization', 'content-type', 'if-match']) if (hd[k]) fwd[k] = hd[k];
  calls.push(req.method() + ' ' + u.pathname);
  if (process.env.FAILPOST && req.method() === 'POST' && /\/rows$/.test(u.pathname)) { await new Promise((ok) => setTimeout(ok, DELAY)); return route.fulfill({ status: 400, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ statusCode: 400, message: 'test refusal' }) }); }
  const r = await fetch(OPS + u.pathname + u.search, { method: req.method(), headers: fwd, body: ['GET', 'HEAD'].includes(req.method()) ? undefined : (req.postData() || undefined) });
  const buf = r.status === 204 ? Buffer.alloc(0) : Buffer.from(await r.arrayBuffer());
  if (/pier-cash|pier-office/.test(u.pathname)) await new Promise((ok) => setTimeout(ok, DELAY));
  await route.fulfill({ status: r.status, headers: { 'content-type': r.headers.get('content-type') || 'application/json' }, body: buf });
});
const page = await ctx.newPage();
const errors = []; page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
page.on('dialog', (d) => d.accept());
await page.goto(`http://127.0.0.1:${port}/allotment_v2.html#/booking`);
await page.waitForFunction(() => window.laOps && window.laOps.state.loaded, null, { timeout: 30000 });
await page.waitForTimeout(1500);
await page.evaluate((d) => { window._pcPier = 'tublamu'; window._pcDate = d; window._pcYM = d.slice(0, 7); window._pcTab = 0; nav({ dataset: { view: 'pop-tublamu' }, classList: { add() {} } }); }, T0);
await page.waitForTimeout(6000);
await page.evaluate(() => { window.__draws = 0; const h = document.getElementById('pc-host-tublamu'); new MutationObserver(() => window.__draws++).observe(h, { childList: true }); });
const st = () => page.evaluate(() => ({ draws: window.__draws, focus: document.activeElement && (document.activeElement.id || document.activeElement.className), val: document.activeElement && document.activeElement.value, y: Math.round(window.scrollY), saving: !!document.getElementById('laops-saving') }));
console.log('rows on screen', await page.evaluate(() => document.querySelectorAll('#pc-host-tublamu .pc2-lr').length));
const what = process.env.WHAT || 'ledger';
if (what === 'ledger') {
  await page.evaluate(() => window.scrollTo(0, 400));
  await page.evaluate(() => pc2EdNew('out'));
  await page.waitForTimeout(300);
  console.log('editor open', JSON.stringify(await st()));
  await page.keyboard.type('น้ำแข็ง 6 ถุง', { delay: 40 });
  await page.keyboard.press('Enter');
  await page.keyboard.type('120', { delay: 40 });
  await page.keyboard.press('Enter');
  console.log('after Enter', JSON.stringify(await st()));
  await page.keyboard.type('ค่าเรือหางยาว', { delay: 60 });
  console.log('typing next row', JSON.stringify(await st()));
  for (let i = 0; i < 8; i++) { await page.waitForTimeout(500); console.log(' t+' + (i + 1) * 0.5 + 's', JSON.stringify(await st())); }
  console.log('toast', await page.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => /not saved/.test(e.textContent) && e.children.length < 3).map((e) => e.textContent.slice(0, 120)).slice(-1)));
  console.log('editor state', await page.evaluate(() => JSON.stringify(window._pc2Ed)));
} else {
  const tab = what === 'lt' ? 1 : 2;
  await page.evaluate((t) => pcTab(t), tab); await page.waitForTimeout(4000);
  await page.evaluate(() => { window.__draws = 0; });
  const inputs = await page.$$('#pc-host-tublamu input.pc2-in');
  console.log('cells', inputs.length);
  await inputs[0].click(); await page.keyboard.type('2', { delay: 50 }); await page.keyboard.press('Tab');
  await page.keyboard.type('1500', { delay: 80 });
  console.log('after tab+type', JSON.stringify(await st()));
  for (let i = 0; i < 8; i++) { await page.waitForTimeout(500); console.log(' t+' + (i + 1) * 0.5 + 's', JSON.stringify(await st())); }
}
const last = await st();
await page.mouse.click(5, 5); await page.waitForTimeout(2500);
const day = (await raw(`/v1/pier-cash/tublamu/days/${T0}`)).body;
console.log('server rows', (day.rows || []).filter((r) => !/^seed/.test(r.description || '')).map((r) => (r.description || '') + ' ' + r.amount));
const lt = (await raw(`/v1/pier-cash/tublamu/months/${T0.slice(0, 7)}/longtail`)).body;
console.log('server lt cells', JSON.stringify((lt.days || []).filter((d) => d.date === T0).flatMap((d) => d.boats.filter((b) => b.cell).map((b) => [b.boat_id, b.cell.join_boats, b.cell.charter_boats, b.cell.amount]))));
const pc = calls.filter((c) => /pier/.test(c));
console.log('calls', pc.length, pc.slice(-24));
console.log('errors', errors.slice(0, 3));
const fin = await page.evaluate(() => window._pc2Ed && window._pc2Ed.txt);
const okAll = !errors.length && (what === 'ledger' ? last.focus === 'pc2-ed-txt' : (/pc2-in/.test(last.focus || '') && last.val === '1500')) && (what === 'ledger' ? (fin === 'ค่าเรือหางยาว' && (process.env.FAILPOST ? !day.rows.some((r) => /น้ำแข็ง/.test(r.description || '')) : day.rows.some((r) => r.description === 'น้ำแข็ง 6 ถุง' && +r.amount === 120)))
  : JSON.stringify((lt.days || []).filter((d) => d.date === T0).flatMap((d) => d.boats.filter((b) => b.cell).map((b) => [b.boat_id, b.cell.join_boats, b.cell.charter_boats]))) === '[["b1",2,1500]]');
console.log(okAll ? '\n  all passed' : '\n  FAILED'); if (!okAll) { backend.kill(); srv.close(); await browser.close(); process.exit(1); }
backend.kill(); srv.close(); await browser.close(); process.exit(0);
