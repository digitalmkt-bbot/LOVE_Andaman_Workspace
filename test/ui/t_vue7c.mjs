// t_vue7c · Booking › By trip · date in Vue (§vue7c): Van mode and its writes against legacy's, on the SAME fake server
//   npm run build:vue && node test/ui/t_vue7c.mjs
// Two days of bookings with van groups (their van parts on the bookings, the same groups in GET /operations/van-groups/day), the van
// board's pools (GET /operations/van-board) and the month matrix's day cells (GET /operations/van-days) for the seed's vans. laOps.call /
// post / patch / del / fail / toast / wrote are replaced by a recorder that answers what the step wants (a yes, a 409 with a code).
// [1] Van mode drawn row by row like legacy's (group bars with their selects, the ✓ กลุ่ม column, time boxes), the mode cards and the
// VANS card, on two days. [2] each write made real: legacy's question and request, then Vue's, compared (method / path / headers /
// body), then Vue reads the day again after a yes. [3] a refusal changes nothing; stale_version on the drag order reads again.
// [4] what stays legacy's opens legacy By trip on that day (✂ split, + จุดแวะ and the driver are Vue's since §vue7f: t_vue7f).
// §afterSave · the fake server applies each yes to its data as operation-backend does (test/ui/lib/fakeOpsApply.mjs §vans: van groups,
// their members, van / time / return van, pickup order, the day order, clear, trip-ops, unsplit); after it, legacy's redrawn day and Vue's
// are compared row by row (the cards, the VANS card, every group bar and row). Legacy's van-group adapter does not call laOps.wrote: its
// cards are drawn again from the change feed's echo of the save, which settle({ echo: true }) gives.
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
  const D1 = day(5), D2 = day(6);
  const fam = (rid) => (typeof bookingV2RouteFamily === 'function' && bookingV2RouteFamily(rid)) || null;
  const isLand = (r) => typeof laIsLandRoute === 'function' && laIsLandRoute(r);
  const byName = (re) => ROUTES.find((r) => re.test(r.name) && !isLand(r.id));
  const rA = byName(/Similan Islands by Speedboat/), rB = byName(/Similan Islands - PG/), rC = byName(/Phi Phi Bamboo by Speedboat/);
  const boat = (id) => BOATS.find((b) => b.id === id);
  const [bA1, bA2, bB, bC] = ['b1', 'b2', 'b8', 'b11'].map(boat);
  const ags = SB_AGENTS.filter((a) => a && a.id && a.name).slice(0, 4);
  const areas = (typeof SB_PICKUP_AREAS !== 'undefined' ? SB_PICKUP_AREAS : []).filter((a) => a && a.id && a.name);
  const areaPK = areas.find((a) => a.zone === 'PK') || areas[0], areaKL = areas.find((a) => a.zone === 'KL') || areas[1] || areas[0];
  // the seed's vans (legacy names them from SB_VEHICLES; Vue from GET /operations/vans, answered from the same list)
  const VEH = SB_VEHICLES.filter((v) => v && v.active !== false);
  const V1 = 'veh01', V2 = 'veh02', V3 = 'veh03';
  const vans = VEH.map((v) => ({ id: v.id, name: v.name, plate: v.plate || null, capacity: +v.capacity || 0, ownership: v.ownership || 'own', driver: null, driver_phone: null, active: true }));
  const grp = (rid, date, n, van, ret) => ({ id: 'vg' + n + '-' + rid + '-' + date, number: n, van_id: van || null, return_van_id: ret || null });
  const main = (p, g, seq) => ({ idx: 0, source: 'main', ...p, sequence: seq || 0, group: g || null, return_van_id: (g && g.return_van_id) || null });
  let seq = 0;
  const bk = (o) => {
    seq++;
    const id = 'srv-' + seq, ext = 'BK-T7C' + String(100 + seq);
    return Object.assign({ id, external_id: ext, code: ext, status: 'confirmed', version: 3, agent_id: ags[seq % ags.length].id, voucher_ref: 'VC7' + seq,
      lead_pax: 'Guest ' + seq, hotel_name: 'Hotel ' + seq, room_number: '', pickup_area_id: areaPK && areaPK.id, pickup_area: areaPK && areaPK.name, pickup_zone: 'PK',
      pickup_self: false, total: 1500 * seq, passengers: [], add_ons: [], payment_state: 'none', guide_english: false, trips: [] }, o);
  };
  const trip = (rid, date, pax, ops, x) => Object.assign({ id: 't' + (seq + 1) + rid + date, route_id: rid, service_date: date, booking_mode: 'seat', pax, pax_total: Object.values(pax).reduce((a, b) => a + b, 0),
    zone: 'PK', pickup_text: '07:15-07:30', subtotal: 0, operations: Object.assign({ boat_id: null, boat_splits: [], van_parts: [], van_parts_version: 4 }, ops) }, x || {});
  const gA1 = grp(rA.id, D1, 1, V1), gA2 = grp(rA.id, D1, 2, null), gC1 = grp(rC.id, D1, 1, V1, V2), gA1b = grp(rA.id, D2, 1, V1);
  const B = [];
  // D1 · Similan by Speedboat · group 1 on Van 1 (Anna 1st, Boris's main part 2nd), group 2 with no van yet (Boris's second pickup), Cara in no group
  B.push(bk({ lead_pax: 'Anna Smith', room_number: '101', drop: { separate: true, name: 'Airport', self_return: false },
    trips: [trip(rA.id, D1, { ad_fr: 2, chd_fr: 1 }, { boat_id: 'b1', pickup_final_text: '07:20', van_parts: [main({ ad: 2, chd: 1 }, gA1, 1)] })] }));
  B.push(bk({ lead_pax: 'Boris Ivanov', passengers: [{ name: 'Olga' }, { name: 'Ivan' }, { name: 'Pavel' }],
    trips: [trip(rA.id, D1, { ad_fr: 4 }, { boat_id: 'b1', van_parts: [main({ ad: 2 }, gA1, 2),
      { idx: 1, source: 'alt_pickup', ad: 2, sequence: 1, group: gA2, return_van_id: null, alt: { alt_who: 'Olga', pick_area_id: areaKL && areaKL.id, pick_hotel: 'Seaview KL', pick_zone: 'KL', pick_time: '06:40', pick_time_end: null, pick_at_pier: false } }] })] }));
  B.push(bk({ lead_pax: 'Chen Wei', pickup_self: true, hotel_name: '', pickup_zone: 'NoTransfer', pickup_area_id: null, pickup_area: '',
    trips: [trip(rA.id, D1, { ad_th: 2 }, { boat_id: 'b2' }, { zone: 'NoTransfer', pickup_text: '' })] }));
  B.push(bk({ lead_pax: 'Cara Nogroup', trips: [trip(rA.id, D1, { ad_fr: 2 }, { boat_id: 'b2' })] }));
  B.push(bk({ lead_pax: 'Dora Cancel', status: 'cancelled', cancellation: { charge_type: 'none', note: 'Guest sick' }, cancellation_reason: 'Guest sick', trips: [trip(rA.id, D1, { ad_fr: 3 }, {})] }));
  // D1 · Similan PG · a charter on its own boat · Phi Phi · a van with a return van, and one waiting for approval
  B.push(bk({ lead_pax: 'Eva Charter', voucher_ref: 'CH-55', trips: [trip(rB.id, D1, { ad_fr: 10 }, { boat_id: 'b8' }, { booking_mode: 'charter', charter_boat_id: 'b8' })] }));
  B.push(bk({ lead_pax: 'Frank Foc', room_number: '7B', trips: [trip(rC.id, D1, { ad_fr: 2, foc: 1 }, { boat_id: 'b11', van_parts: [main({ ad: 2, foc: 1 }, gC1, 1)] })] }));
  B.push(bk({ lead_pax: 'Gina Wait', status: 'pending_approval', approvals: [{ kind: 'approval', status: 'pending', over_capacity: true, over_total: 2, days: [{ route_id: rC.id, service_date: D1, need: 2, over_by: 2 }] }], trips: [trip(rC.id, D1, { ad_fr: 2 }, {})] }));
  // D2 · Similan: Ida on Van 1, Jin with no group (its own time window), Kai with no van part; Phi Phi: Hugo with no van
  B.push(bk({ lead_pax: 'Hugo Nobody', hotel_name: '', trips: [trip(rC.id, D2, { ad_fr: 3 }, {})] }));
  B.push(bk({ lead_pax: 'Ida Boat', trips: [trip(rA.id, D2, { ad_fr: 2 }, { boat_id: 'b2', van_parts: [main({ ad: 2 }, gA1b, 1)] })] }));
  B.push(bk({ lead_pax: 'Jin Novan', room_number: '12', trips: [trip(rA.id, D2, { ad_fr: 1, chd_fr: 1 }, { boat_id: 'b2', van_parts: [main({ ad: 1, chd: 1 }, null, 0)] }, { pickup_text: '07:30-07:45' })] }));
  B.push(bk({ lead_pax: 'Kai Three', trips: [trip(rA.id, D2, { ad_fr: 3 }, { boat_id: 'b2' })] }));
  // D2 · Similan: ticked "มาเอง" on a pickup zone (comes to the pier, the van takes them back)
  B.push(bk({ lead_pax: 'Sam Self', pickup_self: true, hotel_name: 'Sea Inn', trips: [trip(rA.id, D2, { ad_fr: 2 }, { boat_id: 'b2' })] }));
  const H = (ad, chd, inf, foc) => ({ ad, chd, inf, foc, total: ad + chd + inf + foc });
  const row = (b, rid, date) => { const t = b.trips.find((x) => x.route_id === rid && x.service_date === date); const p = t.pax; const ad = (p.ad_fr || 0) + (p.ad_th || 0), chd = p.chd_fr || 0, foc = p.foc || 0;
    return { booking_id: b.id, code: b.code, lead_pax: b.lead_pax, trip_id: t.id, booking_mode: t.booking_mode, pax: H(ad, chd, 0, foc), lt_join_pax: 0, lt_charter_boats: 0, transfer_pax: 0, other_trips: [], other_trips_pick: null, amount: +b.total, pickup_time: null, pickup_time_end: null, pickup_at_pier: false, pickup_text: t.pickup_text, vehicle_line: '', special_request: '', payment_status: '' }; };
  const zeroPrep = { languages: {}, veg: 0, vegan: 0, halal: 0, allergy: 0, large_luggage: 0, longtail_join: 0, longtail_charter: 0, transfer_pax: 0 };
  const lost0 = { ...H(0, 0, 0, 0), bookings: 0, booked: 0 };
  const route = (r, o) => Object.assign({ route_id: r.id, route_name: r.name, family_id: (fam(r.id) || {}).id || null, pier: r.pier, departs: (r.times || [])[0] || null, bookings: 0, pax: H(0, 0, 0, 0), seat_pax: 0, charter_pax: 0,
    pending_approval: { bookings: 0, pax: 0 }, prep: zeroPrep, rows: [], unassigned: { boat: { bookings: 0, pax: 0 }, van: { bookings: 0, pax: 0 } }, boats: [], cancelled: null, cancelled_trip: { bookings: 0, pax: H(0, 0, 0, 0), pending: 0 }, checkin_lost: lost0 }, o);
  const boatRow = (b, pax, bd, o) => Object.assign({ boat_id: b.id, boat_name: b.name, pax, pax_by_type: bd, capacity: +b.cap, over: false, over_by: 0, ovn_hold: null, charter: false }, o || {});
  const byTrip = {
    [D1]: { date: D1, land: false, day: { bookings: 6, pax: H(22, 1, 0, 1), pending_approval: { bookings: 1, pax: 2 } },
      routes: [
        route(rA, { bookings: 4, pax: H(10, 1, 0, 0), seat_pax: 11, rows: [row(B[0], rA.id, D1), row(B[1], rA.id, D1), row(B[2], rA.id, D1), row(B[3], rA.id, D1)],
          boats: [boatRow(bA1, 7, { ad: 6, chd: 1, inf: 0, foc: 0 }), boatRow(bA2, 4, { ad: 4, chd: 0, inf: 0, foc: 0 })] }),
        route(rB, { bookings: 1, pax: H(10, 0, 0, 0), charter_pax: 10, rows: [row(B[5], rB.id, D1)], boats: [boatRow(bB, 10, { ad: 10, chd: 0, inf: 0, foc: 0 }, { charter: true })] }),
        route(rC, { bookings: 1, pax: H(2, 0, 0, 1), seat_pax: 3, pending_approval: { bookings: 1, pax: 2 }, rows: [row(B[6], rC.id, D1)], boats: [boatRow(bC, 3, { ad: 2, chd: 0, inf: 0, foc: 1 })] }),
      ],
      warnings: { boat: { bookings: 0, pax: 0, by_route: [] }, van: { bookings: 1, pax: 2, by_route: [{ route_id: rA.id, pax: 2 }] }, reconfirm: { bookings: 0, pax: 0, by_route: [] } },
      ovn_holds: [], cancelled_trip: { bookings: 0, pax: 0, pending: 0, by_route: [] } },
    [D2]: { date: D2, land: false, day: { bookings: 4, pax: H(9, 1, 0, 0), pending_approval: { bookings: 0, pax: 0 } },
      routes: [
        route(rA, { bookings: 4, pax: H(8, 1, 0, 0), seat_pax: 9, rows: [row(B[9], rA.id, D2), row(B[10], rA.id, D2), row(B[11], rA.id, D2), row(B[12], rA.id, D2)], boats: [boatRow(bA2, 9, { ad: 8, chd: 1, inf: 0, foc: 0 })] }),
        route(rC, { bookings: 1, pax: H(3, 0, 0, 0), seat_pax: 3, rows: [row(B[8], rC.id, D2)], unassigned: { boat: { bookings: 1, pax: 3 }, van: { bookings: 1, pax: 3 } } }),
      ],
      warnings: { boat: { bookings: 1, pax: 3, by_route: [{ route_id: rC.id, pax: 3 }] }, van: { bookings: 3, pax: 8, by_route: [{ route_id: rC.id, pax: 3 }, { route_id: rA.id, pax: 5 }] }, reconfirm: { bookings: 0, pax: 0, by_route: [] } },
      ovn_holds: [], cancelled_trip: { bookings: 0, pax: 0, pending: 0, by_route: [] } },
  };
  const DEP = { [D1]: [[rA, bA1], [rA, bA2], [rB, bB, true], [rC, bC]], [D2]: [[rA, bA2]] };
  const booked = { [D1]: { [rA.id]: 11, [rB.id]: 10, [rC.id]: 3 }, [D2]: { [rA.id]: 7, [rC.id]: 3 } };
  const avail = [];
  Object.keys(DEP).forEach((d) => {
    const byR = {};
    DEP[d].forEach(([r, b, ch]) => { (byR[r.id] = byR[r.id] || []).push({ boat_id: b.id, capacity: +b.cap, license_pax: b.licensePax || +b.cap, chartered: !!ch }); });
    Object.keys(booked[d]).forEach((rid) => { if (!byR[rid]) byR[rid] = []; });
    Object.keys(byR).forEach((rid) => {
      const deps = byR[rid], cap = deps.filter((x) => !x.chartered).reduce((s, x) => s + x.capacity, 0), bkd = (booked[d] || {})[rid] || 0;
      avail.push({ route_id: rid, service_date: d, open: true, deployed_capacity: deps.reduce((s, x) => s + x.capacity, 0), booked_pax: bkd, charter_pax: 0, locked_pax: 0, available_seats: deps.length ? cap - (rid === rB.id ? 0 : bkd) : 0, unlimited: false, deployments: deps });
    });
  });
  // the van board: each route's pools (the month plan's vans for the route; the zone's vans for the way back) and the return alert
  const zoneVans = (z) => VEH.filter((v) => (v.zoneBase || 'PK') === z).map((v) => v.id);
  const pool = (out) => ({ outbound: out, return_by_zone: { PK: zoneVans('PK'), KL: zoneVans('KL') } });
  const board = {
    [D1]: { date: D1, routes: [{ route_id: rA.id, pool: pool([V1, V2]), unassigned: { bookings: 1, pax: 2 }, return_unarranged: [{ booking_id: B[0].id, pax: 3 }] }, { route_id: rC.id, pool: pool([V1, V3]), return_unarranged: [] }] },
    [D2]: { date: D2, routes: [{ route_id: rA.id, pool: pool([V1, V2]), return_unarranged: [] }, { route_id: rC.id, pool: pool([V3]), return_unarranged: [] }] },
  };
  // the day's van groups, built from the bookings' van parts (GET /operations/van-groups/day · what ops/34 applies onto legacy's bookings)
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
    groups.forEach((g) => g.members.sort((a, b) => (a.sequence || 99) - (b.sequence || 99)));
    const rids = [...new Set(ROUTES.map((r) => r.id).concat(groups.map((g) => g.route_id)))];
    return { service_date: date, routes: rids.map((rid) => ({ route_id: rid, groups: groups.filter((g) => g.route_id === rid).sort((a, b) => a.number - b.number), order_versions: groups.some((g) => g.route_id === rid) ? { PK: 11 } : {} })) };
  };
  Object.keys(TRIPS).forEach((k) => { delete TRIPS[k]; });
  Object.keys(DEP).forEach((d) => { TRIPS[d] = {}; DEP[d].forEach(([r, b, ch]) => { TRIPS[d][b.id] = ch ? { route: r.id, type: 'charter', booked: 0, charterBookingId: B[5].external_id } : { route: r.id, type: 'normal', booked: 0 }; }); });
  if (typeof BOAT_CAP_OVR !== 'undefined') Object.keys(BOAT_CAP_OVR).forEach((k) => { delete BOAT_CAP_OVR[k]; });
  SB_BOOKINGS.length = 0;
  if (typeof SB_SEAT_LOCKS !== 'undefined') SB_SEAT_LOCKS.length = 0;
  if (typeof VAN_STOPS !== 'undefined') Object.keys(VAN_STOPS).forEach((k) => { delete VAN_STOPS[k]; });
  const names = {
    routes: ROUTES.map((r) => ({ id: r.id, name: r.name, kind: isLand(r.id) ? 'land' : 'marine', pier: r.pier || null, family_id: (fam(r.id) || {}).id || null, sort: r.sort ?? null, times: r.times || [],
      days: [D1, D2].map((d) => ({ date: d, open: typeof bookingV2IsRouteOpenOn === 'function' ? !!bookingV2IsRouteOpenOn(r.id, d) : true })) })),
    families: (window._BKV2_FAMILIES || []).map((f, i) => ({ id: f.id, name: f.name, color: f.color, sort: i })),
    agents: SB_AGENTS.map((a) => ({ id: a.id, name: a.name, code: a.code, pay_type: a.payType || null, color: typeof bookingV2AgentColor === 'function' ? bookingV2AgentColor(a.id) : null })),
    boats: BOATS.map((b) => ({ id: b.id, name: b.name, capacity: b.cap, pier: b.pier || null })),
    areas: areas.map((a) => ({ id: a.id, name: a.name, zone: a.zone || null, active: true })),
  };
  window.__log = [];
  const inRange = (d, q) => (!q.from || d >= q.from) && (!q.to || d <= q.to);
  const each = (from, to) => { const out = []; const d = new Date(from + 'T00:00:00'); for (let i = 0; i < 70; i++) { const s = ymd(d); if (s > to) break; out.push(s); d.setDate(d.getDate() + 1); } return out; };
  const answer = (p, q) => {
    q = q || {};
    if (p === '/operations/by-trip') return q.land === 'true' ? { ...byTrip[q.date], routes: [], day: { bookings: 0, pax: H(0, 0, 0, 0), pending_approval: { bookings: 0, pax: 0 } } } : (byTrip[q.date] || null);
    if (p === '/v1/bookings' && q.from) return { bookings: B.filter((b) => b.trips.some((t) => inRange(t.service_date, q))), next_cursor: null };
    if (/^\/v1\/bookings\/(srv-|BK-)[^/]*$/.test(p)) { const id = decodeURIComponent(p.slice(13)); return B.find((b) => b.id === id || b.external_id === id) || null; }
    if (/^\/v1\/bookings\/[^/]+\/history$/.test(p)) return { history: [] };
    if (p === '/operations/van-board') return board[q.date] || { routes: [] };
    if (p === '/operations/van-groups/day') return window.__fake.vanDay(q.service_date);
    if (p === '/operations/van-groups') { const d = window.__fake.vanDay(q.service_date); const r = d.routes.find((x) => x.route_id === q.route_id) || { groups: [], order_versions: {} }; return { service_date: q.service_date, route_id: q.route_id, groups: r.groups, order_versions: r.order_versions }; }
    if (p === '/operations/van-days') return { from: q.from, to: q.to, vans, days: each(q.from, q.to).flatMap((d) => VEH.map((v) => ({ van_id: v.id, service_date: d, route_ids: [], zone_on: v.zoneBase || 'PK', usable: true, status_on: null }))), status_ranges: [], zone_ranges: [] };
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
  window.LA_LEGACY_UNAVAILABLE = true;
  O.enabled = () => true; O.state.loaded = true;
  O.get = (p, q) => { window.__log.push('GET ' + p + (q && Object.keys(q).length ? ' ' + Object.keys(q).sort().join(',') : '')); const a = answer(p, q); return Promise.resolve(a ? JSON.parse(JSON.stringify(a)) : {}); };
  window.laOpsFetch = (url) => { const u = new URL(url, 'http://x'); const q = {}; u.searchParams.forEach((v, k) => { q[k] = v; }); window.__log.push('FETCH ' + u.pathname + ' ' + Object.keys(q).sort().join(',')); const a = answer(u.pathname, q);
    return Promise.resolve({ ok: !!a, status: a ? 200 : 404, json: () => Promise.resolve(a ? JSON.parse(JSON.stringify(a)) : {}), text: () => Promise.resolve(JSON.stringify(a || {})) }); };
  // §afterSave · the fake server applies each write to these fixtures (test/ui/lib/fakeOpsApply.mjs §vans); the van groups day is its answer
  void vanDay;
  window.__fake.use({ B, byTrip, avail, board, vanGroups: window.__fake.groupsOf(B) }, { row: (b, t) => row(b, t.route_id, t.service_date) });
  try { localStorage.setItem('la_bt_view', 'classic'); } catch (_) {}
  return { D1, D2, routes: [rA.id, rB.id, rC.id], rA: rA.id, rC: rC.id, rAname: rA.name, vans: VEH.map((v) => v.id + ':' + v.name).join(','), gA1: gA1.id, gA2: gA2.id };
});
console.log('days', fx.D1, fx.D2, '· routes', fx.routes.join(','), '· vans', fx.vans);

/* ── the write side of the fake server: every write is recorded; __reply decides the answer ── */
await page.evaluate(() => {
  const O = window.laOps;
  window.__sent = []; window.__fails = []; window.__toasts = []; window.__wrote = []; window.__reply = null;
  const answer = (m, p, b, h) => {
    window.__sent.push({ m, p, b: JSON.parse(JSON.stringify(b ?? null)), h: Object.assign({}, h || {}) });
    const r = window.__reply ? window.__reply(m, p, b) : {};
    if (r instanceof Error) return Promise.reject(r);
    const a = window.__fake.apply(m, p, b);           // §afterSave · the yes changes the server's data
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
  // legacy's app question sheet: record it and answer what the step wants (yes / no)
  window.__askAns = 'yes'; window.__asked = [];
  const ask = window.laAskSheet;
  window.laAskSheet = function (o) { window.__asked.push((o.title || '') + ' ⏎ ' + String(o.body || '').replace(/\n/g, '⏎') + ' [' + [o.noLabel, o.okLabel, o.cancelLabel].join(' | ') + ']');
    if (window.__askAns === 'yes') return o.onYes && o.onYes(); if (window.__askAns === 'no') return o.onNo && o.onNo(); return ask && null; };
});
const dialogs = [];
let accept = true;
page.removeAllListeners('dialog');
page.on('dialog', (d) => { dialogs.push(d.type() + ': ' + d.message()); void (accept || d.type() === 'alert' ? d.accept() : d.dismiss()); });
const reset = () => page.evaluate(() => { window.__sent = []; window.__fails = []; window.__toasts = []; window.__wrote = []; window.__reply = null; window.__log = []; window.__asked = []; window.__askAns = 'yes'; }).then(() => { dialogs.length = 0; accept = true; });
const state = () => page.evaluate(() => ({ sent: window.__sent, fails: window.__fails, toasts: window.__toasts, wrote: window.__wrote, asked: window.__asked, reads: window.__log.filter((x) => /by-trip|van-groups\/day/.test(x)) }));
const reqStr = (a) => a.map((r) => r.m + ' ' + r.p + ' ' + (r.h['If-Match'] || '-') + ' ' + JSON.stringify(r.b)).join(' ‖ ');

async function legacyDay(d, route) {
  await forgetLegacy(page);           // §afterSave · the server's first data, legacy holding nothing of the last save
  await goView(page, 'booking', 400);
  await page.evaluate(([dd, rid, routes]) => {
    laBookingState({ tab: 'bytrip', date: dd, route: rid || null }); try { _bkV2T2Pier = 'all'; _bkV2T2Family = ''; _bkV2T2Q = ''; } catch (_) {}
    _bkV2.boatAssignMode = false; _bkV2.vanAssignMode = true; _bkV2.reconfirmMode = false; window._bkV2VanSel = {};
    // the groups as the server has them (legacy's writes may have changed its own copy): read every route again
    return Promise.all(routes.map((r) => window.laOps.vans.load(dd, r))).then(() => bookingV2Render());
  }, [d, route || '', fx.routes]);
  await page.waitForTimeout(1200);
  for (let i = 0; i < 3; i++) { await page.evaluate(() => bookingV2Render()); await page.waitForTimeout(500); }
}
async function vueDay(d, route) {
  await forgetLegacy(page);
  await goView(page, 'booking-vue', 400);
  await page.evaluate((dd) => window.laVue._test.byTrip(dd), d);
  await page.waitForFunction((dd) => !!document.querySelector('#bkvue-host .t2-shell') && document.querySelector('#bkvue-host .bt-dmo input')?.value === dd, d, { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(500);
  const on = await page.evaluate(() => document.querySelector('#bkvue-host .bt-mc[data-mode="van"]')?.classList.contains('on'));
  if (!on) { await page.evaluate(() => document.querySelector('#bkvue-host .bt-mc[data-mode="van"]').click()); await page.waitForTimeout(700); }
  else { await page.evaluate(() => { [...document.querySelectorAll('#bkvue-host [data-vr="tick"]')].forEach(() => {}); }); }
  if (route) { await page.evaluate((name) => [...document.querySelectorAll('#bkvue-host .bt-tgp')].find((v) => v.querySelector('.nm')?.textContent.trim() === name)?.click(), route); await page.waitForTimeout(500); }
  // no ticks carried over from a step before
  await page.evaluate(() => [...document.querySelectorAll('#bkvue-host .bt-vans button')].find((b) => b.textContent.trim() === 'ล้าง' && !b.dataset.vc)?.click());
  await page.waitForTimeout(300);
}
/** the text of a part of the page as tokens: leaf texts, a select as {chosen|option;option…(x = disabled)}, an input as [value|placeholder] ·
    the driver's field is legacy's (its per-day override) and left out on both sides; ↗ (opens legacy) is dropped */
const TOK = `(el) => {
  const out = [];
  const walk = (n) => {
    if (n.nodeType === 3) { const t = n.textContent.replace(/\\s+/g, ' ').trim(); if (t) out.push(t); return; }
    if (n.nodeType !== 1) return;
    const cs = getComputedStyle(n); if (cs.display === 'none' || cs.visibility === 'hidden') return;
    if (n.matches('.vgb-f.d, .grp-grab')) return;
    if (n.tagName === 'SELECT') { out.push('{' + (n.selectedOptions[0] ? n.selectedOptions[0].textContent.trim() : '') + '|' + [...n.options].map((o) => o.textContent.trim() + (o.disabled ? '(x)' : '')).join(';') + '}'); return; }
    if (n.tagName === 'INPUT') { out.push('[' + n.value + '|' + (n.placeholder || '') + ']'); return; }
    n.childNodes.forEach(walk);
  };
  walk(el);
  return out.join(' ').replace(/ ?↗/g, '').replace(/\\s+/g, ' ').trim();
}`;
/** every table row of a host, token for token (legacy's and Vue's) */
const tables = (host) => page.evaluate(([h, tok]) => {
  const T = eval(tok);
  const R = document.querySelector(h);
  return [...R.querySelectorAll('.t2-trip')].map((tp) => [...tp.querySelectorAll('thead th, tbody > tr')].map((tr) => {
    if (tr.tagName === 'TH') return 'TH ' + T(tr);
    if (tr.classList.contains('t2-paxrow')) return '';
    if (tr.classList.contains('t2-pnrow')) return 'PEND ' + T(tr.children[2]);
    if (tr.classList.contains('vgb')) return 'VGB ' + T(tr);
    // a booking row: the customer cell is its lead's name (the passenger toggle is t_vue7a's); the special request is 7a's
    if (tr.classList.contains('t2-row')) return 'ROW ' + [...tr.children].map((c, i) => (i === 2 ? T(c.querySelector('.t2-lead') || c) : T(c))).filter((x, i) => i !== 13).join(' | ');
    const s = T(tr); return s ? 'TR ' + s : '';
  }).filter(Boolean));
}, [host, TOK]);
const cardTok = (host) => page.evaluate(([h, tok]) => { const T = eval(tok); const c = document.querySelector(h + ' .bt-vans'); return c ? T(c) : null; }, [host, TOK]);
const modes = (host) => page.evaluate((h) => [...document.querySelectorAll(h + ' .bt-mc')].map((b) => b.className.replace(/\s+/g, ' ') + ' ' + b.innerText.replace(/\s+/g, ' ').trim()), host);
const cmp = (label, L, V) => {
  const a = JSON.stringify(L), b = JSON.stringify(V);
  if (a === b) { ok(true, label); return; }
  const la = Array.isArray(L) ? L : [L], vb = Array.isArray(V) ? V : [V];
  let shown = 0;
  for (let i = 0; i < Math.max(la.length, vb.length) && shown < 6; i++) if (JSON.stringify(la[i]) !== JSON.stringify(vb[i])) { console.log('      [' + i + ']\n        legacy: ' + String(JSON.stringify(la[i])).slice(0, 700) + '\n        vue:    ' + String(JSON.stringify(vb[i])).slice(0, 700)); shown++; }
  ok(false, label);
};
const LROW = (lead) => `[...document.querySelectorAll('#bkv2-host tr.t2-row')].find((t) => t.innerText.includes(${JSON.stringify(lead)}))`;
const VROW = (lead) => `[...document.querySelectorAll('#bkvue-host tr.t2-row')].find((t) => t.innerText.includes(${JSON.stringify(lead)}))`;
const LBAR = (g, rid) => `document.querySelector('#bkv2-host .t2-trip[data-rid="${rid || fx.rA}"] tr.vgb[data-grp="${g}"]') || [...document.querySelectorAll('#bkv2-host tr.vgb[data-grp="${g}"]')].find((t) => (t.getAttribute('data-gk') || '').includes('${rid || fx.rA}'))`;
const VBAR = (g, rid) => `document.querySelector('#bkvue-host .t2-trip[data-rid="${rid || fx.rA}"] tr.vgb[data-grp="${g}"]')`;
const click = async (js) => { await page.evaluate((j) => { const el = eval(j); if (!el) throw new Error('not found: ' + j); el.click(); }, js); await page.waitForTimeout(450); };
const choose = async (js, value) => { await page.evaluate(([j, v]) => { const el = eval(j); if (!el) throw new Error('not found: ' + j); el.value = v; el.dispatchEvent(new Event('change', { bubbles: true })); }, [js, value]); await page.waitForTimeout(500); };
const typeIn = async (js, text) => {
  await page.evaluate((j) => { const el = eval(j); if (!el) throw new Error('not found: ' + j); el.focus(); el.select(); }, js);
  // the first key replaces the selected text (no empty box in between, which would clear the time)
  await page.keyboard.type(text, { delay: 30 }); await page.waitForTimeout(300);
  await page.evaluate((j) => { const el = eval(j); if (el) { el.dispatchEvent(new Event('change', { bubbles: true })); el.blur(); } }, js);
  await page.waitForTimeout(400);
};

/** one write: legacy's question + request, then Vue's, compared; Vue reads the day (and its van groups) again after a yes */
async function same(name, day, act, opt = {}) {
  await legacyDay(day, opt.route ? fx.rA : '');
  await reset(); accept = opt.accept !== false;
  if (opt.reply) await page.evaluate((r) => { window.__reply = eval(r); }, opt.reply);
  const after = !opt.refused && !opt.stale;
  const D0 = after ? await drawn('#bkv2-host') : null;
  await act('L');
  await page.waitForTimeout(700);
  const Ld = dialogs.slice(), Ls = (await state()).sent, La = (await state()).asked;
  // legacy reads its van groups again after a van save; the day's cards come back with the change feed's echo (settle's echo)
  const readL = after ? await settle(page, '#bkv2-host', { echo: true }) : false;
  const Da = after ? await drawn('#bkv2-host') : null;
  await vueDay(day, opt.route ? fx.rAname : '');
  await reset(); accept = opt.accept !== false;
  if (opt.reply) await page.evaluate((r) => { window.__reply = eval(r); }, opt.reply);
  await act('V');
  await page.waitForTimeout(1000);
  const Vd = dialogs.slice(), st = await state();
  await logSkipped(page, name);
  if (after && opt.legacyGap) {
    // a legacy gap (named in the report): legacy's redrawn day keeps what it held, so only Vue's day is checked against the server's answer
    await settle(page, '#bkvue-host');
    const Va = await drawn('#bkvue-host');
    console.log('      · §afterSave not compared line by line · legacy gap: ' + opt.legacyGap);
    if (opt.expect) ok(opt.expect(Va), name + ' · the save shows on Vue redrawn day');
  } else if (after) {
    const readV = await settle(page, '#bkvue-host');
    sameAfter(ok, name, { L0: D0, La: Da, Va: await drawn('#bkvue-host'), expect: opt.expect, readL, readV });
  }
  ok(Ld.join('|') === Vd.join('|') && La.join('|') === st.asked.join('|'), name + ' · the same questions: ' + (Vd.concat(st.asked).join(' / ').replace(/\n/g, '⏎') || '(none)') + (Ld.join('|') === Vd.join('|') && La.join('|') === st.asked.join('|') ? '' : '\n        legacy: ' + Ld.concat(La).join(' / ').replace(/\n/g, '⏎')));
  ok(Ls.length > 0 && reqStr(Ls) === reqStr(st.sent), name + ' · the same requests: ' + reqStr(st.sent) + (reqStr(Ls) === reqStr(st.sent) ? '' : '\n        legacy: ' + reqStr(Ls)));
  if (opt.refused) {
    ok(!st.wrote.length && !st.reads.length, name + ' · refused: nothing written, nothing read again');
  } else if (opt.stale) {
    ok(!st.wrote.length && st.reads.some((x) => /^GET \/operations\/van-groups\/day/.test(x)), name + ' · nothing written, the van groups read again');
  } else {
    const kind = opt.kind || 'van-group';
    ok(st.wrote.includes(kind) && st.reads.some((x) => /^GET \/operations\/by-trip/.test(x)) && st.reads.some((x) => /^GET \/operations\/van-groups\/day/.test(x)),
      name + ' · after the yes: wrote ' + kind + ' and Vue read the day and its van groups again (' + st.wrote.join(',') + ')');
    ok(!st.fails.length, name + ' · no refusal toast' + (st.fails.length ? ': ' + st.fails.join(' / ') : ''));
  }
  return st;
}
/** §afterSave · what a save can change on screen: the day's cards (t_vue7a's reading), the VANS card and every trip's rows (Van mode, token for token) */
const drawn = async (host) => (await dayCards(page, host)).concat(['VANS ' + (await cardTok(host))], ...(await tables(host)));
const rowHas = (lead, s) => (a) => a.some((l) => l.startsWith('ROW ') && l.includes(lead) && l.includes(s));
const has = (s) => (a) => a.some((l) => l.includes(s));
const L_or_V = (side, l, v) => (side === 'L' ? l : v);

console.log('[1] Van mode, legacy vs Vue, row by row');
for (const d of [fx.D1, fx.D2]) {
  await legacyDay(d);
  const L = await tables('#bkv2-host'), Lm = await modes('#bkv2-host'), Lc = await cardTok('#bkv2-host');
  await vueDay(d);
  const V = await tables('#bkvue-host'), Vm = await modes('#bkvue-host'), Vc = await cardTok('#bkvue-host');
  cmp(d + ' · the mode cards, Van on: ' + Vm.join(' / '), Lm, Vm);
  cmp(d + ' · the VANS card: ' + Vc, Lc, Vc);
  cmp(d + ' · trips: ' + V.length, L.length, V.length);
  for (let i = 0; i < Math.max(L.length, V.length); i++) cmp(d + ' · trip ' + (i + 1) + ' in Van mode (' + (V[i] || []).length + ' lines)', L[i], V[i]);
}
{ // the ticks and the grouping row of the VANS card
  await legacyDay(fx.D1);
  await click(LROW('Cara Nogroup') + '.querySelector("[onclick*=bookingV2VanSelToggle]")');
  await click(LROW('Anna Smith') + '.querySelector("[onclick*=bookingV2VanSelToggle]")');
  await page.waitForTimeout(600);
  const Lc = await cardTok('#bkv2-host'), Lr = (await tables('#bkv2-host'))[0];
  await vueDay(fx.D1);
  await click(VROW('Cara Nogroup') + '.querySelector("[data-vr=tick]")');
  await click(VROW('Anna Smith') + '.querySelector("[data-vr=tick]")');
  const Vc = await cardTok('#bkvue-host'), Vr = (await tables('#bkvue-host'))[0];
  cmp('two rows ticked · the VANS card\'s grouping row: ' + Vc, Lc, Vc);
  cmp('two rows ticked · the table', Lr, Vr);
}

console.log('[2] Van mode writes, legacy vs Vue');
const tick = (side, lead) => click(L_or_V(side, LROW(lead) + '.querySelector("[onclick*=bookingV2VanSelToggle]")', VROW(lead) + '.querySelector("[data-vr=tick]")'));
const cardBtn = (side, text) => click(`[...document.querySelectorAll('${side === 'L' ? '#bkv2-host' : '#bkvue-host'} .bt-vans button')].find((b) => b.textContent.replace(/\\s+/g, ' ').trim().endsWith(${JSON.stringify(text)}))`);
await same('จับเป็นกรุ๊ปใหม่ (Cara, then Anna)', fx.D1, async (s) => { await tick(s, 'Cara Nogroup'); await tick(s, 'Anna Smith'); await page.waitForTimeout(500); await cardBtn(s, 'จับเป็นกรุ๊ปใหม่'); });
await same('+ กรุ๊ป 1 (Cara joins group 1)', fx.D1, async (s) => { await tick(s, 'Cara Nogroup'); await page.waitForTimeout(500); await cardBtn(s, '+ กรุ๊ป 1'); });
await same('a split part ticked: its server idx', fx.D1, async (s) => {
  await page.evaluate(([side]) => { const host = side === 'L' ? '#bkv2-host' : '#bkvue-host';
    const rows = [...document.querySelectorAll(host + ' tr.t2-row')].filter((t) => t.innerText.includes('Olga') || t.innerText.includes('Seaview'));
    const el = rows[0] && rows[0].querySelector(side === 'L' ? '[onclick*=bookingV2VanSelToggle]' : '[data-vr=tick]'); if (!el) throw new Error('no split row'); el.click(); }, [s]);
  await page.waitForTimeout(600); await cardBtn(s, '+ กรุ๊ป 1');
});
await same('the van of group 2 (Van 2)', fx.D1, (s) => choose(L_or_V(s, LBAR(2), VBAR(2)) + '.querySelector(".vgb-f.v select")', 'veh02'));
await same('the van of group 1 taken off', fx.D1, (s) => choose(L_or_V(s, LBAR(1), VBAR(1)) + '.querySelector(".vgb-f.v select")', ''));
await same('the pickup time of group 1, typed key by key', fx.D1, (s) => typeIn(L_or_V(s, LBAR(1), VBAR(1)) + '.querySelector(".vgb-f.t input")', '07:45'));
await same('a window typed for group 2', fx.D1, (s) => typeIn(L_or_V(s, LBAR(2), VBAR(2)) + '.querySelector(".vgb-f.t input")', 'Before 08:30 at pier'), {
  legacyGap: "the server sets the window on group 2's alternate-pickup part (Olga, van-groups.ts setGroup), legacy keeps the part's old 06:40 on the bar and the row (it takes only the group's time as the booking's final pickup, 34-ops-vans memberPickup)",
  expect: (a) => a.some((l) => l.startsWith('VGB กรุ๊ป 2') && l.includes('[Before 08:30 at pier|')) && a.some((l) => l.includes('| Olga |') && l.includes('[Before 08:30 at pier|')) });
await same('the return van of group 1 (Minibus 1)', fx.D1, (s) => choose(L_or_V(s, LBAR(1), VBAR(1)) + '.querySelector(".vgb-f.r select")', 'veh03'));
await same('↻ back to time order (group 1 has a pickup order)', fx.D1, (s) => click(L_or_V(s, LBAR(1), VBAR(1)) + '.querySelector(".vgb-seg button:not(.up)")'));
await same('Save with Boris ticked: Boris first in group 1', fx.D1, async (s) => { await tick(s, 'Boris Ivanov'); await page.waitForTimeout(500); await click(L_or_V(s, LBAR(1), VBAR(1)) + '.querySelector(".vgb-sv")'); });
await same('the drag order: group 2 above group 1', fx.D1, async (s) => {
  const h = s === 'L' ? '#bkv2-host' : '#bkvue-host';
  await page.dragAndDrop(`${h} tr.vgb[data-grp="2"][data-gk*="::${fx.rA}::"] .grp-grab`, `${h} tr.vgb[data-grp="1"][data-gk*="::${fx.rA}::"] .vgb-g`);
  await page.waitForTimeout(400);
});
await same('a row\'s time box (Cara, typed)', fx.D1, (s) => typeIn(L_or_V(s, LROW('Cara Nogroup'), VROW('Cara Nogroup')) + '.querySelector("td.t2-tm input")', '08:10'), { kind: 'trip-ops' });
await same('a split part\'s own time box (Olga at Seaview KL)', fx.D1, (s) => typeIn(`[...document.querySelectorAll('${s === 'L' ? '#bkv2-host' : '#bkvue-host'} tr.t2-row')].find((t) => t.innerText.includes('Seaview'))` + '.querySelector("td.t2-tm input")', '06:50'), { kind: 'trip-ops' });
await same('a row\'s return van (Anna → Minibus 1): the parts read, then sent whole', fx.D1, (s) => choose(L_or_V(s, LROW('Anna Smith') + '.querySelector("select[onchange*=AssignVanReturn]")', VROW('Anna Smith') + '.querySelector("[data-vr=ret]")'), 'veh03'), { kind: 'trip-ops' });
await same('↩ กลับคันเดิม (Anna, dropped at the airport)', fx.D1, (s) => click(L_or_V(s, LROW('Anna Smith') + '.querySelector(".t2-rb[onclick*=SetReturnSameVan]")', VROW('Anna Smith') + '.querySelector("[data-vr=same]")')), { kind: 'trip-ops' });
await same('รวม (Boris back to one pickup)', fx.D1, (s) => click(L_or_V(s, LROW('Boris Ivanov') + '.querySelector("button[onclick*=bookingV2VanUnsplit]")', VROW('Boris Ivanov') + '.querySelector("[data-vr=unsplit]")')), { kind: 'trip-ops' });
await same('✕ disband group 2', fx.D1, (s) => click(L_or_V(s, LBAR(2), VBAR(2)) + '.querySelector(".vgb-x")'));
await same('ล้าง: the programme\'s vans (its question, then POST …/clear)', fx.D1, (s) => click(`document.querySelector('${s === 'L' ? '#bkv2-host' : '#bkvue-host'} .bt-vans .bt-ct button')`), { route: true });
{ // ล้าง · Cancel on the question sends nothing
  await vueDay(fx.D1, fx.rAname); await reset(); accept = false;
  await click(`document.querySelector('#bkvue-host .bt-vans .bt-ct button')`);
  ok(dialogs.length === 1 && !(await state()).sent.length, 'ล้าง · Cancel on the question sends nothing');
}
console.log('[2b] a booking ticked "มาเอง" grouped (§selfAsk: legacy\'s question, then self_arrive)');
for (const [ans, want] of [['yes', 'return_only'], ['no', 'clear']]) {
  await legacyDay(fx.D2); await reset();
  await page.evaluate((a) => { window.__askAns = a; }, ans);
  await tick('L', 'Sam Self'); await page.waitForTimeout(500); await cardBtn('L', 'จับเป็นกรุ๊ปใหม่'); await page.waitForTimeout(700);
  const L = await state();
  await vueDay(fx.D2); await reset();
  await page.evaluate((a) => { window.__askAns = a; }, ans);
  await tick('V', 'Sam Self'); await cardBtn('V', 'จับเป็นกรุ๊ปใหม่'); await page.waitForTimeout(900);
  const V = await state();
  ok(L.asked.length === 1 && L.asked.join() === V.asked.join(), 'the same question (' + ans + '): ' + V.asked.join(' / '));
  // legacy bug: after the answer legacy's own memberOf refuses a self-arrive booking, so its question never reaches the server
  ok(!L.sent.length && L.toasts.some((t) => /Self-arrive bookings cannot be grouped/.test(t)), 'legacy (bug) sends nothing after the answer: ' + L.toasts.join(' / '));
  ok(V.sent.length === 1 && V.sent[0].m === 'POST' && V.sent[0].p === '/operations/van-groups' && V.sent[0].b.self_arrive === want && V.sent[0].b.members.length === 1,
    'Vue sends the answer to the server: ' + reqStr(V.sent));
}
{ // Cancel on the question sends nothing
  await vueDay(fx.D2); await reset();
  await page.evaluate(() => { window.__askAns = 'cancel'; });
  await tick('V', 'Sam Self'); await cardBtn('V', 'จับเป็นกรุ๊ปใหม่'); await page.waitForTimeout(600);
  const V = await state();
  ok(V.asked.length === 1 && !V.sent.length, 'Cancel on the question sends nothing');
}

console.log('[3] a refusal changes nothing · stale_version on the order');
{
  await vueDay(fx.D1);
  const before = (await tables('#bkvue-host')).flat().join('\n');
  await reset();
  await page.evaluate(() => { window.__reply = () => window.__err(409, 'van_unusable', 'Van 2 is off the road that day'); });
  await choose(VBAR(2) + '.querySelector(".vgb-f.v select")', 'veh02');
  await page.waitForTimeout(800);
  const st = await state();
  ok(st.sent.length === 1 && st.fails.length === 1 && /Van not assigned · van_unusable/.test(st.fails[0]) && !st.wrote.length, 'the server\'s refusal is the red toast, nothing written: ' + st.fails.join(' / '));
  ok(before === (await tables('#bkvue-host')).flat().join('\n'), 'the table is as it was (the select shows the group\'s van again)');
  ok(!st.reads.length, 'nothing read again');
  await reset();
  await page.evaluate(() => { window.__reply = () => window.__err(409, 'cancelled', 'Booking BK-T7C104 is cancelled'); });
  await click(VROW('Cara Nogroup') + '.querySelector("[data-vr=tick]")'); await cardBtn('V', 'จับเป็นกรุ๊ปใหม่'); await page.waitForTimeout(700);
  const st2 = await state();
  ok(st2.fails.length === 1 && /Group not created · cancelled/.test(st2.fails[0]) && !st2.wrote.length && !st2.reads.length, 'a refused group: the toast, nothing written or read: ' + st2.fails.join(' / '));
  ok(await page.evaluate(() => /1 ราย/.test(document.querySelector('#bkvue-host .bt-vans [data-vc="grp"]')?.innerText || '')), 'the tick stays after a refusal (legacy keeps it too)');
}
await same('the drag order refused as stale: the server\'s message, the day read again', fx.D1, async (s) => {
  const h = s === 'L' ? '#bkv2-host' : '#bkvue-host';
  await page.dragAndDrop(`${h} tr.vgb[data-grp="2"][data-gk*="::${fx.rA}::"] .grp-grab`, `${h} tr.vgb[data-grp="1"][data-gk*="::${fx.rA}::"] .vgb-g`);
  await page.waitForTimeout(400);
}, { reply: `() => window.__err(409, 'stale_version', 'The van order of zone PK changed')`, stale: true }).then(async (st) => {
  ok(st.fails.some((f) => /^Group order not saved: it was changed by someone else, the saved order is shown/.test(f)), 'stale_version · legacy\'s words: ' + st.fails.join(' / '));
});

console.log('[4] ⤴ Upgrade the whole van opens Vue\'s own dialog (§vue7g: t_vue7g compares it with legacy\'s)');
{
  await vueDay(fx.D1);
  await click(VBAR(1) + '.querySelector("[data-upgvan]")');
  await page.waitForTimeout(400);
  const st = await page.evaluate(() => [document.querySelector('.nav-item.active')?.dataset.view, !!document.querySelector('#bkvue-upgvan-ov')].join(' '));
  ok(st === 'booking-vue true', '⤴ Upgrade the whole van → Vue\'s dialog (' + st + ')');
}
{ // outside Van mode the van controls enter Vue's Van mode (legacy: bookingV2ToggleVanMode), not legacy's page
  await vueDay(fx.D2);
  await page.evaluate(() => document.querySelector('#bkvue-host .bt-mc[data-mode="van"]').click()); await page.waitForTimeout(500);
  const off = await page.evaluate(() => !document.querySelector('#bkvue-host .bt-mc[data-mode="van"]').classList.contains('on'));
  await click(`document.querySelector('#bkvue-host .t2-unvan .pk')`);
  const on = await page.evaluate(() => [document.querySelector('.nav-item.active')?.dataset.view, document.querySelector('#bkvue-host .bt-mc[data-mode="van"]').classList.contains('on')].join(' '));
  ok(off && on === 'booking-vue true', 'a row\'s "+ เลือกรถ" enters Vue\'s Van mode: ' + on);
}

const real = errors.filter((e) => /^pageerror:|\[laVue\]|render failed/.test(e));
ok(real.length === 0, 'no page or Vue errors' + (real.length ? ': ' + real.slice(0, 3).join(' · ') : ''));
await close();
console.log(fails ? '\n✖ ' + fails + ' failed' : '\n✓ ผ่านทุกข้อ');
process.exit(fails ? 1 : 0);
