// t_vue6b · New booking in Vue, the rest of a seat booking (§vue6b) against legacy's New booking form, on the SAME fake server
//   npm run build:vue && node test/ui/t_vue6b.mjs
// Both forms read the seed app's agents / rate types / routes / nationalities / pickup areas as the server's lists. POST /v1/quote answers
// 1,000 a head with the FOC heads, discount and extra charge priced and a nat_mix warning for a trip with Thai-priced heads; GET /v1/pickup-time
// answers 07:30-07:45. The same booking is typed into legacy's form (its draft and its own functions) and into the Vue form (through the
// screen): pickup area, hotel, room, a separate drop-off, a typed-over pickup time, named guests with nationalities, the really-Thai row,
// FOC type + reason, a % discount and an extra charge, vegetarian / halal / luggage / allergies (one left typed), cash on tour, a PDF document.
// Compared: the review panel's text, the trip's nat_mix line, the POST /v1/attachments body, the POST /v1/quote body and the POST /v1/bookings
// body each sends for Save Draft. Then Vue only: the voucher duplicate line (GET /v1/bookings?voucher_ref=), Submit · FOC review held until the
// FOC type is picked, the duplicate question before the save (POST /v1/bookings/check: No sends nothing), "+ Add" a nationality
// (POST /v1/nationalities), No-Transfer taking the server's pier area, Reset to auto.
import fs from 'node:fs';
import path from 'node:path';
import { open, goView, ROOT } from './_harness.mjs';

if (!fs.existsSync(path.join(ROOT, 'js/vue/booking-vue.js'))) { console.log('✖ js/vue/booking-vue.js missing · run npm run build:vue first'); process.exit(1); }

const { page, errors, close } = await open({ width: 1800, height: 1400 });
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✖ ') + m); if (!c) fails++; };
const dialogs = [];
let answerConfirm = true;
page.on('dialog', (d) => { dialogs.push(d.type() + ': ' + d.message()); void (d.type() === 'confirm' && !answerConfirm ? d.dismiss() : d.accept()); });

const setup = await page.evaluate(() => {
  document.getElementById('la-login')?.remove();
  const O = window.laOps;
  const land = (id) => (typeof laIsLandRoute === 'function' ? !!laIsLandRoute(id) : false);
  const mkts = (typeof SB_MARKETS !== 'undefined' ? SB_MARKETS : []);
  let pick = null;
  for (const a of SB_AGENTS || []) {
    if (!a || a.active === false || !a.rateTypeId || /^(WALKIN|STAFF|COMPANY)$/.test(a.code || '')) continue;
    const rt = (SB_RATE_TYPES || []).find((r) => r.id === a.rateTypeId);
    if (!rt) continue;
    const prog = (a.programPeriods || []).map((p) => p.routeId);
    const r = (rt.routes || []).find((rid) => { const sr = rt.seatRates?.[rid]?.PK; const ro = ROUTES.find((x) => x.id === rid);
      return ro && !land(rid) && sr && (+sr['adult-fr'] || 0) > 0 && (!prog.length || prog.includes(rid)); });
    if (r) { pick = { a, rt, r }; break; }
  }
  if (!pick) return { error: 'no seed agent with a priced marine route' };
  const { a: ag, r: RID } = pick;
  const route = ROUTES.find((x) => x.id === RID);
  const areas = (SB_PICKUP_AREAS || []).filter((x) => x && x.id);
  const pkAreas = areas.filter((x) => x.zone === 'PK');
  const AREA = pkAreas[0], DROP = pkAreas[1] || pkAreas[0];
  const ntArea = areas.find((x) => x.zone === 'NoTransfer') || null;
  const now = new Date();
  const day = (plus) => { const d = new Date(now); d.setDate(d.getDate() + plus); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const D = day(6);
  window.LA_ME = { name: 'Test Desk', username: 'test' };
  window.__side = 'legacy';
  window.__quotes = []; window.__writes = []; window.__fails = []; window.__toasts = []; window.__codes = 0; window.__plan = [];
  window.__uploads = []; window.__checks = []; window.__checkPlan = []; window.__natAdds = []; window.__db = {};
  const mkt = (id) => (mkts.find((m) => m.id === id) || {}).name || id || '';
  const lists = {
    agents: (SB_AGENTS || []).map((a) => ({ id: a.id, code: a.code, name: a.name, active: a.active !== false, house: /^(WALKIN|STAFF|COMPANY)$/.test(a.code || ''),
      market_id: a.market || null, rate_type_id: a.rateTypeId || null, pay_type: a.payType || null, credit_days: a.creditDays ?? null, credit_limit: a.creditLimit ?? null,
      credit_balance: a.creditBalance != null ? { available: a.creditBalance } : null,
      contract_version: a.contractVersion || null, program_route_ids: (a.programPeriods || []).map((p) => p.routeId) })),
    markets: mkts.map((m) => ({ id: m.id, name: m.name })),
    routes: (ROUTES || []).map((r) => ({ id: r.id, name: r.name, color: r.color || null, pier: r.pier || null, kind: land(r.id) ? 'land' : 'marine' })),
    nationalities: (BKV2_NATIONALITIES || []).map((n) => ({ code: n.code, name: n.name, custom: false })),
  };
  const areaRow = (x) => ({ id: x.id, name: x.name, zone: x.zone, region: x.region || null, time_group: x.timeGroup || null, active: true, uses: 0 });
  const rtOut = (t) => ({ id: t.id, code: t.code, name: t.name, valid_from: t.validFrom || null, valid_to: t.validTo || null,
    routes: (t.routes || []).map((rid) => ({ route_id: rid, longtail_bundle: null, zones: Object.fromEntries(Object.entries(t.seatRates?.[rid] || {}).map(([z, g]) =>
      [z, { net: { ad_fr: +g['adult-fr'] || 0, chd_fr: +g['child-fr'] || 0, ad_th: +g['adult-thai'] || 0, chd_th: +g['child-thai'] || 0 } }])) })) });
  const avail = (from, to) => ({ days: (D >= from && D <= to) ? [{ route_id: RID, service_date: D, open: true, booked_pax: 0, locked_pax: 0, available_seats: 0, unplaced_pax: 4, deployments: [] }] : [] });
  const answer = (p, q) => {
    let m;
    if (p === '/v1/agents') return { agents: lists.agents };
    if (p === '/v1/markets') return { markets: lists.markets };
    if (p === '/v1/routes') return { routes: lists.routes };
    if (p === '/v1/nationalities') return { nationalities: lists.nationalities };
    if (p === '/v1/agents/ranking') return { recent: [], top: [] };
    if (p === '/v1/me') return { name: 'Test Desk', username: 'test' };
    if ((m = /^\/v1\/rate-types\/([^/]+)$/.exec(p))) { const t = (SB_RATE_TYPES || []).find((x) => x.id === decodeURIComponent(m[1])); return t ? rtOut(t) : undefined; }
    if (p === '/v1/availability') return avail(q?.from || '', q?.to || '');
    if (p === '/v1/pickup-areas') return { areas: areas.filter((x) => !q?.zone || x.zone === q.zone).map(areaRow) };
    if (p === '/v1/pickup-areas/no-transfer') return { route_id: q?.route_id || null, pier: null, area: ntArea ? areaRow(ntArea) : null };
    if (p === '/v1/pickup-time') return { pickup_time: '07:30', pickup_time_end: '07:45', pickup_at_pier: false };
    if (p === '/v1/hotel-names') return q?.near !== undefined ? { names: [], near_match: null, canonical: q.near } : { names: [{ name: 'Old Hotel Name' }] };
    if (p === '/v1/bookings' && q?.voucher_ref) return { bookings: /^VC-DUP/i.test(q.voucher_ref) ? [{ id: 'srv-old', code: 'BK-OLD', voucher_ref: q.voucher_ref, lead_pax: 'John Old', status: 'confirmed', trips: [{ route_id: RID, service_date: D }] }] : [] };
    if ((m = /^\/v1\/bookings\/([^/]+)\/history$/.exec(p))) return { history: [] };
    if ((m = /^\/v1\/bookings\/([^/]+)$/.exec(p))) { const b = Object.values(window.__db).find((x) => x.id === decodeURIComponent(m[1]) || x.external_id === decodeURIComponent(m[1])); return b ? JSON.parse(JSON.stringify(b)) : undefined; }
    if (p === '/v1/bookings/calendar') return { days: [], stats: { pax: 0, bookings: 0, confirmed: 0, confirmed_pax: 0, unconfirmed: 0, unconfirmed_pax: 0, foc_waiting_bookings: 0, avg_per_day: 0, avg_per_week: 0, weeks_in_month: 5, busiest: null, quietest: null, revenue: 0, today: null }, route_avgs: [], matrix: null };
    return null;
  };
  window.LA_LEGACY_UNAVAILABLE = true;
  O.enabled = () => true; O.state.loaded = true;
  const g = O.get;
  O.get = (p, q) => { const a = answer(p, q); if (a === undefined) { const e = new Error('not found'); e.status = 404; return Promise.reject(e); }
    return a ? Promise.resolve(a) : (/^\/(v1|operations)\//.test(p) ? Promise.resolve({}) : g(p, q)); };
  const heads = (px) => Object.values(px || {}).reduce((s, n) => s + (+n || 0), 0);
  const quote = (body) => {
    const trips = (body.trips || []).map((t) => ({ subtotal: heads(t.pax) * 1000 }));
    const seat = trips.reduce((s, t) => s + t.subtotal, 0);
    const foc = (body.trips || []).reduce((s, t) => s + (+t.pax.foc_fr || 0) + (+t.pax.foc_th || 0), 0) * 1000;
    const adj = body.adjustments || [];
    const discount = adj.filter((a) => a.kind === 'discount').reduce((s, a) => s + (a.mode === 'percent' ? Math.round(seat * a.value / 100) : a.value), 0);
    const extra = adj.filter((a) => a.kind === 'extra').reduce((s, a) => s + a.value, 0);
    const warnings = [];
    (body.trips || []).forEach((t, i) => { const th = (+t.pax.ad_th || 0); if (th > 0) warnings.push({ code: 'nat_mix', trip: i, heads: heads(t.pax), foreigners: heads(t.pax) - th, thai_priced: th, message: 'Park tickets: ' + th + ' Thai-priced, server test line' }); });
    return { seat, add_on: 0, foc_discount: -foc, discount: -discount, extra, total: seat - foc - discount + extra, price_mode: 'rate', trips, warnings };
  };
  O.post = (p, body) => {
    if (p === '/v1/quote') { window.__quotes.push({ side: window.__side, body: JSON.parse(JSON.stringify(body)) }); return Promise.resolve(quote(body)); }
    if (p === '/v1/bookings/reserve-code') { window.__codes++; return Promise.resolve({ code: 'BK-T6B0' + window.__codes }); }
    if (p === '/v1/attachments') { window.__uploads.push({ side: window.__side, body: JSON.parse(JSON.stringify(body)) }); return Promise.resolve({ id: 'att-' + body.filename, name: body.filename, mime: body.mime, size: 1234 }); }
    if (p === '/v1/bookings/check') { window.__checks.push({ side: window.__side, body: JSON.parse(JSON.stringify(body)) }); return Promise.resolve(window.__checkPlan.shift() || { warnings: [] }); }
    if (p === '/v1/nationalities') { window.__natAdds.push(body); return Promise.resolve({ code: 'XQ', name: body.name, custom: true, created: true }); }
    return Promise.resolve({});
  };
  O.call = (method, p, body) => (p === '/v1/bookings/check' ? O.post(p, body) : Promise.resolve({}));
  O.toast = (o) => { window.__toasts.push(o); };
  O.fail = (title, e) => { window.__fails.push(title + ' · ' + (e && e.message)); };
  O.bookingWrite = (method, p, bk, body) => {
    window.__writes.push({ side: window.__side, method, p, ifMatch: bk && bk.opsVersion, body: JSON.parse(JSON.stringify(body)) });
    const next = window.__plan.shift() || { refuse: { status: 500, code: 'test_stop', message: 'test stop' } };
    return Promise.reject(Object.assign(new Error(next.refuse.message), next.refuse));
  };
  // legacy's upload (ops/38) goes through laOpsFetch: answered like O.post
  window.laOpsFetch = (url, opts) => {
    const u = new URL(url, 'http://x');
    if ((opts?.method || 'GET').toUpperCase() === 'POST' && u.pathname === '/v1/attachments') {
      const body = JSON.parse(opts.body); return O.post('/v1/attachments', body).then((a) => ({ ok: true, status: 201, json: () => Promise.resolve(a), text: () => Promise.resolve(JSON.stringify(a)) }));
    }
    const a = answer(u.pathname, Object.fromEntries(u.searchParams));
    return Promise.resolve({ ok: !!a, status: a ? 200 : 404, json: () => Promise.resolve(a || {}), text: () => Promise.resolve(JSON.stringify(a || {})) });
  };
  return { agentId: ag.id, label: '[' + mkt(ag.market) + '] ' + ag.code + ' · ' + ag.name, agentName: ag.name, routeId: RID, routeName: route.name, date: D,
    area: AREA && { id: AREA.id, name: AREA.name }, drop: DROP && { id: DROP.id, name: DROP.name }, nt: ntArea && { id: ntArea.id, name: ntArea.name } };
});
if (setup.error || !setup.area) { console.log('✖ ' + (setup.error || 'no seed pickup area')); await close(); process.exit(1); }
console.log('  · agent ' + setup.label + ' · route ' + setup.routeName + ' · ' + setup.date + ' · area ' + setup.area.name + ' · drop ' + setup.drop.name);

const T = { voucher: 'VC-6B-01', lead: 'Anna Schmidt', phone: '+49 151 000', email: 'anna@example.com', notes: 'VIP family', createdBy: 'mai',
  hotel: 'Zqx Test Lodge 77', room: 'A-205', dropLoc: 'Airport T1', time: '08.10 a.m.', p0: 'Max Schmidt', p2: 'Lina Weber', focReason: 'Mr. Lee', mealNote: 'no spicy',
  cotAmt: 1500, cotNote: 'longtail extra' };
const PDF = '%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n';
const reviewText = (host) => page.evaluate((h) => {
  const c = document.querySelector(h + ' .bkv2-review-inner .rv-card'); return c ? c.innerText.replace(/\s+/g, ' ').trim() : '';
}, host);

console.log('[a · legacy\'s form, filled as a person would]');
await goView(page, 'booking', 500);
await page.evaluate(({ s, T, PDF }) => {
  bookingV2NewBooking();
  const d = _bkV2.newBooking;
  const a = SB_AGENTS.find((x) => x.id === s.agentId);
  d.agentId = a.id; bookingV2ApplyAgentRules(a);
  Object.assign(d, { voucherRef: T.voucher, leadPax: T.lead, leadPhone: T.phone, leadEmail: T.email, leadNationality: 'DE', notes: T.notes, createdBy: T.createdBy });
  d.guides.english = true;
  const t = d.trips[0];
  t.routeId = s.routeId; t.date = s.date; t.zone = 'PK'; t.pax.ad_fr = 2; t.pax.chd_fr = 1; t.pax.ad_th = 1;
  bookingV2SyncPassengers();   // the rows drawn before FOC is bumped, as a person types it (and as the Vue side below)
  t.pax.foc_fr = 1;
  bookingV2SetPickupArea(s.area.id);
  d.hotelName = T.hotel; d.roomNumber = T.room;
  bookingV2ToggleDropoffSame(); d.dropoffAreaId = s.drop.id; d.dropoffHotelName = T.dropLoc;
  bookingV2SyncPassengers();
  d.passengers[0].name = T.p0; d.passengers[0].nationality = 'DE';
  d.passengers[2].name = T.p2; d.passengers[2].nationality = 'DE';
  bookingV2BumpNat(0, 'ad', 1);
  d.focType = 'guide'; d.focReason = T.focReason;
  d.adjustments.push({ kind: 'discount', mode: 'percent', value: 10, label: 'Discount', note: '' }, { kind: 'extra', mode: 'amount', value: 300, label: 'Extra charge', note: '' });
  d.specialMeals.veg = 2; d.specialMeals.halal = 1; d.largeLuggage = 3; d.specialMeals.allergies = T.mealNote;
  d.specialMeals.allergyList = [{ name: 'Peanut', qty: 2 }];
  d.cashOnTour = { amount: T.cotAmt, currency: 'USD', handling: 'separate', note: T.cotNote };
  bookingV2Render();
  bookingV2AttachUpload(new File([PDF], 'voucher.pdf', { type: 'application/pdf' }), 'upload');
}, { s: setup, T, PDF });
await page.waitForFunction(() => (_bkV2.newBooking.attachments || []).length > 0 && window.__quotes.some((q) => q.side === 'legacy'), null, { timeout: 8000 }).catch(() => {});
await page.waitForTimeout(900);
await page.evaluate((T) => { bookingV2SetTripPickupTime(0, T.time); }, T);
await page.waitForTimeout(700);
await page.evaluate(() => { document.activeElement && document.activeElement.blur && document.activeElement.blur(); bookingV2Render(); });
await page.waitForTimeout(400);
const L = await reviewText('#view-booking');
ok(/QUOTE TOTAL ฿3,800/.test(L), 'legacy shows the server\'s price (5 heads 5,000 − 1 FOC − 10% + 300): ' + L);
const legacyNatMix = await page.evaluate(() => [...document.querySelectorAll('#view-booking td')].map((td) => td.innerText.trim()).find((x) => /server test line/.test(x)) || '');
const legacyQuote = await page.evaluate(() => window.__quotes.filter((q) => q.side === 'legacy').slice(-1)[0]?.body);
const legacyUpload = await page.evaluate(() => window.__uploads.find((u) => u.side === 'legacy')?.body);
const legacyPkTime = await page.evaluate(() => _bkV2.newBooking.trips[0].pickupTime);
await page.evaluate(() => { const i = document.getElementById('bkv2-allerg-name'); if (i) i.value = 'Shellfish'; });
dialogs.length = 0;
await page.evaluate(() => bookingV2SaveDraft());
await page.waitForFunction(() => window.__writes.some((w) => w.side === 'legacy'), null, { timeout: 8000 }).catch(() => {});
await page.waitForTimeout(500);
const legacyWrite = await page.evaluate(() => window.__writes.filter((w) => w.side === 'legacy').slice(-1)[0]);
ok(!!legacyWrite, 'legacy Save Draft sent POST /v1/bookings' + (dialogs.length ? ' (asked: ' + dialogs.map((x) => x.slice(0, 50).replace(/\n/g, ' ')).join(' / ') + ')' : ''));
ok(legacyPkTime === T.time, 'legacy kept the typed pickup time (' + legacyPkTime + ')');
await page.evaluate(() => { _bkV2.newBooking = null; _bkV2.editingId = null; bookingV2Render(); });

console.log('[b · the Vue form, filled through the screen]');
await page.evaluate(() => { window.__side = 'vue'; });
await goView(page, 'booking-vue', 600);
const H = '#bkvue-host';
await page.click(H + ' .bkvue-newbtn');
await page.waitForSelector(H + ' .bkvue-form', { timeout: 5000 }).catch(() => {});
await page.click(H + ' #bkv2-agent-input');
await page.fill(H + ' #bkv2-agent-input', setup.agentName.slice(0, 6));
const agentItem = H + ` #bkv2-agent-dd .bkv2-nb-dd-item[data-label="${setup.label.replace(/"/g, '\\"')}"]`;
await page.waitForSelector(agentItem, { timeout: 4000 }).catch(() => {});
await page.dispatchEvent(agentItem, 'mousedown');
await page.waitForSelector(H + ' #bkv2-route-input-0', { timeout: 5000 }).catch(() => {});
// the voucher duplicate line first (a voucher the server already holds), then the real one
await page.fill(H + ' .bkvue-voucher', 'VC-DUP-9');
await page.waitForFunction((h) => /มีอยู่แล้ว/.test(document.querySelector(h + ' .bkvue-voucher-dup')?.textContent || ''), H, { timeout: 4000 }).catch(() => {});
const dupLine = (await page.textContent(H + ' .bkvue-voucher-dup')).replace(/\s+/g, ' ').trim();
ok(dupLine === `⚠เลข Voucher นี้มีอยู่แล้ว: John Old · ${setup.date} · ${setup.routeName} — ตรวจว่าไม่ใช่การลงซ้ำ`, 'voucher duplicate line from GET /v1/bookings?voucher_ref= (legacy\'s words): ' + dupLine);
await page.fill(H + ' .bkvue-voucher', T.voucher);
await page.waitForTimeout(600);
ok(!(await page.textContent(H + ' .bkvue-voucher-dup')).trim(), 'a voucher nobody holds: no line');
await page.click(H + ' #bkv2-route-input-0');
await page.fill(H + ' #bkv2-route-input-0', setup.routeName);
const routeItem = H + ` #bkv2-route-dd-0 .bkv2-nb-dd-item[data-label="${setup.routeName.replace(/"/g, '\\"')}"]`;
await page.waitForSelector(routeItem, { timeout: 4000 }).catch(() => {});
await page.dispatchEvent(routeItem, 'mousedown');
await page.fill(H + ' .bkvue-trip-date', setup.date);
await page.dispatchEvent(H + ' .bkvue-trip-date', 'change');
for (const [k, n] of [['ad_fr', 2], ['chd_fr', 1], ['ad_th', 1], ['foc_fr', 1]]) for (let i = 0; i < n; i++) await page.click(`${H} button.bkvue-pax-up.bkvue-pax-${k}`);
// pickup
await page.click(H + ' #bkv2-area-input-pickup');
await page.fill(H + ' #bkv2-area-input-pickup', setup.area.name);
await page.waitForSelector(`${H} #bkv2-area-dd-pickup .bkv2-nb-dd-item[data-id="${setup.area.id}"]`, { timeout: 4000 }).catch(() => {});
await page.dispatchEvent(`${H} #bkv2-area-dd-pickup .bkv2-nb-dd-item[data-id="${setup.area.id}"]`, 'mousedown');
await page.waitForSelector(H + ' #bkv2-hotel-input', { timeout: 4000 }).catch(() => {});
await page.fill(H + ' #bkv2-hotel-input', T.hotel);
await page.fill(H + ' .bkvue-room', T.room);
await page.waitForFunction((h) => document.querySelector(h + ' .bkvue-pktime-0')?.value === '07:30-07:45', H, { timeout: 4000 }).catch(() => {});
ok(await page.inputValue(H + ' .bkvue-pktime-0') === '07:30-07:45' && /AUTO/.test(await page.textContent(H + ' .bkvue-pktime')), 'the trip\'s pickup time is the server\'s (GET /v1/pickup-time) · AUTO');
await page.fill(H + ' .bkvue-pktime-0', T.time);
await page.dispatchEvent(H + ' .bkvue-pktime-0', 'change');
ok(/EDITED/.test(await page.textContent(H + ' .bkvue-pktime')) && await page.isVisible(H + ' .bkvue-pktime-reset'), 'typed over: EDITED, with Reset to auto');
await page.click(H + ' .bkvue-dropsame');
await page.click(H + ' #bkv2-area-input-dropoff');
await page.fill(H + ' #bkv2-area-input-dropoff', setup.drop.name);
await page.waitForSelector(`${H} #bkv2-area-dd-dropoff .bkv2-nb-dd-item[data-id="${setup.drop.id}"]`, { timeout: 4000 }).catch(() => {});
await page.dispatchEvent(`${H} #bkv2-area-dd-dropoff .bkv2-nb-dd-item[data-id="${setup.drop.id}"]`, 'mousedown');
await page.fill(H + ' .bkvue-droploc', T.dropLoc);
// guests
await page.fill(H + ' .bkvue-lead', T.lead);
const pickNat = async (cls, code) => {
  await page.click(`${H} .${cls}`); await page.fill(`${H} .${cls}`, code);
  const item = `${H} .bkv2-nb-dd.open .bkv2-nb-dd-item[data-code="${code}"]`;
  await page.waitForSelector(item, { timeout: 3000 }).catch(() => {}); await page.dispatchEvent(item, 'mousedown');
};
await pickNat('bkvue-nat-lead', 'DE');
await page.fill(H + ' .bkvue-phone', T.phone);
await page.fill(H + ' .bkvue-email', T.email);
const rows = await page.$$eval(H + ' .bkvue-paxrow', (r) => r.length);
ok(rows === 4, 'guest rows auto-sized to the heads after the lead (2 AD + 1 CHD + 1 AD TH + 1 FOC − lead = 4): ' + rows);
ok((await page.textContent(H + ' .bkvue-paxtype-3')).trim() === 'FOC', 'the last row is the FOC seat');
await page.fill(H + ' .bkvue-paxname-0', T.p0); await pickNat('bkvue-nat-p0', 'DE');
await page.fill(H + ' .bkvue-paxname-2', T.p2); await pickNat('bkvue-nat-p2', 'DE');
// really-Thai row
await page.click(H + ' .bkvue-nat-open');
await page.click(H + ' .bkvue-nat-up.bkvue-nat-ad');
await page.check(H + ' .bkvue-guide-english');
await page.fill(H + ' .bkvue-notes', T.notes);
await page.fill(H + ' .bkvue-createdby', T.createdBy);
// dietary
await page.check(H + ' .bkvue-diet-veg'); await page.fill(H + ' .bkvue-dietn-veg', '2');
await page.check(H + ' .bkvue-diet-halal');
await page.check(H + ' .bkvue-luggage'); await page.fill(H + ' .bkvue-luggagen', '3');
await page.fill(H + ' .bkvue-allerg-name', 'Peanut'); await page.fill(H + ' .bkvue-allerg-qty', '2'); await page.click(H + ' .bkvue-allerg-add');
await page.fill(H + ' .bkvue-mealnote', T.mealNote);
// cash on tour
await page.check(H + ' .bkvue-cot');
await page.fill(H + ' .bkvue-cot-amt', String(T.cotAmt));
await page.selectOption(H + ' .bkvue-cot-cur', 'USD');
await page.check(H + ' .bkvue-cot-separate');
await page.fill(H + ' .bkvue-cot-note', T.cotNote);
// FOC: Submit held until the type is picked
ok(await page.isVisible(H + ' .bkvue-foc') && /1 FOC pax/.test(await page.textContent(H + ' .bkvue-foc')), 'FOC Approval Required card for 1 FOC pax');
ok(await page.isDisabled(H + ' .bkvue-confirm') && /Submit · FOC review/.test(await page.textContent(H + ' .bkvue-confirm')), 'Submit · FOC review is off until the FOC type is picked');
await page.selectOption(H + ' .bkvue-foctype', 'guide');
await page.fill(H + ' .bkvue-focreason', T.focReason);
ok(!(await page.isDisabled(H + ' .bkvue-confirm')), 'FOC type picked: Submit · FOC review is on');
// adjustments
await page.click(H + ' .bkvue-adj-disc');
await page.click(H + ' .bkvue-adj-0 .bkvue-adj-mode-percent');
await page.fill(H + ' .bkvue-adj-0 .bkvue-adj-value', '10'); await page.dispatchEvent(H + ' .bkvue-adj-0 .bkvue-adj-value', 'change');
await page.click(H + ' .bkvue-adj-extra');
await page.fill(H + ' .bkvue-adj-1 .bkvue-adj-value', '300'); await page.dispatchEvent(H + ' .bkvue-adj-1 .bkvue-adj-value', 'change');
// documents
await page.setInputFiles(H + ' .bkvue-attach-input', { name: 'voucher.pdf', mimeType: 'application/pdf', buffer: Buffer.from(PDF) });
await page.waitForSelector(H + ' .bkvue-attach-tile', { timeout: 5000 }).catch(() => {});
ok(/voucher\.pdf/.test(await page.textContent(H + ' .bkvue-attach')), 'the document is listed once the server answered');
const vueUpload = await page.evaluate(() => window.__uploads.find((u) => u.side === 'vue')?.body);
ok(!!vueUpload && JSON.stringify(vueUpload) === JSON.stringify(legacyUpload), 'POST /v1/attachments body = legacy\'s ({filename, mime, data_b64})');
await page.fill(H + ' .bkvue-allerg-name', 'Shellfish');   // left typed: goes with the save
await page.click(H + ' .bkvue-notes');
await page.waitForFunction((h) => /QUOTE TOTAL ฿3,800/.test(document.querySelector(h + ' .rv-card')?.innerText.replace(/\s+/g, ' ') || ''), H, { timeout: 6000 }).catch(() => {});
await page.waitForTimeout(500);
const V = await reviewText(H);
ok(V === L, 'the review panel reads as legacy\'s: ' + V + (V === L ? '' : '\n        legacy: ' + L));
const vueNatMix = (await page.textContent(H + ' .bkvue-natmix').catch(() => '')).trim();
ok(!!legacyNatMix && vueNatMix === legacyNatMix, 'the trip\'s nat_mix line is the server\'s, as legacy shows it: ' + vueNatMix + (vueNatMix === legacyNatMix ? '' : ' / legacy: ' + legacyNatMix));
const vueQuote = await page.evaluate(() => window.__quotes.filter((q) => q.side === 'vue').slice(-1)[0]?.body);
ok(!!vueQuote && JSON.stringify(vueQuote) === JSON.stringify(legacyQuote), 'POST /v1/quote body = legacy\'s (guests, adjustments): ' + JSON.stringify(vueQuote) + (JSON.stringify(vueQuote) === JSON.stringify(legacyQuote) ? '' : '\n        legacy: ' + JSON.stringify(legacyQuote)));

console.log('[c · Save Draft sends legacy\'s body]');
const canon = (v) => Array.isArray(v) ? v.map(canon) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, canon(v[k])])) : v;
const strip = (b) => { const o = { ...b }; delete o.external_id; delete o.code; return canon(o); };
await page.evaluate(() => { window.__plan = [{ refuse: { status: 500, code: 'test_stop', message: 'test stop' } }]; });
dialogs.length = 0;
await page.click(H + ' .bkvue-draft');
await page.waitForFunction(() => window.__writes.some((w) => w.side === 'vue'), null, { timeout: 6000 }).catch(() => {});
await page.waitForTimeout(300);
const vueWrite = await page.evaluate(() => window.__writes.filter((w) => w.side === 'vue').slice(-1)[0]);
const same = vueWrite && legacyWrite && JSON.stringify(strip(vueWrite.body)) === JSON.stringify(strip(legacyWrite.body));
ok(!!same, 'POST /v1/bookings body = legacy\'s for the same booking (code aside)' + (same ? '' : '\n        vue:    ' + JSON.stringify(strip(vueWrite?.body || {})) + '\n        legacy: ' + JSON.stringify(strip(legacyWrite?.body || {}))));
const b = vueWrite?.body || {};
ok(b.focType === 'guide' && b.focReason === 'ไกด์ / Tour Leader · Mr. Lee' && b.trips?.[0]?.pickup_text === T.time && b.trips?.[0]?.pickupTime === '08:10'
  && b.dropoffAreaId === setup.drop.id && b.attachments?.[0]?.id === 'att-voucher.pdf' && b.allergy_list?.some((a) => a.name === 'Shellfish'), 'spot checks: FOC type + reason, typed pickup time (08:10 + its text), drop-off, document, the allergy left typed');
const checks = await page.evaluate(() => window.__checks.filter((c) => c.side === 'vue'));
ok(checks.length === 1 && checks[0].body.programme_anyway === true && checks[0].body.leadPax === T.lead, 'asked POST /v1/bookings/check first, with the save\'s body (+ the *_anyway flags, as ops/91)');

console.log('[d · the duplicate question: No sends nothing]');
await page.evaluate((s) => { window.__checkPlan = [{ warnings: [{ code: 'possible_duplicate', duplicates: [{ booking_id: 'srv-old', code: 'BK-OLD', voucher_ref: 'VC-6B-01', lead_pax: 'Anna Schmidt', service_date: s.date, route_id: s.routeId, reasons: ['same voucher'] }] }] }]; window.__writes = []; }, setup);
dialogs.length = 0; answerConfirm = false;
await page.click(H + ' .bkvue-confirm');
await page.waitForTimeout(800);
answerConfirm = true;
ok(dialogs.some((x) => x === `confirm: ⚠ พบ booking ที่อาจซ้ำ 1 รายการ:\n\n• VC-6B-01 · Anna Schmidt · ${setup.date} · ${setup.routeName}\n   (same voucher)\n\nบันทึกเป็น booking ใหม่ต่อไปหรือไม่?`), 'legacy\'s duplicate question from the server\'s list: ' + dialogs.map((x) => x.slice(0, 60).replace(/\n/g, ' ')).join(' / '));
ok(await page.evaluate(() => window.__writes.length === 0) && await page.isVisible(H + ' .bkvue-form'), 'answered No: nothing sent, the form stays');

console.log('[e · the smaller bits]');
await page.click(H + ' .bkvue-pktime-reset');
await page.waitForTimeout(200);
ok(await page.inputValue(H + ' .bkvue-pktime-0') === '07:30-07:45' && /AUTO/.test(await page.textContent(H + ' .bkvue-pktime')), 'Reset to auto: the server\'s time again');
await page.fill(H + ' .bkvue-nat-p1', 'Wakandan');
await page.waitForSelector(H + ' .bkv2-nb-dd.open .bkv2-nat-addnew', { timeout: 3000 }).catch(() => {});
await page.dispatchEvent(H + ' .bkv2-nb-dd.open .bkv2-nat-addnew', 'mousedown');
await page.waitForTimeout(400);
ok((await page.evaluate(() => window.__natAdds)).some((x) => x.name === 'Wakandan') && /Wakandan · XQ/.test(await page.inputValue(H + ' .bkvue-nat-p1')), '"+ Add" a nationality: POST /v1/nationalities, the row picks the server\'s answer');
if (setup.nt && !(await page.isDisabled(H + ' .bkvue-zone-NoTransfer').catch(() => true))) {
  await page.click(H + ' .bkvue-zone-NoTransfer');
  await page.waitForSelector(H + ' .bkvue-pk-auto', { timeout: 4000 }).catch(() => {});
  ok(new RegExp(setup.nt.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(await page.textContent(H + ' .bkvue-pk-auto').catch(() => '')), 'No-Transfer: the server\'s pier area (GET /v1/pickup-areas/no-transfer) · AUTO');
} else console.log('  · No-Transfer not priced for this agent: skipped');

const real = errors.filter((e) => /^pageerror:|\[laVue\]/.test(e));
ok(real.length === 0, 'no page or Vue errors' + (real.length ? ': ' + real.slice(0, 3).join(' / ') : ''));
await close();
console.log(fails ? '\n✖ ' + fails + ' failed' : '\n✓ ผ่านทุกข้อ');
process.exit(fails ? 1 : 0);
