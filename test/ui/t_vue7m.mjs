// t_vue7m · Booking › By trip · date in Vue, Phase 7m: what was still not drawn, against legacy's By trip on the SAME fake server answers.
//   npm run build:vue && node test/ui/t_vue7m.mjs
// One day, four sea programmes and two land ones. Similan Speedboat runs with two seat locks (an agent's that one booking drew 2 seats
// from, its draw line in the lock's log; the office's with 2 seats still pending and free seats to confirm them), Phi Phi with an overdue
// agent lock and a whole-boat hold, Similan PG is closed that day by its calendar (an override) yet keeps one booking, and two land
// programmes (Transfer / City Tour) carry a web (B2C) booking with a van line and two agents' bookings.
// [1] the Seat Lock card's holder lines, badges and footer; per trip the band chips (⏳ Pending, ⛴ กันไว้), the lock and hold rows, the
//     "🔒 <holder>" tag on the booking drawn from a lock, the "ไม่ออกวันนี้" box with its why and the band's ⊘ chip · text row by row.
// [2] a holder line clicked: "N highlighted", the rows highlighted (t2-lkhit); clicked again: cleared.
// [3] a lock row's ยืนยัน N (POST /v1/seat-locks/{id}/confirm-pending) and ปล่อย N (its question, POST …/release-departure): the same
//     questions, method / path / If-Match / body; after the yes both read the day again and the redrawn day is compared row by row
//     (the Seat Lock card's holder list included).
// [4] the Transfer / City Tour page (legacy _bkV2CityTourOnly; Vue's page switch): the "other programmes" section (legacy
//     _btOtherSection) text, then "แสดงทั้งหมด (+N)" and back.
// [5] a sales login (LA_ME.salesId, view only on operations): the Programmes "ฉัน N" chips, Agent ของฉัน · วันนี้, the tiles, Seat Lock ·
//     Agent ของฉัน, Notice · ของฉัน; each row's Agency cell ("Agent อื่น") and fading; a tile and an agent row filter the table.
// No page or Vue errors.
import fs from 'node:fs';
import path from 'node:path';
import { open, goView, ROOT } from './_harness.mjs';
import { installFake, settle, sameAfter, dayCards, logSkipped } from './lib/fakeOpsApply.mjs';

if (!fs.existsSync(path.join(ROOT, 'js/vue/booking-vue.js'))) { console.log('✖ js/vue/booking-vue.js missing · run npm run build:vue first'); process.exit(1); }

const { page, errors, close } = await open({ width: 1900, height: 1400 });
await installFake(page);
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✖ ') + m); if (!c) fails++; };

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
  const lands = ROUTES.filter((r) => isLand(r.id)).slice(0, 2);
  // the catalogue may have no land programme: two are added, as t_vue4c does (laRouteKind reads kind)
  if (lands.length < 2) [['rt_7m_l1', 'Vue7m City Tour', '09:00'], ['rt_7m_l2', 'Vue7m Airport Transfer', '07:00']].slice(lands.length).forEach(([id, name, tm]) => { const r = { id, name, kind: 'land', color: '#7A6A89', times: [tm], seasons: [] }; ROUTES.push(r); lands.push(r); });
  const [rL1, rL2] = lands;
  // Similan PG is closed that day (its calendar's override): legacy reads it from ROUTES, the server from GET /v1/routes days
  rW.overrides = Object.assign({}, rW.overrides || {}, { [D1]: 'closed' });
  const bA = BOATS.find((b) => b.id === 'b1'), others = BOATS.filter((b) => b && b.id !== 'b1' && b.cap > 0), bW = others[0], bC = others[1] || others[0], bH = BOATS.find((b) => b && b.id !== 'b1' && b !== bW && b !== bC) || others[0];
  const ags = SB_AGENTS.filter((a) => a && a.id && a.name && a.id !== 'a_b2c').slice(0, 3);
  ags.forEach((a, i) => { a.payType = 'invoice'; a.sales = i === 0 ? 'sl-me' : 'sl-other'; });
  const agCol = SB_AGENTS.map((a) => (typeof bookingV2AgentColor === 'function' ? bookingV2AgentColor(a.id) : null));
  SB_AGENTS.forEach((a, i) => { a.color = agCol[i]; });
  const areas = (typeof SB_PICKUP_AREAS !== 'undefined' ? SB_PICKUP_AREAS : []).filter((a) => a && a.id && a.name);
  const areaPK = areas.find((a) => a.zone === 'PK') || areas[0];
  const H = (ad, chd, inf, foc) => ({ ad, chd, inf, foc, total: ad + chd + inf + foc });
  let seq = 0;
  const bk = (o) => {
    seq++;
    const id = 'srv-' + seq, ext = 'BK-T7M' + String(100 + seq);
    return Object.assign({ id, external_id: ext, code: ext, status: 'confirmed', version: 3, agent_id: ags[0].id, voucher_ref: 'VC7M' + seq,
      lead_pax: 'Guest ' + seq, hotel_name: 'Hotel ' + seq, room_number: '', pickup_area_id: areaPK && areaPK.id, pickup_area: areaPK && areaPK.name, pickup_zone: 'PK',
      pickup_self: false, total: 1000, owed: 1000, passengers: [], add_ons: [], payment_state: 'none', fee_items: [], reschedules: [], upgrades: [], trips: [],
      reconfirm: { status: 'done', via: 'list', at: D1 + 'T01:00:00Z', by: 'Nok', sent: false }, is_b2c_legacy: false, is_internal: false, is_company: false, internal_free: false }, o);
  };
  const trip = (rid, pax, ops, x) => Object.assign({ id: 't' + (seq + 1), route_id: rid, service_date: D1, booking_mode: 'seat', pax, pax_total: Object.values(pax).reduce((s, n) => s + n, 0),
    zone: 'PK', pickup_text: '07:15-07:30', subtotal: 1000, lock_draws: {}, operations: Object.assign({ boat_id: null, boat_splits: [], van_parts: [], checkins: { van: [], pier: [] }, turn_back: null }, ops || {}) }, x || {});
  const paidInv = (n) => ({ id: 'inv-' + n, number: 'INV-7M' + n, kind: 'booking', status: 'paid', total: 1000, paid: 1000, balance: 0, received: 1000 });
  const B0 = [];
  B0.push(bk({ lead_pax: 'Anna Drawn', invoice: paidInv(1), payment_state: 'paid', trips: [trip(rA.id, { ad_fr: 2 }, { boat_id: 'b1' }, { lock_draws: { 'lk-a': 2 } })] }));
  B0.push(bk({ lead_pax: 'Ben Other', agent_id: ags[1].id, trips: [trip(rA.id, { ad_fr: 3 }, { boat_id: 'b1' })] }));
  B0.push(bk({ lead_pax: 'Cid Waiting', status: 'pending_approval', trips: [trip(rC.id, { ad_fr: 2 }, { boat_id: bC.id })] }));
  B0.push(bk({ lead_pax: 'Dee Closed', agent_id: ags[1].id, trips: [trip(rW.id, { ad_fr: 2 }, { boat_id: bW.id })] }));
  B0.push(bk({ lead_pax: 'Ola Mine Due', trips: [trip(rC.id, { ad_fr: 1, chd_fr: 1 }, { boat_id: bC.id })] }));
  // land: a web booking (b2c_) with its van line, an agent's (mine), another agent's on the second programme
  B0.push(bk({ lead_pax: 'Fay Land', pickup_area_id: null, pickup_area: 'Kata', pickup_zone: null, trips: [trip(rL1.id, { ad_fr: 3 }, null, { pickup_text: '' })] }));
  B0.push(bk({ lead_pax: 'Gil Land', agent_id: ags[2].id, pickup_area_id: null, pickup_area: '', pickup_zone: null, trips: [trip(rL2.id, { ad_fr: 1, chd_fr: 1 }, null, { pickup_text: '' })] }));
  // the web booking last: legacy keeps it at the end of SB_BOOKINGS (its load order), the other section lists rows in that order
  B0.push(bk({ lead_pax: 'Eve Web', external_id: 'b2c_7m6', code: 'b2c_7m6', display_code: 'LA-7M6', agent_id: 'a_b2c', voucher_ref: 'LA-7M6', is_b2c_legacy: true, pickup_area_id: null, pickup_area: 'Patong', pickup_zone: null,
    notes: 'Van × 1\nchild seat please', total: 1800, trips: [trip(rL1.id, { ad_fr: 2 }, null, { pickup_text: '', subtotal: 1800 })] }));
  const B = JSON.parse(JSON.stringify(B0));
  // the day's locks (GET /v1/seat-locks?include=log): the server's figures, a draw line naming Anna's booking as legacy's log has it
  const lk = (o) => Object.assign({ version: 2, route_id: rA.id, service_date: D1, pax: 6, pending_pax: 0, released_pax: 0, holder_type: 'agent', agent_id: ags[0].id, holder_name: null,
    status: 'active', state: 'active', expiry: null, expiry_time: null, reason: null, group_id: null, parent_id: null, sub_name: null, boat_id: null, boat_deal: null,
    created_at: '2026-11-01T00:00:00Z', drawn_pax: 0, used_pax: 0, remaining_pax: 6, held_pax: 6, allocated_pax: 0, sub_group_room: 6, holding: true, release_at: null, overdue: false, log: [] }, o);
  const past = new Date(Date.now() - 3600e3).toISOString();
  const LOCKS = [
    lk({ id: 'lk-a', drawn_pax: 2, used_pax: 2, remaining_pax: 4, held_pax: 4, sub_group_room: 4, reason: 'Daily allotment',
      log: [{ day: D1, at: null, type: 'create', qty: 6, by: 'Nok', note: null, trip_date: null, booking_id: null }, { day: D1, at: null, type: 'draw', qty: 2, by: 'Nok', note: null, trip_date: D1, booking_id: 'BK-T7M101' }] }),
    lk({ id: 'lk-b', holder_type: 'office', agent_id: null, pax: 4, pending_pax: 2, remaining_pax: 2, held_pax: 2, sub_group_room: 2, reason: 'Office block' }),
    lk({ id: 'lk-c', route_id: rC.id, agent_id: ags[1].id, pax: 3, remaining_pax: 3, held_pax: 3, sub_group_room: 3, release_at: past, overdue: true }),
    lk({ id: 'lk-h', route_id: rC.id, agent_id: ags[2].id, boat_id: bH.id, boat_deal: 'fixed', pax: +bH.cap, boat_capacity: +bH.cap, held_pax: null, remaining_pax: 0, sub_group_room: 0, expiry: D1, reason: 'Deposit due Friday' }),
  ];
  const pk = (b) => b.trips[0].pax_total;
  const avail = [[rA, bA, pk(B[0]) + pk(B[1]), 6], [rC, bC, pk(B[2]) + pk(B[4]), 3], [rW, bW, pk(B[3]), 0]].map(([r, b, x, l]) => ({ route_id: r.id, service_date: D1, open: r !== rW, deployed_capacity: +b.cap, booked_pax: x, charter_pax: 0, locked_pax: l,
    available_seats: +b.cap - x - l, unlimited: false, deployments: [{ boat_id: b.id, capacity: +b.cap, license_pax: b.licensePax || +b.cap, chartered: false }] }));
  avail.push({ route_id: rL1.id, service_date: D1, open: true, deployed_capacity: 0, booked_pax: 5, charter_pax: 0, locked_pax: 0, available_seats: 0, unlimited: true, deployments: [] });
  avail.push({ route_id: rL2.id, service_date: D1, open: true, deployed_capacity: 0, booked_pax: 2, charter_pax: 0, locked_pax: 0, available_seats: 0, unlimited: true, deployments: [] });
  Object.keys(TRIPS).forEach((k) => { delete TRIPS[k]; });
  TRIPS[D1] = { [bA.id]: { route: rA.id, type: 'normal', booked: 0 }, [bC.id]: { route: rC.id, type: 'normal', booked: 0 }, [bW.id]: { route: rW.id, type: 'normal', booked: 0 } };
  if (typeof BOAT_CAP_OVR !== 'undefined') Object.keys(BOAT_CAP_OVR).forEach((k) => { delete BOAT_CAP_OVR[k]; });
  SB_BOOKINGS.length = 0;
  if (typeof SB_SEAT_LOCKS !== 'undefined') SB_SEAT_LOCKS.length = 0;
  if (typeof SB_INVOICES !== 'undefined') SB_INVOICES.length = 0;
  if (typeof SB_WEATHER_CLOSURES !== 'undefined') SB_WEATHER_CLOSURES.length = 0;
  window.__resetData = () => { window.__fake.restore(); window.__B = B; };
  window.__B = B;
  const zeroPrep = { languages: {}, veg: 0, vegan: 0, halal: 0, allergy: 0, large_luggage: 0, longtail_join: 0, longtail_charter: 0, transfer_pax: 0 };
  const row = (b) => { const t = b.trips[0]; return { booking_id: b.id, code: b.code, lead_pax: b.lead_pax, trip_id: t.id, booking_mode: 'seat', pax: H(t.pax_total, 0, 0, 0), lt_join_pax: 0, lt_charter_boats: 0, transfer_pax: 0,
    other_trips: [], other_trips_pick: null, amount: 1000, pickup_time: null, pickup_time_end: null, pickup_at_pier: false, pickup_text: t.pickup_text, vehicle_line: '', special_request: '', payment_status: '' }; };
  const route = (r, o) => Object.assign({ route_id: r.id, route_name: r.name, family_id: (fam(r.id) || {}).id || null, pier: r.pier, departs: (r.times || [])[0] || null, bookings: 0, pax: H(0, 0, 0, 0), seat_pax: 0, charter_pax: 0,
    pending_approval: { bookings: 0, pax: 0 }, prep: zeroPrep, rows: [], unassigned: { boat: { bookings: 0, pax: 0 }, van: { bookings: 0, pax: 0 } }, boats: [], cancelled: null, cancelled_trip: { bookings: 0, pax: H(0, 0, 0, 0), pending: 0 }, checkin_lost: { ...H(0, 0, 0, 0), bookings: 0, booked: 0 } }, o);
  const bo = (b, n) => ({ boat_id: b.id, boat_name: b.name, pax: n, pax_by_type: { ad: n, chd: 0, inf: 0, foc: 0 }, capacity: +b.cap, over: false, over_by: 0, ovn_hold: null, charter: false });
  const sea = () => ({ date: D1, land: false, day: { bookings: 4, pax: H(9, 1, 0, 0), pending_approval: { bookings: 1, pax: 2 } },
    routes: [route(rA, { bookings: 2, pax: H(5, 0, 0, 0), seat_pax: 5, rows: [row(B[0]), row(B[1])], boats: [bo(bA, 5)] }),
      route(rC, { bookings: 1, pax: H(1, 1, 0, 0), seat_pax: 2, rows: [row(B[4])], pending_approval: { bookings: 1, pax: 2 }, boats: [bo(bC, 2)] }),
      route(rW, { bookings: 1, pax: H(2, 0, 0, 0), seat_pax: 2, rows: [row(B[3])], boats: [bo(bW, 2)] })],
    warnings: { boat: { bookings: 0, pax: 0, by_route: [] }, van: { bookings: 0, pax: 0, by_route: [] }, reconfirm: { bookings: 0, pax: 0, by_route: [] } },
    ovn_holds: [], cancelled_trip: { bookings: 0, pax: 0, pending: 0, by_route: [] } });
  const landDay = () => ({ date: D1, land: true, day: { bookings: 3, pax: H(6, 1, 0, 0), pending_approval: { bookings: 0, pax: 0 } },
    routes: [route(rL1, { bookings: 2, pax: H(5, 0, 0, 0), seat_pax: 5, rows: [row(B[5]), row(B[7])] }), route(rL2, { bookings: 1, pax: H(1, 1, 0, 0), seat_pax: 2, rows: [row(B[6])] })],
    warnings: { boat: { bookings: 0, pax: 0, by_route: [] }, van: { bookings: 0, pax: 0, by_route: [] }, reconfirm: { bookings: 0, pax: 0, by_route: [] } },
    ovn_holds: [], cancelled_trip: { bookings: 0, pax: 0, pending: 0, by_route: [] } });
  const dayOf = (r) => { const ds = typeof getDayStatus === 'function' ? getDayStatus(r, D1) : null; return { date: D1, open: !ds || ds.type === 'open', source: ds ? ds.source : 'no-seasons' }; };
  const names = {
    routes: ROUTES.map((r) => ({ id: r.id, name: r.name, kind: isLand(r.id) ? 'land' : 'marine', pier: r.pier || null, family_id: (fam(r.id) || {}).id || null, sort: r.sort ?? null, times: r.times || [], color: r.color || null, days: [dayOf(r)] })),
    families: (window._BKV2_FAMILIES || []).map((f, i) => ({ id: f.id, name: f.name, color: f.color, sort: i })),
    agents: SB_AGENTS.map((a) => ({ id: a.id, name: a.name, code: a.code, pay_type: a.payType || null, sales_id: a.sales || null, color: typeof bookingV2AgentColor === 'function' ? bookingV2AgentColor(a.id) : null })),
    boats: BOATS.map((b) => ({ id: b.id, name: b.name, capacity: b.cap })),
    areas: areas.map((a) => ({ id: a.id, name: a.name, zone: a.zone || null, active: true })),
  };
  window.__log = [];
  const inRange = (d, q) => (!q.from || d >= q.from) && (!q.to || d <= q.to);
  const BT = { [D1]: sea(), [D1 + '|land']: landDay() };
  const answer = (p, q) => {
    q = q || {};
    if (p === '/operations/by-trip') return q.date === D1 ? BT[D1 + (q.land === 'true' ? '|land' : '')] : { date: q.date, land: q.land === 'true', day: { bookings: 0, pax: H(0, 0, 0, 0), pending_approval: { bookings: 0, pax: 0 } }, routes: [], warnings: {}, ovn_holds: [], cancelled_trip: { bookings: 0, pax: 0, pending: 0, by_route: [] } };
    if (p === '/v1/bookings' && q.from) return { bookings: B.filter((b) => b.trips.some((t) => inRange(t.service_date, q))), next_cursor: null };
    if (/^\/v1\/bookings\/(srv-|BK-|b2c_)[^/]*$/.test(p)) { const id = decodeURIComponent(p.slice(13)); return B.find((b) => b.id === id || b.external_id === id) || null; }
    if (/^\/v1\/bookings\/[^/]+\/history$/.test(p)) return { history: [] };
    if (p === '/v1/weather-closures') return { weather_closures: [] };
    if (p === '/v1/pfm') return { rows: [] };
    if (p === '/v1/tour-sales') return { tour_sales: [] };
    if (p === '/v1/seat-locks') return { seat_locks: LOCKS.filter((l) => inRange(l.service_date, q)).map((l) => (q.include === 'log' ? l : Object.assign({}, l, { log: undefined }))), summary: {} };
    if (p === '/v1/seat-lock-groups') return { seat_lock_groups: [] };
    if (p === '/operations/van-board') return { date: q.date, routes: [] };
    if (p === '/operations/vans') return { vans: [] };
    if (p === '/v1/availability') return { days: avail.filter((a) => inRange(a.service_date, q)) };
    if (p === '/v1/routes') return { routes: names.routes };
    if (p === '/v1/route-families') return { families: names.families };
    if (p === '/v1/agents') return { agents: names.agents };
    if (p === '/v1/boats') return { boats: names.boats };
    if (p === '/v1/pickup-areas') return { areas: names.areas };
    if (p === '/v1/manifest') return { ...(avail.find((x) => x.route_id === q.route_id && x.service_date === q.date) || { route_id: q.route_id, service_date: q.date, deployed_capacity: 0, booked_pax: 0, locked_pax: 0, available_seats: 0, deployments: [] }),
      bookings: [], pending_approval: [], rescheduled_away: [] };
    if (p === '/v1/bookings/calendar') return { days: [], stats: { pax: 0, bookings: 0, confirmed: 0, confirmed_pax: 0, unconfirmed: 0, unconfirmed_pax: 0, foc_waiting_bookings: 0, avg_per_day: 0, avg_per_week: 0, weeks_in_month: 5, busiest: null, quietest: null, revenue: 0, today: null }, route_avgs: [], matrix: null };
    return null;
  };
  window.LA_LEGACY_UNAVAILABLE = true;
  O.enabled = () => true; O.state.loaded = true;
  O.get = (p, q) => { window.__log.push('GET ' + p + (q && Object.keys(q).length ? ' ' + Object.keys(q).filter((k) => q[k] !== '' && q[k] != null).sort().map((k) => k + '=' + q[k]).join(',') : '')); const a = answer(p, q); return Promise.resolve(a ? JSON.parse(JSON.stringify(a)) : {}); };
  window.laOpsFetch = (url) => { const u = new URL(url, 'http://x'); const q = {}; u.searchParams.forEach((v, k) => { q[k] = v; }); window.__log.push('FETCH ' + u.pathname); const a = answer(u.pathname, q);
    return Promise.resolve({ ok: !!a, status: a ? 200 : 404, json: () => Promise.resolve(a ? JSON.parse(JSON.stringify(a)) : {}), text: () => Promise.resolve(JSON.stringify(a || {})) }); };
  window.__sent = []; window.__fails = []; window.__toasts = []; window.__wrote = []; window.__reply = null;
  const send = (m, p, b, h) => {
    window.__sent.push({ m, p, b: JSON.parse(JSON.stringify(b ?? null)), h: Object.assign({}, h || {}) });
    window.__log.push('WRITE ' + m + ' ' + p);
    const r = window.__reply ? window.__reply(m, p, b) : {};
    if (r instanceof Error) return Promise.reject(r);
    const a = window.__fake.apply(m, p, b);
    return Promise.resolve(JSON.parse(JSON.stringify((a !== undefined ? a : r) ?? {})));
  };
  O.call = (m, p, b, h) => send(m, p, b, h);
  O.post = (p, b) => send('POST', p, b);
  O.patch = (p, b) => send('PATCH', p, b);
  O.bookingWrite = (m, p, bk, b) => send(m, p, b, bk && bk.opsVersion != null ? { 'If-Match': '"' + bk.opsVersion + '"' } : {});
  O.fail = (title, e) => { window.__fails.push(title + ' · ' + (e && e.message)); };
  const w0 = O.wrote; O.wrote = (k) => { window.__wrote.push(k); return w0(k); };
  window.__fake.use({ B, byTrip: BT, avail, locks: LOCKS }, { row: (b) => row(b) });
  try { localStorage.setItem('la_bt_view', 'classic'); } catch (_) {}
  window.__ce0 = window.laCanEditArea; window.__me0 = window.LA_ME;
  return { D1, rA: rA.id, rC: rC.id, rW: rW.id, rL1: rL1.id, ag0: ags[0].name, ag1: ags[1].name };
});
console.log('day', fx.D1, '· locks on', fx.rA, fx.rC, '· closed', fx.rW, '· land', fx.rL1);

const dialogs = [];
page.on('dialog', (d) => { dialogs.push(d.type() + ': ' + d.message()); void d.accept(); });
const reset = () => page.evaluate(() => { window.__sent = []; window.__fails = []; window.__wrote = []; window.__reply = null; window.__log = []; }).then(() => { dialogs.length = 0; });
const reqStr = (a) => a.map((r) => r.m + ' ' + r.p + ' ' + (r.h['If-Match'] || '-') + ' ' + JSON.stringify(r.b)).join(' ‖ ');
const cmp = (label, L, V) => {
  const a = JSON.stringify(L), b = JSON.stringify(V);
  if (a === b) { ok(true, label); return; }
  const la = Array.isArray(L) ? L : [L], vb = Array.isArray(V) ? V : [V];
  let shown = 0;
  for (let i = 0; i < Math.max(la.length, vb.length) && shown < 6; i++) if (JSON.stringify(la[i]) !== JSON.stringify(vb[i])) { console.log('      [' + i + ']\n        legacy: ' + String(JSON.stringify(la[i])).slice(0, 500) + '\n        vue:    ' + String(JSON.stringify(vb[i])).slice(0, 500)); shown++; }
  ok(false, label);
};
const HOST = { L: '#bkv2-host', V: '#bkvue-host' };

async function legacyDay(o = {}) {
  await page.evaluate(() => window.__resetData());
  await goView(page, 'booking', 400);
  await page.evaluate(([dd, land]) => { _bkV2CityTourOnly = !!land; laBookingState({ tab: 'bytrip', date: dd, route: null });
    try { _bkV2T2Pier = 'all'; _bkV2T2Family = ''; _bkV2T2Q = ''; _bkV2T2Lk = ''; _bkV2SalesF = ''; window._btOtherShowAll = false; } catch (_) {}
    _bkV2.boatAssignMode = false; _bkV2.vanAssignMode = false; _bkV2.reconfirmMode = false;
    (window.__B || []).forEach((ob) => { const i = SB_BOOKINGS.findIndex((b) => b && (b.opsId === ob.id || b.id === ob.external_id)); if (i >= 0) SB_BOOKINGS[i] = window.laOps.bookings.fromServer(JSON.parse(JSON.stringify(ob))); });
    bookingV2Render(); }, [fx.D1, !!o.land]);
  await page.waitForTimeout(1100);
  await page.evaluate(() => window.laOps.locks.load());
  for (let i = 0; i < 2; i++) { await page.evaluate(() => bookingV2Render()); await page.waitForTimeout(400); }
}
async function vueDay(o = {}) {
  await page.evaluate(() => window.__resetData());
  await goView(page, 'booking-vue', 400);
  await page.evaluate((dd) => window.laVue._test.byTrip(dd), fx.D1);
  await page.waitForFunction((dd) => !!document.querySelector('#bkvue-host .t2-shell') && document.querySelector('#bkvue-host .bt-dmo input')?.value === dd, fx.D1, { timeout: 8000 }).catch(() => {});
  await page.evaluate((land) => document.querySelector('#bkvue-host .bkvue-pgtg [data-page="' + (land ? 'land' : 'marine') + '"]')?.click(), !!o.land);
  await page.waitForTimeout(300);
  await page.evaluate(() => window.laOps.wrote('booking'));
  await page.waitForTimeout(1100);
}
/** what 7m draws: the Seat Lock card, then per trip the not-running box, the band's chips, the lock / hold rows and each booking row's
    customer cell (its 🔒 tags), agency cell and whether it is highlighted / faded */
const read = (host) => page.evaluate((h) => {
  const N = (s) => String(s || '').replace(/\s+/g, ' ').replace(/ ↗/g, '').trim();
  const R = document.querySelector(h); if (!R) return null;
  const card = [...R.querySelectorAll('.bt-lockc')].flatMap((c) => [N(c.querySelector('.bt-ct')?.innerText)].concat([...c.querySelectorAll('.bt-lkr, .bt-none2, .bt-lkfoot')].map((x) => N(x.innerText) + ' ~' + (x.getAttribute('title') || '').replace(/ · opens legacy By trip$/, '') + (x.classList.contains('on') ? ' [on]' : '') + ([...x.classList].filter((k) => k === 'gone' || k === 'done').join('')))));
  const trips = [...R.querySelectorAll('.t2-trip')].map((tp) => {
    const out = [];
    const nr = tp.querySelector('.t2-notrun'); if (nr) out.push('NOTRUN ' + N(nr.innerText));
    const band = tp.querySelector('tr.t2-pband td.pr'); if (band) out.push('BAND ' + N(band.innerText) + [...band.querySelectorAll('[title]')].map((x) => ' ~' + x.getAttribute('title')).join(''));
    tp.querySelectorAll('tbody > tr.t2-lrow').forEach((tr) => out.push('LOCK ' + [...tr.children].map((c) => N(c.innerText)).join(' | ') + ' ~' + [...tr.querySelectorAll('[title]')].map((x) => x.getAttribute('title').replace(/ · opens legacy By trip$/, '')).join(' ~')));
    tp.querySelectorAll('tbody > tr.t2-row:not(.t2-lrow):not(.t2-pnrow)').forEach((tr) => {
      const c = tr.children;
      out.push('ROW ' + [N(c[1] && c[1].innerText), N(c[2] && c[2].innerText), [...tr.querySelectorAll('.t2-drawn')].map((x) => x.getAttribute('title')).join(','),
        tr.classList.contains('t2-lkhit') ? 'hit' : '', tr.classList.contains('t2-othsales') ? 'faded' : ''].join(' | '));
    });
    return out;
  });
  const hi = N(R.querySelector('.bt-lkhi')?.innerText);
  return { card, trips, hi };
}, host);

console.log('[1] the Seat Lock card, the lock bands and rows, the drawn-from tags, the not-running box');
await legacyDay();
const L1 = await read(HOST.L);
await vueDay();
const V1 = await read(HOST.V);
ok(L1 && L1.card.length > 3, 'legacy drew the Seat Lock card with its holder lines (' + (L1 ? L1.card.length : 0) + ')');
cmp('Seat Lock card, line by line: ' + (V1 ? V1.card.join(' / ').slice(0, 200) : ''), L1 && L1.card, V1 && V1.card);
ok(!!(L1 && L1.trips.length === V1.trips.length), 'trips on the day: ' + (V1 ? V1.trips.length : 0));
for (let i = 0; i < Math.max(L1.trips.length, V1.trips.length); i++) cmp('trip ' + (i + 1) + ' (' + (V1.trips[i] || []).length + ' lines)', L1.trips[i], V1.trips[i]);
ok(V1.trips.flat().some((x) => x.startsWith('LOCK ') && x.includes('Pending 2')) && V1.trips.flat().some((x) => /^ROW .*Anna Drawn.*🔒/.test(x)) && V1.trips.flat().some((x) => x.startsWith('NOTRUN ')),
  'the pending lock row, Anna\'s 🔒 tag and the not-running box are there');

console.log('[2] a holder line highlights the bookings drawn from its locks');
async function clickHolder(s, nm) { await page.evaluate(([h, n]) => { const x = [...document.querySelectorAll(h + ' .bt-lockc .bt-lkr')].find((e) => e.querySelector('.nm')?.textContent.trim() === n); if (x) x.click(); }, [HOST[s], nm]); await page.waitForTimeout(700); }
await legacyDay();
await clickHolder('L', fx.ag0);
const L2 = await read(HOST.L);
await clickHolder('L', fx.ag0);
const L2b = await read(HOST.L);
await vueDay();
await clickHolder('V', fx.ag0);
const V2 = await read(HOST.V);
await clickHolder('V', fx.ag0);
const V2b = await read(HOST.V);
cmp('picked: ' + V2.hi, [L2.hi, L2.card, L2.trips], [V2.hi, V2.card, V2.trips]);
ok(/1 highlighted/i.test(V2.hi) && V2.trips.flat().some((x) => /^ROW .*Anna Drawn.*\| hit/.test(x)), 'Anna\'s row is highlighted, "1 highlighted"');
cmp('clicked again: cleared', [L2b.hi, L2b.card, L2b.trips], [V2b.hi, V2b.card, V2b.trips]);

console.log('[3] a lock row\'s ยืนยัน N and ปล่อย N');
const state = () => page.evaluate(() => ({ sent: window.__sent, fails: window.__fails, wrote: window.__wrote }));
const drawn = async (h) => { const r = await read(h); return [].concat(await dayCards(page, h), r.card, ...r.trips); };
async function lockBtn(name, sel) {
  const run = async (s) => {
    await (s === 'L' ? legacyDay() : vueDay());
    await reset();
    const d0 = await drawn(HOST[s]);
    const hit = await page.evaluate((q) => { const b = document.querySelector(q); if (b) b.click(); return !!b; }, HOST[s] + ' ' + sel);
    await page.waitForTimeout(1200);
    const st = await state();
    const rd = await settle(page, HOST[s], { read: /^GET \/(operations\/by-trip|v1\/seat-locks)/ });
    if (s === 'L') { await page.evaluate(() => window.laOps.locks.load()); await page.evaluate(() => bookingV2Render()); await page.waitForTimeout(500); }
    return { hit, st, d: dialogs.slice(), d0, d1: await drawn(HOST[s]), rd };
  };
  const L = await run('L'), V = await run('V');
  await logSkipped(page, name);
  ok(L.hit && V.hit, name + ' · the button is on both sides');
  ok(L.d.join('|') === V.d.join('|'), name + ' · the same questions: ' + (V.d.join(' / ').replace(/\n/g, ' ') || '(none)') + (L.d.join('|') === V.d.join('|') ? '' : '\n        legacy: ' + L.d.join(' / ')));
  ok(L.st.sent.length > 0 && reqStr(L.st.sent) === reqStr(V.st.sent), name + ' · the same requests: ' + reqStr(V.st.sent) + (reqStr(L.st.sent) === reqStr(V.st.sent) ? '' : '\n        legacy: ' + reqStr(L.st.sent)));
  ok(!V.st.fails.length && V.st.wrote.includes('seat_lock'), name + ' · Vue wrote seat_lock, no red toast');
  sameAfter(ok, name, { L0: L.d0, La: L.d1, Va: V.d1, readL: L.rd, readV: V.rd });
}
await lockBtn('ยืนยัน 2 (office lock, confirm pending)', '[data-lkpdgo="lk-b"]');
await lockBtn('ปล่อย 3 (overdue lock, release the round)', 'tr[data-lk="lk-c"] .lkrel');

console.log('[4] the Transfer / City Tour page: the other-programmes section');
const otherOf = (h) => page.evaluate((q) => { const N = (s) => String(s || '').replace(/\s+/g, ' ').trim(); const w = document.querySelector(q + ' .bto-wrap'); if (!w) return null;
  return [N(w.querySelector('.bto-hd')?.innerText)].concat([...w.querySelectorAll('.bto-blkhd, tr, .bto-hid')].map((x) => N(x.innerText))).concat([N(document.querySelector(q + ' .bkv2-empty .ttl')?.innerText)]); }, h);
const toggleOther = (s) => page.evaluate((q) => document.querySelector(q + ' .bto-tg')?.click(), HOST[s]).then(() => page.waitForTimeout(600));
await legacyDay({ land: true });
const L4 = await otherOf(HOST.L);
await toggleOther('L');
const L4b = await otherOf(HOST.L);
await toggleOther('L');
const L4c = await otherOf(HOST.L);
await page.evaluate(() => { _bkV2CityTourOnly = false; });
await vueDay({ land: true });
const V4 = await otherOf(HOST.V);
await toggleOther('V');
const V4b = await otherOf(HOST.V);
await toggleOther('V');
const V4c = await otherOf(HOST.V);
await page.evaluate(() => document.querySelector('#bkvue-host .bkvue-pgtg [data-page="marine"]')?.click());
ok(!!L4 && L4.length > 4, 'legacy drew the section (' + (L4 ? L4.length : 0) + ' lines)');
cmp('the section, line by line', L4, V4);
cmp('แสดงทั้งหมด: every booking', L4b, V4b);
cmp('แสดงเฉพาะ B2C again', L4c, V4c);

console.log('[5] a sales login (view only on operations)');
const salesOn = () => page.evaluate(() => { window.LA_ME = Object.assign({}, window.__me0 || {}, { salesId: 'sl-me', role: 'sales' }); window.laCanEditArea = (a) => a !== 'operations' && a !== 'pier'; });
const salesOff = () => page.evaluate(() => { window.LA_ME = window.__me0; window.laCanEditArea = window.__ce0; });
const head = (h) => page.evaluate((q) => { const N = (s) => String(s || '').replace(/\s+/g, ' ').trim(); const R = document.querySelector(q);
  return [...R.querySelectorAll('.bt-smine, .bt-sag .bt-ct, .bt-sagl > div, .bt-sag .bt-tgfoot, .bt-mrow .bt-mc, .bt-slock .bt-ct, .bt-slock .bt-lkr, .bt-slock .bt-none2, .bt-slock .bt-lkfoot, .bt-snotice .bt-nc')]
    .map((x) => N(x.innerText) + (x.classList.contains('on') ? ' [on]' : '') + (x.classList.contains('z') ? ' [z]' : '')); }, h);
const rowsOf = async (h) => (await read(h)).trips.map((t) => t.filter((x) => x.startsWith('ROW ') || x.startsWith('LOCK ')));
async function salesSide(s) {
  await salesOn();
  await (s === 'L' ? legacyDay() : vueDay());
  const out = { h: await head(HOST[s]), r: await rowsOf(HOST[s]) };
  const tile = (f) => page.evaluate(([q, x]) => document.querySelector(q + ' [data-stile="' + x + '"]')?.click(), [HOST[s], f]).then(() => page.waitForTimeout(700));
  await tile('__mine'); out.mine = { h: await head(HOST[s]), r: await rowsOf(HOST[s]) };
  await tile('__mine'); await tile('__due'); out.due = { h: await head(HOST[s]), r: await rowsOf(HOST[s]) };
  await tile('__due');
  await page.evaluate((q) => document.querySelector(q + ' .bt-sagl .t[data-sag]')?.click(), HOST[s]); await page.waitForTimeout(700);
  out.ag = { h: await head(HOST[s]), r: await rowsOf(HOST[s]) };
  await salesOff();
  return out;
}
const LS = await salesSide('L'), VS = await salesSide('V');
ok(LS.h.length > 8, 'legacy drew the sales header (' + LS.h.length + ' lines)');
cmp('the sales header, line by line', LS.h, VS.h);
cmp('the table: Agent อื่น and faded rows', LS.r, VS.r);
ok(VS.r.flat().some((x) => /Agent อื่น/.test(x) && /faded/.test(x)), 'another salesperson\'s booking shows "Agent อื่น", faded');
cmp('tile ลูกค้าของฉัน: header', LS.mine.h, VS.mine.h);
cmp('tile ลูกค้าของฉัน: the table keeps my bookings', LS.mine.r, VS.mine.r);
cmp('tile ค้างจ่าย: header and table', [LS.due.h, LS.due.r], [VS.due.h, VS.due.r]);
cmp('an agent row picked: header and table', [LS.ag.h, LS.ag.r], [VS.ag.h, VS.ag.r]);

const real = errors.filter((e) => /^pageerror:|\[laVue\]|render failed/.test(e));
ok(real.length === 0, 'no page or Vue errors' + (real.length ? ': ' + real.slice(0, 3).join(' · ') : ''));
await close();
console.log(fails ? '\n✖ ' + fails + ' failed' : '\n✓ ผ่านทุกข้อ');
process.exit(fails ? 1 : 0);
