// t_invpax_ops · §invPaxSplit against a REAL operation-backend (in-process store): the printed invoice shows adults and children
// on their own lines at their own price, and never a price that does not add up to the frozen invoice amount.
//   OPS_BACKEND_DIR=<operation-backend checkout> node test/ui/t_invpax_ops.mjs   (SHOTS=<dir> saves screenshots)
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

const D = [day(1), day(2), day(3), day(4)];
for (const d of D) for (const r of ['r5', 'r4']) await api('/operations/deployments', 'POST', { boat_id: r === 'r5' ? 'b6' : 'b7', route_id: r, service_date: d, capacity: 40 });
const mk = (date, pax, voucherRef, zone = 'PK') => api('/v1/bookings', 'POST', { external_id: 'ZZ-' + voucherRef, intent: 'confirm', guides: { english: true }, leadNationality: 'TH', agentId: 'zp1', voucherRef,
  leadPax: 'Guest ' + voucherRef, ...(zone === 'PK' ? { pickupAreaId: 'x', hotelName: 'Test Hotel' } : { pickupSelf: true }), trips: [{ routeId: 'r5', date, pax, zone }] });
const B = [await mk(D[0], { ad_th: 3, chd_th: 1 }, 'TH31', 'NoTransfer'), await mk(D[1], { ad_fr: 2, ad_th: 1, chd_fr: 1, inf_fr: 1 }, 'MIX', 'NoTransfer'), await mk(D[2], { ad_fr: 2 }, 'ADONLY', 'NoTransfer'), await mk(D[3], { ad_fr: 2, chd_fr: 1 }, 'CHANGED', 'NoTransfer')];
ok('seed · 4 bookings', B.every((b) => b && b.id) && B[0].total === 3700, B.map((b) => b && b.total));
const issued = [];
for (const b of B) issued.push(await api('/v1/invoices', 'POST', { agent_id: 'zp1', booking_ids: [b.id] }));

await page.goto(`http://127.0.0.1:${port}/allotment_v2.html#/booking`);
await page.waitForFunction(() => window.laOps && window.laOps.state.loaded, null, { timeout: 30000 });
await settle(1200);
await ev(() => { document.querySelectorAll('div').forEach((e) => { if (/LOCAL DEMO/.test(e.textContent || '') && e.children.length < 3 && getComputedStyle(e).position === 'fixed') e.remove(); }); _pfmMode = 'year'; nav(document.querySelector('.nav-item[data-view="dailypfm"]')); });
await page.waitForSelector('[data-pfmcard]', { timeout: 20000 }); await settle(1200);
const open = async (id) => { await ev((i) => acctOpenDoc(i, 'invoice'), id); await settle(900);
  return ev(() => [...document.querySelectorAll('#acct-doc-sheet .it tbody tr')].map((tr) => [...tr.children].map((td) => (td.querySelector('input') ? '[' + td.querySelector('input').value + ']' : td.innerText.replace(/\s+/g, ' ').trim())))); };
const parts = (rows) => rows.filter((r) => r.length === 6).map((r) => r.join('|'));

let r = await open(issued[0].id);
ok('3 adults + 1 child: two lines, each its own price', parts(r).join() === 'Adult|3.00|1,000.00|0.00|7%|' + (3000 / 1.07).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ',Child|1.00|700.00|0.00|7%|654.21', r);
r = await open(issued[1].id);
ok('Thai and foreign adults at different prices stay apart, infant is free', parts(r).map((x) => x.split('|').slice(0, 3).join(' ')).join() === 'Adult (Foreigner) 2.00 1,200.00,Adult (Thai) 1.00 1,000.00,Child 1.00 900.00,Infant 1.00 0.00', r);
r = await open(issued[2].id);
ok('adults only: one Adult line', parts(r).length === 1 && /^Adult\|2\.00\|1,200\.00/.test(parts(r)[0]), r);

// discount on the invoice line: one box, sent to the right server line, comes off the adults first
await open(issued[0].id); await ev((id) => acctDocEdit(id), issued[0].id); await settle(300);
const boxes = page.locator('#acct-doc-sheet .it input');
ok('one discount box per item', (await boxes.count()) === 1);
await boxes.first().fill('3200'); await boxes.first().blur(); await settle(1200);
await ev(() => { _acctInvEdit = false; }); r = await open(issued[0].id);
ok('a discount larger than the adult line runs into the child line', parts(r).map((x) => x.split('|')[3]).join() === '3,000.00,200.00', r);
ok('the server has it on the booking line', (await api('/v1/invoices/' + issued[0].id)).total === 500);

// the price list changed after the sale: no made-up price
await ev(() => { SB_RATE_TYPES.forEach((rt) => { if (rt.seatRates.r5) rt.seatRates.r5.NoTransfer['child-fr'] = 777; }); });
r = await open(issued[3].id);
ok('prices that no longer add up to the invoice: one line as before', r.length === 1 && r[0].length === 6 && !/Adult/.test(r[0][0]), r);
await ev(() => acctDocClose());
ok('no page errors, no refusals', !errors.length && !refusals.length, [errors, refusals]);

/* preview with one real booking's figures (REAL=<json file of booking, rate, invoice>), not part of the test */
if (process.env.REAL && SHOTS) {
  const J = JSON.parse((await import('node:fs')).readFileSync(process.env.REAL, 'utf8'));
  await ev((J) => { const bk = laOpsFromServer(J.booking); SB_BOOKINGS.push(bk); SB_RATE_TYPES.push(__laOpsRateTypeCompat.fromServer(J.rate)); SB_AGENTS.push(J.agent);
    const inv = __laOpsMoneyCompat.fromServerInvoice(J.invoice); inv._fromOpsBackend = true; SB_INVOICES.push(inv); acctOpenDoc(inv.id, 'invoice'); }, J);
  await settle(1500); await shot('real.png', '#acct-doc-sheet');
}
console.log(fails.length ? `\nFAILED ${fails.length}` : '\nALL PASSED');
cleanup(); process.exit(fails.length ? 1 : 0);
