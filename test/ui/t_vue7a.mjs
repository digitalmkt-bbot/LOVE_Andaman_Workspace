// t_vue7a · Booking › By trip · date in Vue (§vue7a, read only) against legacy's By trip (bookingV2RenderTab2, Classic), on the SAME server answers
//   npm run build:vue && node test/ui/t_vue7a.mjs
// Legacy's By trip on operation-backend reads (logged here first, [0]): GET /operations/by-trip, the day's bookings (laOpsFetch
// /v1/bookings?from=D&to=D), /operations/van-board, /operations/vans, /v1/availability (getAllotment, ops/50), /v1/pickup-areas,
// /v1/after-trip, and draws the deployed boats from TRIPS (Boat Operation's /operations/deployments). Vue reads the same answers plus
// the catalogue names (/v1/routes?from=&to=, /v1/route-families, /v1/agents, /v1/boats) and /v1/manifest (rescheduled away).
// One fake day answer, two days: two programmes (Similan: two variants, one chartered whole; Phi Phi), four boats, a booking split
// into two pickups (two van groups), a self-arrive booking, a cancelled one, a waiting-for-approval one, van groups with a van and a
// return van, a separate drop-off with no return van, and a day with a booking on no boat and no van.
// Compared, text for text: the date header, the Programmes card, the Boats running card, the mode cards, the Notice chips, and per
// trip the programme band, zone bands, van-group headers, every booking row (voucher, lead, AD/CHD/INF/FOC, time, pickup, room,
// zone, total, boat), the waiting rows and the cancelled rows. Then: the write buttons not made real yet open legacy By trip on that day
// (the boat picker and Boat mode are Vue's since 7b: t_vue7b); a row opens
// the Vue booking detail; the Calendar's double-click opens the Vue By trip on that day and laBookingDay() reports it.
import fs from 'node:fs';
import path from 'node:path';
import { open, goView, ROOT } from './_harness.mjs';

if (!fs.existsSync(path.join(ROOT, 'js/vue/booking-vue.js'))) { console.log('✖ js/vue/booking-vue.js missing · run npm run build:vue first'); process.exit(1); }

const { page, errors, close } = await open({ width: 1900, height: 1400 });
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✖ ') + m); if (!c) fails++; };
page.on('dialog', (d) => void d.dismiss());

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
  };
  // the deployed boats (Boat Operation · TRIPS on legacy, /v1/availability's deployments on both)
  const DEP = { [D1]: [[rA, bA1], [rA, bA2], [rB, bB, true], [rC, bC]], [D2]: [[rA, bA2]] };
  const booked = { [D1]: { [rA.id]: 9, [rB.id]: 10, [rC.id]: 3 }, [D2]: { [rA.id]: 4, [rC.id]: 3 } };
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
  const board = { [D1]: { date: D1, routes: [{ route_id: rA.id, unassigned: { bookings: 1, pax: 2 }, return_unarranged: [{ booking_id: B[0].id, pax: 3 }] }] }, [D2]: { date: D2, routes: [] } };
  // legacy holds the deployments in TRIPS; the seed's demo cells, bookings and locks are not this server's
  Object.keys(TRIPS).forEach((k) => { delete TRIPS[k]; });
  Object.keys(DEP).forEach((d) => { TRIPS[d] = {}; DEP[d].forEach(([r, b, ch]) => { TRIPS[d][b.id] = ch ? { route: r.id, type: 'charter', booked: 0, charterBookingId: B[4].external_id } : { route: r.id, type: 'normal', booked: 0 }; }); });
  if (typeof BOAT_CAP_OVR !== 'undefined') Object.keys(BOAT_CAP_OVR).forEach((k) => { delete BOAT_CAP_OVR[k]; });
  SB_BOOKINGS.length = 0;
  if (typeof SB_SEAT_LOCKS !== 'undefined') SB_SEAT_LOCKS.length = 0;
  const names = {
    routes: ROUTES.map((r, i) => ({ id: r.id, name: r.name, kind: isLand(r.id) ? 'land' : 'marine', pier: r.pier || null, family_id: (fam(r.id) || {}).id || null, sort: r.sort ?? null, times: r.times || [],
      days: [D1, D2].map((d) => ({ date: d, open: typeof bookingV2IsRouteOpenOn === 'function' ? !!bookingV2IsRouteOpenOn(r.id, d) : true })) })),
    families: (window._BKV2_FAMILIES || []).map((f, i) => ({ id: f.id, name: f.name, color: f.color, sort: i })),
    agents: SB_AGENTS.map((a) => ({ id: a.id, name: a.name, code: a.code, pay_type: a.payType || null, color: typeof bookingV2AgentColor === 'function' ? bookingV2AgentColor(a.id) : null })),
    boats: BOATS.map((b) => ({ id: b.id, name: b.name, capacity: b.cap })),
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
  try { localStorage.setItem('la_bt_view', 'classic'); } catch (_) {}
  return { D1, D2, routes: [rA.id, rB.id, rC.id], areas: areas.length };
});
console.log('days', fx.D1, fx.D2, '· routes', fx.routes.join(','), '· areas', fx.areas);

/* ── what both screens show, read by the same selectors ───────────────── */
const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const read = (host) => page.evaluate((h) => {
  const N = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  const R = document.querySelector(h); if (!R) return null;
  const tx = (el, sel) => { const x = sel ? el.querySelector(sel) : el; return x ? N(x.innerText) : ''; };
  const head = ['.bt-dnum', '.bt-dwk', '.bt-dmo', '.bt-today', '.bt-brand'].map((s) => tx(R, s)).join(' | ');
  const prog = [tx(R, '.bt-prog .bt-cnt'), tx(R, '.bt-daytot')].concat([...R.querySelectorAll('.bt-pgbody > div')].map((d) => d.classList.contains('bt-pgf')
    ? 'F ' + [tx(d, '.nm'), tx(d, '.n'), tx(d, '.bt-fsum'), [...d.querySelectorAll('.bt-tag')].map((x) => N(x.innerText)).join('/')].join(' | ')
    : 'V ' + [tx(d, '.vn'), N(d.children[1] && d.children[1].innerText), tx(d, '.bt-bd'), tx(d, '.sp')].join(' | ')));
  const boats = [tx(R, '.bt-boat .bt-ct')].concat([...R.querySelectorAll('.bt-tgp')].map((t) => [tx(t, '.nm'), tx(t, '.tm'), tx(t, '.sm'), [...t.querySelectorAll('.bt-tbc')].map((x) => N(x.innerText)).join(' / '), tx(t, '.bt-ghost'), tx(t, '.bt-prep')].join(' | ')));
  const sel = R.querySelector('.bt-boat .bt-bnm') ? [tx(R, '.bt-boat .bt-ct'), tx(R, '.bt-bnm'), [...R.querySelectorAll('.bt-av')].map((x) => N(x.innerText)).join(' / '), [...R.querySelectorAll('.bt-brow')].map((x) => N(x.innerText)).join(' / '), tx(R, '.bt-boat .bt-prep'), tx(R, '.bt-brand')] : null;
  const lock = [...R.querySelectorAll('.bt-lockc .bt-ct .bt-cnt, .bt-lockc .bt-lkbadge, .bt-lockc .bt-none2')].map((x) => N(x.innerText));
  const modes = [...R.querySelectorAll('.bt-mc')].map((b) => N(b.innerText).replace(/ ↗$/, ''));
  // the Notice chips as legacy's skin pass turns them into a table (§ntClassic), with each cell's tooltip
  const notice = [...R.querySelectorAll('.bt-ncb .btc-nt .h, .bt-ncb .btc-nt .r, .bt-ncb .t2-hd-warnchip, .bt-ncb .bt-nc')].map((b) => N(b.innerText) + [...b.querySelectorAll('.c[data-k]')].map((c) => ' ~' + (c.getAttribute('title') || '').replace(/ · opens legacy By trip$/, '')).join(''));
  const trips = [...R.querySelectorAll('.t2-trip')].map((tp) => {
    const out = [];
    const band = tp.querySelector('tr.t2-pband');
    if (band) out.push('BAND ' + [tx(band, '.pn'), tx(band, '.pt'), [...band.querySelectorAll('td.pp')].map((x) => N(x.innerText)).join(','), tx(band, '.ps'), [...band.querySelectorAll('.pb')].map((x) => N(x.innerText)).join(',')].join(' | '));
    const nobk = tp.querySelector('.t2-nobk'); if (nobk) out.push('EMPTY ' + N(nobk.innerText));
    tp.querySelectorAll('tbody > tr').forEach((tr) => {
      if (tr.classList.contains('t2-pband')) return;
      if (tr.classList.contains('t2-zband')) { out.push('ZONE ' + N(tr.innerText)); return; }
      if (tr.classList.contains('t2-pnband')) { out.push('WAIT ' + N(tr.innerText)); return; }
      if (tr.classList.contains('t2-unhd')) { out.push('UNVAN ' + [tx(tr, '.t'), tx(tr, '.n')].join(' | ')); return; }
      if (tr.classList.contains('t2-ownhd')) { out.push('OWN ' + N(tr.innerText)); return; }
      if (tr.dataset.grp) {
        const pill = [...tr.querySelectorAll('span')].find((s) => /999px/.test(s.getAttribute('style') || '') && /^\d+/.test(N(s.innerText)));
        const cnt = [...tr.querySelectorAll('span')].find((s) => /margin-left:\s*auto/.test(s.getAttribute('style') || ''));
        const ret = [...tr.querySelectorAll('span')].find((s) => /^↩ กลับ/.test(N(s.innerText)));
        out.push('GROUP ' + [pill ? N(pill.innerText) : '', ret ? N(ret.innerText) : '', cnt ? N(cnt.innerText) : ''].join(' | ')); return;
      }
      if (tr.classList.contains('t2-pnrow')) { const c = tr.children; out.push('PEND ' + [0, 1, 2, 3, 4, 5, 6, 7, 8, 10].map((i) => N(c[i] && c[i].innerText)).join(' | ')); return; }
      if (tr.classList.contains('t2-row')) {
        const c = tr.children, cell = (i) => N(c[i] && c[i].innerText);
        const pk = c[8] && (c[8].querySelector('.t2-pickcell, .t2-needpickup'));
        out.push('ROW ' + [N(c[0] && (c[0].querySelector('.t2-vch, .t2-dim') || c[0]).innerText), tx(c[1]), tx(c[2], '.t2-lead'), cell(3), cell(4), cell(5), cell(6), cell(7), pk ? N(pk.innerText) : '', cell(9), tx(c[10], '.t2-zonetag') || cell(10), N(c[2] && c[2].innerText), N(c[11] && c[11].innerText).replace(/ ↗/g, ''), tx(c[12], '.t2-addoncell-badges'), cell(13), tx(c[14], '.t2-pay'), N(c[15] && c[15].firstChild && c[15].firstChild.textContent), N(c[17] && c[17].innerText)].join(' | '));
      }
    });
    tp.querySelectorAll('.t2-cxl-row').forEach((r) => out.push('CXL ' + ['vc', 'ag', 'cu', 'px', 'ch', 'rs'].map((k) => tx(r, '.t2-cxl-' + k)).join(' | ')));
    return out;
  });
  return { head, prog, boats, modes, notice, lock, sel, trips };
}, host);

const cmp = (label, L, V) => {
  const a = JSON.stringify(L), b = JSON.stringify(V);
  if (a === b) { ok(true, label); return; }
  const la = Array.isArray(L) ? L : [L], vb = Array.isArray(V) ? V : [V];
  let shown = 0;
  for (let i = 0; i < Math.max(la.length, vb.length) && shown < 6; i++) if (JSON.stringify(la[i]) !== JSON.stringify(vb[i])) { console.log('      [' + i + ']\n        legacy: ' + JSON.stringify(la[i]).slice(0, 400) + '\n        vue:    ' + JSON.stringify(vb[i]).slice(0, 400)); shown++; }
  ok(false, label);
};

async function legacyDay(d) {
  await goView(page, 'booking', 500);
  await page.evaluate((dd) => { laBookingState({ tab: 'bytrip', date: dd, route: null }); try { _bkV2T2Pier = 'all'; _bkV2T2Family = ''; _bkV2T2Q = ''; } catch (_) {} bookingV2Render(); }, d);
  await page.waitForTimeout(1500);
  for (let i = 0; i < 3; i++) { await page.evaluate(() => bookingV2Render()); await page.waitForTimeout(700); }
  return read('#bkv2-host');
}
async function vueDay(d) {
  await goView(page, 'booking-vue', 500);
  await page.evaluate((dd) => window.laVue._test.byTrip(dd), d);
  await page.waitForFunction((dd) => !!document.querySelector('#bkvue-host .t2-shell') && document.querySelector('#bkvue-host .bt-dmo input')?.value === dd, d, { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(600);
  return read('#bkvue-host');
}

console.log('[0] what legacy By trip asks the server');
const L1 = await legacyDay(fx.D1);
const asked = await page.evaluate(() => [...new Set(window.__log)].sort());
console.log('      ' + asked.join('\n      '));
ok(asked.some((x) => /^GET \/operations\/by-trip /.test(x)) && asked.some((x) => /^FETCH \/v1\/bookings from,limit,to/.test(x)), 'legacy reads /operations/by-trip and the day\'s bookings');
ok(L1 && L1.trips.length === 3, 'legacy drew 3 trips on ' + fx.D1 + ' (' + (L1 ? L1.trips.length : 0) + ')');
ok(L1 && L1.trips.flat().filter((x) => x.startsWith('ROW ')).length >= 6, 'legacy drew the booking rows (' + (L1 ? L1.trips.flat().filter((x) => x.startsWith('ROW ')).length : 0) + ')');

for (const [n, d, L0] of [[1, fx.D1, L1], [2, fx.D2, null]]) {
  console.log('[' + n + '] ' + d + ' · legacy vs Vue');
  const L = L0 || await legacyDay(d);
  const V = await vueDay(d);
  ok(!!V, 'Vue drew By trip');
  if (!V || !L) continue;
  cmp('date header: ' + V.head, L.head, V.head);
  cmp('Programmes card (' + V.prog.length + ' lines)', L.prog, V.prog);
  cmp('Boats running card (' + V.boats.length + ' lines)', L.boats, V.boats);
  cmp('mode cards: ' + V.modes.join(' / '), L.modes, V.modes);
  cmp('Notice (' + V.notice.length + ' lines)', L.notice, V.notice);
  cmp('Seat Lock card: ' + V.lock.join(' / '), L.lock, V.lock);
  cmp('trips on the day: ' + V.trips.length, L.trips.length, V.trips.length);
  for (let i = 0; i < Math.max(L.trips.length, V.trips.length); i++) cmp('trip ' + (i + 1) + ' table, row by row (' + (V.trips[i] || []).length + ' lines)', L.trips[i], V.trips[i]);
}

console.log('[2b] a programme picked on the left (legacy bookingV2Tab2SetRoute)');
{
  await legacyDay(fx.D1);
  await page.evaluate((r) => { bookingV2Tab2SetRoute(r); }, fx.routes[0]);
  await page.waitForTimeout(900);
  const L = await read('#bkv2-host');
  await vueDay(fx.D1);
  await page.evaluate((r) => [...document.querySelectorAll('#bkvue-host .bt-pgv')].find((v) => v.getAttribute('title')?.startsWith('Speedboat') && v.innerText.includes('08:30')).click(), fx.routes[0]);
  await page.waitForTimeout(500);
  const V = await read('#bkvue-host');
  ok(!!(V.sel && L.sel), 'both show the picked trip\'s Boats running card');
  cmp('picked trip card: ' + (V.sel || []).join(' | '), L.sel, V.sel);
  cmp('picked trip only: ' + V.trips.length + ' table(s)', L.trips, V.trips);
  cmp('Programmes card with the pick', L.prog, V.prog);
  await page.evaluate(() => { try { bookingV2Tab2SetRoute(''); } catch (_) {} });
}
console.log('[3] write buttons open legacy By trip on that day');
const writes = [
  // the boat picker and Boat mode are Vue's since 7b (t_vue7b); the Van mode card, a row's "+ เลือกรถ" and the Notice's van cell enter
  // Vue's Van mode since 7c (t_vue7c); Re-confirm mode, the money cells and Restore are Vue's since 7d (t_vue7d); these stay legacy's
  // the add-on cell's ⬆ upgrade sale and + extra open Vue's own windows since 7h (t_vue7h)
  // the Pay chip opens Vue's pay window since 7e (t_vue7e)
  // + Lock seats opens the Seat Locks form in Vue since 7e (t_vue7e)
  // the Compact and Layer views are Vue's since 7k (t_vue7k): the switch stays on the Vue page (checked below)
];
for (const [what, sel] of writes) {
  await vueDay(fx.D2);
  const has = await page.evaluate((s) => !!document.querySelector(s), sel);
  if (!has) { ok(false, what + ': not found (' + sel + ')'); continue; }
  await page.evaluate(() => { _bkV2.tab = 'cal'; _bkV2.filterDate = null; });
  await page.evaluate((s) => document.querySelector(s).click(), sel);
  await page.waitForTimeout(500);
  const st = await page.evaluate(() => [document.querySelector('.nav-item.active')?.dataset.view, _bkV2.tab, _bkV2.filterDate].join(' '));
  ok(st === 'booking bytrip ' + fx.D2, what + ' → ' + st);
}

{
  // §vue7k · Compact stays on the Vue page and draws Vue's own Compact (no legacy ↗); back to Classic for what follows
  await vueDay(fx.D2);
  await page.evaluate(() => { _bkV2.tab = 'cal'; _bkV2.filterDate = null; });
  await page.evaluate(() => document.querySelector('#bkvue-host .btc-tg button[data-v="compact"]').click());
  await page.waitForTimeout(500);
  const st = await page.evaluate(() => [document.querySelector('.nav-item.active')?.dataset.view, _bkV2.tab, document.querySelector('#bkvue-host .bkvue-bytrip')?.classList.contains('btc')].join(' '));
  ok(st === 'booking-vue cal true', 'the Compact view stays on the Vue page → ' + st);
  await page.evaluate(() => document.querySelector('#bkvue-host .btc-tg button[data-v="classic"]').click());
  await page.waitForTimeout(300);
}

console.log('[4] a row opens the Vue booking detail');
await vueDay(fx.D1);
await page.evaluate(() => document.querySelector('#bkvue-host tr.t2-row[data-bk]').click());
await page.waitForTimeout(800);
const det = await page.evaluate(() => [document.querySelector('.nav-item.active')?.dataset.view, !!document.querySelector('#bkvue-host .bkv2-nb-back')].join(' '));
ok(det === 'booking-vue true', 'a row opens the booking detail on the Vue page: ' + det);

console.log('[5] the Calendar opens the Vue By trip on a day · laBookingDay()');
await page.evaluate(() => { window.laVue._test.openDetail(null); [...document.querySelectorAll('#bkvue-host .bkv2-utab')].find((b) => b.textContent.trim() === 'Calendar').click(); });
await page.waitForTimeout(400);
ok(await page.evaluate(() => laBookingDay() !== '' ? laBookingDay() === bookingV2Tab2ActiveDate() : true), 'on the Calendar tab laBookingDay() is legacy\'s day');
const calDay = await page.evaluate(() => { const c = document.querySelector('#bkvue-host .bkv2-cal-cell.today') || document.querySelector('#bkvue-host .bkv2-cal-cell[data-date]'); c.dispatchEvent(new MouseEvent('dblclick', { bubbles: true })); return c.dataset.date; });
await page.waitForTimeout(800);
const cal = await page.evaluate(() => [document.querySelector('.nav-item.active')?.dataset.view, document.querySelector('#bkvue-host .bkv2-utab.on')?.textContent.trim(), document.querySelector('#bkvue-host .bt-dmo input')?.value, laBookingDay()].join(' | '));
ok(cal === 'booking-vue | By trip · date | ' + calDay + ' | ' + calDay, 'double-click a day opens the Vue By trip there and laBookingDay() says so: ' + cal);
await page.evaluate(() => document.querySelector('#bkvue-host .bt-arw[title="Next day"]').click());
await page.waitForTimeout(500);
ok(await page.evaluate(() => laBookingDay()) === await page.evaluate(() => document.querySelector('#bkvue-host .bt-dmo input')?.value), 'the › arrow moves the day and laBookingDay() follows');

console.log('[6] a save of the day reads it again');
await vueDay(fx.D1);
const n0 = await page.evaluate(() => window.__log.filter((x) => x.startsWith('GET /operations/by-trip')).length);
await page.evaluate(() => window.laOps.wrote('booking'));
await page.waitForTimeout(1200);
ok(await page.evaluate((n) => window.__log.filter((x) => x.startsWith('GET /operations/by-trip')).length > n, n0), 'GET /operations/by-trip asked again after a save');

const real = errors.filter((e) => /^pageerror:|\[laVue\]|render failed/.test(e));
ok(real.length === 0, 'no page or Vue errors' + (real.length ? ': ' + real.slice(0, 3).join(' · ') : ''));
await close();
console.log(fails ? '\n✖ ' + fails + ' failed' : '\n✓ ผ่านทุกข้อ');
process.exit(fails ? 1 : 0);
