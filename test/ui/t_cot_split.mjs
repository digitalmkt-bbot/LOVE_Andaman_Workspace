// §cotSplit · Travel Summary 03: "บางส่วน" shows its two amount boxes in the row at once, one save sends both (real operation-backend, in-process store)
//   OPS_BACKEND_DIR=<backend checkout> node test/ui/t_cot_split.mjs       (SHOT_DIR=<dir> also saves pictures)
import { serve } from './_harness.mjs';
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OPS_DIR = process.env.OPS_BACKEND_DIR || 'D:/projects/operation-backend';
const PROD = /https:\/\/operationbackend-production\.up\.railway\.app/;

const backend = spawn(process.execPath, ['--import', 'tsx', path.join(HERE, '../helpers/ops-backend-local.mjs')], { cwd: OPS_DIR, stdio: ['ignore', 'pipe', 'pipe'] });
let backendLog = '';
const opsPort = await new Promise((ok, bad) => {
  const t = setTimeout(() => bad(new Error('backend did not start:\n' + backendLog)), 90000);
  backend.on('error', (err) => { clearTimeout(t); bad(err); });
  backend.on('exit', (code) => { if (code) { clearTimeout(t); bad(new Error(`backend exited with code ${code}:\n${backendLog}`)); } });
  backend.stdout.on('data', (b) => { backendLog += b; const m = /OPS_LISTENING (\d+)/.exec(backendLog); if (m) { clearTimeout(t); ok(+m[1]); } });
  backend.stderr.on('data', (b) => { backendLog += b; });
});
const OPS = `http://127.0.0.1:${opsPort}`;
const token = (await (await fetch(OPS + '/v1/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username: 'tester', password: 'pw' }) })).json()).access_token;
const raw = async (p, init = {}) => {
  const r = await fetch(OPS + p, { ...init, headers: { authorization: 'Bearer ' + token, ...(init.body === undefined ? {} : { 'content-type': 'application/json' }), ...(init.headers || {}) } });
  const txt = r.status === 204 ? '' : await r.text(); let body = null; try { body = txt ? JSON.parse(txt) : null; } catch (_) { body = txt; }
  return { status: r.status, body };
};
const api = async (p, init = {}) => (await raw(p, init)).body;
const send = (m, p, b) => raw(p, { method: m, body: b === undefined ? undefined : JSON.stringify(b) });
// a booking write names the version it read (If-Match)
const sendV = async (method, p, id, body) => { const v = (await api('/v1/bookings/' + id)).version; return raw(p, { method, body: JSON.stringify(body), headers: { 'if-match': '"' + v + '"' } }); };
const seedV = async (method, p, id, body) => { const r = await sendV(method, p, id, body); if (r.status >= 300) throw new Error(`seed ${method} ${p}: ${r.status} ${JSON.stringify(r.body).slice(0, 300)}`); return r.body; };
const seed = async (method, p, body) => {
  const r = await send(method, p, body);
  if (r.status >= 300) throw new Error(`seed ${method} ${p}: ${r.status} ${JSON.stringify(r.body).slice(0, 300)}`);
  return r.body;
};

const { srv, port } = await serve();
const browser = await chromium.launch({ channel: 'chrome' });
const cleanup = () => { try { backend.kill(); } catch (_) {} try { srv.close(); } catch (_) {} try { browser.close(); } catch (_) {} };
process.on('exit', cleanup);
process.on('SIGINT', () => { cleanup(); process.exit(1); });
process.on('SIGTERM', () => { cleanup(); process.exit(1); });
const ctx = await browser.newContext({ viewport: { width: 1600, height: 950 } });
await ctx.addInitScript((t) => { try { sessionStorage.setItem('la_ops_token', t); } catch (_) {} }, token);
const calls = [], refusals = [], bodies = [];
const tamper = [];       // [{ re: /path/, fn(json) }]: what the server answers on the wire is changed before the page reads it
await ctx.route(PROD, async (route) => {
  const req = route.request(), u = new URL(req.url());
  const hd = req.headers(), fwd = {};
  for (const k of ['authorization', 'content-type', 'if-match']) if (hd[k]) fwd[k] = hd[k];
  const r = await fetch(OPS + u.pathname + u.search, { method: req.method(), headers: fwd, body: ['GET', 'HEAD'].includes(req.method()) ? undefined : (req.postData() || undefined) });
  let buf = r.status === 204 ? Buffer.alloc(0) : Buffer.from(await r.arrayBuffer());
  calls.push(req.method() + ' ' + u.pathname + u.search + ' ' + r.status);
  if (req.method() !== 'GET') bodies.push({ k: req.method() + ' ' + u.pathname, status: r.status, req: req.postData() || '', body: buf.toString() });
  if (r.status >= 400) refusals.push(req.method() + ' ' + u.pathname + ' -> ' + r.status + ' ' + buf.toString().slice(0, 260));
  if (req.method() === 'GET' && r.status === 200) for (const t of tamper) if (t.re.test(u.pathname + u.search)) { try { const j = JSON.parse(buf.toString()); t.fn(j, u); buf = Buffer.from(JSON.stringify(j)); } catch (_) {} }
  await route.fulfill({ status: r.status, headers: { 'content-type': r.headers.get('content-type') || 'application/json', 'access-control-allow-origin': '*' }, body: buf });
});
const page = await ctx.newPage();
const errors = [], dialogs = [];
const NOISE = /Failed to load resource|\/allotment_v2\/assets\/|fonts\.g|XLSX is not defined/;   // XLSX comes from a CDN
page.on('pageerror', (e) => NOISE.test(String(e.message)) || errors.push('pageerror: ' + String(e.stack || e).slice(0, 300)));
page.on('console', (m) => { if (m.type() === 'error' && !NOISE.test(m.text())) errors.push('console: ' + m.text().slice(0, 300)); });
page.on('dialog', (d) => { dialogs.push(d.type() + ': ' + d.message().slice(0, 300)); d.type() === 'prompt' ? d.accept('Tester') : d.accept(); });

const fails = [];
const ok = (name, cond, got) => { console.log((cond ? '  ok   ' : '  FAIL ') + name + (cond ? '' : '  -> ' + String(JSON.stringify(got)).slice(0, 900))); if (!cond) fails.push(name); return cond; };
const settle = (ms = 700) => page.waitForTimeout(ms);
const idle = () => page.evaluate(() => window.laOps.queue(() => null));
const ev = (fn, arg) => page.evaluate(fn, arg);
const waitFor = async (fn, arg, ms = 8000) => { try { await page.waitForFunction(fn, arg, { timeout: ms }); return true; } catch (_) { return false; } };
const todo = [];
const section = (name, fn) => todo.push([name, fn]);
const callsSince = (n) => calls.slice(n);
const waitCalls = async (re, ms = 10000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (calls.some((c) => re.test(c))) return true; await new Promise((r) => setTimeout(r, 100)); } return false; };
const lastBody = (re) => { const b = bodies.filter((x) => re.test(x.k)).pop(); return b ? { status: b.status, req: b.req ? JSON.parse(b.req) : null, json: (() => { try { return JSON.parse(b.body); } catch (_) { return null; } })() } : null; };
const goView = (v) => ev((v) => { const el = document.querySelector('.nav-item[data-view="' + v + '"]'); nav(el || { dataset: { view: v }, classList: { add() {} } }); }, v);
const DAY = '2026-11-10';
const SHOT = process.env.SHOT_DIR || '';
await seed('POST', '/operations/deployments', { boat_id: 'b6', route_id: 'r5', service_date: DAY, capacity: 40, deploy_anyway: true });
const mk = async (id, lead, cot, note = '') => {
  const r = await send('POST', '/v1/bookings', { external_id: id, intent: 'confirm', guides: { english: true }, agentId: 'a01', leadPax: lead, leadNationality: 'DE', leadPhone: '+49 1', voucherRef: id,
    pickupSelf: false, hotelName: 'Test Hotel', pickupZone: 'PK', cash_on_tour_amount: cot, cash_on_tour_handling: 'deduct', cash_on_tour_note: note, trips: [{ routeId: 'r5', date: DAY, pax: { ad_fr: 2 }, zone: 'PK' }] });
  if (r.status !== 201) { console.log('seed failed', r.status, JSON.stringify(r.body).slice(0, 400)); process.exit(2); }
  return r.body.id;
};
const A = await mk('CS-0111', 'SAMPLE GUEST A', 5000, 'OF4000/KB 1000');
const B = await mk('CS-0112', 'SAMPLE GUEST B', 13000);
const decOf = async (id) => (await api(`/v1/bookings/${id}/after-trip`)).cot_decisions[0] || null;

await page.goto(`http://127.0.0.1:${port}/allotment_v2.html#/booking`);
await page.waitForFunction(() => window.laOps && window.laOps.state.loaded, null, { timeout: 30000 });
await settle(1200);
await ev((d) => { _tsDate = d; _tsPier = ''; _tsRoute = ''; _tsVatF = ''; const el = document.querySelector('.nav-item[data-view="travelsum"]'); if (el) nav(el); renderTravelSum(); }, DAY);
const row = (id) => page.locator(`[data-ops-ts-collect="${id}"]`);
await row(A).waitFor({ timeout: 15000 }); await settle(1500);
const shot = async (n) => { if (SHOT) { await settle(300); await page.locator('.ts-s03 .ts-tbl').screenshot({ path: `${SHOT}/${n}.png` }); } };
await shot('0-before-pick');

await row(A).locator('[data-ops-ts-cotmode="part"]').click();
await waitFor((id) => document.activeElement && document.activeElement.id === 'ts-cotd-' + id, A);
await idle(); await settle(1500);
const box = (k, id) => page.locator(`[id="ts-cot${k}-${id}"]`);
ok('picked "part": the row says บางส่วน and its boxes are visible without แก้ไข', (await row(A).locator('.ts-cotsum').innerText()).includes('บางส่วน') && await box('d', A).isVisible() && await box('p', A).isVisible(), await row(A).innerText());
ok('the cursor is in the first box, its amount selected', await ev((id) => { const a = document.activeElement; return a.id === 'ts-cotd-' + id && a.selectionStart === 0 && a.selectionEnd === a.value.length; }, A), await ev(() => document.activeElement.id));
await shot('1-picked');

await page.keyboard.type('4000'); await page.keyboard.press('Tab'); await page.keyboard.type('10');
ok('what is left updates while typing', /990/.test(await row(A).locator('[id^="ts-cotl-"]').innerText()), await row(A).locator('[id^="ts-cotl-"]').innerText());
await ev(() => renderTravelSum()); await settle(800);
ok('a redraw keeps the typed amounts and the cursor', await box('d', A).inputValue() === '4000' && await box('p', A).inputValue() === '10' && await ev((id) => document.activeElement.id === 'ts-cotp-' + id, A), await ev(() => document.activeElement.id));
await page.keyboard.type('00');
await shot('2-typed');
const n0 = bodies.length;
await row(A).locator('[id^="ts-cotsv-"]').click(); await idle(); await settle(1800);
const dA = await decOf(A);
ok('one save sends both amounts', bodies.slice(n0).filter((x) => /cot-decisions/.test(x.k)).length === 1 && dA.mode === 'part' && dA.deduct === 4000 && dA.payout === 1000, dA);
ok('saved: the row reads deduct 4,000 and payout 1,000, the boxes are behind แก้ไข', /4,000/.test(await row(A).locator('.ts-cotsum').innerText()) && /1,000/.test(await row(A).locator('.ts-cotsum').innerText()) && !(await box('d', A).isVisible()), await row(A).innerText());
await shot('3-saved');
await row(A).locator('.ts-dde').click(); await settle(300);
ok('แก้ไข opens the boxes with the saved split', await box('d', A).isVisible() && await box('d', A).inputValue() === '4000' && await box('p', A).inputValue() === '1000', null);
if (SHOT) await page.screenshot({ path: `${SHOT}/4-edit.png` });
await box('p', A).fill('500'); await box('p', A).press('Enter'); await idle(); await settle(1800);
const dA2 = await decOf(A);
ok('Enter saves the changed split', dA2.deduct === 4000 && dA2.payout === 500, dA2);

await row(B).locator('[data-ops-ts-cotmode="part"]').click(); await idle(); await settle(1500);
await row(B).locator('[id^="ts-cotsv-"]').click(); await idle(); await settle(1500);
const dB = await decOf(B);
ok('the whole amount with no payout is kept as "full"', dB.mode === 'full' && dB.deduct === 13000 && !/บางส่วน/.test(await row(B).locator('.ts-cotsum').innerText()), dB);
ok('no browser error, no refusal', errors.length === 0 && refusals.length === 0, { errors, refusals });
console.log(fails.length ? '\nFAILED: ' + fails.join(' | ') : '\nALL PASSED');
process.exit(fails.length ? 1 : 0);
