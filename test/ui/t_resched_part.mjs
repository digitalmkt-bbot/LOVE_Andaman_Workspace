// t_resched_part · §rsPart: move only some guests of a booking, against a REAL operation-backend (in-process store)
//
//   node test/ui/t_resched_part.mjs     (OPS_BACKEND_DIR = the operation_backend checkout · SHOT_DIR=<dir> keeps pictures)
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
const D1 = day(1), D2 = day(2), D3 = day(3), D4 = day(4);


// 6 adults, 3 children, 5 infants at 2,700 / 2,200 · 2 AD + 1 CHD + 1 INF are marked no-show and want another day
const rt = await api('/v1/rate-types', { method: 'POST', body: JSON.stringify({ name: 'Part test', routes: [{ route_id: 'r5', zones: { PK: { net: { ad_fr: 2700, chd_fr: 2200 } } } }] }) });
await api('/v1/agents/a01/rate-type', { method: 'PUT', body: JSON.stringify({ rate_type_id: rt.id }) });
for (const d of [day(0), D2, D3]) await api('/operations/deployments', { method: 'POST', body: JSON.stringify({ boat_id: 'b6', route_id: 'r5', service_date: d, capacity: 40 }) });
let made = 1;
const make = (over = {}) => api('/v1/bookings', { method: 'POST', body: JSON.stringify({ agent_id: 'a01', external_id: 'BK-TEST-' + (made++), voucher_ref: 'V-1', lead_pax: 'First Guest', hotel_name: 'Test Hotel', room_number: '1101',
  trips: [{ routeId: 'r5', date: day(0), zone: 'PK', pickup_time: '08:20', pickup_time_end: '08:30', pax: { ad_fr: 6, chd_fr: 3, inf_fr: 5 } }], ...over }) });
const b1 = await make(), b2 = await make({ voucher_ref: 'V-2', trips: [{ routeId: 'r5', date: D3, zone: 'PK', pax: { ad_fr: 2, chd_fr: 1 } }] });
const ck = `/operations/trip-ops/${b1.trips[0].id}/checkins`;
await api(ck + '/van/0/events', { method: 'POST', body: JSON.stringify({ type: 'no_show', reason_code: 'cancel_onsite', ad: 2, chd: 1, inf: 1, at: '09:01' }) });
await api(ck + '/pier/0/check-in', { method: 'POST', body: '{}' });      // the other 10 are at the pier

await page.goto(`http://127.0.0.1:${port}/allotment_v2.html#/booking`);
await page.waitForFunction(() => window.laOps && window.laOps.state.loaded, null, { timeout: 30000 });
await settle(1200);
await page.addStyleTag({ content: '#tdun-ov{display:none!important}' });      // today's "not arranged yet" alert is not what this is about
const SHOT = process.env.SHOT_DIR;
const shot = async (n) => { if (SHOT) await page.screenshot({ path: `${SHOT}/${n}.png` }); };
const open = async (b) => { await ev((id) => laOps.openBooking(id).then((bk) => bookingV2OpenDetail(bk.id)), b.id); await settle(900); };
const btn = (t) => page.click(`.bkv2-nb-topbar button:has-text("${t}")`);

console.log('[1] some guests, after a no-show');
await open(b1); await btn('Reschedule'); await settle(300);
let s = await ev(() => ({ part: getComputedStyle(document.querySelector('#rsp-part')).display, whole: getComputedStyle(document.querySelector('#rsp-whole')).display,
  n: ['ad_fr', 'chd_fr', 'inf_fr'].map((k) => +document.querySelector('#rsp-n-' + k).textContent), go: document.querySelector('#rsp-go').disabled }));
ok('a recorded no-show opens on "some guests", filled in 2 / 1 / 1', s.part !== 'none' && s.whole === 'none' && s.n.join() === '2,1,1' && s.go, s);
await page.fill('#bkr-newdate', D2); await settle(700);
await page.fill('#rsp-lead', 'Second Guest'); await page.fill('#rsp-reason', 'sick'); await settle(100);
s = await ev(() => ({ plan: document.querySelector('#rsp-plan').innerText, seat: document.querySelector('#rsp-seat').textContent, go: document.querySelector('#rsp-go').disabled, text: document.querySelector('#rsp-go').textContent }));
ok('preview shows both prices and the seats left', /15,200/.test(s.plan) && /7,600/.test(s.plan) && /22,800/.test(s.plan) && s.seat === 'ว่าง 40 ที่' && !s.go && /4 คน/.test(s.text), s);
ok('nothing saved yet', (await api('/v1/bookings/' + b1.id)).total === 22800);
await shot('1-dialog');
await page.click('[data-k="ad_fr"][data-d="1"]'); await settle(700);
s = await ev(() => ({ plan: document.querySelector('#rsp-plan').innerText, go: document.querySelector('#rsp-go').disabled }));
ok('a guest who was counted aboard is refused in the dialog', s.go && !/15,200/.test(s.plan) && s.plan.length > 5, s);
await shot('1b-refused');
await page.click('[data-k="ad_fr"][data-d="-1"]'); await settle(700);
await page.click('#rsp-go'); await page.waitForSelector('#rsp-open', { timeout: 8000 }); await settle(600);
await shot('2-result');
const o1 = await api('/v1/bookings/' + b1.id), link = (await api(`/v1/bookings/${b1.id}/splits`)).splits[0], n1 = await api('/v1/bookings/' + link.booking_id);
ok('server: 10 stay at 15,200, 4 move at 7,600', o1.pax === 10 && o1.total === 15200 && n1.pax === 4 && n1.total === 7600 && n1.trips[0].service_date === D2 && n1.lead_pax === 'Second Guest', { o1: o1.pax, n1: n1.pax });
ok('server: the original is 10 booked, 10 aboard', o1.trips[0].aboard.expected === 10 && o1.trips[0].aboard.lost.total === 0, o1.trips[0].aboard);
s = await ev((i) => { const f = (x) => SB_BOOKINGS.find((b) => b.opsId === x); const a = f(i.a), b = f(i.b); return { a: a && [a.total, a.trips[0].date, a.trips[0].pax], b: b && [b.total, b.trips[0].date, b.trips[0].pax] }; }, { a: b1.id, b: n1.id });
ok('screen: both bookings as the server holds them', s.a && s.b && s.a[0] === 15200 && s.a[1] === day(0) && s.a[2].ad_fr === 4 && s.b[0] === 7600 && s.b[1] === D2 && s.b[2].ad_fr === 2, s);
await page.click('#rsp-open'); await settle(1200);
s = await ev(() => (document.querySelector('[data-rsp]') || {}).innerText);
ok('the new booking links back', /แยกมาจาก/.test(s || '') && s.includes(o1.code) && n1.external_id === n1.code, s);
await shot('3-new');
await page.click('.rsp-chip'); await settle(1200);
s = await ev(() => (document.querySelector('[data-rsp]') || {}).innerText);
ok('and the original links to the new one', /เลื่อน 4 คนไป/.test(s || '') && s.includes(n1.code), s);
await shot('4-original');

console.log('[1b] a booking with its guests typed in');
const b3 = await make({ voucher_ref: 'V-3', lead_pax: 'Third Party', trips: [{ routeId: 'r5', date: D3, zone: 'PK', pax: { ad_fr: 4 } }], passengers: ['Guest A', 'Guest B', 'Guest C', 'Guest D'].map((name) => ({ name, type: 'AD' })) });
await open(b3); await btn('Reschedule'); await settle(300);
await page.click('#rsp-some'); await page.click('[data-k="ad_fr"][data-d="1"]'); await page.click('[data-k="ad_fr"][data-d="1"]'); await page.fill('#bkr-newdate', D2); await page.fill('#rsp-reason', 'x'); await settle(700);
const tick = (n) => page.click(`.rsp-nm:has-text("${n}")`);
await tick('Guest B'); await tick('Guest C'); await tick('Guest D'); await settle(100);
s = await ev(() => ({ go: document.querySelector('#rsp-go').disabled, c: document.querySelector('#rsp-nc').textContent }));
ok('3 names for 2 guests is stopped', s.go && /เกิน/.test(s.c), s);
await tick('Guest D'); await settle(100); await page.evaluate(() => document.querySelector('#rsp-names').scrollIntoView({ block: 'center' })); await shot('6-names');
ok('the first ticked name is the new lead', (await page.inputValue('#rsp-lead')) === 'Guest B');
await page.click('#rsp-go'); await page.waitForSelector('#rsp-close', { timeout: 8000 }); await page.click('#rsp-close'); await settle(500);
const o3 = await api('/v1/bookings/' + b3.id), n3 = await api('/v1/bookings/' + (await api(`/v1/bookings/${b3.id}/splits`)).splits[0].booking_id);
ok('server: the ticked names moved, the others stayed', o3.passengers.map((p) => p.name).join() === 'Guest A,Guest D' && n3.passengers.map((p) => p.name).join() === 'Guest B,Guest C' && n3.lead_pax === 'Guest B', { o: o3.passengers, n: n3.passengers });

console.log('[1d] §rsCot: a fee the guest pays is Cash on tour');
const b5 = await make({ voucher_ref: 'V-5', lead_pax: 'Stays Guest', trips: [{ routeId: 'r5', date: D3, zone: 'PK', pax: { ad_fr: 2 } }] });
await open(b5); await btn('Reschedule'); await settle(300);
await page.click('#rsp-some'); await page.click('[data-k="ad_fr"][data-d="1"]'); await page.fill('#bkr-newdate', D2); await page.fill('#rsp-lead', 'Moves Guest'); await page.fill('#rsp-reason', 'No show');
await page.selectOption('#rsp-fee', 'partial'); await page.fill('#rsp-amt', '1000'); await page.selectOption('#rsp-collect', 'separate'); await settle(700);
await page.evaluate(() => document.querySelector('#rsp-collect').scrollIntoView({ block: 'center' })); await shot('c1-dialog');
await page.click('#rsp-go'); await page.waitForSelector('#rsp-open', { timeout: 8000 }); await settle(600);
s = await ev(() => document.querySelector('#rsp-open').closest('.rsp-f').parentNode.innerText);
ok('the result says how much to collect', /Cash on tour .*1,000/.test(s), s); await shot('c2-result');
const n5 = await api('/v1/bookings/' + (await api(`/v1/bookings/${b5.id}/splits`)).splits[0].booking_id);
ok('server: 1,000 Cash on tour on the new booking', n5.cash_on_tour_amount === 1000 && n5.cash_on_tour_handling === 'separate', n5);
await page.click('#rsp-open'); await settle(1200); await shot('c3-new');
const b6 = await make({ voucher_ref: 'V-6', lead_pax: 'Whole Booking', trips: [{ routeId: 'r5', date: D3, zone: 'PK', pax: { ad_fr: 1 } }] });
await open(b6); await btn('Reschedule'); await settle(300);
await page.fill('#bkr-newdate', D2); await page.check('input[name="bkr-charge"][value="partial"]'); await page.fill('#bkr-amt', '800'); await page.check('input[name="bkr-collect"][value="separate"]'); await page.fill('#bkr-reason', 'No show'); await shot('c4-whole');
await page.click('button:has-text("Confirm reschedule")'); await settle(1500);
const n6 = await api('/v1/bookings/' + b6.id);
ok('server: a whole-booking fee too', n6.cash_on_tour_amount === 800 && n6.trips[0].service_date === D2, n6);
await ev((x) => { _bkV2.detailId = null; _bkV2.tab = 'bytrip'; _bkV2.filterDate = x; bookingV2Render(); }, D2); await settle(1800);
s = await ev(() => [...document.querySelectorAll('#bkv2-host tr')].filter((r) => /V-[56]/.test(r.innerText)).map((r) => r.innerText.replace(/\s+/g, ' ')));
ok('By trip shows each once, as COT', s.some((x) => /COT ฿1,000/.test(x)) && s.some((x) => /COT ฿800/.test(x)) && !s.some((x) => /เก็บสด/.test(x)), s);
await page.evaluate(() => [...document.querySelectorAll('.t2-cot')].pop().scrollIntoView({ block: 'center' })); await shot('c5-by-trip');

console.log('[1c] By trip: the two parts share a voucher and are not "maybe a duplicate"');
const badges = async (d, name) => { await ev((x) => { _bkV2.detailId = null; _bkV2.tab = 'bytrip'; _bkV2.filterDate = x; bookingV2Render(); }, d); await settle(1800); if (name) await shot(name);
  return ev(() => [...document.querySelectorAll('#bkv2-host span')].filter((e) => /^⚠ อาจซ้ำ$/.test(e.textContent.trim())).length); };
ok('no badge on the day they left', (await badges(day(0))) === 0);
ok('no badge on the new day', (await badges(D2, '7-by-trip')) === 0);
const kept = await ev(() => SB_BOOKINGS.filter((b) => b.splitRoot).map((b) => { const r = [b.id, b.splitRoot]; delete b.splitRoot; return r; }));
ok('(the badge is there without the link, so the checks above mean something)', (await badges(D2, '7b-before')) > 0);
await ev((k) => k.forEach(([id, r]) => { SB_BOOKINGS.find((b) => b.id === id).splitRoot = r; }), kept);
ok('the old screens still hold both', await ev((v) => SB_BOOKINGS.filter((b) => b.voucherRef === v).length === 2, 'V-1'));
const twice = await make({ voucher_ref: 'V-1', lead_pax: 'Typed Twice', trips: [{ routeId: 'r5', date: D2, zone: 'PK', pax: { ad_fr: 1 } }] });
await ev((id) => laOps.openBooking(id), twice.id);
s = await badges(D2, '8-by-trip-real-duplicate');
ok('a booking really entered again is flagged, and so is the part', s === 2, s);

console.log('[2] the whole booking, as before');
await open(b2); await btn('Reschedule'); await settle(300);
s = await ev(() => ({ part: getComputedStyle(document.querySelector('#rsp-part')).display, whole: getComputedStyle(document.querySelector('#rsp-whole')).display, on: document.querySelector('#rsp-all').className }));
ok('no no-show: opens on the whole booking', s.part === 'none' && s.whole !== 'none' && s.on === 'on', s);
await shot('5-whole');
await page.fill('#bkr-newdate', D2); await page.fill('#bkr-reason', 'test'); await page.click('#acct-modal button:has-text("Confirm reschedule")'); await settle(900); await idle();
const o2 = await api('/v1/bookings/' + b2.id);
ok('server: all 3 moved, no new booking', o2.trips[0].service_date === D2 && o2.pax === 3 && !(await api(`/v1/bookings/${b2.id}/splits`)).splits.length, o2.trips);

ok('no page errors', errors.length === 0, errors);
if (refusals.length) console.log('refusals:\n  ' + refusals.join('\n  '));
console.log(fails.length ? `\n✖ ${fails.length} failed` : '\n✓ all passed');
await browser.close(); srv.close(); backend.kill();
process.exit(fails.length ? 1 : 0);
