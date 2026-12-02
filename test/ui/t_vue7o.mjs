// t_vue7o · Booking › By trip · date in Vue, Phase 7o: the Ranong immigration (ตม.) grid, against legacy's By trip on the SAME fake server answers.
//   npm run build:vue && node test/ui/t_vue7o.mjs
// One day: a Ranong programme (route pier 'ranong') with a Thai family (a Thai lead, a Thai guest, a third head with no name: a padded
// row; a valid ID, an ID with a wrong last digit, a date of birth that does not exist, QR issued for the lead and by the remark's "ออกแล้ว"
// for the guest), a foreign couple with nothing typed yet, a multi-day order whose other day (a sibling booking, same voucher) holds the
// values, and a traveller with everything; a Phi Phi booking beside it (no grid).
// [1] each row: the t2-full row, the VC's QR colour, the ตม. button (its state, text, title), the six marks, the QR chip, the zone band's QR sum.
// [2] the grids opened (the ตม. button): header, every traveller's mark, every box's value, placeholder, colours and the QR button.
// [3] typing key by key (ID, laser code, date of birth, Thai / English name, remark): the box's colours and title after each key; leaving
//     the box sends PUT /v1/bookings/{id}/tm-pax/{key} (method / path / body); the text shown once left; Enter goes to the next traveller.
// [4] the nationality select → PUT /v1/bookings/{id}/insurance with If-Match; the 📅 calendar's pick.
// [5] the QR button and "ทั้งใบ" (one PUT per traveller).
// [6] a refusal: the red toast, the typed text stays, the marks and chips do not move.
// After each save the server's rows (the fake applies the writes) are the same after legacy's run and Vue's, and the redrawn day (lines,
// chips, grids) is compared row by row. No page or Vue errors.
import fs from 'node:fs';
import path from 'node:path';
import { open, goView, ROOT } from './_harness.mjs';
import { installFake } from './lib/fakeOpsApply.mjs';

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
  const D1 = day(5), DS = +D1.slice(8) > 1 ? day(4) : day(6);
  const fam = (rid) => (typeof bookingV2RouteFamily === 'function' && bookingV2RouteFamily(rid)) || null;
  const isLand = (r) => typeof laIsLandRoute === 'function' && laIsLandRoute(r);
  const byName = (re) => ROUTES.find((r) => re.test(r.name) && !isLand(r.id));
  const rA = byName(/Similan Islands by Speedboat/), rC = byName(/Phi Phi Bamboo by Speedboat/);
  rA.pier = 'ranong';   // the Ranong programme of this test (legacy tmIsRanongRoute reads ROUTES' pier, Vue the server's /v1/routes)
  const bA = BOATS.find((b) => b.id === 'b1'), bC = BOATS.filter((b) => b && b.id !== 'b1' && b.cap > 0)[0];
  const ags = SB_AGENTS.filter((a) => a && a.id && a.name && a.id !== 'a_b2c').slice(0, 2);
  const areas = (typeof SB_PICKUP_AREAS !== 'undefined' ? SB_PICKUP_AREAS : []).filter((a) => a && a.id && a.name);
  const areaPK = areas.find((a) => a.zone === 'PK') || areas[0];
  const H = (ad, chd, inf, foc) => ({ ad, chd, inf, foc, total: ad + chd + inf + foc });
  const idv = (s12) => { let sum = 0; for (let i = 0; i < 12; i++) sum += (+s12[i]) * (13 - i); return s12 + ((11 - (sum % 11)) % 10); };
  const ID1 = idv('110170023070'), ID2 = idv('310990012345'), ID3 = idv('512345678901');
  const BAD = ID1.slice(0, 12) + ((+ID1[12] + 1) % 10);
  let seq = 0;
  const bk = (o) => {
    seq++;
    const id = 'srv-' + seq, ext = 'BK-T7O' + String(100 + seq);
    return Object.assign({ id, external_id: ext, code: ext, status: 'confirmed', version: 3, agent_id: ags[0].id, voucher_ref: 'VC7O' + seq,
      lead_pax: 'Guest ' + seq, lead_nationality: 'GB', hotel_name: 'Hotel ' + seq, room_number: '', pickup_area_id: areaPK && areaPK.id, pickup_area: areaPK && areaPK.name, pickup_zone: 'PK',
      pickup_self: false, total: 1000, owed: 1000, passengers: [], add_ons: [], payment_state: 'none', fee_items: [], reschedules: [], upgrades: [], trips: [],
      reconfirm: { status: 'done', via: 'list', at: D1 + 'T01:00:00Z', by: 'Nok', sent: false }, is_b2c_legacy: false, is_internal: false, is_company: false, internal_free: false }, o);
  };
  const trip = (rid, pax, d) => ({ id: 't' + (seq + 1), route_id: rid, service_date: d || D1, booking_mode: 'seat', pax, pax_total: Object.values(pax).reduce((s, n) => s + n, 0),
    zone: 'PK', pickup_text: '07:15-07:30', subtotal: 1000, lock_draws: {}, operations: { boat_id: rid === rA.id ? 'b1' : bC.id, boat_splits: [], van_parts: [], checkins: { van: [], pier: [] }, turn_back: null } });
  const B0 = [];
  B0.push(bk({ lead_pax: 'สมชาย ใจดี', lead_nationality: 'TH', passengers: [{ name: 'สมหญิง ใจดี', nationality: 'TH' }], trips: [trip(rA.id, { ad_th: 3 })] }));
  B0.push(bk({ lead_pax: 'John Smith', passengers: [{ name: 'Jane Smith', nationality: 'US' }], trips: [trip(rA.id, { ad_fr: 2 })] }));
  B0.push(bk({ lead_pax: 'Anan Sib', lead_nationality: 'TH', voucher_ref: 'LA-7O-MULTI', trips: [trip(rA.id, { ad_th: 2 })] }));
  B0.push(bk({ lead_pax: 'Anan Sib', lead_nationality: 'TH', voucher_ref: 'LA-7O-MULTI', trips: [trip(rA.id, { ad_th: 2 }, DS)] }));
  B0.push(bk({ lead_pax: 'Peter Pan', trips: [trip(rA.id, { ad_fr: 1 })] }));
  B0.push(bk({ lead_pax: 'Paula Panwa', agent_id: ags[1].id, trips: [trip(rC.id, { ad_fr: 2 })] }));
  const B = JSON.parse(JSON.stringify(B0));
  const tr = (bid, key, o) => Object.assign({ booking_id: bid, pax_key: key, th_name: null, en_name: null, id_no: null, id_laser: null, dob: null, remark: null, qr: null, nationality: null, updated_at: D1 + 'T00:00:00Z', updated_by: 'Nok' }, o);
  const TM = [
    tr('srv-1', 'lead', { en_name: 'Somchai Jaidee', id_no: ID1, id_laser: 'JT1234567890', dob: '12/05/1990', qr: '1' }),
    tr('srv-1', '0', { id_no: BAD, dob: '31/02/1990', remark: 'ส่งแล้ว ออกแล้ว' }),
    tr('srv-4', 'lead', { th_name: 'อนันต์ ซิบ', id_no: ID2, id_laser: 'ME0000000001', dob: '01/01/1985' }),
    tr('srv-4', '0', { en_name: 'Mary Sib' }),
    tr('srv-5', 'lead', { th_name: 'ปีเตอร์ แพน', id_no: ID3, id_laser: 'PP1', dob: '02/03/1970', qr: '1' }),
  ];
  const dayB = (d) => B.filter((b) => b.trips.some((t) => t.service_date === d)).map((b) => b.id);
  const pk = (b) => b.trips[0].pax_total;
  const avail = [[rA, bA, [0, 1, 2, 4]], [rC, bC, [5]]].map(([r, b, ix]) => ({ route_id: r.id, service_date: D1, open: true, deployed_capacity: +b.cap, booked_pax: ix.reduce((s, i) => s + pk(B[i]), 0), charter_pax: 0, locked_pax: 0,
    available_seats: +b.cap - ix.reduce((s, i) => s + pk(B[i]), 0), unlimited: false, deployments: [{ boat_id: b.id, capacity: +b.cap, license_pax: b.licensePax || +b.cap, chartered: false }] }));
  Object.keys(TRIPS).forEach((k) => { delete TRIPS[k]; });
  TRIPS[D1] = { [bA.id]: { route: rA.id, type: 'normal', booked: 0 }, [bC.id]: { route: rC.id, type: 'normal', booked: 0 } };
  if (typeof BOAT_CAP_OVR !== 'undefined') Object.keys(BOAT_CAP_OVR).forEach((k) => { delete BOAT_CAP_OVR[k]; });
  SB_BOOKINGS.length = 0;
  if (typeof SB_SEAT_LOCKS !== 'undefined') SB_SEAT_LOCKS.length = 0;
  if (typeof SB_INVOICES !== 'undefined') SB_INVOICES.length = 0;
  if (typeof SB_WEATHER_CLOSURES !== 'undefined') SB_WEATHER_CLOSURES.length = 0;
  window.__B = B; window.__TM = TM;
  // the server's state, taken and put back in place (the fixtures keep their references): legacy keeps the immigration rows it read once per
  // day (ops/36 tmRows), so the server is never put back behind legacy's back · each step runs legacy, takes the state, puts the state from
  // before back for Vue's run and compares the two states after
  window.__snap = () => JSON.parse(JSON.stringify({ B, TM }));
  window.__back = (s) => { const c = JSON.parse(JSON.stringify(s)); B.length = 0; c.B.forEach((x) => B.push(x)); TM.length = 0; c.TM.forEach((x) => TM.push(x)); };
  const zeroPrep = { languages: {}, veg: 0, vegan: 0, halal: 0, allergy: 0, large_luggage: 0, longtail_join: 0, longtail_charter: 0, transfer_pax: 0 };
  const row = (b) => { const t = b.trips[0]; return { booking_id: b.id, code: b.code, lead_pax: b.lead_pax, trip_id: t.id, booking_mode: 'seat', pax: H(t.pax_total, 0, 0, 0), lt_join_pax: 0, lt_charter_boats: 0, transfer_pax: 0,
    other_trips: [], other_trips_pick: null, amount: 1000, pickup_time: null, pickup_time_end: null, pickup_at_pier: false, pickup_text: t.pickup_text, vehicle_line: '', special_request: '', payment_status: '' }; };
  const route = (r, o) => Object.assign({ route_id: r.id, route_name: r.name, family_id: (fam(r.id) || {}).id || null, pier: r.pier, departs: (r.times || [])[0] || null, bookings: 0, pax: H(0, 0, 0, 0), seat_pax: 0, charter_pax: 0,
    pending_approval: { bookings: 0, pax: 0 }, prep: zeroPrep, rows: [], unassigned: { boat: { bookings: 0, pax: 0 }, van: { bookings: 0, pax: 0 } }, boats: [], cancelled: null, cancelled_trip: { bookings: 0, pax: H(0, 0, 0, 0), pending: 0 }, checkin_lost: { ...H(0, 0, 0, 0), bookings: 0, booked: 0 } }, o);
  const bo = (b, n) => ({ boat_id: b.id, boat_name: b.name, pax: n, pax_by_type: { ad: n, chd: 0, inf: 0, foc: 0 }, capacity: +b.cap, over: false, over_by: 0, ovn_hold: null, charter: false });
  const nA = pk(B[0]) + pk(B[1]) + pk(B[2]) + pk(B[4]);
  const sea = () => ({ date: D1, land: false, day: { bookings: 5, pax: H(nA + 2, 0, 0, 0), pending_approval: { bookings: 0, pax: 0 } },
    routes: [route(rA, { bookings: 4, pax: H(nA, 0, 0, 0), seat_pax: nA, rows: [row(B[0]), row(B[1]), row(B[2]), row(B[4])], boats: [bo(bA, nA)] }),
      route(rC, { bookings: 1, pax: H(2, 0, 0, 0), seat_pax: 2, rows: [row(B[5])], boats: [bo(bC, 2)] })],
    warnings: { boat: { bookings: 0, pax: 0, by_route: [] }, van: { bookings: 0, pax: 0, by_route: [] }, reconfirm: { bookings: 0, pax: 0, by_route: [] } },
    ovn_holds: [], cancelled_trip: { bookings: 0, pax: 0, pending: 0, by_route: [] } });
  const dayOf = (r) => { const ds = typeof getDayStatus === 'function' ? getDayStatus(r, D1) : null; return { date: D1, open: !ds || ds.type === 'open', source: ds ? ds.source : 'no-seasons' }; };
  const nats = (typeof bookingV2AllNats === 'function' ? bookingV2AllNats() : []).map((n) => ({ code: n.code, name: n.name, custom: (typeof SB_CUSTOM_NATIONALITIES !== 'undefined' && SB_CUSTOM_NATIONALITIES.includes(n)) }));
  const names = {
    routes: ROUTES.map((r) => ({ id: r.id, name: r.name, kind: isLand(r.id) ? 'land' : 'marine', pier: r.pier || null, family_id: (fam(r.id) || {}).id || null, sort: r.sort ?? null, times: r.times || [], color: r.color || null, days: [dayOf(r)] })),
    families: (window._BKV2_FAMILIES || []).map((f, i) => ({ id: f.id, name: f.name, color: f.color, sort: i })),
    agents: SB_AGENTS.map((a) => ({ id: a.id, name: a.name, code: a.code, pay_type: a.payType || null, sales_id: a.sales || null, color: typeof bookingV2AgentColor === 'function' ? bookingV2AgentColor(a.id) : null })),
    boats: BOATS.map((b) => ({ id: b.id, name: b.name, capacity: b.cap })),
    areas: areas.map((a) => ({ id: a.id, name: a.name, zone: a.zone || null, active: true })),
  };
  window.__log = [];
  const inRange = (d, q) => (!q.from || d >= q.from) && (!q.to || d <= q.to);
  const BT = { [D1]: sea() };
  const answer = (p, q) => {
    q = q || {};
    if (p === '/operations/by-trip') return q.date === D1 && q.land !== 'true' ? BT[D1] : { date: q.date, land: q.land === 'true', day: { bookings: 0, pax: H(0, 0, 0, 0), pending_approval: { bookings: 0, pax: 0 } }, routes: [], warnings: {}, ovn_holds: [], cancelled_trip: { bookings: 0, pax: 0, pending: 0, by_route: [] } };
    if (p === '/v1/bookings' && (q.from || q.voucher_ref)) {
      const ref = String(q.voucher_ref || '').toLowerCase();
      return { bookings: B.filter((b) => (!q.from || b.trips.some((t) => inRange(t.service_date, q))) && (!ref || String(b.voucher_ref || '').toLowerCase().includes(ref))), next_cursor: null };
    }
    if (p === '/v1/tm-pax') { const ids = dayB(q.date); return { date: q.date, rows: TM.filter((x) => ids.includes(x.booking_id)) }; }
    if (/^\/v1\/bookings\/[^/]+\/tm-pax$/.test(p)) { const id = decodeURIComponent(p.split('/')[3]); return { rows: TM.filter((x) => x.booking_id === id) }; }
    if (/^\/v1\/bookings\/(srv-|BK-)[^/]*$/.test(p)) { const id = decodeURIComponent(p.slice(13)); return B.find((b) => b.id === id || b.external_id === id) || null; }
    if (/^\/v1\/bookings\/[^/]+\/history$/.test(p)) return { history: [] };
    if (p === '/v1/nationalities') return { nationalities: nats };
    if (p === '/v1/weather-closures') return { weather_closures: [] };
    if (p === '/v1/pfm') return { rows: [] };
    if (p === '/v1/tour-sales') return { tour_sales: [] };
    if (p === '/v1/seat-locks') return { seat_locks: [], summary: {} };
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
  window.__sent = []; window.__fails = []; window.__wrote = []; window.__reply = null;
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
  window.__fake.use({ B, byTrip: BT, avail, tm: TM }, { row: (b) => row(b) });
  try { localStorage.setItem('la_bt_view', 'classic'); } catch (_) {}
  return { D1, DS, rA: rA.id, ID1, BAD };
});
console.log('day', fx.D1, '· sibling day', fx.DS, '· Ranong programme', fx.rA);

const dialogs = [];
page.on('dialog', (d) => { dialogs.push(d.type() + ': ' + d.message()); void d.accept(); });
const reset = () => page.evaluate(() => { window.__sent = []; window.__fails = []; window.__wrote = []; window.__reply = null; window.__log = []; }).then(() => { dialogs.length = 0; });
const reqStr = (a) => a.map((r) => r.m + ' ' + r.p + ' ' + (r.h['If-Match'] || '-') + ' ' + JSON.stringify(r.b)).join(' ‖ ');
const cmp = (label, L, V) => {
  const a = JSON.stringify(L), b = JSON.stringify(V);
  if (a === b) { ok(true, label); return; }
  const la = Array.isArray(L) ? L : [L], vb = Array.isArray(V) ? V : [V];
  let shown = 0;
  /* down to the first line that differs inside nested lists, so the print shows that line */
  const walk = (x, y, at) => {
    if (shown >= 6) return;
    if (Array.isArray(x) && Array.isArray(y)) { for (let i = 0; i < Math.max(x.length, y.length) && shown < 6; i++) if (JSON.stringify(x[i]) !== JSON.stringify(y[i])) walk(x[i], y[i], at + '[' + i + ']'); return; }
    console.log('      ' + at + '\n        legacy: ' + String(JSON.stringify(x)).slice(0, 700) + '\n        vue:    ' + String(JSON.stringify(y)).slice(0, 700)); shown++;
  };
  walk(la, vb, '');
  ok(false, label);
};
const HOST = { L: '#bkv2-host', V: '#bkvue-host' };

async function legacyDay() {
  await goView(page, 'booking', 400);
  await page.evaluate((dd) => { _bkV2CityTourOnly = false; laBookingState({ tab: 'bytrip', date: dd, route: null });
    try { _bkV2T2Pier = 'all'; _bkV2T2Family = ''; _bkV2T2Q = ''; _bkV2T2Lk = ''; _bkV2SalesF = ''; } catch (_) {}
    _bkV2.boatAssignMode = false; _bkV2.vanAssignMode = false; _bkV2.reconfirmMode = false;
    (window.__B || []).forEach((ob) => { const i = SB_BOOKINGS.findIndex((b) => b && (b.opsId === ob.id || b.id === ob.external_id)); if (i >= 0) SB_BOOKINGS[i] = window.laOps.bookings.fromServer(JSON.parse(JSON.stringify(ob))); });
    window._tmPaxOpen = {};
    bookingV2Render(); }, fx.D1);
  await page.waitForTimeout(1100);
  for (let i = 0; i < 2; i++) { await page.evaluate(() => bookingV2Render()); await page.waitForTimeout(400); }
  await legacyQuiet();
}
/** legacy draws the page again once the reads a draw started have answered (bookingV2RedrawAfterLoad: up to 2.5 s, 1.5 s apart): wait for
    that draw before typing, so it does not land in the middle of a step */
async function legacyQuiet() {
  let calm = 0;
  for (let i = 0; i < 40 && calm < 4; i++) {
    await page.waitForTimeout(250);
    const busy = await page.evaluate(() => { try { return !!(window._bkV2LoadRedraw && window._bkV2LoadRedraw.timer) || (window.laOps.readsOut ? window.laOps.readsOut() : 0) > 0; } catch (_) { return false; } });
    calm = busy ? 0 : calm + 1;
  }
}
async function vueDay() {
  await goView(page, 'booking-vue', 400);
  await page.evaluate((dd) => window.laVue._test.byTrip(dd), fx.D1);
  await page.waitForFunction((dd) => !!document.querySelector('#bkvue-host .t2-shell') && document.querySelector('#bkvue-host .bt-dmo input')?.value === dd, fx.D1, { timeout: 8000 }).catch(() => {});
  await page.evaluate(() => window.laOps.wrote('booking'));
  await page.waitForTimeout(1300);
}
const daySide = (s) => (s === 'L' ? legacyDay() : vueDay());

/** each booking row: its classes that carry state, the VC's QR colour and the chip under it, the ตม. button, the six marks, the QR chip ·
    each zone band's QR sum */
const readLines = (host) => page.evaluate((h) => {
  const N = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  const R = document.querySelector(h); if (!R) return null;
  return [...R.querySelectorAll('.t2-trip')].map((tp) => {
    const out = [];
    tp.querySelectorAll('tbody > tr').forEach((tr) => {
      if (tr.classList.contains('t2-zband')) { const q = tr.querySelector('.t2-qrsum'); out.push('ZONE ' + N(tr.innerText) + (q ? ' [' + [...q.classList].filter((k) => /^(ok|pt|no)$/.test(k)).join('') + '] ~' + q.getAttribute('title') : '')); return; }
      if (!tr.classList.contains('t2-row')) return;
      const c = tr.children, vc = c[0].querySelector('.t2-vch'), ln = tr.querySelector('.t2-tmline'), go = ln && ln.querySelector('.t2-tmgo'), qr = ln && ln.querySelector('.t2-qr');
      out.push(['ROW ' + N(c[2] && c[2].querySelector('.t2-lead')?.innerText), tr.classList.contains('t2-full') ? 'full' : '',
        vc ? [...vc.classList].filter((k) => /^t2-vqr/.test(k)).join(',') : '', N(c[0].querySelector('.t2-vnx')?.innerText),
        go ? go.getAttribute('data-tm') + ' "' + N(go.innerText) + '" ~' + go.getAttribute('title') : '-',
        ln ? [...ln.querySelectorAll('.t2-tmmiss i')].map((i) => i.className + ':' + i.getAttribute('title')).join(',') : '',
        qr ? [...qr.classList].filter((k) => /^(ok|pt|no)$/.test(k)).join('') + ' "' + N(qr.innerText) + '" ' + qr.getAttribute('data-on') + '/' + qr.getAttribute('data-n') + ' ~' + qr.getAttribute('title') : ''].join(' | '));
    });
    return out;
  });
}, host);
/** the grids on screen (open), in row order: header, and per traveller the mark and every box as drawn */
const readGrids = (host) => page.evaluate((h) => {
  const N = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  const R = document.querySelector(h); if (!R) return null;
  return [...R.querySelectorAll('.tm-grid')].filter((g) => g.offsetParent !== null).map((g) => {
    const rows = [...g.children];
    const out = ['HEAD ' + N(rows[0] && rows[0].innerText)];
    rows.slice(1).forEach((r) => {
      if (!r.querySelector('[data-f]')) { out.push('TEXT ' + N(r.innerText)); return; }
      const mk = r.children[0];
      out.push('PAX ' + N(mk.innerText) + ' ~' + mk.getAttribute('title') + ' ' + mk.style.background + ' · ' + [...r.querySelectorAll('[data-f], .tm-qrb')].map((el) => {
        if (el.classList.contains('tm-qrb')) return 'QR' + (el.classList.contains('on') ? '+' : '-') + N(el.innerText) + (el.disabled ? ' dis' : '');
        const f = el.getAttribute('data-f');
        if (el.tagName === 'SELECT') return f + '=' + el.value + ' (' + el.options.length + ', ' + N(el.options[0] && el.options[0].text) + ' / ' + N(el.selectedOptions[0] && el.selectedOptions[0].text) + ')';
        return f + '="' + el.value + '" ph=' + el.placeholder + ' ' + el.style.borderColor + ' ' + el.style.backgroundColor + (el.getAttribute('title') ? ' t="' + el.getAttribute('title') + '"' : '') /* an empty title shows nothing: legacy's box keeps title="" after typing */ + (el.disabled ? ' dis' : '') + (el.maxLength > 0 ? ' max' + el.maxLength : '');
      }).join(' | '));
    });
    return out;
  });
}, host);
const openGrids = (s) => page.evaluate((h) => { document.querySelectorAll(h + ' .t2-tmgo').forEach((b) => b.click()); }, HOST[s]).then(() => page.waitForTimeout(500));
const state = () => page.evaluate(() => ({ sent: window.__sent, fails: window.__fails, wrote: window.__wrote }));
const srv = () => page.evaluate(() => window.__snap());
const allOf = async (s) => [await readLines(HOST[s]), await readGrids(HOST[s])];

console.log('[1] each row: the ตม. button, the six marks, the QR chip, the VC\'s colour, the zone band\'s QR sum');
await legacyDay();
const L1 = await readLines(HOST.L);
await vueDay();
const V1 = await readLines(HOST.V);
ok(L1 && L1.length >= 2 && L1.flat().some((x) => / full /.test(x)), 'legacy drew the Ranong rows (' + (L1 ? L1.flat().length : 0) + ' lines)');
for (let i = 0; i < Math.max(L1.length, V1.length); i++) cmp('trip ' + (i + 1) + ' (' + (V1[i] || []).length + ' lines)', L1[i], V1[i]);

console.log('[2] the grids opened');
await legacyDay(); await openGrids('L');
const L2 = await readGrids(HOST.L);
await vueDay(); await openGrids('V');
const V2 = await readGrids(HOST.V);
ok(L2 && L2.length === 4, 'legacy opened 4 grids (' + (L2 ? L2.length : 0) + ')');
for (let i = 0; i < Math.max(L2.length, V2.length); i++) cmp('grid ' + (i + 1) + ' (' + (V2[i] || []).length + ' lines)', L2[i], V2[i]);
const L2b = await (async () => { await legacyDay(); await openGrids('L'); return readLines(HOST.L); })();
const V2b = await (async () => { await vueDay(); await openGrids('V'); return readLines(HOST.V); })();
cmp('the ตม. buttons once open (▾ turned)', L2b, V2b);

/** one step on both sides: legacy from the server as it is, then Vue from the same server · the requests, the toasts, the server after, the
    redrawn day (lines and the open grids) */
async function step(name, act, o = {}) {
  if (process.env.T7O_ONLY && !name.includes(process.env.T7O_ONLY)) return null;
  const run = async (s) => {
    await daySide(s); await openGrids(s);
    await reset();
    if (process.env.T7O_DEBUG && s === 'L') await page.evaluate(() => { window.__rd = []; ['bookingV2Render', 'bookingV2RenderKeep'].forEach((n) => { const f = window[n]; if (!f || f.__dbg) return; const w = function () { window.__rd.push(n + ' ' + (document.activeElement && document.activeElement.tagName) + ' ' + new Error().stack.split('\n').slice(2, 7).map((x) => x.trim()).join(' < ')); return f.apply(this, arguments); }; w.__dbg = 1; window[n] = w; }); });
    if (o.reply) await page.evaluate((src) => { window.__reply = new Function('m', 'p', 'b', src); }, o.reply);
    const d0 = await allOf(s);
    const seen = await act(s);
    await page.waitForTimeout(o.wait || 1500);
    if (s === 'L') await legacyQuiet();
    const st = await state();
    const after = await allOf(s);
    if (process.env.T7O_DEBUG && s === 'L') console.log('      [debug] legacy draws: ' + (await page.evaluate(() => window.__rd || [])).join('\n        '));
    return { st, d0, after, seen, srv: await srv(), d: dialogs.slice() };
  };
  const s0 = await srv();
  const L = await run('L');
  await page.evaluate((s) => window.__back(s), s0);
  const V = await run('V');
  ok(L.st.sent.length > 0 && reqStr(L.st.sent) === reqStr(V.st.sent), name + ' · the same requests: ' + reqStr(V.st.sent).slice(0, 400) + (reqStr(L.st.sent) === reqStr(V.st.sent) ? '' : '\n        legacy: ' + reqStr(L.st.sent).slice(0, 400)));
  if (o.refused) ok(V.st.fails.length > 0 && L.st.fails.length > 0 && V.st.fails[0] === L.st.fails[0], name + ' · the red toast: ' + V.st.fails.join(' / ') + (V.st.fails[0] === L.st.fails[0] ? '' : ' (legacy ' + L.st.fails.join(' / ') + ')'));
  else ok(!V.st.fails.length && V.st.wrote.length > 0, name + ' · Vue wrote ' + V.st.wrote.join(',') + ', no red toast' + (V.st.fails.length ? ' · ' + V.st.fails.join(' / ') : ''));
  cmp(name + ' · the server after it, legacy\'s run and Vue\'s', L.srv, V.srv);
  if (o.seen && o.refused) {
    /* a refused box: legacy draws the server's value back into it; Vue keeps what was typed (server first: the typed text stays) */
    cmp(name + ' · the box after each key', L.seen.slice(0, -1), V.seen.slice(0, -1));
    const val = (x) => String(x || '').replace(/^left: /, '').split(' ')[0].replace(/[^0-9A-Za-z]/g, '');
    ok(!!val(V.seen[V.seen.length - 2]) && val(V.seen[V.seen.length - 1]) === val(V.seen[V.seen.length - 2]), name + ' · ' + o.seen + ' on Vue: ' + V.seen[V.seen.length - 1] + ' (legacy puts the server\'s back: ' + L.seen[L.seen.length - 1] + ')');
  } else if (o.seen) cmp(name + ' · ' + o.seen, L.seen, V.seen);
  if (!o.refused) {
    const [la, va] = [JSON.stringify(L.after), JSON.stringify(V.after)];
    cmp(name + ' · the redrawn day after the save, line by line', L.after, V.after);
    ok(o.same || la !== JSON.stringify(L.d0), name + ' · the save shows: legacy\'s day changed');
    void va;
  } else {
    cmp(name + ' · nothing moved on Vue\'s side but the typed box', o.refused(V.d0), o.refused(V.after));
    cmp(name + ' · the day after the refusal, legacy vs Vue', o.refused(L.after), o.refused(V.after));
  }
  return { L, V };
}
const box = (s, g, f, n = 0) => page.locator(HOST[s] + ' .tm-grid').nth(g).locator('[data-f="' + f + '"]').nth(n);
/** type key by key into a box, reading its colours and title after each key; then leave it (Tab) */
const typeIn = async (s, g, f, n, text, leave = 'Tab') => {
  const el = box(s, g, f, n);
  await el.click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Backspace');
  const seen = [];
  for (const ch of text) {
    await page.keyboard.type(ch);
    seen.push(await el.evaluate((x) => x.value + ' ' + x.style.borderColor + ' ' + x.style.backgroundColor + (x.getAttribute('title') != null ? ' t="' + x.getAttribute('title') + '"' : '')));
  }
  if (leave) await page.keyboard.press(leave);
  await page.waitForTimeout(150);
  /* where the focus went is not compared: legacy draws the page again on each save and drops it (a legacy bug); Vue keeps it on the box
     Tab / Enter moved to */
  seen.push('left: ' + await el.evaluate((x) => x.value + ' ' + x.style.borderColor + ' ' + x.style.backgroundColor));
  return seen;
};

console.log('[3] typing key by key, then leaving the box');
// grids in row order: 0 สมชาย (3 travellers), 1 John Smith (2), 2 Anan Sib (2, the sibling's values), 3 Peter Pan (1)
await step('John\'s ID (valid, key by key)', (s) => typeIn(s, 1, 'idNo', 0, fx.ID1), { seen: 'the box after each key and once left' });
await step('Jane\'s ID (wrong last digit)', (s) => typeIn(s, 1, 'idNo', 1, fx.BAD), { seen: 'the box after each key and once left' });
await step('John\'s laser code (cleaned)', (s) => typeIn(s, 1, 'idLaser', 0, 'jt-12 ab'), { seen: 'the box after each key and once left' });
await step('John\'s date of birth (Buddhist year, Enter)', (s) => typeIn(s, 1, 'dob', 0, '3/4/2533', 'Enter'), { seen: 'the box after each key, once left and where Enter went' });
await step('Jane\'s date of birth (a day that does not exist)', (s) => typeIn(s, 1, 'dob', 1, '30/02/1991'), { seen: 'the box after each key and once left' });
await step('สมชาย\'s English name (key by key)', (s) => typeIn(s, 0, 'enName', 0, 'Mr Somchai'), { seen: 'the box after each key and once left' });
await step('the padded traveller\'s Thai name', (s) => typeIn(s, 0, 'thName', 2, 'สมปอง ใจดี'), { seen: 'the box after each key and once left' });
await step('Peter\'s remark', (s) => typeIn(s, 3, 'remark', 0, 'VIP'), { seen: 'the box after each key and once left' });
await step('Anan\'s English name over the sibling\'s', (s) => typeIn(s, 2, 'enName', 1, 'Mary S'), { seen: 'the box after each key and once left' });

console.log('[4] the nationality select and the calendar');
const pickNat = (s, g, n, code) => box(s, g, 'nat', n).selectOption(code).then(() => page.waitForTimeout(900)).then(() => box(s, g, 'nat', n).evaluate((x) => x.value));
await step('John\'s nationality → FR (PUT /insurance, If-Match)', (s) => pickNat(s, 1, 0, 'FR'), { wait: 1800, seen: 'the select after' });
await step('the padded traveller\'s nationality → MM', (s) => pickNat(s, 0, 2, 'MM'), { wait: 1800, seen: 'the select after' });
const calPick = (s, g, n, iso) => page.evaluate(([h, gi, ni, v]) => {
  const g0 = [...document.querySelectorAll(h + ' .tm-grid')].filter((x) => x.offsetParent !== null)[gi];
  const dp = g0.querySelectorAll('input[type="date"]')[ni]; dp.value = v; dp.dispatchEvent(new Event('change', { bubbles: true }));
  const a = document.activeElement; return (a && a.getAttribute('data-f')) + ' ' + (a && a.value);
}, [HOST[s], g, n, iso]);
await step('Peter\'s date of birth from the calendar', (s) => calPick(s, 3, 0, '1985-03-04'), { seen: 'the focus and its text after the pick' });

console.log('[5] QR issued: one traveller, then "ทั้งใบ"');
const qrBtn = (s, g, n) => page.evaluate(([h, gi, ni]) => { const g0 = [...document.querySelectorAll(h + ' .tm-grid')].filter((x) => x.offsetParent !== null)[gi]; g0.querySelectorAll('.tm-qrb')[ni].click(); }, [HOST[s], g, n]);
const qrAll = (s, g) => page.evaluate(([h, gi]) => { const g0 = [...document.querySelectorAll(h + ' .tm-grid')].filter((x) => x.offsetParent !== null)[gi]; g0.querySelector('a[title]').click(); }, [HOST[s], g]);
await step('John\'s QR on', (s) => qrBtn(s, 1, 0));
await step('สมชาย\'s lead QR off (was on)', (s) => qrBtn(s, 0, 0));
await step('ทั้งใบ on สมชาย\'s booking (not all on → all on)', (s) => qrAll(s, 0), { wait: 2200 });
await step('ทั้งใบ again (all on → all off)', (s) => qrAll(s, 0), { wait: 2200 });

console.log('[6] a refusal changes nothing');
const noBox = (d) => [d[0], (d[1] || []).map((g) => g.map((x) => x.replace(/idNo="[^"]*"[^|]*/g, 'idNo=…')))];
await step('Jane\'s ID refused', (s) => typeIn(s, 1, 'idNo', 1, fx.ID1), { reply: "return /tm-pax/.test(p) ? Object.assign(new Error('Not allowed'), { statusCode: 403 }) : {};", refused: noBox, seen: 'the typed text stays in the box' });
await step('a QR refused', (s) => qrBtn(s, 3, 0), { reply: "return /tm-pax/.test(p) ? Object.assign(new Error('Not allowed'), { statusCode: 403 }) : {};", refused: (d) => d, same: true });

const real = errors.filter((e) => /^pageerror:|\[laVue\]|render failed/.test(e));
ok(real.length === 0, 'no page or Vue errors' + (real.length ? ': ' + real.slice(0, 3).join(' · ') : ''));
await close();
console.log(fails ? '\n✖ ' + fails + ' failed' : '\n✓ ผ่านทุกข้อ');
process.exit(fails ? 1 : 0);
