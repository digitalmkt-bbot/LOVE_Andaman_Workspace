// t_vue7k · Booking › By trip · date in Vue (§vue7k): the Compact and Layer views against legacy's (08-app.js §btCompact / §btLayer), on the
// SAME fake server.   npm run build:vue && node test/ui/t_vue7k.mjs
// Legacy draws its Classic page and a skin pass rearranges it (body.btc: Boats running → a table, programme rows → columns, seat bars,
// floating tags, narrower columns; body.btl: each pickup zone of a trip as a card). Vue draws the same structure from its view model.
// The fixture is t_vue7c's two days (van groups with a van / a return van / none, a split pickup, self-arrive, a charter, a waiting and a
// cancelled booking, a separate drop-off with no return van) plus an invoice with a balance (the floating "ค้าง" tag), a group row with
// no pickup (● ไม่มีจุดรับ) and a booking where one guest did not travel (the red "จองมา" tag).
// [1] the switch: Classic / Compact / Layer switch Vue's own page (no legacy ↗), the choice is legacy's (localStorage la_bt_view) both ways.
// [2] Compact and Layer, every mode (normal, Boat, Van, Re-confirm), two days: the view switch, the Programmes card, Boats running, the mode
//     cards, the Seat Lock card, the Notice, and per trip the column widths and every row: its text, the skin's classes on it and inside it,
//     its seat bars, its lock icons, its card colours (Layer) · row by row against legacy's.
// [3] a programme picked: the picked trip's card with its seat bars.
// [4] writes from inside the views, as the Classic view sends them (Compact: List in Re-confirm mode, Boat mode's auto; Layer: the zone
//     card's copy of the Re-confirm head's "all"), then legacy's redrawn day and Vue's compared row by row (§afterSave).
import fs from 'node:fs';
import path from 'node:path';
import { open, goView, ROOT } from './_harness.mjs';
import { installFake, forgetLegacy, settle, sameAfter, logSkipped } from './lib/fakeOpsApply.mjs';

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
  const VEH = SB_VEHICLES.filter((v) => v && v.active !== false);
  const V1 = 'veh01', V2 = 'veh02', V3 = 'veh03';
  const vans = VEH.map((v) => ({ id: v.id, name: v.name, plate: v.plate || null, capacity: +v.capacity || 0, ownership: v.ownership || 'own', driver: null, driver_phone: null, active: true }));
  const grp = (rid, date, n, van, ret) => ({ id: 'vg' + n + '-' + rid + '-' + date, number: n, van_id: van || null, return_van_id: ret || null });
  const main = (p, g, sq) => ({ idx: 0, source: 'main', ...p, sequence: sq || 0, group: g || null, return_van_id: (g && g.return_van_id) || null });
  const H = (ad, chd, inf, foc) => ({ ad, chd, inf, foc, total: ad + chd + inf + foc });
  const T = D2 + 'T01:10:00Z';
  const ck = (slot, at, actual, expected) => ({ slot, checked_in_at: at, checked_in_by: 'Nok', actual_pax: actual, expected: expected ?? null, no_show: null, reason_code: '', reason_note: '', reason_at: '', events: [] });
  const aboard = (n, o) => Object.assign({ booked: H(n, 0, 0, 0), lost: { ...H(0, 0, 0, 0), unalloc: 0, ns: 0, cxl: 0, self_pier: 0 }, left: H(n, 0, 0, 0), on_board: n, expected: n, void: null,
    self_pier_note: null, self_add: null, reinstated: false, van_ns_pax: 0, tally: { van: { no_show: 0, cxl: 0, total: 0 }, pier: { no_show: 0, cxl: 0, total: 0 } },
    summary: { booked: n, van_no_show: 0, pier_no_show: 0, no_show: 0, stage: '', at: '', reason_text: '' }, has_arrange: true }, o || {});
  let seq = 0;
  const bk = (o) => {
    seq++;
    const id = 'srv-' + seq, ext = 'BK-T7K' + String(100 + seq);
    return Object.assign({ id, external_id: ext, code: ext, status: 'confirmed', version: 3, agent_id: ags[seq % ags.length].id, voucher_ref: 'VC7' + seq,
      lead_pax: 'Guest ' + seq, hotel_name: 'Hotel ' + seq, room_number: '', pickup_area_id: areaPK && areaPK.id, pickup_area: areaPK && areaPK.name, pickup_zone: 'PK',
      pickup_self: false, total: 1500 * seq, passengers: [], add_ons: [], payment_state: 'none', guide_english: false, reconfirm: null, trips: [] }, o);
  };
  const trip = (rid, date, pax, ops, x) => Object.assign({ id: 't' + (seq + 1) + rid + date, route_id: rid, service_date: date, booking_mode: 'seat', pax, pax_total: Object.values(pax).reduce((a, b) => a + b, 0),
    zone: 'PK', pickup_text: '07:15-07:30', subtotal: 0, operations: Object.assign({ boat_id: null, boat_splits: [], van_parts: [], van_parts_version: 4 }, ops) }, x || {});
  const gA1 = grp(rA.id, D1, 1, V1), gA2 = grp(rA.id, D1, 2, null), gC1 = grp(rC.id, D1, 1, V1, V2), gA1b = grp(rA.id, D2, 1, V1);
  const B = [];
  B.push(bk({ lead_pax: 'Anna Smith', room_number: '101', drop: { separate: true, name: 'Airport', self_return: false },
    trips: [trip(rA.id, D1, { ad_fr: 2, chd_fr: 1 }, { boat_id: 'b1', pickup_final_text: '07:20', van_parts: [main({ ad: 2, chd: 1 }, gA1, 1)] })] }));
  B.push(bk({ lead_pax: 'Boris Ivanov', passengers: [{ name: 'Olga' }, { name: 'Ivan' }, { name: 'Pavel' }],
    trips: [trip(rA.id, D1, { ad_fr: 4 }, { boat_id: 'b1', van_parts: [main({ ad: 2 }, gA1, 2),
      { idx: 1, source: 'alt_pickup', ad: 2, sequence: 1, group: gA2, return_van_id: null, alt: { alt_who: 'Olga', pick_area_id: areaKL && areaKL.id, pick_hotel: 'Seaview KL', pick_zone: 'KL', pick_time: '06:40', pick_time_end: null, pick_at_pier: false } }] })] }));
  B.push(bk({ lead_pax: 'Chen Wei', pickup_self: true, hotel_name: '', pickup_zone: 'NoTransfer', pickup_area_id: null, pickup_area: '',
    trips: [trip(rA.id, D1, { ad_th: 2 }, { boat_id: 'b2' }, { zone: 'NoTransfer', pickup_text: '' })] }));
  B.push(bk({ lead_pax: 'Cara Nogroup', trips: [trip(rA.id, D1, { ad_fr: 2 }, { boat_id: 'b2' })] }));
  B.push(bk({ lead_pax: 'Dora Cancel', status: 'cancelled', cancellation: { charge_type: 'none', note: 'Guest sick' }, cancellation_reason: 'Guest sick', trips: [trip(rA.id, D1, { ad_fr: 3 }, {})] }));
  B.push(bk({ lead_pax: 'Eva Charter', voucher_ref: 'CH-55', trips: [trip(rB.id, D1, { ad_fr: 10 }, { boat_id: 'b8' }, { booking_mode: 'charter', charter_boat_id: 'b8' })] }));
  B.push(bk({ lead_pax: 'Frank Foc', room_number: '7B', payment_state: 'partial', invoice: { id: 'inv-7', number: 'INV-7K7', kind: 'booking', fee_type: null, status: 'partial', total: 9000, paid: 2500, balance: 6500, received: 2500 },
    trips: [trip(rC.id, D1, { ad_fr: 2, foc: 1 }, { boat_id: 'b11', van_parts: [main({ ad: 2, foc: 1 }, gC1, 1)] })] }));
  B.push(bk({ lead_pax: 'Gina Wait', status: 'pending_approval', approvals: [{ kind: 'approval', status: 'pending', over_capacity: true, over_total: 2, days: [{ route_id: rC.id, service_date: D1, need: 2, over_by: 2 }] }], trips: [trip(rC.id, D1, { ad_fr: 2 }, {})] }));
  B.push(bk({ lead_pax: 'Hugo Nobody', hotel_name: '', trips: [trip(rC.id, D2, { ad_fr: 3 }, {})] }));
  // D2 · Ida is in group 1 with no pickup (the group header's ● ไม่มีจุดรับ) · Kai: one guest did not show up at the pier (aboard.left)
  B.push(bk({ lead_pax: 'Ida Boat', hotel_name: '', trips: [trip(rA.id, D2, { ad_fr: 2 }, { boat_id: 'b2', van_parts: [main({ ad: 2 }, gA1b, 1)] })] }));
  B.push(bk({ lead_pax: 'Jin Novan', room_number: '12', trips: [trip(rA.id, D2, { ad_fr: 1, chd_fr: 1 }, { boat_id: 'b2', van_parts: [main({ ad: 1, chd: 1 }, null, 0)] }, { pickup_text: '07:30-07:45' })] }));
  B.push(bk({ lead_pax: 'Kai Three', trips: [trip(rA.id, D2, { ad_fr: 3 }, { boat_id: 'b2', checkins: { van: [ck(0, T, 3)], pier: [ck(0, T, 2, 3)] }, turn_back: null },
    { aboard: aboard(3, { lost: { ...H(1, 0, 0, 0), unalloc: 0, ns: 1, cxl: 0, self_pier: 0 }, left: H(2, 0, 0, 0), on_board: 2, expected: 2,
      summary: { booked: 3, van_no_show: 0, pier_no_show: 1, no_show: 1, stage: 'pier', at: '08:10', reason_text: 'ไม่มาที่ท่า · late' } }) })] }));
  B.push(bk({ lead_pax: 'Sam Self', pickup_self: true, hotel_name: 'Sea Inn', trips: [trip(rA.id, D2, { ad_fr: 2 }, { boat_id: 'b2' })] }));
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
      warnings: { boat: { bookings: 0, pax: 0, by_route: [] }, van: { bookings: 1, pax: 2, by_route: [{ route_id: rA.id, pax: 2 }] }, reconfirm: { bookings: 5, pax: 16, by_route: [{ route_id: rA.id, pax: 11 }, { route_id: rC.id, pax: 3 }, { route_id: rB.id, pax: 10 }] } },
      ovn_holds: [], cancelled_trip: { bookings: 0, pax: 0, pending: 0, by_route: [] } },
    [D2]: { date: D2, land: false, day: { bookings: 5, pax: H(12, 1, 0, 0), pending_approval: { bookings: 0, pax: 0 } },
      routes: [
        route(rA, { bookings: 4, pax: H(8, 1, 0, 0), seat_pax: 9, rows: [row(B[9], rA.id, D2), row(B[10], rA.id, D2), row(B[11], rA.id, D2), row(B[12], rA.id, D2)], boats: [boatRow(bA2, 9, { ad: 8, chd: 1, inf: 0, foc: 0 })] }),
        route(rC, { bookings: 1, pax: H(3, 0, 0, 0), seat_pax: 3, rows: [row(B[8], rC.id, D2)], unassigned: { boat: { bookings: 1, pax: 3 }, van: { bookings: 1, pax: 3 } } }),
      ],
      warnings: { boat: { bookings: 1, pax: 3, by_route: [{ route_id: rC.id, pax: 3 }] }, van: { bookings: 3, pax: 8, by_route: [{ route_id: rC.id, pax: 3 }, { route_id: rA.id, pax: 5 }] }, reconfirm: { bookings: 0, pax: 0, by_route: [] } },
      ovn_holds: [], cancelled_trip: { bookings: 0, pax: 0, pending: 0, by_route: [] } },
  };
  const DEP = { [D1]: [[rA, bA1], [rA, bA2], [rB, bB, true], [rC, bC]], [D2]: [[rA, bA2], [rC, bC]] };
  const booked = { [D1]: { [rA.id]: 11, [rB.id]: 10, [rC.id]: 3 }, [D2]: { [rA.id]: 9, [rC.id]: 3 } };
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
  const zoneVans = (z) => VEH.filter((v) => (v.zoneBase || 'PK') === z).map((v) => v.id);
  const pool = (out) => ({ outbound: out, return_by_zone: { PK: zoneVans('PK'), KL: zoneVans('KL') } });
  const board = {
    [D1]: { date: D1, routes: [{ route_id: rA.id, pool: pool([V1, V2]), unassigned: { bookings: 1, pax: 2 }, return_unarranged: [{ booking_id: B[0].id, pax: 3 }] }, { route_id: rC.id, pool: pool([V1, V3]), return_unarranged: [] }] },
    [D2]: { date: D2, routes: [{ route_id: rA.id, pool: pool([V1, V2]), return_unarranged: [] }, { route_id: rC.id, pool: pool([V3]), return_unarranged: [] }] },
  };
  Object.keys(TRIPS).forEach((k) => { delete TRIPS[k]; });
  Object.keys(DEP).forEach((d) => { TRIPS[d] = {}; DEP[d].forEach(([r, b, ch]) => { TRIPS[d][b.id] = ch ? { route: r.id, type: 'charter', booked: 0, charterBookingId: B[5].external_id } : { route: r.id, type: 'normal', booked: 0 }; }); });
  if (typeof BOAT_CAP_OVR !== 'undefined') Object.keys(BOAT_CAP_OVR).forEach((k) => { delete BOAT_CAP_OVR[k]; });
  SB_BOOKINGS.length = 0;
  if (typeof SB_SEAT_LOCKS !== 'undefined') SB_SEAT_LOCKS.length = 0;
  if (typeof SB_INVOICES !== 'undefined') SB_INVOICES.length = 0;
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
  // the write side: every write recorded, applied by the fake server (§afterSave), __reply decides a refusal
  window.__sent = []; window.__fails = []; window.__wrote = []; window.__reply = null;
  const send = (m, p, b, h) => {
    window.__sent.push({ m, p, b: JSON.parse(JSON.stringify(b ?? null)), h: Object.assign({}, h || {}) });
    const r = window.__reply ? window.__reply(m, p, b) : {};
    if (r instanceof Error) return Promise.reject(r);
    const a = window.__fake.apply(m, p, b);
    return Promise.resolve(JSON.parse(JSON.stringify(a !== undefined ? a : r)));
  };
  O.call = (m, p, b, h) => send(m, p, b, h);
  O.post = (p, b) => send('POST', p, b, {});
  O.patch = (p, b) => send('PATCH', p, b, {});
  O.del = (p) => send('DELETE', p, undefined, {});
  O.bookingWrite = (m, p, bkx, b) => send(m, p, b, bkx && bkx.opsVersion != null ? { 'If-Match': '"' + bkx.opsVersion + '"' } : {});
  O.fail = (title, e) => { window.__fails.push(title + ' · ' + (e && e.message)); };
  const w0 = O.wrote; O.wrote = (k) => { window.__wrote.push(k); return w0(k); };
  window.__fake.use({ B, byTrip, avail, board, vanGroups: window.__fake.groupsOf(B) }, { row: (b, t) => row(b, t.route_id, t.service_date) });
  try { localStorage.setItem('la_bt_view', 'classic'); } catch (_) {}
  return { D1, D2, routes: [rA.id, rB.id, rC.id], rA: rA.id, rC: rC.id };
});
console.log('days', fx.D1, fx.D2, '· routes', fx.routes.join(','));

const dialogs = [];
let accept = true;
page.on('dialog', (d) => { dialogs.push(d.type() + ': ' + d.message()); void (accept || d.type() === 'alert' ? d.accept() : d.dismiss()); });
const reset = () => page.evaluate(() => { window.__sent = []; window.__fails = []; window.__wrote = []; window.__reply = null; window.__log = []; }).then(() => { dialogs.length = 0; accept = true; });
const reqStr = (a) => a.map((r) => r.m + ' ' + r.p + ' ' + (r.h['If-Match'] || '-') + ' ' + JSON.stringify(r.b)).join(' ‖ ');

const MODES = { '': [false, false, false], boat: [true, false, false], van: [false, true, false], rc: [false, false, true] };
/** legacy's By trip on a day, in a view (legacy btcSet: its key, its body classes, its redraw and skin pass) and a mode */
async function legacyDay(d, view, mode, route) {
  await forgetLegacy(page);
  await goView(page, 'booking', 400);
  await page.evaluate(([dd, v, m, rid, routes]) => {
    try { localStorage.setItem('la_bt_view', v); } catch (_) {}
    laBookingState({ tab: 'bytrip', date: dd, route: rid || null }); try { _bkV2T2Pier = 'all'; _bkV2T2Family = ''; _bkV2T2Q = ''; _bkV2T2Sort = { col: '', dir: 'asc' }; } catch (_) {}
    _bkV2.boatAssignMode = m[0]; _bkV2.vanAssignMode = m[1]; _bkV2.reconfirmMode = m[2]; window._bkV2VanSel = {};
    window.btcSet(v);
    return m[1] ? Promise.all(routes.map((r) => window.laOps.vans.load(dd, r))).then(() => bookingV2Render()) : null;
  }, [d, view, MODES[mode], route || '', fx.routes]);
  await page.waitForTimeout(1200);
  for (let i = 0; i < 3; i++) { await page.evaluate(() => bookingV2Render()); await page.waitForTimeout(500); }
}
/** Vue's By trip on a day, the view picked with its own switch, a mode with its own card */
async function vueDay(d, view, mode, route) {
  await forgetLegacy(page);
  await goView(page, 'booking-vue', 400);
  await page.evaluate((dd) => window.laVue._test.byTrip(dd), d);
  await page.waitForFunction((dd) => !!document.querySelector('#bkvue-host .t2-shell') && document.querySelector('#bkvue-host .bt-dmo input')?.value === dd, d, { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(500);
  await page.evaluate((v) => document.querySelector('#bkvue-host .btc-tg button[data-v="' + v + '"]').click(), view);
  await page.waitForTimeout(300);
  for (const k of ['boat', 'van', 'rc']) {
    const on = await page.evaluate((kk) => !!document.querySelector('#bkvue-host .bt-mc[data-mode="' + kk + '"]')?.classList.contains('on'), k);
    if (on !== (mode === k)) { await page.evaluate((kk) => document.querySelector('#bkvue-host .bt-mc[data-mode="' + kk + '"]').click(), k); await page.waitForTimeout(600); }
  }
  if (route) { await page.evaluate((rid) => { const t = [...document.querySelectorAll('#bkvue-host .btc-bt .t, #bkvue-host .bt-tgp')].find((x) => x.getAttribute('title')?.startsWith(rid)); t?.click(); }, route); await page.waitForTimeout(500); }
}

/** what a host shows, read the same way on both: each part's text, the skin's classes on it and inside it (marker classes legacy's pass
    leaves to know what it has done are left out), its seat bars (title, part widths), its lock icons; per trip the column widths and
    every visible row with Layer's card colours */
const read = (host) => page.evaluate((h) => {
  const N = (s) => String(s || '').replace(/\s+/g, ' ').replace(/ ?↗/g, '').trim();
  const R = document.querySelector(h); if (!R) return null;
  const MARK = new Set(['btc-done', 'btc-cw', 'btc-tb', 'btc-gn', 'btc-ol', 'btc-nb', 'btc-tmd', 'btc-np', 'btc-sc', 'btc-vb', 'btc-vg', 'btc-fcs', 'ly-done']);
  /* Classic parts Vue does not draw yet (gaps of the Classic port, not of Compact / Layer; Classic's tests read around them too): a
     group header's drag handle and its §vanBoatSplit boat chips outside Van mode, a self-arrive booking's "🚶 มาเอง · ส่งกลับ" tag
     after the lead name, and a waiting row's hold / total / VC / approve cells (t_vue7a reads cells 0-10 of it). Left out on both
     sides, the same way, before reading. */
  const skip = (el) => { if (!el) return; el.setAttribute('data-t7k-skip', '1'); el.style.display = 'none'; };
  R.querySelectorAll('tr[data-grp]:not(.vgb) .grp-grab').forEach(skip);
  R.querySelectorAll('tr[data-grp]:not(.vgb) span[title^="รถคันนี้ส่งขึ้นเรือ"]').forEach((s) => skip(s.parentElement));
  R.querySelectorAll('tr.t2-row > td.t2-cu span').forEach((s) => { if (/^🚶 มาเอง · /.test(s.textContent.trim()) && !s.children.length) skip(s); });
  R.querySelectorAll('tr.t2-pnrow').forEach((tr) => [...tr.children].forEach((td, i) => { if (i >= 14) skip(td); }));
  const live = (e) => !e.closest('[data-t7k-skip]');
  // the same kind of Classic gap: legacy paints the lead name in its re-confirm status colour (rcStateColor, the colours staff pick, kept
  // in legacy's own settings), which Compact turns into a bar (btc-rc); Vue's Classic does not paint the name, so neither has the bar
  const GAP = new Set(['btc-rc']);
  const K = (el) => [...el.classList].filter((c) => /^(btc|ly)-/.test(c) && !MARK.has(c) && !GAP.has(c)).sort().join('.');
  const sub = (el) => [...el.querySelectorAll('*')].filter(live).map(K).filter(Boolean).join(',');
  const bars = (el) => [...el.querySelectorAll('.btc-tbar,.btc-sbar,.btc-bbar,.btc-vbar')].map((b) => (b.getAttribute('title') || '') + '[' + [...b.children].map((i) => (i.getAttribute('class') || '') + ':' + (parseFloat(i.style.width) || 0).toFixed(1)).join('/') + ']').join(' ');
  const lki = (el) => [...el.querySelectorAll('svg.btc-lki')].filter(live).length;
  const vars = (el) => ['--lyc', '--lyb', '--lybg', '--agc'].map((k) => el.style.getPropertyValue(k).trim()).filter(Boolean).join(',');
  const line = (el) => [N(el.innerText), '{' + K(el) + '}', '<' + sub(el) + '>', bars(el), lki(el) ? 'lki' + lki(el) : '', vars(el)].filter((x) => x && x !== '{}' && x !== '<>').join(' ');
  const tg = R.querySelector('.bt-hdtop .btc-tg');
  const toggle = tg ? [tg.getAttribute('data-v')].concat([...tg.querySelectorAll('button')].map((b) => b.dataset.v + (b.classList.contains('on') ? '*' : '') + ' ' + b.title)) : [];
  const prog = [...R.querySelectorAll('.bt-pgbody > div')].map(line);
  const bt = R.querySelector('.bt-boat');
  const boats = !bt ? [] : bt.querySelector('.btc-bt') ? [...bt.querySelectorAll('.btc-bt .h, .btc-bt .r, .btc-bt .b, .btc-bt .x')].map((x) => (x.classList.contains('r') ? 'TRIP ' + x.parentElement.getAttribute('title') + ' ' : '') + line(x))
    : [line(bt)];
  const modes = [...R.querySelectorAll('.bt-mc')].map((b) => N(b.innerText) + ' ' + [...b.classList].sort().join('.'));
  const lock = [...R.querySelectorAll('.bt-lockc .bt-ct, .bt-lockc .bt-lkl')].map((x) => N(x.innerText) + ' ' + (lki(x) ? 'lki' + lki(x) : ''));
  const vans = [...R.querySelectorAll('.bt-vans .bt-vgrid > div')].map(line);
  const notice = [...R.querySelectorAll('.bt-ncb .btc-nt .h, .bt-ncb .btc-nt .r, .bt-ncb .bt-nc')].map(line);
  const trips = [...R.querySelectorAll('.t2-trip')].map((tp) => {
    const out = ['COLS ' + [...tp.querySelectorAll('col')].map((c) => c.style.width).join(',')];
    tp.querySelectorAll('tbody > tr').forEach((tr) => {
      if (getComputedStyle(tr).display === 'none') return;
      if (tr.classList.contains('t2-paxrow')) return;
      out.push(line(tr));
    });
    return out;
  });
  return { toggle, prog, boats, modes, lock, vans, notice, trips };
}, host);
const cmp = (label, L, V) => {
  const a = JSON.stringify(L), b = JSON.stringify(V);
  if (a === b) { ok(true, label); return; }
  const la = Array.isArray(L) ? L : [L], vb = Array.isArray(V) ? V : [V];
  let shown = 0;
  for (let i = 0; i < Math.max(la.length, vb.length) && shown < 6; i++) if (JSON.stringify(la[i]) !== JSON.stringify(vb[i])) { console.log('      [' + i + ']\n        legacy: ' + String(JSON.stringify(la[i])).slice(0, 900) + '\n        vue:    ' + String(JSON.stringify(vb[i])).slice(0, 900)); shown++; }
  ok(false, label);
};
const compare = (tag, L, V) => {
  ok(!!L && !!V, tag + ' · both drew By trip');
  if (!L || !V) return;
  cmp(tag + ' · the view switch: ' + V.toggle[0], L.toggle, V.toggle);
  cmp(tag + ' · Programmes (' + V.prog.length + ' lines)', L.prog, V.prog);
  cmp(tag + ' · Boats running (' + V.boats.length + ' lines)', L.boats, V.boats);
  cmp(tag + ' · mode cards', L.modes, V.modes);
  cmp(tag + ' · Seat Lock card', L.lock, V.lock);
  cmp(tag + ' · VANS card (' + V.vans.length + ' vans)', L.vans, V.vans);
  cmp(tag + ' · Notice (' + V.notice.length + ' lines)', L.notice, V.notice);
  cmp(tag + ' · trips: ' + V.trips.length, L.trips.length, V.trips.length);
  for (let i = 0; i < Math.max(L.trips.length, V.trips.length); i++) cmp(tag + ' · trip ' + (i + 1) + ', row by row (' + (V.trips[i] || []).length + ' lines)', L.trips[i], V.trips[i]);
};

console.log('[1] the view switch is Vue\'s own (no legacy ↗), the choice is legacy\'s key both ways');
{
  await vueDay(fx.D1, 'classic', '');
  await page.evaluate(() => { _bkV2.tab = 'cal'; _bkV2.filterDate = null; });
  await page.evaluate(() => document.querySelector('#bkvue-host .btc-tg button[data-v="compact"]').click());
  await page.waitForTimeout(500);
  const st = await page.evaluate(() => [document.querySelector('.nav-item.active')?.dataset.view, document.querySelector('#bkvue-host .bkvue-bytrip')?.className, localStorage.getItem('la_bt_view'), document.body.classList.contains('btc'), document.body.classList.contains('btl'), document.querySelector('#bkvue-host .btc-tg')?.getAttribute('data-v'), !!document.querySelector('#bkvue-host .btc-bt')].join(' | '));
  ok(st === 'booking-vue | bkvue-bytrip btc | compact | true | false | compact | true', 'Compact switches the Vue page, stays on it, keeps the choice (la_bt_view, body.btc): ' + st);
  await page.evaluate(() => document.querySelector('#bkvue-host .btc-tg button[data-v="layer"]').click());
  await page.waitForTimeout(400);
  const st2 = await page.evaluate(() => [document.querySelector('.nav-item.active')?.dataset.view, document.querySelector('#bkvue-host .bkvue-bytrip')?.className, localStorage.getItem('la_bt_view'), document.body.classList.contains('btl'), document.querySelectorAll('#bkvue-host tr.ly-zh').length > 0].join(' | '));
  ok(st2 === 'booking-vue | bkvue-bytrip btc btl | layer | true | true', 'Layer: ' + st2);
  ok(await page.evaluate(() => !!document.getElementById('bkvue-btc-style') && document.getElementById('bkvue-btc-style').textContent.includes('#bkvue-host .bkvue-bytrip.btl ') && !document.getElementById('bkvue-btc-style').textContent.includes('body.btc #view-booking')),
    'legacy\'s Compact / Layer stylesheet is in Vue\'s host, re-scoped to it');
  // chosen in legacy, Vue opens in it (and back)
  await legacyDay(fx.D1, 'compact', '');
  await vueDay(fx.D1, 'compact', '');
  await page.evaluate(() => { localStorage.setItem('la_bt_view', 'layer'); });
  await goView(page, 'booking', 300); await goView(page, 'booking-vue', 300);
  await page.evaluate((dd) => window.laVue._test.byTrip(dd), fx.D1); await page.waitForTimeout(600);
  ok(await page.evaluate(() => document.querySelector('#bkvue-host .btc-tg')?.getAttribute('data-v')) === 'layer', 'a view chosen on legacy\'s page opens Vue\'s in it');
}

let n = 2;
for (const view of ['compact', 'layer']) {
  for (const d of [fx.D1, fx.D2]) {
    for (const mode of ['', 'boat', 'van', 'rc']) {
      const tag = view + ' · ' + d + ' · ' + (mode || 'normal');
      console.log('[' + n + '] ' + tag);
      await legacyDay(d, view, mode);
      const L = await read('#bkv2-host');
      await vueDay(d, view, mode);
      const V = await read('#bkvue-host');
      compare(tag, L, V);
    }
    n++;
  }
}

console.log('[' + n + '] a programme picked: its trip card with the seat bars, Compact');
for (const view of ['compact', 'layer']) {
  await legacyDay(fx.D1, view, '');
  await page.evaluate((r) => { bookingV2Tab2SetRoute(r); }, fx.rA);
  await page.waitForTimeout(900);
  const L = await read('#bkv2-host');
  await vueDay(fx.D1, view, '');
  await page.evaluate(() => [...document.querySelectorAll('#bkvue-host .bt-pgv')].find((v) => v.getAttribute('title')?.startsWith('Speedboat') && v.innerText.includes('08:30'))?.click());
  await page.waitForTimeout(500);
  const V = await read('#bkvue-host');
  ok(V.boats.join(' ').includes('btc-sbar'), view + ' · the picked trip\'s card has its seat bar');
  compare(view + ' · picked', L, V);
}
n++;

console.log('[' + n + '] writes from inside the views, as Classic sends them; the redrawn day, legacy vs Vue');
const drawn = async (host) => { const r = await read(host); return r ? [].concat(r.prog, r.boats, r.notice, ...r.trips) : null; };
async function same(name, day, view, mode, act, opt = {}) {
  await legacyDay(day, view, mode);
  await reset(); accept = opt.accept !== false;
  const L0 = await drawn('#bkv2-host');
  await act('#bkv2-host');
  await page.waitForTimeout(900);
  const Ld = dialogs.slice(), Ls = await page.evaluate(() => window.__sent);
  const readL = await settle(page, '#bkv2-host', { echo: true });
  // legacy draws its skin again after the redraw (its MutationObserver pass): one more frame
  await page.waitForTimeout(400);
  const La = await drawn('#bkv2-host');
  await vueDay(day, view, mode);
  await reset(); accept = opt.accept !== false;
  await act('#bkvue-host');
  await page.waitForTimeout(1100);
  const Vd = dialogs.slice(), Vs = await page.evaluate(() => window.__sent), wrote = await page.evaluate(() => window.__wrote);
  await logSkipped(page, name);
  const readV = await settle(page, '#bkvue-host');
  sameAfter(ok, name, { L0, La, Va: await drawn('#bkvue-host'), expect: opt.expect, readL, readV });
  ok(Ld.join('|') === Vd.join('|'), name + ' · the same questions: ' + (Vd.join(' / ') || '(none)') + (Ld.join('|') === Vd.join('|') ? '' : '\n        legacy: ' + Ld.join(' / ')));
  ok(Ls.length > 0 && reqStr(Ls) === reqStr(Vs), name + ' · the same requests: ' + reqStr(Vs) + (reqStr(Ls) === reqStr(Vs) ? '' : '\n        legacy: ' + reqStr(Ls)));
  ok(wrote.length > 0, name + ' · Vue said it wrote (' + wrote.join(',') + ')');
}
const clickIn = (js) => async (h) => { await page.evaluate(([j, hh]) => { const el = eval(j); if (!el) throw new Error('not found: ' + j + ' in ' + hh); el.click(); }, [js, h]); };
const rcBtn = (lead, text) => `(() => { const tr = [...document.querySelectorAll(hh + ' tr.t2-row')].find((t) => t.innerText.includes(${JSON.stringify(lead)})); return tr && [...tr.querySelectorAll('button')].find((b) => b.innerText.trim() === ${JSON.stringify(text)}); })()`;
await same('Compact · List on a row (Re-confirm mode)', fx.D1, 'compact', 'rc', clickIn(rcBtn('Anna Smith', 'List')), { expect: (a) => a.some((l) => l.includes('Anna Smith') && l.includes('✓ list')) });
await same('Compact · Boat mode\'s auto', fx.D2, 'compact', 'boat',
  clickIn(`[...document.querySelectorAll(hh + ' .t2-trip')].find((t) => t.innerText.includes('Hugo Nobody')).querySelector('thead [data-bm="auto"], thead button[onclick*="AutoAssign"], thead th.t2-bst button')`));
await same('Layer · "all" in the zone card\'s column heads (Re-confirm mode)', fx.D1, 'layer', 'rc',
  clickIn(`[...document.querySelectorAll(hh + ' tr.ly-cols')].find((t) => t.closest('.t2-trip').innerText.includes('Anna Smith')).querySelector('button')`),
  { expect: (a) => a.some((l) => l.includes('Boris Ivanov') && l.includes('✓ list')) });

await page.evaluate(() => { try { localStorage.setItem('la_bt_view', 'classic'); document.body.classList.remove('btc', 'btl'); } catch (_) {} });
const real = errors.filter((e) => /^pageerror:|\[laVue\]|render failed/.test(e));
ok(real.length === 0, 'no page or Vue errors' + (real.length ? ': ' + real.slice(0, 3).join(' · ') : ''));
await close();
console.log(fails ? '\n✖ ' + fails + ' failed' : '\n✓ ผ่านทุกข้อ');
process.exit(fails ? 1 : 0);
