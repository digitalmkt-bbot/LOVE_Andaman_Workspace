// t_vue7h · Booking › By trip · date in Vue, Phase 7h: the add-on cell's money windows and the Pay window's slips, against legacy's By trip
// on the SAME fake server answers.
//   npm run build:vue && node test/ui/t_vue7h.mjs
// One day, one programme, three bookings: Anna with two on-tour sales (a cash one, one to collect on the day), Ben with an upgrade sale,
// Eve with a partly paid invoice. The fake server keeps its own state (sales, upgrades, files) and answers each write as operation-backend
// does (the sale, the booking); it starts again from the same data before each side.
// [1] the Extra window (legacy bookingV2ExtraAdd → bookingV2ExtraRender; ops/36): its text on open (GET …/tour-sales), + เพิ่มรายการ
//     (cash; card with a slip upload; split cash + card with the no-slip question; cash on tour), ✎ edit (PATCH), ✓ collect (the question,
//     POST …/collect), ✕ (DELETE), a refusal (the form stays as typed) · same text, same questions, same method / path / If-Match / body.
// [2] the upgrade-sale window (legacy bookingV2UpgradeOpen → bookingV2UpgradeRender; ops/40 planEdit): its text, + เพิ่มอัพเกรด (POST
//     …/upgrades, the whole item), ✎ edit (PATCH …/upgrades/{id}, the changed fields), ✕ (DELETE), booking_closed → edit_anyway, a refusal.
// [3] the Pay window's แนบสลิปการรับเงินนี้ (ops/38 bookingV2PaySlipPick; ops/30 bookingV2PayDoRecord): the file up, the booking slip, the
//     payment naming it (slip_ids) and the booking-level link off again.
// [5] an agent's colour from the Agency cell (legacy bookingV2AgentColorEdit → ops/16 setColour): the popover's text, a standard colour,
//     สีอัตโนมัติ, Alt-click, a refusal · PATCH /v1/agents/{id} {color}.
// [4] the chips open the same windows; what stays legacy's opens legacy By trip · no page or Vue errors.
// (a partner booking's undo on a closed trip is t_vue7e [5c])
// §afterSave: the fake server is the shared one (test/ui/lib/fakeOpsApply.mjs §sales): each yes changes its data (the sale, the upgrade, the
// invoice, the agent's colour); after it, legacy's redrawn day and Vue's are compared line by line (the cards and each row's agency colour,
// Add-on / Pay / Total cells and chip titles), and the change must show in the row it was made on.
import fs from 'node:fs';
import path from 'node:path';
import { open, goView, ROOT } from './_harness.mjs';
import { installFake, settle, sameAfter, dayCards, logSkipped } from './lib/fakeOpsApply.mjs';

if (!fs.existsSync(path.join(ROOT, 'js/vue/booking-vue.js'))) { console.log('✖ js/vue/booking-vue.js missing · run npm run build:vue first'); process.exit(1); }

const { page, errors, close } = await open({ width: 1900, height: 1400 });
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✖ ') + m); if (!c) fails++; };
await installFake(page);

const fx = await page.evaluate(() => {
  document.getElementById('la-login')?.remove();
  const O = window.laOps;
  const ymd = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const day = (n) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + n); return ymd(d); };
  const D1 = day(5);
  const fam = (rid) => (typeof bookingV2RouteFamily === 'function' && bookingV2RouteFamily(rid)) || null;
  const isLand = (r) => typeof laIsLandRoute === 'function' && laIsLandRoute(r);
  const rA = ROUTES.find((r) => /Similan Islands by Speedboat/.test(r.name) && !isLand(r.id));
  const bA = BOATS.find((b) => b.id === 'b1');
  const ags = SB_AGENTS.filter((a) => a && a.id && a.name && a.id !== 'a_b2c').slice(0, 2);
  ags.forEach((a) => { a.payType = 'invoice'; });
  // every agent's colour set, so legacy's "colours in use" (SB_AGENTS) and the server's agents (GET /v1/agents color) are the same list
  const agCol = SB_AGENTS.map((a) => (typeof bookingV2AgentColor === 'function' ? bookingV2AgentColor(a.id) : null));
  SB_AGENTS.forEach((a, i) => { a.color = agCol[i]; });
  window.__agents = SB_AGENTS.map((a, i) => [a, agCol[i]]);
  const areas = (typeof SB_PICKUP_AREAS !== 'undefined' ? SB_PICKUP_AREAS : []).filter((a) => a && a.id && a.name);
  const areaPK = areas.find((a) => a.zone === 'PK') || areas[0];
  const T = D1 + 'T01:10:00Z';
  const H = (ad, chd, inf, foc) => ({ ad, chd, inf, foc, total: ad + chd + inf + foc });
  let seq = 0;
  const bk = (o) => {
    seq++;
    const id = 'srv-' + seq, ext = 'BK-T7H' + String(100 + seq);
    const t = { id: 't' + seq, route_id: rA.id, service_date: D1, booking_mode: 'seat', pax: { ad_fr: 2 }, pax_total: 2, zone: 'PK', pickup_text: '07:15-07:30', subtotal: 1000,
      operations: { boat_id: 'b1', boat_splits: [], van_parts: [], checkins: { van: [], pier: [] }, turn_back: null } };
    return Object.assign({ id, external_id: ext, code: ext, status: 'confirmed', version: 3, agent_id: ags[0].id, voucher_ref: 'VC7H' + seq,
      lead_pax: 'Guest ' + seq, hotel_name: 'Hotel ' + seq, room_number: '', pickup_area_id: areaPK && areaPK.id, pickup_area: areaPK && areaPK.name, pickup_zone: 'PK',
      pickup_self: false, total: 1000, owed: 1000, passengers: [], add_ons: [], payment_state: 'none', fee_items: [], reschedules: [], upgrades: [], slips: [], trips: [t],
      reconfirm: { status: 'done', via: 'list', at: T, by: 'Nok', sent: false }, is_b2c_legacy: false, is_internal: false, is_company: false, internal_free: false }, o);
  };
  const B0 = [
    bk({ lead_pax: 'Anna Extra' }),
    bk({ lead_pax: 'Ben Upgrade', upgrades: [{ id: 'up_100', label: 'Boat upgrade (speedboat)', sell_price: 1500, to_company: 1000, commission: 500, seller: 'Nok', note: null, collected: false,
      settle: 'pending', method: 'cash', fee_pct: 0, fee: 0, customer_paid: 1500, at: T, slips: [] }] }),
    bk({ lead_pax: 'Eve Pay', payment_state: 'partial', invoice: { id: 'inv-e', number: 'INV-7H3', kind: 'booking', fee_type: null, status: 'partial', total: 1000, paid: 400, balance: 600, received: 400 } }),
  ];
  const sale0 = (o) => Object.assign({ booking_id: 'srv-1', trip_date: D1, qty: 1, to_company: 0, seller: null, method: 'cash', split: null, fee_pct: 0, fee: 0, settle: 'done', covered_by_pier: false,
    collected_at: null, collected_by: null, sold_at: T, slips: [] }, o);
  const TS0 = [sale0({ id: 'ts-1', service: 'Snorkel gear', qty: 2, unit_price: 150, total: 300, to_company: 100, commission: 200, seller: 'Nok', customer_paid: 300 }),
    sale0({ id: 'ts-2', service: 'Photos / video', unit_price: 300, total: 300, commission: 300, method: 'cot', settle: 'pending', customer_paid: 0 })];
  // §afterSave · the server's data, by reference: the shared fake server (test/ui/lib/fakeOpsApply.mjs §sales) applies each write to it and
  // __fake.restore() puts it back in place before each side
  const B = JSON.parse(JSON.stringify(B0)), TS = JSON.parse(JSON.stringify(TS0)), FILES = {};
  window.__B = B;
  window.__resetData = () => window.__fake.restore();
  const zeroPrep = { languages: {}, veg: 0, vegan: 0, halal: 0, allergy: 0, large_luggage: 0, longtail_join: 0, longtail_charter: 0, transfer_pax: 0 };
  const row = (b) => { const t = b.trips[0]; return { booking_id: b.id, code: b.code, lead_pax: b.lead_pax, trip_id: t.id, booking_mode: 'seat', pax: H(2, 0, 0, 0), lt_join_pax: 0, lt_charter_boats: 0, transfer_pax: 0,
    other_trips: [], other_trips_pick: null, amount: 1000, pickup_time: null, pickup_time_end: null, pickup_at_pier: false, pickup_text: t.pickup_text, vehicle_line: '', special_request: '', payment_status: '' }; };
  const byTrip = () => ({ date: D1, land: false, day: { bookings: 3, pax: H(6, 0, 0, 0), pending_approval: { bookings: 0, pax: 0 } },
    routes: [{ route_id: rA.id, route_name: rA.name, family_id: (fam(rA.id) || {}).id || null, pier: rA.pier, departs: (rA.times || [])[0] || null, bookings: 3, pax: H(6, 0, 0, 0), seat_pax: 6, charter_pax: 0,
      pending_approval: { bookings: 0, pax: 0 }, prep: zeroPrep, rows: B.map(row), unassigned: { boat: { bookings: 0, pax: 0 }, van: { bookings: 0, pax: 0 } },
      boats: [{ boat_id: bA.id, boat_name: bA.name, pax: 6, pax_by_type: { ad: 6, chd: 0, inf: 0, foc: 0 }, capacity: +bA.cap, over: false, over_by: 0, ovn_hold: null, charter: false }],
      cancelled: null, cancelled_trip: { bookings: 0, pax: H(0, 0, 0, 0), pending: 0 }, checkin_lost: { ...H(0, 0, 0, 0), bookings: 0, booked: 0 } }],
    warnings: { boat: { bookings: 0, pax: 0, by_route: [] }, van: { bookings: 0, pax: 0, by_route: [] }, reconfirm: { bookings: 0, pax: 0, by_route: [] } },
    ovn_holds: [], cancelled_trip: { bookings: 0, pax: 0, pending: 0, by_route: [] } });
  const avail = { route_id: rA.id, service_date: D1, open: true, deployed_capacity: +bA.cap, booked_pax: 6, charter_pax: 0, locked_pax: 0, available_seats: +bA.cap - 6, unlimited: false,
    deployments: [{ boat_id: bA.id, capacity: +bA.cap, license_pax: bA.licensePax || +bA.cap, chartered: false }] };
  Object.keys(TRIPS).forEach((k) => { delete TRIPS[k]; });
  TRIPS[D1] = { [bA.id]: { route: rA.id, type: 'normal', booked: 0 } };
  if (typeof BOAT_CAP_OVR !== 'undefined') Object.keys(BOAT_CAP_OVR).forEach((k) => { delete BOAT_CAP_OVR[k]; });
  SB_BOOKINGS.length = 0;
  if (typeof SB_SEAT_LOCKS !== 'undefined') SB_SEAT_LOCKS.length = 0;
  if (typeof SB_INVOICES !== 'undefined') SB_INVOICES.length = 0;
  if (typeof SB_EXTRAS !== 'undefined') SB_EXTRAS.length = 0;
  if (typeof SB_WEATHER_CLOSURES !== 'undefined') SB_WEATHER_CLOSURES.length = 0;
  const names = {
    routes: ROUTES.map((r) => ({ id: r.id, name: r.name, kind: isLand(r.id) ? 'land' : 'marine', pier: r.pier || null, family_id: (fam(r.id) || {}).id || null, sort: r.sort ?? null, times: r.times || [],
      days: [{ date: D1, open: typeof bookingV2IsRouteOpenOn === 'function' ? !!bookingV2IsRouteOpenOn(r.id, D1) : true }] })),
    families: (window._BKV2_FAMILIES || []).map((f, i) => ({ id: f.id, name: f.name, color: f.color, sort: i })),
    agents: SB_AGENTS.map((a) => ({ id: a.id, name: a.name, code: a.code, pay_type: a.payType || null, color: typeof bookingV2AgentColor === 'function' ? bookingV2AgentColor(a.id) : null })),
    boats: BOATS.map((b) => ({ id: b.id, name: b.name, capacity: b.cap })),
    areas: areas.map((a) => ({ id: a.id, name: a.name, zone: a.zone || null, active: true })),
  };
  window.__log = [];
  const inRange = (d, q) => (!q.from || d >= q.from) && (!q.to || d <= q.to);
  const answer = (p, q) => {
    q = q || {};
    if (p === '/operations/by-trip') return q.date === D1 && q.land !== 'true' ? byTrip() : { date: q.date, land: q.land === 'true', day: { bookings: 0, pax: H(0, 0, 0, 0), pending_approval: { bookings: 0, pax: 0 } }, routes: [], warnings: {}, ovn_holds: [], cancelled_trip: { bookings: 0, pax: 0, pending: 0, by_route: [] } };
    if (p === '/v1/bookings' && q.from) return { bookings: B.filter((b) => b.trips.some((t) => inRange(t.service_date, q))), next_cursor: null };
    if (/^\/v1\/bookings\/(srv-|BK-)[^/]*$/.test(p)) { const id = decodeURIComponent(p.slice(13)); return B.find((b) => b.id === id || b.external_id === id) || null; }
    if (/^\/v1\/bookings\/[^/]+\/history$/.test(p)) return { history: [] };
    const mt = /^\/v1\/bookings\/([^/]+)\/tour-sales$/.exec(p); if (mt) return { tour_sales: TS.filter((s) => s.booking_id === decodeURIComponent(mt[1])) };
    if (p === '/v1/tour-sales') return { tour_sales: TS.map((s) => Object.assign({ day: s.trip_date }, s)) };
    if (p === '/v1/sales') return { sales: [{ id: 'sp1', name: 'Nok', active: true }, { id: 'sp2', name: 'Old', active: false }] };
    if (p === '/v1/weather-closures') return { weather_closures: [] };
    if (p === '/v1/pfm') return { rows: [] };
    if (p === '/v1/seat-locks') return { seat_locks: [], summary: {} };
    if (p === '/operations/van-board') return { date: q.date, routes: [] };
    if (p === '/operations/vans') return { vans: [] };
    if (p === '/v1/availability') return { days: [avail].filter((a) => inRange(a.service_date, q)) };
    if (p === '/v1/routes') return { routes: names.routes };
    if (p === '/v1/route-families') return { families: names.families };
    if (p === '/v1/agents') return { agents: names.agents };
    if (p === '/v1/boats') return { boats: names.boats };
    if (p === '/v1/pickup-areas') return { areas: names.areas };
    // §afterSave · legacy's finance store reloads after a change (30-ops-money loadAll): the invoices the bookings carry now
    if (p === '/v1/invoices') return window.__fake.invoices(q);
    if (p.startsWith('/v1/invoices/') && p.indexOf('/', 13) < 0 && p !== '/v1/invoices/candidates') return window.__fake.invoice(decodeURIComponent(p.slice(13))) || null;
    if (p === '/v1/deposits') return { deposits: [] };
    if (p === '/v1/refunds') return { refunds: [] };
    if (p === '/v1/manifest') return { ...avail, bookings: [], pending_approval: [], rescheduled_away: [] };
    if (p === '/v1/bookings/calendar') return { days: [], stats: { pax: 0, bookings: 0, confirmed: 0, confirmed_pax: 0, unconfirmed: 0, unconfirmed_pax: 0, foc_waiting_bookings: 0, avg_per_day: 0, avg_per_week: 0, weeks_in_month: 5, busiest: null, quietest: null, revenue: 0, today: null }, route_avgs: [], matrix: null };
    return null;
  };
  window.LA_LEGACY_UNAVAILABLE = true;
  O.enabled = () => true; O.state.loaded = true;
  O.get = (p, q) => { window.__log.push('GET ' + p + (q && Object.keys(q).length ? ' ' + Object.keys(q).sort().join(',') : '')); const a = answer(p, q); return Promise.resolve(a ? JSON.parse(JSON.stringify(a)) : {}); };
  // the write side: every write recorded (laOps and the attachment transport's laOpsFetch alike); __reply decides the answer, else the fake server
  window.__sent = []; window.__fails = []; window.__wrote = []; window.__reply = null;
  const record = (m, p, b, h) => {
    window.__sent.push({ m, p, b: JSON.parse(JSON.stringify(b ?? null)), h: Object.assign({}, h || {}) });
    return window.__reply ? window.__reply(m, p, b) : window.__defReply(m, p, b);
  };
  const send = (m, p, b, h) => { const r = record(m, p, b, h); return r instanceof Error ? Promise.reject(r) : Promise.resolve(JSON.parse(JSON.stringify(r ?? {}))); };
  window.laOpsFetch = (url, opts) => {
    const u = new URL(url, 'http://x'); const m = ((opts && opts.method) || 'GET').toUpperCase();
    if (m !== 'GET') {
      let b = null; try { b = opts.body ? JSON.parse(opts.body) : null; } catch (_) {}
      const r = record(m, u.pathname, b, {});
      const bad = r instanceof Error;
      return Promise.resolve({ ok: !bad, status: bad ? r.status : 200, json: () => Promise.resolve(bad ? { message: r.message, code: r.code } : r), text: () => Promise.resolve(JSON.stringify(bad ? { message: r.message, code: r.code } : (r ?? {}))) });
    }
    const q = {}; u.searchParams.forEach((v, k) => { q[k] = v; }); window.__log.push('FETCH ' + u.pathname + ' ' + Object.keys(q).sort().join(',')); const a = answer(u.pathname, q);
    return Promise.resolve({ ok: !!a, status: a ? 200 : 404, json: () => Promise.resolve(a ? JSON.parse(JSON.stringify(a)) : {}), text: () => Promise.resolve(JSON.stringify(a || {})), blob: () => Promise.resolve(new Blob(['x'])) });
  };
  O.call = (m, p, b, h) => send(m, p, b, h);
  O.post = (p, b) => send('POST', p, b);
  O.del = (p) => send('DELETE', p, undefined);
  O.bookingWrite = (m, p, bk, b) => send(m, p, b, bk && bk.opsVersion != null ? { 'If-Match': '"' + bk.opsVersion + '"' } : {});
  O.fail = (title, e) => { window.__fails.push(title + ' · ' + (e && e.message)); };
  const w0 = O.wrote; O.wrote = (k) => { window.__wrote.push(k); return w0(k); };
  window.__err = (status, code, message) => Object.assign(new Error(message), { status, code, body: { message, code } });
  // the fake operation-backend: every write applied as the server applies it (the shared §sales handlers: a tour sale / an upgrade sale as
  // the server keeps it, a file, a booking slip, a payment on the invoice, an agent's colour)
  window.__defReply = (m, p, b) => { const a = window.__fake.apply(m, p, b || {}); return a !== undefined ? a : {}; };
  window.__fake.use({ B, TS, FILES, agents: names.agents, ctr: { n: 0 } }, { now: T });
  try { localStorage.setItem('la_bt_view', 'classic'); } catch (_) {}
  return { D1, rA: rA.id };
});
console.log('day', fx.D1, '· route', fx.rA);

const dialogs = [];
let accept = true;
page.on('dialog', (d) => { dialogs.push(d.type() + ': ' + d.message()); void (accept || d.type() === 'alert' ? d.accept() : d.dismiss()); });
const reset = () => page.evaluate(() => { window.__sent = []; window.__fails = []; window.__wrote = []; window.__reply = null; window.__log = []; }).then(() => { dialogs.length = 0; accept = true; });
const state = () => page.evaluate(() => ({ sent: window.__sent, fails: window.__fails, wrote: window.__wrote, reads: window.__log.filter((x) => /by-trip|tour-sales/.test(x)) }));
// a new upgrade sale's id is the clock (up_<ms>) and a file's base64 is the same file: both kept, the id masked
const reqStr = (a) => a.map((r) => r.m + ' ' + r.p + ' ' + (r.h['If-Match'] || '-') + ' ' + JSON.stringify(r.b).replace(/"up_\d{10,}"/g, '"up_<ms>"')).join(' ‖ ');
const cmp = (label, L, V) => {
  const a = JSON.stringify(L), b = JSON.stringify(V);
  if (a === b) { ok(true, label); return; }
  console.log('        legacy: ' + String(a).slice(0, 900) + '\n        vue:    ' + String(b).slice(0, 900));
  ok(false, label);
};

async function legacyDay() {
  await page.evaluate(() => { try { acctModalClose(); } catch (_) {} window.__resetData(); });
  // §afterSave · legacy's finance store (ops/30 SB_INVOICES) holds the last save's invoices until it reads again: read the restored ones
  await page.evaluate(() => { const M = window.laOps.money; return M && M.loaded && M.loaded() ? M.load().catch(() => null) : null; });
  await goView(page, 'booking', 400);
  await page.evaluate((dd) => {
    laBookingState({ tab: 'bytrip', date: dd, route: null }); try { _bkV2T2Pier = 'all'; _bkV2T2Family = ''; _bkV2T2Q = ''; _bkV2T2Sort = { col: '', dir: 'asc' }; } catch (_) {}
    _bkV2.boatAssignMode = false; _bkV2.vanAssignMode = false; _bkV2.reconfirmMode = false;
    // legacy changes its own copy after a yes: every step starts again from the server's bookings
    // (a fresh copy, so its upgrades and the base of its next targeted save are the server's again)
    (window.__B || []).forEach((ob) => { const i = SB_BOOKINGS.findIndex((b) => b && (b.opsId === ob.id || b.id === ob.external_id)); if (i >= 0) SB_BOOKINGS[i] = window.laOps.bookings.fromServer(JSON.parse(JSON.stringify(ob))); });
    // legacy keeps the colour the server answered on its own agent list: every step starts again from the same agents
    SB_AGENTS.length = 0; window.__agents.forEach(([a, c]) => { a.color = c; SB_AGENTS.push(a); });
    if (typeof SB_EXTRAS !== 'undefined') SB_EXTRAS.length = 0;
    // legacy holds a booking's on-tour sales once its Extra window has read them (ops/36 loadTourSales): read them here as it would
    return Promise.all((window.__B || []).map((b) => window.laOps.dayActions.loadTourSales(b.id).catch(() => null))).then(() => bookingV2Render());
    if (typeof _bkV2PaySlips !== 'undefined') Object.keys(_bkV2PaySlips).forEach((k) => { delete _bkV2PaySlips[k]; });
    if (typeof SB_INVOICES !== 'undefined') SB_INVOICES.length = 0;
  }, fx.D1);
  await page.waitForTimeout(1000);
  for (let i = 0; i < 2; i++) { await page.evaluate(() => bookingV2Render()); await page.waitForTimeout(400); }
}
async function vueDay() {
  await page.evaluate(() => { try { acctModalClose(); } catch (_) {} window.__resetData(); });
  await goView(page, 'booking-vue', 400);
  await page.evaluate((dd) => window.laVue._test.byTrip(dd), fx.D1);
  await page.waitForFunction((dd) => !!document.querySelector('#bkvue-host .t2-shell') && document.querySelector('#bkvue-host .bt-dmo input')?.value === dd, fx.D1, { timeout: 8000 }).catch(() => {});
  await page.evaluate(() => window.laOps.wrote('booking'));      // the day read again from the fresh data
  await page.waitForTimeout(1200);
}
const HOST = { L: '#bkv2-host', V: '#bkvue-host' };
const NOLEG = (s) => String(s || '').replace(/ · opens legacy By trip/g, '').replace(/ ?↗/g, '');
/** §afterSave · per booking row (t_vue7d's money reading): lead · the agency tab's colour · Add-on badges · Pay · Total · the chips' titles */
const rows = (host) => page.evaluate(([h, nl]) => {
  const N = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  const NL = eval(nl);
  return [...document.querySelectorAll(h + ' .t2-trip')].map((tp) => [...tp.querySelectorAll('tbody > tr.t2-row')].map((tr) => {
    const c = tr.children, ag = c[1] && c[1].querySelector(':scope > div');
    const col = ag ? (() => { const cs = getComputedStyle(ag); return [cs.backgroundColor, cs.borderLeftColor, cs.color].join(','); })() : '';
    const titles = [...c[12].querySelectorAll('.t2-addoncell-badges [title]'), ...c[14].querySelectorAll('[title]')].map((x) => NL(x.getAttribute('title')));
    return 'ROW ' + [N(c[2].querySelector('.t2-lead')?.innerText), N(c[1].innerText), col, N(c[12].querySelector('.t2-addoncell-badges')?.innerText), N(c[14].innerText), N(c[15].innerText), titles.join(' ~ ')].join(' | ');
  }));
}, [host, NOLEG.toString()]);
const drawn = async (host) => (await dayCards(page, host)).concat(...(await rows(host)));
const rowHas = (lead, s) => (a) => a.some((l) => l.startsWith('ROW ' + lead + ' |') && l.includes(s));
const rowNot = (lead, s) => (a) => a.some((l) => l.startsWith('ROW ' + lead + ' |') && !l.includes(s));
const WIN = { L: '#acct-modal > div', V: '#bkvue-extra > div, #bkvue-upsale > div, #bkvue-pay > div' };
/** the open window: its words (whitespace dropped), then each field's value / checked state */
const winText = (s) => page.evaluate((w) => {
  const m = document.querySelector(w); if (!m) return null;
  const c = m.cloneNode(true);
  c.querySelectorAll('datalist').forEach((x) => x.remove());
  // the Pay window: 📎 สลิป (the slip manager) is legacy's window on both sides, its count is legacy's own list · ↗ (opens legacy) is dropped
  c.querySelectorAll('button[title^="ดู / แนบ / ลบสลิป"]').forEach((x) => x.remove());
  const f = [...m.querySelectorAll('input, select')].filter((x) => x.type !== 'file' && (x.id || x.dataset.bkx)).map((x) => (x.id || x.dataset.bkx) + '=' + (x.type === 'checkbox' ? x.checked : x.value));
  return c.textContent.replace(/↗/g, '').replace(/\s+/g, '') + ' | ' + f.join(' ');
}, WIN[s]);
const rowBtn = (s, lead, sel) => page.evaluate(([h, ld, q]) => { const tr = [...document.querySelectorAll(h + ' tr.t2-row')].find((t) => t.innerText.includes(ld)); const b = tr && tr.querySelector(q); if (b) b.click(); return !!b; }, [HOST[s], lead, sel]);
const inWin = (s, fn, arg) => page.evaluate(([w, f, a]) => { const m = document.querySelector(w); return eval(f)(m, a); }, [WIN[s], fn.toString(), arg]);
const setF = (s, id, v) => inWin(s, (m, [i, val]) => { const el = m.querySelector('#' + i); if (el.type === 'checkbox') { el.checked = val; el.dispatchEvent(new Event('change', { bubbles: true })); return; }
  el.value = val; el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }, [id, v]);
const clickText = (s, re) => inWin(s, (m, r) => { const b = [...m.querySelectorAll('button, label')].find((x) => new RegExp(r).test(x.textContent.trim())); if (b) b.click(); return !!b; }, re);
const clickSel = (s, q) => inWin(s, (m, qq) => { const b = m.querySelector(qq); if (b) b.click(); return !!b; }, q);
const PDF = { name: 'slip-7h.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n% fake slip for t_vue7h\n%%EOF\n') };
const upFile = async (s, q) => { const h = await page.$((s === 'L' ? '#acct-modal ' : '#bkvue-extra ') + q) || await page.$((s === 'L' ? '#acct-modal ' : '#bkvue-upsale ') + q) || await page.$((s === 'L' ? '#acct-modal ' : '#bkvue-pay ') + q); await h.setInputFiles(PDF); await page.waitForTimeout(900); };

/** one action on both sides: open the window on `lead` with `opener`, run `act(side)`, compare the window, the questions and the requests */
async function same(name, lead, opener, act, opt = {}) {
  const run = async (s) => {
    await (s === 'L' ? legacyDay() : vueDay());
    await reset(); accept = opt.accept !== false;
    if (opt.reply) await page.evaluate((r) => { window.__reply = eval(r); }, opt.reply);
    const day0 = opt.kind ? await drawn(HOST[s]) : null;
    const hit = await rowBtn(s, lead, opener);
    await page.waitForTimeout(900);
    const w0 = await winText(s);
    const r0 = (await state()).sent.length;
    if (act) { await act(s); await page.waitForTimeout(1100); }
    const st = await state();
    const w1 = await winText(s);
    // §afterSave · the day behind the window, once it has been read again and drawn
    const read = opt.kind ? await settle(page, HOST[s], { echo: s === 'L' }) : false;
    const day1 = opt.kind ? await drawn(HOST[s]) : null;
    return { hit, w0, w1, d: dialogs.slice(), st, r0, day0, day1, read };
  };
  const L = await run('L'), V = await run('V');
  await logSkipped(page, name);
  if (opt.kind) sameAfter(ok, name, { L0: L.day0, La: L.day1, Va: V.day1, expect: opt.expect, readL: L.read, readV: V.read });
  ok(L.hit && V.hit, name + ' · the button is on both sides');
  cmp(name + ' · the window opens the same', L.w0, V.w0);
  if (!act) return { L, V };
  ok(L.d.join('|') === V.d.join('|'), name + ' · the same questions: ' + (V.d.join(' / ') || '(none)') + (L.d.join('|') === V.d.join('|') ? '' : '\n        legacy: ' + L.d.join(' / ')));
  const ls = opt.writes ? L.st.sent.filter((r) => r.m !== 'GET') : L.st.sent, vs = V.st.sent;
  if (opt.none) ok(!ls.length && !vs.length, name + ' · nothing sent on either side');
  else ok(ls.length > 0 && reqStr(ls) === reqStr(vs), name + ' · the same requests: ' + reqStr(vs) + (reqStr(ls) === reqStr(vs) ? '' : '\n        legacy: ' + reqStr(ls)));
  if (opt.after !== false) cmp(name + ' · then the window says the same', L.w1, V.w1);
  if (opt.kind) ok(V.st.wrote.includes(opt.kind) && V.st.reads.some((x) => /^GET \/operations\/by-trip/.test(x)) && !V.st.fails.length, name + ' · after the yes: wrote ' + opt.kind + ', the day read again');
  if (opt.refused) {
    ok(!V.st.wrote.length && V.st.fails.length === 1 && L.st.fails.join() === V.st.fails.join(), name + ' · refused: the same red toast (' + V.st.fails.join(' / ') + '), nothing written');
    ok(V.w1 === opt.keep(V), name + ' · the form stays as typed');
  }
  return { L, V };
}

console.log('[1] the Extra window (+): legacy bookingV2ExtraAdd → bookingV2ExtraRender, ops/36');
const EX = '.t2-addbtn:not(.t2-addbtn-up)';
{
  const r = await same('Anna: open', 'Anna Extra', EX, null);
  ok(/Snorkelgear×2@฿150/.test(r.V.w0) && /รอเก็บวันเดินทาง/.test(r.V.w0) && /รวมขายหน้างาน฿600/.test(r.V.w0), 'the list: the cash sale, the one to collect on the day, the total ฿600');
}
await same('a new cash sale (Snorkel gear ×2, ฿100 to the company, sold by Nok)', 'Anna Extra', EX, async (s) => {
  await setF(s, 'bkx-preset', '4'); await setF(s, 'bkx-qty', '2'); await setF(s, 'bkx-company', '100'); await setF(s, 'bkx-seller', 'Nok');
  await clickText(s, '^\\+ เพิ่มรายการ$');
}, { kind: 'booking-tour-sale', writes: true });
await same('a card sale with a slip uploaded first (POST /v1/attachments, then slip_ids)', 'Anna Extra', EX, async (s) => {
  await setF(s, 'bkx-preset', '1'); await clickText(s, '^บัตรเครดิต'); await setF(s, 'bkx-price', '4200');
  const P = s === 'L' ? '#bkx-pay' : '#bkx-pay';
  await page.waitForTimeout(300);
  await upFile(s, P + ' input[type=file]');
  await clickText(s, '^\\+ เพิ่มรายการ$');
}, { kind: 'booking-tour-sale', writes: true });
await same('split: cash and card, "ใส่ที่เหลือ", no slip → the question, OK', 'Anna Extra', EX, async (s) => {
  await inWin(s, (m) => { const c = m.querySelector('#bkx-pay input[type=checkbox]'); c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); });
  await page.waitForTimeout(300);
  await inWin(s, (m) => { const i = m.querySelector('[data-bkx="amt-card"]'); i.value = '250'; i.dispatchEvent(new Event('input', { bubbles: true })); });
  await page.waitForTimeout(200);
  await inWin(s, (m) => { const i = m.querySelector('[data-bkx="amt-cash"]'); i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); });
  await page.waitForTimeout(200);
  await clickText(s, '^ใส่ที่เหลือ');
  await page.waitForTimeout(200);
  await clickText(s, '^\\+ เพิ่มรายการ$');
}, { kind: 'booking-tour-sale', writes: true });
await same('split that does not add up: legacy\'s alert, nothing sent', 'Anna Extra', EX, async (s) => {
  await inWin(s, (m) => { const c = m.querySelector('#bkx-pay input[type=checkbox]'); c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); });
  await page.waitForTimeout(300);
  await inWin(s, (m) => { const i = m.querySelector('[data-bkx="amt-cash"]'); i.value = '400'; i.dispatchEvent(new Event('input', { bubbles: true })); });
  await page.waitForTimeout(200);
  await clickText(s, '^\\+ เพิ่มรายการ$');
}, { none: true });
await same('cash on tour (เก็บวันเดินทาง)', 'Anna Extra', EX, async (s) => {
  await setF(s, 'bkx-preset', '7'); await clickText(s, '^เก็บวันเดินทาง');
  await page.waitForTimeout(200);
  await clickText(s, '^\\+ เพิ่มรายการ$');
}, { kind: 'booking-tour-sale', writes: true });
await same('✎ edit the cash sale: transfer, no slip → Cancel on the question, nothing sent', 'Anna Extra', EX, async (s) => {
  await clickSel(s, s === 'L' ? 'button[title="แก้ไข"]' : '[data-sale-act="edit"]');
  await page.waitForTimeout(400);
  await clickText(s, '^โอนเงิน'); await setF(s, 'bkx-price', '175');
  await page.waitForTimeout(200);
  await clickText(s, '^บันทึกการแก้ไข$');
}, { none: true, accept: false });
await same('✎ edit the cash sale: ฿175 a unit → PATCH the whole body', 'Anna Extra', EX, async (s) => {
  await clickSel(s, s === 'L' ? 'button[title="แก้ไข"]' : '[data-sale-act="edit"]');
  await page.waitForTimeout(400);
  await setF(s, 'bkx-price', '175');
  await clickText(s, '^บันทึกการแก้ไข$');
}, { kind: 'booking-tour-sale', writes: true, after: false });
await same('✓ collect the sale on the day (the question, POST …/collect {method:cash})', 'Anna Extra', EX, async (s) => {
  await clickSel(s, s === 'L' ? 'button[title="เก็บเงินสดแล้ว"]' : '[data-sale-act="collect"]');
}, { kind: 'booking-tour-sale-collect', writes: true });
await same('✕ delete the cash sale (no question, DELETE)', 'Anna Extra', EX, async (s) => {
  await clickSel(s, s === 'L' ? 'button[title="ลบ"]' : '[data-sale-act="del"]');
}, { kind: 'booking-tour-sale-delete', writes: true });
await same('no price: legacy\'s alert, nothing sent', 'Anna Extra', EX, async (s) => {
  await setF(s, 'bkx-preset', '6');
  await clickText(s, '^\\+ เพิ่มรายการ$');
}, { none: true });
let keepV = '';
await same('a refused sale: the red toast, the form as typed', 'Anna Extra', EX, async (s) => {
  await setF(s, 'bkx-name', 'Kayak'); await setF(s, 'bkx-price', '999');
  if (s === 'V') keepV = await winText('V');
  await clickText(s, '^\\+ เพิ่มรายการ$');
}, { writes: true, after: false, refused: true, keep: () => keepV, reply: `(m, p) => (/tour-sales/.test(p) ? window.__err(409, 'booking_cancelled', 'Booking is cancelled') : window.__defReply(m, p))` });

console.log('[2] the upgrade-sale window (⬆): legacy bookingV2UpgradeOpen → bookingV2UpgradeRender, ops/40 planEdit');
const UP = '.t2-addbtn-up';
{
  const r = await same('Ben: open', 'Ben Upgrade', UP, null);
  ok(/Boatupgrade\(speedboat\)รอเก็บ/.test(r.V.w0) && /รวมขาย\/คอมมิชชั่น฿1,500·คอม฿500/.test(r.V.w0), 'the list: Ben\'s upgrade sale, the totals');
}
await same('a new upgrade sale by card with a slip → POST …/upgrades (the whole item)', 'Ben Upgrade', UP, async (s) => {
  await setF(s, 'bku-preset', '1'); await setF(s, 'bku-sell', '1200'); await setF(s, 'bku-company', '800'); await setF(s, 'bku-seller', 'Nok'); await setF(s, 'bku-note', 'asked at pier');
  await clickText(s, '^บัตรเครดิต');
  await page.waitForTimeout(300);
  await upFile(s, '#bku-pay input[type=file]');
  await clickText(s, '^\\+ เพิ่มอัพเกรด$');
}, { kind: 'booking', writes: true });
await same('✎ edit: collected, ฿1,600 → PATCH …/upgrades/up_100 with the changed fields', 'Ben Upgrade', UP, async (s) => {
  await clickSel(s, s === 'L' ? 'button[title="แก้ไข"]' : '[data-up-act="edit"]');
  await page.waitForTimeout(400);
  await setF(s, 'bku-sell', '1600'); await setF(s, 'bku-coll', true);
  await clickText(s, '^บันทึกการแก้ไข$');
}, { kind: 'booking', writes: true });
await same('✕ delete the upgrade sale (no question, DELETE {})', 'Ben Upgrade', UP, async (s) => {
  await clickSel(s, s === 'L' ? 'button[title="ลบ"]' : '[data-up-act="del"]');
}, { kind: 'booking', writes: true });
await same('a closed booking: the server\'s question, then edit_anyway', 'Ben Upgrade', UP, async (s) => {
  await setF(s, 'bku-sell', '300');
  await clickText(s, '^\\+ เพิ่มอัพเกรด$');
}, { kind: 'booking', writes: true, reply: `(m, p, b) => (/upgrades/.test(p) && !(b && b.edit_anyway) ? window.__err(409, 'booking_closed', 'This booking is closed (travelled). Edit anyway?') : window.__defReply(m, p, b))` });
await same('no sell price: legacy\'s alert, nothing sent', 'Ben Upgrade', UP, async (s) => { await clickText(s, '^\\+ เพิ่มอัพเกรด$'); }, { none: true });
{
  // legacy adds the sale to its copy first and keeps it when the server refuses (legacy bug): only the request and the toast are compared
  let keep = '';
  await same('a refused upgrade sale: the red toast; Vue keeps the form as typed', 'Ben Upgrade', UP, async (s) => {
    await setF(s, 'bku-sell', '450'); await setF(s, 'bku-note', 'refused');
    if (s === 'V') keep = await winText('V');
    await clickText(s, '^\\+ เพิ่มอัพเกรด$');
  }, { writes: true, after: false, refused: true, keep: () => keep, reply: `(m, p) => (/upgrades/.test(p) ? window.__err(403, 'forbidden', 'Not allowed') : window.__defReply(m, p))` });
}

console.log('[3] the Pay window\'s แนบสลิปการรับเงินนี้ (ops/38 bookingV2PaySlipPick · ops/30 bookingV2PayDoRecord)');
await same('Eve: attach a slip, record ฿600 by transfer (slip_ids, then the booking slip\'s link off)', 'Eve Pay', '.t2-pay', async (s) => {
  await upFile(s, 'input[type=file]');
  const t = await inWin(s, (m) => m.querySelector('#bkv2-pay-slips')?.textContent.trim());
  ok(t === '✓ slip-7h.pdf', s + ' · the window lists the slip: ' + t);
  await setF(s, 'bkv2-pay-amt', '600'); await setF(s, 'bkv2-pay-method', 'transfer');
  await clickText(s, '^บันทึกรับเงิน$');
}, { kind: 'invoice-payment', writes: true, after: false });
await same('Eve: the link refused → the red toast, the file deleted again', 'Eve Pay', '.t2-pay', async (s) => {
  await upFile(s, 'input[type=file]');
}, { writes: true, after: false, reply: `(m, p, b) => (/\\/slips$/.test(p) ? window.__err(409, 'booking_cancelled', 'Booking is cancelled') : window.__defReply(m, p, b))` });

console.log('[5] an agent\'s colour from the Agency cell (legacy bookingV2AgentColorEdit → ops/16 setColour)');
const popText = (s) => page.evaluate((id) => { const p = document.querySelector(id); if (!p) return null;
  return p.textContent.replace(/\s+/g, '') + ' | ' + [...p.querySelectorAll('button[title]')].map((b) => b.title).join(',') + ' | ' + (p.querySelector('input[type=color]')?.value || ''); }, s === 'L' ? '#bkv2-agcol-pop' : '#bkvue-agcol-pop');
for (const [name, act, reply] of [['a standard colour', 'p'], ['สีอัตโนมัติ', 'auto'], ['Alt-click on the cell', 'alt'], ['a refused colour', 'p', `(m, p) => (/agents/.test(p) ? window.__err(403, 'forbidden', 'Not allowed') : window.__defReply(m, p))`]]) {
  const run = async (s) => {
    await (s === 'L' ? legacyDay() : vueDay()); await reset();
    if (reply) await page.evaluate((r) => { window.__reply = eval(r); }, reply);
    const day0 = reply ? null : await drawn(HOST[s]);
    const q = s === 'L' ? 'td.t2-ag > div[onclick*="AgentColorEdit"]' : 'td.t2-ag > div[data-agcol]';
    const hit = await page.evaluate(([h, qq, alt]) => { const tr = [...document.querySelectorAll(h + ' tr.t2-row')].find((t) => t.innerText.includes('Anna Extra')); const c = tr && tr.querySelector(qq);
      if (c) c.dispatchEvent(new MouseEvent('click', { bubbles: true, altKey: alt })); return !!c; }, [HOST[s], q, act === 'alt']);
    await page.waitForTimeout(500);
    const t0 = await popText(s);
    const pop = s === 'L' ? '#bkv2-agcol-pop' : '#bkvue-agcol-pop';
    if (act === 'p') await page.evaluate((id) => document.querySelector(id + ' button[title="#e67e22"]').click(), pop);
    if (act === 'auto') await page.evaluate((id) => [...document.querySelectorAll(id + ' button')].find((b) => b.textContent.trim() === 'สีอัตโนมัติ').click(), pop);
    await page.waitForTimeout(900);
    const st = await state();
    const open = !!(await popText(s));
    const read = reply ? false : await settle(page, HOST[s]);
    return { hit, t0, open, st, read, day0, day1: reply ? null : await drawn(HOST[s]) };
  };
  const L = await run('L'), V = await run('V');
  // §afterSave · the Agency cells of Anna's agent take the new colour (สีอัตโนมัติ / Alt-click: back to the colour the agent's id gives,
  // which the fixture's agent already shows, so only the standard colour has to change legacy's day)
  if (!reply) sameAfter(ok, name, { L0: act === 'p' ? L.day0 : undefined, La: L.day1, Va: V.day1, readL: L.read, readV: V.read });
  ok(L.hit && V.hit, name + ' · the Agency cell takes the click on both sides');
  cmp(name + ' · the popover says the same', L.t0, V.t0);
  ok(L.st.sent.length === 1 && reqStr(L.st.sent) === reqStr(V.st.sent), name + ' · the same request: ' + reqStr(V.st.sent) + (reqStr(L.st.sent) === reqStr(V.st.sent) ? '' : '\n        legacy: ' + reqStr(L.st.sent)));
  if (reply) ok(V.open && L.open === V.open && L.st.fails.join() === V.st.fails.join() && !V.st.wrote.length, name + ' · refused: the same red toast (' + V.st.fails.join(' / ') + '), the popover stays');
  else ok(!V.open && L.open === V.open && V.st.wrote.includes('agents') && V.st.reads.some((x) => /^GET \/operations\/by-trip/.test(x)), name + ' · after the yes: the popover closed, wrote agents, the day read again');
}

console.log('[4] the chips open the same windows; what stays legacy\'s opens legacy By trip');
for (const [what, lead, sel, win] of [['an on-tour sale chip', 'Anna Extra', '.t2-rb[data-mc="extra"], .t2-addoncell-badges .t2-rb[onclick*="ExtraAdd"]', 'extra'], ['an upgrade sale chip', 'Ben Upgrade', '.t2-rb[data-mc="upgrade"], .t2-addoncell-badges .t2-rb[onclick*="UpgradeOpen"]', 'upsale']]) {
  await same(what, lead, sel, null);
  ok(await page.evaluate((w) => !!document.querySelector('#bkvue-' + w), win), what + ' opens Vue\'s window');
}
// the pay window's 📎 สลิป (the slip manager) and ดูเอกสาร (the invoice document) are Vue's since 7l (t_vue7l compares them with legacy's)
for (const [what, sel, win] of [['the pay window\'s slips (the Daily PFM slip manager)', '#bkvue-pay [data-pay="slips"]', '#bkvue-slips'], ['the pay window\'s invoice document', '#bkvue-pay [data-pay="doc"]', '#bkvue-doc']]) {
  await vueDay();
  await rowBtn('V', 'Eve Pay', '.t2-pay'); await page.waitForTimeout(300);
  const has = await page.evaluate((s) => { const b = document.querySelector(s); if (b) b.click(); return !!b; }, sel);
  await page.waitForTimeout(600);
  ok(has && await page.evaluate((w) => !!document.querySelector(w), win), what + ' opens Vue\'s window (' + win + ')');
  await page.evaluate((w) => { const b = [...document.querySelectorAll(w + ' button')].find((x) => x.textContent.trim() === 'ปิด'); if (b) b.click(); }, win);
  await page.waitForTimeout(300);
  await page.evaluate(() => { document.querySelector('#bkvue-pay button')?.click(); });
}

const real = errors.filter((e) => /^pageerror:|\[laVue\]|render failed/.test(e));
ok(real.length === 0, 'no page or Vue errors' + (real.length ? ': ' + real.slice(0, 3).join(' · ') : ''));
await close();
console.log(fails ? '\n✖ ' + fails + ' failed' : '\n✓ ผ่านทุกข้อ');
process.exit(fails ? 1 : 0);
