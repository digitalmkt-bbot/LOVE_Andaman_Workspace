// t_staff_friend · §staffFriend: Purpose "Friend Rate" on the staff account, against a REAL operation-backend (in-process store)
//
//   node test/ui/t_staff_friend.mjs     (OPS_BACKEND_DIR = the operation_backend checkout · SHOT_DIR=<dir> keeps pictures)
import { serve } from './_harness.mjs';
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OPS_DIR = process.env.OPS_BACKEND_DIR || 'D:/projects/operation-backend';
const PROD = /https:\/\/operationbackend-production\.up\.railway\.app/;

// ── local backend ──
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
const token = (await (await fetch(OPS + '/v1/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username: 'tester', password: 'pw' }) })).json()).access_token;
const api = async (p, init = {}) => {
  const r = await fetch(OPS + p, { ...init, headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json', ...(init.headers || {}) } });
  return r.status === 204 ? null : r.json();
};

// ── app ──
const { srv, port } = await serve();
const browser = await chromium.launch({ channel: 'chrome' });

const cleanup = () => {
  try { backend.kill(); } catch (_) {}
  try { srv.close(); } catch (_) {}
  try { browser.close(); } catch (_) {}
};
process.on('exit', cleanup);
process.on('SIGINT', () => { cleanup(); process.exit(1); });
process.on('SIGTERM', () => { cleanup(); process.exit(1); });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.addInitScript((t) => { try { sessionStorage.setItem('la_ops_token', t); } catch (_) {} }, token);
const calls = [], refusals = [];      // refusals: every 4xx/5xx the server answered the app (listed at the end)
await ctx.route(PROD, async (route) => {
  const req = route.request(), u = new URL(req.url());
  calls.push(req.method() + ' ' + u.pathname);
  // forward what the client means: its login, body type, and If-Match (lock writes and booking writes after
  // the create carry the version they read; operation-backend checks it · src/routes/operations.ts seat-lock
  // routes "Every write to one lock needs its version", c9bbf2d). Dropping it made every lock edit fail here.
  const hd = req.headers(), fwd = {};
  for (const k of ['authorization', 'content-type', 'if-match']) if (hd[k]) fwd[k] = hd[k];
  const r = await fetch(OPS + u.pathname + u.search, { method: req.method(), headers: fwd, body: ['GET', 'HEAD'].includes(req.method()) ? undefined : (req.postData() || undefined) });
  const buf = r.status === 204 ? Buffer.alloc(0) : Buffer.from(await r.arrayBuffer());
  if (r.status >= 400) refusals.push(req.method() + ' ' + u.pathname + ' → ' + r.status + ' ' + buf.toString().slice(0, 220));
  await route.fulfill({ status: r.status, headers: { 'content-type': r.headers.get('content-type') || 'application/json', 'access-control-allow-origin': '*' }, body: buf });
});
const page = await ctx.newPage();
const errors = [], dialogs = [];
const NOISE = /Failed to load resource|XLSX is not defined|\/allotment_v2\/assets\//;
page.on('pageerror', (e) => { if (!NOISE.test(String(e))) errors.push('pageerror: ' + String(e.stack || e).slice(0, 300)); });
page.on('console', (m) => { if (m.type() === 'error' && !NOISE.test(m.text())) errors.push('console: ' + m.text().slice(0, 300)); });
page.on('dialog', (d) => { dialogs.push(d.type() + ': ' + d.message().slice(0, 160)); d.type() === 'prompt' ? d.accept('Tester') : d.accept(); });

const fails = [];
const ok = (name, cond, got) => { console.log((cond ? '  ✓ ' : '  ✖ ') + name + (cond ? '' : '  → ' + (JSON.stringify(got) || "").slice(0, 400))); if (!cond) fails.push(name); };
const settle = (ms = 700) => page.waitForTimeout(ms);
const idle = () => page.evaluate(() => window.laOps.queue(() => null));      // every queued write has finished
const ev = (fn, arg) => page.evaluate(fn, arg);
const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const D2 = day(2);


const rate = (id, name, ad, chd) => api('/v1/rate-types', { method: 'POST', body: JSON.stringify({ ...(id ? { id } : {}), name, routes: [{ route_id: 'r5', zones: { NoTransfer: { net: { ad_th: ad, chd_th: chd, ad_fr: ad + 500, chd_fr: chd + 250 } } } }] }) });
const family = await rate(null, 'Staff Welfare', 1200, 1000);
const house = await api('/v1/agents', { method: 'POST', body: JSON.stringify({ code: 'STAFF', name: 'Staff / Welfare', company: { legal_name: 'Test', address: 'Test' }, market_id: 'th', rate_type_id: family.id, pay_type: 'invoice', vat_mode: 'none' }) });
if (!house.id) throw new Error('staff account: ' + JSON.stringify(house));
await api(`/v1/agents/${house.id}/rate-type`, { method: 'PUT', body: JSON.stringify({ rate_type_id: family.id }) });
const staff = await api('/v1/staff', { method: 'POST', body: JSON.stringify({ name: 'Khun Test', dept: 'Pier' }) });
await api('/operations/deployments', { method: 'POST', body: JSON.stringify({ boat_id: 'b6', route_id: 'r5', service_date: D2, capacity: 40 }) });

const boot = async () => {
  await page.goto(`http://127.0.0.1:${port}/allotment_v2.html#/booking`); await page.reload();
  await page.waitForFunction(() => window.laOps && window.laOps.state.loaded, null, { timeout: 30000 });
  await settle(1500);
  await page.addStyleTag({ content: '#tdun-ov{display:none!important}' });
};
const SHOT = process.env.SHOT_DIR;
const shot = async (n) => { if (SHOT) await page.screenshot({ path: `${SHOT}/${n}.png` }); };
const form = () => ev(() => { const s = [...document.querySelectorAll('select')].find((x) => [...x.options].some((o) => o.value === 'friend')); const f = s && [...s.options].find((o) => o.value === 'friend');
  const d = _bkV2.newBooking; return { friend: f && f.text, off: f && f.disabled, rt: d && d.rateTypeRef, trip: (bookingV2GetRTForTrip(d.trips[0]) || {}).id, addOn: (bookingV2AddOnRT() || {}).id, total: bookingV2CalcQuote().grandTotal }; });
const fresh = async () => {
  await ev((id) => { nav(document.querySelector('.nav-item[data-view="booking"]')); bookingV2NewBooking(); bookingV2SetBookingField('agentId', id); }, house.id);
  await ev(([id, date]) => { const d = _bkV2.newBooking; d.staffId = id; d.leadPax = 'Friend Guest'; d.leadNationality = 'TH'; d.pickupSelf = true; d.guides = { english: true };
    d.trips = [Object.assign({}, d.trips[0] || {}, { routeId: 'r5', date, bookingMode: 'seat', zone: 'NoTransfer', pax: { ad_th: 2, chd_th: 1 } })]; bookingV2Render(); }, [staff.id, D2]);
  await settle(1500);
};

console.log('[1] the Friend Rate is not set up yet');
await boot(); await fresh();
let s = await form();
ok('the choice is there but cannot be picked', s.off === true && /ยังไม่ได้ตั้งเรท/.test(s.friend), s);
ok('welfare is priced at the staff rate', s.rt === family.id && s.total === 3400, s);

console.log('[2] a friend booking');
await rate('rt_staff_friend', 'Staff Friend Rate', 1700, 1400);
await boot(); await fresh();
ok('the choice can be picked', (await form()).off === false);
const pick = async (v) => { await ev((x) => { const s = [...document.querySelectorAll('select')].find((y) => [...y.options].some((o) => o.value === 'friend')); s.value = x; s.dispatchEvent(new Event('change', { bubbles: true })); }, v); };
await pick('friend');
s = await form();
ok('the form prices it at the Friend Rate at once, before the server answers', s.rt === 'rt_staff_friend' && s.trip === 'rt_staff_friend' && s.addOn === 'rt_staff_friend' && s.total === 4800, s);
await settle(1200); s = await form();
ok('and the server says the same', s.total === 4800, s);
await shot('friend-form');
await ev(() => bookingV2CommitBooking('confirmed')); await idle(); await settle(1500);
let list = (await api('/v1/bookings?from=' + D2 + '&to=' + D2)).bookings || [];
let b = list.length ? await api('/v1/bookings/' + list[0].id) : {};
ok('saved at the Friend Rate', b.total === 4800 && b.staff_purpose === 'friend' && b.rate_type_ref === 'rt_staff_friend' && b.purpose === 'staff_welfare', { n: list.length, total: b.total, p: b.staff_purpose, rt: b.rate_type_ref, dialogs });

console.log('[3] editing it');
const edit = async () => { await ev((id) => laOps.openBooking(id).then((bk) => { bookingV2OpenDetail(bk.id); bookingV2EditBooking(bk.id); }), b.id); await settle(1500); };
await edit(); s = await form();
ok('opens at the Friend Rate, no rate warning', s.trip === 'rt_staff_friend' && s.total === 4800 && !(await ev(() => !!document.querySelector('.bkv2-rtkeep,.bkv2-rtdrift'))), s);
await pick('welfare'); await settle(1200); s = await form();
ok('back to welfare re-prices at the staff rate', s.rt === family.id && s.trip === family.id && s.total === 3400, s);
await pick('friend'); await settle(1200); s = await form();
ok('and to friend again', s.rt === 'rt_staff_friend' && s.total === 4800, s);
await pick('welfare'); await settle(1200);
await ev(() => bookingV2CommitBooking('confirmed')); await idle(); await settle(1500);
b = await api('/v1/bookings/' + b.id);
ok('the switch is saved with its price and rate', b.total === 3400 && b.staff_purpose === 'welfare' && b.rate_type_ref === family.id, { total: b.total, p: b.staff_purpose, rt: b.rate_type_ref, dialogs });
await edit(); await pick('friend'); await settle(1200);
await ev(() => bookingV2CommitBooking('confirmed')); await idle(); await settle(1500);
b = await api('/v1/bookings/' + b.id);
ok('welfare to friend is saved too', b.total === 4800 && b.rate_type_ref === 'rt_staff_friend', { total: b.total, rt: b.rate_type_ref, dialogs });

console.log('[4] the staff trips report');
await ev(() => { nav(document.querySelector('.nav-item[data-view="staff"]')); }); await settle(1000);
await ev((y) => { _staffYear = y; staffSetTab('trips'); }, +D2.slice(0, 4)); await settle(1500);
ok('names it Friend', await ev(() => [...document.querySelectorAll('.kpill')].some((e) => e.textContent.trim() === 'Friend')));
await shot('staff-trips');

console.log('dialogs:', dialogs); console.log('refusals:', refusals); console.log('errors:', errors);
ok('no page errors', !errors.length, errors);
console.log(fails.length ? `\n${fails.length} FAILED` : '\nall passed');
cleanup(); process.exit(fails.length ? 1 : 0);
