// t_pfmgroup_ops · §pfmGroup against a REAL operation-backend (in-process store): Daily PFM, tick several bookings of one agent
// → one invoice; each row owes its own part, the cards count the invoice once, one payment settles every row, void frees them all.
//   OPS_BACKEND_DIR=<operation-backend checkout> node test/ui/t_pfmgroup_ops.mjs   (SHOTS=<dir> saves screenshots)
import { serve } from './_harness.mjs';
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OPS_DIR = process.env.OPS_BACKEND_DIR || 'D:/projects/operation-backend';
const SHOTS = process.env.SHOTS || '';
const PROD = /https:\/\/operationbackend-production\.up\.railway\.app/;
const backend = spawn(process.execPath, ['--import', 'tsx', path.join(HERE, '../helpers/ops-backend-local.mjs')], { cwd: OPS_DIR, env: { ...process.env, SEED_PFM: '1' }, stdio: ['ignore', 'pipe', 'pipe'] });
let log = '';
const opsPort = await new Promise((ok, bad) => {
  const t = setTimeout(() => bad(new Error('backend did not start:\n' + log)), 30000);
  backend.on('exit', (c) => { if (c) { clearTimeout(t); bad(new Error('backend exited ' + c + '\n' + log)); } });
  backend.stdout.on('data', (b) => { log += b; const m = /OPS_LISTENING (\d+)/.exec(log); if (m) { clearTimeout(t); ok(+m[1]); } });
  backend.stderr.on('data', (b) => { log += b; });
});
const OPS = `http://127.0.0.1:${opsPort}`;
const token = (await (await fetch(OPS + '/v1/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username: 'tester', password: 'pw' }) })).json()).access_token;
const api = async (p, method = 'GET', body) => { const r = await fetch(OPS + p, { method, headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }); const j = r.status === 204 ? null : await r.json(); if (r.status >= 400) console.log('API', method, p, r.status, JSON.stringify(j).slice(0, 300)); return j; };
const { srv, port } = await serve();
const browser = await chromium.launch({ channel: 'chrome' });
const cleanup = () => { try { backend.kill(); } catch (_) {} try { srv.close(); } catch (_) {} try { browser.close(); } catch (_) {} };
process.on('exit', cleanup);
const ctx = await browser.newContext({ viewport: { width: 1680, height: 950 }, deviceScaleFactor: SHOTS ? 1.5 : 1 });
await ctx.addInitScript((t) => { try { sessionStorage.setItem('la_ops_token', t); } catch (_) {} }, token);
const refusals = [];
await ctx.route(PROD, async (route) => {
  const req = route.request(), u = new URL(req.url()); const hd = req.headers(), fwd = {};
  for (const k of ['authorization', 'content-type', 'if-match']) if (hd[k]) fwd[k] = hd[k];
  const r = await fetch(OPS + u.pathname + u.search, { method: req.method(), headers: fwd, body: ['GET', 'HEAD'].includes(req.method()) ? undefined : (req.postData() || undefined) });
  const buf = r.status === 204 ? Buffer.alloc(0) : Buffer.from(await r.arrayBuffer());
  if (r.status >= 400) refusals.push(req.method() + ' ' + u.pathname + ' → ' + r.status + ' ' + buf.toString().slice(0, 220));
  await route.fulfill({ status: r.status, headers: { 'content-type': r.headers.get('content-type') || 'application/json', 'access-control-allow-origin': '*' }, body: buf });
});
const page = await ctx.newPage();
const errors = [], dialogs = [];
page.on('pageerror', (e) => /XLSX is not defined/.test(String(e)) || errors.push('pageerror: ' + String(e.stack || e).slice(0, 300)));
page.on('dialog', (d) => { dialogs.push(d.message()); d.accept(); });
const fails = [];
const ok = (name, cond, got) => { console.log((cond ? '  ✓ ' : '  ✖ ') + name + (cond ? '' : '  → ' + (JSON.stringify(got) || '').slice(0, 600))); if (!cond) fails.push(name); };
const settle = (ms = 700) => page.waitForTimeout(ms);
const ev = (fn, arg) => page.evaluate(fn, arg);
const shot = async (name, el) => { if (!SHOTS) return; await (el ? page.locator(el) : page).screenshot({ path: path.join(SHOTS, name) }); };
const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

const D = [day(1), day(2), day(3)];
for (const d of D) await api('/operations/deployments', 'POST', { boat_id: 'b6', route_id: 'r5', service_date: d, capacity: 40 });
const mk = async (agentId, date, ad, voucherRef) => (await api('/v1/bookings', 'POST', { external_id: 'b2c_zz_' + voucherRef, total: ad * 1900, intent: 'confirm', guides: { english: true }, leadNationality: 'TH', agentId, voucherRef,
  leadPax: 'Guest ' + voucherRef, pickupSelf: true, trips: [{ routeId: 'r5', date, pax: { ad_fr: ad }, zone: 'NoTransfer' }] }));
const B = [await mk('zp1', D[0], 4, 'DH8006'), await mk('zp1', D[1], 5, 'DH7821'), await mk('zp1', D[2], 2, 'DH8010'), await mk('zp2', D[0], 6, 'CC227010'), await mk('zp2', D[1], 3, 'CC227011')];
ok('seed · 5 bookings', B.every((b) => b && b.id && b.total > 0), B);
const T = B.map((b) => b.total), SUM = T[0] + T[1] + T[2], baht = (n) => '฿' + n.toLocaleString();

await page.goto(`http://127.0.0.1:${port}/allotment_v2.html#/booking`);
await page.waitForFunction(() => window.laOps && window.laOps.state.loaded, null, { timeout: 30000 });
await settle(1200);
await ev(() => { document.querySelectorAll('div').forEach((e) => { if (/LOCAL DEMO/.test(e.textContent || '') && e.children.length < 3 && getComputedStyle(e).position === 'fixed') e.remove(); }); _pfmMode = 'year'; _pfmPrioBy = 'agent'; nav(document.querySelector('.nav-item[data-view="dailypfm"]')); });
await page.waitForSelector('tr[data-pfmprow]', { timeout: 20000 });
await settle(900);
const rows = () => ev(() => [...document.querySelectorAll('tr[data-pfmprow]')].map((tr) => ({ t: tr.innerText.replace(/\s+/g, ' '), cb: !!tr.querySelector('input[data-pfmsel]') })));
const due = () => ev(() => pfmServerTotals(_pfmDate, _pfmMode).unpaid);
let r = await rows(); const due0 = await due();
ok('five rows, each can be ticked', r.length === 5 && r.every((x) => x.cb), r);
await shot('1-by-agent.png');

console.log('\n[1] one agent at a time → bar, popup');
await ev(() => pfmPrioBy('date')); await settle(200);
const box = (n) => page.locator('tr[data-pfmprow]', { hasText: n }).locator('input[data-pfmsel]');
await box('Palm Trip').nth(0).check(); await box('Palm Trip').nth(1).check();
await shot('2-ticked.png');
let bar = await page.locator('#pfm-selbar').innerText();
ok('bar counts rows and names the agent', /เลือก 2 รายการ/.test(bar) && /Palm Trip Phuket/.test(bar) && /รวมเป็น 1 ใบ/.test(bar), bar);
const locks = () => ev(() => [...document.querySelectorAll('#dailypfm-host input[data-pfmsel]')].map((i) => [_pfmPick[i.getAttribute('data-pfmsel')].agentId, i.disabled]));
const locked = (L) => L.length >= 5 && L.every(([a, off]) => off === (a !== 'zp1'));
ok('another agent cannot be ticked', locked(await locks()), await locks());
await ev(() => pfmSelSet(Object.keys(_pfmPick).find((k) => _pfmPick[k].agentId === 'zp2'), true));
ok('nor by any other way in', (await ev(() => pfmSelGroups().length)) === 1);
await ev(() => renderDailyPFM());
ok('ticks and the lock survive a redraw', (await ev(() => document.querySelectorAll('tr[data-pfmprow] input[data-pfmsel]:checked').length)) === 2 && locked(await locks()), await locks());
await page.click('#pfm-selbar button:first-child');
ok('clear unlocks every agent', (await locks()).every((x) => !x[1]));
ok('clear empties the bar', (await page.locator('#pfm-selbar').innerText()).trim() === '');

console.log('\n[2] one agent, one invoice');
await ev(() => pfmPrioBy('agent')); await settle(200);
await page.locator('tr[data-pfmaghd="zp1"] button[data-pfmgrpag]').click();
ok('popup lists the 3 rows', (await page.locator('#pfm-grp-modal button[title="เอาออก"]').count()) === 3);
await shot('3-popup.png');
await page.click('#pfm-grp-go');
await page.waitForSelector('[data-pfmgrptag]', { timeout: 10000 }); await settle(900);
let inv = (await api('/v1/invoices?agent_id=zp1')).invoices.filter((i) => i.status !== 'void');
ok('one invoice with 3 bookings', inv.length === 1 && inv[0].booking_ids.length === 3, inv.map((i) => [i.number, i.booking_ids.length]));
r = (await rows()).filter((x) => /ใบรวม/.test(x.t));
ok('each row owes its own part', r.length === 3 && T.slice(0, 3).every((n) => r.some((x) => x.t.includes(baht(n)))), r);
ok('unpaid total did not change', (await due()) === due0, [due0, await due()]);
await shot('4-issued.png');
await ev((id) => acctOpenDoc(id, 'invoice'), inv[0].id); await settle(900);
ok('document has 3 lines', (await page.locator('#acct-doc-sheet .it tbody tr, #acct-doc-sheet .it tr:has(td)').count()) >= 3);
await shot('5-document.png', '#acct-doc-sheet'); await ev(() => acctDocClose());

console.log('\n[3] one payment settles all');
await page.locator('tr[data-pfmprow]', { hasText: 'ใบรวม' }).first().locator('button', { hasText: 'Record' }).click();
const rec = await page.locator('#pfm-rec-modal').innerText();
ok('payment popup is the whole invoice', /ใบรวม INV-/.test(rec) && /ค้างทั้งใบ/.test(rec) && /Palm Trip Phuket/.test(rec) && rec.includes(baht(SUM)), rec.slice(0, 200));
await shot('6-record.png', '#pfm-rec-modal > div');
await page.fill('#pfm-rec-modal input[type=number]', String(SUM / 2)); await page.click('#pfm-rec-modal button:has-text("บันทึกการชำระ")'); await settle(1500);
ok('half paid: unpaid falls by exactly that', (await due()) === due0 - SUM / 2, [due0, await due()]);
ok('half paid: the rows add up', (await ev(() => [...document.querySelectorAll('tr[data-pfmaghd="zp1"]')].map((x) => x.innerText).join(' '))).includes(baht(SUM / 2)));
await page.locator('tr[data-pfmprow]', { hasText: 'ใบรวม' }).first().locator('button', { hasText: 'Record' }).click();
await page.click('#pfm-rec-modal button:has-text("บันทึกการชำระ")'); await settle(1500);
ok('paid in full: all 3 leave the outstanding box', (await rows()).length === 2 && (await due()) === due0 - SUM, [await rows(), await due()]);

console.log('\n[4] void a combined invoice');
await page.locator('tr[data-pfmaghd="zp2"] button[data-pfmgrpag]').click(); await page.click('#pfm-grp-go');
await page.waitForSelector('tr[data-pfmprow] [data-pfmgrptag]', { timeout: 10000 }); await settle(900);
dialogs.length = 0;
await page.locator('tr[data-pfmprow]', { hasText: 'ใบรวม' }).first().locator('button', { hasText: 'แก้ไข' }).click();
await page.click('#pfm-edit-modal button:has-text("ยกเลิกใบ PFM")'); await settle(1800);
ok('asks first, naming how many', dialogs.length === 1 && /2 รายการ/.test(dialogs[0]), dialogs);
r = await rows(); ok('both can be ticked again', r.length === 2 && r.every((x) => x.cb), r);
ok('no page errors, no refusals', !errors.length && !refusals.length, [errors, refusals]);
console.log(fails.length ? `\nFAILED ${fails.length}` : '\nALL PASSED');
cleanup(); process.exit(fails.length ? 1 : 0);
