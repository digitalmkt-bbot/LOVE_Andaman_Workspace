// t_vue6e · the Vue booking form's charter trips, manual price and house accounts (§vue6e) against legacy's form, on the SAME fake server
//   npm run build:vue && node test/ui/t_vue6e.mjs
// The seed agent's rate type gets a charter rate for one boat type on its route; Boat Operation has two boats on the route that day
// (GET /operations/deployments, legacy TRIPS): B1 (that type) and B2 (a type with no charter rate). POST /v1/quote prices a charter at
// 30,000 by rate, at the agreed price when FLEXIBLE, answers no_charter_price for B2 by rate and charter_displaces_seats when B2 is taken.
// [a/b] The same charter booking is typed into legacy's form (its draft and its own functions) and into the Vue form (through the screen):
//   Charter, boat B1, 8 adults, FLEXIBLE 45,000 with a note. Compared: the boat picker's options, the cap line, the review panel, the
//   POST /v1/quote body and the POST /v1/bookings body.
// [c] Vue only: B2 shows legacy's charter confirmation with the server's figures; "Confirm anyway" sends displace_anyway; RATE on B2 shows
//   the red "no charter rate" box, a price typed there goes FLEXIBLE.
// [d] A walk-in booking at a manual total, sold by a salesperson: legacy vs Vue (Pricing switch, Total, Sold by; quote and create bodies).
// [e] Edit: a server booking with a charter trip opens in the Vue form (no longer legacy's); FLEXIBLE at an agreed price sends the same
//   request as legacy's.
import fs from 'node:fs';
import path from 'node:path';
import { open, goView, ROOT } from './_harness.mjs';

if (!fs.existsSync(path.join(ROOT, 'js/vue/booking-vue.js'))) { console.log('✖ js/vue/booking-vue.js missing · run npm run build:vue first'); process.exit(1); }

const { page, errors, close } = await open({ width: 1900, height: 1500 });
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✖ ') + m); if (!c) fails++; };
const dialogs = [];
page.on('dialog', (d) => { dialogs.push(d.type() + ': ' + d.message()); void d.accept(); });

const setup = await page.evaluate(() => {
  document.getElementById('la-login')?.remove();
  const O = window.laOps;
  const land = (id) => (typeof laIsLandRoute === 'function' ? !!laIsLandRoute(id) : false);
  const mkts = (typeof SB_MARKETS !== 'undefined' ? SB_MARKETS : []);
  const priced = (rt, prog) => (rt.routes || []).find((rid) => { const sr = rt.seatRates?.[rid]?.PK; const ro = ROUTES.find((x) => x.id === rid);
    return ro && !land(rid) && sr && (+sr['adult-fr'] || 0) > 0 && (!prog.length || prog.includes(rid)); });
  let pick = null;
  for (const a of SB_AGENTS || []) {
    if (!a || a.active === false || !a.rateTypeId || /^(WALKIN|STAFF|COMPANY)$/.test(a.code || '')) continue;
    const rt = (SB_RATE_TYPES || []).find((r) => r.id === a.rateTypeId);
    const r = rt && priced(rt, (a.programPeriods || []).map((p) => p.routeId));
    if (r) { pick = { a, rt, r }; break; }
  }
  if (!pick) return { error: 'no seed agent with a priced marine route' };
  const WK = (SB_AGENTS || []).find((a) => a.id === 'a_walkin' || a.code === 'WALKIN');
  const WRT = WK && (SB_RATE_TYPES || []).find((r) => r.id === WK.rateTypeId);
  const WRID = WRT && priced(WRT, (WK.programPeriods || []).map((p) => p.routeId));
  if (!WK || !WRID) return { error: 'no walk-in agent with a priced marine route in the seed' };
  const SALE = (SB_SALES || []).find((s) => s && s.active !== false);
  if (!SALE) return { error: 'no salesperson in the seed' };
  const { a: ag, rt: RT, r: RID } = pick;
  const route = ROUTES.find((x) => x.id === RID);
  const boats = (BOATS || []).filter((b) => b && b.id && +b.cap > 8);
  if (boats.length < 2) return { error: 'two boats needed in the seed' };
  const B1 = boats[0], B2 = boats[1];
  B2.type = 'testcat';                                      // a type the rate type has no charter rate for
  const T1 = String(B1.type || '').toLowerCase();
  RT.charterRates = RT.charterRates || {};
  RT.charterRates[RID] = { [T1]: { starterPrice: 30000, starterIncludes: 10, extraPerPax: 500 } };
  const areas = (SB_PICKUP_AREAS || []).filter((x) => x && x.id);
  const AREA = areas.find((x) => x.zone === 'PK');
  if (!AREA) return { error: 'no PK pickup area in the seed' };
  const now = new Date();
  const day = (plus) => { const d = new Date(now); d.setDate(d.getDate() + plus); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const D = day(7);
  // Boat Operation: the two boats on the route that day (legacy reads TRIPS, Vue GET /operations/deployments)
  TRIPS[D] = TRIPS[D] || {};
  TRIPS[D][B1.id] = { route: RID, type: 'normal', booked: 0 };
  TRIPS[D][B2.id] = { route: RID, type: 'normal', booked: 0 };
  window.LA_ME = { name: 'Test Desk', username: 'test' };
  window.__side = 'legacy';
  window.__quotes = []; window.__writes = []; window.__fails = []; window.__toasts = [];
  const lic = (b) => +b.licensePax || +b.cap || 0;
  const SRV = {
    id: 'srv-6e', external_id: 'BK-T6E01', code: 'BK-T6E01', version: 5, status: 'confirmed', schema_ver: 2, agent_id: ag.id, rate_type_ref: ag.rateTypeId,
    price_mode: 'rate', manual_total: null, staff_purpose: 'welfare', sold_by: null, staff_id: null, company_purpose: null, note: '',
    voucher_ref: 'VC-6E-01', booking_date: day(-2), created_by: 'mai', confirmed_by: 'Mai K', created_at: new Date(now.getTime() - 2 * 864e5).toISOString(),
    lead_pax: 'Anna Schmidt', lead_nationality: 'DE', lead_type: 'AD', lead_foc: false, lead_phone: '+49 151 000', lead_email: 'anna@example.com',
    pickup_area_id: AREA.id, pickup_area: AREA.name, pickup_zone: AREA.zone, pickup_self: false, hotel_name: 'Zqx Test Lodge 77', room_number: 'A-205',
    dropoff_same: true, dropoff_area_id: AREA.id, dropoff_area: AREA.name, dropoff_hotel_name: 'Zqx Test Lodge 77', large_luggage: 0, notes: 'Charter family',
    guide_english: true, guide_russian: false, guide_chinese: false, guide_other_lang: '',
    special_meals_veg: 0, special_meals_vegan: 0, special_meals_halal: 0, special_meals_allergies: '', allergy_list: [],
    cash_on_tour_amount: null, cash_on_tour_currency: null, cash_on_tour_handling: null, cash_on_tour_note: null,
    payment_method: ag.payType === 'invoice' ? 'credit' : 'prepaid', payment_net_days: ag.creditDays || 0, payment_source: 'contract', payment_contract_version: ag.contractVersion || '',
    foc_type: null, foc_reason: null, total: 30000, price_seat: 30000, owed: 30000,
    trips: [{ id: 't6e1', route_id: RID, service_date: D, booking_mode: 'charter', charter_boat_id: B1.id, pax: { ad_fr: 8 }, zone: 'PK', pickup_text: '07:30-07:45', pickup_time: '07:30', pickup_time_end: '07:45',
      pickup_at_pier: false, thai_passengers: null, ovn: null, ovn_leg: false, ovn_charge: 0, charter_price_mode: 'rate', charter_price_manual: 0, charter_price_note: '', subtotal: 30000, lock_draws: {} }],
    passengers: [], adjustments: [], attachments: [], upgrades: [], approvals: [], fee_items: [], reschedules: [], partial_cancels: [], addon_summary: [], add_ons: [], alt_pickups: [],
  };
  window.__db = { 'srv-6e': SRV };
  const byId = (id) => Object.values(window.__db).find((c) => c.id === id || c.external_id === id);
  const mkt = (id) => (mkts.find((m) => m.id === id) || {}).name || id || '';
  const lists = {
    agents: (SB_AGENTS || []).map((a) => ({ id: a.id, code: a.code, name: a.name, active: a.active !== false, house: /^(WALKIN|STAFF|COMPANY)$/.test(a.code || ''),
      market_id: a.market || null, rate_type_id: a.rateTypeId || null, pay_type: a.payType || null, credit_days: a.creditDays ?? null, credit_limit: a.creditLimit ?? null,
      credit_balance: a.creditBalance != null ? { available: a.creditBalance } : null,
      contract_version: a.contractVersion || null, program_route_ids: (a.programPeriods || []).map((p) => p.routeId) })),
    markets: mkts.map((m) => ({ id: m.id, name: m.name })),
    routes: (ROUTES || []).map((r) => ({ id: r.id, name: r.name, color: r.color || null, pier: r.pier || null, times: r.times || [], kind: land(r.id) ? 'land' : 'marine' })),
    nationalities: (BKV2_NATIONALITIES || []).map((n) => ({ code: n.code, name: n.name, custom: false })),
  };
  const areaRow = (x) => ({ id: x.id, name: x.name, zone: x.zone, region: x.region || null, time_group: x.timeGroup || null, active: true, uses: 0 });
  const rtOut = (t) => ({ id: t.id, code: t.code, name: t.name, valid_from: t.validFrom || null, valid_to: t.validTo || null,
    routes: (t.routes || []).map((rid) => ({ route_id: rid, longtail_bundle: null,
      charter: Object.fromEntries(Object.entries(t.charterRates?.[rid] || {}).map(([bt, c]) => [bt, { starter_price: c.starterPrice ?? null, starter_includes: c.starterIncludes ?? null, extra_per_pax: c.extraPerPax ?? null }])),
      zones: Object.fromEntries(Object.entries(t.seatRates?.[rid] || {}).map(([z, g]) =>
        [z, { net: { ad_fr: +g['adult-fr'] || 0, chd_fr: +g['child-fr'] || 0, ad_th: +g['adult-thai'] || 0, chd_th: +g['child-thai'] || 0 } }])) })) });
  const DAYS = [D];
  const dayRow = (rid, date) => ({ route_id: rid, service_date: date, open: true, booked_pax: 0, locked_pax: 0, available_seats: rid === RID ? (+B1.cap + +B2.cap) : 40, unplaced_pax: 0,
    deployments: rid === RID ? [B1, B2].map((b) => ({ boat_id: b.id, capacity: +b.cap, license_pax: lic(b), chartered: false, trip_type: 'normal' })) : [] });
  const answer = (p, q) => {
    let m;
    if (p === '/v1/agents') return { agents: lists.agents };
    if (p === '/v1/markets') return { markets: lists.markets };
    if (p === '/v1/routes') return { routes: lists.routes };
    if (p === '/v1/nationalities') return { nationalities: lists.nationalities };
    if (p === '/v1/agents/ranking') return { recent: [], top: [] };
    if (p === '/v1/me') return { name: 'Test Desk', username: 'test' };
    if (p === '/v1/sales') return { sales: (SB_SALES || []).map((s) => ({ id: s.id, name: s.name, full_name: s.fullName || null, code: s.code || null, active: s.active !== false })) };
    if (p === '/v1/boats') return { boats: (BOATS || []).map((b) => ({ id: b.id, name: b.name, type: b.type || null, capacity: +b.cap || 0, license_pax: b.licensePax ?? null })) };
    if (p === '/operations/deployments') return { deployments: DAYS.filter((x) => x >= (q?.from || '') && x <= (q?.to || '')).flatMap((x) => [B1, B2].map((b) => ({
      boat_id: b.id, route_id: RID, service_date: x, trip_type: 'normal', capacity: +b.cap, charter: false,
      charter_booking_id: window.__ownCharter && b.id === B1.id ? 'srv-6e' : null, charter_taken_by: window.__ownCharter && b.id === B1.id ? 'srv-6e' : null, charter_agent: null, chartered: !!(window.__ownCharter && b.id === B1.id) })))
      .filter((r) => !q?.route_id || r.route_id === q.route_id) };
    if ((m = /^\/v1\/rate-types\/([^/]+)$/.exec(p))) { const t = (SB_RATE_TYPES || []).find((x) => x.id === decodeURIComponent(m[1])); return t ? rtOut(t) : undefined; }
    if (p === '/v1/availability') {
      const from = q?.from || q?.date, to = q?.to || q?.date;
      return { days: DAYS.filter((x) => x >= (from || '') && x <= (to || '')).flatMap((x) => [dayRow(RID, x), ...(WRID !== RID ? [dayRow(WRID, x)] : [])]) };
    }
    if (p === '/v1/pickup-areas') return { areas: areas.filter((x) => !q?.zone || x.zone === q.zone).map(areaRow) };
    if (p === '/v1/pickup-areas/no-transfer') return { route_id: q?.route_id || null, pier: null, area: null };
    if (p === '/v1/pickup-time') return { pickup_time: '07:30', pickup_time_end: '07:45', pickup_at_pier: false };
    if (p === '/v1/hotel-names') return q?.near !== undefined ? { names: [], near_match: null, canonical: q.near } : { names: [] };
    if (p === '/v1/bookings' && q?.voucher_ref) return { bookings: [] };
    if ((m = /^\/v1\/bookings\/([^/]+)\/history$/.exec(p))) return { history: [] };
    if ((m = /^\/v1\/bookings\/([^/]+)$/.exec(p))) { const b = byId(decodeURIComponent(m[1])); return b ? JSON.parse(JSON.stringify(b)) : undefined; }
    if (p === '/v1/bookings/calendar') return { days: [], stats: { pax: 0, bookings: 0, confirmed: 0, confirmed_pax: 0, unconfirmed: 0, unconfirmed_pax: 0, foc_waiting_bookings: 0, avg_per_day: 0, avg_per_week: 0, weeks_in_month: 5, busiest: null, quietest: null, revenue: 0, today: null }, route_avgs: [], matrix: null };
    return null;
  };
  window.LA_LEGACY_UNAVAILABLE = true;
  O.enabled = () => true; O.state.loaded = true;
  const g = O.get;
  O.get = (p, q) => { const a = answer(p, q); if (a === undefined) { const e = new Error('not found'); e.status = 404; return Promise.reject(e); }
    return a ? Promise.resolve(a) : (/^\/(v1|operations)\//.test(p) ? Promise.resolve({}) : g(p, q)); };
  const heads = (px) => Object.values(px || {}).reduce((s, n) => s + (+n || 0), 0);
  // a seat trip at the rate card's net prices (what legacy's own figure reads too)
  const seatPrice = (rtId, t) => { const sr = ((SB_RATE_TYPES || []).find((r) => r.id === rtId)?.seatRates?.[t.routeId] || {})[t.zone || 'PK'] || {};
    return (+t.pax.ad_fr || 0) * (+sr['adult-fr'] || 0) + (+t.pax.chd_fr || 0) * (+sr['child-fr'] || 0) + (+t.pax.ad_th || 0) * (+sr['adult-thai'] || 0) + (+t.pax.chd_th || 0) * (+sr['child-thai'] || 0); };
  const typeOf = (id) => String((BOATS.find((b) => b.id === id) || {}).type || '').toLowerCase();
  /* the server's quote (pricing.ts as far as this test needs): seats 1,000 a head; a charter 30,000 by rate on B1's type, the agreed price
     when FLEXIBLE, no_charter_price on a type with no rate; charter_displaces_seats when B2 is taken; a manual total is the total */
  const quote = (body) => {
    const warnings = [];
    const trips = (body.trips || []).map((t, i) => {
      if (t.bookingMode !== 'charter') return { subtotal: seatPrice(body.rateTypeRef, t), zone: t.zone || null };
      if (t.charterBoatId === B2.id) warnings.push({ code: 'charter_displaces_seats', trip: i, route_id: t.routeId, service_date: t.date, boat_ids: [B2.id], seats_sold: 12, available_after: 8, oversold_by: 4,
        message: 'Chartering ' + B2.id + ' on ' + t.routeId + ' ' + t.date + ' takes seats already sold (12 sold, 8 available after, oversold by 4). Saving needs displace_anyway' });
      if (t.charterPriceMode === 'manual' && +t.charterPriceManual > 0) return { subtotal: +t.charterPriceManual, zone: t.zone || null };
      if (typeOf(t.charterBoatId) === T1) return { subtotal: 30000, zone: t.zone || null };
      warnings.push({ code: 'no_charter_price', trip: i, message: 'trips[' + i + ']: no charter price for this boat on ' + t.routeId + ': ฿0' });
      return { subtotal: 0, zone: t.zone || null };
    });
    const seat = trips.reduce((s, t) => s + t.subtotal, 0);
    const manual = body.priceMode === 'manual';
    return { seat, add_on: 0, foc_discount: 0, discount: 0, extra: 0, total: manual ? +body.manualTotal || 0 : seat, price_mode: manual ? 'manual' : 'rate', trips, warnings, add_ons: [], add_on_offers: [], longtail: { routes: [], max_adults: 0, max_children: 0 } };
  };
  O.post = (p, body) => {
    if (p === '/v1/quote') { window.__quotes.push({ side: window.__side, body: JSON.parse(JSON.stringify(body)) }); return Promise.resolve(quote(body)); }
    if (p === '/v1/quote/lock-draws') return Promise.resolve({ trips: [] });
    if (p === '/v1/bookings/reserve-code') { window.__codes = (window.__codes || 0) + 1; return Promise.resolve({ code: 'BK-T6EN' + window.__codes }); }
    if (p === '/v1/bookings/check') return Promise.resolve({ warnings: [] });
    return Promise.resolve({});
  };
  O.call = (method, p, body) => (p === '/v1/bookings/check' ? O.post(p, body) : Promise.resolve({}));
  O.toast = (o) => { window.__toasts.push(o); };
  O.fail = (title, e) => { window.__fails.push(title + ' · ' + (e && e.message)); };
  O.bookingWrite = (method, p, bk, body) => {
    window.__writes.push({ side: window.__side, method, p, ifMatch: bk && bk.opsVersion, body: JSON.parse(JSON.stringify(body)) });
    return Promise.reject(Object.assign(new Error('test stop'), { status: 500, code: 'test_stop' }));
  };
  window.laOpsFetch = (url) => { const u = new URL(url, 'http://x'); const a = answer(u.pathname, Object.fromEntries(u.searchParams));
    return Promise.resolve({ ok: !!a, status: a ? 200 : 404, json: () => Promise.resolve(a || {}), text: () => Promise.resolve(JSON.stringify(a || {})) }); };
  if (O.availability && O.availability.ensure) { try { O.availability.ensure(D); } catch (_) { /* none */ } }
  return { agentId: ag.id, agentName: ag.name, label: '[' + mkt(ag.market) + '] ' + ag.code + ' · ' + ag.name, routeId: RID, routeName: route.name, date: D,
    b1: { id: B1.id, name: B1.name }, b2: { id: B2.id, name: B2.name }, area: { id: AREA.id, name: AREA.name },
    wk: { id: WK.id, name: WK.name, label: '[' + mkt(WK.market) + '] ' + WK.code + ' · ' + WK.name, routeId: WRID, routeName: ROUTES.find((x) => x.id === WRID).name }, sale: { id: SALE.id, name: SALE.name } };
});
if (setup.error) { console.log('✖ ' + setup.error); await close(); process.exit(1); }
console.log('  · agent ' + setup.label + ' · route ' + setup.routeName + ' · ' + setup.date + ' · boats ' + setup.b1.name + ' / ' + setup.b2.name + ' · walk-in route ' + setup.wk.routeName);

const T = { lead: 'Anna Schmidt', hotel: 'Zqx Test Lodge 77', note: 'repeat charter' };
const canon = (v) => Array.isArray(v) ? v.map(canon) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, canon(v[k])])) : v;
const J = (v) => JSON.stringify(canon(v));
const strip = (b) => { const o = { ...b }; delete o.external_id; delete o.code; return canon(o); };
const reviewText = (host) => page.evaluate((h) => { const c = document.querySelector(h + ' .bkv2-review-inner .rv-card'); return c ? c.innerText.replace(/\s+/g, ' ').trim() : ''; }, host);
const textOf = (host, sel) => page.evaluate(([h, s]) => { const e = document.querySelector(h + ' ' + s); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; }, [host, sel]);
const legacyOpts = () => page.evaluate(() => [...document.querySelectorAll('#view-booking select[onchange^="bookingV2SetTripCharterBoat"] option')].map((o) => o.textContent.trim() + (o.disabled ? ' [off]' : '')));
const legacyCap = () => page.evaluate(() => { const el = [...document.querySelectorAll('#view-booking .bkv2-nb-trip div')].find((x) => /^(CHARTER · |⚠ Over the boat licence|⚠ \d+ pax on )/.test(x.innerText.trim()) && x.style.borderRadius === '10px'); return el ? el.innerText.replace(/\s+/g, ' ').trim() : ''; });
const lastBody = (side, list = '__quotes') => page.evaluate(([s, l]) => window[l].filter((q) => q.side === s).slice(-1)[0], [side, list]);
const H = '#bkvue-host';
async function vuePickAgent(name, label) {
  await page.click(H + ' #bkv2-agent-input');
  await page.fill(H + ' #bkv2-agent-input', name.slice(0, 6));
  const item = H + ` #bkv2-agent-dd .bkv2-nb-dd-item[data-label="${label.replace(/"/g, '\\"')}"]`;
  await page.waitForSelector(item, { timeout: 4000 }).catch(() => {});
  await page.dispatchEvent(item, 'mousedown');
  await page.waitForSelector(H + ' #bkv2-route-input-0', { timeout: 5000 }).catch(() => {});
}
async function vueRoute(name, date) {
  await page.click(H + ' #bkv2-route-input-0');
  await page.fill(H + ' #bkv2-route-input-0', name);
  const item = H + ` #bkv2-route-dd-0 .bkv2-nb-dd-item[data-label="${name.replace(/"/g, '\\"')}"]`;
  await page.waitForSelector(item, { timeout: 4000 }).catch(() => {});
  await page.dispatchEvent(item, 'mousedown');
  await page.fill(H + ' .bkvue-trip-date', date);
  await page.dispatchEvent(H + ' .bkvue-trip-date', 'change');
}
async function vueGuest() {
  await page.click(H + ' #bkv2-area-input-pickup');
  await page.fill(H + ' #bkv2-area-input-pickup', setup.area.name);
  await page.waitForSelector(`${H} #bkv2-area-dd-pickup .bkv2-nb-dd-item[data-id="${setup.area.id}"]`, { timeout: 4000 }).catch(() => {});
  await page.dispatchEvent(`${H} #bkv2-area-dd-pickup .bkv2-nb-dd-item[data-id="${setup.area.id}"]`, 'mousedown');
  await page.waitForSelector(H + ' #bkv2-hotel-input', { timeout: 4000 }).catch(() => {});
  await page.fill(H + ' #bkv2-hotel-input', T.hotel);
  await page.fill(H + ' .bkvue-lead', T.lead);
  await page.click(H + ' .bkvue-nat-lead'); await page.fill(H + ' .bkvue-nat-lead', 'DE');
  await page.waitForSelector(`${H} .bkv2-nb-dd.open .bkv2-nb-dd-item[data-code="DE"]`, { timeout: 3000 }).catch(() => {});
  await page.dispatchEvent(`${H} .bkv2-nb-dd.open .bkv2-nb-dd-item[data-code="DE"]`, 'mousedown');
  await page.check(H + ' .bkvue-guide-english');
}
const quiet = async () => { await page.evaluate(() => { document.activeElement && document.activeElement.blur && document.activeElement.blur(); }); await page.waitForTimeout(600); };

console.log('[a · legacy\'s form: a charter at an agreed price]');
await goView(page, 'booking', 500);
await page.evaluate(({ s, T }) => {
  bookingV2NewBooking();
  const d = _bkV2.newBooking;
  const a = SB_AGENTS.find((x) => x.id === s.agentId);
  d.agentId = a.id; bookingV2ApplyAgentRules(a);
  Object.assign(d, { voucherRef: 'VC-6E-NEW', leadPax: T.lead, leadNationality: 'DE', notes: 'charter test' });
  d.guides.english = true;
  const t = d.trips[0];
  t.routeId = s.routeId; t.date = s.date; t.zone = 'PK'; t.pax.ad_fr = 8;
  bookingV2SetTripBookingMode(0, 'charter');
  bookingV2SetPickupArea(s.area.id);
  d.hotelName = T.hotel;
  bookingV2SyncPassengers();
  bookingV2Render();
}, { s: setup, T });
await page.waitForTimeout(700);
const LO = await legacyOpts();
await page.evaluate(({ s }) => { bookingV2SetTripCharterBoat(0, s.b1.id); bookingV2Render(); }, { s: setup });
await page.waitForFunction(() => window.__quotes.some((q) => q.side === 'legacy' && (q.body.trips || []).some((t) => t.charterBoatId)), null, { timeout: 8000 }).catch(() => {});
await page.waitForTimeout(500);
await page.evaluate(({ T }) => { bookingV2SetTripCharterPriceMode(0, 'manual'); bookingV2SetTripCharterManual(0, 45000); bookingV2SetTripCharterNote(0, T.note); bookingV2Render(); }, { T });
await page.waitForTimeout(1200);
await page.evaluate(() => { document.activeElement && document.activeElement.blur && document.activeElement.blur(); bookingV2Render(); });
await page.waitForTimeout(500);
const L = await reviewText('#view-booking');
const LC = await legacyCap();
const legacyQuote = (await lastBody('legacy'))?.body;
ok(/QUOTE TOTAL ฿45,000/.test(L) && /CHARTER · /.test(L), 'legacy shows the server\'s price for the agreed charter (45,000): ' + L);
dialogs.length = 0;
await page.evaluate(() => bookingV2SaveDraft());
await page.waitForFunction(() => window.__writes.some((w) => w.side === 'legacy'), null, { timeout: 8000 }).catch(() => {});
await page.waitForTimeout(400);
const legacyWrite = await lastBody('legacy', '__writes');
ok(!!legacyWrite, 'legacy Save Draft sent POST /v1/bookings · asked: ' + dialogs.map((x) => x.slice(0, 60).replace(/\n/g, ' ')).join(' / '));
await page.evaluate(() => { _bkV2.newBooking = null; _bkV2.editingId = null; bookingV2Render(); });

console.log('[b · the Vue form, filled through the screen]');
await page.evaluate(() => { window.__side = 'vue'; });
await goView(page, 'booking-vue', 600);
await page.click(H + ' .bkvue-newbtn');
await page.waitForSelector(H + ' .bkvue-form', { timeout: 5000 }).catch(() => {});
await vuePickAgent(setup.agentName, setup.label);
await page.fill(H + ' .bkvue-voucher', 'VC-6E-NEW');
await vueRoute(setup.routeName, setup.date);
await page.click(H + ' .bkvue-mode-charter');
await page.waitForSelector(H + ' .bkvue-charter-boat', { timeout: 5000 }).catch(() => {});
const VO = await page.$$eval(H + ' .bkvue-charter-boat option', (os) => os.map((o) => o.textContent.trim() + (o.disabled ? ' [off]' : '')));
ok(VO.length === 3 && JSON.stringify(VO) === JSON.stringify(LO), 'the boat picker lists the day\'s boats as legacy\'s (GET /operations/deployments, GET /v1/boats, the rate card\'s note): ' + VO.join(' | ') + (JSON.stringify(VO) === JSON.stringify(LO) ? '' : '\n        legacy: ' + LO.join(' | ')));
await page.selectOption(H + ' .bkvue-charter-boat', setup.b1.id);
for (let i = 0; i < 8; i++) await page.click(`${H} button.bkvue-pax-up.bkvue-pax-ad_fr`);
await vueGuest();
await page.fill(H + ' .bkvue-notes', 'charter test');
await page.waitForSelector(H + ' .bkvue-chpm-manual', { timeout: 6000 }).catch(() => {});
await page.waitForFunction((h) => /฿30,000/.test(document.querySelector(h + ' .bkvue-chprice')?.innerText || ''), H, { timeout: 5000 }).catch(() => {});
ok(/CHARTER PRICE RATE FLEXIBLE Total · 8 pax ฿30,000/.test(await textOf(H, '.bkvue-chprice')), 'RATE: the charter price card shows the server\'s total: ' + await textOf(H, '.bkvue-chprice'));
await page.click(H + ' .bkvue-chpm-manual');
await page.waitForSelector(H + ' .bkvue-chmanual', { timeout: 3000 }).catch(() => {});
ok(await page.inputValue(H + ' .bkvue-chmanual') === '30000', 'FLEXIBLE starts from the rate\'s total (the server\'s 30,000), as legacy');
await page.fill(H + ' .bkvue-chmanual', '45000'); await page.dispatchEvent(H + ' .bkvue-chmanual', 'change');
await page.fill(H + ' .bkvue-chnote', T.note);
await quiet();
await page.waitForFunction((h) => /QUOTE TOTAL ฿45,000/.test(document.querySelector(h + ' .rv-card')?.innerText.replace(/\s+/g, ' ') || ''), H, { timeout: 6000 }).catch(() => {});
await page.waitForTimeout(400);
const V = await reviewText(H);
ok(V === L, 'the review panel reads as legacy\'s (CHARTER · boat chip, its seats chip, the agreed price): ' + V + (V === L ? '' : '\n        legacy: ' + L));
const VC = await textOf(H, '.bkvue-chcap');
ok(VC === LC && /^CHARTER · /.test(VC), 'the cap line reads as legacy\'s (the boat\'s seats that day): ' + VC + (VC === LC ? '' : '\n        legacy: ' + LC));
const vueQuote = (await lastBody('vue'))?.body;
ok(!!vueQuote && JSON.stringify(vueQuote) === JSON.stringify(legacyQuote), 'POST /v1/quote body = legacy\'s, key for key: ' + JSON.stringify(vueQuote) + (JSON.stringify(vueQuote) === JSON.stringify(legacyQuote) ? '' : '\n        legacy: ' + JSON.stringify(legacyQuote)));
dialogs.length = 0;
await page.click(H + ' .bkvue-draft');
await page.waitForFunction(() => window.__writes.some((w) => w.side === 'vue'), null, { timeout: 6000 }).catch(() => {});
await page.waitForTimeout(300);
const vueWrite = await lastBody('vue', '__writes');
const same = !!vueWrite && !!legacyWrite && JSON.stringify(strip(vueWrite.body)) === JSON.stringify(strip(legacyWrite.body));
ok(same, 'POST /v1/bookings body = legacy\'s for the same booking (code aside)' + (same ? '' : '\n        vue:    ' + JSON.stringify(strip(vueWrite?.body || {})) + '\n        legacy: ' + JSON.stringify(strip(legacyWrite?.body || {}))));
ok(J(vueWrite?.body?.trips?.[0] ? { m: vueWrite.body.trips[0].bookingMode, b: vueWrite.body.trips[0].charterBoatId, pm: vueWrite.body.trips[0].charterPriceMode, p: vueWrite.body.trips[0].charterPriceManual, n: vueWrite.body.trips[0].charterPriceNote } : null)
  === J({ m: 'charter', b: setup.b1.id, pm: 'manual', p: 45000, n: T.note }), 'spot check: the trip goes as a charter of ' + setup.b1.name + ' at the agreed 45,000 with its note');

console.log('[c · Vue: B2 · the charter confirmation (the server\'s figures) and the red "no charter rate" box]');
await page.selectOption(H + ' .bkvue-charter-boat', setup.b2.id);
await page.waitForSelector(H + ' .bkvue-chconfirm', { timeout: 6000 }).catch(() => {});
const CF = await textOf(H, '.bkvue-chconfirm');
ok(/CHARTER CONFIRMATION REQUIRED/.test(CF) && /pool before 73 12 booked charter removes −65 .+ pool after 8 oversold by 4/i.test(CF), 'legacy\'s confirmation with the server\'s figures (12 sold, 8 after, oversold by 4; before = after + the boat\'s 65): ' + CF.slice(100, 400));
ok(/Confirm anyway · Notify dispatcher/.test(CF), 'oversold: "Confirm anyway · Notify dispatcher"');
await page.click(H + ' .bkvue-chconfirm-yes');
await page.waitForTimeout(200);
ok(!(await page.isVisible(H + ' .bkvue-chconfirm')), 'confirmed: the card closes');
await page.click(H + ' .bkvue-chpm-rate');
await page.waitForSelector(H + ' .bkvue-chnorate', { timeout: 6000 }).catch(() => {});
ok(/no charter rate for this boat type \(.+\) · this trip is priced ฿0/.test(await textOf(H, '.bkvue-chnorate')), 'RATE on a boat type with no charter rate: the red box (the server\'s no_charter_price): ' + await textOf(H, '.bkvue-chnorate'));
await page.fill(H + ' .bkvue-chforce', '20000'); await page.dispatchEvent(H + ' .bkvue-chforce', 'change');
await page.waitForSelector(H + ' .bkvue-chmanual', { timeout: 4000 }).catch(() => {});
ok(await page.inputValue(H + ' .bkvue-chmanual') === '20000', 'a price typed in the red box is the agreed price (FLEXIBLE), as legacy §chManualNoRate');
await quiet();
dialogs.length = 0;
await page.click(H + ' .bkvue-draft');
await page.waitForFunction(() => window.__writes.filter((w) => w.side === 'vue').length >= 2, null, { timeout: 6000 }).catch(() => {});
await page.waitForTimeout(300);
const w2 = await lastBody('vue', '__writes');
ok(w2?.body?.displace_anyway === true && w2?.body?.trips?.[0]?.charterBoatId === setup.b2.id && w2?.body?.trips?.[0]?.charterPriceManual === 20000,
  'the save sends displace_anyway (confirmed on screen) with B2 at 20,000: ' + JSON.stringify({ displace_anyway: w2?.body?.displace_anyway, trip: w2?.body?.trips?.[0] && { b: w2.body.trips[0].charterBoatId, p: w2.body.trips[0].charterPriceManual } }));
page.once('dialog', () => {});
await page.click(H + ' .bkvue-form .bkv2-nb-btn.ghost');
await page.waitForTimeout(300);

console.log('[d · a walk-in at a manual total, sold by a salesperson: legacy vs Vue]');
await page.evaluate(() => { window.__side = 'legacy'; });
await goView(page, 'booking', 500);
await page.evaluate(({ s, T }) => {
  bookingV2NewBooking();
  const d = _bkV2.newBooking;
  bookingV2SetBookingField('agentId', s.wk.id);
  Object.assign(d, { leadPax: T.lead, leadNationality: 'DE', notes: 'walk-in test' });
  d.guides.english = true;
  const t = d.trips[0];
  t.routeId = s.wk.routeId; t.date = s.date; t.zone = 'PK'; t.pax.ad_fr = 2;
  bookingV2SetPickupArea(s.area.id);
  d.hotelName = T.hotel;
  bookingV2SetBookingField('priceMode', 'manual');
  bookingV2SetBookingField('manualTotal', '4500');
  bookingV2SetBookingField('soldBy', s.sale.id);
  bookingV2SyncPassengers();
  bookingV2Render();
}, { s: setup, T });
await page.waitForTimeout(1200);
await page.evaluate(() => { document.activeElement && document.activeElement.blur && document.activeElement.blur(); bookingV2Render(); });
await page.waitForTimeout(400);
const WL = await reviewText('#view-booking');
const wkQuoteL = (await lastBody('legacy'))?.body;
await page.evaluate(() => bookingV2SaveDraft());
await page.waitForFunction(() => window.__writes.filter((w) => w.side === 'legacy').length >= 2, null, { timeout: 8000 }).catch(() => {});
await page.waitForTimeout(400);
const wkWriteL = await lastBody('legacy', '__writes');
ok(/QUOTE TOTAL ฿4,500/.test(WL) && wkWriteL?.body?.priceMode === 'manual', 'legacy: the manual total is the server\'s total (4,500) and the save is manual: ' + WL);
await page.evaluate(() => { _bkV2.newBooking = null; _bkV2.editingId = null; bookingV2Render(); window.__side = 'vue'; });
await goView(page, 'booking-vue', 500);
await page.click(H + ' .bkvue-newbtn');
await page.waitForSelector(H + ' .bkvue-form', { timeout: 5000 }).catch(() => {});
await vuePickAgent(setup.wk.name, setup.wk.label);
ok(await page.isVisible(H + ' .bkvue-pricing') && await page.isVisible(H + ' .bkvue-soldby'), 'a walk-in shows legacy\'s Sold by and the Pricing switch');
await vueRoute(setup.wk.routeName, setup.date);
for (let i = 0; i < 2; i++) await page.click(`${H} button.bkvue-pax-up.bkvue-pax-ad_fr`);
await vueGuest();
await page.fill(H + ' .bkvue-notes', 'walk-in test');
await page.click(H + ' .bkvue-pm-manual');
await page.waitForSelector(H + ' .bkvue-manualtotal', { timeout: 3000 }).catch(() => {});
await page.fill(H + ' .bkvue-manualtotal', '4500'); await page.dispatchEvent(H + ' .bkvue-manualtotal', 'change');
await page.waitForFunction(([h, id]) => !!document.querySelector(h + ` .bkvue-soldby option[value="${id}"]`), [H, setup.sale.id], { timeout: 4000 }).catch(() => {});
await page.selectOption(H + ' .bkvue-soldby', setup.sale.id);
await quiet();
await page.waitForFunction((h) => /QUOTE TOTAL ฿4,500/.test(document.querySelector(h + ' .rv-card')?.innerText.replace(/\s+/g, ' ') || ''), H, { timeout: 6000 }).catch(() => {});
await page.waitForTimeout(300);
const WV = await reviewText(H);
ok(WV === WL, 'the review panel reads as legacy\'s (the typed total is the server\'s total): ' + WV + (WV === WL ? '' : '\n        legacy: ' + WL));
ok(await page.evaluate((h) => /line-through/.test(document.querySelector(h + ' .bkvue-rv-trip div[title^="Rate-type reference"]')?.getAttribute('style') || ''), H), 'the trip\'s rate figure is struck through, as legacy\'s "Rate-type reference — Manual total used"');
const wkQuoteV = (await lastBody('vue'))?.body;
ok(JSON.stringify(wkQuoteV) === JSON.stringify(wkQuoteL), 'POST /v1/quote body = legacy\'s (priceMode manual, manualTotal): ' + JSON.stringify(wkQuoteV) + (JSON.stringify(wkQuoteV) === JSON.stringify(wkQuoteL) ? '' : '\n        legacy: ' + JSON.stringify(wkQuoteL)));
await page.click(H + ' .bkvue-draft');
await page.waitForFunction(() => window.__writes.filter((w) => w.side === 'vue').length >= 3, null, { timeout: 6000 }).catch(() => {});
await page.waitForTimeout(300);
const wkWriteV = await lastBody('vue', '__writes');
const sameW = !!wkWriteV && !!wkWriteL && JSON.stringify(strip(wkWriteV.body)) === JSON.stringify(strip(wkWriteL.body));
ok(sameW, 'POST /v1/bookings body = legacy\'s (priceMode, manualTotal, soldBy)' + (sameW ? '' : '\n        vue:    ' + JSON.stringify(strip(wkWriteV?.body || {})) + '\n        legacy: ' + JSON.stringify(strip(wkWriteL?.body || {}))));
ok(wkWriteV?.body?.priceMode === 'manual' && wkWriteV?.body?.manualTotal === 4500 && wkWriteV?.body?.soldBy === setup.sale.id, 'spot check: manual 4,500 sold by ' + setup.sale.name);
page.once('dialog', () => {});
await page.click(H + ' .bkvue-form .bkv2-nb-btn.ghost');
await page.waitForTimeout(300);

console.log('[e · Edit: a charter booking edits in Vue, and sends legacy\'s request]');
await page.evaluate(() => { window.__side = 'legacy'; window.__writes = []; window.__quotes = []; window.__ownCharter = true; TRIPS[Object.keys(TRIPS).find((k) => k === window.__db['srv-6e'].trips[0].service_date)][window.__db['srv-6e'].trips[0].charter_boat_id].charterBookingId = 'BK-T6E01'; });
await goView(page, 'booking', 500);
await page.evaluate(() => { window.laOps.bookings.upsert(JSON.parse(JSON.stringify(window.__db['srv-6e']))); bookingV2EditBooking('BK-T6E01'); });
await page.waitForFunction(() => window.__quotes.some((q) => q.side === 'legacy'), null, { timeout: 8000 }).catch(() => {});
await page.waitForTimeout(900);
await page.evaluate(() => { document.activeElement && document.activeElement.blur && document.activeElement.blur(); bookingV2Render(); });
await page.waitForTimeout(400);
const E0 = await reviewText('#view-booking');
await page.evaluate(() => { bookingV2SetTripCharterPriceMode(0, 'manual'); bookingV2SetTripCharterManual(0, 50000); bookingV2SetTripCharterNote(0, 'agreed by phone'); bookingV2Render(); });
await page.waitForTimeout(900);
dialogs.length = 0;
await page.evaluate(() => bookingV2SubmitBooking());
await page.waitForSelector('#nbdiff-ask [data-ask="yes"]', { timeout: 5000 }).catch(() => {});
await page.click('#nbdiff-ask [data-ask="yes"]').catch(() => {});
await page.waitForFunction(() => window.__writes.some((w) => w.side === 'legacy'), null, { timeout: 8000 }).catch(() => {});
await page.waitForTimeout(500);
const legacyEdit = await lastBody('legacy', '__writes');
ok(!!legacyEdit, 'legacy Update sent ' + (legacyEdit ? legacyEdit.method + ' ' + legacyEdit.p + ' ' + JSON.stringify(legacyEdit.body) : 'nothing'));
await page.evaluate(() => { _bkV2.newBooking = null; _bkV2.editingId = null; _bkV2.detailId = null; bookingV2Render(); window.__side = 'vue'; });
await goView(page, 'booking-vue', 300);
await page.evaluate(() => { window.laVue._test.openDetail(null); return window.laVue._test.openDetail('BK-T6E01'); });
await page.waitForFunction(() => !!document.querySelector('#bkvue-host .bkvc2-doc'), null, { timeout: 8000 }).catch(() => {});
await page.waitForTimeout(300);
ok((await page.textContent(H + ' .bkvue-edit')).trim() === 'Edit', 'a booking with a charter trip: Edit (no ↗) opens the Vue form');
await page.click(H + ' .bkvue-edit');
await page.waitForSelector(H + ' .bkvue-form', { timeout: 5000 }).catch(() => {});
await page.waitForFunction((h) => /QUOTE TOTAL/.test(document.querySelector(h + ' .rv-card')?.innerText || '') && !!document.querySelector(h + ' .bkvue-chpm-manual'), H, { timeout: 6000 }).catch(() => {});
await page.waitForTimeout(600);
const V0 = await reviewText(H);
ok(V0 === E0, 'the review panel of the untouched edit reads as legacy\'s: ' + V0 + (V0 === E0 ? '' : '\n        legacy: ' + E0));
ok(await page.evaluate((h) => document.querySelector(h + ' .bkvue-charter-boat')?.value, H) === setup.b1.id && /· current$/.test(await page.evaluate((h) => document.querySelector(h + ' .bkvue-charter-boat option:checked')?.textContent.trim() || '', H)),
  'the form shows the chartered boat, marked current (the booking\'s own charter is not ALREADY CHARTERED)');
await page.click(H + ' .bkvue-chpm-manual');
await page.waitForSelector(H + ' .bkvue-chmanual', { timeout: 3000 }).catch(() => {});
await page.fill(H + ' .bkvue-chmanual', '50000'); await page.dispatchEvent(H + ' .bkvue-chmanual', 'change');
await page.fill(H + ' .bkvue-chnote', 'agreed by phone');
await quiet();
dialogs.length = 0;
await page.click(H + ' .bkvue-confirm');
await page.waitForSelector(H + ' .bkvue-editask', { timeout: 4000 }).catch(() => {});
if (await page.isVisible(H + ' .bkvue-editask-yes')) await page.click(H + ' .bkvue-editask-yes');
await page.waitForFunction(() => window.__writes.some((w) => w.side === 'vue'), null, { timeout: 6000 }).catch(() => {});
await page.waitForTimeout(400);
const vueEdit = await lastBody('vue', '__writes');
const sameE = !!vueEdit && !!legacyEdit && vueEdit.method === legacyEdit.method && vueEdit.p === legacyEdit.p && vueEdit.ifMatch === legacyEdit.ifMatch && J(vueEdit.body) === J(legacyEdit.body);
ok(sameE, 'Update sends legacy\'s request (method, path, If-Match, body)' + (sameE ? ' · ' + vueEdit.method + ' ' + vueEdit.p + ' ' + JSON.stringify(vueEdit.body)
  : '\n        vue:    ' + JSON.stringify(vueEdit) + '\n        legacy: ' + JSON.stringify(legacyEdit)));

console.log('[f · Edit: an overnight booking edits in Vue, its OVN trips kept as saved]');
await page.evaluate(() => {
  const S = window.__db['srv-6e'], D = S.trips[0].service_date;
  const back = (() => { const d = new Date(D + 'T00:00:00'); d.setDate(d.getDate() + 2); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })();
  const base = { pickup_at_pier: false, thai_passengers: null, charter_price_mode: 'rate', charter_price_manual: 0, charter_price_note: '', lock_draws: {}, booking_mode: 'seat' };
  window.__db['srv-6e2'] = { ...JSON.parse(JSON.stringify(S)), id: 'srv-6e2', external_id: 'BK-T6E02', code: 'BK-T6E02', version: 7, voucher_ref: 'VC-6E-02', total: 3500,
    trips: [{ ...base, id: 't6e2o', route_id: S.trips[0].route_id, service_date: D, pax: { ad_fr: 2 }, zone: 'PK', pickup_text: '07:30-07:45', pickup_time: '07:30', pickup_time_end: '07:45', ovn: 'return', ovn_return_date: back, ovn_leg: false, ovn_charge: 1500, subtotal: 2000 },
      { ...base, id: 't6e2l', route_id: S.trips[0].route_id, service_date: back, pax: { ad_fr: 2 }, zone: 'NoTransfer', pickup_text: null, ovn: null, ovn_leg: true, ovn_of: 0, ovn_charge: 0, subtotal: 0 }] };
  window.__side = 'legacy'; window.__writes = []; window.__quotes = [];
});
await goView(page, 'booking', 500);
await page.evaluate(() => { window.laOps.bookings.upsert(JSON.parse(JSON.stringify(window.__db['srv-6e2']))); bookingV2EditBooking('BK-T6E02'); });
await page.waitForFunction(() => window.__quotes.some((q) => q.side === 'legacy'), null, { timeout: 8000 }).catch(() => {});
await page.waitForTimeout(900);
const ovnQuoteL = (await lastBody('legacy'))?.body;
await page.evaluate(() => { bookingV2BumpPax(0, 'ad_fr', 1); bookingV2Render(); });
await page.waitForTimeout(700);
dialogs.length = 0;
await page.evaluate(() => bookingV2SubmitBooking());
await page.waitForSelector('#nbdiff-ask [data-ask="yes"]', { timeout: 5000 }).catch(() => {});
await page.click('#nbdiff-ask [data-ask="yes"]').catch(() => {});
await page.waitForFunction(() => window.__writes.some((w) => w.side === 'legacy'), null, { timeout: 8000 }).catch(() => {});
await page.waitForTimeout(500);
const ovnEditL = await lastBody('legacy', '__writes');
ok(!!ovnEditL, 'legacy Update sent ' + (ovnEditL ? ovnEditL.method + ' ' + ovnEditL.p + ' ' + JSON.stringify(ovnEditL.body) : 'nothing') + ' · asked: ' + dialogs.map((x) => x.slice(0, 50).replace(/\n/g, ' ')).join(' / '));
await page.evaluate(() => { _bkV2.newBooking = null; _bkV2.editingId = null; _bkV2.detailId = null; bookingV2Render(); window.__side = 'vue'; window.__quotes = []; });
await goView(page, 'booking-vue', 300);
await page.evaluate(() => { window.laVue._test.openDetail(null); return window.laVue._test.openDetail('BK-T6E02'); });
await page.waitForFunction(() => !!document.querySelector('#bkvue-host .bkvc2-doc'), null, { timeout: 8000 }).catch(() => {});
await page.waitForTimeout(300);
ok((await page.textContent(H + ' .bkvue-edit')).trim() === 'Edit', 'an overnight booking: Edit (no ↗) opens the Vue form');
await page.click(H + ' .bkvue-edit');
await page.waitForSelector(H + ' .bkvue-form', { timeout: 5000 }).catch(() => {});
await page.waitForFunction(() => window.__quotes.some((q) => q.side === 'vue'), null, { timeout: 6000 }).catch(() => {});
await page.waitForTimeout(500);
const OV = await textOf(H, '.bkvue-ovn');
ok(/🌙 OVN · ขากลับค้างคืน/.test(OV) && /ค่าค้างคืน \(Extra\) ฿1,500/.test(OV) && await page.isVisible(H + ' .bkvue-ovnleg'), 'the outbound\'s OVN box and the return leg\'s tag, as saved: ' + OV);
ok(await page.evaluate((h) => [...document.querySelectorAll(h + ' .bkvue-trip-date')].every((x) => x.disabled), H) && !(await page.isVisible(H + ' .bkvue-trip-remove')), 'the OVN trips\' days are kept (no date change, no Remove: legacy\'s commit would move the return leg)');
const ovnQuoteV = (await lastBody('vue'))?.body;
ok(JSON.stringify(ovnQuoteV) === JSON.stringify(ovnQuoteL), 'POST /v1/quote body = legacy\'s for the overnight booking (ovn, return day, the leg\'s link, the charge): ' + JSON.stringify(ovnQuoteV) + (JSON.stringify(ovnQuoteV) === JSON.stringify(ovnQuoteL) ? '' : '\n        legacy: ' + JSON.stringify(ovnQuoteL)));
await page.click(`${H} .bkvue-trip:nth-of-type(1) button.bkvue-pax-up.bkvue-pax-ad_fr`).catch(async () => { await page.locator(`${H} button.bkvue-pax-up.bkvue-pax-ad_fr`).first().click(); });
await quiet();
await page.click(H + ' .bkvue-confirm');
await page.waitForSelector(H + ' .bkvue-editask', { timeout: 4000 }).catch(() => {});
if (await page.isVisible(H + ' .bkvue-editask-yes')) await page.click(H + ' .bkvue-editask-yes');
await page.waitForFunction(() => window.__writes.some((w) => w.side === 'vue' && /BK-T6E02|srv-6e2/.test(w.p)), null, { timeout: 6000 }).catch(() => {});
await page.waitForTimeout(400);
const ovnEditV = await lastBody('vue', '__writes');
const sameO = !!ovnEditV && !!ovnEditL && ovnEditV.method === ovnEditL.method && ovnEditV.p === ovnEditL.p && ovnEditV.ifMatch === ovnEditL.ifMatch && J(ovnEditV.body) === J(ovnEditL.body);
ok(sameO, 'Update sends legacy\'s request for the outbound\'s heads (the OVN fields left as saved)' + (sameO ? ' · ' + ovnEditV.method + ' ' + ovnEditV.p + ' ' + JSON.stringify(ovnEditV.body)
  : '\n        vue:    ' + JSON.stringify(ovnEditV) + '\n        legacy: ' + JSON.stringify(ovnEditL)));

console.log('[g · Documents: the thumbnail (filled by ops/38 with the token), Capture screen, ลบ deletes the file on the server]');
page.once('dialog', () => {});
await page.click(H + ' .bkvue-form .bkv2-nb-btn.ghost').catch(() => {});
await page.waitForTimeout(300);
await page.evaluate(() => {
  const O = window.laOps; window.__dels = [];
  const post = O.post;
  O.post = (p, body) => (p === '/v1/attachments' ? Promise.resolve({ id: 'att-6e', name: body.filename, filename: body.filename, mime: body.mime, size: 2048 }) : post(p, body));
  O.del = (p) => { window.__dels.push(p); return Promise.resolve(null); };
  const f = window.laOpsFetch;
  const png = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='), (c) => c.charCodeAt(0));
  window.laOpsFetch = (url, o) => (/\/v1\/attachments\/att-6e$/.test(String(url)) && !(o && o.method) ? Promise.resolve({ ok: true, status: 200, blob: () => Promise.resolve(new Blob([png], { type: 'image/png' })) }) : f(url, o));
});
if (!(await page.isVisible(H + ' .bkvue-form'))) { await page.click(H + ' .bkvue-newbtn').catch(() => {}); }
await page.waitForSelector(H + ' .bkvue-form', { timeout: 5000 }).catch(() => {});
if (!(await page.isVisible(H + ' .bkvue-attach'))) await vuePickAgent(setup.agentName, setup.label);
ok(await page.isVisible(H + ' .bkvue-attach-capture'), 'the Documents card has legacy\'s "🖥 Capture screen" button');
await page.setInputFiles(H + ' .bkvue-attach-input', { name: 'voucher.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64') });
await page.waitForSelector(H + ' .bkvue-attach-tile[data-att="att-6e"] img', { timeout: 6000 }).catch(() => {});
await page.waitForFunction((h) => /^blob:/.test(document.querySelector(h + ' .bkvue-attach-tile img')?.getAttribute('src') || ''), H, { timeout: 5000 }).catch(() => {});
const src = await page.evaluate((h) => document.querySelector(h + ' .bkvue-attach-tile img')?.getAttribute('src') || '', H);
ok(/^blob:/.test(src), 'the thumbnail shows the file (ops/38 fills data-la-attachment-id through laOpsFetch, the token never in a URL): ' + src.slice(0, 40));
dialogs.length = 0;
await page.click(H + ' .bkvue-attach-tile[data-att="att-6e"] .bkvue-attach-rm');
await page.waitForTimeout(400);
ok(dialogs.includes('confirm: ลบเอกสารนี้?') && JSON.stringify(await page.evaluate(() => window.__dels)) === JSON.stringify(['/v1/attachments/att-6e']) && !(await page.isVisible(H + ' .bkvue-attach-tile[data-att="att-6e"]')),
  'ลบ asks legacy\'s question, deletes the file on the server (DELETE /v1/attachments/{id}) and only then drops the tile');

const real = errors.filter((e) => /^pageerror:|\[laVue\]/.test(e));
ok(real.length === 0, 'no page or Vue errors' + (real.length ? ': ' + real.slice(0, 3).join(' / ') : ''));
await close();
console.log(fails ? '\n✖ ' + fails + ' failed' : '\n✓ ผ่านทุกข้อ');
process.exit(fails ? 1 : 0);
