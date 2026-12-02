// t_vue7n · Booking › By trip · date in Vue, Phase 7n: the last controls that opened legacy, against legacy's By trip on the SAME fake
// server answers.
//   npm run build:vue && node test/ui/t_vue7n.mjs
// One day, two sea programmes. Similan Speedboat runs with an agent's seat lock (one booking drew 2 seats from it) and an office lock,
// a self-arrive booking, a booking waiting for a discount; Phi Phi with a whole-boat hold, a self-arrive booking that also goes back on its
// own, a booking waiting over the cap. The bookings carry each re-confirm status (one with the colour staff picked).
// [1] Classic rows: the lead cell (its re-confirm colour, ink and title, the 🚶 มาเอง tag and its title); the waiting rows' every cell
//     (🔒 กันที่นั่งไว้ / ไม่กันที่นั่ง, the amount, VC, ✓ อนุมัติ, the titles), in the normal view and in Van mode · row by row.
// [2] The Seat Lock card's ⚙ and a lock row's จัดการ open the lock's window (legacy bookingV2LockManageOpen): its head, figures and history;
//     from it + เพิ่มที่นั่ง (POST /v1/seat-locks/{id}/add), ปล่อย (POST …/release), + กรุ๊ปย่อย (POST …/sub-groups) and ดูทั้งหมด → (the
//     Seat Locks tab) · the same dialogs, method / path / If-Match / body; a refusal changes nothing.
// [3] A whole-boat hold (the card's chip and the hold row's จัดการ) opens the hold's window (legacy bookingV2BoatLockEditOpen): its text;
//     save (PATCH /v1/seat-locks/{id}), ปล่อยลำ (the question, POST …/release), เหมาลำ (the Vue booking form).
// [4] A waiting row's ✓ อนุมัติ: GET /v1/bookings/{id}/approval-impact, the question's seats, POST /v1/bookings/{id}/approve with If-Match;
//     a refusal changes nothing.
// [5] Nothing on By trip opens legacy any more (InvDocDialog's ✎ แก้ไขใบ aside).
// After each yes, legacy's and Vue's redrawn day are compared row by row (fakeOpsApply sameAfter). No page or Vue errors.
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
  const rA = byName(/Similan Islands by Speedboat/), rC = byName(/Phi Phi Bamboo by Speedboat/);
  const bA = BOATS.find((b) => b.id === 'b1'), others = BOATS.filter((b) => b && b.id !== 'b1' && b.cap > 0), bC = others[0], bH = others[1] || others[0], bX = others[2] || others[0];
  const ags = SB_AGENTS.filter((a) => a && a.id && a.name && a.id !== 'a_b2c').slice(0, 3);
  ags.forEach((a) => { a.payType = 'invoice'; });
  const agCol = SB_AGENTS.map((a) => (typeof bookingV2AgentColor === 'function' ? bookingV2AgentColor(a.id) : null));
  SB_AGENTS.forEach((a, i) => { a.color = agCol[i]; });
  const areas = (typeof SB_PICKUP_AREAS !== 'undefined' ? SB_PICKUP_AREAS : []).filter((a) => a && a.id && a.name);
  const areaPK = areas.find((a) => a.zone === 'PK') || areas[0];
  const H = (ad, chd, inf, foc) => ({ ad, chd, inf, foc, total: ad + chd + inf + foc });
  let seq = 0;
  const rc = (s) => ({ status: s, via: s ? 'list' : null, at: s ? D1 + 'T01:00:00Z' : null, by: s ? 'Nok' : null, sent: false });
  const bk = (o) => {
    seq++;
    const id = 'srv-' + seq, ext = 'BK-T7N' + String(100 + seq);
    return Object.assign({ id, external_id: ext, code: ext, status: 'confirmed', version: 3, agent_id: ags[0].id, voucher_ref: 'VC7N' + seq,
      lead_pax: 'Guest ' + seq, hotel_name: 'Hotel ' + seq, room_number: '', pickup_area_id: areaPK && areaPK.id, pickup_area: areaPK && areaPK.name, pickup_zone: 'PK',
      pickup_self: false, total: 1000, owed: 1000, passengers: [], add_ons: [], payment_state: 'none', fee_items: [], reschedules: [], upgrades: [], trips: [], approvals: [],
      reconfirm: rc('done'), is_b2c_legacy: false, is_internal: false, is_company: false, internal_free: false }, o);
  };
  const trip = (rid, pax, ops, x) => Object.assign({ id: 't' + (seq + 1), route_id: rid, service_date: D1, booking_mode: 'seat', pax, pax_total: Object.values(pax).reduce((s, n) => s + n, 0),
    zone: 'PK', pickup_text: '07:15-07:30', subtotal: 1000, lock_draws: {}, operations: Object.assign({ boat_id: null, boat_splits: [], van_parts: [], checkins: { van: [], pier: [] }, turn_back: null }, ops || {}) }, x || {});
  const ap = (x) => [Object.assign({ kind: 'approval', status: 'pending', requested_by: 'sales1', requested_at: D1 + 'T00:00:00Z', target_status: 'confirmed', over_capacity: false, over_total: 0, discount: null, days: [] }, x)];
  const B0 = [];
  B0.push(bk({ lead_pax: 'Anna Drawn', trips: [trip(rA.id, { ad_fr: 2 }, { boat_id: 'b1' }, { lock_draws: { 'lk-a': 2 } })] }));
  B0.push(bk({ lead_pax: 'Ben Whatsapp', agent_id: ags[1].id, reconfirm: rc('wa'), trips: [trip(rA.id, { ad_fr: 3 }, { boat_id: 'b1' })] }));
  B0.push(bk({ lead_pax: 'Sam Self', reconfirm: rc('noans'), pickup_self: true, trips: [trip(rA.id, { ad_fr: 2 }, { boat_id: 'b1' }, { pickup_text: '' })] }));
  B0.push(bk({ lead_pax: 'Pia Discount', status: 'pending_approval', reconfirm: rc(''), total: 2400, owed: 2400, approvals: ap({ reason: 'discount', discount: 500 }),
    trips: [trip(rA.id, { ad_fr: 2, chd_fr: 1 }, null, { subtotal: 2400 })] }));
  B0.push(bk({ lead_pax: 'Ola None', agent_id: ags[1].id, reconfirm: rc(''), trips: [trip(rC.id, { ad_fr: 1, chd_fr: 1 }, { boat_id: bC.id })] }));
  B0.push(bk({ lead_pax: 'Tia Both Ways', agent_id: ags[2].id, reconfirm: rc('callback'), pickup_self: true, drop: { separate: true, name: 'Hotel 6 (self-arrive)', self_return: true },
    trips: [trip(rC.id, { ad_fr: 2 }, { boat_id: bC.id }, { pickup_text: '' })] }));
  B0.push(bk({ lead_pax: 'Cid Over Cap', status: 'pending_approval', reconfirm: rc('off'), total: 1800, owed: 1800,
    approvals: ap({ reason: 'over_capacity', over_capacity: true, over_total: 2, days: [{ route_id: rC.id, service_date: D1, need: 2, over_by: 2, licensed_free: 4 }] }),
    trips: [trip(rC.id, { ad_fr: 2 }, null, { subtotal: 1800 })] }));
  const B = JSON.parse(JSON.stringify(B0));
  const lk = (o) => Object.assign({ version: 2, route_id: rA.id, service_date: D1, pax: 6, pending_pax: 0, released_pax: 0, holder_type: 'agent', agent_id: ags[0].id, holder_name: null,
    status: 'active', state: 'active', expiry: null, expiry_time: null, reason: null, group_id: null, parent_id: null, sub_name: null, boat_id: null, boat_deal: null,
    created_at: '2026-11-01T00:00:00Z', drawn_pax: 0, used_pax: 0, remaining_pax: 6, held_pax: 6, allocated_pax: 0, sub_group_room: 6, holding: true, release_at: null, overdue: false, log: [] }, o);
  const LOCKS = [
    lk({ id: 'lk-a', drawn_pax: 2, used_pax: 2, remaining_pax: 4, held_pax: 4, sub_group_room: 4, reason: 'Daily allotment',
      log: [{ id: 1, lock_id: 'lk-a', day: D1, at: '2026-11-01T02:00:00Z', type: 'create', qty: 6, by: 'Nok', note: null, trip_date: null, booking_id: null },
        { id: 2, lock_id: 'lk-a', day: D1, at: '2026-11-02T03:00:00Z', type: 'draw', qty: 2, by: 'Nok', note: null, trip_date: D1, booking_id: 'BK-T7N101' }] }),
    lk({ id: 'lk-b', holder_type: 'office', agent_id: null, pax: 4, remaining_pax: 4, held_pax: 4, sub_group_room: 4, reason: 'Office block' }),
    lk({ id: 'lk-h', route_id: rC.id, agent_id: ags[2].id, boat_id: bH.id, boat_deal: 'fixed', pax: +bH.cap, boat_capacity: +bH.cap, held_pax: null, remaining_pax: 0, sub_group_room: 0, expiry: D1, reason: 'Deposit due Friday', version: 3 }),
  ];
  const avail = [[rA, bA, 7, 8], [rC, bC, 4, 0]].map(([r, b, x, l]) => ({ route_id: r.id, service_date: D1, open: true, deployed_capacity: +b.cap, booked_pax: x, charter_pax: 0, locked_pax: l,
    available_seats: +b.cap - x - l, unlimited: false, deployments: [{ boat_id: b.id, capacity: +b.cap, license_pax: b.licensePax || +b.cap, chartered: false }] }));
  Object.keys(TRIPS).forEach((k) => { delete TRIPS[k]; });
  TRIPS[D1] = { [bA.id]: { route: rA.id, type: 'normal', booked: 0 }, [bC.id]: { route: rC.id, type: 'normal', booked: 0 } };
  if (typeof BOAT_CAP_OVR !== 'undefined') Object.keys(BOAT_CAP_OVR).forEach((k) => { delete BOAT_CAP_OVR[k]; });
  SB_BOOKINGS.length = 0;
  if (typeof SB_SEAT_LOCKS !== 'undefined') SB_SEAT_LOCKS.length = 0;
  if (typeof SB_INVOICES !== 'undefined') SB_INVOICES.length = 0;
  if (typeof SB_WEATHER_CLOSURES !== 'undefined') SB_WEATHER_CLOSURES.length = 0;
  window.__resetData = () => { window.__fake.restore(); window.__B = B; };
  window.__B = B;
  const zeroPrep = { languages: {}, veg: 0, vegan: 0, halal: 0, allergy: 0, large_luggage: 0, longtail_join: 0, longtail_charter: 0, transfer_pax: 0 };
  const row = (b, t) => { t = t || b.trips[0]; return { booking_id: b.id, code: b.code, lead_pax: b.lead_pax, trip_id: t.id, booking_mode: 'seat', pax: H(t.pax_total, 0, 0, 0), lt_join_pax: 0, lt_charter_boats: 0, transfer_pax: 0,
    other_trips: [], other_trips_pick: null, amount: +t.subtotal || 1000, pickup_time: null, pickup_time_end: null, pickup_at_pier: false, pickup_text: t.pickup_text, vehicle_line: '', special_request: '', payment_status: '' }; };
  const route = (r) => ({ route_id: r.id, route_name: r.name, family_id: (fam(r.id) || {}).id || null, pier: r.pier, departs: (r.times || [])[0] || null, bookings: 0, pax: H(0, 0, 0, 0), seat_pax: 0, charter_pax: 0,
    pending_approval: { bookings: 0, pax: 0 }, prep: zeroPrep, rows: [], unassigned: { boat: { bookings: 0, pax: 0 }, van: { bookings: 0, pax: 0 } }, boats: [], cancelled: null, cancelled_trip: { bookings: 0, pax: H(0, 0, 0, 0), pending: 0 }, checkin_lost: { ...H(0, 0, 0, 0), bookings: 0, booked: 0 } });
  const BT = { [D1]: { date: D1, land: false, day: { bookings: 0, pax: H(0, 0, 0, 0), pending_approval: { bookings: 0, pax: 0 } }, routes: [route(rA), route(rC)],
    warnings: { boat: { bookings: 0, pax: 0, by_route: [] }, van: { bookings: 0, pax: 0, by_route: [] }, reconfirm: { bookings: 0, pax: 0, by_route: [] } }, ovn_holds: [], cancelled_trip: { bookings: 0, pax: 0, pending: 0, by_route: [] } } };
  const dayOf = (r) => { const ds = typeof getDayStatus === 'function' ? getDayStatus(r, D1) : null; return { date: D1, open: !ds || ds.type === 'open', source: ds ? ds.source : 'no-seasons' }; };
  const names = {
    routes: ROUTES.map((r) => ({ id: r.id, name: r.name, kind: isLand(r.id) ? 'land' : 'marine', pier: r.pier || null, family_id: (fam(r.id) || {}).id || null, sort: r.sort ?? null, times: r.times || [], color: r.color || null, days: [dayOf(r)] })),
    families: (window._BKV2_FAMILIES || []).map((f, i) => ({ id: f.id, name: f.name, color: f.color, sort: i })),
    agents: SB_AGENTS.map((a) => ({ id: a.id, name: a.name, code: a.code, pay_type: a.payType || null, sales_id: a.sales || null, color: typeof bookingV2AgentColor === 'function' ? bookingV2AgentColor(a.id) : null })),
    boats: BOATS.map((b) => ({ id: b.id, name: b.name, capacity: b.cap })),
    areas: areas.map((a) => ({ id: a.id, name: a.name, zone: a.zone || null, active: true })),
  };
  // a hold's boat list (GET /v1/seat-locks/boat-options): its own boat first, then the pier's boats (legacy lists its own boats and lays
  // the server's ok / why over them, so the answer names every boat legacy lists); the boat already running that day is busy
  const boatOpts = (q) => {
    const r = ROUTES.find((x) => x.id === q.route_id), rp = r ? (r.pier || '') : '';
    const own = q.lock_id ? LOCKS.find((l) => l.id === q.lock_id && l.status === 'active') : null;
    const isOwn = (b) => !!(own && own.boat_id === b.id && own.service_date === q.service_date);
    const list = BOATS.filter((b) => b && b.id && b.name).filter((b) => { if (isOwn(b)) return true; const bp = typeof getBoatCurrentPier === 'function' ? getBoatCurrentPier(b, q.service_date) : (b.pier || ''); return !rp || !bp || bp === rp; });
    const out = list.map((b) => { const mine = isOwn(b), busy = b === bC || b === bA;
      return { boat_id: b.id, name: b.name, capacity: +b.cap, pier: b.pier || null, own: mine, ok: mine || !busy, why: mine || !busy ? null : { code: 'boat_has_bookings', message: 'Has bookings on ' + q.service_date + ': 4 seats' },
        placed_route_id: busy ? q.route_id : null, blockers: { charter_booking_id: null, hold_id: null, placed_route_id: busy ? q.route_id : null, bookings: [], pax: 0, sold: 0, short: 0 } }; });
    out.sort((a, b) => Number(b.own) - Number(a.own) || Number(b.ok) - Number(a.ok) || b.capacity - a.capacity || a.boat_id.localeCompare(b.boat_id));
    return { route_id: q.route_id, service_date: q.service_date, boats: out };
  };
  // the re-confirm colour staff picked for "wa" (GET /v1/config/rc_status_colors): legacy's config store (ops/61) answers rcStatusColors
  // from its cache, read at sign-in · put there as the sign-in read would
  const RCC = { wa: '#FFD400' };
  try { const cs = O.configStore; if (cs && cs.ents) cs.ents.rc_status_colors = { value: JSON.parse(JSON.stringify(RCC)), version: 1, snap: null, seq: 1, timer: null }; } catch (_) {}
  window.__log = [];
  const inRange = (d, q) => (!q.from || d >= q.from) && (!q.to || d <= q.to);
  const answer = (p, q) => {
    q = q || {};
    let m;
    if (p === '/operations/by-trip') return q.date === D1 && q.land !== 'true' ? BT[D1] : { date: q.date, land: q.land === 'true', day: { bookings: 0, pax: H(0, 0, 0, 0), pending_approval: { bookings: 0, pax: 0 } }, routes: [], warnings: {}, ovn_holds: [], cancelled_trip: { bookings: 0, pax: 0, pending: 0, by_route: [] } };
    if (p === '/v1/bookings' && q.from) return { bookings: B.filter((b) => b.trips.some((t) => inRange(t.service_date, q))), next_cursor: null };
    if ((m = /^\/v1\/bookings\/([^/]+)\/approval-impact$/.exec(p))) { const b = B.find((x) => x.id === decodeURIComponent(m[1])); const t = b && b.trips[0];
      return { booking_id: m[1], impact: t ? [{ route_id: t.route_id, route_name: (ROUTES.find((r) => r.id === t.route_id) || {}).name, service_date: D1, need: t.pax_total, sellable: 1, over_cap: b.id === 'srv-7' ? 2 : 0, over_licence: 0 }] : [] }; }
    if (/^\/v1\/bookings\/(srv-|BK-)[^/]*$/.test(p)) { const id = decodeURIComponent(p.slice(13)); return B.find((b) => b.id === id || b.external_id === id) || null; }
    if (/^\/v1\/bookings\/[^/]+\/history$/.test(p)) return { history: [] };
    if (p === '/v1/weather-closures') return { weather_closures: [] };
    if (p === '/v1/pfm') return { rows: [] };
    if (p === '/v1/tour-sales') return { tour_sales: [] };
    if (p === '/v1/config/rc_status_colors') return { key: 'rc_status_colors', value: RCC, version: 1 };
    if (p === '/v1/config') return { entries: [{ key: 'rc_status_colors', value: RCC, version: 1 }] };
    if (p === '/v1/seat-locks/boat-options') return boatOpts(q);
    if (p === '/v1/seat-locks/sweep') return { rows: [] };
    if ((m = /^\/v1\/seat-locks\/([^/]+)\/log$/.exec(p))) { const l = LOCKS.find((x) => x.id === decodeURIComponent(m[1])); return { events: JSON.parse(JSON.stringify((l && l.log) || [])) }; }
    if (p === '/v1/seat-locks') return { seat_locks: LOCKS.filter((l) => inRange(l.service_date, q)).map((l) => (q.include === 'log' ? l : Object.assign({}, l, { log: undefined }))), summary: {} };
    if (p === '/v1/seat-lock-groups') return { seat_lock_groups: [] };
    // the day's boats (legacy ops/20 reads them again after some saves and rebuilds TRIPS from them)
    if (p === '/operations/deployments') return { deployments: avail.filter((a) => inRange(a.service_date, q)).flatMap((a) => a.deployments.map((d) => ({ service_date: a.service_date, boat_id: d.boat_id, route_id: a.route_id, capacity: d.capacity, trip_type: 'normal', charter: false }))) };
    if (p === '/operations/van-board') return { date: q.date, routes: [] };
    if (p === '/operations/van-groups/day') return { routes: [] };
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
  window.__err = (status, code, message) => Object.assign(new Error(message), { status, statusCode: status, code });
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
  O.del = (p, b) => send('DELETE', p, b);
  O.bookingWrite = (m, p, bk, b) => send(m, p, b, bk && bk.opsVersion != null ? { 'If-Match': '"' + bk.opsVersion + '"' } : {});
  O.fail = (title, e) => { window.__fails.push(title + ' · ' + (e && e.message)); };
  const w0 = O.wrote; O.wrote = (k) => { window.__wrote.push(k); return w0(k); };
  // the day's figures from the bookings, as the server counts them (fakeOpsApply recount), then that is the first copy
  window.__fake.use({ B, byTrip: BT, avail, locks: LOCKS }, { row: (b, t) => row(b, t) });
  window.__fake.recount(D1);
  window.__fake.use({ B, byTrip: BT, avail, locks: LOCKS }, { row: (b, t) => row(b, t) });
  try { localStorage.setItem('la_bt_view', 'classic'); } catch (_) {}
  return { D1, rA: rA.id, rC: rC.id, ag0: ags[0].name, bH: bH.id };
});
console.log('day', fx.D1, '· locks on', fx.rA, '· hold on', fx.rC);

const dialogs = [];
let accept = true;
page.on('dialog', (d) => { dialogs.push(d.type() + ': ' + d.message()); void (accept ? (d.type() === 'prompt' ? d.accept('Mgr') : d.accept()) : d.dismiss()); });
const reset = () => page.evaluate(() => { window.__sent = []; window.__fails = []; window.__wrote = []; window.__reply = null; window.__log = []; }).then(() => { dialogs.length = 0; accept = true; });
const reqStr = (a) => a.map((r) => r.m + ' ' + r.p + ' ' + (r.h['If-Match'] || '-') + ' ' + JSON.stringify(r.b)).join(' ‖ ');
const N = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const cmp = (label, L, V) => {
  const a = JSON.stringify(L), b = JSON.stringify(V);
  if (a === b) { ok(true, label); return; }
  const la = Array.isArray(L) ? L : [L], vb = Array.isArray(V) ? V : [V];
  let shown = 0;
  for (let i = 0; i < Math.max(la.length, vb.length) && shown < 6; i++) if (JSON.stringify(la[i]) !== JSON.stringify(vb[i])) { console.log('      [' + i + ']\n        legacy: ' + String(JSON.stringify(la[i])).slice(0, 600) + '\n        vue:    ' + String(JSON.stringify(vb[i])).slice(0, 600)); shown++; }
  ok(false, label);
};
const HOST = { L: '#bkv2-host', V: '#bkvue-host' };
const state = () => page.evaluate(() => ({ sent: window.__sent, fails: window.__fails, wrote: window.__wrote }));

async function legacyDay(o = {}) {
  await page.evaluate(() => window.__resetData());
  await goView(page, 'booking', 400);
  await page.evaluate(([dd, van]) => { _bkV2CityTourOnly = false; laBookingState({ tab: 'bytrip', date: dd, route: null });
    try { _bkV2T2Pier = 'all'; _bkV2T2Family = ''; _bkV2T2Q = ''; _bkV2T2Lk = ''; _bkV2SalesF = ''; } catch (_) {}
    _bkV2LockManageId = null; _bkBoatForm = null;
    _bkV2.boatAssignMode = false; _bkV2.vanAssignMode = !!van; _bkV2.reconfirmMode = false; window._bkV2VanSel = {};
    (window.__B || []).forEach((ob) => { const i = SB_BOOKINGS.findIndex((b) => b && (b.opsId === ob.id || b.id === ob.external_id)); const nb = window.laOps.bookings.fromServer(JSON.parse(JSON.stringify(ob))); if (i >= 0) SB_BOOKINGS[i] = nb; else SB_BOOKINGS.push(nb); });
    bookingV2Render(); }, [fx.D1, !!o.van]);
  await page.waitForTimeout(1100);
  await page.evaluate(() => window.laOps.locks.load());
  for (let i = 0; i < 2; i++) { await page.evaluate(() => bookingV2Render()); await page.waitForTimeout(400); }
}
async function vueDay(o = {}) {
  await page.evaluate(() => window.__resetData());
  await goView(page, 'booking-vue', 400);
  await page.evaluate((dd) => window.laVue._test.byTrip(dd), fx.D1);
  await page.waitForFunction((dd) => !!document.querySelector('#bkvue-host .t2-shell') && document.querySelector('#bkvue-host .bt-dmo input')?.value === dd, fx.D1, { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(300);
  await page.evaluate(() => window.laOps.wrote('booking'));
  await page.waitForTimeout(1100);
  const on = await page.evaluate(() => !!document.querySelector('#bkvue-host .bt-mc[data-mode="van"].on'));
  if (!!o.van !== on) { await page.evaluate(() => document.querySelector('#bkvue-host .bt-mc[data-mode="van"]')?.click()); await page.waitForTimeout(900); }
}
/** what 7n draws: per trip each booking row's lead cell (the lead's colours and title, the 🚶 tag) and each waiting row cell by cell */
const read = (host) => page.evaluate((h) => {
  const N = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  const R = document.querySelector(h); if (!R) return null;
  return [...R.querySelectorAll('.t2-trip')].map((tp) => {
    const out = [];
    tp.querySelectorAll('tbody > tr.t2-row:not(.t2-lrow):not(.t2-pnrow)').forEach((tr) => {
      const lead = tr.querySelector('.t2-lead'), cs = lead ? getComputedStyle(lead) : null;
      const self = [...tr.querySelectorAll('span')].find((x) => /^🚶/.test(N(x.textContent)));
      out.push('ROW ' + [N(tr.children[1] && tr.children[1].innerText), lead ? cs.backgroundColor + ' ' + cs.color + ' ' + cs.paddingLeft + ' ' + cs.borderTopLeftRadius : '', lead ? lead.getAttribute('title') : '',
        self ? N(self.textContent) + ' ~' + (self.getAttribute('title') || '') : ''].join(' | '));
    });
    tp.querySelectorAll('tbody > tr.t2-pnrow').forEach((tr) => out.push('PEND ' + [...tr.children].map((c) => N(c.innerText) + [...c.querySelectorAll('[title]')].map((x) => ' ~' + x.getAttribute('title')).join('')).join(' | ')));
    return out;
  });
}, host);

console.log('[1] Classic rows: the re-confirm lead, the 🚶 tag, the waiting rows');
for (const van of [false, true]) {
  await legacyDay({ van });
  const L1 = await read(HOST.L);
  await vueDay({ van });
  const V1 = await read(HOST.V);
  const tag = van ? 'Van mode · ' : '';
  ok(!!L1 && L1.length === 2 && V1 && V1.length === 2, tag + 'two trips on both sides');
  for (let i = 0; i < 2; i++) cmp(tag + 'trip ' + (i + 1) + ', row by row (' + ((V1 && V1[i]) || []).length + ' lines)', L1 && L1[i], V1 && V1[i]);
  const flat = (V1 || []).flat();
  ok(flat.some((x) => /Ben Whatsapp/.test(x) && /rgb\(255, 212, 0\)/.test(x) && /Re-confirm: /.test(x)), tag + 'Ben\'s lead is on the colour staff picked for "wa" (GET /v1/config/rc_status_colors)');
  ok(flat.some((x) => /Sam Self/.test(x) && /🚶 มาเอง · ส่งกลับ/.test(x)) && flat.some((x) => /Tia Both Ways/.test(x) && /🚶 มาเอง · กลับเอง/.test(x)), tag + 'the 🚶 tags: มาเอง · ส่งกลับ and มาเอง · กลับเอง');
  ok(flat.filter((x) => x.startsWith('PEND ')).length === 2 && flat.some((x) => /^PEND .*Cid Over Cap/.test(x) && (van || /ไม่กันที่นั่ง/.test(x))) && flat.some((x) => /^PEND .*Pia Discount/.test(x) && (van || /กันที่นั่งไว้/.test(x))),
    tag + 'two waiting rows' + (van ? '' : ': the over-cap one holds no seat, the discount one does'));
  ok(!flat.some((x) => /↗/.test(x)), tag + 'no ↗ on a row');
}

/** legacy after a save: its lock list read again, and the day drawn until its text stops changing (the day's availability, dropped by
    the save, comes back a moment later) */
async function legacyAgain() {
  await page.evaluate(() => window.laOps.locks.load());
  let last = null;
  for (let i = 0; i < 12; i++) {
    await page.evaluate(() => bookingV2Render()); await page.waitForTimeout(400);
    const t = await page.evaluate(() => document.querySelector('#bkv2-host')?.innerText || '');
    if (t === last && !/ไม่จำกัด/.test(t)) break;
    last = t;
  }}
/* one write on both sides: the day, the steps that open the window and send, the question(s), the request(s), the redrawn day */
const drawn = async (h) => [].concat(await dayCards(page, h), (await read(h)).flat(), await page.evaluate((q) => [...document.querySelectorAll(q + ' .bt-lockc .bt-lkr, ' + q + ' tr.t2-lrow')].map((x) => String(x.innerText || '').replace(/\s+/g, ' ').trim()), h));
async function both(name, { L, V, text, refuse, readRe = /^GET \/(operations\/by-trip|v1\/seat-locks)/, expect }) {
  const run = async (s) => {
    await (s === 'L' ? legacyDay() : vueDay());
    await reset();
    const d0 = await drawn(HOST[s]);
    const t = await (s === 'L' ? L : V)();
    await page.waitForTimeout(900);
    const st = await state();
    const rd = await settle(page, HOST[s], { read: readRe });
    if (s === 'L') await legacyAgain();
    return { t, st, d: dialogs.slice(), d0, d1: await drawn(HOST[s]), rd };
  };
  const Lr = await run('L'), Vr = await run('V');
  await logSkipped(page, name);
  if (text) cmp(name + ' · the window says the same', Lr.t, Vr.t);
  ok(Lr.d.join('|') === Vr.d.join('|'), name + ' · the same questions: ' + (Vr.d.join(' / ').replace(/\n/g, '⏎') || '(none)') + (Lr.d.join('|') === Vr.d.join('|') ? '' : '\n        legacy: ' + Lr.d.join(' / ').replace(/\n/g, '⏎')));
  ok(Lr.st.sent.length > 0 && reqStr(Lr.st.sent) === reqStr(Vr.st.sent), name + ' · the same requests: ' + reqStr(Vr.st.sent) + (reqStr(Lr.st.sent) === reqStr(Vr.st.sent) ? '' : '\n        legacy: ' + reqStr(Lr.st.sent)));
  ok(!Vr.st.fails.length && Vr.st.wrote.length > 0, name + ' · Vue wrote (' + Vr.st.wrote.join(',') + '), no red toast');
  sameAfter(ok, name, { L0: Lr.d0, La: Lr.d1, Va: Vr.d1, readL: Lr.rd, readV: Vr.rd, expect });
  if (refuse) {
    // a refusal: the red toast, nothing read again, the day as it was
    await vueDay(); await reset();
    const d0 = await drawn(HOST.V);
    await page.evaluate(() => { window.__reply = () => window.__err(403, 'forbidden', 'Not allowed'); });
    await V();
    await page.waitForTimeout(900);
    const st = await state();
    await page.evaluate(() => document.querySelectorAll('[class^="bkvue-lk"] button').forEach((b) => { if (/^(ยกเลิก|ปิด|×)$/.test(b.textContent.trim())) b.click(); }));
    await page.waitForTimeout(300);
    ok(st.sent.length > 0 && st.fails.length === 1 && !st.wrote.length, name + ' · a refusal: one red toast, nothing read again (' + (st.fails[0] || '').slice(0, 60) + ')');
    cmp(name + ' · a refusal changes nothing on the day', d0, await drawn(HOST.V));
  }
}
const click = (sel) => page.evaluate((q) => { const b = document.querySelector(q); if (!b) throw new Error('no ' + q); b.click(); }, sel).then(() => page.waitForTimeout(700));
const legacyModal = (word) => page.evaluate((w) => {
  const d = [...document.querySelectorAll('div[style*="position:fixed"]')].filter((x) => !x.closest('[class^="bkvue"]') && (x.innerText || '').includes(w)).pop();
  return d ? d.innerText : '';
}, word);
const vueModal = (cls) => page.evaluate((c) => document.querySelector('.' + c)?.innerText || '', cls);
const legacyBtn = (word, txt) => page.evaluate(([w, t]) => {
  const d = [...document.querySelectorAll('div[style*="position:fixed"]')].filter((x) => !x.closest('[class^="bkvue"]') && (x.innerText || '').includes(w)).pop();
  const b = d && [...d.querySelectorAll('button')].find((x) => x.textContent.trim() === t); if (!b) throw new Error('legacy: no ' + t); b.click();
}, [word, txt]).then(() => page.waitForTimeout(700));
const histPart = (s) => N((s.split(/\nประวัติ\n/)[1] || '').split(/\n\+ เพิ่มที่นั่ง|\nปิด/)[0]);
const headPart = (s) => N(s.split(/แบ่งย่อย \/ ยังไม่จัด/)[0]) + ' | ' + N((s.split(/แบ่งย่อย \/ ยังไม่จัด/)[1] || '').split('\n').filter(Boolean)[0]);
const gear = (h) => h + ' .bt-lockc .bt-lkr .mg';
const manageBtn = (h, id) => h + ' tr.t2-lrow[data-lk="' + id + '"] .lkact .lkgo:last-child';

console.log('[2] the lock window: ⚙ on the Seat Lock card, a lock row\'s จัดการ');
for (const [how, sel] of [['⚙', (h) => gear(h)], ['จัดการ', (h) => manageBtn(h, 'lk-a')]]) {
  await legacyDay(); await reset();
  await click(sel(HOST.L)); await page.waitForTimeout(500);
  const Lw = await legacyModal('ประวัติ');
  const Lask = await page.evaluate(() => window.__log.filter((x) => /\/log$/.test(x)));
  await page.evaluate(() => { try { bookingV2LockManageClose(); } catch (_) {} });
  await vueDay(); await reset();
  await click(sel(HOST.V)); await page.waitForTimeout(500);
  const Vw = await vueModal('bkvue-lk-hist');
  const Vask = await page.evaluate(() => window.__log.filter((x) => /\/log$/.test(x)));
  ok(!!Lw && !!Vw, how + ' · both open the lock\'s window');
  cmp(how + ' · the head and the four figures: ' + headPart(Vw).slice(0, 120), headPart(Lw), headPart(Vw));
  cmp(how + ' · the history lines', histPart(Lw), histPart(Vw));
  ok(Lask.includes('GET /v1/seat-locks/lk-a/log') && Vask.includes('GET /v1/seat-locks/lk-a/log'), how + ' · both read GET /v1/seat-locks/lk-a/log');
  ok(!(await page.evaluate(() => document.querySelector('.nav-item.active')?.dataset.view === 'booking')), how + ' · Vue stays on its own page (no legacy ↗)');
  await page.evaluate(() => document.querySelectorAll('.bkvue-lk-hist button').forEach((b) => { if (b.textContent.trim() === 'ปิด') b.click(); }));
}

await both('+ เพิ่มที่นั่ง (lk-a, 3 seats)', {
  L: async () => { await click(gear(HOST.L)); await legacyBtn('ประวัติ', '+ เพิ่มที่นั่ง'); const t = N(await legacyModal('เพิ่มที่นั่งในล็อกนี้'));
    await page.evaluate(() => { _bkV2AddModal.add = '3'; _bkV2AddModal.note = 'agent asked'; bookingV2LockAddSubmit(); }); return t; },
  V: async () => { await click(gear(HOST.V)); await click('.bkvue-lk-hist [data-lkhist="add"]'); const t = N(await vueModal('bkvue-lk-add'));
    await page.fill('.bkvue-lk-add [data-lk-add="add"]', '3'); await page.fill('.bkvue-lk-add [data-lk-add="note"]', 'agent asked'); await click('.bkvue-lk-add [data-lk-add="go"]'); return t; },
  text: true, refuse: true,
});
await both('ปล่อย (lk-a, every held seat)', {
  L: async () => { await click(manageBtn(HOST.L, 'lk-a')); await legacyBtn('ประวัติ', 'ปล่อย'); const t = N(await legacyModal('Return held seats to pool'));
    await page.evaluate(() => bookingV2ReleaseModalCommit()); return t; },
  V: async () => { await click(manageBtn(HOST.V, 'lk-a')); await click('.bkvue-lk-hist [data-lkhist="release"]'); const t = N(await vueModal('bkvue-lk-release'));
    await click('.bkvue-lk-release [data-lk-rel="go"]'); return t; },
  text: true, refuse: true,
});
await both('+ กรุ๊ปย่อย (lk-b, A × 2)', {
  L: async () => { await click(manageBtn(HOST.L, 'lk-b')); await legacyBtn('ประวัติ', '+ กรุ๊ปย่อย'); await page.waitForTimeout(300);
    // legacy's "หมดอายุ" box is left out of Vue's window on purpose (SubGroupDialog §vue4d: the server keeps no expiry of a sub-group's own)
    const t = N(await legacyModal('แบ่งที่นั่งใต้')).replace(' หมดอายุ หมายเหตุ', ' หมายเหตุ');
    await page.evaluate(() => { _bkV2SubModal.name = 'A'; _bkV2SubModal.qty = '2'; _bkV2SubModal.reason = 'sub-agent A'; bookingV2SubCommit(); }); return t; },
  V: async () => { await click(manageBtn(HOST.V, 'lk-b')); await click('.bkvue-lk-hist [data-lkhist="sub"]'); const t = N(await vueModal('bkvue-lk-sub'));
    await page.fill('.bkvue-lk-sub [data-lks="name"]', 'A'); await page.fill('.bkvue-lk-sub [data-lks="qty"]', '2'); await page.fill('.bkvue-lk-sub [data-lks="reason"]', 'sub-agent A'); await click('.bkvue-lk-sub [data-lks="go"]'); return t; },
  text: true, refuse: true,
});
// ดูทั้งหมด → : the Seat Locks tab
await vueDay();
await click(gear(HOST.V));
await click('.bkvue-lk-hist [data-lkhist="all"]');
await page.waitForTimeout(500);
ok(await page.evaluate(() => !document.querySelector('.bkvue-lk-hist') && !!document.querySelector('#bkvue-host [data-lk-nav]') && document.querySelector('.nav-item.active')?.dataset.view === 'booking-vue'),
  'ดูทั้งหมด → · the window closes and Vue shows its own Seat Locks tab (legacy: bookingV2SwitchTab(\'locks\'))');

console.log('[3] a whole-boat hold: the card\'s chip, the hold row\'s จัดการ');
const holdChip = (h) => h + ' .bt-lockc .bt-lkboat';
const holdRow = (h) => h + ' tr.t2-lrow[data-bl="lk-h"] .lkact .lkgo';
const legacyHoldOpen = async (sel) => {
  await click(sel);
  await page.evaluate(([d, r]) => { try { bookingV2BoatLockPickList(d, r, 'lk-h'); bookingV2BoatLockPickList(d, r); } catch (_) {} }, [fx.D1, fx.rC]);
  await page.waitForTimeout(500); await page.evaluate(() => bookingV2Render()); await page.waitForTimeout(300);
};
for (const [how, sel] of [['the card\'s chip', holdChip], ['the hold row\'s จัดการ', holdRow]]) {
  await legacyDay(); await reset();
  await legacyHoldOpen(sel(HOST.L));
  const Lw = N(await legacyModal('แก้ไขใบล็อกเรือทั้งลำ'));
  await page.evaluate(() => { try { bookingV2BoatLockClose(); } catch (_) {} });
  await vueDay(); await reset();
  await click(sel(HOST.V)); await page.waitForTimeout(600);
  const Vw = N(await vueModal('bkvue-lk-hold'));
  ok(!!Lw, how + ' · legacy opened the hold\'s window');
  cmp(how + ' · the hold\'s window says the same', Lw, Vw);
  await page.evaluate(() => document.querySelectorAll('.bkvue-lk-hold button').forEach((b) => { if (b.textContent.trim() === 'ยกเลิก') b.click(); }));
}
await both('the hold · save a new note (PATCH)', {
  L: async () => { await legacyHoldOpen(holdRow(HOST.L)); await page.evaluate(() => { bookingV2BoatLockSetQ('reason', 'Deposit paid'); bookingV2BoatLockSubmit(); }); },
  V: async () => { await click(holdRow(HOST.V)); await page.waitForTimeout(600); await page.fill('.bkvue-lk-hold [data-lkh="note"]', 'Deposit paid'); await click('.bkvue-lk-hold [data-lkh="go"]'); },
  refuse: true, expect: (a) => a.some((x) => /Deposit paid/.test(x)),
});
await both('the hold · ปล่อยลำ', {
  L: async () => { await legacyHoldOpen(holdChip(HOST.L)); await page.evaluate(() => bookingV2BoatLockFormGo('release')); },
  V: async () => { await click(holdChip(HOST.V)); await page.waitForTimeout(600); await click('.bkvue-lk-hold [data-lkh="release"]'); },
  refuse: true,
});
// ปล่อยลำ, Cancel on the question: nothing sent
await vueDay(); await reset(); accept = false;
await click(holdChip(HOST.V)); await page.waitForTimeout(600); await click('.bkvue-lk-hold [data-lkh="release"]');
ok(dialogs.length === 1 && !(await state()).sent.length && !!(await vueModal('bkvue-lk-hold')), 'the hold · ปล่อยลำ, Cancel on the question: nothing sent, the window stays');
await page.evaluate(() => document.querySelectorAll('.bkvue-lk-hold button').forEach((b) => { if (b.textContent.trim() === 'ยกเลิก') b.click(); }));
accept = true;
// เหมาลำ: the Vue booking form, filled from the hold
await vueDay(); await reset();
await click(holdRow(HOST.V)); await page.waitForTimeout(600); await click('.bkvue-lk-hold [data-lkh="charter"]');
await page.waitForFunction(() => !!document.querySelector('#bkvue-host .bkvue-form'), null, { timeout: 8000 }).catch(() => {});
const S3 = await page.evaluate(() => { const p = document.querySelector('#bkvue-host').__vue_app__.config.globalProperties.$pinia; const f = p._s.get('bookingForm'); return { hold: f.hold && f.hold.id, mode: f.draft?.trips?.[0]?.bookingMode, boat: f.draft?.trips?.[0]?.charterBoatId }; });
ok(S3.hold === 'lk-h' && S3.mode === 'charter' && S3.boat === fx.bH && !(await vueModal('bkvue-lk-hold')), 'the hold · เหมาลำ opens the Vue booking form, a charter of the held boat: ' + JSON.stringify(S3));
await page.evaluate(() => { const p = document.querySelector('#bkvue-host').__vue_app__.config.globalProperties.$pinia; p._s.get('bookingUi').formOpen = false; });

console.log('[4] a waiting row\'s ✓ อนุมัติ');
const pend = (h, id) => page.evaluate(([q, k]) => { const tr = [...document.querySelectorAll(q + ' tr.t2-pnrow')].find((x) => x.innerText.includes(k)); const b = tr && tr.querySelector('.pnapp'); if (!b) throw new Error('no ✓ on ' + k); b.click(); }, [h, id]).then(() => page.waitForTimeout(900));
for (const [who, key] of [['over cap', 'Cid Over Cap'], ['discount', 'Pia Discount']]) {
  const run = async (s) => {
    await (s === 'L' ? legacyDay() : vueDay()); await reset();
    const d0 = await drawn(HOST[s]);
    await pend(HOST[s], key);
    const st = await state(), asked = await page.evaluate(() => window.__log.filter((x) => /approval-impact/.test(x)));
    const rd = await settle(page, HOST[s]);
    if (s === 'L') await legacyAgain();
    return { st, d: dialogs.slice(), asked, d0, d1: await drawn(HOST[s]), rd };
  };
  const Lr = await run('L'), Vr = await run('V');
  await logSkipped(page, 'approve ' + who);
  // the question: legacy asks in Thai and for the approver's name (a prompt the server ignores, ops/40 §opsAuthority); Vue asks as the
  // รออนุมัติ tab does (Phase 4a, approveFlow): the seats after approval are the same lines on both
  // (legacy's lines are Thai, Vue's the รออนุมัติ tab's English: the programme, the day and every figure are compared)
  const seats = (d) => d.filter((x) => /^(confirm|prompt): /.test(x)).flatMap((x) => x.split('\n\nชื่อผู้อนุมัติ')[0].split('\n'))
    .map((l) => { const m = /^\s+\S+\s+(.+?) (\d{4}-\d{2}-\d{2}) · (.*)$/.exec(l); return m ? [m[1], m[2]].concat(m[3].match(/-?\d+/g) || []).join(' ') : ''; }).filter(Boolean);
  ok(Lr.asked.length === 1 && Vr.asked.length === 1, 'approve ' + who + ' · both read GET /v1/bookings/{id}/approval-impact');
  ok(seats(Vr.d).length > 0, 'approve ' + who + ' · the question lists the seats after approval: ' + seats(Vr.d).join(' / '));
  cmp('approve ' + who + ' · the question shows the same seats after approval', seats(Lr.d), seats(Vr.d));
  ok(Vr.d.length === 1 && /^confirm: Approve booking BK-T7N\d+ \(/.test(Vr.d[0]), 'approve ' + who + ' · Vue asks the รออนุมัติ tab\'s question: ' + (Vr.d[0] || '').split('\n')[0]);
  ok(Lr.st.sent.length === 1 && reqStr(Lr.st.sent) === reqStr(Vr.st.sent) && /\/approve$/.test(Vr.st.sent[0].p) && Vr.st.sent[0].h['If-Match'] === '"3"',
    'approve ' + who + ' · the same request: ' + reqStr(Vr.st.sent) + (reqStr(Lr.st.sent) === reqStr(Vr.st.sent) ? '' : '\n        legacy: ' + reqStr(Lr.st.sent)));
  ok(!Vr.st.fails.length && Vr.st.wrote.includes('booking'), 'approve ' + who + ' · Vue wrote booking, no red toast');
  sameAfter(ok, 'approve ' + who, { L0: Lr.d0, La: Lr.d1, Va: Vr.d1, readL: Lr.rd, readV: Vr.rd, expect: (a) => !a.some((x) => x.startsWith('PEND ') && x.includes(key)) && a.some((x) => x.startsWith('ROW ') && x.includes(key)) });
}
// No on the question: nothing sent; a refusal: the row stays waiting
await vueDay(); await reset(); accept = false;
await pend(HOST.V, 'Cid Over Cap');
ok(dialogs.length === 1 && !(await state()).sent.length, 'approve · No on the question: nothing sent');
await vueDay(); await reset();
const d4 = await drawn(HOST.V);
await page.evaluate(() => { window.__reply = () => window.__err(409, 'stale_version', 'Booking changed'); });
await pend(HOST.V, 'Cid Over Cap');
await page.waitForTimeout(600);
const st4 = await state();
ok(st4.sent.length === 1 && st4.fails.length === 1 && !st4.wrote.length, 'approve · a refusal: one red toast, nothing read again (' + (st4.fails[0] || '').slice(0, 60) + ')');
cmp('approve · a refusal changes nothing on the day', d4, await drawn(HOST.V));

console.log('[5] nothing on By trip opens legacy');
await vueDay();
const arrows = await page.evaluate(() => [...document.querySelectorAll('#bkvue-host [title]')].filter((x) => /opens legacy/i.test(x.getAttribute('title'))).map((x) => x.getAttribute('title')));
ok(arrows.length === 0, 'no "opens legacy" title on the day' + (arrows.length ? ': ' + arrows.slice(0, 4).join(' · ') : ''));
const VSRC = new URL('../../vue/src/booking/bytrip/', import.meta.url);
const src = fs.readFileSync(new URL('ByTripTab.vue', VSRC), 'utf8') + fs.readFileSync(new URL('ByTripTrip.vue', VSRC), 'utf8');
const calls = (src.match(/(?<!function )\blegacy\([^)]*\)|emit\('legacy'/g) || []);
ok(calls.length === 1 && /@legacy=/.test(src) && !/emit\('legacy'/.test(src), 'By trip\'s only legacy() call left is InvDocDialog\'s ✎ แก้ไขใบ: ' + calls.join(', '));

const real = errors.filter((e) => /^pageerror:|\[laVue\]|render failed/.test(e));
ok(real.length === 0, 'no page or Vue errors' + (real.length ? ': ' + real.slice(0, 3).join(' · ') : ''));
await close();
console.log(fails ? '\n✖ ' + fails + ' failed' : '\n✓ ผ่านทุกข้อ');
process.exit(fails ? 1 : 0);
