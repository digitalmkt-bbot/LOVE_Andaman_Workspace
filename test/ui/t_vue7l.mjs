// t_vue7l · Booking › By trip · date in Vue, Phase 7l: the Pay window's 📎 สลิป (the slip manager) and ดูเอกสาร (the invoice document), against
// legacy's By trip on the SAME fake server answers.
//   npm run build:vue && node test/ui/t_vue7l.mjs
// One day, one programme, four bookings: Eve with a partly paid invoice (a payment with a named slip) and a slip on the booking itself, Anna
// with no invoice (no slip button on either side), Kim with an issued Pro Forma (VAT exclusive, WHT, a fee line, no payment yet), Bob with no
// agent (B2C) and a slip on the booking.
// The fake server (test/ui/lib/fakeOpsApply.mjs §sales) keeps its own state (files, booking slips, the invoices' payments and their slips) and
// answers each write as operation-backend does; it starts again from the same data before each side.
// [1] the slip window (legacy bookingV2PaySlipsOpen → pfmViewSlips → pfmSlipsRender as ops/38 runs it): its words and cards from the server's
//     two lists, แนบไฟล์ (POST /v1/attachments, POST /v1/bookings/{id}/slips), ลบ a booking slip (the question, DELETE …/slips/{slip}, DELETE
//     /v1/attachments/{id}), ลบ a payment's slip (DELETE /v1/invoices/{inv}/payments/{pay}/slips/{att}, then the file), No on the question,
//     refusals (the red toast, nothing else changes), ปิด back to the Pay window with the count read again; a booking with no invoice and one
//     with no agent · same text, same questions, same method / path / body, and the redrawn day after each save.
// [2] the invoice document (legacy acctOpenDoc): the invoice sheet (head, customer, lines, VAT, WHT, words, bank, remark), ดูใบเสร็จ (the
//     receipt), ดูใบแจ้งหนี้ back, พิมพ์ / PDF (only the sheet prints), a Pro Forma with no payment (no receipt button); ✎ แก้ไขใบ opens legacy.
// Known differences (named in the checks): legacy's slip button counts its own copy, filled only once its slip window has run (so it says
// "· แนบ" on first open), Vue's counts the server's lists; legacy names a booking slip it uploaded in this session from browser memory (ops/38
// slipMeta), Vue shows it as legacy shows any booking slip it did not upload: "slip" in the FILE box (the server keeps no name for it).
import fs from 'node:fs';
import path from 'node:path';
import { open, goView, ROOT } from './_harness.mjs';
import { installFake, settle, sameAfter, dayCards, logSkipped } from './lib/fakeOpsApply.mjs';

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
  const D1 = day(5), D0 = day(-2);
  const fam = (rid) => (typeof bookingV2RouteFamily === 'function' && bookingV2RouteFamily(rid)) || null;
  const isLand = (r) => typeof laIsLandRoute === 'function' && laIsLandRoute(r);
  const rA = ROUTES.find((r) => /Similan Islands by Speedboat/.test(r.name) && !isLand(r.id));
  const bA = BOATS.find((b) => b.id === 'b1');
  const ags = SB_AGENTS.filter((a) => a && a.id && a.name && a.id !== 'a_b2c').slice(0, 2);
  ags[0].payType = 'invoice'; ags[1].payType = 'proforma';
  ags[0].companyInfo = Object.assign({}, ags[0].companyInfo || {}, { legalName: 'Sea Tours Co., Ltd.', taxId: '0105555000123', address: '12 Beach Rd, Patong, Phuket 83150' });
  const agCol = SB_AGENTS.map((a) => (typeof bookingV2AgentColor === 'function' ? bookingV2AgentColor(a.id) : null));
  SB_AGENTS.forEach((a, i) => { a.color = agCol[i]; });
  window.__agents = SB_AGENTS.map((a, i) => [a, agCol[i]]);
  const areas = (typeof SB_PICKUP_AREAS !== 'undefined' ? SB_PICKUP_AREAS : []).filter((a) => a && a.id && a.name);
  const areaPK = areas.find((a) => a.zone === 'PK') || areas[0];
  const T = D1 + 'T01:10:00Z', T0 = D0 + 'T03:20:00Z';
  const H = (ad, chd, inf, foc) => ({ ad, chd, inf, foc, total: ad + chd + inf + foc });
  let seq = 0;
  const bk = (o) => {
    seq++;
    const id = 'srv-' + seq, ext = 'BK-T7L' + String(100 + seq);
    const t = { id: 't' + seq, route_id: rA.id, service_date: D1, booking_mode: 'seat', pax: { ad_fr: 2 }, pax_total: 2, zone: 'PK', pickup_text: '07:15-07:30', subtotal: 1000,
      operations: { boat_id: 'b1', boat_splits: [], van_parts: [], checkins: { van: [], pier: [] }, turn_back: null } };
    return Object.assign({ id, external_id: ext, code: ext, status: 'confirmed', version: 3, agent_id: ags[0].id, voucher_ref: 'VC7L' + seq,
      lead_pax: 'Guest ' + seq, hotel_name: 'Hotel ' + seq, room_number: '', pickup_area_id: areaPK && areaPK.id, pickup_area: areaPK && areaPK.name, pickup_zone: 'PK',
      pickup_self: false, total: 1000, owed: 1000, passengers: [], add_ons: [], payment_state: 'none', fee_items: [], reschedules: [], upgrades: [], slips: [], trips: [t],
      reconfirm: { status: 'done', via: 'list', at: T, by: 'Nok', sent: false }, is_b2c_legacy: false, is_internal: false, is_company: false, internal_free: false }, o);
  };
  // the invoice as GET /v1/invoices/{id} answers it (operations.ts fullInvoice): the fake server keeps it on the bookings' brief (fakeOpsApply mInvFull)
  const invE = { id: 'inv-e', number: 'INV-7L1', kind: 'booking', fee_type: null, status: 'partial', total: 1000, paid: 400, balance: 600, received: 400, refunded: 0, credited: 0,
    subtotal: 1000, net_amount: 934.58, vat_mode: 'include', vat_rate: 0.07, vat_amount: 65.42, wht_amount: 0, issued_at: T0, due_at: D1 + 'T00:00:00Z', accept_at: null, ref: null, dear: null, remark: null,
    lines: [{ seq: 0, booking_id: 'srv-1', label: rA.name, amount: 1000, discount: 0, cot_date: null, removed_at: null }],
    payments: [{ id: 'pay-0', invoice_id: 'inv-e', amount: 400, method: 'transfer', paid_on: D0, ref: null, recorded_by: 'Nok', recorded_at: T0, deleted_at: null, deleted_by: null, delete_reason: null,
      slips: [{ id: 'att-p1', name: 'paid-400.png', mime: 'image/png', size: 2048 }] }] };
  const invK = { id: 'inv-k', number: 'PF-7L3', kind: 'booking', fee_type: null, status: 'issued', total: 1712, paid: 0, balance: 1712, received: 0, refunded: 0, credited: 0,
    subtotal: 1600, net_amount: 1600, vat_mode: 'exclude', vat_rate: 0.07, vat_amount: 112, wht_amount: 48, issued_at: T0, due_at: D1 + 'T00:00:00Z', accept_at: '05/12/2026', ref: 'PO-991', dear: 'Khun Kim', remark: 'Pay before the trip',
    lines: [{ seq: 0, booking_id: 'srv-3', label: rA.name, amount: 1500, discount: 0, cot_date: null, removed_at: null }, { seq: 1, booking_id: null, label: 'Late change fee', amount: 100, discount: null, cot_date: null, removed_at: null }],
    payments: [] };
  const B0 = [
    bk({ lead_pax: 'Eve Pay', payment_state: 'partial', invoice: invE, slips: [{ id: 'bs-0', attachment_id: 'att-b1', added_at: T0, added_by: 'Ann' }] }),
    bk({ lead_pax: 'Anna NoInv', slips: [{ id: 'bs-a', attachment_id: 'att-a1', added_at: T0, added_by: 'Nok' }] }),
    // the booking owes what its own invoice asks (the line, the fee, VAT on top): By trip's paid line reads it as the invoice of this one booking
    bk({ lead_pax: 'Kim Proforma', agent_id: ags[1].id, payment_state: 'invoiced', invoice: invK, total: 1712, owed: 1712 }),
    bk({ lead_pax: 'Bob Walkin', agent_id: null, slips: [{ id: 'bs-b', attachment_id: 'att-bb', added_at: T0, added_by: 'Nok' }] }),
  ];
  const B = JSON.parse(JSON.stringify(B0)), TS = [], FILES = { 'att-p1': { id: 'att-p1', name: 'paid-400.png', mime: 'image/png', size: 2048 } };
  window.__B = B;
  window.__resetData = () => window.__fake.restore();
  const zeroPrep = { languages: {}, veg: 0, vegan: 0, halal: 0, allergy: 0, large_luggage: 0, longtail_join: 0, longtail_charter: 0, transfer_pax: 0 };
  const row = (b) => { const t = b.trips[0]; return { booking_id: b.id, code: b.code, lead_pax: b.lead_pax, trip_id: t.id, booking_mode: 'seat', pax: H(2, 0, 0, 0), lt_join_pax: 0, lt_charter_boats: 0, transfer_pax: 0,
    other_trips: [], other_trips_pick: null, amount: b.total, pickup_time: null, pickup_time_end: null, pickup_at_pier: false, pickup_text: t.pickup_text, vehicle_line: '', special_request: '', payment_status: '' }; };
  const byTrip = () => ({ date: D1, land: false, day: { bookings: B.length, pax: H(2 * B.length, 0, 0, 0), pending_approval: { bookings: 0, pax: 0 } },
    routes: [{ route_id: rA.id, route_name: rA.name, family_id: (fam(rA.id) || {}).id || null, pier: rA.pier, departs: (rA.times || [])[0] || null, bookings: B.length, pax: H(2 * B.length, 0, 0, 0), seat_pax: 2 * B.length, charter_pax: 0,
      pending_approval: { bookings: 0, pax: 0 }, prep: zeroPrep, rows: B.map(row), unassigned: { boat: { bookings: 0, pax: 0 }, van: { bookings: 0, pax: 0 } },
      boats: [{ boat_id: bA.id, boat_name: bA.name, pax: 2 * B.length, pax_by_type: { ad: 2 * B.length, chd: 0, inf: 0, foc: 0 }, capacity: +bA.cap, over: false, over_by: 0, ovn_hold: null, charter: false }],
      cancelled: null, cancelled_trip: { bookings: 0, pax: H(0, 0, 0, 0), pending: 0 }, checkin_lost: { ...H(0, 0, 0, 0), bookings: 0, booked: 0 } }],
    warnings: { boat: { bookings: 0, pax: 0, by_route: [] }, van: { bookings: 0, pax: 0, by_route: [] }, reconfirm: { bookings: 0, pax: 0, by_route: [] } },
    ovn_holds: [], cancelled_trip: { bookings: 0, pax: 0, pending: 0, by_route: [] } });
  const avail = { route_id: rA.id, service_date: D1, open: true, deployed_capacity: +bA.cap, booked_pax: 2 * B.length, charter_pax: 0, locked_pax: 0, available_seats: +bA.cap - 2 * B.length, unlimited: false,
    deployments: [{ boat_id: bA.id, capacity: +bA.cap, license_pax: bA.licensePax || +bA.cap, chartered: false }] };
  Object.keys(TRIPS).forEach((k) => { delete TRIPS[k]; });
  TRIPS[D1] = { [bA.id]: { route: rA.id, type: 'normal', booked: 0 } };
  if (typeof BOAT_CAP_OVR !== 'undefined') Object.keys(BOAT_CAP_OVR).forEach((k) => { delete BOAT_CAP_OVR[k]; });
  SB_BOOKINGS.length = 0;
  if (typeof SB_SEAT_LOCKS !== 'undefined') SB_SEAT_LOCKS.length = 0;
  if (typeof SB_INVOICES !== 'undefined') SB_INVOICES.length = 0;
  if (typeof SB_EXTRAS !== 'undefined') SB_EXTRAS.length = 0;
  if (typeof SB_WEATHER_CLOSURES !== 'undefined') SB_WEATHER_CLOSURES.length = 0;
  // GET /v1/agents/{id} (agents.ts agentView): the company the invoice's customer block prints, from legacy's own agent so both read one source
  const agentOf = (a) => { const ci = a.companyInfo || {}; return { id: a.id, name: a.name, code: a.code, pay_type: a.payType || null, color: a.color || null,
    company: { legal_name: ci.legalName || null, tax_id: ci.taxId || null, address: ci.address || null } }; };
  const names = {
    routes: ROUTES.map((r) => ({ id: r.id, name: r.name, kind: isLand(r.id) ? 'land' : 'marine', pier: r.pier || null, family_id: (fam(r.id) || {}).id || null, sort: r.sort ?? null, times: r.times || [],
      days: [{ date: D1, open: typeof bookingV2IsRouteOpenOn === 'function' ? !!bookingV2IsRouteOpenOn(r.id, D1) : true }] })),
    families: (window._BKV2_FAMILIES || []).map((f, i) => ({ id: f.id, name: f.name, color: f.color, sort: i })),
    agents: SB_AGENTS.map((a) => ({ id: a.id, name: a.name, code: a.code, pay_type: a.payType || null, color: typeof bookingV2AgentColor === 'function' ? bookingV2AgentColor(a.id) : null })),
    boats: BOATS.map((b) => ({ id: b.id, name: b.name, capacity: b.cap })),
    areas: areas.map((a) => ({ id: a.id, name: a.name, zone: a.zone || null, active: true })),
  };
  // GET /v1/config/inv_cfg (config-entries.ts: an unsaved key reads as legacy's INV_HEAD_DEF)
  const invCfg = { key: 'inv_cfg', saved: false, version: null, updated_at: null, updated_by: null, value: {
    seller: { name: 'เลิฟ ไอแลนด์ Company Limited', addr: 'เลขที่ 9/239-240 ถนน ศักดิเดช ตำบลตลาดเหนือ อำเภอเมืองภูเก็ต จังหวัดภูเก็ต 83000', tax: '0825554000447 (Head Office)', tel: '098-6911063', email: 'fc@loveandaman.com' },
    contact: { name: 'Reservation LoveAndaman', tel: '0887654678', email: 'book@loveandaman.com' },
    bank: { bank: 'KBANK branch เจ้าฟ้า ภูเก็ต', acc: 'Saving 574-2-18462-7', name: 'เลิฟ ไอแลนด์', mark: 'K', color: '#13a538' } } };
  window.__log = [];
  const inRange = (d, q) => (!q.from || d >= q.from) && (!q.to || d <= q.to);
  const answer = (p, q) => {
    q = q || {};
    if (p === '/operations/by-trip') return q.date === D1 && q.land !== 'true' ? byTrip() : { date: q.date, land: q.land === 'true', day: { bookings: 0, pax: H(0, 0, 0, 0), pending_approval: { bookings: 0, pax: 0 } }, routes: [], warnings: {}, ovn_holds: [], cancelled_trip: { bookings: 0, pax: 0, pending: 0, by_route: [] } };
    if (p === '/v1/bookings' && q.from) return { bookings: B.filter((b) => b.trips.some((t) => inRange(t.service_date, q))), next_cursor: null };
    if (/^\/v1\/bookings\/(srv-|BK-)[^/]*$/.test(p)) { const id = decodeURIComponent(p.slice(13)); return B.find((b) => b.id === id || b.external_id === id) || null; }
    if (/^\/v1\/bookings\/[^/]+\/history$/.test(p)) return { history: [] };
    const mt = /^\/v1\/bookings\/([^/]+)\/tour-sales$/.exec(p); if (mt) return { tour_sales: [] };
    if (p === '/v1/tour-sales') return { tour_sales: [] };
    if (p === '/v1/sales') return { sales: [{ id: 'sp1', name: 'Nok', active: true }] };
    if (p === '/v1/weather-closures') return { weather_closures: [] };
    if (p === '/v1/pfm') return { rows: [] };
    if (p === '/v1/seat-locks') return { seat_locks: [], summary: {} };
    if (p === '/operations/van-board') return { date: q.date, routes: [] };
    if (p === '/operations/vans') return { vans: [] };
    if (p === '/v1/availability') return { days: [avail].filter((a) => inRange(a.service_date, q)) };
    if (p === '/v1/routes') return { routes: names.routes };
    if (p === '/v1/route-families') return { families: names.families };
    if (p === '/v1/agents') return { agents: names.agents };
    if (/^\/v1\/agents\/[^/]+$/.test(p)) { const a = SB_AGENTS.find((x) => x.id === decodeURIComponent(p.slice(11))); return a ? agentOf(a) : null; }
    if (p === '/v1/config/inv_cfg') return invCfg;
    if (p === '/v1/config') return { entries: [invCfg] };
    if (p === '/v1/boats') return { boats: names.boats };
    if (p === '/v1/pickup-areas') return { areas: names.areas };
    if (p === '/v1/invoices') return window.__fake.invoices(q);
    if (p.startsWith('/v1/invoices/') && p.indexOf('/', 13) < 0 && p !== '/v1/invoices/candidates') return window.__fake.invoice(decodeURIComponent(p.slice(13))) || null;
    if (p === '/v1/deposits') return { deposits: [] };
    if (p === '/v1/refunds') return { refunds: [] };
    // ops/33 redraws Accounting's KPIs after a payment's slip comes off (legacy side): an empty month
    if (p === '/v1/reports/accounting') return { outstanding: 0, paid_this_month: 0, credit_exposure: 0, overdue_invoices: 0, deposits_held: 0, extras_this_month: 0 };
    if (p === '/v1/manifest') return { ...avail, bookings: [], pending_approval: [], rescheduled_away: [] };
    if (p === '/v1/bookings/calendar') return { days: [], stats: { pax: 0, bookings: 0, confirmed: 0, confirmed_pax: 0, unconfirmed: 0, unconfirmed_pax: 0, foc_waiting_bookings: 0, avg_per_day: 0, avg_per_week: 0, weeks_in_month: 5, busiest: null, quietest: null, revenue: 0, today: null }, route_avgs: [], matrix: null };
    return null;
  };
  window.LA_LEGACY_UNAVAILABLE = true;
  O.enabled = () => true; O.state.loaded = true;
  O.get = (p, q) => { window.__log.push('GET ' + p + (q && Object.keys(q).length ? ' ' + Object.keys(q).sort().join(',') : '')); const a = answer(p, q); return Promise.resolve(a ? JSON.parse(JSON.stringify(a)) : {}); };
  window.__sent = []; window.__fails = []; window.__wrote = []; window.__reply = null;
  const record = (m, p, b, h) => {
    window.__sent.push({ m, p, b: JSON.parse(JSON.stringify(b ?? null)), h: Object.assign({}, h || {}) });
    window.__log.push('WRITE ' + m + ' ' + p);
    return window.__reply ? window.__reply(m, p, b) : window.__defReply(m, p, b);
  };
  const send = (m, p, b, h) => { const r = record(m, p, b, h); return r instanceof Error ? Promise.reject(r) : Promise.resolve(JSON.parse(JSON.stringify(r ?? {}))); };
  window.laOpsFetch = (url, opts) => {
    const u = new URL(url, 'http://x'); const m = ((opts && opts.method) || 'GET').toUpperCase();
    if (m !== 'GET') {
      let b = null; try { b = opts.body ? JSON.parse(opts.body) : null; } catch (_) {}
      const r = record(m, u.pathname, b, {});
      const bad = r instanceof Error;
      return Promise.resolve({ ok: !bad, status: bad ? r.status : 200, json: () => Promise.resolve(bad ? { message: r.message, code: r.code } : r), text: () => Promise.resolve(JSON.stringify(bad ? { message: r.message, code: r.code } : (r ?? {}))) });
    }
    const q = {}; u.searchParams.forEach((v, k) => { q[k] = v; }); window.__log.push('FETCH ' + u.pathname + ' ' + Object.keys(q).sort().join(','));
    // a file (GET /v1/attachments/{id}): its bytes, as ops/38 shows them
    if (/^\/v1\/attachments\//.test(u.pathname)) return Promise.resolve({ ok: true, status: 200, blob: () => Promise.resolve(new Blob(['x'], { type: 'image/png' })) });
    const a = answer(u.pathname, q);
    return Promise.resolve({ ok: !!a, status: a ? 200 : 404, json: () => Promise.resolve(a ? JSON.parse(JSON.stringify(a)) : {}), text: () => Promise.resolve(JSON.stringify(a || {})), blob: () => Promise.resolve(new Blob(['x'])) });
  };
  O.call = (m, p, b, h) => send(m, p, b, h);
  O.post = (p, b) => send('POST', p, b);
  O.del = (p) => send('DELETE', p, undefined);
  O.bookingWrite = (m, p, bk, b) => send(m, p, b, bk && bk.opsVersion != null ? { 'If-Match': '"' + bk.opsVersion + '"' } : {});
  O.fail = (title, e) => { window.__fails.push(title + ' · ' + (e && e.message)); };
  const w0 = O.wrote; O.wrote = (k) => { window.__wrote.push(k); return w0(k); };
  window.__err = (status, code, message) => Object.assign(new Error(message), { status, code, body: { message, code } });
  window.__defReply = (m, p, b) => { const a = window.__fake.apply(m, p, b || {}); return a !== undefined ? a : {}; };
  window.__fake.use({ B, TS, FILES, agents: names.agents, ctr: { n: 0 } }, { now: T });
  try { localStorage.setItem('la_bt_view', 'classic'); } catch (_) {}
  return { D1, rA: rA.id };
});
console.log('day', fx.D1, '· route', fx.rA);

const dialogs = [];
let accept = true;
page.on('dialog', (d) => { dialogs.push(d.type() + ': ' + d.message()); void (accept || d.type() === 'alert' ? d.accept() : d.dismiss()); });
const reset = () => page.evaluate(() => { window.__sent = []; window.__fails = []; window.__wrote = []; window.__reply = null; window.__log = []; }).then(() => { dialogs.length = 0; accept = true; });
const state = () => page.evaluate(() => ({ sent: window.__sent, fails: window.__fails, wrote: window.__wrote, reads: window.__log.filter((x) => /by-trip/.test(x)) }));
const reqStr = (a) => a.map((r) => r.m + ' ' + r.p + ' ' + (r.h['If-Match'] || '-') + ' ' + JSON.stringify(r.b)).join(' ‖ ');
const cmp = (label, L, V) => {
  const a = JSON.stringify(L), b = JSON.stringify(V);
  if (a === b) { ok(true, label); return; }
  console.log('        legacy: ' + String(a).slice(0, 1400) + '\n        vue:    ' + String(b).slice(0, 1400));
  ok(false, label);
};

async function legacyDay() {
  await page.evaluate(() => { try { acctModalClose(); } catch (_) {} try { pfmSlipsClose(); } catch (_) {} try { acctDocClose(); } catch (_) {} window.__resetData(); });
  await page.evaluate(() => { const M = window.laOps.money; return M && M.loaded && M.loaded() ? M.load().catch(() => null) : null; });
  await goView(page, 'booking', 400);
  await page.evaluate((dd) => {
    laBookingState({ tab: 'bytrip', date: dd, route: null }); try { _bkV2T2Pier = 'all'; _bkV2T2Family = ''; _bkV2T2Q = ''; _bkV2T2Sort = { col: '', dir: 'asc' }; } catch (_) {}
    _bkV2.boatAssignMode = false; _bkV2.vanAssignMode = false; _bkV2.reconfirmMode = false;
    (window.__B || []).forEach((ob) => { const i = SB_BOOKINGS.findIndex((b) => b && (b.opsId === ob.id || b.id === ob.external_id)); if (i >= 0) SB_BOOKINGS[i] = window.laOps.bookings.fromServer(JSON.parse(JSON.stringify(ob))); });
    SB_AGENTS.length = 0; window.__agents.forEach(([a, c]) => { a.color = c; SB_AGENTS.push(a); });
    if (typeof _bkV2PaySlips !== 'undefined') Object.keys(_bkV2PaySlips).forEach((k) => { delete _bkV2PaySlips[k]; });
    bookingV2Render();
  }, fx.D1);
  await page.waitForTimeout(1000);
  for (let i = 0; i < 2; i++) { await page.evaluate(() => bookingV2Render()); await page.waitForTimeout(400); }
}
async function vueDay() {
  await page.evaluate(() => { try { acctModalClose(); } catch (_) {} window.__resetData(); });
  await goView(page, 'booking-vue', 400);
  // a window left open by the step before (Vue's own state): closed with its own button
  await page.evaluate(() => { for (const w of ['#bkvue-doc', '#bkvue-slips']) { const b = [...document.querySelectorAll(w + ' button')].find((x) => x.textContent.trim() === 'ปิด'); if (b) b.click(); } });
  await page.waitForTimeout(200);
  await page.evaluate(() => { const x = document.querySelector('#bkvue-pay button'); if (x) x.click(); });
  await page.evaluate((dd) => window.laVue._test.byTrip(dd), fx.D1);
  await page.waitForFunction((dd) => !!document.querySelector('#bkvue-host .t2-shell') && document.querySelector('#bkvue-host .bt-dmo input')?.value === dd, fx.D1, { timeout: 8000 }).catch(() => {});
  await page.evaluate(() => window.laOps.wrote('booking'));
  await page.waitForTimeout(1200);
}
const HOST = { L: '#bkv2-host', V: '#bkvue-host' };
/** the day behind the windows (t_vue7h's reading: the cards and each row's money cells) */
const rows = (host) => page.evaluate((h) => {
  const N = (s) => String(s || '').replace(/\s+/g, ' ').replace(/ ?↗/g, '').trim();
  return [...document.querySelectorAll(h + ' .t2-trip')].map((tp) => [...tp.querySelectorAll('tbody > tr.t2-row')].map((tr) => {
    const c = tr.children;
    return 'ROW ' + [N(c[2] && c[2].querySelector('.t2-lead')?.innerText), N(c[14] && c[14].innerText), N(c[15] && c[15].innerText)].join(' | ');
  }));
}, host);
const drawn = async (host) => (await dayCards(page, host)).concat(...(await rows(host)));

const PAYW = { L: '#acct-modal > div', V: '#bkvue-pay > div' };
const SLW = { L: '#pfm-slipview > div', V: '#bkvue-slips > div' };
const DOCW = { L: '#acct-doc-modal', V: '#bkvue-doc' };
const PDFN = 'slip-7l.pdf';
const PDF = { name: PDFN, mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n% fake slip for t_vue7l\n%%EOF\n') };
/** the Pay window's words without its slip button, and the button's own words */
const payText = (s) => page.evaluate((w) => {
  const m = document.querySelector(w); if (!m) return null;
  const c = m.cloneNode(true); const b = c.querySelector('button[title^="ดู / แนบ / ลบสลิป"]'); const bt = b ? b.textContent.trim() : null; if (b) b.remove();
  return { text: c.textContent.replace(/↗/g, '').replace(/\s+/g, ''), btn: bt };
}, PAYW[s]);
/** the slip window: its head, then per card the preview, the name, the meta line and the actions (legacy's in-session upload name → GAP) */
const slipText = (s) => page.evaluate(([w, side, pdf]) => {
  const m = document.querySelector(w); if (!m) return null;
  // whitespace between elements aside (legacy's template keeps the source's spaces, Vue's compiler drops them)
  const N = (x) => String(x || '').replace(/\s+/g, '');
  const grid = m.children[1];
  const head = N(m.children[0].textContent);
  const cards = [...grid.children].map((c) => {
    if (!c.querySelector('button')) return 'EMPTY ' + N(c.textContent);
    const pv = c.children[0];
    const prev = pv.tagName === 'A' ? 'img' : pv.tagName === 'IFRAME' ? 'pdf' : 'file:' + N(pv.textContent);
    const info = c.children[1];
    let name = N(info.children[0].textContent), pr = prev;
    // GAP (named): legacy names a booking slip it uploaded in this session from browser memory (ops/38 slipMeta); the server has no name for it
    // and its size (the server keeps no size for a booking slip either)
    let meta = N(info.children[1].textContent);
    if (side === 'L' && name === pdf) { name = 'slip'; pr = 'file:📄FILE'; meta = meta.replace(/·\d+(\.\d)?(B|KB|MB)$/, ''); }
    return [pr, name, meta, N(info.children[2].textContent)].join(' | ');
  });
  return [head].concat(cards);
}, [SLW[s], s, PDFN]);
const docText = (s) => page.evaluate((w) => {
  const m = document.querySelector(w); if (!m) return null;
  const c = m.cloneNode(true); c.querySelectorAll('style').forEach((x) => x.remove());
  return c.textContent.replace(/↗/g, '').replace(/\s+/g, '') + ' | img ' + m.querySelectorAll('#acct-doc-sheet img, #bkvue-doc-sheet img').length;
}, DOCW[s]);
const openPay = (s, lead) => page.evaluate(([h, ld]) => { const tr = [...document.querySelectorAll(h + ' tr.t2-row')].find((t) => t.innerText.includes(ld)); const b = tr && tr.querySelector('.t2-pay'); if (b) b.click(); return !!b; }, [HOST[s], lead]);
const clickIn = (sel, re) => page.evaluate(([q, r]) => { const m = document.querySelector(q); const b = m && [...m.querySelectorAll('button')].find((x) => new RegExp(r).test(x.textContent.trim())); if (b) b.click(); return !!b; }, [sel, re]);
const slipBtn = (s) => page.evaluate((side) => { const b = side === 'L' ? document.querySelector('#acct-modal button[onclick^="bookingV2PaySlipsOpen"]') : document.querySelector('#bkvue-pay [data-pay="slips"]'); if (b) b.click(); return !!b; }, s);
const delSlip = (s, id) => page.evaluate(([side, a]) => { const b = side === 'L' ? document.querySelector('#pfm-slipview button[onclick*="pfmSlipDelete(\'' + a + '\')"]') : document.querySelector('#bkvue-slips [data-slip-id="' + a + '"] button'); if (b) b.click(); return !!b; }, [s, id]);
const upSlip = async (s) => { const h = await page.$((s === 'L' ? '#pfm-slipview' : '#bkvue-slips') + ' input[type=file]'); await h.setInputFiles(PDF); await page.waitForTimeout(1200); };

/** one step on both sides: the day, the Pay window on `lead`, 📎 สลิป, then act(side); compares the window before / after, questions, requests */
async function sameSlips(name, lead, act, opt = {}) {
  const run = async (s) => {
    await (s === 'L' ? legacyDay() : vueDay());
    await reset(); accept = opt.accept !== false;
    if (opt.reply) await page.evaluate((r) => { window.__reply = eval(r); }, opt.reply);
    const hit = await openPay(s, lead); await page.waitForTimeout(700);
    const p0 = await payText(s);
    const hb = await slipBtn(s); await page.waitForTimeout(900);
    const w0 = await slipText(s);
    const r0 = (await state()).sent.length;
    if (act) { await act(s); await page.waitForTimeout(1200); }
    const st = await state();
    const w1 = await slipText(s);
    const day1 = opt.kind ? (await settle(page, HOST[s], { echo: s === 'L' }), await drawn(HOST[s])) : null;
    // ปิด: back to the Pay window, its count read again
    await clickIn(SLW[s].split(' ')[0], '^ปิด$'); await page.waitForTimeout(1000);
    const p1 = await payText(s);
    return { hit: hit && hb, p0, w0, w1, r0, st, d: dialogs.slice(), day1, p1 };
  };
  const L = await run('L'), V = await run('V');
  await logSkipped(page, name);
  ok(L.hit && V.hit, name + ' · the Pay window and its 📎 สลิป on both sides');
  cmp(name + ' · the Pay window says the same (its slip button aside)', L.p0 && L.p0.text, V.p0 && V.p0.text);
  cmp(name + ' · the slip window opens the same', L.w0, V.w0);
  if (act) {
    ok(L.d.join('|') === V.d.join('|'), name + ' · the same questions: ' + (V.d.join(' / ') || '(none)') + (L.d.join('|') === V.d.join('|') ? '' : '\n        legacy: ' + L.d.join(' / ')));
    const ls = L.st.sent.slice(L.r0), vs = V.st.sent.slice(V.r0);
    if (opt.none) ok(!ls.length && !vs.length, name + ' · nothing sent on either side');
    else ok(ls.length > 0 && reqStr(ls) === reqStr(vs), name + ' · the same requests: ' + reqStr(vs) + (reqStr(ls) === reqStr(vs) ? '' : '\n        legacy: ' + reqStr(ls)));
    ok(L.st.fails.join() === V.st.fails.join(), name + ' · the same red toast: ' + (V.st.fails.join(' / ') || '(none)') + (L.st.fails.join() === V.st.fails.join() ? '' : '\n        legacy: ' + L.st.fails.join(' / ')));
    cmp(name + ' · then the slip window says the same', L.w1, V.w1);
    if (opt.expect) ok(opt.expect(V.w1), name + ' · the window shows the change');
    if (opt.kind) {
      sameAfter(ok, name, { La: L.day1, Va: V.day1 });
      ok(V.st.wrote.includes(opt.kind) && !V.st.fails.length, name + ' · after the yes: wrote ' + opt.kind);
    }
  }
  // the count: legacy's button counts its own copy, filled once its slip window has run; after ปิด both count the same list
  cmp(name + ' · ปิด: back to the Pay window, the slip button counts the same', L.p1, V.p1);
  return { L, V };
}

console.log('[1] the slip window (legacy bookingV2PaySlipsOpen → pfmViewSlips / pfmSlipsRender, ops/38)');
{
  const r = await sameSlips('Eve: open', 'Eve Pay', null);
  ok(r.V.p0 && r.V.p0.btn === '📎 สลิป (2)', 'Vue\'s slip button counts the server\'s two lists on open: ' + (r.V.p0 && r.V.p0.btn) + ' (legacy, before its slip window has run: ' + (r.L.p0 && r.L.p0.btn) + ')');
  ok(JSON.stringify(r.V.w0).includes('img | paid-400.png | ฿400') && JSON.stringify(r.V.w0).includes('file:📄FILE | slip | แนบเพิ่มภายหลัง'), 'the payment\'s named slip and the booking\'s unnamed slip: ' + JSON.stringify(r.V.w0));
}
await sameSlips('Eve: แนบไฟล์ → the file up, then a slip of the booking', 'Eve Pay', (s) => upSlip(s), { kind: 'booking-slip', expect: (w) => /3ไฟล์/.test(w[0]) });
await sameSlips('Eve: ลบ the booking slip → the question, its link off, then the file', 'Eve Pay', (s) => delSlip(s, 'att-b1'), { kind: 'booking-slip', expect: (w) => /1ไฟล์/.test(w[0]) });
await sameSlips('Eve: ลบ the payment\'s slip → DELETE …/payments/{pay}/slips/{att}, then the file', 'Eve Pay', (s) => delSlip(s, 'att-p1'), { kind: 'invoice-payment', expect: (w) => /1ไฟล์/.test(w[0]) && !JSON.stringify(w).includes('paid-400') });
await sameSlips('Eve: ลบ, No on the question → nothing sent', 'Eve Pay', (s) => delSlip(s, 'att-b1'), { none: true, accept: false });
await sameSlips('Eve: the booking slip\'s link refused → the red toast, the slip stays', 'Eve Pay', (s) => delSlip(s, 'att-b1'), { reply: `(m, p, b) => (m === 'DELETE' && /\\/slips\\//.test(p) ? window.__err(409, 'booking_locked', 'Booking is locked') : window.__defReply(m, p, b))` });
await sameSlips('Eve: the payment\'s slip refused → the red toast, the slip stays', 'Eve Pay', (s) => delSlip(s, 'att-p1'), { reply: `(m, p, b) => (m === 'DELETE' && /payments/.test(p) ? window.__err(409, 'payment_deleted', 'Payment is deleted') : window.__defReply(m, p, b))` });
await sameSlips('Eve: the new slip\'s link refused → the red toast, the file deleted again', 'Eve Pay', (s) => upSlip(s), { reply: `(m, p, b) => (m === 'POST' && /\\/slips$/.test(p) ? window.__err(409, 'booking_cancelled', 'Booking is cancelled') : window.__defReply(m, p, b))` });
{
  // a booking with no invoice yet: legacy's window offers ออกใบแจ้งหนี้ and no slip button, nor does Vue's
  const no = async (s) => { await (s === 'L' ? legacyDay() : vueDay()); const hit = await openPay(s, 'Anna NoInv'); await page.waitForTimeout(700); return { hit, p: await payText(s) }; };
  const L = await no('L'), V = await no('V');
  ok(L.hit && V.hit && L.p && V.p && L.p.btn === null && V.p.btn === null, 'Anna (no invoice): no 📎 สลิป on either side');
  cmp('Anna (no invoice): the Pay window says the same', L.p && L.p.text, V.p && V.p.text);
}
await sameSlips('Bob (no agent): the B2C note, its count and the booking\'s own slip', 'Bob Walkin', null);
await sameSlips('Bob: แนบไฟล์', 'Bob Walkin', (s) => upSlip(s), { kind: 'booking-slip', expect: (w) => /2ไฟล์/.test(w[0]) });
await sameSlips('Bob: ลบ the booking slip → the window says none', 'Bob Walkin', (s) => delSlip(s, 'att-bb'), { kind: 'booking-slip', expect: (w) => /ยังไม่มีสลิปแนบ/.test(w.join(' ')) });

console.log('[2] the invoice document (legacy acctOpenDoc: acctInvoiceDocHtml / acctReceiptDocHtml)');
async function sameDoc(name, lead, act, opt = {}) {
  const run = async (s) => {
    await (s === 'L' ? legacyDay() : vueDay()); await reset();
    const hit = await openPay(s, lead); await page.waitForTimeout(700);
    const hd = await page.evaluate((side) => { const b = side === 'L' ? document.querySelector('#acct-modal button[onclick^="acctOpenDoc"]') : document.querySelector('#bkvue-pay [data-pay="doc"]'); if (b) b.click(); return !!b; }, s);
    await page.waitForTimeout(1000);
    const d0 = await docText(s);
    let out = null;
    if (act) { out = await act(s); await page.waitForTimeout(800); }
    const d1 = await docText(s);
    const st = await state();
    return { hit: hit && hd, d0, d1, out, st };
  };
  const L = await run('L'), V = await run('V');
  ok(L.hit && V.hit, name + ' · ดูเอกสาร on both sides');
  cmp(name + ' · the document opens the same', L.d0, V.d0);
  if (act && opt.after !== false) cmp(name + ' · then it says the same', L.d1, V.d1);
  ok(!V.st.sent.length && !L.st.sent.length && !V.st.fails.length, name + ' · read only: nothing sent, no red toast');
  return { L, V };
}
{
  const r = await sameDoc('Eve: the invoice', 'Eve Pay', null);
  ok(/INV-7L1/.test(r.V.d0) && /OneThousandBaht/.test(r.V.d0) && /SeaToursCo\.,Ltd\./.test(r.V.d0) && /ดูใบเสร็จ/.test(r.V.d0), 'the number, the words, the customer\'s company and ดูใบเสร็จ (a payment is recorded)');
}
await sameDoc('Eve: ดูใบเสร็จ → the receipt', 'Eve Pay', (s) => clickIn(DOCW[s], '^ดูใบเสร็จ$'));
await sameDoc('Eve: the receipt, then ดูใบแจ้งหนี้ back', 'Eve Pay', async (s) => { await clickIn(DOCW[s], '^ดูใบเสร็จ$'); await page.waitForTimeout(500); await clickIn(DOCW[s], '^ดูใบแจ้งหนี้$'); });
{
  const r = await sameDoc('Kim: a Pro Forma, VAT exclusive, WHT, a fee line, no payment yet', 'Kim Proforma', null);
  ok(/ProForma-Invoice/.test(r.V.d0) && /PO-991/.test(r.V.d0) && /KhunKim/.test(r.V.d0) && /Latechangefee/.test(r.V.d0) && !/ดูใบเสร็จ/.test(r.V.d0), 'Pro Forma-Invoice, ref, dear, the fee line, no receipt button');
}
{
  // พิมพ์ / PDF: the page is printed with only the sheet showing (window.print stubbed; the print rules checked under print media)
  const pr = async (s) => {
    await page.evaluate(() => { window.__printed = 0; window.print = () => { window.__printed++; }; });
    await clickIn(DOCW[s], '^พิมพ์ / PDF$'); await page.waitForTimeout(300);
    await page.emulateMedia({ media: 'print' });
    const v = await page.evaluate(([w, side]) => {
      const sheet = document.querySelector(side === 'L' ? '#acct-doc-sheet' : '#bkvue-doc-sheet'), acts = document.querySelector(w + ' .acct-doc-actions'), host = document.querySelector(side === 'L' ? '#bkv2-host' : '#bkvue-host');
      return { printed: window.__printed, cls: [...document.body.classList].filter((c) => /printing/.test(c)).length, sheet: getComputedStyle(sheet).visibility, acts: getComputedStyle(acts).display, host: host ? getComputedStyle(host).visibility : '-' };
    }, [DOCW[s], s]);
    await page.emulateMedia({ media: 'screen' });
    await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
    v.after = await page.evaluate(() => [...document.body.classList].filter((c) => /printing/.test(c)).length);
    return v;
  };
  const r = await sameDoc('Eve: พิมพ์ / PDF', 'Eve Pay', pr, { after: false });
  cmp('พิมพ์ / PDF · printed once, only the sheet shows, the class off after printing', r.L.out, r.V.out);
  ok(r.V.out && r.V.out.printed === 1 && r.V.out.sheet === 'visible' && r.V.out.acts === 'none' && r.V.out.host === 'hidden' && r.V.out.after === 0, 'Vue: ' + JSON.stringify(r.V.out));
}
{
  await vueDay();
  await openPay('V', 'Eve Pay'); await page.waitForTimeout(500);
  await page.evaluate(() => document.querySelector('#bkvue-pay [data-pay="doc"]').click()); await page.waitForTimeout(800);
  await page.evaluate(() => { _bkV2.tab = 'cal'; _bkV2.filterDate = null; });
  const has = await page.evaluate(() => { const b = document.querySelector('#bkvue-doc [data-doc="edit"]'); if (b) b.click(); return !!b; });
  await page.waitForTimeout(500);
  const s2 = await page.evaluate(() => [document.querySelector('.nav-item.active')?.dataset.view, _bkV2.tab, _bkV2.filterDate].join(' '));
  ok(has && s2 === 'booking bytrip ' + fx.D1, '✎ แก้ไขใบ (the invoice edit mode) stays legacy\'s: opens legacy By trip → ' + s2);
}

const real = errors.filter((e) => /^pageerror:|\[laVue\]|render failed/.test(e));
ok(real.length === 0, 'no page or Vue errors' + (real.length ? ': ' + real.slice(0, 3).join(' · ') : ''));
await close();
console.log(fails ? '\n✖ ' + fails + ' failed' : '\n✓ ผ่านทุกข้อ');
process.exit(fails ? 1 : 0);
