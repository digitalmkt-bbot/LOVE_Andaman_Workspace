// t_b2czonesave · §b2cZoneSave: a B2C booking's pickup zone and time changed on Edit Booking are saved, against a REAL operation-backend
//
//   node test/ui/t_b2czonesave.mjs     (OPS_BACKEND_DIR = the operation_backend checkout)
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
  const t = setTimeout(() => bad(new Error('backend did not start:\n' + backendLog)), 30000);
  backend.on('error', (err) => { clearTimeout(t); bad(err); });
  backend.on('exit', (code) => { if (code) { clearTimeout(t); bad(new Error(`backend exited with code ${code}:\n${backendLog}`)); } });
  backend.stdout.on('data', (b) => { backendLog += b; const m = /OPS_LISTENING (\d+)/.exec(backendLog); if (m){ clearTimeout(t); ok(+m[1]); } });
  backend.stderr.on('data', (b) => { backendLog += b; });
});
const OPS = `http://127.0.0.1:${opsPort}`;
const login = async (username, password) => (await (await fetch(OPS + '/v1/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username, password }) })).json()).access_token;
const token = await login('tester', 'pw');
const api = async (p, init = {}, tk = token) => {
  const r = await fetch(OPS + p, { ...init, headers: { authorization: 'Bearer ' + tk, 'content-type': 'application/json', ...(init.headers || {}) } });
  const j = r.status === 204 ? null : await r.json();
  if (r.status >= 400) throw new Error((init.method || 'GET') + ' ' + p + ' → ' + r.status + ' ' + JSON.stringify(j).slice(0, 300));
  return j;
};

const { srv, port } = await serve();
const browser = await chromium.launch({ channel: 'chrome' });
const cleanup = () => {
  try { backend.kill(); } catch (_) {}
  try { srv.close(); } catch (_) {}
  try { browser.close(); } catch (_) {}
};
process.on('exit', cleanup);
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.addInitScript((t) => { try { sessionStorage.setItem('la_ops_token', t); } catch (_) {} }, token);
const refusals = [], writes = [];
await ctx.route(PROD, async (route) => {
  const req = route.request(), u = new URL(req.url()), hd = req.headers(), fwd = {};
  for (const k of ['authorization', 'content-type', 'if-match']) if (hd[k]) fwd[k] = hd[k];
  const r = await fetch(OPS + u.pathname + u.search, { method: req.method(), headers: fwd, body: ['GET', 'HEAD'].includes(req.method()) ? undefined : (req.postData() || undefined) });
  const buf = r.status === 204 ? Buffer.alloc(0) : Buffer.from(await r.arrayBuffer());
  if (/^(POST|PATCH|PUT|DELETE)$/.test(req.method()) && /\/v1\/bookings\//.test(u.pathname)) writes.push(req.method() + ' ' + u.pathname.replace(/booking_[\w-]+/, ':id'));
  if (r.status >= 400 && u.pathname !== '/v1/pickup-time') refusals.push(req.method() + ' ' + u.pathname + ' → ' + r.status + ' ' + buf.toString().slice(0, 220));
  await route.fulfill({ status: r.status, headers: { 'content-type': r.headers.get('content-type') || 'application/json', 'access-control-allow-origin': '*' }, body: buf });
});
const page = await ctx.newPage();
const errors = [];
const NOISE = /Failed to load resource|XLSX is not defined|\/allotment_v2\/assets\//;
page.on('pageerror', (e) => { if (!NOISE.test(String(e))) errors.push('pageerror: ' + String(e.stack || e).slice(0, 300)); });
page.on('dialog', (d) => d.accept());

const fails = [];
const ok = (name, cond, got) => { console.log((cond ? '  ✓ ' : '  ✖ ') + name + (cond ? '' : '  → ' + (JSON.stringify(got) || '').slice(0, 600))); if (!cond) fails.push(name); };
const settle = (ms = 700) => page.waitForTimeout(ms);
const ev = (fn, arg) => page.evaluate(fn, arg);
const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const D2 = day(2), D3 = day(3);
const SHOT = process.env.SHOT_DIR;
const shot = async (n) => { if (SHOT) await page.screenshot({ path: `${SHOT}/${n}.png` }); };

const kl = await api('/v1/pickup-areas', { method: 'POST', body: JSON.stringify({ name: 'Nang Thong', zone: 'KL', time_group: 'kl-c1' }) });
const prof = await api('/v1/pickup-time-profiles', { method: 'POST', body: JSON.stringify({ name: 'T', from_date: day(-30), to_date: day(60) }) });
await api(`/v1/pickup-time-profiles/${prof.id}/times/r5/${kl.id}`, { method: 'PUT', body: JSON.stringify({ pickup_time: '07:50', pickup_time_end: '08:00' }) });
await api('/operations/deployments', { method: 'POST', body: JSON.stringify({ boat_id: 'b7', route_id: 'r5', service_date: D2, capacity: 34 }) });
// as the live booking: the header already moved to the hotel, the trip still self-arrive with the pier deadline
const made = await api('/v1/bookings', { method: 'POST', body: JSON.stringify({ agent_id: 'a_b2c', external_id: 'b2c_LOV-T1_1', voucher_ref: 'LOV-T1', lead_pax: 'Test Guest', lead_nationality: 'GB', total: 57850, pickup_area_id: kl.id, pickup_area: 'Nang Thong', pickup_zone: 'KL',
  hotel_name: 'Little Shore', dropoff_same: true, trips: [{ route_id: 'r5', date: D2, zone: 'NoTransfer', pickup_time_end: '08:30', pickup_at_pier: true, booking_mode: 'charter', charter_boat_id: 'b7', charter_price_mode: 'manual', charter_price_manual: 57850, pax: { ad_fr: 2, chd_fr: 1 } }] }) });
const read = () => api('/v1/bookings/' + made.id);
let b = await read();
ok('start: header KL, trip self-arrive', b.pickup_zone === 'KL' && b.trips[0].zone === 'NoTransfer' && b.trips[0].pickup_at_pier === true, b.trips[0]);
const total = b.total;

await page.goto(`http://127.0.0.1:${port}/allotment_v2.html#/booking`);
await page.waitForFunction(() => window.laOps && window.laOps.state.loaded, null, { timeout: 30000 });
await settle(1200);
await page.addStyleTag({ content: '#tdun-ov,#agol-ov{display:none!important}' });
await ev((i) => laOps.openBooking(i), made.id);
const id = await ev((i) => SB_BOOKINGS.find((x) => x.opsId === i || x.id === i).id, made.id);
const save = async () => { await ev(() => bookingV2SubmitBooking()); await settle(400); await ev(() => { const y = document.querySelector('#nbdiff-ask [data-ask=yes]'); if (y) y.click(); }); await settle(1800); };

console.log('[1] the same area picked again on the edit form');
await ev((i) => bookingV2EditBooking(i), id); await settle();
await ev(() => bookingV2AreaDDPick('pickup', '[KL \u00b7 Khao Lak] Nang Thong')); await settle(400);
const f = await ev(() => _bkV2.newBooking.trips.map((t) => [t.zone, t.pickupTime])[0]);
ok('the form shows KL and the area\'s time', f[0] === 'KL' && f[1] === '07:50-08:00', f);
await save(); b = await read();
ok('server: zone and time saved', b.trips[0].zone === 'KL' && b.trips[0].pickup_time === '07:50' && b.trips[0].pickup_time_end === '08:00' && b.trips[0].pickup_at_pier !== true, b.trips[0]);
ok('server: price, boat, pax and day as before', b.total === total && b.trips[0].charter_boat_id === 'b7' && b.trips[0].pax_total === 3 && b.trips[0].service_date === D2 && b.trips[0].charter_price_manual === 57850, b);
await ev((d) => { _bkV2.detailId = null; _bkV2.tab = 'bytrip'; _bkV2.filterDate = d; _bkV2.filterRoute = 'r5'; bookingV2Render(); }, D2); await settle(1500);
const txt = await ev(() => document.body.innerText);
ok('By trip: waits for a van, not own way to the pier', /Van\s*\n?\s*not assigned/.test(txt));
await shot('bytrip');

console.log('[2] a save that touches neither leaves the trip alone');
await ev((i) => bookingV2EditBooking(i), id); await settle();
await ev(() => bookingV2SetBookingField('roomNumber', '402')); await save();
const c = await read();
ok('server: room saved, trip unchanged', c.room_number === '402' && c.trips[0].zone === 'KL' && c.trips[0].pickup_time === '07:50' && c.total === total, c.trips[0]);
ok('no refusal, no page error', !refusals.length && !errors.length, [refusals, errors]);
console.log(fails.length ? `FAILED ${fails.length}` : 'ALL PASSED');
cleanup(); process.exit(fails.length ? 1 : 0);
