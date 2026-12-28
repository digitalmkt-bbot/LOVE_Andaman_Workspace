// t_progvat_ops · §progVat against a REAL operation-backend (in-process store): Agent > Edit > Payment sets VAT per programme, the
// Daily PFM amounts follow it, one invoice carries both kinds with VAT per line, and an issued invoice stays when the agent changes.
//   OPS_BACKEND_DIR=<operation-backend checkout> node test/ui/t_progvat_ops.mjs   (SHOTS=<dir> saves screenshots)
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
for (const d of D) for (const r of ['r5', 'r4']) await api('/operations/deployments', 'POST', { boat_id: r === 'r5' ? 'b6' : 'b7', route_id: r, service_date: d, capacity: 40 });
const mk = (routeId, date, total, voucherRef) => api('/v1/bookings', 'POST', { external_id: 'b2c_zz_' + voucherRef, total, intent: 'confirm', guides: { english: true }, leadNationality: 'TH', agentId: 'zp1', voucherRef,
  leadPax: 'Guest ' + voucherRef, pickupSelf: true, trips: [{ routeId, date, pax: { ad_fr: 2 }, zone: 'NoTransfer' }] });
const B = [await mk('r5', D[0], 10700, 'VI001'), await mk('r4', D[1], 10000, 'VE001')];
ok('seed · 2 bookings', B.every((b) => b && b.id), B);
const B0 = B.map((b) => b.total);

await page.goto(`http://127.0.0.1:${port}/allotment_v2.html#/agents`);
await page.waitForFunction(() => window.laOps && window.laOps.state.loaded, null, { timeout: 30000 });
await settle(1200);
await ev(() => { document.querySelectorAll('div').forEach((e) => { if (/LOCAL DEMO/.test(e.textContent || '') && e.children.length < 3 && getComputedStyle(e).position === 'fixed') e.remove(); }); });

console.log('\n[1] the setting');
const openEdit = async () => { await ev(() => { nav(document.querySelector('.nav-item[data-view="agents"]')); agRenderDetail('zp1'); }); await settle(900); await ev(() => agEditOpen('profile', 'zp1')); await settle(400); };
await openEdit();
const pv = () => ev(() => [...document.querySelectorAll('[data-pvrow]')].map((r) => [r.getAttribute('data-pvrow'), r.innerText.replace(/\s+/g, ' ')]));
ok('one row per programme', (await pv()).length === 2, await pv());
await page.click('[data-pvrow="r4"] button[data-pv="exclude"]');
await shot('1-setting.png', '#ag-edit-body');
await ev(() => agEditSave()); await settle(1200);
let ag = await api('/v1/agents/zp1');
ok('saved on the server for that programme only', JSON.stringify(ag.program_vat) === '{"r4":"exclude"}' && ag.vat_mode === 'include', ag.program_vat);
await openEdit();
ok('reads back as chosen', (await ev(() => agVatMap(sbGetAgent('zp1')))).r4 === 'exclude');
await ev(() => agEditClose()); await settle(300);
await ev(() => agSwitchTab('info', 'zp1')); await settle(500);
await ev(() => document.querySelector('#view-agents .agi-prog-wrap').scrollIntoView({ block: 'center' })); await settle(300);
await shot('2-agent-info.png');
ok('the Information tab marks the programme and the count', /ยังไม่รวม VAT/.test(await page.locator('#view-agents .agi-prog-list').innerText()) && /ต่างจากค่าหลัก 1/.test(await page.locator('#view-agents').innerText()));

console.log('\n[2] Daily PFM and the invoice');
await ev(() => { _pfmMode = 'year'; _pfmPrioBy = 'agent'; nav(document.querySelector('.nav-item[data-view="dailypfm"]')); });
await page.waitForSelector('tr[data-pfmprow]', { timeout: 20000 }); await settle(900);
await page.locator('tr[data-pfmaghd="zp1"] button[data-pfmgrpag]').click();
ok('the popup says only some rows get 7% on top', /เฉพาะรายการนั้น/.test(await page.locator('#pfm-grp-modal').innerText()), await page.locator('#pfm-grp-modal').innerText());
await shot('3-popup.png');
await page.click('#pfm-grp-go');
await page.waitForSelector('#acct-doc-sheet', { timeout: 10000 }); await settle(900);
let inv = (await api('/v1/invoices?agent_id=zp1')).invoices.filter((i) => i.status !== 'void');
const sum = B0[0] + B0[1], add = Math.round(B0[1] * 0.07);
ok('one mixed invoice, 7% on one line only', inv.length === 1 && inv[0].vat_mode === 'mixed' && inv[0].total === sum + add, inv[0]);
const doc = await page.locator('#acct-doc-sheet').innerText();
ok('the paper names each line', /Price includes VAT/.test(doc) && /Price \+ VAT 7%/.test(doc) && doc.includes((sum + add).toLocaleString('en-US', { minimumFractionDigits: 2 })), doc);
await shot('4-invoice.png', '#acct-doc-sheet');
await ev(() => acctDocClose()); await settle(300);
await shot('5-box.png');
const box = await page.locator('#pfm-grpbox').innerText();
ok('the group box: VAT added = 7% of one line', box.replace(/,/g, '').includes(String(add)), box);

console.log('\n[3] an issued invoice stays');
await api('/v1/agents/zp1', 'PATCH', { program_vat: { r4: null } });
const again = await api('/v1/invoices/' + inv[0].id);
ok('same total after the agent goes back to one mode', again.total === inv[0].total && again.vat_mode === 'mixed');

ok('no page errors, no refusals', !errors.length && !refusals.length, [errors, refusals]);
console.log(fails.length ? `\nFAILED ${fails.length}` : '\nALL PASSED');
cleanup(); process.exit(fails.length ? 1 : 0);
