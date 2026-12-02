// t_vue7g · Booking › By trip · date in Vue (§vue7g): the last editors against legacy's, on the SAME fake server
//   npm run build:vue && node test/ui/t_vue7g.mjs
// One day, three programmes (Similan by Speedboat, Similan PG on another boat of the same pier, Phi Phi on another pier): bookings with van
// groups, one booking split across two boats, a van group that came with a whole-van upgrade (its trips carry operations.upgrade.van), a
// booking upgraded on its own; GET /v1/bookings/{id}/upgrade-targets, /pickup-area-plan and POST …/boat-split/fill answer as the server would.
// laOps.call / post / patch / del / bookingWrite / fail / toast / wrote are replaced by a recorder that answers what the step wants.
// [1] what the rows draw: the group bars' ⤴ / ↩ ยกเลิก Upgrade, the Zone cells that open the picker, Boat mode's ⤴ titles;
// [2] each editor, legacy's dialog text, questions and requests, then Vue's, compared (method / path / If-Match / body), and Vue reads the day
//     again after a yes: ⤴ Upgrade ทั้งคัน (its form, confirm view, POST /operations/van-groups/{id}/upgrade), its ↩ undo (the sheet, POST …/undo,
//     409 not_enough_seats → the blocked sheet), a row's pickup zone (the picker, the server's plan, PATCH /v1/bookings/{id}), ⇆ the boat split
//     (new and แก้การแยก, PATCH /operations/trip-ops/{trip} boat_splits; ⚡ the server's spread), ⤴ a row's route Upgrade (fill and promise,
//     POST /v1/bookings/{id}/upgrade) and its undo (POST …/upgrade/undo, the blocked sheet);
// [3] a refusal changes nothing (the dialog stays open with what was typed, nothing read again); [4] what stays legacy's opens legacy.
// §afterSave: the fake server applies each yes to its data (test/ui/lib/fakeOpsApply.mjs, as operation-backend does: the trip moved to the new
// programme with its van or without its boat, the sale added, the pickup area / times / zone, the splits); both sides start from the same data,
// and after the save legacy's redrawn day and Vue's are compared line by line (the day's cards and every trip's rows), and the change must show
// where the write puts it (the row on its new programme, the group under its new number, the boat cells, the zone).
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
  const rA = byName(/Similan Islands by Speedboat/), rB = byName(/Similan Islands - PG/), rC = byName(/Phi Phi Bamboo by Speedboat/);
  const boat = (id) => BOATS.find((b) => b.id === id);
  const [bA1, bA2, bB, bC] = ['b1', 'b2', 'b8', 'b11'].map(boat);
  const ags = SB_AGENTS.filter((a) => a && a.id && a.name).slice(0, 4);
  const areas = (typeof SB_PICKUP_AREAS !== 'undefined' ? SB_PICKUP_AREAS : []).filter((a) => a && a.id && a.name && a.active !== false);
  const areaPK = areas.find((a) => a.zone === 'PK') || areas[0], areaKL = areas.find((a) => a.zone === 'KL') || areas[1] || areas[0];
  const VEH = SB_VEHICLES.filter((v) => v && v.active !== false);
  const V1 = 'veh01', V2 = 'veh02', V3 = 'veh03';
  const vans = VEH.map((v) => ({ id: v.id, name: v.name, plate: v.plate || null, capacity: +v.capacity || 0, ownership: v.ownership || 'own', driver: null, driver_phone: null, active: true }));
  const grp = (rid, n, van) => ({ id: 'vg' + n + '-' + rid + '-' + D1, number: n, van_id: van || null, return_van_id: null });
  const main = (p, g, seq) => ({ idx: 0, source: 'main', ...p, sequence: seq || 0, group: g || null, return_van_id: null });
  let seq = 0;
  const bk = (o) => {
    seq++;
    const id = 'srv-' + seq, ext = 'BK-T7G' + String(100 + seq);
    return Object.assign({ id, external_id: ext, code: ext, status: 'confirmed', version: 3 + seq, agent_id: ags[seq % ags.length].id, voucher_ref: 'VG7' + seq,
      lead_pax: 'Guest ' + seq, hotel_name: 'Hotel ' + seq, room_number: '', pickup_area_id: areaPK && areaPK.id, pickup_area: areaPK && areaPK.name, pickup_zone: 'PK',
      pickup_self: false, total: 1500 * seq, passengers: [], add_ons: [], payment_state: 'none', guide_english: false, upgrades: [], trips: [] }, o);
  };
  const trip = (rid, pax, ops, x) => Object.assign({ id: 't' + (seq + 1) + rid + D1, route_id: rid, service_date: D1, booking_mode: 'seat', pax, pax_total: Object.values(pax).reduce((a, b) => a + b, 0),
    zone: 'PK', pickup_text: '07:15-07:30', subtotal: 0, operations: Object.assign({ boat_id: null, boat_splits: [], van_parts: [], van_parts_version: 4 }, ops) }, x || {});
  const gA1 = grp(rA.id, 1, V1), gA2 = grp(rA.id, 2, V2), gB1 = grp(rB.id, 1, V3);
  const vanUp = (charge, upId) => ({ from_route_id: rA.id, to_route_id: rB.id, to_date: D1, kind: 'fill', reason: 'Fewer speedboats', charge, upgrade_id: upId, at: '2026-01-01T00:00:00Z', by: 'ops',
    van: { key: 'uv_7g', group_id: gB1.id, from_number: 4, to_number: 1, van_id: V3, pickup_time: '07:20', group_pickup_time: null, pickup_changed: false } });
  const B = [];
  B.push(bk({ lead_pax: 'Anna Smith', trips: [trip(rA.id, { ad_fr: 2, chd_fr: 1 }, { boat_id: 'b1', van_parts: [main({ ad: 2, chd: 1 }, gA1, 1)] })] }));
  B.push(bk({ lead_pax: 'Cara Nogroup', room_number: '22', trips: [trip(rA.id, { ad_fr: 3 }, { boat_id: 'b2' })] }));
  B.push(bk({ lead_pax: 'Dana Van', trips: [trip(rA.id, { ad_fr: 2 }, { boat_id: 'b1', pickup_final_text: '07:20', van_parts: [main({ ad: 2 }, gA2, 1)] })] }));
  B.push(bk({ lead_pax: 'Eve Van', trips: [trip(rA.id, { ad_fr: 2, chd_fr: 1 }, { boat_id: 'b1', van_parts: [main({ ad: 2, chd: 1 }, gA2, 2)] })] }));
  B.push(bk({ lead_pax: 'Ivan Split', trips: [trip(rA.id, { ad_fr: 5, chd_fr: 1 }, { boat_id: 'b1', boat_splits: [{ boat_id: 'b1', ad: 3, chd: 1, inf: 0, foc: 0 }, { boat_id: 'b2', ad: 2, chd: 0, inf: 0, foc: 0 }] })] }));
  B.push(bk({ lead_pax: 'Fay Moved', upgrades: [{ id: 'up_f1', label: 'Upgrade > ' + rB.name, sell_price: 200, to_company: 200, commission: 0, collected: false }],
    trips: [trip(rB.id, { ad_fr: 2 }, { pickup_final_text: '07:20', van_parts: [main({ ad: 2 }, gB1, 1)], upgrade: vanUp(200, 'up_f1') })] }));
  B.push(bk({ lead_pax: 'Gus Moved', upgrades: [{ id: 'up_g1', label: 'Upgrade > ' + rB.name, sell_price: 200, to_company: 200, commission: 0, collected: true }],
    trips: [trip(rB.id, { ad_fr: 1 }, { van_parts: [main({ ad: 1 }, gB1, 2)], upgrade: vanUp(200, 'up_g1') })] }));
  B.push(bk({ lead_pax: 'Hana Upgraded', upgrades: [{ id: 'up_h', label: 'Upgrade > ' + rB.name, sell_price: 500, to_company: 500, commission: 0, collected: false }],
    trips: [trip(rB.id, { ad_fr: 2 }, { boat_id: 'b8', upgrade: { from_route_id: rA.id, to_route_id: rB.id, to_date: D1, kind: 'fill', reason: 'Speedboat full', charge: 500, upgrade_id: 'up_h' } })] }));
  B.push(bk({ lead_pax: 'Phil Phi', trips: [trip(rC.id, { ad_fr: 2 }, { boat_id: 'b11' })] }));
  const H = (ad, chd, inf, foc) => ({ ad, chd, inf, foc, total: ad + chd + inf + foc });
  const heads = (p) => ({ ad: (p.ad_fr || 0) + (p.ad_th || 0), chd: (p.chd_fr || 0) + (p.chd_th || 0), inf: (p.inf_fr || 0) + (p.inf_th || 0), foc: p.foc || 0 });
  const row = (b, t) => { const h = heads(t.pax);
    return { booking_id: b.id, code: b.code, lead_pax: b.lead_pax, trip_id: t.id, booking_mode: t.booking_mode, pax: H(h.ad, h.chd, h.inf, h.foc), lt_join_pax: 0, lt_charter_boats: 0, transfer_pax: 0, other_trips: [], other_trips_pick: null, amount: +b.total, pickup_time: null, pickup_time_end: null, pickup_at_pier: false, pickup_text: t.pickup_text, vehicle_line: '', special_request: '', payment_status: '' }; };
  // the heads each booking puts on each boat (its splits, else its boat)
  const onBoats = (t) => { const sp = t.operations.boat_splits || []; if (sp.length) return sp.map((s) => [s.boat_id, H(s.ad || 0, s.chd || 0, s.inf || 0, s.foc || 0)]); const h = heads(t.pax); return t.operations.boat_id ? [[t.operations.boat_id, H(h.ad, h.chd, h.inf, h.foc)]] : []; };
  const zeroPrep = { languages: {}, veg: 0, vegan: 0, halal: 0, allergy: 0, large_luggage: 0, longtail_join: 0, longtail_charter: 0, transfer_pax: 0 };
  const lost0 = { ...H(0, 0, 0, 0), bookings: 0, booked: 0 };
  const DEP = { [rA.id]: [bA1, bA2], [rB.id]: [bB], [rC.id]: [bC] };
  const routeAns = (r) => {
    const list = B.filter((b) => b.trips.some((t) => t.route_id === r.id));
    const tot = H(0, 0, 0, 0), boats = {};
    list.forEach((b) => { const t = b.trips.find((x) => x.route_id === r.id); const h = heads(t.pax); ['ad', 'chd', 'inf', 'foc'].forEach((k) => { tot[k] += h[k]; }); tot.total += t.pax_total;
      onBoats(t).forEach(([id, p]) => { const x = boats[id] = boats[id] || H(0, 0, 0, 0); ['ad', 'chd', 'inf', 'foc', 'total'].forEach((k) => { x[k] += p[k]; }); }); });
    return { route_id: r.id, route_name: r.name, family_id: (fam(r.id) || {}).id || null, pier: r.pier, departs: (r.times || [])[0] || null, bookings: list.length, pax: tot, seat_pax: tot.total, charter_pax: 0,
      pending_approval: { bookings: 0, pax: 0 }, prep: zeroPrep, rows: list.map((b) => row(b, b.trips.find((x) => x.route_id === r.id))),
      unassigned: { boat: { bookings: 0, pax: 0 }, van: { bookings: 0, pax: 0 } },
      boats: Object.keys(boats).map((id) => { const bo = boat(id); const p = boats[id]; return { boat_id: id, boat_name: bo.name, pax: p.total, pax_by_type: { ad: p.ad, chd: p.chd, inf: p.inf, foc: p.foc }, capacity: +bo.cap, over: false, over_by: 0, ovn_hold: null, charter: false }; }),
      cancelled: null, cancelled_trip: { bookings: 0, pax: H(0, 0, 0, 0), pending: 0 }, checkin_lost: lost0 };
  };
  const routes = [rA, rB, rC].map(routeAns);
  const byTrip = { date: D1, land: false, day: { bookings: B.length, pax: routes.reduce((s, r) => ({ ...s, total: s.total + r.pax.total }), H(0, 0, 0, 0)), pending_approval: { bookings: 0, pax: 0 } }, routes,
    warnings: { boat: { bookings: 0, pax: 0, by_route: [] }, van: { bookings: 0, pax: 0, by_route: [] }, reconfirm: { bookings: 0, pax: 0, by_route: [] } }, ovn_holds: [], cancelled_trip: { bookings: 0, pax: 0, pending: 0, by_route: [] } };
  const BT = { [D1]: byTrip };
  const bookedOf = (rid) => routes.find((r) => r.route_id === rid).pax.total;
  const avail = [rA, rB, rC].map((r) => { const deps = DEP[r.id].map((b) => ({ boat_id: b.id, capacity: +b.cap, license_pax: b.licensePax || +b.cap, chartered: false })), cap = deps.reduce((s, x) => s + x.capacity, 0);
    return { route_id: r.id, service_date: D1, open: true, deployed_capacity: cap, booked_pax: bookedOf(r.id), charter_pax: 0, locked_pax: 0, available_seats: cap - bookedOf(r.id), unlimited: false, deployments: deps }; });
  const zoneVans = (z) => VEH.filter((v) => (v.zoneBase || 'PK') === z).map((v) => v.id);
  const pool = (out) => ({ outbound: out, return_by_zone: { PK: zoneVans('PK'), KL: zoneVans('KL') } });
  const board = { date: D1, routes: [{ route_id: rA.id, pool: pool([V1, V2]), return_unarranged: [] }, { route_id: rB.id, pool: pool([V3]), return_unarranged: [] }, { route_id: rC.id, pool: pool([V1]), return_unarranged: [] }] };
  const vanDay = () => {
    const by = {};
    B.forEach((b) => b.trips.forEach((t) => (t.operations.van_parts || []).forEach((p) => {
      if (!p.group) return;
      const g = by[p.group.id] = by[p.group.id] || { id: p.group.id, route_id: t.route_id, service_date: D1, zone: t.zone, number: p.group.number, van_id: p.group.van_id, return_van_id: null,
        pickup_time: p.group.pickup_time || null, pickup_time_end: null, pickup_at_pier: false, display_order: null, pax: 0, customer_pax: 0, stop_seats: 0, stop_seats_return: 0, stops: [], members: [] };
      const n = (+p.ad || 0) + (+p.chd || 0) + (+p.inf || 0) + (+p.foc || 0); g.pax += n; g.customer_pax += n;
      g.members.push({ trip_id: t.id, booking_id: b.id, idx: p.idx, source: p.source, ad: p.ad || 0, chd: p.chd || 0, inf: 0, foc: 0, sequence: p.sequence || null, pickup_time: null, pickup_time_end: null, pickup_at_pier: false, pickup_text: '', return_van_id: null });
    })));
    const groups = Object.values(by);
    const rids = [...new Set(ROUTES.map((r) => r.id))];
    return { service_date: D1, routes: rids.map((rid) => ({ route_id: rid, groups: groups.filter((g) => g.route_id === rid).sort((a, b) => a.number - b.number), order_versions: groups.some((g) => g.route_id === rid) ? { PK: 11 } : {} })) };
  };
  // GET /v1/bookings/{id}/upgrade-targets: the open programmes with a boat that day, but the trip's own, in the catalogue's order (legacy laRouteOrdCmp)
  const isOpen = (rid) => typeof bookingV2IsRouteOpenOn !== 'function' || !!bookingV2IsRouteOpenOn(rid, D1);
  const targets = (b, tripId) => { const t = b.trips.find((x) => x.id === tripId) || b.trips[0];
    const list = [rA, rB, rC].filter((r) => r.id !== t.route_id && isOpen(r.id)).map((r) => { const a = avail.find((x) => x.route_id === r.id); return { route_id: r.id, route_name: r.name, pier: r.pier || null, boat_id: DEP[r.id][0].id, free_seats: a.available_seats, allowed: t.pax_total <= a.available_seats, reason: t.pax_total <= a.available_seats ? null : 'not_enough_seats' }; });
    if (typeof laRouteOrdCmp === 'function') list.sort((p, q) => laRouteOrdCmp(p.route_id, q.route_id));
    return { booking_id: b.id, trip_id: t.id, date: D1, pax: t.pax_total, targets: list }; };
  // GET /v1/bookings/{id}/pickup-area-plan: one trip's time follows the new area; its price zone differs when the area's zone is not PK
  const plan = (b, areaId) => { const a = areas.find((x) => x.id === areaId) || {}; const t = b.trips[0];
    return { booking_id: b.id, pickup_area_id: areaId, changes: [{ trip_id: t.id, service_date: D1, route_id: t.route_id, from: t.pickup_text, to: '06:40-06:55' }], kept: [], price_zones: ['PK'], area_zone: a.zone || '', zone_differs: (a.zone || '') !== 'PK', same: false }; };
  const names = {
    routes: ROUTES.map((r) => ({ id: r.id, name: r.name, kind: isLand(r.id) ? 'land' : 'marine', pier: r.pier || null, family_id: (fam(r.id) || {}).id || null, sort: r.sort ?? null, times: r.times || [],
      days: [{ date: D1, open: isOpen(r.id) }] })),
    families: (window._BKV2_FAMILIES || []).map((f, i) => ({ id: f.id, name: f.name, color: f.color, sort: i })),
    agents: SB_AGENTS.map((a) => ({ id: a.id, name: a.name, code: a.code, pay_type: a.payType || null, color: typeof bookingV2AgentColor === 'function' ? bookingV2AgentColor(a.id) : null })),
    boats: BOATS.map((b) => ({ id: b.id, name: b.name, capacity: b.cap, pier: b.pier || null })),
    areas: areas.map((a) => ({ id: a.id, name: a.name, zone: a.zone || null, region: a.region || null, active: true })),
  };
  Object.keys(TRIPS).forEach((k) => { delete TRIPS[k]; });
  TRIPS[D1] = {}; [rA, rB, rC].forEach((r) => DEP[r.id].forEach((b) => { TRIPS[D1][b.id] = { route: r.id, type: 'normal', booked: 0 }; }));
  if (typeof BOAT_CAP_OVR !== 'undefined') Object.keys(BOAT_CAP_OVR).forEach((k) => { delete BOAT_CAP_OVR[k]; });
  SB_BOOKINGS.length = 0;
  if (typeof SB_SEAT_LOCKS !== 'undefined') SB_SEAT_LOCKS.length = 0;
  if (typeof VAN_STOPS !== 'undefined') Object.keys(VAN_STOPS).forEach((k) => { delete VAN_STOPS[k]; });
  window.__log = [];
  const inRange = (d, q) => (!q.from || d >= q.from) && (!q.to || d <= q.to);
  const answer = (p, q) => {
    q = q || {};
    if (p === '/operations/by-trip') return q.land === 'true' ? { ...BT[D1], routes: [], day: { bookings: 0, pax: H(0, 0, 0, 0), pending_approval: { bookings: 0, pax: 0 } } } : (q.date === D1 ? BT[D1] : null);
    if (p === '/v1/bookings' && q.from) return { bookings: B.filter((b) => b.trips.some((t) => inRange(t.service_date, q))), next_cursor: null };
    let m = /^\/v1\/bookings\/([^/]+)\/upgrade-targets$/.exec(p);
    if (m) { const b = B.find((x) => x.id === decodeURIComponent(m[1])); return b ? targets(b, q.trip_id) : null; }
    m = /^\/v1\/bookings\/([^/]+)\/pickup-area-plan$/.exec(p);
    if (m) { const b = B.find((x) => x.id === decodeURIComponent(m[1])); return b ? plan(b, q.pickup_area_id) : null; }
    if (/^\/v1\/bookings\/(srv-|BK-)[^/]*$/.test(p)) { const id = decodeURIComponent(p.slice(13)); return B.find((b) => b.id === id || b.external_id === id) || null; }
    if (/^\/v1\/bookings\/[^/]+\/history$/.test(p)) return { history: [] };
    if (p === '/operations/van-board') return q.date === D1 ? board : { routes: [] };
    if (p === '/operations/van-groups/day') return vanDay();
    if (p === '/operations/van-groups') { const r = vanDay().routes.find((x) => x.route_id === q.route_id) || { groups: [], order_versions: {} }; return { service_date: q.service_date, route_id: q.route_id, groups: r.groups, order_versions: r.order_versions }; }
    if (p === '/operations/van-stops') return { stops: [] };
    if (p === '/operations/van-days') return { from: q.from, to: q.to, vans, days: [], status_ranges: [], zone_ranges: [] };
    if (p === '/operations/van-jobs') return { date: q.date, jobs: [] };
    if (p === '/operations/vans') return { vans };
    if (p === '/v1/availability') return { days: avail.filter((a) => inRange(a.service_date, q)) };
    if (p === '/v1/routes') return { routes: names.routes };
    if (p === '/v1/route-families') return { families: names.families };
    if (p === '/v1/agents') return { agents: names.agents };
    if (p === '/v1/boats') return { boats: names.boats };
    if (p === '/v1/pickup-areas') return { areas: names.areas };
    if (p === '/v1/manifest') return { ...(avail.find((x) => x.route_id === q.route_id && x.service_date === q.date) || { route_id: q.route_id, service_date: q.date, booked_pax: 0, locked_pax: 0, available_seats: 0, deployments: [] }),
      // §afterSave · the route-day's live bookings as the server has them now (legacy's refreshDay reads them after a whole-van upgrade / undo)
      bookings: B.filter((b) => !['cancelled', 'cancelled_weather', 'rejected', 'pending_approval'].includes(b.status) && b.trips.some((t) => t.route_id === q.route_id && t.service_date === q.date)), pending_approval: [], rescheduled_away: [] };
    if (p === '/v1/bookings/calendar') return { days: [], stats: { pax: 0, bookings: 0, confirmed: 0, confirmed_pax: 0, unconfirmed: 0, unconfirmed_pax: 0, foc_waiting_bookings: 0, avg_per_day: 0, avg_per_week: 0, weeks_in_month: 5, busiest: null, quietest: null, revenue: 0, today: null }, route_avgs: [], matrix: null };
    return null;
  };
  // POST …/boat-split/fill: the server's spread (operation-backend fillBoatSplit: room = the boat's seats − other bookings on it − the part's own, adults first)
  const fill = (bkId, body) => {
    const b = B.find((x) => x.id === bkId), t = b.trips[0], pool = heads(t.pax), K = ['ad', 'chd', 'inf', 'foc'];
    const others = (id) => B.filter((x) => x.id !== bkId).reduce((n, x) => n + x.trips.reduce((m, tt) => m + onBoats(tt).filter(([bid]) => bid === id).reduce((s, [, p]) => s + p.total, 0), 0), 0);
    const parts = body.parts.map((p) => ({ ...p })), left = {}; K.forEach((k) => { left[k] = pool[k] - parts.reduce((s, p) => s + p[k], 0); });
    const hs = (o) => K.reduce((s, k) => s + o[k], 0);
    parts.forEach((p) => { if (!p.boat_id || hs(left) <= 0) return; const room = Math.max(0, +boat(p.boat_id).cap - others(p.boat_id) - hs(p)); let take = Math.min(room, hs(left)); K.forEach((k) => { const n = Math.min(take, left[k]); p[k] += n; left[k] -= n; take -= n; }); });
    return { parts, left };
  };
  window.__fill = fill; window.__B = B;
  // §afterSave · the fake server applies each write to these fixtures (test/ui/lib/fakeOpsApply.mjs); the van groups day is built from B
  window.__fake.use({ B, byTrip: BT, avail }, { row, pickupPlan: plan });
  window.LA_LEGACY_UNAVAILABLE = true;
  O.enabled = () => true; O.state.loaded = true;
  O.get = (p, q) => { window.__log.push('GET ' + p + (q && Object.keys(q).length ? ' ' + Object.keys(q).sort().join(',') : '')); const a = answer(p, q); return Promise.resolve(a ? JSON.parse(JSON.stringify(a)) : {}); };
  window.laOpsFetch = (url) => { const u = new URL(url, 'http://x'); const q = {}; u.searchParams.forEach((v, k) => { q[k] = v; }); window.__log.push('FETCH ' + u.pathname + ' ' + Object.keys(q).sort().join(',')); const a = answer(u.pathname, q);
    return Promise.resolve({ ok: !!a, status: a ? 200 : 404, json: () => Promise.resolve(a ? JSON.parse(JSON.stringify(a)) : {}), text: () => Promise.resolve(JSON.stringify(a || {})) }); };
  try { localStorage.setItem('la_bt_view', 'classic'); } catch (_) {}
  return { D1, rA: rA.id, rB: rB.id, rC: rC.id, routes: [rA.id, rB.id, rC.id], gA2: gA2.id, gB1: gB1.id, areaPK: areaPK.id, areaKL: areaKL.id, cara: B[1].id, caraTrip: B[1].trips[0].id };
});
console.log('day', fx.D1, '· routes', fx.routes.join(','));

/* ── the write side of the fake server: every write is recorded; __reply decides the answer ── */
await page.evaluate(() => {
  const O = window.laOps;
  window.__sent = []; window.__fails = []; window.__toasts = []; window.__wrote = []; window.__reply = null;
  const answer = (m, p, b, h) => {
    window.__sent.push({ m, p, b: JSON.parse(JSON.stringify(b ?? null)), h: Object.assign({}, h || {}) });
    let r = window.__reply ? window.__reply(m, p, b) : null;
    const f = /^\/v1\/bookings\/([^/]+)\/trips\/[^/]+\/boat-split\/fill$/.exec(p);
    if (r == null) r = f ? window.__fill(decodeURIComponent(f[1]), b) : {};
    // §afterSave · a yes changes the server's data (⚡ fill is a read)
    if (!f && r && !(r instanceof Error)) { const a = window.__fake.apply(m, p, b); if (a !== undefined) r = a; }
    // a booking write answers the booking (the server's copy, unchanged): legacy merges it in, Vue reads the day again
    const bw = /^\/v1\/bookings\/([^/]+)(\/upgrade(\/undo)?)?$/.exec(p);
    if (bw && r && !(r instanceof Error) && !Object.keys(r).length) { const ob = (window.__B || []).find((x) => x.id === decodeURIComponent(bw[1])); if (ob) r = JSON.parse(JSON.stringify(ob)); }
    return r instanceof Error ? Promise.reject(r) : Promise.resolve(r);
  };
  O.call = (m, p, b, h) => answer(m, p, b, h);
  O.post = (p, b) => answer('POST', p, b, {});
  O.patch = (p, b) => answer('PATCH', p, b, {});
  O.del = (p) => answer('DELETE', p, undefined, {});
  O.bookingWrite = (m, p, bk, b) => answer(m, p, b, bk && bk.opsVersion != null ? { 'If-Match': '"' + bk.opsVersion + '"' } : {});
  O.fail = (title, e) => { window.__fails.push(title + ' · ' + (e && e.message)); };
  const t = O.toast; O.toast = (o) => { window.__toasts.push(o.title + ' · ' + (o.status || '') + ' · ' + (o.sub || '')); try { return t(o); } catch (_) { return null; } };
  const w = O.wrote; O.wrote = (k) => { window.__wrote.push(k); return w(k); };
  window.__err = (status, code, message, body) => Object.assign(new Error(message), { status, code, body: Object.assign({ message, code }, body || {}) });
  const st = window.laSaveToast; window.laSaveToast = (o) => { window.__toasts.push((o.title || '') + ' · ' + (o.msg || '')); try { return st && st(o); } catch (_) { return null; } };
});
const dialogs = [];
let accept = true;
page.removeAllListeners('dialog');
page.on('dialog', (d) => { dialogs.push(d.type() + ': ' + d.message()); void (accept || d.type() === 'alert' ? d.accept() : d.dismiss()); });
const reset = () => page.evaluate(() => { window.__sent = []; window.__fails = []; window.__toasts = []; window.__wrote = []; window.__reply = null; window.__log = []; window.__n = 0; }).then(() => { dialogs.length = 0; accept = true; });
const state = () => page.evaluate(() => ({ sent: window.__sent, fails: window.__fails, toasts: window.__toasts, wrote: window.__wrote, reads: window.__log.filter((x) => /by-trip|van-groups\/day/.test(x)) }));
/** the writes only (Vue's ⚡ asks the server for its spread: a read, compared on its own) */
const writes = (a) => a.filter((r) => !/boat-split\/fill$/.test(r.p));
const reqStr = (a) => writes(a).map((r) => r.m + ' ' + r.p + ' ' + (r.h['If-Match'] || '-') + ' ' + JSON.stringify(r.b)).join(' ‖ ');

async function legacyDay(mode) {
  await forgetLegacy(page);           // §afterSave · the server's first data, legacy holding nothing of the last save
  await goView(page, 'booking', 400);
  await page.evaluate((dd) => Promise.resolve(typeof bookingV2OpsEnsureDay === 'function' ? bookingV2OpsEnsureDay(dd) : null), fx.D1);
  await page.evaluate(([dd, m, routes]) => {
    laBookingState({ tab: 'bytrip', date: dd, route: null }); try { _bkV2T2Pier = 'all'; _bkV2T2Family = ''; _bkV2T2Q = ''; } catch (_) {}
    _bkV2.boatAssignMode = m === 'boat'; _bkV2.vanAssignMode = m === 'van'; _bkV2.reconfirmMode = false; window._bkV2VanSel = {}; window._bkV2BoatSel = {};
    // legacy changes its own copy after a yes (applyLocal): every step starts again from the server's bookings
    (window.__B || []).forEach((ob) => { const cur = SB_BOOKINGS.find((b) => b && (b.opsId === ob.id || b.id === ob.external_id)); if (cur) window.laOps.bookings.mergeInto(cur, JSON.parse(JSON.stringify(ob))); });
    return Promise.all(routes.map((r) => window.laOps.vans.load(dd, r))).then(() => window.bookingV2OpsVansDay && window.bookingV2OpsVansDay(dd)).then(() => bookingV2Render());
  }, [fx.D1, mode || '', fx.routes]);
  await page.waitForTimeout(1000);
  for (let i = 0; i < 2; i++) { await page.evaluate(() => bookingV2Render()); await page.waitForTimeout(400); }
}
async function vueDay(mode) {
  await forgetLegacy(page);
  await goView(page, 'booking-vue', 400);
  await page.evaluate((dd) => window.laVue._test.byTrip(dd), fx.D1);
  await page.waitForFunction((dd) => !!document.querySelector('#bkvue-host .t2-shell') && document.querySelector('#bkvue-host .bt-dmo input')?.value === dd, fx.D1, { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(500);
  for (const m of ['van', 'boat']) {
    const on = await page.evaluate((k) => document.querySelector('#bkvue-host .bt-mc[data-mode="' + k + '"]')?.classList.contains('on'), m);
    if (!!on !== (mode === m)) { await page.evaluate((k) => document.querySelector('#bkvue-host .bt-mc[data-mode="' + k + '"]').click(), m); await page.waitForTimeout(700); }
  }
}
const N = (s) => String(s || '').replace(/[ \s]+/g, ' ').replace(/ ?↗/g, '').trim();
const text = (sel) => page.evaluate((s) => { const el = document.querySelector(s); return el ? el.innerText : null; }, sel).then((t) => (t == null ? null : N(t)));
const cmp = (label, L, V) => {
  const a = JSON.stringify(L), b = JSON.stringify(V);
  if (a === b) { ok(true, label); return; }
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  const from = Math.max(0, i - 200);
  console.log('        (first difference at ' + i + ')\n        legacy: …' + String(a).slice(from, i + 400) + '\n        vue:    …' + String(b).slice(from, i + 400));
  ok(false, label);
};
const H = (side) => (side === 'L' ? '#bkv2-host' : '#bkvue-host');
const ROW = (side, lead) => `[...document.querySelectorAll('${H(side)} tr.t2-row')].find((t) => t.innerText.includes(${JSON.stringify(lead)}))`;
const TRIP = (side, rid) => `document.querySelector('${H(side)} .t2-trip[data-rid="${rid}"]')`;
const BAR = (side, g, rid) => `(${TRIP(side, rid)}?.querySelector('tr.vgb[data-grp="${g}"]') || [...document.querySelectorAll('${H(side)} tr.vgb[data-grp="${g}"]')].find((t) => (t.getAttribute('data-gk') || '').includes('${rid}')))`;
const click = async (js) => { await page.evaluate((j) => { const el = eval(j); if (!el) throw new Error('not found: ' + j); el.click(); }, js); await page.waitForTimeout(450); };
const setVal = async (js, v, ev) => { await page.evaluate(([j, val, e]) => { const el = eval(j); if (!el) throw new Error('not found: ' + j); el.value = val; el.dispatchEvent(new Event(e || 'input', { bubbles: true })); }, [js, v, ev]); await page.waitForTimeout(250); };
const check = async (js) => { await page.evaluate((j) => { const el = eval(j); if (!el) throw new Error('not found: ' + j); el.checked = true; el.dispatchEvent(new Event('change', { bubbles: true })); }, js); await page.waitForTimeout(400); };

/** §afterSave · every table row of a host as t_vue7b reads it (the plain table, Boat mode: a van group's bar read as t_vue7a reads it) and as
    t_vue7c reads Van mode (token for token, its group bars whole); the day's cards (t_vue7a's reading) first */
const TOK = `(el) => {
  const out = [];
  const walk = (n) => {
    if (n.nodeType === 3) { const t = n.textContent.replace(/\\s+/g, ' ').trim(); if (t) out.push(t); return; }
    if (n.nodeType !== 1) return;
    const cs = getComputedStyle(n); if (cs.display === 'none' || cs.visibility === 'hidden') return;
    if (n.matches('.vgb-f.d, .grp-grab')) return;
    if (n.tagName === 'SELECT') { out.push('{' + (n.selectedOptions[0] ? n.selectedOptions[0].textContent.trim() : '') + '}'); return; }
    if (n.tagName === 'INPUT') { out.push('[' + n.value + ']'); return; }
    n.childNodes.forEach(walk);
  };
  walk(el);
  return out.join(' ').replace(/ ?↗/g, '').replace(/\\s+/g, ' ').trim();
}`;
const tables = (host, mode) => page.evaluate(([h, tok, md]) => {
  const N = (s) => String(s || '').replace(/\s+/g, ' ').replace(/ ↗/g, '').trim();
  const T = eval(tok);
  const R = document.querySelector(h);
  return [...R.querySelectorAll('.t2-trip')].map((tp) => [...tp.querySelectorAll('thead th, tbody > tr')].map((tr) => {
    if (tr.tagName === 'TH') return 'TH ' + N(tr.innerText);
    if (tr.classList.contains('t2-paxrow')) return '';
    if (tr.classList.contains('t2-pnrow')) return 'PEND ' + N(tr.children[2] && tr.children[2].innerText);
    if (md === 'van') {
      if (tr.classList.contains('vgb')) return 'VGB ' + T(tr);
      if (tr.classList.contains('t2-row')) return 'ROW ' + [...tr.children].map((c, i) => (i === 2 ? T(c.querySelector('.t2-lead') || c) : T(c))).filter((x, i) => i !== 13).join(' | ');
      const s = T(tr); return s ? 'TR ' + s : '';
    }
    if (tr.dataset.grp) {
      const pill = [...tr.querySelectorAll('span')].find((s) => /999px/.test(s.getAttribute('style') || '') && /^\d+/.test(N(s.innerText)));
      const cnt = [...tr.querySelectorAll('span')].find((s) => /margin-left:\s*auto/.test(s.getAttribute('style') || ''));
      const ret = [...tr.querySelectorAll('span')].find((s) => /^↩ กลับ/.test(N(s.innerText)));
      return 'GROUP ' + [pill ? N(pill.innerText) : '', ret ? N(ret.innerText) : '', cnt ? N(cnt.innerText) : ''].join(' | ');
    }
    if (tr.classList.contains('t2-row')) return 'ROW ' + [...tr.children].map((c, i) => (i === 2 ? N(c.querySelector('.t2-lead')?.innerText) : i === 15 ? N(c.firstChild && c.firstChild.textContent) : N(c.innerText))).filter((x, i) => ![11, 12, 13, 14, 16].includes(i)).join(' | ');
    return N(tr.innerText) ? 'TR ' + N(tr.innerText) : '';
  }).filter(Boolean));
}, [host, TOK, mode || '']);
const drawn = async (side, mode) => (await dayCards(page, H(side))).concat(...(await tables(H(side), mode)));
const rowIs = (lead, s) => (a) => a.some((l) => l.startsWith('ROW ') && l.includes(lead) && l.includes(s));
const has = (s) => (a) => a.some((l) => l.includes(s));
/** the trip (by its band line) a booking's row is drawn under */
const under = (lead, route) => (a) => { let cur = ''; for (const l of a) { if (/^TR .* · (Tub Lamu|Visit Panwa|Ranong)/.test(l) && !l.startsWith('TR โซน')) cur = l; if (l.startsWith('ROW ') && l.includes(lead)) return cur.includes(route); } return false; };

/** one editor: legacy's dialog text, questions and requests, then Vue's, compared; Vue reads the day again after a yes */
async function same(name, mode, act, opt = {}) {
  await legacyDay(mode);
  await reset(); accept = opt.accept !== false;
  if (opt.reply) await page.evaluate((r) => { window.__reply = eval(r); }, opt.reply);
  const after = !!opt.kind && !opt.refused;
  const L0 = after ? await drawn('L', mode) : null;
  const Lf = await act('L');
  await page.waitForTimeout(opt.wait || 800);
  const Ld = dialogs.slice(), L = await state();
  const readL = after ? await settle(page, H('L'), { echo: true }) : false;
  const La = after ? await drawn('L', mode) : null;
  await vueDay(mode);
  await reset(); accept = opt.accept !== false;
  if (opt.reply) await page.evaluate((r) => { window.__reply = eval(r); }, opt.reply);
  const Vf = await act('V');
  await page.waitForTimeout(opt.wait || 1000);
  const Vd = dialogs.slice(), V = await state();
  await logSkipped(page, name);
  if (after) {
    const readV = await settle(page, H('V'));
    sameAfter(ok, name, { L0, La, Va: await drawn('V', mode), expect: opt.expect, readL, readV });
  }
  if (Lf !== undefined || Vf !== undefined) {
    const la = [].concat(Lf), va = [].concat(Vf);
    for (let i = 0; i < Math.max(la.length, va.length); i++) cmp(name + ' · the dialog ' + (i + 1) + ': ' + String(va[i]).slice(0, 160), la[i], va[i]);
  }
  ok(Ld.join('|') === Vd.join('|'), name + ' · the same questions: ' + (Vd.join(' / ').replace(/\n/g, '⏎') || '(none)') + (Ld.join('|') === Vd.join('|') ? '' : '\n        legacy: ' + Ld.join(' / ').replace(/\n/g, '⏎')));
  if (!opt.noSend) ok(writes(L.sent).length > 0 && reqStr(L.sent) === reqStr(V.sent), name + ' · the same requests: ' + reqStr(V.sent) + (reqStr(L.sent) === reqStr(V.sent) ? '' : '\n        legacy: ' + reqStr(L.sent)));
  if (opt.refused) {
    ok(V.fails.length === 1 && !V.wrote.length && !V.reads.length, name + ' · refused: the red toast (' + V.fails.join(' / ') + '), nothing written, nothing read again');
  } else if (opt.kind) {
    ok(V.wrote.includes(opt.kind) && V.reads.some((x) => /^GET \/operations\/by-trip/.test(x)), name + ' · after the yes: wrote ' + opt.kind + ' and Vue read the day again (' + V.wrote.join(',') + ')');
    ok(!V.fails.length, name + ' · no refusal toast' + (V.fails.length ? ': ' + V.fails.join(' / ') : ''));
  }
  return { L, V };
}

console.log('[1] what the rows draw · legacy vs Vue');
{
  const bars = (side) => page.evaluate(([h, routes]) => routes.map((rid) => [...document.querySelectorAll(h + ' tr.vgb')].filter((tr) => (tr.getAttribute('data-gk') || '').includes('::' + rid + '::')).map((tr) => {
    const b = tr.querySelector('[data-upgvan]'); return tr.getAttribute('data-grp') + ' ' + (b ? b.getAttribute('data-upgvan') + ' «' + b.innerText.trim() + '» ' + b.getAttribute('title') : '-');
  })), [side === 'L' ? '#bkv2-host' : '#bkvue-host', fx.routes]);
  await legacyDay('van'); const L = await bars('L');
  await vueDay('van'); const V = await bars('V');
  cmp('Van mode · the group bars\' ⤴ / ↩ ยกเลิก Upgrade: ' + JSON.stringify(V).slice(0, 300), L, V);
  const zones = (side) => page.evaluate((h) => [...document.querySelectorAll(h + ' tr.t2-row')].map((tr) => { const z = tr.querySelector('.t2-zonepick'); return tr.querySelector('.t2-lead,.t2-name')?.innerText.trim().split('\n')[0] + ' ' + (z ? 'pick «' + z.innerText.trim() + '» ' + z.getAttribute('title') : 'plain'); }), side === 'L' ? '#bkv2-host' : '#bkvue-host');
  await legacyDay(''); const Lz = await zones('L');
  await vueDay(''); const Vz = await zones('V');
  cmp('the Zone cells that open the picker: ' + Vz.length + ' rows', Lz, Vz);
  const ups = (side) => page.evaluate((h) => [...document.querySelectorAll(h + ' [data-babtn="up"], ' + h + ' [data-babtn="split"]')].map((b) => b.getAttribute('data-babtn') + ' ' + b.getAttribute('title')), side === 'L' ? '#bkv2-host' : '#bkvue-host');
  await legacyDay('boat'); const Lu = await ups('L');
  await vueDay('boat'); const Vu = await ups('V');
  cmp('Boat mode · ⤴ and ⇆ of each row (their titles): ' + Vu.length, Lu, Vu);
}

console.log('[2] the editors, legacy vs Vue');
const VU = { L: { ov: '#bkv2-upgvan-ov', to: (r) => `document.querySelector('#bkv2-upgvan-ov input[name=bkupgvan-to][value="${r}"]')`, pick: '#bkupgvan-pick', charge: '#bkupgvan-charge', reason: '#bkupgvan-reason' },
  V: { ov: '#bkvue-upgvan-ov', to: (r) => `document.querySelector('#bkvue-upgvan-ov input[name=bkvue-upgvan-to][value="${r}"]')`, pick: '#bkvue-upgvan-pick', charge: '#bkvue-upgvan-charge', reason: '#bkvue-upgvan-reason' } };
const q = (sel) => `document.querySelector('${sel}')`;
async function vanForm(s, o) {
  await click(BAR(s, 2, fx.rA) + '.querySelector("[data-upgvan=go]")');
  await page.waitForTimeout(500);
  const t0 = await text(VU[s].ov);
  await check(VU[s].to(fx.rB));
  if (o.pick != null) await setVal(q(VU[s].pick), o.pick);
  if (o.charge != null) await setVal(q(VU[s].charge), o.charge);
  if (o.reason != null) await setVal(q(VU[s].reason), o.reason);
  const t1 = await text(VU[s].ov);
  return [t0, t1];
}
await same('⤴ Upgrade ทั้งคัน (group 2 → Similan PG, a new pickup, ฿100 a booking): the form, the confirm view, POST …/upgrade', 'van', async (s) => {
  const [t0, t1] = await vanForm(s, { pick: '07:00', charge: '100', reason: 'Fewer speedboats' });
  await click(q(VU[s].ov + ' [data-upgvan-go]'));
  const t2 = await text(VU[s].ov);
  await click(q(VU[s].ov + ' [data-upgvan-do]'));
  return [t0, t1, t2];
}, { kind: 'van-group' });
await same('⤴ Upgrade ทั้งคัน, the same pickup and no charge: the confirm view, the body without a pickup', 'van', async (s) => {
  await vanForm(s, { reason: 'Fill the PG boat' });
  await click(q(VU[s].ov + ' [data-upgvan-go]'));
  const t = await text(VU[s].ov);
  await click(q(VU[s].ov + ' [data-upgvan-do]'));
  return t;
}, { kind: 'van-group' });
{ // the form's own checks: no programme, then no reason (legacy's alerts), nothing sent
  const run = async (s) => {
    await click(BAR(s, 2, fx.rA) + '.querySelector("[data-upgvan=go]")'); await page.waitForTimeout(500);
    await click(q(VU[s].ov + ' [data-upgvan-go]'));
    await check(VU[s].to(fx.rB));
    await click(q(VU[s].ov + ' [data-upgvan-go]'));
  };
  await legacyDay('van'); await reset(); await run('L'); const Ld = dialogs.slice(); await page.evaluate(() => bookingV2UpgVanClose());
  await vueDay('van'); await reset(); await run('V'); const st = await state();
  ok(dialogs.join('|') === Ld.join('|') && !st.sent.length, 'the van form\'s checks: ' + dialogs.join(' / ') + (dialogs.join('|') === Ld.join('|') ? '' : '\n        legacy: ' + Ld.join(' / ')));
  ok(!!(await text(VU.V.ov)), 'the van dialog stays open after its checks');
}
const SHEET = { L: '#upg-sheet', V: '#bkvue-upg-sheet' };
await same('↩ ยกเลิก Upgrade ทั้งคัน (Similan PG group 1): the sheet, then POST …/upgrade/undo', 'van', async (s) => {
  await click(BAR(s, 1, fx.rB) + '.querySelector("[data-upgvan=undo]")');
  const t = await text(SHEET[s]);
  await click(q(SHEET[s] + ' [data-y]'));
  return t;
}, { kind: 'van-group' });
await same('↩ the whole-van undo refused 409 not_enough_seats {needed 3, free 1}: the blocked sheet', 'van', async (s) => {
  await click(BAR(s, 1, fx.rB) + '.querySelector("[data-upgvan=undo]")');
  await click(q(SHEET[s] + ' [data-y]'));
  await page.waitForTimeout(500);
  const t = await text(SHEET[s]);
  await click(q(SHEET[s] + ' [data-x]'));
  return t;
}, { reply: `() => window.__err(409, 'not_enough_seats', 'Cannot undo: not enough free seats', { needed: 3, free: 1, short: 2 })` }).then(({ V }) => {
  ok(!V.fails.length && !V.wrote.length && !V.reads.length, 'the blocked undo: no red toast, nothing written, nothing read again');
});

const ZP = { L: { ov: '#bkv2-zonepick', ok: '#bkv2-zonepick-ok' }, V: { ov: '#bkvue-zonepick', ok: '#bkvue-zonepick-ok' } };
const zoneOpen = (s) => click(ROW(s, 'Cara Nogroup') + '.querySelector(".t2-zonepick")');
await same('a row\'s pickup zone (Cara → a Khao Lak area): the picker, the server\'s plan, PATCH /v1/bookings/{id}', '', async (s) => {
  await zoneOpen(s);
  const t0 = await text(ZP[s].ov);
  await click(q(ZP[s].ov + ' .zpk-chip[data-z="KL"]'));
  await click(q(ZP[s].ov + ` .zpk-row[data-id="${fx.areaKL}"]`));
  await page.waitForTimeout(700);
  const t1 = await text(ZP[s].ov);
  await click(q(ZP[s].ok));
  return [t0, t1];
}, { kind: 'booking' });
await same('the pickup zone with both boxes unticked: refresh_pickup_times false, no follow_zone', '', async (s) => {
  await zoneOpen(s);
  await click(q(ZP[s].ov + ' .zpk-chip[data-z=""]'));
  await click(q(ZP[s].ov + ` .zpk-row[data-id="${fx.areaKL}"]`));
  await page.waitForTimeout(700);
  for (const b of ['time', 'zone']) await page.evaluate((sel) => { const el = document.querySelector(sel); if (el && el.checked) el.click(); }, (s === 'L' ? '#bkv2-zonepick-' : '#bkvue-zonepick-') + b);
  await click(q(ZP[s].ok));
}, { kind: 'booking' });
{ // searching the list (legacy bookingV2ZonePickFilter)
  const run = async (s) => { await zoneOpen(s); await click(q(ZP[s].ov + ' .zpk-chip[data-z=""]')); await setVal(q(s === 'L' ? '#bkv2-zonepick-q' : '#bkvue-zonepick-q'), 'a'); return page.evaluate((sel) => [...document.querySelectorAll(sel + ' .zpk-row')].filter((r) => r.offsetParent).map((r) => r.innerText.replace(/\s+/g, ' ').trim()), ZP[s].ov); };
  await legacyDay(''); const L = await run('L'); await page.evaluate(() => document.getElementById('bkv2-zonepick')?.remove());
  await vueDay(''); const V = await run('V'); await click(q('#bkvue-zonepick button'));
  cmp('the zone picker\'s search, every zone: ' + V.length + ' areas', L, V);
}

const BS = { L: '#bk-boatsplit-modal', V: '#bkvue-boatsplit-modal' };
const bsIn = (s, i, k) => (s === 'L' ? `document.querySelectorAll('#bk-boatsplit-modal input[oninput*="bookingV2BoatSplitSet(${i},\\'${k}\\'"]')[0]` : `document.querySelector('#bkvue-boatsplit-modal [data-bspart="${i}"] [data-bs="${k}"]')`);
const bsSel = (s, i) => (s === 'L' ? `document.querySelectorAll('#bk-boatsplit-modal select')[${i}]` : `document.querySelector('#bkvue-boatsplit-modal [data-bspart="${i}"] select')`);
const bsBtn = (s, k) => (s === 'L' ? q(`#bk-boatsplit-modal button[onclick*=${{ apply: 'bookingV2BoatSplitApply', auto: 'bookingV2BoatSplitAuto', add: 'bookingV2BoatSplitAddPart' }[k]}]`) : q(`#bkvue-boatsplit-modal [data-bs="${k}"]`));
await same('⇆ Cara (3 AD on Aluminous2): the dialog, 2 stay, Aluminous1 takes 1 → PATCH …/trip-ops/{trip} boat_splits', 'boat', async (s) => {
  await click(ROW(s, 'Cara Nogroup') + '.querySelector("[data-babtn=split]")');
  const t0 = await text(BS[s]);
  await setVal(bsIn(s, 0, 'ad'), '2');
  await setVal(bsSel(s, 1), 'b1', 'change');
  const t1 = await text(BS[s]);
  await setVal(bsIn(s, 1, 'ad'), '1');
  const t2 = await text(BS[s]);
  await click(bsBtn(s, 'apply'));
  return [t0, t1, t2];
}, { kind: 'trip-boat' }).then(({ L, V }) => {
  ok(V.toasts.some((t) => /^แยกลงเรือแล้ว · /.test(t)) && L.toasts.some((t) => /แยกลงเรือแล้ว/.test(t)), 'the green toast after the yes: ' + V.toasts.join(' / '));
});
await same('⇆ ⚡ เกลี่ยอัตโนมัติ: 1 AD left on Aluminous2, the rest spread (Vue asks the server for it), then saved', 'boat', async (s) => {
  await click(ROW(s, 'Cara Nogroup') + '.querySelector("[data-babtn=split]")');
  await setVal(bsIn(s, 0, 'ad'), '1');
  await setVal(bsSel(s, 1), 'b1', 'change');
  await click(bsBtn(s, 'auto'));
  await page.waitForTimeout(400);
  const t = await text(BS[s]);
  await click(bsBtn(s, 'apply'));
  return t;
}, { kind: 'trip-boat' }).then(({ V }) => {
  ok(V.sent.some((r) => r.m === 'POST' && new RegExp('^/v1/bookings/' + fx.cara + '/trips/' + fx.caraTrip + '/boat-split/fill$').test(r.p) && JSON.stringify(r.b) === JSON.stringify({ parts: [{ boat_id: 'b2', ad: 1, chd: 0, inf: 0, foc: 0 }, { boat_id: 'b1', ad: 0, chd: 0, inf: 0, foc: 0 }] })),
    'Vue\'s ⚡ asks POST /v1/bookings/{id}/trips/{trip}/boat-split/fill with the parts as they stand');
});
await same('⇆ แก้การแยก (Ivan, split 4 / 2): the dialog as split, 3 / 3, + เพิ่มอีกลำ and its ×', 'boat', async (s) => {
  await click(`[...document.querySelectorAll('${H(s)} button')].find((b) => /^แก้การแยก/.test(b.innerText.trim()))`);
  const t0 = await text(BS[s]);
  await click(bsBtn(s, 'add'));
  const t1 = await text(BS[s]);
  await click(s === 'L' ? q('#bk-boatsplit-modal button[onclick*="bookingV2BoatSplitDelPart(2)"]') : `document.querySelector('#bkvue-boatsplit-modal [data-bspart="2"] button[title="ลบก้อนนี้"]')`);
  await setVal(bsIn(s, 0, 'ad'), '2');
  await setVal(bsIn(s, 1, 'ad'), '3');
  const t2 = await text(BS[s]);
  await click(bsBtn(s, 'apply'));
  return [t0, t1, t2];
}, { kind: 'trip-boat' });
await same('⇆ the same boat twice: legacy\'s alert, nothing sent', 'boat', async (s) => {
  await click(ROW(s, 'Cara Nogroup') + '.querySelector("[data-babtn=split]")');
  await setVal(bsIn(s, 0, 'ad'), '2');
  await setVal(bsSel(s, 1), 'b1', 'change');
  await setVal(bsIn(s, 1, 'ad'), '1');
  await setVal(bsSel(s, 0), 'b1', 'change');
  await setVal(bsSel(s, 1), 'b1', 'change');
  await click(bsBtn(s, 'apply'));
  const t = await text(BS[s]);
  return t;
}, { noSend: true });

const UP = { L: '#bkv2-upg-ov', V: '#bkvue-upg-ov' };
const upChip = (s) => (s === 'L' ? q('#bkv2-upg-ov button[onclick*=bookingV2UpgChip]') : q('#bkvue-upg-ov [data-upg-chip]'));
async function upgOpen(s, how) {
  if (how === 'picker') {
    await click(ROW(s, 'Cara Nogroup') + '.querySelector(".t2-bpk")');
    await click(s === 'L' ? q('#bkv2-boatpick .bpk-act button[onclick*=bookingV2BoatUpgrade]') : q('#bkvue-boatpick [data-bpk="up"]'));
  } else await click(ROW(s, 'Cara Nogroup') + '.querySelector("[data-babtn=up]")');
  await page.waitForTimeout(600);
}
await same('⤴ Upgrade Cara from the picker (to Similan PG, we moved her, a chip + typed reason, ฿300): the dialog step by step, POST /v1/bookings/{id}/upgrade', '', async (s) => {
  await upgOpen(s, 'picker');
  const t0 = await text(UP[s]);
  await click(q(UP[s] + ` [data-upg-to="${fx.rB}"]`));
  const t1 = await text(UP[s]);
  await click(q(UP[s] + ' [data-upg-kind="fill"]'));
  await click(upChip(s));
  await setVal(q(s === 'L' ? '#bkupg-reason' : '#bkvue-upg-reason'), 'เรือเดิมเต็ม · Speedboat full');
  await click(q(UP[s] + ' [data-upg-chg="1"]'));
  await setVal(q(s === 'L' ? '#bkupg-charge' : '#bkvue-upg-charge'), '300');
  const t2 = await text(UP[s]);
  await click(q(UP[s] + ' [data-upg-go]'));
  return [t0, t1, t2];
}, { kind: 'booking' });
await same('⤴ Upgrade Cara from Boat mode, promised a boat (the customer asked): POST …/upgrade with kind promise and boat_id', 'boat', async (s) => {
  await upgOpen(s, 'boat');
  await click(q(UP[s] + ` [data-upg-to="${fx.rB}"]`));
  await click(q(UP[s] + ' [data-upg-kind="promise"]'));
  const t = await text(UP[s]);
  await click(upChip(s));
  await click(q(UP[s] + ' [data-upg-go]'));
  return t;
}, { kind: 'booking' });
await same('⤴ Upgrade to another pier (Phi Phi): the other piers unfolded, the ticket\'s ต่างท่า line', '', async (s) => {
  await upgOpen(s, 'picker');
  const f = await page.evaluate((sel) => !!document.querySelector(sel + ' [data-upg-fold="open"]'), UP[s]);
  if (f) await click(q(UP[s] + ' [data-upg-fold="open"]'));
  await click(q(UP[s] + ` [data-upg-to="${fx.rC}"]`));
  await click(q(UP[s] + ' [data-upg-kind="fill"]'));
  await click(upChip(s));
  const t = await text(UP[s]);
  await click(q(UP[s] + ' [data-upg-go]'));
  return t;
}, { kind: 'booking' });
await same('↩ undo Hana\'s upgrade (Boat mode ⤴): the sheet with the ฿500 not collected, POST …/upgrade/undo {trip_id}', 'boat', async (s) => {
  await click(ROW(s, 'Hana Upgraded') + '.querySelector("[data-babtn=up]")');
  const t = await text(SHEET[s]);
  await click(q(SHEET[s] + ' [data-y]'));
  return t;
}, { kind: 'booking' });
await same('↩ undo Hana\'s upgrade from the picker, refused 409 route_closed: the blocked sheet', '', async (s) => {
  await click(ROW(s, 'Hana Upgraded') + '.querySelector(".t2-bpk")');
  await click(s === 'L' ? q('#bkv2-boatpick .bpk-act button[onclick*=bookingV2BoatUpgrade]') : q('#bkvue-boatpick [data-bpk="up"]'));
  await click(q(SHEET[s] + ' [data-y]'));
  await page.waitForTimeout(500);
  const t = await text(SHEET[s]);
  await click(q(SHEET[s] + ' [data-x]'));
  return t;
}, { reply: `() => window.__err(409, 'route_closed', 'Cannot undo: closed')` });

console.log('[3] a refusal changes nothing');
await same('a refused whole-van upgrade (409 van_blocked): the server\'s message, the confirm view stays', 'van', async (s) => {
  await vanForm(s, { reason: 'Try' });
  await click(q(VU[s].ov + ' [data-upgvan-go]'));
  await click(q(VU[s].ov + ' [data-upgvan-do]'));
}, { refused: true, reply: `() => window.__err(409, 'van_blocked', '1 booking(s) in this group cannot be moved: srv-3 (Draws seats from a seat lock)')` });
ok(!!(await text(VU.V.ov)), 'the van dialog is still open after the refusal (legacy keeps it too)');
await same('a refused route upgrade (409 not_enough_seats): the server\'s message, the dialog stays with what was picked', '', async (s) => {
  await upgOpen(s, 'picker');
  await click(q(UP[s] + ` [data-upg-to="${fx.rB}"]`));
  await click(q(UP[s] + ' [data-upg-kind="fill"]'));
  await click(upChip(s));
  await click(q(UP[s] + ' [data-upg-go]'));
}, { refused: true, reply: `() => window.__err(409, 'not_enough_seats', 'Cannot upgrade: not enough free seats')` });
ok(await page.evaluate(() => document.querySelector('#bkvue-upg-ov #bkvue-upg-reason')?.value === 'เรือเดิมเต็ม'), 'the Upgrade dialog is still open with the reason typed');
await same('a refused boat split (409 boat_full, no raise): the server\'s message, the dialog stays', 'boat', async (s) => {
  await click(ROW(s, 'Cara Nogroup') + '.querySelector("[data-babtn=split]")');
  await setVal(bsIn(s, 0, 'ad'), '2');
  await setVal(bsSel(s, 1), 'b1', 'change');
  await setVal(bsIn(s, 1, 'ad'), '1');
  await click(bsBtn(s, 'apply'));
}, { refused: true, accept: false, reply: `() => window.__err(409, 'boat_full', 'Aluminous1 is full')` });
ok(!!(await text(BS.V)), 'the boat-split dialog is still open after the refusal');
await same('a refused pickup zone (409 stale_version): the server\'s message, the picker stays', '', async (s) => {
  await zoneOpen(s);
  await click(q(ZP[s].ov + ' .zpk-chip[data-z="KL"]'));
  await click(q(ZP[s].ov + ` .zpk-row[data-id="${fx.areaKL}"]`));
  await page.waitForTimeout(700);
  await click(q(ZP[s].ok));
}, { refused: true, reply: `() => window.__err(409, 'stale_version', 'Booking changed: you have version 4, it is now 5')` });
ok(!!(await text(ZP.V.ov)), 'the zone picker is still open after the refusal');

console.log('[4] the add-on cell\'s ⬆ upgrade sale opens Vue\'s own window (§vue7h: t_vue7h compares it with legacy\'s)');
{
  await vueDay('');
  await click(ROW('V', 'Cara Nogroup') + '.querySelector(".t2-addbtn-up")');
  await page.waitForTimeout(400);
  const st = await page.evaluate(() => [document.querySelector('.nav-item.active')?.dataset.view, !!document.querySelector('#bkvue-upsale')].join(' '));
  ok(st === 'booking-vue true', 'the add-on cell\'s ⬆ upgrade sale → Vue\'s window (' + st + ')');
  await page.evaluate(() => document.querySelector('#bkvue-upsale')?.click());
}

const real = errors.filter((e) => /^pageerror:|\[laVue\]|render failed/.test(e));
ok(real.length === 0, 'no page or Vue errors' + (real.length ? ': ' + real.slice(0, 3).join(' · ') : ''));
await close();
console.log(fails ? '\n✖ ' + fails + ' failed' : '\n✓ ผ่านทุกข้อ');
process.exit(fails ? 1 : 0);
