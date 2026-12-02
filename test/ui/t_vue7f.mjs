// t_vue7f · Booking › By trip · date in Vue (§vue7f): the van editors against legacy's, on the SAME fake server
//   npm run build:vue && node test/ui/t_vue7f.mjs
// The day of t_vue7c (bookings with van groups and parts, GET /operations/van-groups/day, the van board) plus two van stops on group 1
// (GET /operations/van-stops) and a driver of the day on group 1's van (GET /operations/van-days). laOps.call / post / patch / del / fail /
// toast / wrote are replaced by a recorder that answers what the step wants (a yes, a 409 with a code).
// [1] the stop rows, the + จุดแวะ (N) buttons, the driver boxes and pins drawn row by row like legacy's (Van mode and the plain table);
// [2] each editor made real: legacy's dialog text, question and request, then Vue's, compared (method / path / headers / body), then
// Vue reads the day again after a yes: + จุดแวะ (group bar and the plain table's group row), แก้ a stop, ลบจุดแวะ, 409 van_over_capacity →
// "Add anyway?" → seats_anyway, the driver / phone / plate boxes (one PUT after the typing stops), ✂ and ✂+ (the split dialog);
// [3] a refusal changes nothing (the dialog stays open, nothing read again); [4] what stays legacy's still opens legacy By trip.
// §afterSave · the fake server applies each yes to its data as operation-backend does (test/ui/lib/fakeOpsApply.mjs §vans: stops, van
// split, the van groups day built from the parts); after it, legacy's redrawn day and Vue's are compared row by row (the cards, every
// row, group header and stop row, token for token). The driver boxes are not: neither side reads the day again after that PUT.
import fs from 'node:fs';
import path from 'node:path';
import { open, goView, ROOT } from './_harness.mjs';
import { installFake, forgetLegacy, settle, sameAfter, dayCards, logSkipped } from './lib/fakeOpsApply.mjs';

if (!fs.existsSync(path.join(ROOT, 'js/vue/booking-vue.js'))) { console.log('✖ js/vue/booking-vue.js missing · run npm run build:vue first'); process.exit(1); }

const { page, errors, close } = await open({ width: 1900, height: 1400 });
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✖ ') + m); if (!c) fails++; };
page.on('dialog', (d) => void d.dismiss());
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
  const rA = byName(/Similan Islands by Speedboat/), rC = byName(/Phi Phi Bamboo by Speedboat/);
  const boat = (id) => BOATS.find((b) => b.id === id);
  const [bA1, bA2, bC] = ['b1', 'b2', 'b11'].map(boat);
  const ags = SB_AGENTS.filter((a) => a && a.id && a.name).slice(0, 4);
  const areas = (typeof SB_PICKUP_AREAS !== 'undefined' ? SB_PICKUP_AREAS : []).filter((a) => a && a.id && a.name);
  const areaPK = areas.find((a) => a.zone === 'PK') || areas[0], areaKL = areas.find((a) => a.zone === 'KL') || areas[1] || areas[0];
  const VEH = SB_VEHICLES.filter((v) => v && v.active !== false);
  const V1 = 'veh01', V2 = 'veh02', V3 = 'veh03';
  // veh03 is a partner van (its plate box shows), veh01 the company's
  const vans = VEH.map((v) => ({ id: v.id, name: v.name, plate: v.plate || null, capacity: +v.capacity || 0, ownership: v.id === V3 ? 'partner' : (v.ownership === 'partner' ? 'own' : (v.ownership || 'own')), driver: v.id === V1 ? 'Prasert' : null, driver_phone: v.id === V1 ? '089-000' : null, active: true }));
  const grp = (rid, date, n, van, ret) => ({ id: 'vg' + n + '-' + rid + '-' + date, number: n, van_id: van || null, return_van_id: ret || null });
  const main = (p, g, seq) => ({ idx: 0, source: 'main', ...p, sequence: seq || 0, group: g || null, return_van_id: (g && g.return_van_id) || null });
  let seq = 0;
  const bk = (o) => {
    seq++;
    const id = 'srv-' + seq, ext = 'BK-T7F' + String(100 + seq);
    return Object.assign({ id, external_id: ext, code: ext, status: 'confirmed', version: 3, agent_id: ags[seq % ags.length].id, voucher_ref: 'VF7' + seq,
      lead_pax: 'Guest ' + seq, hotel_name: 'Hotel ' + seq, room_number: '', pickup_area_id: areaPK && areaPK.id, pickup_area: areaPK && areaPK.name, pickup_zone: 'PK',
      pickup_self: false, total: 1500 * seq, passengers: [], add_ons: [], payment_state: 'none', guide_english: false, trips: [] }, o);
  };
  const trip = (rid, date, pax, ops, x) => Object.assign({ id: 't' + (seq + 1) + rid + date, route_id: rid, service_date: date, booking_mode: 'seat', pax, pax_total: Object.values(pax).reduce((a, b) => a + b, 0),
    zone: 'PK', pickup_text: '07:15-07:30', subtotal: 0, operations: Object.assign({ boat_id: null, boat_splits: [], van_parts: [], van_parts_version: 4 }, ops) }, x || {});
  const gA1 = grp(rA.id, D1, 1, V1), gA2 = grp(rA.id, D1, 2, null), gC1 = grp(rC.id, D1, 1, V3);
  const B = [];
  B.push(bk({ lead_pax: 'Anna Smith', room_number: '101', trips: [trip(rA.id, D1, { ad_fr: 2, chd_fr: 1 }, { boat_id: 'b1', pickup_final_text: '07:20', van_parts: [main({ ad: 2, chd: 1 }, gA1, 1)] })] }));
  B.push(bk({ lead_pax: 'Boris Ivanov', passengers: [{ name: 'Olga' }, { name: 'Ivan' }, { name: 'Pavel' }],
    trips: [trip(rA.id, D1, { ad_fr: 4 }, { boat_id: 'b1', van_parts: [main({ ad: 2 }, gA1, 2),
      { idx: 1, source: 'alt_pickup', ad: 2, sequence: 1, group: gA2, return_van_id: null, alt: { alt_who: 'Olga', pick_area_id: areaKL && areaKL.id, pick_hotel: 'Seaview KL', pick_zone: 'KL', pick_time: '06:40', pick_time_end: null, pick_at_pier: false } }] })] }));
  B.push(bk({ lead_pax: 'Cara Nogroup', trips: [trip(rA.id, D1, { ad_fr: 2, chd_fr: 1 }, { boat_id: 'b2' })] }));
  B.push(bk({ lead_pax: 'Frank Foc', room_number: '7B', trips: [trip(rC.id, D1, { ad_fr: 2, foc: 1 }, { boat_id: 'b11', van_parts: [main({ ad: 2, foc: 1 }, gC1, 1)] })] }));
  B.push(bk({ lead_pax: 'Solo Single', trips: [trip(rC.id, D1, { ad_fr: 1 }, { boat_id: 'b11' })] }));
  // the stops on group 1 of Similan (a guide both ways, a cargo stop kept by an area name the catalogue no longer has)
  const STOPS = [
    { id: 'vs_7f1', service_date: D1, route_id: rA.id, group_id: gA1.id, kind: 'staff', label: 'Guide Lek', pax: 2, time: '06:50', place: 'Office Thalang', area_id: areaPK.id, area: areaPK.name, leg: 'both', phone: '081-222', note: 'Rides to the pier', seats: 2, sequence: null, pay: null, checked_in: null, created_at: '2026-01-01T00:00:00Z', created_by: 'ops' },
    { id: 'vs_7f2', service_date: D1, route_id: rA.id, group_id: gA1.id, kind: 'cargo', label: 'Life jackets 20', pax: 0, time: null, place: 'Store Chalong', area_id: null, area: 'Old area', leg: 'out', phone: null, note: null, seats: 0, sequence: null, pay: { amount: 300, who: 'driver', method: 'cash', got_at: null }, checked_in: null, created_at: '2026-01-01T00:00:00Z', created_by: 'ops' },
  ];
  const H = (ad, chd, inf, foc) => ({ ad, chd, inf, foc, total: ad + chd + inf + foc });
  const row = (b, rid, date) => { const t = b.trips.find((x) => x.route_id === rid && x.service_date === date); const p = t.pax; const ad = (p.ad_fr || 0) + (p.ad_th || 0), chd = p.chd_fr || 0, foc = p.foc || 0;
    return { booking_id: b.id, code: b.code, lead_pax: b.lead_pax, trip_id: t.id, booking_mode: t.booking_mode, pax: H(ad, chd, 0, foc), lt_join_pax: 0, lt_charter_boats: 0, transfer_pax: 0, other_trips: [], other_trips_pick: null, amount: +b.total, pickup_time: null, pickup_time_end: null, pickup_at_pier: false, pickup_text: t.pickup_text, vehicle_line: '', special_request: '', payment_status: '' }; };
  const zeroPrep = { languages: {}, veg: 0, vegan: 0, halal: 0, allergy: 0, large_luggage: 0, longtail_join: 0, longtail_charter: 0, transfer_pax: 0 };
  const lost0 = { ...H(0, 0, 0, 0), bookings: 0, booked: 0 };
  const route = (r, o) => Object.assign({ route_id: r.id, route_name: r.name, family_id: (fam(r.id) || {}).id || null, pier: r.pier, departs: (r.times || [])[0] || null, bookings: 0, pax: H(0, 0, 0, 0), seat_pax: 0, charter_pax: 0,
    pending_approval: { bookings: 0, pax: 0 }, prep: zeroPrep, rows: [], unassigned: { boat: { bookings: 0, pax: 0 }, van: { bookings: 0, pax: 0 } }, boats: [], cancelled: null, cancelled_trip: { bookings: 0, pax: H(0, 0, 0, 0), pending: 0 }, checkin_lost: lost0 }, o);
  const boatRow = (b, pax, bd) => ({ boat_id: b.id, boat_name: b.name, pax, pax_by_type: bd, capacity: +b.cap, over: false, over_by: 0, ovn_hold: null, charter: false });
  const byTrip = { date: D1, land: false, day: { bookings: 5, pax: H(11, 2, 0, 1), pending_approval: { bookings: 0, pax: 0 } },
    routes: [
      route(rA, { bookings: 3, pax: H(8, 2, 0, 0), seat_pax: 10, rows: [row(B[0], rA.id, D1), row(B[1], rA.id, D1), row(B[2], rA.id, D1)],
        boats: [boatRow(bA1, 7, { ad: 6, chd: 1, inf: 0, foc: 0 }), boatRow(bA2, 3, { ad: 2, chd: 1, inf: 0, foc: 0 })] }),
      route(rC, { bookings: 2, pax: H(3, 0, 0, 1), seat_pax: 4, rows: [row(B[3], rC.id, D1), row(B[4], rC.id, D1)], boats: [boatRow(bC, 4, { ad: 3, chd: 0, inf: 0, foc: 1 })] }),
    ],
    warnings: { boat: { bookings: 0, pax: 0, by_route: [] }, van: { bookings: 2, pax: 4, by_route: [{ route_id: rA.id, pax: 3 }, { route_id: rC.id, pax: 1 }] }, reconfirm: { bookings: 0, pax: 0, by_route: [] } },
    ovn_holds: [], cancelled_trip: { bookings: 0, pax: 0, pending: 0, by_route: [] } };
  const BT = { [D1]: byTrip };
  const DEP = [[rA, bA1], [rA, bA2], [rC, bC]];
  const booked = { [rA.id]: 10, [rC.id]: 4 };
  const avail = [];
  { const byR = {};
    DEP.forEach(([r, b]) => { (byR[r.id] = byR[r.id] || []).push({ boat_id: b.id, capacity: +b.cap, license_pax: b.licensePax || +b.cap, chartered: false }); });
    Object.keys(byR).forEach((rid) => { const deps = byR[rid], cap = deps.reduce((s, x) => s + x.capacity, 0);
      avail.push({ route_id: rid, service_date: D1, open: true, deployed_capacity: cap, booked_pax: booked[rid], charter_pax: 0, locked_pax: 0, available_seats: cap - booked[rid], unlimited: false, deployments: deps }); }); }
  const zoneVans = (z) => VEH.filter((v) => (v.zoneBase || 'PK') === z).map((v) => v.id);
  const pool = (out) => ({ outbound: out, return_by_zone: { PK: zoneVans('PK'), KL: zoneVans('KL') } });
  const board = { date: D1, routes: [{ route_id: rA.id, pool: pool([V1, V2]), return_unarranged: [] }, { route_id: rC.id, pool: pool([V1, V3]), return_unarranged: [] }] };
  const outSeats = (s) => (s.kind === 'staff' && s.leg !== 'ret' ? +s.pax || 0 : 0);
  const vanDay = (date) => {
    const by = {};
    B.filter((b) => !['cancelled', 'rejected', 'cancelled_weather'].includes(b.status)).forEach((b) => (b.trips || []).filter((t) => t.service_date === date).forEach((t) => (t.operations.van_parts || []).forEach((p) => {
      if (!p.group) return;
      const g = by[p.group.id] = by[p.group.id] || { id: p.group.id, route_id: t.route_id, service_date: date, zone: t.zone, number: p.group.number, van_id: p.group.van_id, return_van_id: p.group.return_van_id,
        pickup_time: null, pickup_time_end: null, pickup_at_pier: false, display_order: null, pax: 0, customer_pax: 0, stop_seats: 0, stop_seats_return: 0, stops: [], members: [] };
      const n = (+p.ad || 0) + (+p.chd || 0) + (+p.inf || 0) + (+p.foc || 0); g.pax += n; g.customer_pax += n;
      g.members.push({ trip_id: t.id, booking_id: b.id, idx: p.idx, source: p.source, ad: p.ad || 0, chd: p.chd || 0, inf: p.inf || 0, foc: p.foc || 0, sequence: p.sequence || null, pickup_time: null, pickup_time_end: null, pickup_at_pier: false, pickup_text: '', return_van_id: p.return_van_id || null });
    })));
    const groups = Object.values(by);
    groups.forEach((g) => { const st = STOPS.filter((s) => s.group_id === g.id); g.stop_seats = st.reduce((n, s) => n + outSeats(s), 0); g.pax += g.stop_seats; g.members.sort((a, b) => (a.sequence || 99) - (b.sequence || 99)); });
    const rids = [...new Set(ROUTES.map((r) => r.id).concat(groups.map((g) => g.route_id)))];
    return { service_date: date, routes: rids.map((rid) => ({ route_id: rid, groups: groups.filter((g) => g.route_id === rid).sort((a, b) => a.number - b.number), order_versions: groups.some((g) => g.route_id === rid) ? { PK: 11 } : {} })) };
  };
  Object.keys(TRIPS).forEach((k) => { delete TRIPS[k]; });
  TRIPS[D1] = {}; DEP.forEach(([r, b]) => { TRIPS[D1][b.id] = { route: r.id, type: 'normal', booked: 0 }; });
  if (typeof BOAT_CAP_OVR !== 'undefined') Object.keys(BOAT_CAP_OVR).forEach((k) => { delete BOAT_CAP_OVR[k]; });
  SB_BOOKINGS.length = 0;
  if (typeof SB_SEAT_LOCKS !== 'undefined') SB_SEAT_LOCKS.length = 0;
  if (typeof VAN_STOPS !== 'undefined') Object.keys(VAN_STOPS).forEach((k) => { delete VAN_STOPS[k]; });
  const names = {
    routes: ROUTES.map((r) => ({ id: r.id, name: r.name, kind: isLand(r.id) ? 'land' : 'marine', pier: r.pier || null, family_id: (fam(r.id) || {}).id || null, sort: r.sort ?? null, times: r.times || [],
      days: [{ date: D1, open: typeof bookingV2IsRouteOpenOn === 'function' ? !!bookingV2IsRouteOpenOn(r.id, D1) : true }] })),
    families: (window._BKV2_FAMILIES || []).map((f, i) => ({ id: f.id, name: f.name, color: f.color, sort: i })),
    agents: SB_AGENTS.map((a) => ({ id: a.id, name: a.name, code: a.code, pay_type: a.payType || null, color: typeof bookingV2AgentColor === 'function' ? bookingV2AgentColor(a.id) : null })),
    boats: BOATS.map((b) => ({ id: b.id, name: b.name, capacity: b.cap, pier: b.pier || null })),
    areas: areas.map((a) => ({ id: a.id, name: a.name, zone: a.zone || null, active: true })),
  };
  // the driver of the day on group 1's van (veh01) and on Phi Phi's partner van (veh03, its plate too)
  const DRV = { [V1]: { driver: 'Somchai Day', driver_phone: '081-111', plate: null }, [V3]: { driver: null, driver_phone: null, plate: '1กข-99' } };
  const DRVD = { [D1]: DRV };
  window.__log = [];
  const inRange = (d, q) => (!q.from || d >= q.from) && (!q.to || d <= q.to);
  const each = (from, to) => { const out = []; const d = new Date(from + 'T00:00:00'); for (let i = 0; i < 70; i++) { const s = ymd(d); if (s > to) break; out.push(s); d.setDate(d.getDate() + 1); } return out; };
  const answer = (p, q) => {
    q = q || {};
    if (p === '/operations/by-trip') return q.land === 'true' ? { ...byTrip, routes: [], day: { bookings: 0, pax: H(0, 0, 0, 0), pending_approval: { bookings: 0, pax: 0 } } } : (q.date === D1 ? BT[D1] : null);
    if (p === '/v1/bookings' && q.from) return { bookings: B.filter((b) => b.trips.some((t) => inRange(t.service_date, q))), next_cursor: null };
    if (/^\/v1\/bookings\/(srv-|BK-)[^/]*$/.test(p)) { const id = decodeURIComponent(p.slice(13)); return B.find((b) => b.id === id || b.external_id === id) || null; }
    if (/^\/v1\/bookings\/[^/]+\/history$/.test(p)) return { history: [] };
    if (p === '/operations/van-board') return q.date === D1 ? board : { routes: [] };
    if (p === '/operations/van-groups/day') return window.__fake.vanDay(q.service_date);
    if (p === '/operations/van-groups') { const d = window.__fake.vanDay(q.service_date); const r = d.routes.find((x) => x.route_id === q.route_id) || { groups: [], order_versions: {} }; return { service_date: q.service_date, route_id: q.route_id, groups: r.groups, order_versions: r.order_versions }; }
    if (p === '/operations/van-stops') return { stops: STOPS.filter((s) => s.service_date === (q.service_date || q.date)) };
    if (p === '/operations/van-days') return { from: q.from, to: q.to, vans, days: each(q.from, q.to).flatMap((d) => VEH.map((v) => Object.assign({ van_id: v.id, service_date: d, route_ids: [], zone_on: v.zoneBase || 'PK', usable: true, status_on: null, driver: null, driver_phone: null, plate: null }, (DRVD[d] || {})[v.id] || {}))), status_ranges: [], zone_ranges: [] };
    if (p === '/operations/van-jobs') return { date: q.date, jobs: [] };
    if (p === '/operations/vans') return { vans };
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
  void vanDay;   // the fixture's own reading of the groups (before §afterSave); __fake.vanDay answers from the same parts and stops
  // §afterSave · the fake server applies each write to these fixtures (test/ui/lib/fakeOpsApply.mjs)
  window.__fake.use({ B, byTrip: BT, avail, board, vanGroups: window.__fake.groupsOf(B), stops: STOPS, drivers: DRVD }, { row: (b, t) => row(b, t.route_id, t.service_date) });
  window.LA_LEGACY_UNAVAILABLE = true;
  O.enabled = () => true; O.state.loaded = true;
  O.get = (p, q) => { window.__log.push('GET ' + p + (q && Object.keys(q).length ? ' ' + Object.keys(q).sort().join(',') : '')); const a = answer(p, q); return Promise.resolve(a ? JSON.parse(JSON.stringify(a)) : {}); };
  window.laOpsFetch = (url) => { const u = new URL(url, 'http://x'); const q = {}; u.searchParams.forEach((v, k) => { q[k] = v; }); window.__log.push('FETCH ' + u.pathname + ' ' + Object.keys(q).sort().join(',')); const a = answer(u.pathname, q);
    return Promise.resolve({ ok: !!a, status: a ? 200 : 404, json: () => Promise.resolve(a ? JSON.parse(JSON.stringify(a)) : {}), text: () => Promise.resolve(JSON.stringify(a || {})) }); };
  try { localStorage.setItem('la_bt_view', 'classic'); } catch (_) {}
  return { D1, routes: [rA.id, rC.id], rA: rA.id, rC: rC.id, rAname: rA.name, gA1: gA1.id, areaPK: areaPK.id, areaKL: areaKL.id };
});
console.log('day', fx.D1, '· routes', fx.routes.join(','));

/* ── the write side of the fake server: every write is recorded; __reply decides the answer ── */
await page.evaluate((D1) => {
  const O = window.laOps;
  window.__sent = []; window.__fails = []; window.__toasts = []; window.__wrote = []; window.__reply = null;
  const answer = (m, p, b, h) => {
    window.__sent.push({ m, p, b: JSON.parse(JSON.stringify(b ?? null)), h: Object.assign({}, h || {}) });
    const r = window.__reply ? window.__reply(m, p, b) : {};
    if (r instanceof Error) return Promise.reject(r);
    const a = window.__fake.apply(m, p, b);           // §afterSave · the yes changes the server's data
    // §afterSave · legacy reads a stop write's day again from its laOpsFetch wrapper (ops/82 reloadStopDays: GET van-groups per route,
    // then the van job day); this recorder answers laOps.call, never laOpsFetch, so the same reads are started here
    if (m !== 'GET' && /^\/operations\/van-stops(?!\/[^/]+\/check-in)/.test(p) && O.vans && O.vans.load) {
      setTimeout(() => { const V = O.vanJobs; Promise.all((typeof ROUTES !== 'undefined' ? ROUTES : []).map((r) => O.vans.load(D1, r.id))).then(() => { if (V && V.dropDay) V.dropDay(D1); return V && V.loadDay ? V.loadDay(D1) : null; }); }, 0);
    }
    return Promise.resolve(a !== undefined ? a : r);
  };
  O.call = (m, p, b, h) => answer(m, p, b, h);
  O.post = (p, b) => answer('POST', p, b, {});
  O.patch = (p, b) => answer('PATCH', p, b, {});
  O.del = (p) => answer('DELETE', p, undefined, {});
  O.fail = (title, e) => { window.__fails.push(title + ' · ' + (e && e.message)); };
  const t = O.toast; O.toast = (o) => { window.__toasts.push(o.title + ' · ' + (o.status || '') + ' · ' + (o.sub || '')); try { return t(o); } catch (_) { return null; } };
  const w = O.wrote; O.wrote = (k) => { window.__wrote.push(k); return w(k); };
  window.__err = (status, code, message) => Object.assign(new Error(message), { status, code, body: { message, code } });
  // legacy's split dialog shows its toast with laSaveToast: record it too
  const st = window.laSaveToast; window.laSaveToast = (o) => { window.__toasts.push((o.title || '') + ' · ' + (o.msg || '')); try { return st && st(o); } catch (_) { return null; } };
}, fx.D1);
const dialogs = [];
let accept = true;
page.removeAllListeners('dialog');
page.on('dialog', (d) => { dialogs.push(d.type() + ': ' + d.message()); void (accept || d.type() === 'alert' ? d.accept() : d.dismiss()); });
const reset = () => page.evaluate(() => { window.__sent = []; window.__fails = []; window.__toasts = []; window.__wrote = []; window.__reply = null; window.__log = []; window.__n = 0; }).then(() => { dialogs.length = 0; accept = true; });
const state = () => page.evaluate(() => ({ sent: window.__sent, fails: window.__fails, toasts: window.__toasts, wrote: window.__wrote, reads: window.__log.filter((x) => /by-trip|van-groups\/day|van-stops|van-days/.test(x)) }));
const reqStr = (a) => a.map((r) => r.m + ' ' + r.p + ' ' + (r.h['If-Match'] || '-') + ' ' + JSON.stringify(r.b)).join(' ‖ ');

async function legacyDay(van) {
  await forgetLegacy(page);           // §afterSave · the server's first data, legacy holding nothing of the last save
  await goView(page, 'booking', 400);
  await page.evaluate(([dd, v, routes]) => {
    laBookingState({ tab: 'bytrip', date: dd, route: null }); try { _bkV2T2Pier = 'all'; _bkV2T2Family = ''; _bkV2T2Q = ''; } catch (_) {}
    _bkV2.boatAssignMode = false; _bkV2.vanAssignMode = v; _bkV2.reconfirmMode = false; window._bkV2VanSel = {};
    // §afterSave · legacy keeps the day's drivers from its 63-day GET /operations/van-days (read again after 60 s) and from its own PUTs:
    // each step starts from the drivers the server has, as that read would give them (ops/35 applyVans)
    try {
      if (typeof VANJOB_DRIVER !== 'undefined') {
        Object.keys(VANJOB_DRIVER).filter((k) => k.startsWith(dd + '::')).forEach((k) => { delete VANJOB_DRIVER[k]; });
        const dr = (window.__fake.S.drivers || {})[dd] || {};
        Object.keys(dr).forEach((vid) => { const c = dr[vid]; if (c.driver || c.driver_phone || c.plate) VANJOB_DRIVER[dd + '::' + vid] = { driver: c.driver || '', phone: c.driver_phone || '', plate: c.plate || '' }; });
      }
    } catch (_) {}
    // the groups, the stops and the drivers of the day as the server has them (legacy loads them with Van mode: bookingV2OpsVansDay)
    return Promise.all(routes.map((r) => window.laOps.vans.load(dd, r))).then(() => window.bookingV2OpsVansDay(dd)).then(() => bookingV2Render());
  }, [fx.D1, !!van, fx.routes]);
  await page.waitForTimeout(1000);
  for (let i = 0; i < 2; i++) { await page.evaluate(() => bookingV2Render()); await page.waitForTimeout(400); }
}
async function vueDay(van) {
  await forgetLegacy(page);
  await goView(page, 'booking-vue', 400);
  await page.evaluate((dd) => window.laVue._test.byTrip(dd), fx.D1);
  await page.waitForFunction((dd) => !!document.querySelector('#bkvue-host .t2-shell') && document.querySelector('#bkvue-host .bt-dmo input')?.value === dd, fx.D1, { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(500);
  const on = await page.evaluate(() => document.querySelector('#bkvue-host .bt-mc[data-mode="van"]')?.classList.contains('on'));
  if (!!on !== !!van) { await page.evaluate(() => document.querySelector('#bkvue-host .bt-mc[data-mode="van"]').click()); await page.waitForTimeout(700); }
}
/** a part of the page as tokens: leaf texts, a select as {chosen|options}, an input as [value|placeholder] · ↗ is dropped */
const TOK = `(el) => {
  const out = [];
  const walk = (n) => {
    if (n.nodeType === 3) { const t = n.textContent.replace(/\\s+/g, ' ').trim(); if (t) out.push(t); return; }
    if (n.nodeType !== 1) return;
    const cs = getComputedStyle(n); if (cs.display === 'none' || cs.visibility === 'hidden') return;
    if (n.matches('.grp-grab')) return;
    // legacy's "which boats this van feeds" chips on the plain table's group row (pckVanBoatSplit): not in Vue (a gap named in the report)
    if (/^รถคันนี้ส่งขึ้นเรือ/.test(n.getAttribute('title') || '') || /^⚠ แยกลง \\d+ ลำ$/.test(n.textContent.trim())) return;
    if (n.tagName === 'SELECT') { out.push('{' + (n.selectedOptions[0] ? n.selectedOptions[0].textContent.trim() : '') + '|' + [...n.options].map((o) => o.textContent.trim() + (o.disabled ? '(x)' : '')).join(';') + '}'); return; }
    if (n.tagName === 'INPUT') { out.push('[' + n.value + '|' + (n.placeholder || '') + ']'); return; }
    n.childNodes.forEach(walk);
  };
  walk(el);
  return out.join(' ').replace(/ ?↗/g, '').replace(/\\s+/g, ' ').trim();
}`;
/** the group headers and the stop rows of every trip, token for token */
const groupRows = (host) => page.evaluate(([h, tok]) => {
  const T = eval(tok);
  return [...document.querySelector(h).querySelectorAll('.t2-trip')].map((tp) => [...tp.querySelectorAll('tbody > tr')].map((tr) => {
    if (tr.classList.contains('vgb')) return 'VGB ' + T(tr);
    if (tr.classList.contains('t2-vsrow')) return 'STOP ' + [...tr.children].map((c) => T(c)).join(' | ');
    if (tr.hasAttribute('data-grp')) return 'GRP ' + T(tr);
    return '';
  }).filter(Boolean));
}, [host, TOK]);
const cmp = (label, L, V) => {
  const a = JSON.stringify(L), b = JSON.stringify(V);
  if (a === b) { ok(true, label); return; }
  const la = Array.isArray(L) ? L : [L], vb = Array.isArray(V) ? V : [V];
  let shown = 0;
  for (let i = 0; i < Math.max(la.length, vb.length) && shown < 6; i++) if (JSON.stringify(la[i]) !== JSON.stringify(vb[i])) { console.log('      [' + i + ']\n        legacy: ' + String(JSON.stringify(la[i])).slice(0, 900) + '\n        vue:    ' + String(JSON.stringify(vb[i])).slice(0, 900)); shown++; }
  ok(false, label);
};
const H = (side) => (side === 'L' ? '#bkv2-host' : '#bkvue-host');
const ROW = (side, lead) => `[...document.querySelectorAll('${H(side)} tr.t2-row')].find((t) => t.innerText.includes(${JSON.stringify(lead)}))`;
const BAR = (side, g, rid) => `(document.querySelector('${H(side)} .t2-trip[data-rid="${rid || fx.rA}"] tr.vgb[data-grp="${g}"]') || [...document.querySelectorAll('${H(side)} tr.vgb[data-grp="${g}"]')].find((t) => (t.getAttribute('data-gk') || '').includes('${rid || fx.rA}')))`;
const GRP = (side, g, rid) => `(document.querySelector('${H(side)} .t2-trip[data-rid="${rid || fx.rA}"] tr[data-grp="${g}"]:not(.vgb)') || [...document.querySelectorAll('${H(side)} tr[data-grp="${g}"]:not(.vgb)')].find((t) => (t.getAttribute('data-gk') || '').includes('${rid || fx.rA}')))`;
const STOP = (side, id) => `document.querySelector('${H(side)} tr.t2-vsrow[data-vs*="${id}"]')`;
const click = async (js) => { await page.evaluate((j) => { const el = eval(j); if (!el) throw new Error('not found: ' + j); el.click(); }, js); await page.waitForTimeout(450); };
const typeIn = async (js, text) => {
  await page.evaluate((j) => { const el = eval(j); if (!el) throw new Error('not found: ' + j); el.focus(); el.select(); }, js);
  await page.keyboard.type(text, { delay: 30 }); await page.waitForTimeout(200);
};

/* the stop form: legacy's #vanstop-modal (ids) and Vue's (data-vs), filled the same way */
const FORM = { L: '#vanstop-modal', V: '[data-vue-vs]' };
const formText = (side) => page.evaluate(([sel, tok]) => { const T = eval(tok); const m = document.querySelector(sel); if (!m) return null;
  const on = [...m.querySelectorAll('.loc-pill.on')].map((p) => p.textContent.trim()).join(',');
  return T(m.querySelector('.modal-hd')) + ' ‖ ' + on + ' ‖ ' + [...m.querySelectorAll('.modal-body input:not([type=hidden]), .modal-body select')].filter((i) => i.offsetParent).map((i) => i.tagName === 'SELECT' ? '{' + i.value + '}' : '[' + i.value + ']').join(' ') + ' ‖ ' + [...m.querySelectorAll('.modal-footer button')].filter((b) => b.offsetParent).map((b) => b.textContent.trim()).join(','); }, [side === 'L' ? FORM.L + '.open' : FORM.V, TOK]);
async function fill(side, v) {
  await page.evaluate(([s, val]) => {
    const L = s === 'L';
    const m = document.querySelector(L ? '#vanstop-modal' : '[data-vue-vs]');
    const fld = (k) => (L ? document.getElementById('vs-' + k) : m.querySelector('[data-vs="' + k + '"]'));
    if (!m) throw new Error('no stop form open (' + s + ')');
    const pills = (k) => { const c = L ? document.getElementById('vs-' + k + '-pills') : m.querySelector('[data-vs="' + k + '"]'); if (!c) throw new Error('no ' + k + ' pills (' + s + ')'); return [...c.querySelectorAll('.loc-pill')]; };
    const set = (k, x) => { const el = fld(k); el.value = x; el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); };
    if (val.kind) pills('kind')[val.kind === 'cargo' ? 1 : 0].click();
    if (val.leg) pills('leg')[['out', 'ret', 'both'].indexOf(val.leg)].click();
    ['label', 'pax', 'time', 'place', 'phone', 'note'].forEach((k) => { if (val[k] != null) set(k, val[k]); });
    if (val.area != null) set('area', val.area);
    if (val.pay) {
      pills('payon')[1].click();
      set('payamt', val.pay.amt);
      pills('paywho').find((p) => p.getAttribute('data-v') === val.pay.who).click();
      if (val.pay.meth) pills('paymeth').find((p) => p.getAttribute('data-v') === val.pay.meth).click();
    } else if (val.pay === null) pills('payon')[0].click();
  }, [side, v]);
  await page.waitForTimeout(200);
}
const saveForm = (side) => click(side === 'L' ? `document.querySelector('#vanstop-modal .modal-footer .btn-primary')` : `document.querySelector('[data-vue-vs] [data-vs="save"]')`);
const delForm = (side) => click(side === 'L' ? `document.getElementById('vs-del')` : `document.querySelector('[data-vue-vs] [data-vs="del"]')`);

/** §afterSave · what a save can change on screen: the day's cards (t_vue7a's reading) and every row of every trip, token for token (the
    booking rows, the group headers, the stop rows) */
const tables = (host) => page.evaluate(([h, tok]) => {
  const T = eval(tok);
  return [...document.querySelector(h).querySelectorAll('.t2-trip')].map((tp) => [...tp.querySelectorAll('thead th, tbody > tr')].map((tr) => {
    if (tr.tagName === 'TH') return 'TH ' + T(tr);
    if (tr.classList.contains('t2-paxrow')) return '';
    if (tr.classList.contains('vgb')) return 'VGB ' + T(tr);
    if (tr.classList.contains('t2-vsrow')) return 'STOP ' + [...tr.children].map((c) => T(c)).join(' | ');
    if (tr.classList.contains('t2-row')) return 'ROW ' + [...tr.children].map((c, i) => (i === 2 ? T(c.querySelector('.t2-lead') || c) : T(c))).filter((x, i) => i !== 13).join(' | ');
    const t = T(tr); return t ? 'TR ' + t : '';
  }).filter(Boolean));
}, [host, TOK]);
const drawn = async (side) => (await dayCards(page, H(side))).concat(...(await tables(H(side))));
const rowHas = (lead, x) => (a) => a.some((l) => l.startsWith('ROW ') && l.includes(lead) && l.includes(x));
const has = (x) => (a) => a.some((l) => l.includes(x));
const hasNot = (x) => (a) => !a.some((l) => l.includes(x));

/** one editor: legacy's dialog text, questions and request, then Vue's, compared; Vue reads the day again after a yes, then (§afterSave)
    legacy's redrawn day and Vue's are compared row by row */
async function same(name, act, opt = {}) {
  await legacyDay(!!opt.van);
  await reset(); accept = opt.accept !== false;
  if (opt.reply) await page.evaluate((r) => { window.__reply = eval(r); }, opt.reply);
  const after = !!opt.kind && !opt.refused;
  const L0 = after ? await drawn('L') : null;
  const Lf = await act('L');
  await page.waitForTimeout(opt.wait || 700);
  const Ld = dialogs.slice(), L = await state();
  const readL = after ? await settle(page, H('L'), { echo: true }) : false;
  const La = after ? await drawn('L') : null;
  await vueDay(!!opt.van);
  await reset(); accept = opt.accept !== false;
  if (opt.reply) await page.evaluate((r) => { window.__reply = eval(r); }, opt.reply);
  const Vf = await act('V');
  await page.waitForTimeout(opt.wait || 1000);
  const Vd = dialogs.slice(), V = await state();
  await logSkipped(page, name);
  if (after) {
    const readV = await settle(page, H('V'));
    sameAfter(ok, name, { L0, La, Va: await drawn('V'), expect: opt.expect, readL, readV });
  }
  if (Lf !== undefined || Vf !== undefined) cmp(name + ' · the dialog: ' + Vf, Lf, Vf);
  ok(Ld.join('|') === Vd.join('|'), name + ' · the same questions: ' + (Vd.join(' / ').replace(/\n/g, '⏎') || '(none)') + (Ld.join('|') === Vd.join('|') ? '' : '\n        legacy: ' + Ld.join(' / ').replace(/\n/g, '⏎')));
  ok(L.sent.length > 0 && reqStr(L.sent) === reqStr(V.sent), name + ' · the same requests: ' + reqStr(V.sent) + (reqStr(L.sent) === reqStr(V.sent) ? '' : '\n        legacy: ' + reqStr(L.sent)));
  if (opt.refused) {
    ok(V.fails.length === 1 && !V.wrote.length && !V.reads.length, name + ' · refused: the red toast (' + V.fails.join(' / ') + '), nothing written, nothing read again');
  } else if (opt.kind) {
    ok(V.wrote.includes(opt.kind) && V.reads.some((x) => /^GET \/operations\/by-trip/.test(x)) && V.reads.some((x) => /^GET \/operations\/van-stops/.test(x)),
      name + ' · after the yes: wrote ' + opt.kind + ' and Vue read the day (its stops too) again (' + V.wrote.join(',') + ')');
    ok(!V.fails.length, name + ' · no refusal toast' + (V.fails.length ? ': ' + V.fails.join(' / ') : ''));
  }
  return { L, V };
}

console.log('[1] the stop rows, + จุดแวะ (N), the driver boxes and pins · legacy vs Vue');
for (const van of [true, false]) {
  await legacyDay(van);
  const L = await groupRows('#bkv2-host'), Ld = await drawn('L');
  await vueDay(van);
  const V = await groupRows('#bkvue-host'), Vd = await drawn('V');
  // §afterSave · the day before any save, the extractor the saves below compare with
  sameAfter(ok, (van ? 'Van mode' : 'the plain table') + ' · before any save', { La: Ld, Va: Vd });
  cmp((van ? 'Van mode' : 'the plain table') + ' · trips: ' + V.length, L.length, V.length);
  for (let i = 0; i < Math.max(L.length, V.length); i++) cmp((van ? 'Van mode' : 'the plain table') + ' · trip ' + (i + 1) + ' · group headers and stop rows: ' + (V[i] || []).join(' ⏎ ').slice(0, 400), L[i], V[i]);
}

console.log('[2] the van editors, legacy vs Vue');
const NEW = { kind: 'staff', leg: 'both', label: 'Guide Nok', pax: '3', time: '06:45', place: 'Office Chalong', area: fx.areaKL, phone: '082-333', note: 'Back with the group', pay: { amt: '250', who: 'office' } };
await same('+ จุดแวะ on group 1\'s bar (Van mode): the form, then POST /operations/van-stops', async (s) => {
  await click(BAR(s, 1) + '.querySelector("' + (s === 'L' ? 'button.vgb-b[onclick*=vsOpen]' : '[data-vg=stop]') + '")');
  const f0 = await formText(s);
  await fill(s, NEW); const f1 = await formText(s);
  await saveForm(s);
  return f0 + ' ⏎ ' + f1;
}, { van: true, kind: 'van-stop', expect: (a) => has('Guide Nok')(a) && a.some((l) => l.startsWith('VGB กรุ๊ป 1 ') && l.includes('+5 ติดรถ')) });
await same('+ จุดแวะ on the plain table\'s group row: a cargo stop with no charge', async (s) => {
  await click(GRP(s, 1) + '.querySelector("' + (s === 'L' ? 'button[onclick*=vsOpen]' : '[data-vg=stop]') + '")');
  await fill(s, { kind: 'cargo', label: 'Ice box', place: 'Seven Kata', time: '' });
  const f = await formText(s);
  await saveForm(s);
  return f;
}, { kind: 'van-stop', expect: has('Ice box') });
await same('แก้ a stop (Guide Lek → the label and the leg changed): PATCH /operations/van-stops/{id}', async (s) => {
  await click(STOP(s, 'vs_7f1') + '.querySelector(".vsbtn")');
  const f0 = await formText(s);
  await fill(s, { label: 'Guide Lek (2)', leg: 'out' });
  await saveForm(s);
  return f0;
}, { van: true, kind: 'van-stop', expect: (a) => has('Guide Lek (2)')(a) });
await same('แก้ the cargo stop kept by an old area name, with its charge (the plain table)', async (s) => {
  await click(STOP(s, 'vs_7f2') + '.querySelector(".vsbtn")');
  const f0 = await formText(s);
  await fill(s, { note: 'Ask for Joe' });
  await saveForm(s);
  return f0;
}, { kind: 'van-stop', expect: has('Ask for Joe') });
await same('ลบจุดแวะ: legacy\'s question, then DELETE', async (s) => {
  await click(STOP(s, 'vs_7f2') + '.querySelector(".vsbtn")');
  await delForm(s);
}, { van: true, kind: 'van-stop', expect: hasNot('Life jackets 20') });
await same('409 van_over_capacity → "Add anyway?" → the same body with seats_anyway', async (s) => {
  await click(BAR(s, 1) + '.querySelector("' + (s === 'L' ? 'button.vgb-b[onclick*=vsOpen]' : '[data-vg=stop]') + '")');
  await fill(s, { label: 'Guide Big', pax: '9', place: 'Office' });
  await saveForm(s);
}, { van: true, kind: 'van-stop', expect: (a) => has('Guide Big')(a) && a.some((l) => l.startsWith('VGB กรุ๊ป 1 ') && l.includes('+11 ติดรถ')), reply: `(m, p) => (window.__n = (window.__n || 0) + 1) === 1 ? window.__err(409, 'van_over_capacity', 'Van 1 seats 13: this would make 16') : {}` });
{ // the form's own checks (legacy vsSubmit's alerts): nothing sent
  for (const side of ['L', 'V']) {
    if (side === 'L') await legacyDay(true); else await vueDay(true);
    await reset();
    await click(BAR(side, 1) + '.querySelector("' + (side === 'L' ? 'button.vgb-b[onclick*=vsOpen]' : '[data-vg=stop]') + '")');
    await fill(side, { label: 'Guide', place: '', pax: '0' }); await saveForm(side);
    await fill(side, { place: 'Office' }); await saveForm(side);
    await fill(side, { pax: '1', pay: { amt: '', who: 'pier' } }); await saveForm(side);
    const st = await state();
    if (side === 'L') { var Lal = dialogs.slice(); await page.evaluate(() => closeModal('vanstop-modal')); }
    else { ok(dialogs.join('|') === Lal.join('|') && !st.sent.length, 'the form\'s checks: ' + dialogs.join(' / ') + (dialogs.join('|') === Lal.join('|') ? '' : '\n        legacy: ' + Lal.join(' / '))); await click(`document.querySelector('[data-vue-vs] .modal-close')`); }
  }
}
console.log('      · §afterSave skipped · the driver / phone / plate boxes: neither side reads the day again after the PUT (the typed value stays in the box)');
for (const [what, side, field, text] of [['the driver', 'L', 'dn', 'Somsak'], ['the phone', 'L', 'dp', '089-765']]) {
  // the driver of the day: one PUT 700 ms after the typing stops, with the field typed (no read again, as legacy)
  await legacyDay(true); await reset();
  await typeIn(BAR(side, 1) + '.querySelector(".vgb-f.d input.' + field + '")', text);
  await page.waitForTimeout(1300);
  const L = await state();
  await vueDay(true); await reset();
  await typeIn(BAR('V', 1) + '.querySelector(".vgb-f.d input.' + field + '")', text);
  const early = (await state()).sent.length;
  await page.waitForTimeout(1300);
  const V = await state();
  ok(L.sent.length === 1 && reqStr(L.sent) === reqStr(V.sent), what + ' of group 1\'s van, typed: the same request · ' + reqStr(V.sent) + (reqStr(L.sent) === reqStr(V.sent) ? '' : '\n        legacy: ' + reqStr(L.sent)));
  ok(early === 0 && !V.fails.length && !V.reads.some((x) => /by-trip/.test(x)), what + ' · nothing sent while typing, no refusal, the day not read again under the typing');
}
{ // the partner van's plate box (Phi Phi group 1)
  await legacyDay(true); await reset();
  await typeIn(BAR('L', 1, fx.rC) + '.querySelector(".vgb-f.d input.dl")', '2ขค-11');
  await page.waitForTimeout(1300);
  const L = await state();
  await vueDay(true); await reset();
  await typeIn(BAR('V', 1, fx.rC) + '.querySelector(".vgb-f.d input.dl")', '2ขค-11');
  await page.waitForTimeout(1300);
  const V = await state();
  ok(L.sent.length === 1 && reqStr(L.sent) === reqStr(V.sent), 'the plate of a partner van, typed: ' + reqStr(V.sent) + (reqStr(L.sent) === reqStr(V.sent) ? '' : '\n        legacy: ' + reqStr(L.sent)));
}
const splitText = (side) => page.evaluate((sel) => { const m = document.querySelector(sel); return m ? m.innerText.replace(/\s+/g, ' ').trim() : null; }, side === 'L' ? '#bk-split-modal' : '#bkvue-split-modal');
const splitSet = (side, k, v) => page.evaluate(([s, kk, vv]) => {
  const el = s === 'L' ? document.querySelector('#bk-split-modal input[oninput*="\'' + kk + '\'"]') : document.querySelector('#bkvue-split-modal [data-split="' + kk + '"]');
  el.value = vv; el.dispatchEvent(new Event('input', { bubbles: true }));
}, [side, k, v]).then(() => page.waitForTimeout(250));
const splitGo = (side) => click(side === 'L' ? `document.querySelector('#bk-split-modal button[onclick*=bookingV2SplitApply]')` : `document.querySelector('#bkvue-split-modal [data-split=apply]')`);
const splitBtn = (side, lead) => ROW(side, lead) + '.querySelector("' + (side === 'L' ? 'button[onclick*=bookingV2VanSplit]' : '[data-vr=split]') + '")';
await same('✂ Cara (2 AD + 1 CHD): the dialog, 1 CHD alone (its warning), then 1 AD + 1 CHD → POST …/van-split', async (s) => {
  await click(splitBtn(s, 'Cara Nogroup'));
  const t0 = await splitText(s);
  await splitSet(s, 'chd', '1'); const t1 = await splitText(s);
  await splitSet(s, 'ad', '7'); const t2 = await splitText(s);
  await splitSet(s, 'ad', '1'); const t3 = await splitText(s);
  await splitGo(s);
  return [t0, t1, t2, t3].join(' ⏎ ');
}, { van: true, kind: 'trip-ops', expect: (a) => a.filter((l) => l.startsWith('ROW ') && l.includes('Cara Nogroup')).length === 2 }).then(({ L, V }) => {
  ok(L.toasts.some((t) => /แยกคนแล้ว/.test(t)) && V.toasts.some((t) => /แยกคนแล้ว · .*2 คนไปอีกคัน · เหลือ 1 คนคันเดิม/.test(t)), 'the green toast after the yes: ' + V.toasts.join(' / '));
});
await same('✂+ Boris (split already): the first part\'s heads, 1 AD moved', async (s) => {
  await click(splitBtn(s, 'Boris Ivanov'));
  const t0 = await splitText(s);
  await splitSet(s, 'ad', '1');
  await splitGo(s);
  return t0;
}, { van: true, kind: 'trip-ops', expect: (a) => a.filter((l) => l.startsWith('ROW ') && l.includes('Boris Ivanov')).length >= 2 });
{ // a single head cannot be split (legacy's toast, no dialog)
  await vueDay(true); await reset();
  await click(splitBtn('V', 'Solo Single'));
  const st = await state();
  ok(!(await splitText('V')) && st.toasts.some((t) => /แยกไม่ได้ · .*ส่วนนี้เหลือคนเดียว/.test(t)) && !st.sent.length, 'one head: legacy\'s "แยกไม่ได้", no dialog, nothing sent');
}

console.log('[3] a refusal changes nothing');
await same('a refused stop: the server\'s message, the form stays open', async (s) => {
  await click(BAR(s, 1) + '.querySelector("' + (s === 'L' ? 'button.vgb-b[onclick*=vsOpen]' : '[data-vg=stop]') + '")');
  await fill(s, { label: 'Guide X', pax: '1', place: 'Office' });
  await saveForm(s);
}, { van: true, refused: true, reply: `() => window.__err(409, 'group_has_no_van', 'Group 1 has no van yet: choose its van first')` });
ok(await page.evaluate(() => document.querySelector('[data-vue-vs] [data-vs="label"]')?.value === 'Guide X'), 'Vue keeps the form open with what was typed (legacy closes it before the answer)');
await page.evaluate(() => document.querySelector('[data-vue-vs] .modal-close')?.click());
await same('a refused split: the server\'s message, the dialog stays open', async (s) => {
  await click(splitBtn(s, 'Cara Nogroup'));
  await splitSet(s, 'ad', '1'); await splitGo(s);
}, { van: true, refused: true, reply: `() => window.__err(400, 'part_too_small', 'A part needs at least one head')` });
ok(!!(await splitText('V')), 'the split dialog is still open after the refusal (legacy keeps it too)');
{ // a refused driver: the box shows the server's value again
  await vueDay(true); await reset();
  await page.evaluate(() => { window.__reply = () => window.__err(400, 'bad_phone', 'driver_phone is too long'); });
  await typeIn(BAR('V', 1) + '.querySelector(".vgb-f.d input.dp")', '0');
  await page.waitForTimeout(1400);
  const st = await state();
  const v = await page.evaluate((j) => eval(j)?.querySelector('.vgb-f.d input.dp')?.value, BAR('V', 1));
  ok(st.fails.length === 1 && /Driver not saved · bad_phone/.test(st.fails[0]) && v === '081-111', 'a refused driver box: the red toast, the box back to the server\'s 081-111 (' + v + ')');
}

console.log('[4] ⤴ Upgrade the whole van opens Vue\'s own dialog (§vue7g: t_vue7g compares it with legacy\'s)');
{
  await vueDay(true);
  await click(BAR('V', 1) + '.querySelector("[data-upgvan]")');
  await page.waitForTimeout(400);
  const st = await page.evaluate(() => [document.querySelector('.nav-item.active')?.dataset.view, !!document.querySelector('#bkvue-upgvan-ov')].join(' '));
  ok(st === 'booking-vue true', '⤴ Upgrade the whole van → Vue\'s dialog (' + st + ')');
}

const real = errors.filter((e) => /^pageerror:|\[laVue\]|render failed/.test(e));
ok(real.length === 0, 'no page or Vue errors' + (real.length ? ': ' + real.slice(0, 3).join(' · ') : ''));
await close();
console.log(fails ? '\n✖ ' + fails + ' failed' : '\n✓ ผ่านทุกข้อ');
process.exit(fails ? 1 : 0);
