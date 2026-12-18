// t_cxrefund_ops · §cxRefund against a REAL operation-backend (in-process store):
// a paid booking cancelled with a fee → the dialog shows paid − fee, the server writes a numbered refund with the
// channel; Accounting lists it, the request document opens, and the payout is recorded with PromptPay.
//   OPS_BACKEND_DIR=<operation-backend checkout> node test/ui/t_cxrefund_ops.mjs   (SHOTS=<dir> saves screenshots)
import { serve } from './_harness.mjs';
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OPS_DIR = process.env.OPS_BACKEND_DIR || 'D:/projects/operation-backend';
const SHOTS = process.env.SHOTS || '';
const PROD = /https:\/\/operationbackend-production\.up\.railway\.app/;
const backend = spawn(process.execPath, ['--import', 'tsx', path.join(HERE, '../helpers/ops-backend-local.mjs')], { cwd: OPS_DIR, stdio: ['ignore', 'pipe', 'pipe'] });
let log = '';
const opsPort = await new Promise((ok, bad) => {
  const t = setTimeout(() => bad(new Error('backend did not start:\n' + log)), 30000);
  backend.on('exit', (c) => { if (c) { clearTimeout(t); bad(new Error('backend exited ' + c + '\n' + log)); } });
  backend.stdout.on('data', (b) => { log += b; const m = /OPS_LISTENING (\d+)/.exec(log); if (m) { clearTimeout(t); ok(+m[1]); } });
  backend.stderr.on('data', (b) => { log += b; });
});
const OPS = `http://127.0.0.1:${opsPort}`;
const token = (await (await fetch(OPS + '/v1/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username: 'tester', password: 'pw' }) })).json()).access_token;
const api = async (p, init = {}) => { const r = await fetch(OPS + p, { ...init, headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json', ...(init.headers || {}) } }); return r.status === 204 ? null : r.json(); };
const { srv, port } = await serve();
const browser = await chromium.launch({ channel: 'chrome' });
const cleanup = () => { try { backend.kill(); } catch (_) {} try { srv.close(); } catch (_) {} try { browser.close(); } catch (_) {} };
process.on('exit', cleanup);
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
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
const errors = [];
page.on('pageerror', (e) => /XLSX is not defined/.test(String(e)) || errors.push('pageerror: ' + String(e.stack || e).slice(0, 300)));
page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|\/assets\//.test(m.text())) errors.push('console: ' + m.text().slice(0, 300)); });
page.on('dialog', (d) => { errors.push('dialog: ' + d.message()); d.accept(); });
const fails = [];
const ok = (name, cond, got) => { console.log((cond ? '  ✓ ' : '  ✖ ') + name + (cond ? '' : '  → ' + (JSON.stringify(got) || '').slice(0, 500))); if (!cond) fails.push(name); };
const settle = (ms = 700) => page.waitForTimeout(ms);
const idle = () => page.evaluate(() => window.laOps.queue(() => null));
const ev = (fn, arg) => page.evaluate(fn, arg);
const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const D2 = day(2);
const shot = async (name, el) => { if (!SHOTS) return; if (el) await page.locator(el).screenshot({ path: path.join(SHOTS, name) }); else await page.screenshot({ path: path.join(SHOTS, name) }); };

await api('/operations/deployments', { method: 'POST', body: JSON.stringify({ boat_id: 'b6', route_id: 'r5', service_date: D2, capacity: 40 }) });
const created = await (await fetch(OPS + '/v1/bookings', { method: 'POST', headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' },
  body: JSON.stringify({ external_id: 'zz-cxrefund', intent: 'confirm', guides: { english: true }, leadNationality: 'TH', agentId: 'a01', leadPax: 'Kittiporn Neamtang', pickupSelf: true,
    trips: [{ routeId: 'r5', date: D2, pax: { ad_fr: 2 }, zone: 'NoTransfer' }] }) })).json();
ok('seed · booking created', !!created.id, created);
const inv = await api('/v1/invoices', { method: 'POST', body: JSON.stringify({ agent_id: 'a01', booking_ids: [created.id] }) });
const total = inv.total;
await api(`/v1/invoices/${inv.id}/payments`, { method: 'POST', body: JSON.stringify({ amount: total, method: 'transfer' }) });
const fee = Math.round(total / 2);

await page.goto(`http://127.0.0.1:${port}/allotment_v2.html#/booking`);
await page.waitForFunction(() => window.laOps && window.laOps.state.loaded, null, { timeout: 30000 });
await settle(1200);
await ev((d) => { _bkV2.filterDate = d; _bkV2.filterRoute = null; bookingV2SwitchTab('bytrip'); }, D2);
await page.waitForFunction((ops) => SB_BOOKINGS.some((b) => b.opsId === ops || b.id === ops), created.id, { timeout: 20000 }).catch(() => null);
const bkId = await ev((ops) => (SB_BOOKINGS.find((b) => b.opsId === ops || b.id === ops) || {}).id, created.id);
if (!bkId) console.log('DEBUG', created.id, await ev(() => SB_BOOKINGS.slice(0, 5).map((b) => [b.id, b.opsId, b.status])));
ok('booking on screen', !!bkId, bkId);

console.log('\n[1] cancel dialog');
await ev((id) => bookingV2CancelModal(id), bkId);
await page.waitForFunction(() => window._bkcRf && !window._bkcRf.loading, null, { timeout: 10000 });
let s = await ev(() => ({ avail: _bkcRf.available, text: (document.getElementById('bkc-rf') || {}).innerText || '' }));
ok('paid amount loaded from /refundable', s.avail === total, s);
await ev(() => { document.getElementById('bkc-cat').value = 'sick'; const r = document.querySelector('input[name=bkc-charge][value=partial]'); r.checked = true; bookingV2CancelToggleAmt(); });
await page.fill('#bkc-amt', String(fee));
await settle(200);
s = await ev(() => ({ amt: +(document.getElementById('bkc-rf-amt') || {}).value, text: document.getElementById('bkc-rf').innerText }));
ok('to give back = paid − fee', s.amt === total - fee, s);
await page.fill('#bkc-rf-bank', 'กสิกรไทย');
await page.fill('#bkc-rf-account_no', '123-4-56789-0');
await page.fill('#bkc-rf-account_name', 'Kittiporn Neamtang');
await page.fill('#bkc-rf-phone', '0802806188');
await page.fill('#bkc-reason', 'ลูกค้าป่วย แจ้งล่วงหน้า 5 วัน');
await shot('1-cancel.png', '#acct-modal > div');
const popupP = ctx.waitForEvent('page', { timeout: 15000 }).catch(() => null);
await ev((id) => bookingV2CancelConfirm(id), bkId);
await settle(1500); await idle(); await settle(1500);
const sb = await api('/v1/bookings/' + created.id);
ok('booking cancelled on the server', sb.status === 'cancelled', sb.status);
const rows = (await api('/v1/refunds?booking_id=' + created.id)).refunds;
const rf = rows.find((r) => r.kind === 'refund');
ok('refund row · amount, number, channel details', rf && rf.amount === total - fee && /^RF-\d{4}-\d{4}$/.test(rf.number) && rf.details.channel === 'transfer' && rf.details.account_no === '123-4-56789-0' && rf.details.bank === 'กสิกรไทย', rows);
const invs = (await api('/v1/invoices?booking_id=' + created.id)).invoices;
const feeInv = invs.find((i) => i.kind === 'fee');
ok('fee invoice paid from the money already in', feeInv && feeInv.status === 'paid' && feeInv.paid === fee, invs.map((i) => [i.number, i.kind, i.status, i.total, i.paid]));

console.log('\n[2] refund request document');
const popup = await popupP;
ok('request document opened after the cancel', !!popup);
if (popup) {
  await popup.waitForLoadState(); await popup.setViewportSize({ width: 860, height: 1200 });
  const t = await popup.evaluate(() => document.body.innerText);
  ok('document shows number, amount in words, account', t.includes(rf.number) && t.includes('123-4-56789-0') && /บาท/.test(t) && t.includes('ใบขอคืนเงิน'), t.slice(0, 600));
  if (SHOTS) await popup.screenshot({ path: path.join(SHOTS, '2-doc.png'), fullPage: true });
  await popup.close();
}

console.log('\n[3] accounting');
await ev(() => { const el = document.querySelector('.nav-item[data-view="accounting"]') || { dataset: { view: 'accounting' } }; nav(el); });
await settle(2500);
s = await ev(() => { const c = document.querySelector('[data-acct-refunds]'); return c ? c.innerText : ''; });
ok('Accounting card lists the refund waiting', s.includes(rf.number) && s.includes('รอโอนคืน'), s.slice(0, 400));
await shot('3-list.png', '[data-acct-refunds]');
await ev((id) => acctRefundEditOpen(id), rf.id);
await page.selectOption('#rfe-channel', 'promptpay'); await page.fill('#rfe-account_no', '0802806188');
await ev(() => acctRefundEditSave()); await settle(800); await idle(); await settle(600);
let srf = (await api('/v1/refunds?booking_id=' + created.id)).refunds.find((r) => r.id === rf.id);
ok('แก้ช่องทาง → PATCH saved', srf.details.channel === 'promptpay' && srf.details.account_no === '0802806188' && srf.details.bank === 'กสิกรไทย', srf.details);
await ev((id) => acctRefundPayOpen(id), rf.id);
await page.fill('#rfp-ref', '2612190045');
await shot('4-payout.png', '#acct-modal > div');
await ev(() => acctRefundPaySave()); await settle(800); await idle(); await settle(800);
srf = (await api('/v1/refunds?booking_id=' + created.id)).refunds.find((r) => r.id === rf.id);
ok('บันทึกโอนคืน → payout promptpay with ref', srf.payout && srf.payout.method === 'promptpay' && srf.payout.ref === '2612190045', srf.payout);
await ev(() => { _acctRfTab = 'done'; renderAccounting(); }); await settle(1200);
s = await ev(() => (document.querySelector('[data-acct-refunds]') || {}).innerText || '');
ok('moves to โอนแล้ว', s.includes('โอนแล้ว') && s.includes(rf.number), s.slice(0, 300));
await shot('5-done.png', '[data-acct-refunds]');

console.log('\n[3b] cancelled booking detail: CANCELLED across the sheet + refund request button');
await ev((id) => { const el = document.querySelector('.nav-item[data-view="booking"]') || { dataset: { view: 'booking' } }; nav(el); bookingV2OpenDetail(id); }, bkId);
await settle(1500);
s = await ev(() => { const d = document.querySelector('#view-booking .bkvc2-doc'); const b = [...document.querySelectorAll('#view-booking button')].find((x) => /ใบขอคืนเงิน/.test(x.textContent));
  return { mark: !!d && /CANCELLED/.test(d.lastElementChild ? d.lastElementChild.textContent : ''), btn: b ? b.textContent : '' }; });
ok('sheet carries CANCELLED', s.mark, s);
ok('refund request button with number', s.btn.includes(rf.number), s);
await shot('6-detail.png');
const pop2 = ctx.waitForEvent('page', { timeout: 10000 }).catch(() => null);
await ev(() => [...document.querySelectorAll('#view-booking button')].find((x) => /ใบขอคืนเงิน/.test(x.textContent)).click());
const p2 = await pop2; ok('button opens the refund request', !!p2 && (await p2.evaluate(() => document.body.innerText)).includes(rf.number));
if (p2) await p2.close();
await page.locator('.nav-item[data-view="booking"][data-citytour="1"]').click(); await settle(900);
s = await ev(() => ({ detail: _bkV2.detailId, ct: _bkV2CityTourOnly, doc: !!document.querySelector('#view-booking .bkvc2-doc') }));
ok('menu click on Transfer & City Tour leaves the detail for its list', !s.detail && s.ct && !s.doc, s);
await ev((id) => bookingV2OpenDetail(id), bkId); await settle(900);
await page.locator('.nav-item[data-view="booking"]:not([data-citytour])').click(); await settle(900);
s = await ev(() => ({ detail: _bkV2.detailId, ct: _bkV2CityTourOnly }));
ok('menu click on Booking leaves the detail for its list', !s.detail && !s.ct, s);
await ev(() => { _bkV2.detailId = null; if (typeof bookingV2Render === 'function') bookingV2Render(); }); await settle(500);

console.log('\n[4] unpaid booking: dialog shows no refund box, cancel sends no refund');
const c2 = await (await fetch(OPS + '/v1/bookings', { method: 'POST', headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' },
  body: JSON.stringify({ external_id: 'zz-cxrefund2', intent: 'confirm', guides: { english: true }, leadNationality: 'TH', agentId: 'a01', leadPax: 'ZZ UNPAID', pickupSelf: true, trips: [{ routeId: 'r5', date: D2, pax: { ad_fr: 1 }, zone: 'NoTransfer' }] }) })).json();
await ev(() => laOps.reload ? laOps.reload() : null); await page.reload(); await page.waitForFunction(() => window.laOps && window.laOps.state.loaded, null, { timeout: 30000 }); await settle(1200);
await ev((d) => { const el = document.querySelector('.nav-item[data-view="booking"]') || { dataset: { view: 'booking' } }; nav(el); _bkV2.filterDate = d; _bkV2.filterRoute = null; bookingV2SwitchTab('bytrip'); }, D2);
await page.waitForFunction((ops) => SB_BOOKINGS.some((b) => b.opsId === ops || b.id === ops), c2.id, { timeout: 20000 }).catch(() => null);
const bk2 = await ev((ops) => (SB_BOOKINGS.find((b) => b.opsId === ops || b.id === ops) || {}).id, c2.id);
await ev((id) => bookingV2CancelModal(id), bk2);
await page.waitForFunction(() => window._bkcRf && !window._bkcRf.loading, null, { timeout: 10000 });
s = await ev(() => ({ html: document.getElementById('bkc-rf').innerHTML, body: bookingV2CancelRefundBody() }));
ok('no paid money → empty box, no refund sent', s.html === '' && s.body === undefined, s);
await ev((id) => { document.getElementById('bkc-cat').value = 'sick'; bookingV2CancelConfirm(id); }, bk2);
await settle(1200); await idle(); await settle(500);
ok('unpaid booking cancelled the old way', (await api('/v1/bookings/' + c2.id)).status === 'cancelled');

console.log('\nrefusals:', refusals.length ? refusals : 'none');
ok('no page errors', errors.length === 0, errors);
console.log(fails.length ? `\n${fails.length} FAILED` : '\nALL PASSED');
cleanup(); process.exit(fails.length ? 1 : 0);
