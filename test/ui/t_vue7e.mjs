// t_vue7e · Booking › By trip · date in Vue, Phase 7e: the day actions and + Lock seats, against legacy's By trip on the SAME fake server answers.
//   npm run build:vue && node test/ui/t_vue7e.mjs
// One day, three programmes. Similan: a booking checked in on van and pier (✓ ขึ้นเรือ), one with a pier no-show (red row, ⚠ NS 1, AD 2 over
// a struck 3), one checked in on the van only (✓ ขึ้นรถ); every trip carries the server's aboard block and check-in records (legacy maps
// them on load: ops/40 + ops/36 applyServerCheckins, ops/71 aboard). Phi Phi: two bookings whose boat turned back (money pending; a 50 %
// refund). A third programme closed for weather (routes[].cancelled.closure_id) with its follow-up list: awaiting, notified, sent to a partner
// (legacy holds the list once ops/27 has read it: the test has it read, as the Manage panel would).
// [1] the row cells (lead badges, pax, Special request, Manage), the red rows and the Notice (check-in bar, turn-back line), legacy vs Vue.
// [2] the check-in bar's buttons open the van / pier check-in pages.
// [3] the turn-back dialog (ops/36 tbSave / tbRemove): its text, save, the refund alert, withdraw (+ Cancel), a refusal.
// [4] Notify agent (ops/27): POST …/notify, wrote weather, the day read again; a refusal.
// [5] + Lock seats (legacy bookingV2LockFromCalendar → the Seat Locks form): the route and day it fills in, the request, a refusal.
// [6] what is still legacy's opens legacy By trip on that day · no page or Vue errors.
// §afterSave · the fake server applies each yes to its data as operation-backend does (test/ui/lib/fakeOpsApply.mjs §money: turn-back,
// notify, undo-partner, + Lock seats, an invoice and its payment); after it, legacy's redrawn day and Vue's are compared row by row
// (the cards, every row's day-action cells and Pay cell, the Notice).
import fs from 'node:fs';
import path from 'node:path';
import { open, goView, ROOT } from './_harness.mjs';
import { installFake, forgetLegacy, settle, sameAfter, dayCards, logSkipped } from './lib/fakeOpsApply.mjs';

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
  const byName = (re) => ROUTES.find((r) => re.test(r.name) && !isLand(r.id));
  const rA = byName(/Similan Islands by Speedboat/), rW = byName(/Similan Islands - PG/), rC = byName(/Phi Phi Bamboo by Speedboat/);
  const boat = (id) => BOATS.find((b) => b.id === id);
  const bA = boat('b1'), bC = boat('b11'), bW = BOATS.find((b) => b && !['b1', 'b11'].includes(b.id) && b.cap > 0);
  const ags = SB_AGENTS.filter((a) => a && a.id && a.name && a.id !== 'a_b2c').slice(0, 2);
  ags.forEach((a) => { a.payType = 'invoice'; });
  const areas = (typeof SB_PICKUP_AREAS !== 'undefined' ? SB_PICKUP_AREAS : []).filter((a) => a && a.id && a.name);
  const areaPK = areas.find((a) => a.zone === 'PK') || areas[0];
  const V = (typeof VEHICLES !== 'undefined' && VEHICLES[0] && VEHICLES[0].id) || 'v1';
  let seq = 0;
  const bk = (o) => {
    seq++;
    const id = 'srv-' + seq, ext = 'BK-T7E' + String(100 + seq);
    return Object.assign({ id, external_id: ext, code: ext, status: 'confirmed', version: 3, agent_id: ags[0].id, voucher_ref: 'VC7E' + seq,
      lead_pax: 'Guest ' + seq, hotel_name: 'Hotel ' + seq, room_number: '', pickup_area_id: areaPK && areaPK.id, pickup_area: areaPK && areaPK.name, pickup_zone: 'PK',
      pickup_self: false, total: 1000, owed: 1000, passengers: [], add_ons: [], payment_state: 'none', fee_items: [], reschedules: [], upgrades: [], reconfirm: null, trips: [],
      is_b2c_legacy: false, is_internal: false, is_company: false, internal_free: false }, o);
  };
  const H = (ad, chd, inf, foc) => ({ ad, chd, inf, foc, total: ad + chd + inf + foc });
  const ck = (slot, at, actual, expected) => ({ slot, checked_in_at: at, checked_in_by: 'Nok', actual_pax: actual, expected: expected ?? null, no_show: null, reason_code: '', reason_note: '', reason_at: '', events: [] });
  const aboard = (n, o) => Object.assign({ booked: H(n, 0, 0, 0), lost: { ...H(0, 0, 0, 0), unalloc: 0, ns: 0, cxl: 0, self_pier: 0 }, left: H(n, 0, 0, 0), on_board: n, expected: n, void: null,
    self_pier_note: null, self_add: null, reinstated: false, van_ns_pax: 0, tally: { van: { no_show: 0, cxl: 0, total: 0 }, pier: { no_show: 0, cxl: 0, total: 0 } },
    summary: { booked: n, van_no_show: 0, pier_no_show: 0, no_show: 0, stage: '', at: '', reason_text: '' }, has_arrange: true }, o || {});
  const trip = (rid, n, ops, x) => Object.assign({ id: 't' + (seq + 1) + rid, route_id: rid, service_date: D1, booking_mode: 'seat', pax: { ad_fr: n }, pax_total: n,
    zone: 'PK', pickup_text: '07:15-07:30', subtotal: 1000, operations: Object.assign({ boat_id: null, boat_splits: [], van_parts: [], checkins: { van: [], pier: [] }, turn_back: null }, ops), aboard: aboard(n) }, x || {});
  const vp = (n) => [{ idx: 0, source: 'main', ad: n, chd: 0, inf: 0, foc: 0, sequence: 1, return_van_id: null, group: { id: 'g1', number: 1, van_id: V, return_van_id: null } }];
  const T = D1 + 'T01:10:00Z';
  const B = [];
  B.push(bk({ lead_pax: 'Anna Boarded', trips: [trip(rA.id, 2, { boat_id: 'b1', van_parts: vp(2), checkins: { van: [ck(0, T, 2)], pier: [ck(0, T, 2, 2)] } })] }));
  B.push(bk({ lead_pax: 'Boris NoShow', agent_id: ags[1].id, pickup_area: 'Zz Kata', trips: [trip(rA.id, 3, { boat_id: 'b1', van_parts: vp(3), checkins: { van: [ck(0, T, 3)], pier: [ck(0, T, 2, 3)] } },
    { aboard: aboard(3, { lost: { ...H(1, 0, 0, 0), unalloc: 0, ns: 1, cxl: 0, self_pier: 0 }, left: H(2, 0, 0, 0), on_board: 2, expected: 2,
      summary: { booked: 3, van_no_show: 0, pier_no_show: 1, no_show: 1, stage: 'pier', at: '08:10', reason_text: 'ไม่มาที่ท่า · late' } }) })] }));
  B.push(bk({ lead_pax: 'Chen VanOnly', pickup_area: 'Aa Patong', trips: [trip(rA.id, 2, { van_parts: vp(2), checkins: { van: [ck(0, T, 2)], pier: [] } })] }));
  B.push(bk({ lead_pax: 'Dora TurnBack', trips: [trip(rC.id, 2, { boat_id: 'b11', checkins: { van: [], pier: [ck(0, T, 2, 2)] },
    turn_back: { reason: 'weather', note: 'คลื่นสูง', pax: 2, money: { kind: 'pending', pct: null, amt: null, note: null, by: 'Nok', at: T }, at: T, hm: '09:15', by: 'Nok', edited_at: null } })] }));
  B.push(bk({ lead_pax: 'Eve Refund', payment_state: 'partial', invoice: { id: 'inv-e', number: 'INV-7E5', kind: 'booking', fee_type: null, status: 'partial', total: 1000, paid: 400, balance: 600, received: 400 }, trips: [trip(rC.id, 4, { boat_id: 'b11', turn_back: { reason: 'boat', note: null, pax: 4, money: { kind: 'refund', pct: 50, amt: null, note: 'agreed', by: 'Nok', at: T }, at: T, hm: '09:20', by: 'Nok', edited_at: null } })] }));
  B.push(bk({ lead_pax: 'Finn Await', agent_id: ags[1].id, trips: [trip(rW.id, 2, { boat_id: bW.id })] }));
  B.push(bk({ lead_pax: 'Gus Notified', agent_id: ags[1].id, trips: [trip(rW.id, 2, { boat_id: bW.id })] }));
  B.push(bk({ lead_pax: 'Hana Partner', agent_id: ags[1].id, trips: [trip(rW.id, 2, { boat_id: bW.id })] }));
  const CID = 'wx_7e1';
  const fu = (b, o) => Object.assign({ booking_id: b.id, status: 'awaiting', outcome: null, new_date: null, new_route_id: null, notified_at: null, resolved_at: null, resolved_by: null,
    voucher_ref: b.voucher_ref, agent_id: b.agent_id, lead_pax: b.lead_pax, booking_status: 'confirmed', booking_mode: 'seat', pax: 2, on_trip: true, payment_state: 'none' }, o);
  const CLOSURE = { id: CID, route_id: rW.id, service_date: D1, reason: 'weather', note: null, closed_at: '2026-11-30T01:00:00Z', closed_by: 'Nok', reopened_at: null, snapshot: null, reason_log: [],
    counts: { awaiting: 1, notified: 1, resolved: 1 }, pax: { pending: 4, cancelled: 0, rescheduled: 0, moved: 0, partner: 2, total: 6 },
    bookings: [fu(B[5]), fu(B[6], { status: 'notified', notified_at: '2026-11-30T02:00:00Z' }),
      fu(B[7], { status: 'resolved', outcome: 'partner', resolved_at: '2026-11-30T03:00:00Z', resolved_by: 'Nok',
        partner: { name: 'Sea Star', price_per_head: 1200, pax: 2, cost: 2400, van: 'ours', drop_point: 'Chalong', drop_time: '08:00', ref: null, by: 'Nok', at: '2026-11-30T03:00:00Z' } })] };
  window.__CLOSURE = CLOSURE;
  const zeroPrep = { languages: {}, veg: 0, vegan: 0, halal: 0, allergy: 0, large_luggage: 0, longtail_join: 0, longtail_charter: 0, transfer_pax: 0 };
  const row = (b) => { const t = b.trips[0]; return { booking_id: b.id, code: b.code, lead_pax: b.lead_pax, trip_id: t.id, booking_mode: 'seat', pax: H(t.pax_total, 0, 0, 0), lt_join_pax: 0, lt_charter_boats: 0, transfer_pax: 0,
    other_trips: [], other_trips_pick: null, amount: 1000, pickup_time: null, pickup_time_end: null, pickup_at_pier: false, pickup_text: t.pickup_text, vehicle_line: '', special_request: '', payment_status: '' }; };
  const route = (r, o) => Object.assign({ route_id: r.id, route_name: r.name, family_id: (fam(r.id) || {}).id || null, pier: r.pier, departs: (r.times || [])[0] || null, bookings: 0, pax: H(0, 0, 0, 0), seat_pax: 0, charter_pax: 0,
    pending_approval: { bookings: 0, pax: 0 }, prep: zeroPrep, rows: [], unassigned: { boat: { bookings: 0, pax: 0 }, van: { bookings: 0, pax: 0 } }, boats: [], cancelled: null, cancelled_trip: { bookings: 0, pax: H(0, 0, 0, 0), pending: 0 }, checkin_lost: { ...H(0, 0, 0, 0), bookings: 0, booked: 0 } }, o);
  const on = (rid) => B.filter((b) => b.trips[0].route_id === rid);
  const pax = (L) => L.reduce((n, b) => n + b.trips[0].pax_total, 0);
  const rt = (r, b) => route(r, { bookings: on(r.id).length, pax: H(pax(on(r.id)), 0, 0, 0), seat_pax: pax(on(r.id)), rows: on(r.id).map(row),
    boats: [{ boat_id: b.id, boat_name: b.name, pax: pax(on(r.id)), pax_by_type: { ad: pax(on(r.id)), chd: 0, inf: 0, foc: 0 }, capacity: +b.cap, over: false, over_by: 0, ovn_hold: null, charter: false }] });
  const byTrip = { date: D1, land: false, day: { bookings: on(rA.id).length + on(rC.id).length, pax: H(pax(on(rA.id)) + pax(on(rC.id)), 0, 0, 0), pending_approval: { bookings: 0, pax: 0 } },
    routes: [rt(rA, bA), rt(rC, bC), route(rW, { cancelled: { closure_id: CID, reason: 'weather', note: null }, cancelled_trip: { bookings: 3, pax: H(6, 0, 0, 0), pending: 2 } })],
    warnings: { boat: { bookings: 0, pax: 0, by_route: [] }, van: { bookings: 0, pax: 0, by_route: [] }, reconfirm: { bookings: 0, pax: 0, by_route: [] } },
    ovn_holds: [], cancelled_trip: { bookings: 3, pax: 6, pending: 2, by_route: [{ route_id: rW.id, pax: 6 }] } };
  const BT = { [D1]: byTrip }, CL = { [CID]: CLOSURE }, LOCKS = [];
  // every booking re-confirmed, so the Notice has no re-confirm chip (legacy counts it from the booking: ops.reconfirm)
  B.forEach((b) => { b.reconfirm = { status: 'done', via: 'list', at: T, by: 'Nok', sent: false }; });
  const avail = [[rA, bA, pax(on(rA.id))], [rC, bC, pax(on(rC.id))], [rW, bW, 0]].map(([r, b, n]) => ({ route_id: r.id, service_date: D1, open: true, deployed_capacity: +b.cap, booked_pax: n, charter_pax: 0, locked_pax: 0, available_seats: +b.cap - n, unlimited: false,
    deployments: [{ boat_id: b.id, capacity: +b.cap, license_pax: b.licensePax || +b.cap, chartered: false }] }));
  Object.keys(TRIPS).forEach((k) => { delete TRIPS[k]; });
  TRIPS[D1] = { [bA.id]: { route: rA.id, type: 'normal', booked: 0 }, [bC.id]: { route: rC.id, type: 'normal', booked: 0 }, [bW.id]: { route: rW.id, type: 'normal', booked: 0 } };
  if (typeof BOAT_CAP_OVR !== 'undefined') Object.keys(BOAT_CAP_OVR).forEach((k) => { delete BOAT_CAP_OVR[k]; });
  SB_BOOKINGS.length = 0;
  if (typeof SB_SEAT_LOCKS !== 'undefined') SB_SEAT_LOCKS.length = 0;
  if (typeof SB_INVOICES !== 'undefined') SB_INVOICES.length = 0;
  if (typeof SB_EXTRAS !== 'undefined') SB_EXTRAS.length = 0;
  if (typeof SB_WEATHER_CLOSURES !== 'undefined') { SB_WEATHER_CLOSURES.length = 0; SB_WEATHER_CLOSURES.push(O.weather.mapClosure(CLOSURE)); }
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
    if (p === '/operations/by-trip') return q.date === D1 && q.land !== 'true' ? BT[D1] : { date: q.date, land: q.land === 'true', day: { bookings: 0, pax: H(0, 0, 0, 0), pending_approval: { bookings: 0, pax: 0 } }, routes: [], warnings: {}, ovn_holds: [], cancelled_trip: { bookings: 0, pax: 0, pending: 0, by_route: [] } };
    if (p === '/v1/bookings' && q.from) return { bookings: B.filter((b) => b.trips.some((t) => inRange(t.service_date, q))), next_cursor: null };
    if (/^\/v1\/bookings\/(srv-|BK-)[^/]*$/.test(p)) { const id = decodeURIComponent(p.slice(13)); return B.find((b) => b.id === id || b.external_id === id) || null; }
    if (/^\/v1\/bookings\/[^/]+\/history$/.test(p)) return { history: [] };
    if (/^\/v1\/bookings\/[^/]+\/tour-sales$/.test(p)) return { tour_sales: [] };
    if (p === '/v1/weather-closures') return { weather_closures: q.include_reopened ? [] : [Object.assign({}, CL[CID], { bookings: undefined })] };
    if (p === '/v1/weather-closures/' + CID) return CL[CID];
    if (p === '/v1/pfm') return { rows: [] };
    if (p === '/v1/tour-sales') return { tour_sales: [] };
    if (p === '/v1/seat-locks') return { seat_locks: LOCKS.filter((l) => (!q.from || l.service_date >= q.from) && (!q.to || l.service_date <= q.to)), summary: {} };
    if (p === '/operations/van-board') return { date: q.date, routes: [] };
    if (p === '/operations/vans') return { vans: [] };
    if (p === '/v1/availability') return { days: avail.filter((a) => inRange(a.service_date, q)) };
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
    if (p === '/v1/manifest') return { ...(avail.find((x) => x.route_id === q.route_id && x.service_date === q.date) || { route_id: q.route_id, service_date: q.date, booked_pax: 0, locked_pax: 0, available_seats: 0, deployments: [] }), bookings: [], pending_approval: [], rescheduled_away: [] };
    if (p === '/v1/bookings/calendar') return { days: [], stats: { pax: 0, bookings: 0, confirmed: 0, confirmed_pax: 0, unconfirmed: 0, unconfirmed_pax: 0, foc_waiting_bookings: 0, avg_per_day: 0, avg_per_week: 0, weeks_in_month: 5, busiest: null, quietest: null, revenue: 0, today: null }, route_avgs: [], matrix: null };
    return null;
  };
  window.LA_LEGACY_UNAVAILABLE = true;
  O.enabled = () => true; O.state.loaded = true;
  O.get = (p, q) => { window.__log.push('GET ' + p + (q && Object.keys(q).length ? ' ' + Object.keys(q).sort().join(',') : '')); const a = answer(p, q); return Promise.resolve(a ? JSON.parse(JSON.stringify(a)) : {}); };
  window.laOpsFetch = (url) => { const u = new URL(url, 'http://x'); const q = {}; u.searchParams.forEach((v, k) => { q[k] = v; }); window.__log.push('FETCH ' + u.pathname + ' ' + Object.keys(q).sort().join(',')); const a = answer(u.pathname, q);
    return Promise.resolve({ ok: !!a, status: a ? 200 : 404, json: () => Promise.resolve(a ? JSON.parse(JSON.stringify(a)) : {}), text: () => Promise.resolve(JSON.stringify(a || {})) }); };
  // the write side: every write recorded; __reply decides the answer
  window.__sent = []; window.__fails = []; window.__toasts = []; window.__wrote = []; window.__reply = null;
  const send = (m, p, b, h) => {
    window.__sent.push({ m, p, b: JSON.parse(JSON.stringify(b ?? null)), h: Object.assign({}, h || {}) });
    const r = window.__reply ? window.__reply(m, p, b) : window.__defReply(m, p, b);
    if (r instanceof Error) return Promise.reject(r);
    const a = window.__fake.apply(m, p, b);           // §afterSave · the yes changes the server's data
    return Promise.resolve(JSON.parse(JSON.stringify(a !== undefined ? a : r)));
  };
  O.call = (m, p, b, h) => send(m, p, b, h);
  O.post = (p, b) => send('POST', p, b);
  O.bookingWrite = (m, p, bk, b) => send(m, p, b, bk && bk.opsVersion != null ? { 'If-Match': '"' + bk.opsVersion + '"' } : {});
  O.fail = (title, e) => { window.__fails.push(title + ' · ' + (e && e.message)); };
  const w0 = O.wrote; O.wrote = (k) => { window.__wrote.push(k); return w0(k); };
  window.__err = (status, code, message) => Object.assign(new Error(message), { status, code, body: { message, code } });
  window.__B = B;
  // a turn-back write answers the trip as it is (ops/36 maps the answer's turn_back back onto legacy's booking)
  window.__defReply = (m, p) => {
    const mt = /^\/operations\/trip-ops\/([^/]+)\/turn-back$/.exec(p); if (!mt) return {};
    const t = B.map((b) => b.trips[0]).find((x) => x.id === decodeURIComponent(mt[1]));
    return t ? { trip: JSON.parse(JSON.stringify(t)) } : {};
  };
  // §afterSave · the fake server applies each write to these fixtures (test/ui/lib/fakeOpsApply.mjs)
  window.__fake.use({ B, byTrip: BT, avail, closures: CL, locks: LOCKS }, { row: (b) => row(b) });
  try { localStorage.setItem('la_bt_view', 'classic'); } catch (_) {}
  return { D1, rA: rA.id, rC: rC.id, rW: rW.id, rAname: rA.name, CID, ids: B.map((b) => b.id) };
});
console.log('day', fx.D1, '· routes', fx.rA, fx.rC, fx.rW, '(closed)');
// legacy's seat-lock adapter sends only once it has read the locks (ops/30 ready)
await page.evaluate(() => window.laOps.locks.load());

const dialogs = [];
let accept = true;
page.on('dialog', (d) => { dialogs.push(d.type() + ': ' + d.message()); void (accept || d.type() === 'alert' ? d.accept() : d.dismiss()); });
const reset = () => page.evaluate(() => { window.__sent = []; window.__fails = []; window.__wrote = []; window.__reply = null; window.__log = []; }).then(() => { dialogs.length = 0; accept = true; });
const state = () => page.evaluate(() => ({ sent: window.__sent, fails: window.__fails, wrote: window.__wrote, reads: window.__log.filter((x) => /by-trip|weather-closures/.test(x)) }));
const reqStr = (a) => a.map((r) => r.m + ' ' + r.p + ' ' + (r.h['If-Match'] || '-') + ' ' + JSON.stringify(r.b)).join(' ‖ ');
const cmp = (label, L, V) => {
  const a = JSON.stringify(L), b = JSON.stringify(V);
  if (a === b) { ok(true, label); return; }
  const la = Array.isArray(L) ? L : [L], vb = Array.isArray(V) ? V : [V];
  let shown = 0;
  for (let i = 0; i < Math.max(la.length, vb.length) && shown < 6; i++) if (JSON.stringify(la[i]) !== JSON.stringify(vb[i])) { console.log('      [' + i + ']\n        legacy: ' + String(JSON.stringify(la[i])).slice(0, 600) + '\n        vue:    ' + String(JSON.stringify(vb[i])).slice(0, 600)); shown++; }
  ok(false, label);
};
const closeLegacyDlg = () => page.evaluate(() => { try { if (typeof ckReasonClose === 'function') ckReasonClose(); } catch (_) {} try { if (typeof acctModalClose === 'function') acctModalClose(); } catch (_) {} });

async function legacyDay(route) {
  await forgetLegacy(page);           // §afterSave · the server's first data, legacy holding nothing of the last save
  await page.evaluate(() => window.laOps.locks.load());
  await goView(page, 'booking', 400);
  await page.evaluate(([dd, rr]) => { laBookingState({ tab: 'bytrip', date: dd, route: rr || null }); try { _bkV2T2Pier = 'all'; _bkV2T2Family = ''; _bkV2T2Q = ''; _bkV2T2Sort = { col: '', dir: 'asc' }; } catch (_) {}
    _bkV2.boatAssignMode = false; _bkV2.vanAssignMode = false; _bkV2.reconfirmMode = false; _bkV2LockModalOpen = false; bookingV2Render(); }, [fx.D1, route || null]);
  await page.waitForTimeout(1200);
  // legacy holds a closed trip's follow-up list once ops/27 has read it (the Manage panel, the dialog): read it here as they would
  await page.evaluate((cid) => window.laOps.weather.refreshDetail(cid), fx.CID);
  for (let i = 0; i < 3; i++) { await page.evaluate(() => bookingV2Render()); await page.waitForTimeout(450); }
}
async function vueDay(route) {
  await forgetLegacy(page);
  await goView(page, 'booking-vue', 400);
  await page.evaluate(([dd, rr]) => window.laVue._test.byTrip(dd, rr || null), [fx.D1, route || null]);
  await page.waitForFunction((dd) => !!document.querySelector('#bkvue-host .t2-shell') && document.querySelector('#bkvue-host .bt-dmo input')?.value === dd, fx.D1, { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(700);
}
const NOLEG = (s) => String(s || '').replace(/ · opens legacy By trip/g, '').replace(/ ?↗/g, '').replace(/^opens legacy By trip$/, '');
/** per booking row: lead · the lead's badges (text ~ title) · red? · AD cell · Special request · the Manage cell */
const rows = (host) => page.evaluate(([h, nl]) => {
  const N = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  const NL = eval(nl);
  return [...document.querySelectorAll(h + ' .t2-trip')].map((tp) => {
    const nCol = tp.querySelectorAll('thead th').length;
    const wx = /manage/i.test(tp.querySelector('thead th:last-child')?.innerText || '');
    const out = [...tp.querySelectorAll('tbody > tr.t2-row')].map((tr) => {
      const c = tr.children;
      const badges = [...c[2].querySelectorAll('.t2-ckok, .t2-ckns')].map((x) => N(x.innerText) + ' ~ ' + x.getAttribute('title'));
      return [N(c[2].querySelector('.t2-lead')?.innerText), badges.join(' / '), tr.classList.contains('t2-cklost') ? 'RED' : '-', N(c[3].innerText) + (c[3].getAttribute('title') ? ' ~ ' + c[3].getAttribute('title') : ''),
        N(c[13].innerText), [...c[13].querySelectorAll('.t2-movedin[title]')].map((x) => x.getAttribute('title')).join(' / '),
        wx ? NL(N(c[c.length - 1].innerText)) : '', c.length + '/' + nCol].join(' | ');
    });
    if (wx) out.unshift('TH ' + N(tp.querySelector('thead th:last-child').innerText));
    return out;
  });
}, [host, NOLEG.toString()]);
const notice = (host) => page.evaluate((h) => {
  const N = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  const nc = document.querySelector(h + ' .bt-notice .bt-ncb'); if (!nc) return [];
  return [...nc.children].filter((x) => !x.classList.contains('t2-hd-warn')).map((x) => N(x.innerText) + [...x.querySelectorAll('button[title]')].map((b) => ' ~ ' + b.getAttribute('title')).join(''));
}, host);

/** §afterSave · what a save can change on screen: the day's cards (t_vue7a's reading), the rows' day-action cells (rows above), each row's
    Pay cell and the Notice */
const pays = (host) => page.evaluate((h) => [...document.querySelectorAll(h + ' tr.t2-row')].map((tr) => {
  const N = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  const pay = tr.querySelector('.t2-pay'), td = pay && pay.closest('td');
  return 'PAY ' + N(tr.querySelector('.t2-lead')?.innerText) + ' | ' + N(td ? td.innerText : '');
}), host);
const drawn = async (host) => (await dayCards(page, host)).concat(...(await rows(host)), (await notice(host)).map((x) => 'NC ' + x), await pays(host));
const rowHas = (lead, x) => (a) => a.some((l) => l.startsWith(lead + ' |') && l.includes(x));
const payIs = (lead, x) => (a) => a.some((l) => l.startsWith('PAY ' + lead + ' |') && l.includes(x));
const has = (x) => (a) => a.some((l) => l.includes(x));

console.log('[1] the day actions on screen, legacy vs Vue');
await legacyDay();
const L1 = await rows('#bkv2-host'), L1n = await notice('#bkv2-host');
await vueDay();
const V1 = await rows('#bkvue-host'), V1n = await notice('#bkvue-host');
ok(L1.length === 3 && L1.flat().length >= 8, 'legacy drew 3 trips and the rows (' + L1.flat().length + ')');
for (let i = 0; i < Math.max(L1.length, V1.length); i++) cmp('trip ' + (i + 1) + ' rows (' + (V1[i] || []).length + ' lines)', L1[i], V1[i]);
cmp('the Notice card: ' + V1n.join(' / '), L1n, V1n);
const flat = V1.flat().join('\n');
ok(/✓ ขึ้นเรือ ~ เช็คอินขึ้นเรือครบแล้ว 2 คน/.test(flat) && /⚠ NS 1 ~ No-show 1\/3 คน \(ท่าเรือ\) · 08:10 · ไม่มาที่ท่า · late/.test(flat) && /\| RED \| 2 3 ~ จองมา 3 · เดินทางจริง 2/.test(flat)
  && /✓ ขึ้นรถ/.test(flat) && /⛵ กลับเข้าท่า · รอตกลง/.test(flat) && /⛵ กลับเข้าท่า · คืน 50%/.test(flat) && /TH ⛈ MANAGE/i.test(flat) && /Notify agent/.test(flat)
  && /Notified · awaiting Choose result…/.test(flat) && /→ Sea Star ฿2,400 · our van → Chalong 08:00 undo/.test(flat),
  'the cases are all on screen (✓ boarded, NS with its red row and struck AD, ✓ van, two turn-backs, the Manage column: notify / notified / partner)');
ok(V1n.some((x) => /^✓ เช็คอินหน้างาน รถ 3\/3 ท่าเรือ 3\/7 · No-show 1/.test(x)) && V1n.some((x) => /^⛵ ออกเรือแล้วกลับเข้าท่า · 2 booking · 6 pax .*รอตกลงเรื่องเงิน 1 ใบ/.test(x)),
  'the Notice: the check-in bar (van 3/3, pier 3/7 with the closed trip\'s boat · No-show 1) and the turn-back line (2 booking · 6 pax · 1 money not agreed)');
ok(await page.evaluate(() => window.__log.some((x) => /^GET \/v1\/weather-closures\/wx_7e1/.test(x))), 'Vue read the closed trip\'s follow-up list (GET /v1/weather-closures/{closure_id})');

console.log('[1b] the Agency / Zone header sort (legacy bookingV2Tab2SetSort), legacy vs Vue');
const order = (h) => page.evaluate((hh) => [...document.querySelectorAll(hh + ' .t2-trip')].map((tp) => [tp.querySelector('thead th.t2-ag')?.innerText.trim() + ' / ' + tp.querySelector('thead th.t2-zn')?.innerText.trim(),
  [...tp.querySelectorAll('tbody > tr.t2-row .t2-lead')].map((x) => x.innerText.trim()).join(', ')].join(' : ')), h);
for (const [col, n] of [['ag', 1], ['ag', 2], ['zn', 1], ['zn', 2]]) {
  await legacyDay();
  for (let i = 0; i < n; i++) { await page.evaluate((c) => document.querySelector('#bkv2-host .t2-trip thead th.t2-' + c).click(), col); await page.waitForTimeout(500); }
  const L = await order('#bkv2-host');
  await vueDay();
  for (let i = 0; i < n; i++) { await page.evaluate((c) => document.querySelector('#bkvue-host .t2-trip thead th.t2-' + c).click(), col); await page.waitForTimeout(300); }
  const V = await order('#bkvue-host');
  cmp((col === 'ag' ? 'Agency' : 'Zone') + ' × ' + n + ': ' + V.join(' | '), L, V);
}
await page.evaluate(() => { _bkV2T2Sort = { col: '', dir: 'asc' }; });

console.log('[2] the check-in bar opens the check-in pages');
for (const [btn, view] of [['van', 'vancheckin'], ['pier', 'piercheckin']]) {
  await legacyDay();
  await page.evaluate((v) => [...document.querySelectorAll('#bkv2-host .bt-notice button')].find((b) => (b.getAttribute('onclick') || '').includes(v))?.click(), view);
  await page.waitForTimeout(500);
  const L = await page.evaluate(() => document.querySelector('.nav-item.active')?.dataset.view || '');
  await vueDay();
  await page.evaluate((b) => document.querySelector('#bkvue-host [data-ck="' + b + '"]')?.click(), btn);
  await page.waitForTimeout(500);
  const Vv = await page.evaluate(() => document.querySelector('.nav-item.active')?.dataset.view || '');
  ok(Vv === view && L === Vv, 'the ' + btn + ' button opens ' + Vv + ' (legacy: ' + L + ')');
}

console.log('[3] the turn-back dialog (ops/36 tbSave / tbRemove): legacy vs Vue');
const dlgText = () => page.evaluate(() => { const d = document.querySelector('#ck-reason-ov'); if (!d) return null;
  const N = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  return N(d.innerText) + ' | ' + [...d.querySelectorAll('button.on')].map((b) => N(b.innerText)).join(',') + ' | ' + ['tb-note', 'tb-pct', 'tb-amt', 'tb-mnote'].map((i) => d.querySelector('#' + i)?.value).join(','); });
const openTbOn = async (side, lead) => {
  const h = side === 'L' ? '#bkv2-host' : '#bkvue-host';
  await page.evaluate(([hh, ld]) => [...document.querySelectorAll(hh + ' tr.t2-row')].find((t) => t.innerText.includes(ld))?.querySelector('.t2-movedin[title*="กลับเข้าท่า"]')?.click(), [h, lead]);
  await page.waitForTimeout(400);
};
async function sameTb(name, lead, act, opt = {}) {
  await legacyDay();
  await reset(); accept = opt.accept !== false;
  if (opt.reply) await page.evaluate((r) => { window.__reply = eval(r); }, opt.reply);
  const after = !!opt.kind && !opt.refused && !opt.none;
  const L0 = after ? await drawn('#bkv2-host') : null;
  await openTbOn('L', lead);
  const Lt = await dlgText();
  await act();
  await page.waitForTimeout(900);
  const Ld = dialogs.slice(), Ls = (await state()).sent, Lopen = !!(await dlgText());
  const readL = after ? await settle(page, '#bkv2-host', { echo: true }) : false;
  const La = after ? await drawn('#bkv2-host') : null;
  await closeLegacyDlg();
  await vueDay();
  await reset(); accept = opt.accept !== false;
  if (opt.reply) await page.evaluate((r) => { window.__reply = eval(r); }, opt.reply);
  await openTbOn('V', lead);
  const Vt = await dlgText();
  if (opt.text) cmp(name + ' · the dialog says the same: ' + String(Vt).slice(0, 160) + '…', Lt, Vt);
  await act();
  await page.waitForTimeout(1100);
  const Vd = dialogs.slice(), st = await state(), Vopen = !!(await dlgText());
  await logSkipped(page, name);
  if (after) sameAfter(ok, name, { L0, La, Va: (await settle(page, '#bkvue-host'), await drawn('#bkvue-host')), expect: opt.expect, readL, readV: true });
  ok(Ld.join('|') === Vd.join('|'), name + ' · the same questions: ' + (Vd.join(' / ') || '(none)') + (Ld.join('|') === Vd.join('|') ? '' : '\n        legacy: ' + Ld.join(' / ')));
  if (opt.none) { ok(!Ls.length && !st.sent.length && !st.wrote.length && Vopen === Lopen, name + ' · nothing sent on either side, the dialog ' + (Vopen ? 'stays' : 'closed')); }
  else {
    ok(Ls.length > 0 && reqStr(Ls) === reqStr(st.sent), name + ' · the same requests: ' + reqStr(st.sent) + (reqStr(Ls) === reqStr(st.sent) ? '' : '\n        legacy: ' + reqStr(Ls)));
    if (opt.refused) ok(!st.wrote.length && !st.reads.length && st.fails.length === 1 && Vopen && Lopen, name + ' · refused: the red toast (' + st.fails.join(' / ') + '), nothing written or read, the dialog stays open');
    else ok(st.wrote.includes(opt.kind) && st.reads.some((x) => /^GET \/operations\/by-trip/.test(x)) && !Vopen && !st.fails.length, name + ' · after the yes: wrote ' + opt.kind + ', the dialog closed, the day read again');
  }
  if (Vopen) await page.evaluate(() => document.querySelector('#ck-reason-ov .x')?.click());
  await closeLegacyDlg();
}
const inDlg = (js) => () => page.evaluate((j) => { const d = document.querySelector('#ck-reason-ov'); const f = new Function('d', j); f(d); }, js);
const clickBtn = (box, text) => `[...d.querySelectorAll('#${box} button')].find((b) => b.innerText.includes(${JSON.stringify(text)})).click();`;
const typeIn = (id, v) => `{ const e = d.querySelector('#${id}'); e.value = ${JSON.stringify(v)}; e.dispatchEvent(new Event('input', { bubbles: true })); }`;
const footer = (text) => `[...d.querySelectorAll('.ck-df button')].find((b) => b.innerText.trim() === ${JSON.stringify(text)}).click();`;
await sameTb('save: full charge, a new note', 'Dora TurnBack', async () => {
  await inDlg(clickBtn('tb-money', 'เก็บเต็ม 100%') + typeIn('tb-note', 'กลับ 09:15 คลื่น 2 ม.') + typeIn('tb-mnote', 'agent ok'))();
  await page.waitForTimeout(150);
  await inDlg(footer('บันทึก'))();
}, { text: true, kind: 'trip-ops' });
await sameTb('save: a refund of 30 % and ฿500, reason boat', 'Eve Refund', async () => {
  await inDlg(clickBtn('tb-reason', 'เรือขัดข้อง') + typeIn('tb-pct', '30') + typeIn('tb-amt', '500'))();
  await page.waitForTimeout(150);
  await inDlg(footer('บันทึก'))();
}, { text: true, kind: 'trip-ops' });
await sameTb('save: a refund with no % or ฿ (the alert, nothing sent)', 'Dora TurnBack', async () => {
  await inDlg(clickBtn('tb-money', 'คืนเงินบางส่วน'))();
  await page.waitForTimeout(150);
  await inDlg(footer('บันทึก'))();
}, { none: true });
await sameTb('withdraw (ถอนรายการ)', 'Eve Refund', inDlg(footer('ถอนรายการ')), { kind: 'trip-ops' });
await sameTb('withdraw, Cancel on the question', 'Eve Refund', inDlg(footer('ถอนรายการ')), { none: true, accept: false });
await sameTb('save refused', 'Dora TurnBack', inDlg(footer('บันทึก')), { refused: true, reply: `() => window.__err(409, 'cancelled', 'Booking is cancelled: it did not sail')` });

console.log('[4] Notify agent on the closed trip (ops/27): legacy vs Vue');
async function sameNotify(name, opt = {}) {
  const go = (h) => page.evaluate((hh) => [...document.querySelectorAll(hh + ' tr.t2-row')].find((t) => t.innerText.includes('Finn Await'))?.querySelector('td:last-child button')?.click(), h);
  await legacyDay();
  await reset();
  if (opt.reply) await page.evaluate((r) => { window.__reply = eval(r); }, opt.reply);
  const after = !opt.refused, L0 = after ? await drawn('#bkv2-host') : null;
  await go('#bkv2-host'); await page.waitForTimeout(900);
  const Ls = (await state()).sent;
  const readL = after ? await settle(page, '#bkv2-host', { echo: true }) : false, La = after ? await drawn('#bkv2-host') : null;
  await vueDay();
  await reset();
  if (opt.reply) await page.evaluate((r) => { window.__reply = eval(r); }, opt.reply);
  await go('#bkvue-host'); await page.waitForTimeout(1100);
  const st = await state();
  await logSkipped(page, name);
  if (after) { const readV = await settle(page, '#bkvue-host'); sameAfter(ok, name, { L0, La, Va: await drawn('#bkvue-host'), expect: opt.expect, readL, readV }); }
  ok(Ls.length > 0 && reqStr(Ls) === reqStr(st.sent), name + ' · the same request: ' + reqStr(st.sent) + (reqStr(Ls) === reqStr(st.sent) ? '' : '\n        legacy: ' + reqStr(Ls)));
  if (opt.refused) ok(!st.wrote.length && !st.reads.length && st.fails.length === 1, name + ' · refused: the red toast (' + st.fails.join(' / ') + '), nothing written or read');
  else ok(st.wrote.includes('weather') && st.reads.some((x) => /^GET \/operations\/by-trip/.test(x)) && st.reads.some((x) => /^GET \/v1\/weather-closures\/wx_7e1/.test(x)) && !st.fails.length,
    name + ' · after the yes: wrote weather, the day and its follow-up list read again');
}
await sameNotify('Notify agent');
await sameNotify('Notify agent refused', { refused: true, reply: `() => window.__err(409, 'conflict', 'Already notified')` });

console.log('[5] + Lock seats (legacy bookingV2LockFromCalendar): legacy vs Vue');
async function sameLock(name, opt = {}) {
  await legacyDay(fx.rA);
  await reset();
  if (opt.reply) await page.evaluate((r) => { window.__reply = eval(r); }, opt.reply);
  const after = !opt.refused, L0 = after ? await drawn('#bkv2-host') : null;
  await page.evaluate(() => document.querySelector('#bkv2-host [data-btlock]').click());
  await page.waitForTimeout(500);
  const Lf = await page.evaluate(() => [_bkV2LockForm.scope, _bkV2LockForm.routeId, _bkV2LockForm.date].join(' '));
  await page.evaluate(([e, d]) => { Object.assign(_bkV2LockForm, { holderType: 'office', holderName: '', qty: '3', reason: 'Walk-in hold', expiry: e ? d : '', expiryTime: e || '' }); bookingV2LockCreateSubmit(); }, [opt.exp || '', fx.D1]);
  await page.waitForTimeout(800);
  const Ls = (await state()).sent;
  await page.evaluate(() => { _bkV2LockModalOpen = false; try { bookingV2Render(); } catch (_) {} });
  const readL = after ? await settle(page, '#bkv2-host', { echo: true }) : false, La = after ? await drawn('#bkv2-host') : null;
  await vueDay(fx.rA);
  await reset();
  if (opt.reply) await page.evaluate((r) => { window.__reply = eval(r); }, opt.reply);
  await page.evaluate(() => document.querySelector('#bkvue-host [data-btlock]').click());
  await page.waitForSelector('.bkvue-lk-form [data-lkf="route"]', { timeout: 4000 }).catch(() => {});
  const Vf = await page.evaluate(() => ['day', document.querySelector('.bkvue-lk-form [data-lkf="route"]')?.value, document.querySelector('.bkvue-lk-form [data-lkf="date"]')?.value].join(' '));
  ok(Lf === Vf && Vf.includes(fx.rA) && Vf.includes(fx.D1), name + ' · the form opens on the same programme and day: ' + Vf + (Lf === Vf ? '' : ' (legacy: ' + Lf + ')'));
  await page.selectOption('.bkvue-lk-form [data-lkf="holder"]', 'office');
  await page.fill('.bkvue-lk-form [data-lkf="qty"]', '3'); await page.fill('.bkvue-lk-form [data-lkf="reason"]', 'Walk-in hold');
  if (opt.exp) { await page.fill('.bkvue-lk-form [data-lkf="expiry"]', fx.D1); await page.fill('.bkvue-lk-form [data-lkf="exptime"]', opt.exp); }
  await page.click('.bkvue-lk-form [data-lkf="go"]');
  await page.waitForTimeout(1000);
  const st = await state(), open = await page.evaluate(() => !!document.querySelector('.bkvue-lk-form'));
  await logSkipped(page, name);
  if (after) { const readV = await settle(page, '#bkvue-host'); // the new lock shows only in the holder list, left out below: no 'legacy changed' check
    void L0; sameAfter(ok, name, { La, Va: await drawn('#bkvue-host'), expect: opt.expect, readL, readV,
    omit: { re: /^No seat lock on this day$|held · the holders are on the Seat Locks tab$/, why: 'the Seat Lock card holder list (Vue GAP: legacy names each holder from its own lock records, Vue shows the held seats of the server)' } }); }
  ok(Ls.length > 0 && reqStr(Ls) === reqStr(st.sent), name + ' · the same request: ' + reqStr(st.sent) + (reqStr(Ls) === reqStr(st.sent) ? '' : '\n        legacy: ' + reqStr(Ls)));
  if (opt.refused) ok(open && !st.wrote.length && st.fails.length === 1, name + ' · refused: the red toast (' + st.fails.join(' / ') + '), the form stays, nothing written');
  else ok(!open && st.wrote.includes('seat_lock') && st.reads.some((x) => /^GET \/operations\/by-trip/.test(x)), name + ' · after the yes: the form closed, wrote seat_lock, the day read again');
  if (open) await page.evaluate(() => document.querySelector('.bkvue-lk-form').dispatchEvent(new MouseEvent('click', { bubbles: true })));
}
await sameLock('new day lock');
// main §lkExpTime (8f51ea2b): the expiry's release time rides along as expiry_time
await sameLock('new day lock expiring on the day at 17:30', { exp: '17:30' });
await sameLock('new day lock refused', { refused: true, reply: `() => window.__err(403, 'forbidden', 'Not allowed')` });

console.log('[5b] the Pay chip\'s window (legacy bookingV2RowPayAction; ops/30 bookingV2PayDoCreate / bookingV2PayDoRecord): legacy vs Vue');
const payText = () => page.evaluate(() => {
  const m = document.querySelector('#bkvue-pay > div') || document.querySelector('#acct-modal > div'); if (!m) return null;
  const c = m.cloneNode(true);
  // the slips and the document are legacy's windows on both sides (Vue's say ↗); legacy's "ยังไม่ได้แนบ" list belongs to them
  c.querySelectorAll('button, label, [data-pay="slipadd"], #bkv2-pay-slips').forEach((x) => { if (x.id === 'bkv2-pay-slips' || /สลิป|ดูเอกสาร/.test(x.textContent)) x.remove(); });
  // the words only: the two frames lay out the same text with different whitespace between elements
  return c.textContent.replace(/\s+/g, '') + ' | amt ' + (m.querySelector('#bkv2-pay-amt')?.value ?? '-');
});
const payOpen = (h, lead) => page.evaluate(([hh, ld]) => [...document.querySelectorAll(hh + ' tr.t2-row')].find((t) => t.innerText.includes(ld))?.querySelector('.t2-pay')?.click(), [h, lead]);
async function samePay(name, lead, act, opt = {}) {
  await legacyDay();
  await page.evaluate(() => { if (typeof SB_INVOICES !== 'undefined') SB_INVOICES.length = 0; bookingV2Render(); });
  await reset(); accept = opt.accept !== false;
  if (opt.reply) await page.evaluate((r) => { window.__reply = eval(r); }, opt.reply);
  const after = !!opt.kind && !!act, D0 = after ? await drawn('#bkv2-host') : null;
  await payOpen('#bkv2-host', lead); await page.waitForTimeout(400);
  const L0 = await payText();
  if (act) { await act(); await page.waitForTimeout(900); }
  const L1 = await payText(), Ld = dialogs.slice(), Ls = (await state()).sent;
  await page.evaluate(() => { try { acctModalClose(); } catch (_) {} });
  const readL = after ? await settle(page, '#bkv2-host', { echo: true }) : false, Da = after ? await drawn('#bkv2-host') : null;
  await vueDay();
  await reset(); accept = opt.accept !== false;
  if (opt.reply) await page.evaluate((r) => { window.__reply = eval(r); }, opt.reply);
  await payOpen('#bkvue-host', lead); await page.waitForTimeout(400);
  const V0 = await payText();
  cmp(name + ' · the window says the same: ' + V0, L0, V0);
  if (!act) { await page.evaluate(() => document.querySelector('#bkvue-pay')?.click()); return; }
  await act(); await page.waitForTimeout(1100);
  const V1 = await payText(), Vd = dialogs.slice(), st = await state();
  await logSkipped(page, name);
  if (after) { await page.evaluate(() => document.querySelector('#bkvue-pay')?.click()); const readV = await settle(page, '#bkvue-host'); sameAfter(ok, name, { L0: D0, La: Da, Va: await drawn('#bkvue-host'), expect: opt.expect, readL, readV }); }
  ok(Ld.join('|') === Vd.join('|'), name + ' · the same questions: ' + (Vd.join(' / ') || '(none)') + (Ld.join('|') === Vd.join('|') ? '' : '\n        legacy: ' + Ld.join(' / ')));
  if (opt.none) ok(!Ls.length && !st.sent.length && !st.wrote.length, name + ' · nothing sent on either side');
  else ok(Ls.length > 0 && reqStr(Ls) === reqStr(st.sent), name + ' · the same requests: ' + reqStr(st.sent) + (reqStr(Ls) === reqStr(st.sent) ? '' : '\n        legacy: ' + reqStr(Ls)));
  cmp(name + ' · then the window says the same: ' + V1, L1, V1);
  if (opt.kind) ok(st.wrote.includes(opt.kind) && st.reads.some((x) => /^GET \/operations\/by-trip/.test(x)) && !st.fails.length, name + ' · after the yes: wrote ' + opt.kind + ', the day read again');
  if (opt.refused) ok(!st.wrote.length && !st.reads.length && st.fails.length === 1, name + ' · refused: the red toast (' + st.fails.join(' / ') + '), nothing written or read');
  await page.evaluate(() => document.querySelector('#bkvue-pay')?.click());
}
const payBtn = (re) => () => page.evaluate((r) => [...(document.querySelector('#bkvue-pay') || document.querySelector('#acct-modal')).querySelectorAll('button')].find((b) => new RegExp(r).test(b.innerText)).click(), re);
const setPay = (amt, method) => page.evaluate(([a, m]) => { const i = document.querySelector('#bkv2-pay-amt'); i.value = a; i.dispatchEvent(new Event('input', { bubbles: true }));
  const s = document.querySelector('#bkv2-pay-method'); s.value = m; s.dispatchEvent(new Event('change', { bubbles: true })); }, [amt, method]);
const newInv = `(m, p, b) => (p === '/v1/invoices' ? { id: 'inv-new', number: 'INV-NEW1', kind: 'booking', agent_id: b.agent_id, booking_ids: b.booking_ids, status: 'issued', total: 1000, paid: 0, balance: 1000, received: 0 } : {})`;
const paidInv = (over) => `(m, p, b) => { if (!/\\/payments$/.test(p)) return {}; ${over ? "if (!b.overpay_anyway) return window.__err(409, 'overpayment', 'Paid more than the balance (฿100 over). Save anyway?');" : ''}
  return { id: 'inv-e', number: 'INV-7E5', kind: 'booking', booking_ids: ['srv-5'], status: 'paid', total: 1000, paid: 1000, balance: 0, received: 1000 }; }`;
await samePay('no invoice yet: issue one', 'Anna Boarded', payBtn('^ออก'), { reply: newInv, kind: 'invoice-create' });
await samePay('issue refused', 'Anna Boarded', payBtn('^ออก'), { refused: true, reply: `(m, p) => (p === '/v1/invoices' ? window.__err(403, 'forbidden', 'Not allowed') : {})` });
await samePay('a partly paid invoice: record the balance by cash', 'Eve Refund', async () => { await setPay('600', 'cash'); await payBtn('บันทึกรับเงิน')(); }, { reply: paidInv(false), kind: 'invoice-payment' });
await samePay('overpaid: the server\'s question, then overpay_anyway', 'Eve Refund', async () => { await setPay('700', 'transfer'); await payBtn('บันทึกรับเงิน')(); }, { reply: paidInv(true), kind: 'invoice-payment' });
await samePay('overpaid, Cancel on the question', 'Eve Refund', async () => { await setPay('700', 'transfer'); await payBtn('บันทึกรับเงิน')(); }, { reply: paidInv(true), accept: false });
await samePay('no amount: legacy\'s alert, nothing sent', 'Eve Refund', async () => { await setPay('0', 'cash'); await payBtn('บันทึกรับเงิน')(); }, { none: true });

console.log('[5c] a partner booking\'s undo (ops/27 tcxPtUndo; §vue7h): the question, POST …/undo-partner {}, legacy vs Vue');
const undoReply = `(m, p) => { if (!/undo-partner$/.test(p)) return {}; const c = JSON.parse(JSON.stringify(window.__CLOSURE)); const f = c.bookings.find((x) => x.booking_id === 'srv-8');
  Object.assign(f, { status: 'notified', outcome: null, resolved_at: null, resolved_by: null, partner: null }); return c; }`;
for (const [name, yes, reply] of [['undo, OK', true, undoReply], ['undo, Cancel', false, undoReply], ['undo refused', true, `() => window.__err(409, 'not_partner', 'This booking was not sent to a partner')`]]) {
  const run = async (h, sel) => {
    await (h === '#bkv2-host' ? legacyDay() : vueDay());
    await reset(); accept = yes;
    await page.evaluate((r) => { window.__reply = eval(r); }, reply);
    const host = h, d0 = await drawn(host);
    const hit = await page.evaluate(([hh, q]) => { const tr = [...document.querySelectorAll(hh + ' tr.t2-row')].find((t) => t.innerText.includes('Hana Partner')); const b = tr && tr.querySelector(q); if (b) b.click(); return !!b; }, [h, sel]);
    await page.waitForTimeout(900);
    const d = dialogs.slice(), st = await state();
    // §afterSave · the day once read again (legacy: the change feed's echo)
    const read = yes && name === 'undo, OK' ? await settle(page, host, { echo: host === '#bkv2-host' }) : false;
    return { hit, d, st, d0, d1: read !== false || (yes && name === 'undo, OK') ? await drawn(host) : null, read };
  };
  const L = await run('#bkv2-host', 'button[onclick*="tcxPtUndo"]'), V = await run('#bkvue-host', '[data-wx="ptundo"]');
  await logSkipped(page, name);
  if (name === 'undo, OK') sameAfter(ok, name, { L0: L.d0, La: L.d1, Va: V.d1, readL: L.read, readV: V.read,
    expect: (a) => a.some((l) => l.startsWith('Hana Partner |') && !l.includes('Sea Star') && l.includes('Choose result')) });
  ok(L.hit && V.hit && L.d.join('|') === V.d.join('|'), name + ' · the same question: ' + V.d.join(' / ') + (L.d.join('|') === V.d.join('|') ? '' : '\n        legacy: ' + L.d.join(' / ')));
  ok(reqStr(L.st.sent) === reqStr(V.st.sent) && (yes ? V.st.sent.length === 1 : !V.st.sent.length), name + ' · the same requests: ' + (reqStr(V.st.sent) || '(none)') + (reqStr(L.st.sent) === reqStr(V.st.sent) ? '' : '\n        legacy: ' + reqStr(L.st.sent)));
  ok(L.st.fails.join() === V.st.fails.join(), name + ' · the same red toast: ' + (V.st.fails.join(' / ') || '(none)') + (L.st.fails.join() === V.st.fails.join() ? '' : '\n        legacy: ' + L.st.fails.join(' / ')));
  if (yes && !V.st.fails.length) ok(V.st.wrote.includes('weather') && V.st.reads.some((x) => /^GET \/operations\/by-trip/.test(x)), name + ' · after the yes: wrote weather, the day read again');
}

console.log('[6] what stays legacy\'s opens legacy By trip on that day');
const still = [
  // Choose result… on a notified booking (legacy tcxDlgOpen) is Vue's since 7i (t_vue7i)
  // a partner booking's undo ([5c]), the pay window's slip for this payment, + extra and ⬆ upgrade sale are Vue's since 7h (t_vue7h)
  // the pay window's 📎 สลิป and ดูเอกสาร are Vue's since 7l (t_vue7l): they open Vue's slip window / invoice document (checked below)
  ['the Compact view', '#bkvue-host .btc-tg button[data-v="compact"]'],
];
for (const [what, sel, win] of [['the pay window\'s slips', '#bkvue-pay [data-pay="slips"]', '#bkvue-slips'], ['the pay window\'s invoice document', '#bkvue-pay [data-pay="doc"]', '#bkvue-doc']]) {
  await vueDay();
  await payOpen('#bkvue-host', 'Eve Refund'); await page.waitForTimeout(300);
  const has = await page.evaluate((s) => { const b = document.querySelector(s); if (b) b.click(); return !!b; }, sel);
  await page.waitForTimeout(600);
  ok(has && await page.evaluate((w) => !!document.querySelector(w), win), what + ' opens Vue\'s window (' + win + ')');
  await page.evaluate((w) => { const b = [...document.querySelectorAll(w + ' button')].find((x) => x.textContent.trim() === 'ปิด'); if (b) b.click(); }, win);
  await page.waitForTimeout(300);
  await page.evaluate(() => { document.querySelector('#bkvue-pay button')?.click(); });
}
for (const [what, sel, payOf] of still) {
  await vueDay();
  if (payOf) { await payOpen('#bkvue-host', payOf); await page.waitForTimeout(300); }
  const has = await page.evaluate((s) => !!document.querySelector(s), sel);
  if (!has) { ok(false, what + ': not found (' + sel + ')'); continue; }
  await page.evaluate(() => { _bkV2.tab = 'cal'; _bkV2.filterDate = null; });
  await page.evaluate((s) => document.querySelector(s).click(), sel);
  await page.waitForTimeout(500);
  const s2 = await page.evaluate(() => [document.querySelector('.nav-item.active')?.dataset.view, _bkV2.tab, _bkV2.filterDate].join(' '));
  ok(s2 === 'booking bytrip ' + fx.D1, what + ' → ' + s2);
}

const real = errors.filter((e) => /^pageerror:|\[laVue\]|render failed/.test(e));
ok(real.length === 0, 'no page or Vue errors' + (real.length ? ': ' + real.slice(0, 3).join(' · ') : ''));
await close();
console.log(fails ? '\n✖ ' + fails + ' failed' : '\n✓ ผ่านทุกข้อ');
process.exit(fails ? 1 : 0);
