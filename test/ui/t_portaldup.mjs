// t_portaldup · §portalDup / §portalFill / §agentMade against a REAL operation-backend (in-process store)
//
//   node test/ui/t_portaldup.mjs     (OPS_BACKEND_DIR = the operation_backend checkout · SHOT_DIR=<dir> keeps pictures)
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

const rt = await api('/v1/rate-types', { method: 'POST', body: JSON.stringify({ name: 'Portal test', routes: [{ route_id: 'r5', zones: { NoTransfer: { net: { ad_fr: 2000, chd_fr: 1500 } }, PK: { net: { ad_fr: 2700, chd_fr: 2200 } } } }] }) });
await api('/v1/agents/a01/rate-type', { method: 'PUT', body: JSON.stringify({ rate_type_id: rt.id }) });
for (const d of [D2, D3]) await api('/operations/deployments', { method: 'POST', body: JSON.stringify({ boat_id: 'b6', route_id: 'r5', service_date: d, capacity: 40 }) });
await api('/v1/users', { method: 'POST', body: JSON.stringify({ username: 'agentlogin', password: 'portal-pass-1', name: 'Agent login', role: 'staff', can_edit: true, agent_id: 'a01', portal_only: true }) });
const agentTk = await login('agentlogin', 'portal-pass-1');
const mk = (tk, o) => api(tk === token ? '/v1/bookings' : '/v1/portal/bookings', { method: 'POST', body: JSON.stringify({ ...(tk === token ? { agent_id: 'a01' } : {}), lead_nationality: 'BR', guide_english: true, hotel_name: 'Andaman Embrace Patong', trips: [{ route_id: 'r5', date: D2, pax: { ad_fr: 2, chd_fr: 1 } }], ...o }) }, tk);
const pa = await api('/v1/pickup-areas', { method: 'POST', body: JSON.stringify({ name: 'Patong', zone: 'PK', time_group: 'patong' }) });
const area = { pickup_area_id: pa.id, pickup_area: 'Patong', pickup_zone: 'PK' };
const staff = await mk(token, { external_id: 'BK-T-1', voucher_ref: 'AS-1', lead_pax: 'Same Guest', ...area, trips: [{ route_id: 'r5', date: D2, zone: 'PK', pax: { ad_fr: 2, chd_fr: 1 } }] });
const full = async (b) => api('/v1/bookings/' + b.id);
const copy = await full(await mk(agentTk, { voucher_ref: 'AS-1', lead_pax: 'Same Guest' }));
const lone = await full(await mk(agentTk, { voucher_ref: 'AS-2', lead_pax: 'New Guest', trips: [{ route_id: 'r5', date: D3, pax: { ad_fr: 2, chd_fr: 1 } }] }));
ok('server: portal bookings wait for approval', copy.status === 'pending_approval' && lone.status === 'pending_approval' && lone.approvals[0].reason === 'agent_portal', [copy.status, lone.status, lone.approvals]);

await page.goto(`http://127.0.0.1:${port}/allotment_v2.html#/booking`);
await page.waitForFunction(() => window.laOps && window.laOps.state.loaded, null, { timeout: 30000 });
await settle(1200);
await page.addStyleTag({ content: '#tdun-ov,#agol-ov{display:none!important}' });
await ev(([a, b, c]) => Promise.all([a, b, c].map((i) => laOps.openBooking(i))), [staff.id, copy.id, lone.id]);
const local = (id) => ev((i) => SB_BOOKINGS.find((b) => b.opsId === i || b.id === i).id, id);

console.log('[1] the copy of a booking staff keyed');
const cid = await local(copy.id), lid = await local(lone.id);
await ev((i) => bookingV2ApprAsk(i, 'approve'), cid); await settle(500);
let s = await ev(() => ({ sheet: !!document.getElementById('bkpd-go'), text: (document.querySelector('#apk-ov') || {}).innerText }));
ok('Approve opens the side-by-side sheet first', s.sheet && s.text.includes(staff.code) , s);
await shot('1-compare');
await page.click('#bkpd-go'); await settle(1200);
let c1 = await api('/v1/bookings/' + copy.id), s1 = await api('/v1/bookings/' + staff.id);
ok('server: the copy is closed, the staff booking untouched', c1.status === 'rejected' && s1.status === staff.status && s1.total === staff.total, [c1.status, s1.status]);
ok('server: the note names the kept booking', JSON.stringify(c1.approvals).includes('Duplicate of ' + staff.code), c1.approvals);

console.log('[1b] §portalDupFill: what the kept booking lacks is filled in from the copy');
const thin = await mk(token, { external_id: 'BK-T-3', voucher_ref: 'AS-3', lead_pax: 'Ilieva Slavcheva', lead_nationality: 'BG', hotel_name: 'Thavorn Beach Village', ...area, trips: [{ route_id: 'r5', date: D2, zone: 'PK', pax: { ad_fr: 2 } }] });
const rich = await full(await mk(agentTk, { voucher_ref: 'AS-3', lead_pax: 'Ms.Slavena Vativa', hotel_name: 'Pick up time 08.20-08.30', room_number: '402', lead_phone: '359898857771', lead_email: 'Vatova slavena@@gmail.com', notes: '-\nPickup location: Pick up time 08.20-08.30', trips: [{ route_id: 'r5', date: D2, pax: { ad_fr: 2 } }] }));
await ev(([a, b]) => Promise.all([a, b].map((i) => laOps.openBooking(i))), [thin.id, rich.id]);
const rid = await local(rich.id), before = await api('/v1/bookings/' + thin.id);
await ev((i) => bookingV2PortalDupOpen(i), rid); await settle(600);
s = await ev(() => ({ box: Object.fromEntries([...document.querySelectorAll('#apk-ov [data-f]')].map((x) => [x.dataset.f, x.value])), go: document.getElementById('bkpd-go').innerText, hotel: [...document.querySelectorAll('#apk-ov tr.d')].map((x) => x.innerText).join('|') }));
ok('only the blanks are boxes; a broken e-mail and a time as hotel are not taken', JSON.stringify(s.box) === JSON.stringify({ room_number: '402', lead_phone: '359898857771', lead_email: '' }) && /เติม/.test(s.go) && !/Pick up/.test(s.hotel), s);
await shot('4-gaps');
await page.fill('#apk-ov [data-f=lead_email]', 'a@@b.com');
ok('a broken e-mail typed in holds the button', await ev(() => document.getElementById('bkpd-go').disabled));
await page.fill('#apk-ov [data-f=lead_email]', '');
// a refused save closes nothing
await ev(() => { window.__bw = laOps.bookingWrite; laOps.bookingWrite = () => Promise.reject(Object.assign(new Error('refused'), { code: 'x' })); });
await page.click('#bkpd-go'); await settle(700);
s = await ev(() => { laOps.bookingWrite = window.__bw; const g = document.getElementById('bkpd-go'); return { open: !!g, on: g && !g.disabled }; });
ok('a refused save: sheet stays, the copy still waits', s.open && s.on && (await api('/v1/bookings/' + rich.id)).status === 'pending_approval', s);
await ev(() => document.querySelectorAll('#la-fail-ov,.la-fail').forEach((x) => x.remove()));
writes.length = 0;
await ev(() => document.getElementById('bkpd-go').click()); await settle(1500);
const t1 = await api('/v1/bookings/' + thin.id), r1 = await api('/v1/bookings/' + rich.id);
ok('one PATCH, then the copy closed', writes.join() === 'PATCH /v1/bookings/:id,POST /v1/bookings/:id/reject' && r1.status === 'rejected', [writes, r1.status]);
ok('server: room and phone filled, the rest as before', t1.room_number === '402' && t1.lead_phone === '359898857771' && !t1.lead_email && ['status', 'total', 'hotel_name', 'lead_nationality', 'lead_pax', 'pickup_area_id'].every((f) => t1[f] === before[f]) && JSON.stringify(t1.trips.map((t) => [t.route_id, t.service_date, t.pax, t.zone])) === JSON.stringify(before.trips.map((t) => [t.route_id, t.service_date, t.pax, t.zone])), t1);
ok('the page shows the filled room', await ev((i) => { const b = SB_BOOKINGS.find((x) => x.opsId === i || x.id === i); return b.roomNumber === '402' && b.leadPhone === '359898857771'; }, thin.id));

console.log('[2] a new portal booking: area and price on the Approve sheet');
await ev((i) => bookingV2ApprAsk(i, 'approve'), lid); await settle(1200);
s = await ev(() => { const g = document.getElementById('apk-go'), a = document.getElementById('pf-area'); return { area: a && a.value, off: g && g.disabled, text: (document.querySelector('#apk-ov') || {}).innerText }; });
ok('area taken from the same hotel, price from the agent rate', s.area === pa.id && s.off === false && /7,600/.test(s.text), s);
await shot('2-fill');
writes.length = 0;
await page.click('#apk-go'); await settle(1500);
const l1 = await api('/v1/bookings/' + lone.id);
ok('one PATCH, then one approve', writes.join() === 'PATCH /v1/bookings/:id,POST /v1/bookings/:id/approve', writes);
ok('server: confirmed with area, zone and 7,600', l1.status === 'confirmed' && l1.total === 7600 && l1.pickup_area_id === pa.id && l1.pickup_zone === 'PK' && l1.trips[0].zone === 'PK', { st: l1.status, total: l1.total, area: l1.pickup_area_id, z: l1.pickup_zone, t: l1.trips[0] });
ok('server: still known as an agent\'s own booking', l1.approvals.some((a) => a.reason === 'agent_portal' && a.status === 'approved'), l1.approvals);
await ev((d) => { _bkV2.tab = 'bytrip'; _bkV2.filterDate = d; _bkV2.filterRoute = 'r5'; bookingV2Render(); }, D3); await settle(1500);
s = await ev(() => { const m = document.querySelector('.t2-made'); return { t: m && m.innerText, td: m && m.closest('td').cellIndex, nozone: /ยังไม่มีโซนรับ/.test(document.body.innerText) }; });
ok('By trip: the mark is under the voucher number', /Agent/.test(s.t || '') && s.td === 0 && !s.nozone, s);
await shot('3-bytrip');
// Compact and Layer clip the voucher cell to one line; the mark was lost there once (owner, 2026-12-23)
for (const v of ['compact', 'layer', 'classic']) {
  await ev((m) => btcSet(m), v); await settle(1200);
  s = await ev(() => { const m = document.querySelector('.t2-made'); if (!m) return null; const r = m.getBoundingClientRect(), c = m.closest('td').getBoundingClientRect(), n = m.closest('td').querySelector('.t2-vch').getBoundingClientRect(); return { top: r.top - c.top, below: r.top >= n.bottom - 3, inside: r.bottom <= c.bottom && r.left >= c.left && r.left + 20 <= c.right, h: r.height }; });
  ok('By trip ' + v + ': the mark is seen in full, under the number', !!s && s.inside && s.below && s.h > 8, s);
}

console.log('[3] §portalSaveAppr: an edit is not an approval, and the page says so');
const ed = await full(await mk(agentTk, { voucher_ref: 'AS-4', lead_pax: 'Rayan Kobayssi', trips: [{ route_id: 'r5', date: D3, pax: { ad_fr: 4 } }] }));
await ev((i) => laOps.openBooking(i), ed.id);
const eid = await local(ed.id);
await ev(() => { window.__toasts = []; const f = window.laSaveToast; window.laSaveToast = (o) => { window.__toasts.push((o.title || '') + '|' + (o.status || '')); return f(o); }; });
await ev((i) => bookingV2EditBooking(i), eid); await settle(1500);
await ev((a) => { const d = _bkV2.newBooking; d.pickupAreaId = a.id; d.pickupArea = 'Patong'; d.pickupZone = 'PK'; d.trips.forEach((t) => { t.zone = 'PK'; }); d.leadNationality = 'US'; bookingV2CommitBooking('confirmed'); }, pa); await settle(2000);
const e1 = await api('/v1/bookings/' + ed.id);
s = await ev(() => ({ toasts: window.__toasts, sheet: (document.querySelector('#apk-ov') || {}).innerText, off: (document.getElementById('apk-go') || {}).disabled }));
ok('server: the edit is saved, the booking still waits', e1.status === 'pending_approval' && e1.lead_nationality === 'US' && e1.pickup_area_id === pa.id, [e1.status, e1.lead_nationality, e1.pickup_area_id]);
ok('no notice says CONFIRMED', s.toasts.length && !s.toasts.some((t) => /\|CONFIRMED|SERVER/.test(t)), s.toasts);
ok('the Approve sheet opens by itself, ready to press', /ยังไม่ Confirmed/.test(s.sheet || '') && s.off === false, s);
await shot('5-after-edit');
await page.click('#apk-go'); await settle(1200);
ok('server: approved from that sheet', (await api('/v1/bookings/' + ed.id)).status === 'confirmed');

ok('the server refused nothing', !refusals.length, refusals);
ok('no page errors', !errors.length, errors);
console.log(fails.length ? `\n${fails.length} FAILED` : '\nall ok');
cleanup(); process.exit(fails.length ? 1 : 0);
