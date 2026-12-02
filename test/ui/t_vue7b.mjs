// t_vue7b · Booking › By trip · date in Vue (§vue7b): the boat writes against legacy's, on the SAME fake server
//   npm run build:vue && node test/ui/t_vue7b.mjs
// The day answers are t_vue7a's (two days) plus a third: a booking split across two boats, one on a boat with a van, one on no boat
// and one on the other boat. laOps.call / post / fail / wrote are replaced by a recorder that answers what the step wants (a yes, a
// 409 with a code). For each write: legacy's question and request, then Vue's, compared (method / path / If-Match / body), then Vue
// reads the day again after a yes and a refusal changes nothing. Covered: the row's boat picker (its text, assign / change / ×, a split
// booking's question, guaranteed_boat → reason → promise_reason, boat_full → raise_capacity), Boat mode drawn row by row like legacy's,
// its auto (POST …/auto-assign, no_boats in legacy's alert), ✕ ถอดทั้งลำ (incl. a guaranteed booking kept), รวมกลับ, the ticks and
// the bulk bar (legacy never draws its bar: its request is bookingV2BoatAssignSelected's); what stays legacy's opens legacy By trip.
// §afterSave: the fake server applies each yes to its data (test/ui/lib/fakeOpsApply.mjs, as operation-backend does); both sides start
// from the same data, and after the save legacy's redrawn day and Vue's are compared line by line (the cards and every trip's rows),
// and the change must show where the write puts it (the row's boat, the boat's count).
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
  const D1 = day(5), D2 = day(6), D3 = day(7);
  const fam = (rid) => (typeof bookingV2RouteFamily === 'function' && bookingV2RouteFamily(rid)) || null;
  const isLand = (r) => typeof laIsLandRoute === 'function' && laIsLandRoute(r);
  const byName = (re) => ROUTES.find((r) => re.test(r.name) && !isLand(r.id));
  const rA = byName(/Similan Islands by Speedboat/), rB = byName(/Similan Islands - PG/), rC = byName(/Phi Phi Bamboo by Speedboat/);
  const boat = (id) => BOATS.find((b) => b.id === id);
  const [bA1, bA2, bB, bC] = ['b1', 'b2', 'b8', 'b11'].map(boat);
  const ags = SB_AGENTS.filter((a) => a && a.id && a.name).slice(0, 4);
  const areas = (typeof SB_PICKUP_AREAS !== 'undefined' ? SB_PICKUP_AREAS : []).filter((a) => a && a.id && a.name);
  const areaPK = areas.find((a) => a.zone === 'PK') || areas[0], areaKL = areas.find((a) => a.zone === 'KL') || areas[1] || areas[0];
  const vans = [{ id: 'v-love3', name: 'Love3', plate: '30-1234', driver: 'Somchai', driver_phone: '0812345678', active: true }, { id: 'v-love7', name: 'Love7', plate: '30-5678', active: true }];
  const grp = (n, van, ret) => ({ id: 'g' + n + van, number: n, van_id: van, return_van_id: ret || null });
  const main = (p, g, seq) => ({ idx: 0, source: 'main', ...p, sequence: seq || 0, group: g || null, return_van_id: (g && g.return_van_id) || null });
  let seq = 0;
  const bk = (o) => {
    seq++;
    const id = 'srv-' + seq, ext = 'BK-T7A' + String(100 + seq);
    return Object.assign({ id, external_id: ext, code: ext, status: 'confirmed', version: 3, agent_id: ags[seq % ags.length].id, voucher_ref: 'VC7' + seq,
      lead_pax: 'Guest ' + seq, hotel_name: 'Hotel ' + seq, room_number: '', pickup_area_id: areaPK && areaPK.id, pickup_area: areaPK && areaPK.name, pickup_zone: 'PK',
      pickup_self: false, total: 1500 * seq, passengers: [], add_ons: [], payment_state: 'none', guide_english: false, trips: [] }, o);
  };
  const trip = (rid, date, pax, ops, x) => Object.assign({ id: 't' + (seq + 1) + rid + date, route_id: rid, service_date: date, booking_mode: 'seat', pax, pax_total: Object.values(pax).reduce((a, b) => a + b, 0),
    zone: 'PK', pickup_text: '07:15-07:30', subtotal: 0, operations: Object.assign({ boat_id: null, boat_splits: [], van_parts: [] }, ops) }, x || {});
  const g1 = grp(1, 'v-love3', 'v-love7'), g2 = grp(2, 'v-love7'), g3 = grp(1, 'v-love3');
  const B = [];
  // D1 · Similan by Speedboat
  B.push(bk({ lead_pax: 'Anna Smith', room_number: '101', guide_english: true, special_meals_veg: 1, notes: 'Window seat please', drop: { separate: true, name: 'Airport', self_return: false },
    trips: [trip(rA.id, D1, { ad_fr: 2, chd_fr: 1 }, { boat_id: 'b1', pickup_final_text: '07:20', van_parts: [main({ ad: 2, chd: 1 }, g1, 1)] })] }));
  B.push(bk({ lead_pax: 'Boris Ivanov', passengers: [{ name: 'Olga' }, { name: 'Ivan' }, { name: 'Pavel' }], add_ons: [{ type: 'longtail-join', label: 'Longtail Join', qty: 1 }],
    trips: [trip(rA.id, D1, { ad_fr: 4 }, { boat_id: 'b1', van_parts: [main({ ad: 2 }, g1, 2),
      { idx: 1, source: 'alt_pickup', ad: 2, sequence: 1, group: g2, alt: { alt_who: 'Olga', pick_area_id: areaKL && areaKL.id, pick_hotel: 'Seaview KL', pick_zone: 'KL' } }] })] }));
  B.push(bk({ lead_pax: 'Chen Wei', pickup_self: true, hotel_name: '', pickup_zone: 'NoTransfer', pickup_area_id: null, pickup_area: '',
    trips: [trip(rA.id, D1, { ad_th: 2 }, { boat_id: 'b2' }, { zone: 'NoTransfer', pickup_text: '' })] }));
  B.push(bk({ lead_pax: 'Dora Cancel', status: 'cancelled', cancellation: { charge_type: 'none', note: 'Guest sick' }, cancellation_reason: 'Guest sick', trips: [trip(rA.id, D1, { ad_fr: 3 }, {})] }));
  // D1 · Similan PG · a charter on its own boat
  B.push(bk({ lead_pax: 'Eva Charter', voucher_ref: 'CH-55', trips: [trip(rB.id, D1, { ad_fr: 10 }, { boat_id: 'b8' }, { booking_mode: 'charter', charter_boat_id: 'b8' })] }));
  // D1 · Phi Phi by Speedboat · a van with a return van, and one waiting for approval
  B.push(bk({ lead_pax: 'Frank Foc', room_number: '7B', payment_state: 'invoiced', invoice: { id: 'inv-6', number: 'INV-6', kind: 'booking', status: 'issued', total: 9000, paid: 0, balance: 9000, received: 0 }, trips: [trip(rC.id, D1, { ad_fr: 2, foc: 1 }, { boat_id: 'b11', van_parts: [main({ ad: 2, foc: 1 }, grp(1, 'v-love3', 'v-love7'), 1)] })] }));
  B.push(bk({ lead_pax: 'Gina Wait', status: 'pending_approval', approvals: [{ kind: 'approval', status: 'pending', over_capacity: true, over_total: 2, days: [{ route_id: rC.id, service_date: D1, need: 2, over_by: 2 }] }], trips: [trip(rC.id, D1, { ad_fr: 2 }, {})] }));
  // D2 · no boat, no van · and one on a boat with a van
  B.push(bk({ lead_pax: 'Hugo Nobody', hotel_name: '', trips: [trip(rC.id, D2, { ad_fr: 3 }, {})] }));
  B.push(bk({ lead_pax: 'Ida Boat', payment_state: 'paid', invoice: { id: 'inv-9', number: 'INV-9', kind: 'booking', status: 'paid', total: 13500, paid: 13500, balance: 0, received: 13500 }, trips: [trip(rA.id, D2, { ad_fr: 2 }, { boat_id: 'b2', van_parts: [main({ ad: 2 }, g3, 1)] })] }));
  B.push(bk({ lead_pax: 'Jin Novan', room_number: '12', trips: [trip(rA.id, D2, { ad_fr: 1, chd_fr: 1 }, { boat_id: 'b2', van_parts: [main({ ad: 1, chd: 1 }, null, 0)] }, { pickup_text: '07:30-07:45' })] }));
  // D3 · Boat mode: one booking split across two boats, one on Aluminous1 with a van, one on no boat, one on Artemis
  B.push(bk({ lead_pax: 'Kim Split', trips: [trip(rA.id, D3, { ad_fr: 6 }, { boat_id: 'b1', boat_splits: [{ boat_id: 'b1', ad: 4, chd: 0, inf: 0, foc: 0 }, { boat_id: 'b2', ad: 2, chd: 0, inf: 0, foc: 0 }] })] }));
  B.push(bk({ lead_pax: 'Lena One', trips: [trip(rA.id, D3, { ad_fr: 3 }, { boat_id: 'b1', van_parts: [main({ ad: 3 }, grp(1, 'v-love3'), 1)] })] }));
  B.push(bk({ lead_pax: 'Mo None', trips: [trip(rA.id, D3, { ad_fr: 2 }, {})] }));
  B.push(bk({ lead_pax: 'Nia Two', trips: [trip(rA.id, D3, { ad_fr: 1, chd_fr: 1 }, { boat_id: 'b2' })] }));
  const H = (ad, chd, inf, foc) => ({ ad, chd, inf, foc, total: ad + chd + inf + foc });
  const row = (b, rid, date) => { const amount = +b.total; const t = b.trips.find((x) => x.route_id === rid && x.service_date === date); const p = t.pax; const ad = (p.ad_fr || 0) + (p.ad_th || 0), chd = p.chd_fr || 0, foc = p.foc || 0;
    return { booking_id: b.id, code: b.code, lead_pax: b.lead_pax, trip_id: t.id, booking_mode: t.booking_mode, pax: H(ad, chd, 0, foc), lt_join_pax: 0, lt_charter_boats: 0, transfer_pax: 0, other_trips: [], other_trips_pick: null, amount, pickup_time: null, pickup_time_end: null, pickup_at_pier: false, pickup_text: t.pickup_text, vehicle_line: '', special_request: '', payment_status: '' }; };
  const zeroPrep = { languages: {}, veg: 0, vegan: 0, halal: 0, allergy: 0, large_luggage: 0, longtail_join: 0, longtail_charter: 0, transfer_pax: 0 };
  const lost0 = { ...H(0, 0, 0, 0), bookings: 0, booked: 0 };
  const route = (r, o) => Object.assign({ route_id: r.id, route_name: r.name, family_id: (fam(r.id) || {}).id || null, pier: r.pier, departs: (r.times || [])[0] || null, bookings: 0, pax: H(0, 0, 0, 0), seat_pax: 0, charter_pax: 0,
    pending_approval: { bookings: 0, pax: 0 }, prep: zeroPrep, rows: [], unassigned: { boat: { bookings: 0, pax: 0 }, van: { bookings: 0, pax: 0 } }, boats: [], cancelled: null, cancelled_trip: { bookings: 0, pax: H(0, 0, 0, 0), pending: 0 }, checkin_lost: lost0 }, o);
  const boatRow = (b, pax, bd, o) => Object.assign({ boat_id: b.id, boat_name: b.name, pax, pax_by_type: bd, capacity: +b.cap, over: false, over_by: 0, ovn_hold: null, charter: false }, o || {});
  const byTrip = {
    [D1]: { date: D1, land: false, day: { bookings: 6, pax: H(23, 1, 0, 1), pending_approval: { bookings: 1, pax: 2 } },
      routes: [
        route(rA, { bookings: 3, pax: H(8, 1, 0, 0), seat_pax: 9, prep: { ...zeroPrep, languages: { EN: 3 }, veg: 1, longtail_join: 4 },
          rows: [row(B[0], rA.id, D1), row(B[1], rA.id, D1), row(B[2], rA.id, D1)],
          boats: [boatRow(bA1, 7, { ad: 6, chd: 1, inf: 0, foc: 0 }), boatRow(bA2, 2, { ad: 2, chd: 0, inf: 0, foc: 0 })] }),
        route(rB, { bookings: 1, pax: H(10, 0, 0, 0), charter_pax: 10, rows: [row(B[4], rB.id, D1)], boats: [boatRow(bB, 10, { ad: 10, chd: 0, inf: 0, foc: 0 }, { charter: true })] }),
        route(rC, { bookings: 1, pax: H(2, 0, 0, 1), seat_pax: 3, pending_approval: { bookings: 1, pax: 2 }, rows: [row(B[5], rC.id, D1)], boats: [boatRow(bC, 3, { ad: 2, chd: 0, inf: 0, foc: 1 })] }),
      ],
      warnings: { boat: { bookings: 0, pax: 0, by_route: [] }, van: { bookings: 1, pax: 2, by_route: [{ route_id: rA.id, pax: 2 }] }, reconfirm: { bookings: 5, pax: 22, by_route: [{ route_id: rA.id, pax: 9 }, { route_id: rB.id, pax: 10 }, { route_id: rC.id, pax: 3 }] } },
      ovn_holds: [], cancelled_trip: { bookings: 0, pax: 0, pending: 0, by_route: [] } },
    [D2]: { date: D2, land: false, day: { bookings: 3, pax: H(6, 1, 0, 0), pending_approval: { bookings: 0, pax: 0 } },
      routes: [
        route(rA, { bookings: 2, pax: H(3, 1, 0, 0), seat_pax: 4, rows: [row(B[8], rA.id, D2), row(B[9], rA.id, D2)], boats: [boatRow(bA2, 4, { ad: 3, chd: 1, inf: 0, foc: 0 })] }),
        route(rC, { bookings: 1, pax: H(3, 0, 0, 0), seat_pax: 3, rows: [row(B[7], rC.id, D2)], unassigned: { boat: { bookings: 1, pax: 3 }, van: { bookings: 1, pax: 3 } } }),
      ],
      warnings: { boat: { bookings: 1, pax: 3, by_route: [{ route_id: rC.id, pax: 3 }] }, van: { bookings: 2, pax: 5, by_route: [{ route_id: rC.id, pax: 3 }, { route_id: rA.id, pax: 2 }] }, reconfirm: { bookings: 0, pax: 0, by_route: [] } },
      ovn_holds: [], cancelled_trip: { bookings: 0, pax: 0, pending: 0, by_route: [] } },
    [D3]: { date: D3, land: false, day: { bookings: 4, pax: H(12, 1, 0, 0), pending_approval: { bookings: 0, pax: 0 } },
      routes: [route(rA, { bookings: 4, pax: H(12, 1, 0, 0), seat_pax: 13, rows: [row(B[10], rA.id, D3), row(B[11], rA.id, D3), row(B[12], rA.id, D3), row(B[13], rA.id, D3)],
        unassigned: { boat: { bookings: 1, pax: 2 }, van: { bookings: 0, pax: 0 } },
        boats: [boatRow(bA1, 7, { ad: 7, chd: 0, inf: 0, foc: 0 }), boatRow(bA2, 4, { ad: 3, chd: 1, inf: 0, foc: 0 })] })],
      warnings: { boat: { bookings: 1, pax: 2, by_route: [{ route_id: rA.id, pax: 2 }] }, van: { bookings: 0, pax: 0, by_route: [] }, reconfirm: { bookings: 0, pax: 0, by_route: [] } },
      ovn_holds: [], cancelled_trip: { bookings: 0, pax: 0, pending: 0, by_route: [] } },
  };
  // the deployed boats (Boat Operation · TRIPS on legacy, /v1/availability's deployments on both)
  const DEP = { [D1]: [[rA, bA1], [rA, bA2], [rB, bB, true], [rC, bC]], [D2]: [[rA, bA2]], [D3]: [[rA, bA1], [rA, bA2]] };
  const booked = { [D1]: { [rA.id]: 9, [rB.id]: 10, [rC.id]: 3 }, [D2]: { [rA.id]: 4, [rC.id]: 3 }, [D3]: { [rA.id]: 13 } };
  const avail = [];
  Object.keys(DEP).forEach((d) => {
    const byR = {};
    DEP[d].forEach(([r, b, ch]) => { (byR[r.id] = byR[r.id] || []).push({ boat_id: b.id, capacity: +b.cap, license_pax: b.licensePax || +b.cap, chartered: !!ch }); });
    Object.keys(booked[d]).forEach((rid) => { if (!byR[rid]) byR[rid] = []; });
    Object.keys(byR).forEach((rid) => {
      const deps = byR[rid], cap = deps.filter((x) => !x.chartered).reduce((s, x) => s + x.capacity, 0), bk = (booked[d] || {})[rid] || 0;
      avail.push({ route_id: rid, service_date: d, open: true, deployed_capacity: deps.reduce((s, x) => s + x.capacity, 0), booked_pax: bk, charter_pax: 0, locked_pax: 0, available_seats: deps.length ? cap - (rid === rB.id ? 0 : bk) : 0, unlimited: false, deployments: deps });
    });
  });
  const board = { [D1]: { date: D1, routes: [{ route_id: rA.id, unassigned: { bookings: 1, pax: 2 }, return_unarranged: [{ booking_id: B[0].id, pax: 3 }] }] }, [D2]: { date: D2, routes: [] }, [D3]: { date: D3, routes: [] } };
  // legacy holds the deployments in TRIPS; the seed's demo cells, bookings and locks are not this server's
  Object.keys(TRIPS).forEach((k) => { delete TRIPS[k]; });
  Object.keys(DEP).forEach((d) => { TRIPS[d] = {}; DEP[d].forEach(([r, b, ch]) => { TRIPS[d][b.id] = ch ? { route: r.id, type: 'charter', booked: 0, charterBookingId: B[4].external_id } : { route: r.id, type: 'normal', booked: 0 }; }); });
  if (typeof BOAT_CAP_OVR !== 'undefined') Object.keys(BOAT_CAP_OVR).forEach((k) => { delete BOAT_CAP_OVR[k]; });
  SB_BOOKINGS.length = 0;
  if (typeof SB_SEAT_LOCKS !== 'undefined') SB_SEAT_LOCKS.length = 0;
  const names = {
    routes: ROUTES.map((r, i) => ({ id: r.id, name: r.name, kind: isLand(r.id) ? 'land' : 'marine', pier: r.pier || null, family_id: (fam(r.id) || {}).id || null, sort: r.sort ?? null, times: r.times || [],
      days: [D1, D2, D3].map((d) => ({ date: d, open: typeof bookingV2IsRouteOpenOn === 'function' ? !!bookingV2IsRouteOpenOn(r.id, d) : true })) })),
    families: (window._BKV2_FAMILIES || []).map((f, i) => ({ id: f.id, name: f.name, color: f.color, sort: i })),
    agents: SB_AGENTS.map((a) => ({ id: a.id, name: a.name, code: a.code, pay_type: a.payType || null, color: typeof bookingV2AgentColor === 'function' ? bookingV2AgentColor(a.id) : null })),
    boats: BOATS.map((b) => ({ id: b.id, name: b.name, capacity: b.cap, pier: b.pier || null })),
    areas: areas.map((a) => ({ id: a.id, name: a.name, zone: a.zone || null, active: true })),
  };
  window.__log = [];
  const inRange = (d, q) => (!q.from || d >= q.from) && (!q.to || d <= q.to);
  const answer = (p, q) => {
    q = q || {};
    if (p === '/operations/by-trip') return q.land === 'true' ? { ...byTrip[q.date], routes: [], day: { bookings: 0, pax: H(0, 0, 0, 0), pending_approval: { bookings: 0, pax: 0 } } } : (byTrip[q.date] || null);
    if (p === '/v1/bookings' && q.from) return { bookings: B.filter((b) => b.trips.some((t) => inRange(t.service_date, q))), next_cursor: null };
    if (/^\/v1\/bookings\/(srv-|BK-)[^/]*$/.test(p)) { const id = decodeURIComponent(p.slice(13)); return B.find((b) => b.id === id || b.external_id === id) || null; }
    if (/^\/v1\/bookings\/[^/]+\/history$/.test(p)) return { history: [] };
    if (p === '/operations/van-board') return board[q.date] || { routes: [] };
    if (p === '/operations/vans') return { vans };
    if (p === '/v1/availability') return { days: avail.filter((a) => inRange(a.service_date, q)) };
    if (p === '/v1/routes') return { routes: names.routes };
    if (p === '/v1/route-families') return { families: names.families };
    if (p === '/v1/agents') return { agents: names.agents };
    if (p === '/v1/boats') return { boats: names.boats };
    if (p === '/v1/pickup-areas') return { areas: names.areas };
    // the manifest carries the route-day's allotment (store.allotment): legacy puts it in its availability cache (ops/40 refreshDay)
    if (p === '/v1/manifest') return { ...(avail.find((x) => x.route_id === q.route_id && x.service_date === q.date) || { route_id: q.route_id, service_date: q.date, booked_pax: 0, locked_pax: 0, available_seats: 0, deployments: [] }), bookings: [], pending_approval: [], rescheduled_away: [] };
    if (p === '/v1/bookings/calendar') return { days: [], stats: { pax: 0, bookings: 0, confirmed: 0, confirmed_pax: 0, unconfirmed: 0, unconfirmed_pax: 0, foc_waiting_bookings: 0, avg_per_day: 0, avg_per_week: 0, weeks_in_month: 5, busiest: null, quietest: null, revenue: 0, today: null }, route_avgs: [], matrix: null };
    return null;
  };
  window.LA_LEGACY_UNAVAILABLE = true;
  O.enabled = () => true; O.state.loaded = true;
  O.get = (p, q) => { window.__log.push('GET ' + p + (q && Object.keys(q).length ? ' ' + Object.keys(q).sort().join(',') : '')); const a = answer(p, q); return Promise.resolve(a ? JSON.parse(JSON.stringify(a)) : {}); };
  window.laOpsFetch = (url) => { const u = new URL(url, 'http://x'); const q = {}; u.searchParams.forEach((v, k) => { q[k] = v; }); window.__log.push('FETCH ' + u.pathname + ' ' + Object.keys(q).sort().join(',')); const a = answer(u.pathname, q);
    return Promise.resolve({ ok: !!a, status: a ? 200 : 404, json: () => Promise.resolve(a ? JSON.parse(JSON.stringify(a)) : {}), text: () => Promise.resolve(JSON.stringify(a || {})) }); };
  // §afterSave · the fake server applies each write to these fixtures (test/ui/lib/fakeOpsApply.mjs)
  window.__fake.use({ B, byTrip, avail }, { row: (b, t) => row(b, t.route_id, t.service_date) });
  try { localStorage.setItem('la_bt_view', 'classic'); } catch (_) {}
  return { D1, D2, D3, routes: [rA.id, rB.id, rC.id], areas: areas.length };
});
console.log('days', fx.D1, fx.D2, fx.D3, '· routes', fx.routes.join(','));

/* ── the write side of the fake server: every write is recorded; __reply decides the answer ── */
await page.evaluate(() => {
  const O = window.laOps;
  window.__sent = []; window.__fails = []; window.__wrote = []; window.__reply = null;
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
  O.fail = (title, e) => { window.__fails.push(title + ' · ' + (e && e.message)); };
  const w = O.wrote; O.wrote = (k) => { window.__wrote.push(k); return w(k); };
  window.__err = (status, code, message) => Object.assign(new Error(message), { status, code, body: { message, code } });
});
const dialogs = [];
let accept = true, prompts = [];
page.removeAllListeners('dialog');
page.on('dialog', (d) => {
  dialogs.push(d.type() + ': ' + d.message());
  if (d.type() === 'prompt') { const a = prompts.shift(); void (a == null ? d.dismiss() : d.accept(a)); return; }
  void (accept || d.type() === 'alert' ? d.accept() : d.dismiss());
});
const reset = () => page.evaluate(() => { window.__sent = []; window.__fails = []; window.__wrote = []; window.__reply = null; window.__log = []; }).then(() => { dialogs.length = 0; accept = true; prompts = []; });
const state = () => page.evaluate(() => ({ sent: window.__sent, fails: window.__fails, wrote: window.__wrote, asked: window.__log.filter((x) => /by-trip/.test(x)) }));
const reqStr = (a) => a.map((r) => r.m + ' ' + r.p + ' ' + (r.h['If-Match'] || '-') + ' ' + JSON.stringify(r.b)).join(' ‖ ');
const N = (s) => String(s || '').replace(/\s+/g, ' ').replace(/ ↗/g, '').trim();

async function legacyDay(d, boat) {
  await forgetLegacy(page);           // §afterSave · the server's first data, legacy holding nothing of the last save
  await goView(page, 'booking', 400);
  await page.evaluate(([dd, bm]) => { laBookingState({ tab: 'bytrip', date: dd, route: null }); try { _bkV2T2Pier = 'all'; _bkV2T2Family = ''; _bkV2T2Q = ''; } catch (_) {} _bkV2.boatAssignMode = !!bm; _bkV2.vanAssignMode = false; _bkV2.reconfirmMode = false; window._bkV2BoatSel = {}; bookingV2Render(); }, [d, boat]);
  await page.waitForTimeout(1200);
  for (let i = 0; i < 2; i++) { await page.evaluate(() => bookingV2Render()); await page.waitForTimeout(600); }
}
async function vueDay(d, boat) {
  await forgetLegacy(page);
  await goView(page, 'booking-vue', 400);
  await page.evaluate((dd) => window.laVue._test.byTrip(dd), d);
  await page.waitForFunction((dd) => !!document.querySelector('#bkvue-host .t2-shell') && document.querySelector('#bkvue-host .bt-dmo input')?.value === dd, d, { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(500);
  const on = await page.evaluate(() => document.querySelector('#bkvue-host .bt-mc[data-mode="boat"]')?.classList.contains('on'));
  if (!!on !== !!boat) { await page.evaluate(() => document.querySelector('#bkvue-host .bt-mc[data-mode="boat"]').click()); await page.waitForTimeout(400); }
}
/** every table row of a host, text for text (legacy's and Vue's), boat-header rows included */
const tables = (host) => page.evaluate((h) => {
  const N = (s) => String(s || '').replace(/\s+/g, ' ').replace(/ ↗/g, '').trim();
  const R = document.querySelector(h);
  return [...R.querySelectorAll('.t2-trip')].map((tp) => [...tp.querySelectorAll('thead th, tbody > tr')].map((tr) => {
    if (tr.tagName === 'TH') return 'TH ' + N(tr.innerText);
    if (tr.classList.contains('t2-paxrow')) return '';
    // a van group's bar, read as t_vue7a reads it (its number, return van and count; the bar's van chips and boat chips are t_vue7c's)
    if (tr.dataset.grp) {
      const pill = [...tr.querySelectorAll('span')].find((s) => /999px/.test(s.getAttribute('style') || '') && /^\d+/.test(N(s.innerText)));
      const cnt = [...tr.querySelectorAll('span')].find((s) => /margin-left:\s*auto/.test(s.getAttribute('style') || ''));
      const ret = [...tr.querySelectorAll('span')].find((s) => /^↩ กลับ/.test(N(s.innerText)));
      return 'GROUP ' + [pill ? N(pill.innerText) : '', ret ? N(ret.innerText) : '', cnt ? N(cnt.innerText) : ''].join(' | ').replace(/v-love3/g, 'Love3').replace(/v-love7/g, 'Love7');
    }
    // a waiting-for-approval row is t_vue7a's (its Approve button stays legacy's); here only that it is there
    if (tr.classList.contains('t2-pnrow')) return 'PEND ' + N(tr.children[2] && tr.children[2].innerText);
    // the van chips: legacy names a van from its own VEHICLES (the fake vans are not there, so it prints the id); Vue from GET /operations/vans
    const vans = (t) => t.replace(/v-love3/g, 'Love3').replace(/v-love7/g, 'Love7');
    if (tr.classList.contains('t2-row')) return 'ROW ' + [...tr.children].map((c, i) => (i === 2 ? N(c.querySelector('.t2-lead')?.innerText) : i === 15 ? N(c.firstChild && c.firstChild.textContent) : vans(N(c.innerText)))).filter((x, i) => ![11, 12, 13, 14, 16].includes(i)).join(' | ');
    return N(tr.innerText) ? 'TR ' + N(tr.innerText) : '';
  }).filter(Boolean));
}, host);
/** §afterSave · what a save can change on screen: the day's cards (t_vue7a's reading) and every trip's rows */
const drawn = async (host) => (await dayCards(page, host)).concat(...(await tables(host)));
const cmp = (label, L, V) => {
  const a = JSON.stringify(L), b = JSON.stringify(V);
  if (a === b) { ok(true, label); return; }
  const la = Array.isArray(L) ? L : [L], vb = Array.isArray(V) ? V : [V];
  let shown = 0;
  for (let i = 0; i < Math.max(la.length, vb.length) && shown < 6; i++) if (JSON.stringify(la[i]) !== JSON.stringify(vb[i])) { console.log('      [' + i + ']\n        legacy: ' + String(JSON.stringify(la[i])).slice(0, 500) + '\n        vue:    ' + String(JSON.stringify(vb[i])).slice(0, 500)); shown++; }
  ok(false, label);
};
const legacyRow = (lead) => `[...document.querySelectorAll('#bkv2-host tr.t2-row')].find((t) => t.innerText.includes(${JSON.stringify(lead)}))`;
const vueRow = (lead) => `[...document.querySelectorAll('#bkvue-host tr.t2-row')].find((t) => t.innerText.includes(${JSON.stringify(lead)}))`;
const click = async (js) => { await page.evaluate((j) => { const el = eval(j); if (!el) throw new Error('not found: ' + j); el.click(); }, js); await page.waitForTimeout(450); };
const picker = (id) => page.evaluate((i) => {
  const N = (s) => String(s || '').replace(/\s+/g, ' ').replace(/ ↗/g, '').trim();
  const p = document.getElementById(i); if (!p) return null;
  return [N(p.querySelector('.bpk-h').innerText)].concat([...p.querySelectorAll('.bpk-b, .bpk-none')].map((b) => N(b.innerText) + ' ~' + N(b.getAttribute('title'))), [N(p.querySelector('.bpk-act').innerText)]);
}, id);

/** one write: legacy's question + request, then Vue's, compared; Vue reads the day again after a yes */
async function same(name, day, boat, legacyJs, vueJs, opt = {}) {
  await legacyDay(day, boat);
  await reset(); prompts = [...(opt.prompts || [])];
  if (opt.reply) await page.evaluate((r) => { window.__reply = eval(r); }, opt.reply);
  const L0 = await drawn('#bkv2-host');
  await click(legacyJs);
  if (opt.then) await click(opt.then.legacy);
  await page.waitForTimeout(500);
  const Ld = dialogs.slice(), Ls = (await state()).sent;
  const readL = opt.refused ? false : await settle(page, '#bkv2-host');
  const La = opt.refused ? null : await drawn('#bkv2-host');
  await vueDay(day, boat);
  await reset(); prompts = [...(opt.prompts || [])];
  if (opt.reply) await page.evaluate((r) => { window.__reply = eval(r); }, opt.reply);
  await click(vueJs);
  if (opt.then) await click(opt.then.vue);
  await page.waitForTimeout(900);
  const Vd = dialogs.slice(), st = await state();
  await logSkipped(page, name);
  if (!opt.refused) {
    const readV = await settle(page, '#bkvue-host');
    sameAfter(ok, name, { L0, La, Va: await drawn('#bkvue-host'), expect: opt.expect, readL, readV });
  }
  ok(Ld.join('|') === Vd.join('|'), name + ' · the same questions: ' + (Vd.join(' / ').replace(/\n/g, '⏎') || '(none)') + (Ld.join('|') === Vd.join('|') ? '' : '\n        legacy: ' + Ld.join(' / ').replace(/\n/g, '⏎')));
  ok(Ls.length > 0 && reqStr(Ls) === reqStr(st.sent), name + ' · the same requests: ' + reqStr(st.sent) + (reqStr(Ls) === reqStr(st.sent) ? '' : '\n        legacy: ' + reqStr(Ls)));
  if (opt.refused) {
    ok(!st.wrote.length && !st.asked.length, name + ' · refused: nothing written, nothing read again');
  } else {
    ok(st.wrote.includes('trip-boat') && st.asked.some((x) => /^GET \/operations\/by-trip/.test(x)), name + ' · after the yes: wrote trip-boat (legacy re-reads on it) and Vue read the day again');
    ok(!st.fails.length, name + ' · no refusal toast');
  }
  return st;
}

console.log('[1] the boat picker of a row (legacy bookingV2BoatPicker)');
await legacyDay(fx.D1, false);
await click(legacyRow('Anna Smith') + '.querySelector(".t2-bpk")');
const Lp = await picker('bkv2-boatpick-panel');
await page.evaluate(() => bookingV2BoatPickClose());
await vueDay(fx.D1, false);
await click(vueRow('Anna Smith') + '.querySelector(".t2-bpk")');
const Vp = await picker('bkvue-boatpick-panel');
ok(!!Lp && !!Vp, 'both open a picker');
cmp('picker: ' + (Vp || []).join(' / '), Lp, Vp);
ok(await page.evaluate(() => !!document.querySelector('#bkvue-host td.bpk-cell')), 'the clicked boat cell is highlighted while the picker is open');
await page.keyboard.press('Escape'); await page.waitForTimeout(200);
ok(await page.evaluate(() => !document.getElementById('bkvue-boatpick')), 'Esc closes it');
await legacyDay(fx.D2, false);
await click(legacyRow('Hugo Nobody') + '.querySelector(".t2-bpk.add")');
const Lp2 = await picker('bkv2-boatpick-panel');
await page.evaluate(() => bookingV2BoatPickClose());
await vueDay(fx.D2, false);
await click(vueRow('Hugo Nobody') + '.querySelector(".t2-bpk.add")');
cmp('picker of a booking on a route with no boat that day', Lp2, await picker('bkvue-boatpick-panel'));
await page.keyboard.press('Escape');

const pickL = (lead, boat) => [legacyRow(lead) + '.querySelector(".t2-bpk")', boat ? `[...document.querySelectorAll('#bkv2-boatpick .bpk-b')].find((b) => (b.getAttribute('onclick') || '').includes("'${boat}'"))` : '#bkv2-boatpick .bpk-act .un'];
const pickV = (lead, boat) => [vueRow(lead) + '.querySelector(".t2-bpk")', boat ? `document.querySelector('#bkvue-boatpick .bpk-b[data-boat="${boat}"]')` : `document.querySelector('#bkvue-boatpick [data-bpk="un"]')`];
/** §afterSave · where a save must show: a booking's row ending with `end` (the boat cell), or a line holding `s` */
const rowIs = (lead, end) => (a) => a.some((l) => l.startsWith('ROW ') && l.includes('| ' + lead + ' |') && l.endsWith(end));
const has = (s) => (a) => a.some((l) => l.includes(s));
const viaPicker = (name, day, lead, boat, opt = {}) => {
  const [l1, l2] = pickL(lead, boat), [v1, v2] = pickV(lead, boat);
  return same(name, day, false, l1.replace(/^/, ''), v1, { ...opt, then: { legacy: l2.startsWith('#') ? `document.querySelector('${l2}')` : l2, vue: v2 } });
};
await viaPicker('change Anna\'s boat to Artemis', fx.D1, 'Anna Smith', 'b2', { expect: rowIs('Anna Smith', '| AR Artemis') });
await viaPicker('× takes the boat off', fx.D1, 'Anna Smith', '', { expect: rowIs('Anna Smith', '| +') });
await viaPicker('pick a boat for a booking on no boat (+)', fx.D3, 'Mo None', 'b1', { expect: rowIs('Mo None', '| A1 Aluminous1') });
await viaPicker('a split booking: legacy\'s question, then one boat', fx.D3, 'Kim Split', 'b1', { expect: (a) => rowIs('Kim Split', '| A1 Aluminous1')(a) && has('Aluminous1 9/64 / Artemis 2/65')(a) });
{ // Cancel on the split question sends nothing
  await vueDay(fx.D3, false); await reset(); accept = false;
  const [v1, v2] = pickV('Kim Split', 'b2'); await click(v1); await click(v2);
  ok(dialogs.length === 1 && !(await state()).sent.length, 'a split booking · Cancel on the question sends nothing');
}
await viaPicker('guaranteed_boat → the reason → resent with promise_reason', fx.D1, 'Anna Smith', 'b2',
  { prompts: ['Boat swap by ops'], reply: `(() => { let n = 0; return () => (++n === 1 ? window.__err(409, 'guaranteed_boat', 'The customer was promised another boat') : {}); })()`, expect: rowIs('Anna Smith', '| AR Artemis') });
await viaPicker('boat_full → the raise → resent with raise_capacity', fx.D1, 'Anna Smith', 'b2',
  { prompts: ['Emergency: storm swap'], reply: `(() => { let n = 0; return () => (++n === 1 ? window.__err(409, 'boat_full', 'Artemis would have 12 pax (cap 10, max 12)') : {}); })()`, expect: rowIs('Anna Smith', '| AR Artemis') });
{
  console.log('[1b] a refusal changes nothing');
  await vueDay(fx.D1, false);
  const before = (await tables('#bkvue-host')).flat().join('\n');
  await reset();
  await page.evaluate(() => { window.__reply = () => window.__err(409, 'boat_not_deployed', 'Boat b2 is not deployed on this route that day'); });
  const [v1, v2] = pickV('Anna Smith', 'b2'); await click(v1); await click(v2); await page.waitForTimeout(700);
  const st = await state();
  ok(st.sent.length === 1 && st.fails.length === 1 && /Boat not assigned · boat_not_deployed/.test(st.fails[0]) && !st.wrote.length, 'the server\'s refusal is the red toast, nothing written: ' + st.fails.join(' / '));
  ok(before === (await tables('#bkvue-host')).flat().join('\n'), 'the table is as it was');
  ok(!st.asked.length, 'nothing read again');
}

console.log('[2] Boat mode, legacy vs Vue, row by row');
for (const d of [fx.D1, fx.D3]) {
  await legacyDay(d, true);
  const L = await tables('#bkv2-host');
  const Lm = await page.evaluate(() => [...document.querySelectorAll('#bkv2-host .bt-mc')].map((b) => b.className.replace(/\s+/g, ' ') + ' ' + b.innerText.replace(/\s+/g, ' ').trim()));
  await vueDay(d, true);
  const V = await tables('#bkvue-host');
  const Vm = await page.evaluate(() => [...document.querySelectorAll('#bkvue-host .bt-mc')].map((b) => b.className.replace(/\s+/g, ' ') + ' ' + b.innerText.replace(/\s+/g, ' ').trim()));
  cmp(d + ' · the mode cards, Boat on: ' + Vm.join(' / '), Lm, Vm);
  cmp(d + ' · trips: ' + V.length, L.length, V.length);
  for (let i = 0; i < Math.max(L.length, V.length); i++) cmp(d + ' · trip ' + (i + 1) + ' in Boat mode (' + (V[i] || []).length + ' lines)', L[i], V[i]);
}

console.log('[3] Boat mode writes');
await same('auto', fx.D3, true, `document.querySelector('#bkv2-host th button[onclick^="baAutoAssign"]')`, `document.querySelector('#bkvue-host [data-bm="auto"]')`, { reply: `() => ({ service_date: '', route_id: '', assigned: [], unassigned: [] })`, expect: (a) => has('Aluminous1 9/64 / Artemis 4/65')(a) && rowIs('Mo None', '| Aluminous1 ⤴ ⇆')(a) && !has('ยังไม่จัดเรือ')(a) });
await same('auto refused (no_boats): the server\'s words', fx.D3, true, `document.querySelector('#bkv2-host th button[onclick^="baAutoAssign"]')`, `document.querySelector('#bkvue-host [data-bm="auto"]')`,
  { refused: true, reply: `() => window.__err(409, 'no_boats', 'No boat is deployed on this route that day: deploy boats in Boat Operation first')` });
await same('✕ ถอดทั้งลำ (Aluminous1)', fx.D3, true, `[...document.querySelectorAll('#bkv2-host .t2-bclr')].find((b) => (b.getAttribute('onclick') || '').includes("'b1'"))`, `document.querySelector('#bkvue-host tr[data-bhd="b1"] [data-bm="clear"]')`, { expect: (a) => rowIs('Lena One', '| + assign ⤴ ⇆')(a) && has('Aluminous1 4/64 / Artemis 4/65')(a) });
await same('✕ ถอดทั้งลำ with a guaranteed booking kept', fx.D1, true, `[...document.querySelectorAll('#bkv2-host .t2-bclr')].find((b) => (b.getAttribute('onclick') || '').includes("'b1'"))`, `document.querySelector('#bkvue-host tr[data-bhd="b1"] [data-bm="clear"]')`,
  { reply: `(m, p) => (/t1/.test(p) ? window.__err(409, 'guaranteed_boat', 'promised') : {})`, expect: (a) => rowIs('Boris Ivanov', '| + assign ⤴ ⇆')(a) && has('Aluminous1 1 booking · 3/64 pax')(a) });
await same('รวมกลับ (back to one boat)', fx.D3, true, `[...document.querySelectorAll('#bkv2-host button')].find((b) => b.innerText.trim() === 'รวมกลับ')`, `document.querySelector('#bkvue-host [data-bm="unsplit"]')`, { expect: (a) => rowIs('Kim Split', '| Aluminous1 ⤴ ⇆')(a) && has('Aluminous1 9/64 / Artemis 2/65')(a) });
{
  console.log('[3b] ticks and the bulk bar (legacy builds the bar but never draws it: its request is legacy bookingV2AssignSelected\'s)');
  await legacyDay(fx.D3, true); await reset();
  const L0 = await drawn('#bkv2-host');
  await page.evaluate((d) => { window._bkV2BoatSel = {}; SB_BOOKINGS.filter((b) => /^(Mo None|Nia Two)$/.test(b.leadPax)).forEach((b) => { window._bkV2BoatSel[b.id] = true; });
    bookingV2BoatAssignSelected(d, [...new Set(SB_BOOKINGS.filter((b) => b.leadPax === 'Mo None').map((b) => b.trips[0].routeId))][0], 'b1'); }, fx.D3);
  await page.waitForTimeout(600);
  const Ls = (await state()).sent;
  const readL = await settle(page, '#bkv2-host'), La = await drawn('#bkv2-host');
  ok(!(await page.evaluate(() => !!document.querySelector('#bkv2-host .bkv2-boatselbar'))), 'legacy draws no bulk bar (legacy bug, §btFix)');
  await vueDay(fx.D3, true); await reset();
  await click(vueRow('Mo None') + '.querySelector("input[type=checkbox]")');
  await click(vueRow('Nia Two') + '.querySelector("input[type=checkbox]")');
  const bar = await page.evaluate(() => document.querySelector('#bkvue-host .bkv2-boatselbar')?.innerText.replace(/\s+/g, ' ').trim());
  ok(/^4 pax · 2 ราย/.test(bar || ''), 'the bar counts the ticked rows: ' + bar);
  await page.evaluate(() => { const s = document.querySelector('#bkvue-host [data-bm="selboat"]'); s.value = 'b1'; s.dispatchEvent(new Event('change')); });
  await page.waitForTimeout(900);
  const st = await state();
  ok(Ls.length === 2 && reqStr(Ls) === reqStr(st.sent), 'the ticked rows to one boat · the same requests: ' + reqStr(st.sent) + (reqStr(Ls) === reqStr(st.sent) ? '' : '\n        legacy: ' + reqStr(Ls)));
  ok(st.wrote.includes('trip-boat') && st.asked.length > 0, 'after the yes Vue reads the day again');
  ok(await page.evaluate(() => !document.querySelector('#bkvue-host .bkv2-boatselbar')), 'the ticks are cleared and the bar goes');
  const readV = await settle(page, '#bkvue-host');
  sameAfter(ok, 'the ticked rows to one boat', { L0, La, Va: await drawn('#bkvue-host'), readL, readV,
    expect: (a) => rowIs('Mo None', '| Aluminous1 ⤴ ⇆')(a) && rowIs('Nia Two', '| Aluminous1 ⤴ ⇆')(a) && has('Aluminous1 11/64')(a) });
}

console.log('[4] ⤴ Upgrade and ⇆ แยกลำ open Vue\'s own dialogs (§vue7g: t_vue7g compares them with legacy\'s)');
const now = [
  ['the picker\'s ⤴ Upgrade', false, vueRow('Anna Smith') + '.querySelector(".t2-bpk")', `document.querySelector('#bkvue-boatpick [data-bpk="up"]')`, '#bkvue-upg-ov'],
  ['the picker\'s ⇆ แยกลำ', false, vueRow('Anna Smith') + '.querySelector(".t2-bpk")', `document.querySelector('#bkvue-boatpick [data-bpk="split"]')`, '#bkvue-boatsplit-modal'],
  ['Boat mode\'s ⤴ of a row', true, vueRow('Mo None') + '.querySelector("[data-babtn=up]")', null, '#bkvue-upg-ov'],
  ['Boat mode\'s แก้การแยก', true, `[...document.querySelectorAll('#bkvue-host button')].find((b) => /^แก้การแยก/.test(b.innerText.trim()))`, null, '#bkvue-boatsplit-modal'],
];
for (const [what, boat, a, b, dlg] of now) {
  await vueDay(what.includes('picker') ? fx.D1 : fx.D3, boat);
  await click(a); if (b) await click(b);
  await page.waitForTimeout(400);
  const st = await page.evaluate((d) => [document.querySelector('.nav-item.active')?.dataset.view, !!document.querySelector(d)].join(' '), dlg);
  ok(st === 'booking-vue true', what + ' → Vue\'s ' + dlg + ' (' + st + ')');
  await page.evaluate((d) => { const m = document.querySelector(d); if (m) m.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })), m.click(); }, dlg);
  await page.waitForTimeout(200);
}

const real = errors.filter((e) => /^pageerror:|\[laVue\]|render failed/.test(e));
ok(real.length === 0, 'no page or Vue errors' + (real.length ? ': ' + real.slice(0, 3).join(' · ') : ''));
await close();
console.log(fails ? '\n✖ ' + fails + ' failed' : '\n✓ ผ่านทุกข้อ');
process.exit(fails ? 1 : 0);
