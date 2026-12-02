// t_vue7i · Booking › By trip · date in Vue, Phase 7i: a closed trip's results, against legacy's By trip on the SAME fake server answers.
//   npm run build:vue && node test/ui/t_vue7i.mjs
// One day, two programmes: Similan Speedboat runs (Anna), Similan PG is closed for weather (routes[].cancelled.closure_id) with its
// follow-up list: Finn awaiting, Gus notified (฿400 refundable), Ivy notified (nothing paid, a peanut allergy), Hana sent to a listed
// partner. The fake server answers move-targets / partners / partner companies and every write as operation-backend does (a booking write
// with the stored booking, send-to-partner with the closure); it starts again from the same data before each side.
// [1] Choose result… (legacy tcxDlgOpen → ops/27 tcxDlgRender / tcxDlgApply): the dialog's text on each result; Move program (the server's
//     programmes, the suggested one, All piers, another date, a pick), its 409 not_enough_seats → "Move anyway?" (OK / Cancel), Reschedule,
//     Refund, Credit (off with nothing paid), Cancel, a refusal (the dialog stays), → Partner (the form, the money boxes, the message, the van
//     per booking, the email line; a listed partner → partner_id; no email; a name typed in; the alerts) · same text, same questions, same
//     method / path / If-Match / body.
// [2] the banner (legacy tcxByTripBanner): its text; Move all n… (the bulk dialog: Move program with its confirm → POST …/move-program,
//     Send to partner with its confirm → POST …/send-to-partner); Resolve by booking (the panel: its text, Notify agent, Resolve with the
//     result select (refund, move), Email / Resend a listed partner).
// [3] the partner list editor (ops/27 partnerEditor): Add to list → POST /v1/partner-companies, Edit partner → PATCH …/{id}, the alert.
// [4] a Love Andaman (b2c_) booking's agency tab (legacy laAgencyTabInner): its text and look, the colour popover, PATCH /v1/agents/{id}.
// No page or Vue errors. (A day lock's §lkExpTime release time from + Lock seats is t_vue7e [5].)
// §afterSave · the fake server applies each yes to its data as operation-backend does (test/ui/lib/fakeOpsApply.mjs §weather: move
// program, reschedule, cancel-weather with its refund / credit, send-to-partner, the bulk move; notify from §money); after it, legacy's
// redrawn day and Vue's are compared row by row (the cards, per trip its rows and the closed trip's Manage cell and banner, the Notice).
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
  const D1 = day(5), D2 = day(7);
  const fam = (rid) => (typeof bookingV2RouteFamily === 'function' && bookingV2RouteFamily(rid)) || null;
  const isLand = (r) => typeof laIsLandRoute === 'function' && laIsLandRoute(r);
  const byName = (re) => ROUTES.find((r) => re.test(r.name) && !isLand(r.id));
  const rA = byName(/Similan Islands by Speedboat/), rW = byName(/Similan Islands - PG/), rC = byName(/Phi Phi Bamboo by Speedboat/);
  const bA = BOATS.find((b) => b.id === 'b1'), bW = BOATS.find((b) => b && b.id !== 'b1' && b.cap > 0);
  const ags = SB_AGENTS.filter((a) => a && a.id && a.name && a.id !== 'a_b2c').slice(0, 2);
  ags.forEach((a) => { a.payType = 'invoice'; });
  // every agent's colour set, so legacy's "colours in use" (SB_AGENTS) and the server's agents (GET /v1/agents color) are the same list (as t_vue7h)
  const agCol = SB_AGENTS.map((a) => (typeof bookingV2AgentColor === 'function' ? bookingV2AgentColor(a.id) : null));
  SB_AGENTS.forEach((a, i) => { a.color = agCol[i]; });
  const areas = (typeof SB_PICKUP_AREAS !== 'undefined' ? SB_PICKUP_AREAS : []).filter((a) => a && a.id && a.name);
  const areaPK = areas.find((a) => a.zone === 'PK') || areas[0];
  const H = (ad, chd, inf, foc) => ({ ad, chd, inf, foc, total: ad + chd + inf + foc });
  let seq = 0;
  const bk = (o) => {
    seq++;
    const id = 'srv-' + seq, ext = 'BK-T7I' + String(100 + seq);
    return Object.assign({ id, external_id: ext, code: ext, status: 'confirmed', version: 3, agent_id: ags[0].id, voucher_ref: 'VC7I' + seq,
      lead_pax: 'Guest ' + seq, hotel_name: 'Hotel ' + seq, room_number: '', pickup_area_id: areaPK && areaPK.id, pickup_area: areaPK && areaPK.name, pickup_zone: 'PK',
      pickup_self: false, total: 1000, owed: 1000, passengers: [], add_ons: [], payment_state: 'none', fee_items: [], reschedules: [], upgrades: [], trips: [],
      reconfirm: { status: 'done', via: 'list', at: D1 + 'T01:00:00Z', by: 'Nok', sent: false }, is_b2c_legacy: false, is_internal: false, is_company: false, internal_free: false }, o);
  };
  const trip = (rid, pax, ops) => ({ id: 't' + (seq + 1), route_id: rid, service_date: D1, booking_mode: 'seat', pax, pax_total: Object.values(pax).reduce((s, n) => s + n, 0),
    zone: 'PK', pickup_text: '07:15-07:30', subtotal: 1000, operations: Object.assign({ boat_id: null, boat_splits: [], van_parts: [], checkins: { van: [], pier: [] }, turn_back: null }, ops || {}) });
  const B0 = [];
  B0.push(bk({ lead_pax: 'Anna Runs', trips: [trip(rA.id, { ad_fr: 2 }, { boat_id: 'b1' })] }));
  B0.push(bk({ lead_pax: 'Finn Await', agent_id: ags[1].id, trips: [trip(rW.id, { ad_fr: 2 }, { boat_id: bW.id })] }));
  B0.push(bk({ lead_pax: 'Gus Notified', agent_id: ags[1].id, hotel_name: 'Kata Beach Resort', payment_state: 'partial',
    invoice: { id: 'inv-g', number: 'INV-7I3', kind: 'booking', status: 'partial', total: 1000, paid: 400, balance: 600, received: 400 }, trips: [trip(rW.id, { ad_fr: 2, chd_fr: 1 }, { boat_id: bW.id })] }));
  B0.push(bk({ lead_pax: 'Ivy Notified', hotel_name: 'Patong Inn', special_meals_allergies: 'peanut', trips: [trip(rW.id, { ad_fr: 3 }, { boat_id: bW.id })] }));
  B0.push(bk({ lead_pax: 'Hana Partner', agent_id: ags[1].id, trips: [trip(rW.id, { ad_fr: 2 }, { boat_id: bW.id })] }));
  // [4] · a Love Andaman (b2c_) booking on the running programme: its Agency cell is legacy's agency tab
  B0.push(bk({ lead_pax: 'Bea Direct', external_id: 'b2c_7i6', code: 'b2c_7i6', display_code: 'LA-7I6', trips: [trip(rA.id, { ad_fr: 2 }, { boat_id: 'b1' })] }));
  const CID = 'wx_7i1';
  const fu = (b, o) => Object.assign({ booking_id: b.id, status: 'awaiting', outcome: null, new_date: null, new_route_id: null, notified_at: null, notified_by: null, resolved_at: null, resolved_by: null,
    voucher_ref: b.voucher_ref, agent_id: b.agent_id, lead_pax: b.lead_pax, booking_status: 'confirmed', booking_mode: 'seat', pax: b.trips[0].pax_total, on_trip: true, payment_state: b.payment_state, refundable: 0 }, o);
  const CLOSURE0 = { id: CID, route_id: rW.id, service_date: D1, reason: 'weather', note: 'swell 3 m', closed_at: D1 + 'T00:00:00Z', closed_by: 'Nok', reopened_at: null,
    snapshot: { pax: 10, bookings: 4, ad: 9, chd: 1, by_agent: {}, break_even: 12, by: 'Nok', at: D1 + 'T00:30:00Z', before: 5 }, reason_log: [],
    counts: { awaiting: 1, notified: 2, resolved: 1 }, pax: { pending: 8, cancelled: 0, rescheduled: 0, moved: 0, partner: 2, total: 10 },
    bookings: [fu(B0[1]), fu(B0[2], { status: 'notified', notified_at: D1 + 'T02:00:00Z', refundable: 400 }), fu(B0[3], { status: 'notified', notified_at: D1 + 'T02:10:00Z' }),
      fu(B0[4], { status: 'resolved', outcome: 'partner', resolved_at: D1 + 'T03:00:00Z', resolved_by: 'Nok',
        partner: { name: 'Sea Star', price_per_head: 1200, pax: 2, cost: 2400, van: 'ours', drop_point: 'Chalong', drop_time: '08:00', ref: null, by: 'Nok', at: D1 + 'T03:00:00Z',
          partner_id: 'pc1', emailed_at: D1 + 'T03:01:00Z', emailed_to: 'ops@seastar.test', email_error: null } })] };
  const CO0 = [{ id: 'pc1', name: 'Sea Star', contact_name: 'Mai', email: 'ops@seastar.test', phone: null, line_id: null, price_per_head: 1200, note: null, active: true },
    { id: 'pc2', name: 'Blue Wave', contact_name: null, email: null, phone: '076 000', line_id: null, price_per_head: 900, note: null, active: true }];
  // §afterSave · the server's data, kept in place (the fake server applies each yes to it; __resetData puts the first copy back)
  const B = JSON.parse(JSON.stringify(B0)), CL = { [CID]: JSON.parse(JSON.stringify(CLOSURE0)) }, CO = JSON.parse(JSON.stringify(CO0)), ctr = { n: 0 };
  window.__resetData = () => { window.__fake.restore(); window.__B = B; };
  window.__B = B;
  const zeroPrep = { languages: {}, veg: 0, vegan: 0, halal: 0, allergy: 0, large_luggage: 0, longtail_join: 0, longtail_charter: 0, transfer_pax: 0 };
  const row = (b) => { const t = b.trips[0]; return { booking_id: b.id, code: b.code, lead_pax: b.lead_pax, trip_id: t.id, booking_mode: 'seat', pax: H(t.pax_total, 0, 0, 0), lt_join_pax: 0, lt_charter_boats: 0, transfer_pax: 0,
    other_trips: [], other_trips_pick: null, amount: 1000, pickup_time: null, pickup_time_end: null, pickup_at_pier: false, pickup_text: t.pickup_text, vehicle_line: '', special_request: '', payment_status: '' }; };
  const route = (r, o) => Object.assign({ route_id: r.id, route_name: r.name, family_id: (fam(r.id) || {}).id || null, pier: r.pier, departs: (r.times || [])[0] || null, bookings: 0, pax: H(0, 0, 0, 0), seat_pax: 0, charter_pax: 0,
    pending_approval: { bookings: 0, pax: 0 }, prep: zeroPrep, rows: [], unassigned: { boat: { bookings: 0, pax: 0 }, van: { bookings: 0, pax: 0 } }, boats: [], cancelled: null, cancelled_trip: { bookings: 0, pax: H(0, 0, 0, 0), pending: 0 }, checkin_lost: { ...H(0, 0, 0, 0), bookings: 0, booked: 0 } }, o);
  const byTrip = () => ({ date: D1, land: false, day: { bookings: 2, pax: H(4, 0, 0, 0), pending_approval: { bookings: 0, pax: 0 } },
    routes: [route(rA, { bookings: 2, pax: H(4, 0, 0, 0), seat_pax: 4, rows: [row(B[0]), row(B[5])], boats: [{ boat_id: bA.id, boat_name: bA.name, pax: 4, pax_by_type: { ad: 4, chd: 0, inf: 0, foc: 0 }, capacity: +bA.cap, over: false, over_by: 0, ovn_hold: null, charter: false }] }),
      route(rW, { cancelled: { closure_id: CID, reason: 'weather', note: 'swell 3 m' }, cancelled_trip: { bookings: 4, pax: H(9, 1, 0, 0), pending: 3 } })],
    warnings: { boat: { bookings: 0, pax: 0, by_route: [] }, van: { bookings: 0, pax: 0, by_route: [] }, reconfirm: { bookings: 0, pax: 0, by_route: [] } },
    ovn_holds: [], cancelled_trip: { bookings: 4, pax: 10, pending: 3, by_route: [{ route_id: rW.id, pax: 10 }] } });
  // the route-days' booked seats as the bookings above make them (Anna + Bea; the closed trip's four), as GET /v1/availability counts them
  const avail = [[rA, bA, 4], [rW, bW, 10]].map(([r, b, x]) => ({ route_id: r.id, service_date: D1, open: true, deployed_capacity: +b.cap, booked_pax: x, charter_pax: 0, locked_pax: 0, available_seats: +b.cap - x, unlimited: false,
    deployments: [{ boat_id: b.id, capacity: +b.cap, license_pax: b.licensePax || +b.cap, chartered: false }] }));
  // §afterSave · Phi Phi runs with no boat that day (sold with no quota): a booking moved onto it is counted there
  avail.push({ route_id: rC.id, service_date: D1, open: true, deployed_capacity: 0, booked_pax: 0, charter_pax: 0, locked_pax: 0, available_seats: 0, unlimited: false, deployments: [] });
  Object.keys(TRIPS).forEach((k) => { delete TRIPS[k]; });
  TRIPS[D1] = { [bA.id]: { route: rA.id, type: 'normal', booked: 0 }, [bW.id]: { route: rW.id, type: 'normal', booked: 0 } };
  if (typeof BOAT_CAP_OVR !== 'undefined') Object.keys(BOAT_CAP_OVR).forEach((k) => { delete BOAT_CAP_OVR[k]; });
  SB_BOOKINGS.length = 0;
  if (typeof SB_SEAT_LOCKS !== 'undefined') SB_SEAT_LOCKS.length = 0;
  if (typeof SB_INVOICES !== 'undefined') SB_INVOICES.length = 0;
  if (typeof SB_EXTRAS !== 'undefined') SB_EXTRAS.length = 0;
  if (typeof SB_WEATHER_CLOSURES !== 'undefined') { SB_WEATHER_CLOSURES.length = 0; SB_WEATHER_CLOSURES.push(O.weather.mapClosure(CLOSURE0)); }
  const names = {
    routes: ROUTES.map((r) => ({ id: r.id, name: r.name, kind: isLand(r.id) ? 'land' : 'marine', pier: r.pier || null, family_id: (fam(r.id) || {}).id || null, sort: r.sort ?? null, times: r.times || [],
      days: [{ date: D1, open: typeof bookingV2IsRouteOpenOn === 'function' ? !!bookingV2IsRouteOpenOn(r.id, D1) : true }] })),
    families: (window._BKV2_FAMILIES || []).map((f, i) => ({ id: f.id, name: f.name, color: f.color, sort: i })),
    agents: SB_AGENTS.map((a) => ({ id: a.id, name: a.name, code: a.code, pay_type: a.payType || null, color: typeof bookingV2AgentColor === 'function' ? bookingV2AgentColor(a.id) : null })),
    boats: BOATS.map((b) => ({ id: b.id, name: b.name, capacity: b.cap })),
    areas: areas.map((a) => ({ id: a.id, name: a.name, zone: a.zone || null, active: true })),
  };
  // the programmes a booking of the closed trip can move to (operation-backend moveTargets): this pier, all piers, another day
  const tg = (r, free, fits) => ({ route_id: r.id, name: r.name, pier: r.pier, free, time: (r.times || [])[0] || '', fits });
  const targets = (q) => {
    const T = [tg(rA, 18, true)];
    if (q.all_piers === 'true') T.push(tg(rC, 1, false));
    if (q.to_date && q.to_date !== D1) T.unshift(tg(rW, 30, true));
    return { closure_id: CID, to_date: q.to_date || D1, all_piers: q.all_piers === 'true', pax: 3, suggested_route_id: rA.id, targets: T };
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
    if (p === '/v1/weather-closures/partners') return { partners: [{ name: 'Sea Star', uses: 3, last_at: D1 + 'T03:00:00Z', price_per_head: 1200 }, { name: 'Old Partner', uses: 1, last_at: '2026-01-01T00:00:00Z', price_per_head: 700 }] };
    if (p === '/v1/weather-closures/' + CID + '/move-targets') return targets(q);
    if (p === '/v1/weather-closures/' + CID) return CL[CID];
    if (p === '/v1/partner-companies') return { partner_companies: CO };
    if (p === '/v1/pfm') return { rows: [] };
    if (p === '/v1/tour-sales') return { tour_sales: [] };
    if (p === '/v1/seat-locks') return { seat_locks: [], summary: {} };
    if (p === '/operations/van-board') return { date: q.date, routes: [] };
    if (p === '/operations/vans') return { vans: [] };
    if (p === '/v1/availability') return { days: avail.filter((a) => inRange(a.service_date, q)) };
    if (p === '/v1/routes') return { routes: names.routes };
    if (p === '/v1/route-families') return { families: names.families };
    if (p === '/v1/agents') return { agents: names.agents };
    if (p === '/v1/boats') return { boats: names.boats };
    if (p === '/v1/pickup-areas') return { areas: names.areas };
    if (p === '/v1/manifest') return { ...(avail.find((x) => x.route_id === q.route_id && x.service_date === q.date) || { route_id: q.route_id, service_date: q.date, deployed_capacity: 0, booked_pax: 0, locked_pax: 0, available_seats: 0, deployments: [] }),
      // §afterSave · the route-day's live bookings as the server has them now (legacy's refreshDay reads them after the bulk move)
      bookings: B.filter((b) => !['cancelled', 'cancelled_weather', 'rejected', 'pending_approval'].includes(b.status) && b.trips.some((t) => t.route_id === q.route_id && t.service_date === q.date)), pending_approval: [], rescheduled_away: [] };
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
    window.__log.push('WRITE ' + m + ' ' + p);           // §afterSave · settle() waits for a read after this
    const r = window.__reply ? window.__reply(m, p, b) : window.__defReply(m, p, b);
    if (r instanceof Error) return Promise.reject(r);
    const a = window.__fake.apply(m, p, b);           // §afterSave · the yes changes the server's data (its answer when it has one)
    return Promise.resolve(JSON.parse(JSON.stringify((a !== undefined ? a : r) ?? {})));
  };
  O.call = (m, p, b, h) => send(m, p, b, h);
  O.post = (p, b) => send('POST', p, b);
  O.patch = (p, b) => send('PATCH', p, b);
  O.bookingWrite = (m, p, bk, b) => send(m, p, b, bk && bk.opsVersion != null ? { 'If-Match': '"' + bk.opsVersion + '"' } : {});
  O.fail = (title, e) => { window.__fails.push(title + ' · ' + (e && e.message)); };
  const t0 = O.toast; O.toast = (o) => { window.__toasts.push(o.title + ' · ' + (o.sub || '')); try { return t0(o); } catch (_) { return null; } };
  const w0 = O.wrote; O.wrote = (k) => { window.__wrote.push(k); return w0(k); };
  window.__err = (status, code, message) => Object.assign(new Error(message), { status, code, body: { message, code } });
  // the fake operation-backend's answers to the writes: a booking write answers the booking as stored (legacy merges it into its copy)
  window.__defReply = (m, p, b) => {
    b = b || {};
    let mm;
    if ((mm = /^\/v1\/bookings\/([^/]+)\/(move-program|reschedule|cancel-weather)$/.exec(p))) {
      const bx = B.find((x) => x.id === decodeURIComponent(mm[1]));
      return mm[2] === 'cancel-weather' ? Object.assign({}, bx, { refunds: b.outcome === 'cancel' ? [] : [{ kind: b.outcome === 'credit' ? 'credit' : 'refund', amount: 400 }] }) : bx;
    }
    if (/\/send-to-partner$/.test(p) || /\/email-partner$/.test(p)) return Object.assign({}, CL[CID], { email: b.partner_id && b.email !== false ? { sent: true, to: 'ops@seastar.test' } : (/email-partner/.test(p) ? { sent: true, to: 'ops@seastar.test' } : null) });
    if (/^\/v1\/weather-closures\/[^/]+\/move-program$/.test(p)) return { moved: [{ booking_id: 'srv-3' }], skipped: [{ booking_id: 'srv-4', code: 'charter' }] };
    if (/\/notify$/.test(p)) return CL[CID];
    if (/^\/v1\/agents\/[^/]+$/.test(p)) return Object.assign({ id: decodeURIComponent(p.slice(11)) }, b);
    if (p === '/v1/partner-companies' && m === 'POST') { ctr.n++; const c = Object.assign({ id: 'pc-n' + ctr.n, contact_name: null, email: null, phone: null, line_id: null, price_per_head: null, note: null }, b); CO.push(c); return { partner_company: c }; }
    if ((mm = /^\/v1\/partner-companies\/([^/]+)$/.exec(p))) { const c = CO.find((x) => x.id === mm[1]); Object.assign(c, b); return { partner_company: c }; }
    return {};
  };
  const BT = { [D1]: byTrip() };
  window.__fake.use({ B, byTrip: BT, avail, closures: CL, partners: CO, ctr }, { row: (b) => row(b) });
  try { localStorage.setItem('la_bt_view', 'classic'); } catch (_) {}
  return { D1, D2, rA: rA.id, rW: rW.id, rC: rC.id, CID };
});
console.log('day', fx.D1, '· running', fx.rA, '· closed', fx.rW);

const dialogs = [];
let accept = true;
page.on('dialog', (d) => { dialogs.push(d.type() + ': ' + d.message()); void (accept || d.type() === 'alert' ? d.accept() : d.dismiss()); });
const reset = () => page.evaluate(() => { window.__sent = []; window.__fails = []; window.__toasts = []; window.__wrote = []; window.__reply = null; window.__log = []; }).then(() => { dialogs.length = 0; accept = true; });
const state = () => page.evaluate(() => ({ sent: window.__sent, fails: window.__fails, toasts: window.__toasts, wrote: window.__wrote, reads: window.__log.filter((x) => !/^WRITE /.test(x) && /by-trip|weather-closures/.test(x)) }));
const reqStr = (a) => a.map((r) => r.m + ' ' + r.p + ' ' + (r.h['If-Match'] || '-') + ' ' + JSON.stringify(r.b)).join(' ‖ ');
const cmp = (label, L, V) => {
  const a = JSON.stringify(L), b = JSON.stringify(V);
  if (a === b) { ok(true, label); return; }
  console.log('        legacy: ' + String(a).slice(0, 1400) + '\n        vue:    ' + String(b).slice(0, 1400));
  ok(false, label);
};
const closeAll = () => page.evaluate(() => { try { acctModalClose(); } catch (_) {} try { window._tcxD = null; } catch (_) {} try { laOpsPartnerClose(); } catch (_) {} });

async function legacyDay() {
  await closeAll();
  await page.evaluate(() => window.__resetData());
  await goView(page, 'booking', 400);
  await page.evaluate((dd) => { laBookingState({ tab: 'bytrip', date: dd, route: null }); try { _bkV2T2Pier = 'all'; _bkV2T2Family = ''; _bkV2T2Q = ''; _bkV2T2Sort = { col: '', dir: 'asc' }; } catch (_) {}
    _bkV2.boatAssignMode = false; _bkV2.vanAssignMode = false; _bkV2.reconfirmMode = false;
    // every step starts again from the server's bookings (legacy merges a write's answer into its own copy)
    (window.__B || []).forEach((ob) => { const i = SB_BOOKINGS.findIndex((b) => b && (b.opsId === ob.id || b.id === ob.external_id)); if (i >= 0) SB_BOOKINGS[i] = window.laOps.bookings.fromServer(JSON.parse(JSON.stringify(ob))); });
    bookingV2Render(); }, fx.D1);
  await page.waitForTimeout(1100);
  // legacy holds a closed trip's follow-up list once ops/27 has read it (the Manage panel, the dialog): read it here as they would
  await page.evaluate((cid) => window.laOps.weather.refreshDetail(cid), fx.CID);
  for (let i = 0; i < 2; i++) { await page.evaluate(() => bookingV2Render()); await page.waitForTimeout(400); }
}
async function vueDay() {
  await closeAll();
  await page.evaluate(() => window.__resetData());
  await goView(page, 'booking-vue', 400);
  await page.evaluate((dd) => window.laVue._test.byTrip(dd), fx.D1);
  await page.waitForFunction((dd) => !!document.querySelector('#bkvue-host .t2-shell') && document.querySelector('#bkvue-host .bt-dmo input')?.value === dd, fx.D1, { timeout: 8000 }).catch(() => {});
  await page.evaluate(() => window.laOps.wrote('booking'));      // the day read again from the fresh data
  await page.waitForTimeout(1100);
}
const HOST = { L: '#bkv2-host', V: '#bkvue-host' };
const WIN = { L: '#acct-modal > div', V: '#bkvue-wx > div, #bkvue-wxpanel > div' };
const ED = { L: '#la-ptn-ed', V: '#bkvue-ptn-ed' };
/** the open window: its words (whitespace dropped), each visible field's value / checked state, the radio picked */
const winText = (s, w) => page.evaluate((q) => {
  const m = document.querySelector(q); if (!m) return null;
  const c = m.cloneNode(true);
  // a textarea's words are its value (legacy writes them as its text, Vue as its value): compared with the fields
  c.querySelectorAll('datalist, select, textarea').forEach((x) => x.remove());
  const vis = (x) => x.type !== 'hidden' && !(x.style && x.style.display === 'none');
  const f = [...m.querySelectorAll('input, textarea, select')].filter(vis).map((x) => (x.type === 'checkbox' || x.type === 'radio' ? x.checked : x.value)
    + (x.tagName === 'SELECT' ? '[' + [...x.options].map((o) => o.text + (o.disabled ? '(off)' : '')).join(';') + ']' : ''));
  return c.textContent.replace(/\s+/g, '') + ' | ' + f.join(' ');
}, (w || WIN)[s]);
const rowBtn = (s, lead, sel) => page.evaluate(([h, ld, q]) => { const tr = [...document.querySelectorAll(h + ' tr.t2-row')].find((t) => t.innerText.includes(ld)); const b = tr && tr.querySelector(q); if (b) b.click(); return !!b; }, [HOST[s], lead, sel]);
const inWin = (s, fn, arg) => page.evaluate(([w, f, a]) => { const m = document.querySelector(w); return m ? eval(f)(m, a) : null; }, [WIN[s], fn.toString(), arg]);
const clickText = (s, re) => inWin(s, (m, r) => { const b = [...m.querySelectorAll('button, label')].find((x) => new RegExp(r).test(x.textContent.trim())); if (b) b.click(); return !!b; }, re);
const typeAt = (s, q, v, evs) => inWin(s, (m, [qq, val, ev]) => { const el = typeof qq === 'number' ? m.querySelectorAll('input:not([type=hidden]):not([type=radio]):not([type=checkbox])')[qq] : m.querySelector(qq);
  el.value = val; (ev || ['input']).forEach((e) => el.dispatchEvent(new Event(e, { bubbles: true }))); return true; }, [q, v, evs]);
const pickRadio = (s, name) => inWin(s, (m, nm) => { const l = [...m.querySelectorAll('label')].find((x) => x.querySelector('input[type=radio]') && x.textContent.includes(nm)); const r = l && l.querySelector('input'); if (r) { r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); } return !!r; }, name);
const OPEN = { L: 'button[onclick*="tcxDlgOpen"]', V: '[data-wx="choose"]' };
/** §afterSave · what a result changes on screen: the day's cards (t_vue7a's reading), per trip its rows (lead · AD · the Manage cell of a
    closed trip, its words without the "opens legacy" notes), the closed trip's banner and the Notice */
const NOLEG = (s) => String(s || '').replace(/ · opens legacy By trip/g, '').replace(/ ?↗/g, '').replace(/^opens legacy By trip$/, '');
const tripRows = (host) => page.evaluate(([h, nl]) => {
  const N = (x) => String(x || '').replace(/\s+/g, ' ').trim();
  const NL = eval(nl);
  return [...document.querySelectorAll(h + ' .t2-trip')].map((tp, i) => {
    const wx = /manage/i.test(tp.querySelector('thead th:last-child')?.innerText || '');
    const ban = tp.querySelector('[data-wxban]') || [...tp.children].find((x) => /Trip cancelled/.test(x.textContent));
    return ['TRIP ' + (i + 1) + (wx ? ' closed' : '') + (ban ? ' | ' + N(ban.textContent) : '')].concat([...tp.querySelectorAll('tbody > tr.t2-row')].map((tr) => {
      const c = tr.children;
      return [N(c[2].querySelector('.t2-lead')?.innerText), N(c[3].innerText), wx ? NL(N(c[c.length - 1].innerText)) : ''].join(' | ');
    }));
  });
}, [host, NOLEG.toString()]);
const notice = (host) => page.evaluate((h) => {
  const N = (x) => String(x || '').replace(/\s+/g, ' ').trim();
  const nc = document.querySelector(h + ' .bt-notice .bt-ncb'); if (!nc) return [];
  return [...nc.children].filter((x) => !x.classList.contains('t2-hd-warn')).map((x) => 'NC ' + N(x.innerText));
}, host);
const drawn = async (host) => (await dayCards(page, host)).concat(...(await tripRows(host)), await notice(host));
const rowHas = (lead, x) => (a) => a.some((l) => l.startsWith(lead + ' |') && l.includes(x));
const noRow = (lead) => (a) => !a.some((l) => l.startsWith(lead + ' |'));

/** one action on both sides: open (`opener(side)`), run `act(side)`, compare the window, the questions, the requests */
async function same(name, opener, act, opt = {}) {
  const run = async (s) => {
    await (s === 'L' ? legacyDay() : vueDay());
    await reset(); accept = opt.accept !== false;
    if (opt.reply) await page.evaluate((r) => { window.__reply = eval(r); }, opt.reply);
    const day0 = opt.kind ? await drawn(HOST[s]) : null;
    const hit = await opener(s);
    await page.waitForTimeout(900);
    const w0 = await winText(s);
    if (act) { await act(s); await page.waitForTimeout(1100); }
    const st = await state();
    const w1 = await winText(s);
    // §afterSave · legacy does not draw By trip again under its open follow-up panel (Resolve by booking): it is closed first, as staff
    // would, and the day drawn (Vue draws its day behind its panel)
    if (opt.kind && opt.stays && s === 'L') await page.evaluate(() => { try { acctModalClose(); } catch (_) {} try { bookingV2Render(); } catch (_) {} });
    // §afterSave · the day behind the window, once it has been read again and drawn
    const read = opt.kind ? await settle(page, HOST[s], { echo: s === 'L' }) : false;
    return { hit, w0, w1, d: dialogs.slice(), st, day0, read, day1: opt.kind ? await drawn(HOST[s]) : null };
  };
  const L = await run('L'), V = await run('V');
  await logSkipped(page, name);
  if (opt.kind) sameAfter(ok, name, { L0: L.day0, La: L.day1, Va: V.day1, expect: opt.expect, readL: L.read, readV: V.read });
  ok(L.hit && V.hit, name + ' · the button is on both sides');
  cmp(name + ' · the window opens the same', L.w0, V.w0);
  if (!act) return { L, V };
  if (opt.mid) cmp(name + ' · then the window says the same', L.w1, V.w1);
  ok(L.d.join('|') === V.d.join('|'), name + ' · the same questions: ' + (V.d.join(' / ') || '(none)') + (L.d.join('|') === V.d.join('|') ? '' : '\n        legacy: ' + L.d.join(' / ')));
  const ls = L.st.sent, vs = V.st.sent;
  if (opt.none) ok(!ls.length && !vs.length, name + ' · nothing sent on either side');
  else ok(ls.length > 0 && reqStr(ls) === reqStr(vs), name + ' · the same requests: ' + reqStr(vs) + (reqStr(ls) === reqStr(vs) ? '' : '\n        legacy: ' + reqStr(ls)));
  ok(L.st.fails.join() === V.st.fails.join(), name + ' · the same red toast: ' + (V.st.fails.join(' / ') || '(none)') + (L.st.fails.join() === V.st.fails.join() ? '' : '\n        legacy: ' + L.st.fails.join(' / ')));
  if (opt.toasts) ok(L.st.toasts.join('|') === V.st.toasts.join('|'), name + ' · the same toasts: ' + V.st.toasts.join(' / ') + (L.st.toasts.join('|') === V.st.toasts.join('|') ? '' : '\n        legacy: ' + L.st.toasts.join(' / ')));
  if (opt.kind) ok(V.st.wrote.includes(opt.kind) && V.st.reads.some((x) => /^GET \/operations\/by-trip/.test(x)) && !V.st.fails.length && (opt.stays ? V.w1 !== null : V.w1 === null) && (L.w1 === null) === (V.w1 === null),
    name + ' · after the yes: wrote ' + opt.kind + ', the day read again, the window ' + (V.w1 === null ? 'closed' : 'stays'));
  if (opt.keep) ok(!V.st.wrote.length && V.w1 === V.w0 && L.w1 !== null, name + ' · nothing written, the window stays as it was');
  return { L, V };
}
const choose = (lead) => (s) => rowBtn(s, lead, OPEN[s]);

console.log('[1] Choose result… (legacy tcxDlgOpen → ops/27 tcxDlgRender / tcxDlgApply)');
{
  const r = await same('Gus: open (Reschedule, the day after)', choose('Gus Notified'), null);
  ok(/TRIPCANCELLED·WEATHER/.test(r.V.w0) && /VC7I3·/.test(r.V.w0) && /·3pax/.test(r.V.w0) && /Newdate\(sameprogram\)/.test(r.V.w0), 'the dialog: the reason, the voucher, 3 pax, Reschedule\'s new date');
  const t = await same('Ivy: Credit is off (nothing paid) · Refund says nothing has been paid', choose('Ivy Notified'), async (s) => { await clickText(s, '^Refund$'); }, { none: true, mid: true });
  ok(/nothinghasbeenpaid/.test(t.V.w1), 'Refund: "nothing has been paid"');
}
for (const [what, btn, txt] of [['Refund', '^Refund$', /฿400isrefunded/], ['Credit', '^Credit$', /฿400staysasagentcredit/], ['Cancel', '^Cancel$', /invoicevoided·norefund/]]) {
  const r = await same('Gus: ' + what + ' → POST …/cancel-weather', choose('Gus Notified'), async (s) => {
    await clickText(s, btn); await page.waitForTimeout(300);
    if (s === 'V') ok(txt.test(await winText('V')), what + ': the text says ' + txt);
    await clickText(s, '^Apply$');
  }, { kind: 'weather', toasts: true });
  void r;
}
await same('Gus: Reschedule to the day after → POST …/reschedule', choose('Gus Notified'), async (s) => { await clickText(s, '^Apply$'); }, { kind: 'weather' });
await same('Gus: Cancel refused (409) → the red toast, the dialog stays', choose('Gus Notified'), async (s) => {
  await clickText(s, '^Cancel$'); await page.waitForTimeout(300);
  await clickText(s, '^Apply$');
}, { reply: `(m, p, b) => (/cancel-weather/.test(p) ? window.__err(409, 'booking_closed', 'Booking has travelled') : window.__defReply(m, p, b))`, mid: true });
await same('Gus: Move program → the server\'s programmes, the suggested one → POST …/move-program with If-Match', choose('Gus Notified'), async (s) => {
  await clickText(s, '^Move program$'); await page.waitForTimeout(700);
  await clickText(s, '^Apply$');
}, { kind: 'weather' });
await same('Gus: Move program, All piers, another date, a pick (the date-changes chip, a full programme in red)', choose('Gus Notified'), async (s) => {
  await clickText(s, '^Move program$'); await page.waitForTimeout(500);
  await clickText(s, '^All piers$'); await page.waitForTimeout(500);
  await typeAt(s, 'input[type=date]', fx.D2, ['change']); await page.waitForTimeout(600);
}, { none: true, mid: true });
await same('Gus: Move program to the full one → 409 not_enough_seats → "Move anyway?" OK → again with move_anyway', choose('Gus Notified'), async (s) => {
  await clickText(s, '^Move program$'); await page.waitForTimeout(500);
  await clickText(s, '^All piers$'); await page.waitForTimeout(600);
  await pickRadio(s, (await page.evaluate((r) => ROUTES.find((x) => x.id === r).name, fx.rC))); await page.waitForTimeout(200);
  await clickText(s, '^Apply$');
}, { kind: 'weather', reply: `(m, p, b) => (/move-program/.test(p) && !(b && b.move_anyway) ? window.__err(409, 'not_enough_seats', 'Only 1 seat(s) free on that trip for 3 guest(s). Send move_anyway: true to move anyway.') : window.__defReply(m, p, b))` });
await same('Gus: the same, Cancel on "Move anyway?" → nothing more, no toast, the dialog stays', choose('Gus Notified'), async (s) => {
  await clickText(s, '^Move program$'); await page.waitForTimeout(500);
  await clickText(s, '^All piers$'); await page.waitForTimeout(600);
  await pickRadio(s, (await page.evaluate((r) => ROUTES.find((x) => x.id === r).name, fx.rC))); await page.waitForTimeout(200);
  await clickText(s, '^Apply$');
}, { accept: false, reply: `(m, p, b) => (/move-program/.test(p) && !(b && b.move_anyway) ? window.__err(409, 'not_enough_seats', 'Only 1 seat(s) free on that trip for 3 guest(s). Send move_anyway: true to move anyway.') : window.__defReply(m, p, b))` });

console.log('[1b] → Partner (legacy tcxPtBody / tcxPtApply over ops/27 sendPartner)');
const ptOpen = (lead) => async (s) => { const h = await choose(lead)(s); await page.waitForTimeout(500); await clickText(s, '→ Partner$'); await page.waitForTimeout(700); return h; };
const ptName = (s, v) => typeAt(s, '#tcxp-name', v, ['input', 'change']);
const ptPpx = (s, v) => typeAt(s, '#tcxp-ppx', v, ['input']);
await same('Ivy: → Partner, a listed partner (Sea Star: its price, the email line), our van to Chalong by 07:30 → POST …/send-to-partner with partner_id', ptOpen('Ivy Notified'), async (s) => {
  await ptName(s, 'Sea Star'); await page.waitForTimeout(300);
  await typeAt(s, 'input[placeholder="e.g. Rassada Pier"]', 'Chalong'); await typeAt(s, 'input[type=time]', '07:30'); await typeAt(s, 'input[placeholder^="confirmation"]', 'SS-991');
  await page.waitForTimeout(400);
}, { none: true, mid: true });
await same('Ivy: → Partner, Sea Star, send', ptOpen('Ivy Notified'), async (s) => {
  await ptName(s, 'Sea Star'); await page.waitForTimeout(300);
  await typeAt(s, 'input[placeholder="e.g. Rassada Pier"]', 'Chalong'); await typeAt(s, 'input[type=time]', '07:30');
  await page.waitForTimeout(300);
  await clickText(s, '^Apply$');
}, { kind: 'weather', toasts: true });
await same('Gus: → Partner, Sea Star with the email unticked, the partner picks up → email: false', ptOpen('Gus Notified'), async (s) => {
  await ptName(s, 'Sea Star'); await page.waitForTimeout(300);
  await clickText(s, '^Partner picks up$'); await page.waitForTimeout(300);
  await inWin(s, (m) => { const c = m.querySelector('#tcxp-mail input[type=checkbox]'); c.checked = false; c.dispatchEvent(new Event('change', { bubbles: true })); });
  await page.waitForTimeout(200);
  if (s === 'V') ok(/Partner picks up: Kata Beach Resort 07:15-07:30/.test(await winText('V')), 'the message: "Partner picks up: Kata Beach Resort 07:15-07:30"');
  await clickText(s, '^Apply$');
}, { kind: 'weather', toasts: true });
await same('Gus: → Partner, a name typed in (not listed), ฿500 a head → no partner_id', ptOpen('Gus Notified'), async (s) => {
  await ptName(s, 'Andaman Sun'); await ptPpx(s, '500'); await page.waitForTimeout(300);
  await clickText(s, '^Apply$');
}, { kind: 'weather' });
await same('Gus: → Partner with no price → legacy\'s alert, nothing sent', ptOpen('Gus Notified'), async (s) => {
  await ptName(s, 'Andaman Sun'); await page.waitForTimeout(200);
  await clickText(s, '^Apply$');
}, { none: true, keep: false });
await same('Gus: → Partner with no name → legacy\'s alert, nothing sent', ptOpen('Gus Notified'), async (s) => { await clickText(s, '^Apply$'); }, { none: true });
await same('Gus: → Partner refused → the red toast, the dialog stays', ptOpen('Gus Notified'), async (s) => {
  await ptName(s, 'Blue Wave'); await page.waitForTimeout(300);
  await clickText(s, '^Apply$');
}, { mid: true, reply: `(m, p, b) => (/send-to-partner/.test(p) ? window.__err(409, 'already_resolved', 'Booking is already resolved') : window.__defReply(m, p, b))` });

console.log('[2] the closed trip\'s banner (legacy tcxByTripBanner): Move all n… and Resolve by booking');
const banner = (s) => page.evaluate((h) => { const t = [...document.querySelectorAll(h + ' .t2-trip-wx')][0]; if (!t) return null;
  const b = t.querySelector('[data-wxban]') || [...t.children].find((x) => /Trip cancelled/.test(x.textContent)); return b ? b.textContent.replace(/\s+/g, ' ').trim() : null; }, HOST[s]);
{
  await legacyDay(); const L = await banner('L');
  await vueDay(); const V = await banner('V');
  cmp('the banner: ' + V, L, V);
}
const bulk = (s) => page.evaluate((h) => { const b = [...document.querySelectorAll(h + ' .t2-trip-wx button')].find((x) => /^Move all/.test(x.textContent.trim())); if (b) b.click(); return !!b; }, HOST[s]);
await same('Move all 3… (Finn, Gus and Ivy): Move program → the confirm → POST /v1/weather-closures/{id}/move-program, the skipped toast', bulk, async (s) => {
  await page.waitForTimeout(500);
  await clickText(s, '^Apply to 3$');
}, { kind: 'weather', toasts: true });
await same('Move all 3…: Cancel on the confirm → nothing sent', bulk, async (s) => { await page.waitForTimeout(500); await clickText(s, '^Apply to 3$'); }, { none: true, accept: false });
await same('Move all 3…: → Send to partner (Sea Star, ฿1,000) → the confirm → POST …/send-to-partner with all three', bulk, async (s) => {
  await clickText(s, '→ Send to partner$'); await page.waitForTimeout(600);
  await ptName(s, 'Sea Star'); await ptPpx(s, '1000'); await page.waitForTimeout(300);
  await inWin(s, (m) => { const b = [...m.querySelectorAll('button')].filter((x) => x.textContent.trim() === 'Partner picks up')[1]; b.click(); });
  await page.waitForTimeout(400);
  await clickText(s, '^Apply to 3$');
}, { kind: 'weather', toasts: true });
const panel = (s) => page.evaluate((h) => { const b = [...document.querySelectorAll(h + ' .t2-trip-wx button')].find((x) => x.textContent.trim() === 'Resolve by booking'); if (b) b.click(); return !!b; }, HOST[s]);
const pRow = (s, bid, q) => inWin(s, (m, [b, qq, side]) => { const r = side === 'L' ? m.querySelector('[data-bid="' + b + '"]')?.closest('div[style*="border-bottom"]') : m.querySelector('[data-wxrow="' + b + '"]'); return !!r && !!r.querySelector(qq); }, [bid, q, s]);
void pRow;
const pSel = (s, bid, v) => inWin(s, (m, [b, val, side]) => { const el = side === 'L' ? m.querySelector('#wx-out-' + b) : m.querySelector('[data-wxrow="' + b + '"] [data-wxp="out"]'); el.value = val; el.dispatchEvent(new Event('change', { bubbles: true })); return true; }, [bid, v, s]);
const pBtn = (s, bid, act) => inWin(s, (m, [b, a, side]) => { const el = side === 'L' ? m.querySelector('[data-la-wx="' + a + '"][data-bid="' + b + '"]') : m.querySelector('[data-wxrow="' + b + '"] [data-wxp="' + a + '"]'); if (el) el.click(); return !!el; }, [bid, act, s]);
await same('Resolve by booking: Notify agent (Finn) → POST …/notify', panel, async (s) => { await pBtn(s, 'srv-2', 'notify'); }, { kind: 'weather', stays: true });
await same('Resolve by booking: Gus → Refund → Resolve → POST …/cancel-weather', panel, async (s) => { await pSel(s, 'srv-3', 'refund'); await page.waitForTimeout(200); await pBtn(s, 'srv-3', 'resolve'); }, { kind: 'weather', stays: true, toasts: true });
await same('Resolve by booking: Ivy → Move program (same day) → the server\'s suggestion → POST …/move-program', panel, async (s) => { await pSel(s, 'srv-4', 'move'); await page.waitForTimeout(300); await pBtn(s, 'srv-4', 'resolve'); }, { kind: 'weather', stays: true });
await same('Resolve by booking: Hana (sent to Sea Star) → Resend → POST …/email-partner', panel, async (s) => { await pBtn(s, 'srv-5', 'email'); }, { stays: true, toasts: true });

console.log('[3] the partner list editor (ops/27 partnerEditor / savePartnerForm)');
const edText = (s) => page.evaluate((q) => { const m = document.querySelector(q); if (!m || !m.textContent.trim()) return null; const c = m.cloneNode(true);
  // the company list on the left is legacy's list as it last read it (it keeps it across this test's resets): the form is compared
  [...c.querySelectorAll('div')].find((x) => /^240px/.test(x.style.gridTemplateColumns))?.firstElementChild?.remove();
  return c.textContent.replace(/\s+/g, '') + ' | ' + [...m.querySelectorAll('input')].map((x) => (x.type === 'checkbox' ? x.checked : x.value)).join(' '); }, ED[s]);
const edType = (s, id, v) => page.evaluate(([q, i, val]) => { const el = document.querySelector(q + ' #la-ptn-' + i); el.value = val; el.dispatchEvent(new Event('input', { bubbles: true })); }, [ED[s], id, v]);
const edSave = (s) => page.evaluate((q) => [...document.querySelectorAll(q + ' button')].find((b) => /^(Add partner|Save changes)$/.test(b.textContent.trim()))?.click(), ED[s]);
for (const [name, typed, fill, alert] of [['Add to list (a name typed in) → POST /v1/partner-companies', 'Andaman Sun', [['email', 'book@sun.test'], ['price_per_head', '650']]],
  ['Edit partner (Sea Star) → PATCH /v1/partner-companies/pc1', 'Sea Star', [['phone', '076 111'], ['contact_name', '']]],
  ['Add email (Blue Wave, no email)', 'Blue Wave', [['email', 'blue@wave.test']]],
  ['Partners (no name) → a new one with no name → the alert', '', [], true]]) {
  const run = async (s) => {
    await (s === 'L' ? legacyDay() : vueDay()); await reset();
    await ptOpen('Gus Notified')(s);
    if (typed) { await ptName(s, typed); await page.waitForTimeout(300); }
    await inWin(s, (m) => m.querySelector('#tcxp-mail button').click());
    await page.waitForTimeout(600);
    const e0 = await edText(s);
    for (const [k, v] of fill) await edType(s, k, v);
    await edSave(s); await page.waitForTimeout(900);
    return { e0, e1: await edText(s), w1: await winText(s), st: await state(), d: dialogs.slice() };
  };
  const L = await run('L'), V = await run('V');
  cmp(name + ' · the editor opens the same', L.e0, V.e0);
  ok(L.d.join('|') === V.d.join('|'), name + ' · the same questions: ' + (V.d.join(' / ') || '(none)'));
  ok(reqStr(L.st.sent) === reqStr(V.st.sent) && (alert ? !V.st.sent.length : V.st.sent.length === 1), name + ' · the same requests: ' + (reqStr(V.st.sent) || '(none)') + (reqStr(L.st.sent) === reqStr(V.st.sent) ? '' : '\n        legacy: ' + reqStr(L.st.sent)));
  if (!alert) { ok((L.e1 === null) === (V.e1 === null) && V.e1 === null, name + ' · the editor closed'); cmp(name + ' · then the dialog says the same', L.w1, V.w1); }
}
await closeAll();

console.log('[4] a Love Andaman (b2c_) booking\'s agency tab (legacy laAgencyTabStyle / laAgencyTabInner → bookingV2AgentColorEdit)');
{
  const run = async (s) => {
    await (s === 'L' ? legacyDay() : vueDay()); await reset();
    const q = s === 'L' ? 'td.t2-ag > div.la-agtab' : 'td.t2-ag > div[data-agcol="b2c"]';
    const tab = await page.evaluate(([h, qq]) => {
      const tr = [...document.querySelectorAll(h + ' tr.t2-row')].find((t) => t.innerText.includes('Bea Direct')); const c = tr && tr.querySelector(qq);
      if (!c) return null;
      const out = c.getAttribute('title') + ' | ' + c.textContent.replace(/\s+/g, ' ').trim() + ' | ' + ['display', 'maxWidth', 'alignItems', 'gap', 'overflow', 'boxSizing', 'border', 'borderRadius', 'margin', 'padding', 'boxShadow', 'cursor'].map((k) => getComputedStyle(c)[k]).join(';') + ' | ' + (c.firstElementChild && c.firstElementChild.style.width + 'x' + c.firstElementChild.style.height + ' ' + !!c.firstElementChild.style.backgroundImage);
      c.dispatchEvent(new MouseEvent('click', { bubbles: true })); return out;
    }, [HOST[s], q]);
    await page.waitForTimeout(500);
    const pop = s === 'L' ? '#bkv2-agcol-pop' : '#bkvue-agcol-pop';
    const t0 = await page.evaluate((id) => { const p = document.querySelector(id); return p ? p.textContent.replace(/\s+/g, '') : null; }, pop);
    await page.evaluate((id) => document.querySelector(id + ' button[title="#e67e22"]')?.click(), pop);
    await page.waitForTimeout(900);
    return { tab, t0, st: await state() };
  };
  const L = await run('L'), V = await run('V');
  cmp('the tab: ' + V.tab, L.tab, V.tab);
  cmp('a click opens the same colour popover', L.t0, V.t0);
  ok(L.st.sent.length === 1 && reqStr(L.st.sent) === reqStr(V.st.sent), 'a colour → the same request: ' + reqStr(V.st.sent) + (reqStr(L.st.sent) === reqStr(V.st.sent) ? '' : '\n        legacy: ' + reqStr(L.st.sent)));
}
await closeAll();

const real = errors.filter((e) => /^pageerror:|\[laVue\]|render failed/.test(e));
ok(real.length === 0, 'no page or Vue errors' + (real.length ? ': ' + real.slice(0, 3).join(' · ') : ''));
await close();
console.log(fails ? '\n✖ ' + fails + ' failed' : '\n✓ ผ่านทุกข้อ');
process.exit(fails ? 1 : 0);
