// t_vue7d · Booking › By trip · date in Vue, Phase 7d: the row money cells, Re-confirm mode and Restore, against legacy's By trip on the SAME
// fake server answers.   npm run build:vue && node test/ui/t_vue7d.mjs
// One day, two programmes. The bookings carry what the server answers on a booking (README Money "On the booking"): an invoice (partial; one
// shared with other bookings), fee items, a staff trip with nothing owed (internal_free), two proforma bookings the Daily PFM has on hold and
// past the cutoff (legacy reads pfm_status from the booking; Vue from GET /v1/pfm?date=), a Love Kingdom line with a deposit, cash on tour,
// a reschedule fee collected in cash, an upgrade in force with its sale not yet collected, on-tour sales (legacy loads them through its
// adapter, ops/36 loadTourSales; Vue reads GET /v1/tour-sales?date=), a booking re-confirmed by phone and a cancelled one.
// [1] the Add-on / Pay / Total cells, row by row (text and the chips' titles).
// [2] Re-confirm mode: the mode cards, the column head, each row's cell, the strip.
// [3] its writes (ops/39): List, โทร, ×, all (the question; one PUT per booking), a refusal: method / path / headers / body, wrote, the day read
//     again after a yes, nothing written or read after a refusal.
// [4] Restore of a cancelled booking (ops/40 tx): the question, POST /restore with If-Match, the toasts, the day read again; a refusal.
// [5] what is still legacy's opens legacy By trip on that day · no page or Vue errors.
// §afterSave: the fake server applies each yes to its data (test/ui/lib/fakeOpsApply.mjs: the booking's reconfirm record, the restored
// booking back on the day, the re-confirm warning); both sides start from the same data, and after the save legacy's redrawn day and
// Vue's are compared line by line (the day's cards and every row's cells), the change showing where the write puts it.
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
  const D1 = day(5), D0 = day(2);
  const fam = (rid) => (typeof bookingV2RouteFamily === 'function' && bookingV2RouteFamily(rid)) || null;
  const isLand = (r) => typeof laIsLandRoute === 'function' && laIsLandRoute(r);
  const byName = (re) => ROUTES.find((r) => re.test(r.name) && !isLand(r.id));
  const rA = byName(/Similan Islands by Speedboat/), rB = byName(/Similan Islands - PG/), rC = byName(/Phi Phi Bamboo by Speedboat/);
  const boat = (id) => BOATS.find((b) => b.id === id);
  const [bA1, bC] = ['b1', 'b11'].map(boat);
  // the agents' billing terms are legacy's own data (SB_AGENTS); the server's /v1/agents answers the same
  const ags = SB_AGENTS.filter((a) => a && a.id && a.name && a.id !== 'a_b2c').slice(0, 2);
  ags[0].payType = 'invoice'; ags[1].payType = 'proforma';
  if (!SB_AGENTS.some((a) => a.id === 'a_b2c')) SB_AGENTS.push({ id: 'a_b2c', name: 'Love Kingdom (B2C)', code: 'B2C', payType: 'cot' });
  else SB_AGENTS.find((a) => a.id === 'a_b2c').payType = 'cot';
  const INV = ags[0].id, PF = ags[1].id;
  const areas = (typeof SB_PICKUP_AREAS !== 'undefined' ? SB_PICKUP_AREAS : []).filter((a) => a && a.id && a.name);
  const areaPK = areas.find((a) => a.zone === 'PK') || areas[0];
  let seq = 0;
  const bk = (o) => {
    seq++;
    const id = 'srv-' + seq, ext = 'BK-T7D' + String(100 + seq);
    const b = Object.assign({ id, external_id: ext, code: ext, status: 'confirmed', version: 3, agent_id: INV, voucher_ref: 'VC7D' + seq,
      lead_pax: 'Guest ' + seq, hotel_name: 'Hotel ' + seq, room_number: '', pickup_area_id: areaPK && areaPK.id, pickup_area: areaPK && areaPK.name, pickup_zone: 'PK',
      pickup_self: false, total: 1000 * seq, passengers: [], add_ons: [], payment_state: 'none', fee_items: [], reschedules: [], upgrades: [], reconfirm: null, trips: [],
      is_b2c_legacy: false, is_internal: false, is_company: false, internal_free: false }, o);
    if (b.owed == null) b.owed = (+b.total || 0) + b.fee_items.reduce((s, f) => s + (+f.amount || 0), 0);
    return b;
  };
  const trip = (rid, pax, ops, x) => Object.assign({ id: 't' + (seq + 1) + rid, route_id: rid, service_date: D1, booking_mode: 'seat', pax, pax_total: Object.values(pax).reduce((a, b) => a + b, 0),
    zone: 'PK', pickup_text: '07:15-07:30', subtotal: 0, operations: Object.assign({ boat_id: null, boat_splits: [], van_parts: [] }, ops) }, x || {});
  const inv = (o) => Object.assign({ id: 'inv-' + seq, number: 'INV-' + seq, kind: 'booking', fee_type: null, status: 'issued', total: 0, paid: 0, balance: 0, received: 0 }, o);
  const B = [];
  B.push(bk({ lead_pax: 'Anna Invoice', total: 3000, fee_items: [{ type: 'reschedule', label: null, amount: 250, at: '2026-11-01T01:00:00Z' }],
    payment_state: 'partial', invoice: inv({ status: 'partial', total: 3250, paid: 1000, balance: 2250, received: 1000 }), trips: [trip(rA.id, { ad_fr: 2 }, { boat_id: 'b1' })] }));
  B.push(bk({ lead_pax: 'Boris Shared', total: 3000, payment_state: 'partial', invoice: inv({ status: 'partial', total: 9000, paid: 4000, balance: 5000, received: 4000 }), trips: [trip(rA.id, { ad_fr: 2 }, { boat_id: 'b1' })] }));
  B.push(bk({ lead_pax: 'Chen Staff', total: 0, purpose: 'staff_welfare', staff_id: 'st1', staff_purpose: 'welfare', internal_free: true, is_internal: true, trips: [trip(rA.id, { ad_th: 1 }, { boat_id: 'b1' })] }));
  B.push(bk({ lead_pax: 'Dora Hold', agent_id: PF, total: 2000, pfm_status: 'hold', past_cutoff: true, trips: [trip(rA.id, { ad_fr: 2 }, { boat_id: 'b1' })] }));
  B.push(bk({ lead_pax: 'Eve Alert', agent_id: PF, total: 2400, pfm_status: 'alert', past_cutoff: true, trips: [trip(rA.id, { ad_fr: 2 }, { boat_id: 'b1' })] }));
  B.push(bk({ lead_pax: 'Gus Cash', total: 4000, cash_on_tour_amount: 1500, cash_on_tour_currency: 'THB', cash_on_tour_handling: 'deduct',
    reschedules: [{ from_date: D0, to_date: D1, reason: 'sick', charge_type: 'partial', charge_amount: 300, collect: 'separate', at: '2026-11-02T02:00:00Z', by: 'Nok', route_id: rA.id, pax: null }],
    upgrades: [{ id: 'u1', label: 'Speedboat seat', sell_price: 800, to_company: 600, commission: 200, seller: '', note: '', collected: false, settle: 'pending', method: null, fee_pct: 0, fee: 0, customer_paid: 0, at: null, slips: [] }],
    trips: [trip(rC.id, { ad_fr: 2 }, { boat_id: 'b11', upgrade: { from_route_id: rB.id, to_route_id: rC.id, to_date: D1, kind: 'fill', reason: 'full boat', charge: 500, upgrade_id: 'u1' } })] }));
  B.push(bk({ lead_pax: 'Hana Phoned', reconfirm: { status: 'done', via: 'phone', at: D1 + 'T02:30:00Z', by: 'Nok', sent: false }, trips: [trip(rC.id, { ad_fr: 3 }, { boat_id: 'b11' })] }));
  B.push(bk({ lead_pax: 'Ivan Cancel', status: 'cancelled', cancellation: { category: 'sick', group: 'customer', note: 'flu', charge_type: 'none', charge_amount: 0, at: '2026-11-03T01:00:00Z', by: 'Nok' },
    cancellation_reason: 'Sick · flu', trips: [trip(rA.id, { ad_fr: 2 }, {})] }));
  // legacy draws a day's rows in the order its browser holds them; its adapter puts a Love Kingdom b2c_ line after the others, so it comes last here
  B.push(bk({ lead_pax: 'Finn Kingdom', agent_id: 'a_b2c', external_id: 'b2c_LOV77_1', code: 'b2c_LOV77_1', voucher_ref: 'LOV77', display_code: 'LOV77', total: 1500, payment_method: 'cot',
    payment_paid_status: 'deposit', payment_paid: 500, is_b2c_legacy: true, trips: [trip(rC.id, { ad_fr: 2 }, { boat_id: 'b11' })] }));
  const SALES = [
    { id: 'ts1', booking_id: B[5].id, trip_date: D1, service: 'Snorkel set', qty: 2, unit_price: 200, total: 400, to_company: 400, commission: 0, seller: '', method: 'cot', fee_pct: 0, fee: 0, customer_paid: 0, settle: 'pending', covered_by_pier: false, slips: [] },
    { id: 'ts2', booking_id: B[5].id, trip_date: D1, service: 'Photo', qty: 1, unit_price: 100, total: 100, to_company: 100, commission: 0, seller: '', method: 'cash', fee_pct: 0, fee: 0, customer_paid: 0, settle: 'done', covered_by_pier: false, slips: [] },
  ];
  const PFM = [B[3], B[4]].map((b) => ({ booking_id: b.id, kind: 'proforma', status: b.pfm_status, past_cutoff: b.past_cutoff, total: b.total, balance: b.total }));
  const H = (ad, chd, inf, foc) => ({ ad, chd, inf, foc, total: ad + chd + inf + foc });
  const row = (b) => { const t = b.trips[0]; const p = t.pax; const ad = (p.ad_fr || 0) + (p.ad_th || 0);
    return { booking_id: b.id, code: b.code, lead_pax: b.lead_pax, trip_id: t.id, booking_mode: 'seat', pax: H(ad, 0, 0, 0), lt_join_pax: 0, lt_charter_boats: 0, transfer_pax: 0, other_trips: [], other_trips_pick: null, amount: +b.total, pickup_time: null, pickup_time_end: null, pickup_at_pier: false, pickup_text: t.pickup_text, vehicle_line: '', special_request: '', payment_status: '' }; };
  const zeroPrep = { languages: {}, veg: 0, vegan: 0, halal: 0, allergy: 0, large_luggage: 0, longtail_join: 0, longtail_charter: 0, transfer_pax: 0 };
  const route = (r, o) => Object.assign({ route_id: r.id, route_name: r.name, family_id: (fam(r.id) || {}).id || null, pier: r.pier, departs: (r.times || [])[0] || null, bookings: 0, pax: H(0, 0, 0, 0), seat_pax: 0, charter_pax: 0,
    pending_approval: { bookings: 0, pax: 0 }, prep: zeroPrep, rows: [], unassigned: { boat: { bookings: 0, pax: 0 }, van: { bookings: 0, pax: 0 } }, boats: [], cancelled: null, cancelled_trip: { bookings: 0, pax: H(0, 0, 0, 0), pending: 0 }, checkin_lost: { ...H(0, 0, 0, 0), bookings: 0, booked: 0 } }, o);
  const live = (rid) => B.filter((b) => b.status === 'confirmed' && b.trips[0].route_id === rid);
  const paxOf = (L) => L.reduce((n, b) => n + Object.values(b.trips[0].pax).reduce((a, c) => a + c, 0), 0);
  const byTrip = { date: D1, land: false, day: { bookings: live(rA.id).length + live(rC.id).length, pax: H(paxOf(live(rA.id)) + paxOf(live(rC.id)), 0, 0, 0), pending_approval: { bookings: 0, pax: 0 } },
    routes: [
      route(rA, { bookings: live(rA.id).length, pax: H(paxOf(live(rA.id)), 0, 0, 0), seat_pax: paxOf(live(rA.id)), rows: live(rA.id).map(row), boats: [{ boat_id: bA1.id, boat_name: bA1.name, pax: paxOf(live(rA.id)), pax_by_type: { ad: paxOf(live(rA.id)), chd: 0, inf: 0, foc: 0 }, capacity: +bA1.cap, over: false, over_by: 0, ovn_hold: null, charter: false }] }),
      route(rC, { bookings: live(rC.id).length, pax: H(paxOf(live(rC.id)), 0, 0, 0), seat_pax: paxOf(live(rC.id)), rows: live(rC.id).map(row), boats: [{ boat_id: bC.id, boat_name: bC.name, pax: paxOf(live(rC.id)), pax_by_type: { ad: paxOf(live(rC.id)), chd: 0, inf: 0, foc: 0 }, capacity: +bC.cap, over: false, over_by: 0, ovn_hold: null, charter: false }] }),
    ],
    warnings: { boat: { bookings: 0, pax: 0, by_route: [] }, van: { bookings: 0, pax: 0, by_route: [] }, reconfirm: { bookings: 7, pax: 13, by_route: [{ route_id: rA.id, pax: 9 }, { route_id: rC.id, pax: 4 }] } },
    ovn_holds: [], cancelled_trip: { bookings: 0, pax: 0, pending: 0, by_route: [] } };
  const BT = { [D1]: byTrip };
  const avail = [[rA, bA1, paxOf(live(rA.id))], [rC, bC, paxOf(live(rC.id))]].map(([r, b, n]) => ({ route_id: r.id, service_date: D1, open: true, deployed_capacity: +b.cap, booked_pax: n, charter_pax: 0, locked_pax: 0, available_seats: +b.cap - n, unlimited: false,
    deployments: [{ boat_id: b.id, capacity: +b.cap, license_pax: b.licensePax || +b.cap, chartered: false }] }));
  Object.keys(TRIPS).forEach((k) => { delete TRIPS[k]; });
  TRIPS[D1] = { [bA1.id]: { route: rA.id, type: 'normal', booked: 0 }, [bC.id]: { route: rC.id, type: 'normal', booked: 0 } };
  if (typeof BOAT_CAP_OVR !== 'undefined') Object.keys(BOAT_CAP_OVR).forEach((k) => { delete BOAT_CAP_OVR[k]; });
  SB_BOOKINGS.length = 0;
  if (typeof SB_SEAT_LOCKS !== 'undefined') SB_SEAT_LOCKS.length = 0;
  if (typeof SB_INVOICES !== 'undefined') SB_INVOICES.length = 0;
  if (typeof SB_EXTRAS !== 'undefined') SB_EXTRAS.length = 0;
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
    if (/^\/v1\/bookings\/[^/]+\/tour-sales$/.test(p)) { const id = decodeURIComponent(p.split('/')[3]); return { tour_sales: SALES.filter((s) => s.booking_id === id) }; }
    if (/^\/v1\/bookings\/(srv-|BK-|b2c_)[^/]*$/.test(p)) { const id = decodeURIComponent(p.slice(13)); return B.find((b) => b.id === id || b.external_id === id) || null; }
    if (/^\/v1\/bookings\/[^/]+\/history$/.test(p)) return { history: [] };
    if (p === '/v1/pfm') return q.date === D1 ? { from: D1, to: D1, rows: PFM, totals: {} } : { rows: [] };
    if (p === '/v1/tour-sales') return { tour_sales: q.date === D1 ? SALES.map((s) => ({ ...s, day: D1 })) : [] };
    if (p === '/operations/van-board') return { date: q.date, routes: [] };
    if (p === '/operations/vans') return { vans: [] };
    if (p === '/v1/availability') return { days: avail.filter((a) => inRange(a.service_date, q)) };
    if (p === '/v1/routes') return { routes: names.routes };
    if (p === '/v1/route-families') return { families: names.families };
    if (p === '/v1/agents') return { agents: names.agents };
    if (p === '/v1/boats') return { boats: names.boats };
    if (p === '/v1/pickup-areas') return { areas: names.areas };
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
    const r = window.__reply ? window.__reply(m, p, b) : {};
    if (r instanceof Error) return Promise.reject(r);
    const a = window.__fake.apply(m, p, b);           // §afterSave · the yes changes the server's data
    return Promise.resolve(JSON.parse(JSON.stringify(a !== undefined ? a : r)));
  };
  O.call = (m, p, b, h) => send(m, p, b, h);
  O.bookingWrite = (m, p, bk, b) => send(m, p, b, bk && bk.opsVersion != null ? { 'If-Match': '"' + bk.opsVersion + '"' } : {});
  O.fail = (title, e) => { window.__fails.push(title + ' · ' + (e && e.message)); };
  const t0 = O.toast; O.toast = (o) => { window.__toasts.push(o.title + ' · ' + (o.status || '') + ' · ' + (o.sub || '')); try { return t0(o); } catch (_) { return null; } };
  const w0 = O.wrote; O.wrote = (k) => { window.__wrote.push(k); return w0(k); };
  window.__err = (status, code, message) => Object.assign(new Error(message), { status, code, body: { message, code } });
  window.__B = B;
  // §afterSave · the fake server applies each write to these fixtures (test/ui/lib/fakeOpsApply.mjs)
  window.__fake.use({ B, byTrip: BT, avail }, { row: (b) => row(b) });
  try { localStorage.setItem('la_bt_view', 'classic'); } catch (_) {}
  return { D1, rA: rA.id, rC: rC.id, sales: B[5].id };
});
console.log('day', fx.D1, '· routes', fx.rA, fx.rC);

const dialogs = [];
let accept = true;
page.on('dialog', (d) => { dialogs.push(d.type() + ': ' + d.message()); void (accept || d.type() === 'alert' ? d.accept() : d.dismiss()); });
const reset = () => page.evaluate(() => { window.__sent = []; window.__fails = []; window.__toasts = []; window.__wrote = []; window.__reply = null; window.__log = []; }).then(() => { dialogs.length = 0; accept = true; });
const state = () => page.evaluate(() => ({ sent: window.__sent, fails: window.__fails, toasts: window.__toasts, wrote: window.__wrote, reads: window.__log.filter((x) => /by-trip/.test(x)) }));
const reqStr = (a) => a.map((r) => r.m + ' ' + r.p + ' ' + (r.h['If-Match'] || '-') + ' ' + JSON.stringify(r.b)).join(' ‖ ');
const cmp = (label, L, V) => {
  const a = JSON.stringify(L), b = JSON.stringify(V);
  if (a === b) { ok(true, label); return; }
  const la = Array.isArray(L) ? L : [L], vb = Array.isArray(V) ? V : [V];
  let shown = 0;
  for (let i = 0; i < Math.max(la.length, vb.length) && shown < 6; i++) if (JSON.stringify(la[i]) !== JSON.stringify(vb[i])) { console.log('      [' + i + ']\n        legacy: ' + String(JSON.stringify(la[i])).slice(0, 600) + '\n        vue:    ' + String(JSON.stringify(vb[i])).slice(0, 600)); shown++; }
  ok(false, label);
};

async function legacyDay(rc) {
  await forgetLegacy(page);           // §afterSave · the server's first data, legacy holding nothing of the last save
  await goView(page, 'booking', 400);
  await page.evaluate(([dd, rc]) => { laBookingState({ tab: 'bytrip', date: dd, route: null }); try { _bkV2T2Pier = 'all'; _bkV2T2Family = ''; _bkV2T2Q = ''; } catch (_) {}
    _bkV2.boatAssignMode = false; _bkV2.vanAssignMode = false; _bkV2.reconfirmMode = !!rc; bookingV2Render(); }, [fx.D1, !!rc]);
  await page.waitForTimeout(1200);
  // legacy holds a booking's on-tour sales once its adapter has read them (ops/36 loadTourSales, as the extra dialog does)
  await page.evaluate((id) => window.laOps.dayActions.loadTourSales(id), fx.sales);
  for (let i = 0; i < 3; i++) { await page.evaluate(() => bookingV2Render()); await page.waitForTimeout(500); }
}
async function vueDay(rc) {
  await forgetLegacy(page);
  await goView(page, 'booking-vue', 400);
  await page.evaluate((dd) => window.laVue._test.byTrip(dd), fx.D1);
  await page.waitForFunction((dd) => !!document.querySelector('#bkvue-host .t2-shell') && document.querySelector('#bkvue-host .bt-dmo input')?.value === dd, fx.D1, { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(600);
  const on = await page.evaluate(() => !!document.querySelector('#bkvue-host .bt-mc[data-mode="rc"]')?.classList.contains('on'));
  if (on !== !!rc) { await page.evaluate(() => document.querySelector('#bkvue-host .bt-mc[data-mode="rc"]').click()); await page.waitForTimeout(500); }
}
const NOLEG = (s) => String(s || '').replace(/ · opens legacy By trip/g, '').replace(/ ?↗/g, '');
/** per booking row: lead · Add-on badges · Pay cell · Total cell · the Pay / add-on chips' titles · (Re-confirm cell) */
const rows = (host) => page.evaluate(([h, nl]) => {
  const N = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  const NL = eval(nl);
  return [...document.querySelectorAll(h + ' .t2-trip')].map((tp) => {
    const rc = !!tp.querySelector('thead th:nth-child(19)');
    const out = [...tp.querySelectorAll('tbody > tr.t2-row')].map((tr) => {
      const c = tr.children;
      const titles = [...c[12].querySelectorAll('.t2-addoncell-badges [title]'), ...c[14].querySelectorAll('[title]')].map((x) => NL(x.getAttribute('title')));
      return [N(c[2].querySelector('.t2-lead')?.innerText), N(c[12].querySelector('.t2-addoncell-badges')?.innerText), N(c[14].innerText), N(c[15].innerText), titles.join(' ~ ')]
        .concat(rc ? [N(c[18] && c[18].innerText), [...(c[18] ? c[18].querySelectorAll('[title]') : [])].map((x) => x.getAttribute('title')).join(' ~ ')] : []).join(' | ');
    });
    const strip = tp.querySelector('.t2-boatstrip'); if (strip) out.unshift('STRIP ' + N(strip.innerText));
    if (rc) out.unshift('TH ' + N(tp.querySelector('thead th:nth-child(19)').innerText));
    tp.querySelectorAll('.t2-cxl-row').forEach((r) => out.push('CXL ' + [...r.children].map((c) => N(c.innerText)).join(' | ')));
    return out;
  });
}, [host, NOLEG.toString()]);
/** §afterSave · what a save can change on screen: the day's cards (t_vue7a's reading) and every trip's money / re-confirm cells */
const drawn = async (host) => (await dayCards(page, host)).concat(...(await rows(host)));
/** where a save must show: a booking's line holding `s`, or any line holding `s` */
const rowHas = (lead, s) => (a) => a.some((l) => l.startsWith(lead + ' |') && l.includes(s));
const has = (s) => (a) => a.some((l) => l.includes(s));
const modes = (host) => page.evaluate((h) => [...document.querySelectorAll(h + ' .bt-mc')].map((b) => b.className.replace(/\s+/g, ' ') + ' ' + b.innerText.replace(/\s+/g, ' ').trim()), host);

console.log('[1] the Add-on / Pay / Total cells, legacy vs Vue, row by row');
await legacyDay(false);
const L1 = await rows('#bkv2-host');
await vueDay(false);
const V1 = await rows('#bkvue-host');
ok(L1.length === 2 && L1.flat().length >= 9, 'legacy drew 2 trips and the rows (' + L1.flat().length + ')');
for (let i = 0; i < Math.max(L1.length, V1.length); i++) cmp('trip ' + (i + 1) + ' money cells (' + (V1[i] || []).length + ' lines)', L1[i], V1[i]);
const flat = V1.flat().join('\n');
ok(/Partial/.test(flat) && /ค้าง ฿2,250/.test(flat) && /\(ใบรวม\)/.test(flat) && /FOC · Welfare/.test(flat) && /On hold/.test(flat) && /เลย cutoff/.test(flat)
  && /Deposit/.test(flat) && /COT ฿1,500/.test(flat) && /เลื่อน · เก็บสด ฿300/.test(flat) && /ต้องเก็บ ฿500/.test(flat) && /Snorkel set ×2/.test(flat) && /↻ \+฿250/.test(flat),
  'the cases are all on screen (invoice, shared, staff, PFM hold / cutoff, Love Kingdom, COT, cash reschedule, upgrade, extras, fee)');
const asked = await page.evaluate(() => window.__log.filter((x) => /\/v1\/pfm|\/v1\/tour-sales/.test(x)));
ok(asked.some((x) => /^GET \/v1\/pfm date/.test(x)) && asked.some((x) => /^GET \/v1\/tour-sales date/.test(x)), 'Vue read GET /v1/pfm?date= and /v1/tour-sales?date=: ' + [...new Set(asked)].join(' / '));

console.log('[2] Re-confirm mode, legacy vs Vue');
await legacyDay(true);
const L2 = await rows('#bkv2-host'), L2m = await modes('#bkv2-host');
await vueDay(true);
const V2 = await rows('#bkvue-host'), V2m = await modes('#bkvue-host');
cmp('the mode cards with Re-confirm on: ' + V2m.join(' / '), L2m, V2m);
for (let i = 0; i < Math.max(L2.length, V2.length); i++) cmp('trip ' + (i + 1) + ' with the Re-confirm column and strip (' + (V2[i] || []).length + ' lines)', L2[i], V2[i]);
ok(V2.flat().some((x) => /^STRIP .*1\/3/.test(x)) && V2.flat().some((x) => /✓ โทร/.test(x)), 'the strip counts what is done (1/3 on Phi Phi) and the phoned row shows ✓ โทร');
// the Notice's Re-confirm cell enters the mode too (legacy's chip did)
await vueDay(false);
await page.evaluate(() => document.querySelector('#bkvue-host .btc-nt .c[data-k="rc"]')?.click());
await page.waitForTimeout(400);
ok(await page.evaluate(() => !!document.querySelector('#bkvue-host .bt-mc[data-mode="rc"].on') && !!document.querySelector('#bkvue-host .t2-boatstrip')), 'the Notice\'s Re-confirm cell turns Re-confirm mode on');

console.log('[3] the Re-confirm writes (ops/39): legacy vs Vue');
const LROW = (lead) => `[...document.querySelectorAll('#bkv2-host tr.t2-row')].find((t) => t.innerText.includes(${JSON.stringify(lead)}))`;
const VROW = (lead) => `[...document.querySelectorAll('#bkvue-host tr.t2-row')].find((t) => t.innerText.includes(${JSON.stringify(lead)}))`;
const btnIn = (rowJs, text) => `[...(${rowJs}).children[18].querySelectorAll('button')].find((b) => b.innerText.trim() === ${JSON.stringify(text)})`;
const click = async (js) => { await page.evaluate((j) => { const el = eval(j); if (!el) throw new Error('not found: ' + j); el.click(); }, js); };
async function same(name, act, opt = {}) {
  const after = !opt.refused && !opt.none;
  await legacyDay(true);
  await reset(); accept = opt.accept !== false;
  if (opt.reply) await page.evaluate((r) => { window.__reply = eval(r); }, opt.reply);
  const L0 = await drawn('#bkv2-host');
  await act('L');
  await page.waitForTimeout(900);
  const Ld = dialogs.slice(), Ls = (await state()).sent;
  const readL = after ? await settle(page, '#bkv2-host') : false;
  const La = after ? await drawn('#bkv2-host') : null;
  await vueDay(true);
  await reset(); accept = opt.accept !== false;
  if (opt.reply) await page.evaluate((r) => { window.__reply = eval(r); }, opt.reply);
  await act('V');
  await page.waitForTimeout(1100);
  const Vd = dialogs.slice(), st = await state();
  await logSkipped(page, name);
  if (after) {
    const readV = await settle(page, '#bkvue-host');
    sameAfter(ok, name, { L0, La, Va: await drawn('#bkvue-host'), expect: opt.expect, readL, readV });
  }
  ok(Ld.join('|') === Vd.join('|'), name + ' · the same questions: ' + (Vd.join(' / ') || '(none)') + (Ld.join('|') === Vd.join('|') ? '' : '\n        legacy: ' + Ld.join(' / ')));
  if (opt.none) { ok(!Ls.length && !st.sent.length && !st.wrote.length, name + ' · nothing sent on either side'); return st; }
  ok(Ls.length > 0 && reqStr(Ls) === reqStr(st.sent), name + ' · the same requests: ' + reqStr(st.sent) + (reqStr(Ls) === reqStr(st.sent) ? '' : '\n        legacy: ' + reqStr(Ls)));
  if (opt.refused) {
    ok(!st.wrote.length && !st.reads.length && st.fails.length === 1, name + ' · refused: the red toast (' + st.fails.join(' / ') + '), nothing written, nothing read again');
  } else {
    ok(st.wrote.includes(opt.kind) && st.reads.some((x) => /^GET \/operations\/by-trip/.test(x)), name + ' · after the yes: wrote ' + opt.kind + ' and the day read again (' + st.wrote.join(',') + ')');
    if (!opt.partial) ok(!st.fails.length, name + ' · no refusal toast' + (st.fails.length ? ': ' + st.fails.join(' / ') : ''));
  }
  return st;
}
const one = (lead, text) => (side) => click(btnIn(side === 'L' ? LROW(lead) : VROW(lead), text));
await same('List on a row', one('Anna Invoice', 'List'), { kind: 'booking-reconfirm', expect: (a) => rowHas('Anna Invoice', '| ✓ list × |')(a) && has('RE-CONFIRM 1/5')(a) });
await same('โทร on a row', one('Boris Shared', 'โทร'), { kind: 'booking-reconfirm', expect: rowHas('Boris Shared', '| ✓ โทร × |') });
await same('× on a re-confirmed row', one('Hana Phoned', '×'), { kind: 'booking-reconfirm-clear', expect: (a) => rowHas('Hana Phoned', '| List โทร |')(a) && has('RE-CONFIRM 0/3')(a) });
await same('List refused', one('Anna Invoice', 'List'), { refused: true, reply: `() => window.__err(403, 'forbidden', 'Not allowed')` });
const allBtn = (side) => click(`[...document.querySelectorAll('${side === 'L' ? '#bkv2-host' : '#bkvue-host'} .t2-trip')].find((t) => [...t.querySelectorAll('tr.t2-row')].some((r) => r.innerText.includes('Anna Invoice'))).querySelector('thead th:nth-child(19) button')`);
await same('all on Similan (the question, then one PUT per booking not done)', allBtn, { kind: 'booking-reconfirm-all', expect: has('RE-CONFIRM 5/5 ยืนยันแล้ว · ครบ ✓') });
await same('all, Cancel on the question', allBtn, { accept: false, none: true });
await same('all refused part way: what was saved stays, the rest is not sent', allBtn,
  { kind: 'booking-reconfirm-all', partial: true, expect: has('RE-CONFIRM 2/5'), reply: `(m, p) => (/srv-3\\//.test(p) ? window.__err(409, 'conflict', 'No') : {})` }).then(async (st) => {
  ok(st.fails.length === 1 && /2 of 5 saved/.test(st.fails[0]), 'the refusal toast counts what was saved: ' + st.fails.join(' / '));
});

console.log('[4] Restore a cancelled booking (ops/40 tx): legacy vs Vue');
const restoreBtn = (side) => async () => {
  const h = side === 'L' ? '#bkv2-host' : '#bkvue-host';
  await page.evaluate((hh) => { const s = document.querySelector(hh + ' .t2-cxl-sec'); if (s && !s.classList.contains('open')) s.querySelector('.t2-cxl-hd').click(); }, h);
  await click(`[...document.querySelectorAll('${h} .t2-cxl-row')].find((r) => r.innerText.includes('Ivan Cancel')).querySelector('button[onclick*="RestoreBooking"], button[data-restore]')`);
};
const restoredReply = `(m, p) => (/\\/restore$/.test(p) ? Object.assign(JSON.parse(JSON.stringify(window.__B.find((b) => b.lead_pax === 'Ivan Cancel'))), { status: 'confirmed', cancellation: null, cancellation_reason: null, version: 4, warnings: [] }) : {})`;
await same('Restore, Cancel on the question', (s) => restoreBtn(s)(), { accept: false, none: true });
await same('Restore refused', (s) => restoreBtn(s)(), { refused: true, reply: `() => window.__err(409, 'seats_short', 'Not enough seats')` });
{
  const st = await same('Restore', (s) => restoreBtn(s)(), { kind: 'booking', reply: restoredReply, expect: (a) => rowHas('Ivan Cancel', '| List โทร |')(a) && !has('| Ivan Cancel | 2 pax')(a) });
  ok(st.toasts.some((x) => /^กู้คืน booking แล้ว · RESTORED/.test(x)), 'the restored toast: ' + st.toasts.filter((x) => /RESTORED/.test(x)).join(' / '));
}

console.log('[5] what stays legacy\'s opens legacy By trip on that day');
const writes = [
  // the Pay chip opens Vue's pay window since 7e (t_vue7e)
  // the sale chips, + extra and ⬆ upgrade sale open Vue's own windows since 7h (t_vue7h)
  // + Lock seats is Vue's since 7e (t_vue7e)
  ['the Compact view', '#bkvue-host .btc-tg button[data-v="compact"]'],
];
for (const [what, sel] of writes) {
  await vueDay(false);
  const has = await page.evaluate((s) => !!document.querySelector(s), sel);
  if (!has) { ok(false, what + ': not found (' + sel + ')'); continue; }
  await page.evaluate(() => { _bkV2.tab = 'cal'; _bkV2.filterDate = null; });
  await page.evaluate((s) => document.querySelector(s).click(), sel);
  await page.waitForTimeout(500);
  const st = await page.evaluate(() => [document.querySelector('.nav-item.active')?.dataset.view, _bkV2.tab, _bkV2.filterDate].join(' '));
  ok(st === 'booking bytrip ' + fx.D1, what + ' → ' + st);
}

const real = errors.filter((e) => /^pageerror:|\[laVue\]|render failed/.test(e));
ok(real.length === 0, 'no page or Vue errors' + (real.length ? ': ' + real.slice(0, 3).join(' · ') : ''));
await close();
console.log(fails ? '\n✖ ' + fails + ' failed' : '\n✓ ผ่านทุกข้อ');
process.exit(fails ? 1 : 0);
