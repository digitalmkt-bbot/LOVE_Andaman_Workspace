// t_vue6d · the Vue booking form's trip-level features (§vue6d) against legacy's form, on the SAME fake server
//   npm run build:vue && node test/ui/t_vue6d.mjs
// The seed agent's rate type gets a longtail (join 500/300, charter 3,000) and a private van (PK 2,500) on its route, as the server's
// POST /v1/quote answers them: add_on_offers, each ticked add-on's money (add_ons[]) and the longtail routes / heads. POST /v1/quote/lock-draws
// answers two seat-lock sources of the agent on the trip (3 + 2 seats) with the "locks free, none drawn" warning.
// [a/b] The same new booking is typed into legacy's form (its draft and its own functions) and into the Vue form (through the screen):
//   the longtail join (2 adults of 3) with a note, the longtail charter × 2 boats, the private van (the seat goes No-Transfer), and two split
//   pickups (one with its own drop-off). Compared: the Add-ons card's text, the seat-lock banner, the split-pickup summary, the review
//   panel, the POST /v1/quote body, the seat-lock question on Save Draft and the POST /v1/bookings body.
// [c] Vue only: "⚡ ใช้ lock ก่อน" takes the server's proposal; a source stepped down; the save asks legacy's "Draw N locked seat(s)"
//   question and sends the picks as the trip's lockDraws; the save without a draw asks the server's save_line.
// [d] Edit: a server booking with an add-on and a split pickup opens in the Vue form (no longer legacy's); the same change in legacy and
//   in Vue (the split pickup's place, the longtail charter ticked) sends the same request.
import fs from 'node:fs';
import path from 'node:path';
import { open, goView, ROOT } from './_harness.mjs';

if (!fs.existsSync(path.join(ROOT, 'js/vue/booking-vue.js'))) { console.log('✖ js/vue/booking-vue.js missing · run npm run build:vue first'); process.exit(1); }

const { page, errors, close } = await open({ width: 1900, height: 1500 });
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
  const { a: ag, rt: RT, r: RID } = pick;
  // the rate type as the server prices it: a longtail and a private van on the route (legacy's form reads the same in SB_RATE_TYPES)
  RT.addOns = RT.addOns || {};
  RT.addOns.longtail = { applies: [RID], byRoute: { [RID]: { join: { adult: 500, child: 300 }, charter: { price: 3000, capacity: 6 } } } };
  RT.addOns.privateTransfer = { [RID]: { PK: { van: 2500 } } };
  if (RT.routeBundles && RT.routeBundles[RID]) delete RT.routeBundles[RID].longtail;
  const route = ROUTES.find((x) => x.id === RID);
  const areas = (SB_PICKUP_AREAS || []).filter((x) => x && x.id);
  const pk = areas.filter((x) => x.zone === 'PK');
  const AREA = pk[0], AREA2 = pk[1] || pk[0], OTHER = areas.find((x) => x.zone !== 'PK' && x.zone !== 'NoTransfer') || pk[2] || pk[0];
  if (!AREA) return { error: 'no PK pickup area in the seed' };
  const now = new Date();
  const day = (plus) => { const d = new Date(now); d.setDate(d.getDate() + plus); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const D = day(6);
  const VAN = 'transfer-' + RID + '-PK-van';
  window.LA_ME = { name: 'Test Desk', username: 'test' };
  window.__side = 'legacy';
  window.__quotes = []; window.__locks = []; window.__writes = []; window.__fails = []; window.__toasts = []; window.__plan = []; window.__checks = [];
  const SRV = {
    id: 'srv-6d', external_id: 'BK-T6D01', code: 'BK-T6D01', version: 3, status: 'confirmed', schema_ver: 2, agent_id: ag.id, rate_type_ref: ag.rateTypeId,
    price_mode: 'rate', manual_total: null, staff_purpose: 'welfare', sold_by: null, staff_id: null, note: '',
    voucher_ref: 'VC-6D-01', booking_date: day(-2), created_by: 'mai', confirmed_by: 'Mai K', created_at: new Date(now.getTime() - 2 * 864e5).toISOString(),
    lead_pax: 'Anna Schmidt', lead_nationality: 'DE', lead_type: 'AD', lead_foc: false, lead_phone: '+49 151 000', lead_email: 'anna@example.com',
    pickup_area_id: AREA.id, pickup_area: AREA.name, pickup_zone: AREA.zone, pickup_self: false, hotel_name: 'Zqx Test Lodge 77', room_number: 'A-205',
    dropoff_same: true, dropoff_area_id: AREA.id, dropoff_area: AREA.name, dropoff_hotel_name: 'Zqx Test Lodge 77', large_luggage: 0, notes: 'VIP family',
    guide_english: true, guide_russian: false, guide_chinese: false, guide_other_lang: '',
    special_meals_veg: 0, special_meals_vegan: 0, special_meals_halal: 0, special_meals_allergies: '', allergy_list: [],
    cash_on_tour_amount: null, cash_on_tour_currency: null, cash_on_tour_handling: null, cash_on_tour_note: null,
    payment_method: ag.payType === 'invoice' ? 'credit' : 'prepaid', payment_net_days: ag.creditDays || 0, payment_source: 'contract', payment_contract_version: ag.contractVersion || '',
    foc_type: null, foc_reason: null, total: 6600, price_seat: 5000, owed: 6600,
    trips: [{ id: 't6d1', route_id: RID, service_date: D, booking_mode: 'seat', pax: { ad_fr: 3, chd_fr: 2 }, zone: 'PK', pickup_text: '07:30-07:45', pickup_time: '07:30', pickup_time_end: '07:45',
      pickup_at_pier: false, thai_passengers: null, ovn: null, ovn_leg: false, ovn_charge: 0, charter_price_mode: 'rate', charter_price_manual: 0, charter_price_note: '', subtotal: 5000, lock_draws: {} }],
    passengers: [], adjustments: [], attachments: [], upgrades: [], approvals: [], fee_items: [], reschedules: [], partial_cancels: [], addon_summary: [],
    add_ons: [{ type: 'longtail-join', label: 'Longtail Join (2A + 2C)', amount: 1600, qty: 1, note: 'meet at pier', join_adults: 2, join_children: 2 }],
    alt_pickups: [{ who: 'Max', ad: 1, chd: 1, inf: 0, foc: 0, area_id: AREA2.id, area: AREA2.name, zone: AREA2.zone, place: 'Kata Palm', drop_same: true, drop_area_id: null, drop_area: '', drop_zone: '', drop_place: '' }],
  };
  window.__db = { 'srv-6d': SRV };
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
    routes: (t.routes || []).map((rid) => ({ route_id: rid, longtail_bundle: null, zones: Object.fromEntries(Object.entries(t.seatRates?.[rid] || {}).map(([z, g]) =>
      [z, { net: { ad_fr: +g['adult-fr'] || 0, chd_fr: +g['child-fr'] || 0, ad_th: +g['adult-thai'] || 0, chd_th: +g['child-thai'] || 0 } }])) })) });
  const answer = (p, q) => {
    let m;
    if (p === '/v1/agents') return { agents: lists.agents };
    if (p === '/v1/markets') return { markets: lists.markets };
    if (p === '/v1/routes') return { routes: lists.routes };
    if (p === '/v1/nationalities') return { nationalities: lists.nationalities };
    if (p === '/v1/agents/ranking') return { recent: [], top: [] };
    if (p === '/v1/me') return { name: 'Test Desk', username: 'test' };
    if ((m = /^\/v1\/rate-types\/([^/]+)$/.exec(p))) { const t = (SB_RATE_TYPES || []).find((x) => x.id === decodeURIComponent(m[1])); return t ? rtOut(t) : undefined; }
    if (p === '/v1/availability') return { days: (D >= (q?.from || '') && D <= (q?.to || '')) ? [{ route_id: RID, service_date: D, open: true, booked_pax: 0, locked_pax: 5, available_seats: 0, unplaced_pax: 0, deployments: [] }] : [] };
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
  const all = (px, k) => (+px[k + '_fr'] || 0) + (+px[k + '_th'] || 0) + (+px[k] || 0);
  /* the server's quote (pricing.ts as far as this test needs): 1,000 a seat, the add-ons priced from the longtail / van above */
  const quote = (body) => {
    // the zone each trip is priced in: a trip a private van carries is NoTransfer (Q44), else its own
    const vans = (body.addOns || []).filter((a) => /^transfer-/.test(a.type)).map((a) => a.type.replace(/^transfer-(.+)-(?:PK|KL|NoTransfer)-[a-z]+$/i, '$1'));
    const trips = (body.trips || []).map((t) => ({ subtotal: heads(t.pax) * 1000, zone: vans.includes(t.routeId) ? 'NoTransfer' : t.zone || null }));
    const seat = trips.reduce((s, t) => s + t.subtotal, 0);
    const lt = (body.trips || []).filter((t) => t.routeId === RID);
    const capA = lt.reduce((s, t) => s + all(t.pax, 'ad'), 0), capC = lt.reduce((s, t) => s + all(t.pax, 'chd'), 0);
    const price = (a) => {
      if (a.type === 'longtail-join') return 500 * (a.jAd == null ? capA : Math.min(a.jAd, capA)) + 300 * (a.jChd == null ? capC : Math.min(a.jChd, capC));
      if (a.type === 'longtail-charter') return lt.length ? 3000 : 0;
      if (a.type === VAN) return 2500;
      return 0;
    };
    const add_ons = (body.addOns || []).map((a) => ({ amount: price(a) * (a.qty || 1), counted: true }));
    const add_on = add_ons.reduce((s, x) => s + x.amount, 0);
    const offers = lt.length ? [
      { type: 'longtail-join', kind: 'join', label: 'Longtail Join', amount: price({ type: 'longtail-join' }), locked: false, locked_by: [], routes: [{ route_id: RID, adult: 500, child: 300 }] },
      { type: 'longtail-charter', kind: 'charter', label: 'Longtail Charter', amount: 3000, locked: false, locked_by: [], routes: [{ route_id: RID, price: 3000, capacity: 6 }] },
      { type: VAN, kind: 'private-van', label: 'Private Van · Phuket', amount: 2500, locked: false, locked_by: [], route_id: RID, zone: 'PK', vehicle: 'van', price: 2500 },
    ] : [];
    return { seat, add_on, foc_discount: 0, discount: 0, extra: 0, total: seat + add_on, price_mode: 'rate', trips, warnings: [], add_ons, add_on_offers: offers,
      longtail: { routes: lt.length ? [RID] : [], max_adults: capA, max_children: capC } };
  };
  /* the server's seat-lock answer (lock-draw-proposal.ts): two sources of this agent on the trip, the proposal, the warning */
  const SRC = [{ lock_id: 'LK-A', label: ag.name + ' · A', remaining: 3, holder_type: 'agent', kind: 'sub_group' }, { lock_id: 'LK-B', label: ag.name + ' · ยังไม่จัด', remaining: 2, holder_type: 'agent', kind: 'unsplit' }];
  const lockDraws = (body) => ({ agent_id: body.agentId, trips: (body.trips || []).map((t, index) => {
    const pax = heads(t.pax); let need = pax; const proposed = [];
    for (const s of SRC) { if (need <= 0) break; const take = Math.min(need, s.remaining); if (take > 0) { proposed.push({ lock_id: s.lock_id, qty: take }); need -= take; } }
    const free = SRC.reduce((s, x) => s + x.remaining, 0);
    return { index, route_id: t.routeId, service_date: t.date, booking_mode: 'seat', lock_draws: { pax, sources: SRC, free_total: free, proposed,
      proposed_draws: Object.fromEntries(proposed.map((x) => [x.lock_id, x.qty])), proposed_total: proposed.reduce((s, x) => s + x.qty, 0), chosen_total: 0,
      warning: free > 0 && pax > 0 ? { code: 'locks_free_none_drawn', free, would_draw: Math.min(free, pax), message: 'อย่าลืมใช้ seat lock · มี ' + free + ' ที่ว่างของเอเจนต์นี้', save_line: '• ' + route.name + ' · ' + t.date + ' — มี lock ว่าง ' + free + ' ที่' } : null } };
  }) });
  O.post = (p, body) => {
    if (p === '/v1/quote') { window.__quotes.push({ side: window.__side, body: JSON.parse(JSON.stringify(body)) }); return Promise.resolve(quote(body)); }
    if (p === '/v1/quote/lock-draws') { window.__locks.push({ side: window.__side, body: JSON.parse(JSON.stringify(body)) }); return Promise.resolve(lockDraws(body)); }
    if (p === '/v1/bookings/reserve-code') window.__codes = (window.__codes || 0) + 1; return Promise.resolve({ code: 'BK-T6DN' + window.__codes });
    if (p === '/v1/bookings/check') { window.__checks.push({ side: window.__side, body: JSON.parse(JSON.stringify(body)) }); return Promise.resolve({ warnings: [] }); }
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
  window.laOpsFetch = (url) => { const u = new URL(url, 'http://x'); const a = answer(u.pathname, Object.fromEntries(u.searchParams));
    return Promise.resolve({ ok: !!a, status: a ? 200 : 404, json: () => Promise.resolve(a || {}), text: () => Promise.resolve(JSON.stringify(a || {})) }); };
  return { agentId: ag.id, agentName: ag.name, label: '[' + mkt(ag.market) + '] ' + ag.code + ' · ' + ag.name, routeId: RID, routeName: route.name, date: D, van: VAN,
    area: { id: AREA.id, name: AREA.name }, area2: { id: AREA2.id, name: AREA2.name }, other: { id: OTHER.id, name: OTHER.name } };
});
if (setup.error) { console.log('✖ ' + setup.error); await close(); process.exit(1); }
console.log('  · agent ' + setup.label + ' · route ' + setup.routeName + ' · ' + setup.date + ' · areas ' + setup.area.name + ' / ' + setup.area2.name + ' / ' + setup.other.name);

const T = { lead: 'Anna Schmidt', note: ' meet at pier ', who1: 'Max', place1: 'Kata Palm', who2: 'Lina', place2: 'KL Resort', drop2: 'Airport' };
const canon = (v) => Array.isArray(v) ? v.map(canon) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, canon(v[k])])) : v;
const J = (v) => JSON.stringify(canon(v));
const strip = (b) => { const o = { ...b }; delete o.external_id; delete o.code; return canon(o); };
const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const reviewText = (host) => page.evaluate((h) => { const c = document.querySelector(h + ' .bkv2-review-inner .rv-card'); return c ? c.innerText.replace(/\s+/g, ' ').trim() : ''; }, host);
const textOf = (host, sel) => page.evaluate(([h, s]) => { const e = document.querySelector(h + ' ' + s); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; }, [host, sel]);
/** legacy's lock banner: the box holding "seat lock" / "locked seat" in the trip card */
const legacyLockText = () => page.evaluate(() => {
  const el = [...document.querySelectorAll('#view-booking .bkv2-nb-trip div')].find((x) => /^(⚠\s*อย่าลืมใช้ seat lock|🔒)/.test(x.innerText.trim()) && x.style.borderRadius === '12px');
  return el ? el.innerText.replace(/\s+/g, ' ').trim() : '';
});
const legacyAltSum = () => page.evaluate(() => { const el = [...document.querySelectorAll('#view-booking div')].find((x) => /^จุดรับหลัก \(ด้านบน/.test(x.innerText.trim())); return el ? el.innerText.replace(/\s+/g, ' ').trim() : ''; });

console.log('[a · legacy\'s form, filled as a person would]');
await goView(page, 'booking', 500);
await page.evaluate(({ s, T }) => {
  bookingV2NewBooking();
  const d = _bkV2.newBooking;
  const a = SB_AGENTS.find((x) => x.id === s.agentId);
  d.agentId = a.id; bookingV2ApplyAgentRules(a);
  Object.assign(d, { voucherRef: 'VC-6D-NEW', leadPax: T.lead, leadNationality: 'DE', notes: 'add-ons test' });
  d.guides.english = true;
  const t = d.trips[0];
  t.routeId = s.routeId; t.date = s.date; t.zone = 'PK'; t.pax.ad_fr = 3; t.pax.chd_fr = 2;
  bookingV2SetPickupArea(s.area.id);
  d.hotelName = 'Zqx Test Lodge 77';
  bookingV2SyncPassengers();
  bookingV2Render();
}, { s: setup, T });
await page.waitForFunction(() => window.__quotes.some((q) => q.side === 'legacy') && typeof window.laOpsAddOnOffers === 'function' && !!window.laOpsAddOnOffers(), null, { timeout: 8000 }).catch(() => {});
await page.waitForTimeout(700);
await page.evaluate(({ s, T }) => {
  bookingV2ToggleAddOn('longtail-join');
  bookingV2SetAddOnJoin('ad', 2);
  bookingV2SetAddOnNote('longtail-join', T.note);
  bookingV2ToggleAddOn('longtail-charter');
  bookingV2SetAddOnQty('longtail-charter', 2);
  bookingV2ToggleAddOn(s.van);
  bookingV2AddAltPickup();
  bookingV2SetAltPickup(0, 'who', T.who1); bookingV2AltWhoPicked(0, T.who1);
  bookingV2SetAltPickupPax(0, 'chd', 1);
  bookingV2SetAltPickupArea(0, s.area2.id);
  bookingV2SetAltPickup(0, 'place', T.place1);
  bookingV2AddAltPickup();
  bookingV2SetAltPickup(1, 'who', T.who2); bookingV2AltWhoPicked(1, T.who2);
  bookingV2SetAltPickupArea(1, s.other.id);
  bookingV2SetAltPickup(1, 'place', T.place2);
  bookingV2ToggleAltDropSame(1);
  bookingV2SetAltDropArea(1, s.area.id);
  bookingV2SetAltPickup(1, 'dropPlace', T.drop2);
  bookingV2Render();
}, { s: setup, T });
await page.waitForTimeout(1200);
await page.evaluate(() => { document.activeElement && document.activeElement.blur && document.activeElement.blur(); bookingV2Render(); });
await page.waitForTimeout(500);
const L = await reviewText('#view-booking');
const LA = await textOf('#view-booking', '.bkv2-nb-addons');
const LL = await legacyLockText();
const LS = await legacyAltSum();
const legacyQuote = await page.evaluate(() => window.__quotes.filter((q) => q.side === 'legacy').slice(-1)[0]?.body);
ok(/QUOTE TOTAL ฿15,100/.test(L), 'legacy shows the server\'s price (5 seats 5,000 + join 1,600 + charter 6,000 + van 2,500): ' + L);
ok(/อย่าลืมใช้ seat lock · มี 5 ที่ว่าง/.test(LL), 'legacy shows the server\'s seat-lock warning: ' + LL);
dialogs.length = 0;
await page.evaluate(() => bookingV2SaveDraft());
await page.waitForFunction(() => window.__writes.some((w) => w.side === 'legacy'), null, { timeout: 8000 }).catch(() => {});
await page.waitForTimeout(500);
const legacyWrite = await page.evaluate(() => window.__writes.filter((w) => w.side === 'legacy').slice(-1)[0]);
const legacyAsked = dialogs.filter((x) => /seat lock ที่ยังไม่ได้ใช้/.test(x));
ok(!!legacyWrite, 'legacy Save Draft sent POST /v1/bookings · asked: ' + dialogs.map((x) => x.slice(0, 60).replace(/\n/g, ' ')).join(' / '));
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
await page.fill(H + ' .bkvue-voucher', 'VC-6D-NEW');
await page.click(H + ' #bkv2-route-input-0');
await page.fill(H + ' #bkv2-route-input-0', setup.routeName);
const routeItem = H + ` #bkv2-route-dd-0 .bkv2-nb-dd-item[data-label="${setup.routeName.replace(/"/g, '\\"')}"]`;
await page.waitForSelector(routeItem, { timeout: 4000 }).catch(() => {});
await page.dispatchEvent(routeItem, 'mousedown');
await page.fill(H + ' .bkvue-trip-date', setup.date);
await page.dispatchEvent(H + ' .bkvue-trip-date', 'change');
for (const [k, n] of [['ad_fr', 3], ['chd_fr', 2]]) for (let i = 0; i < n; i++) await page.click(`${H} button.bkvue-pax-up.bkvue-pax-${k}`);
await page.click(H + ' #bkv2-area-input-pickup');
await page.fill(H + ' #bkv2-area-input-pickup', setup.area.name);
await page.waitForSelector(`${H} #bkv2-area-dd-pickup .bkv2-nb-dd-item[data-id="${setup.area.id}"]`, { timeout: 4000 }).catch(() => {});
await page.dispatchEvent(`${H} #bkv2-area-dd-pickup .bkv2-nb-dd-item[data-id="${setup.area.id}"]`, 'mousedown');
await page.waitForSelector(H + ' #bkv2-hotel-input', { timeout: 4000 }).catch(() => {});
await page.fill(H + ' #bkv2-hotel-input', 'Zqx Test Lodge 77');
await page.fill(H + ' .bkvue-lead', T.lead);
await page.click(H + ' .bkvue-nat-lead'); await page.fill(H + ' .bkvue-nat-lead', 'DE');
await page.waitForSelector(`${H} .bkv2-nb-dd.open .bkv2-nb-dd-item[data-code="DE"]`, { timeout: 3000 }).catch(() => {});
await page.dispatchEvent(`${H} .bkv2-nb-dd.open .bkv2-nb-dd-item[data-code="DE"]`, 'mousedown');
await page.check(H + ' .bkvue-guide-english');
await page.fill(H + ' .bkvue-notes', 'add-ons test');
// add-ons: the server's offers
const AO = (type) => `${H} .bkvue-addon[data-type="${type}"]`;
await page.waitForSelector(AO('longtail-join'), { timeout: 6000 }).catch(() => {});
ok(await page.isVisible(AO('longtail-join')) && await page.isVisible(AO('longtail-charter')) && await page.isVisible(AO(setup.van)), 'the Add-ons card lists the server\'s offers (POST /v1/quote add_on_offers): join, charter, private van');
await page.check(AO('longtail-join') + ' .bkvue-addon-cb');
await page.waitForSelector(H + ' .bkvue-join-dn-ad', { timeout: 3000 }).catch(() => {});
ok((await page.textContent(H + ' .bkvue-join-ad')).trim() === '3' && (await page.textContent(H + ' .bkvue-join-chd')).trim() === '2', 'the join starts with every head on the longtail route (3 adults, 2 children)');
await page.click(H + ' .bkvue-join-dn-ad');
await page.fill(AO('longtail-join') + ' .bkvue-addon-note', T.note);
await page.check(AO('longtail-charter') + ' .bkvue-addon-cb');
await page.waitForSelector(AO('longtail-charter') + ' .bkvue-addon-qup', { timeout: 3000 }).catch(() => {});
await page.click(AO('longtail-charter') + ' .bkvue-addon-qup');
await page.check(AO(setup.van) + ' .bkvue-addon-cb');
await page.waitForFunction((h) => /bkvue-zone-NoTransfer/.test([...document.querySelectorAll(h + ' .bkvue-zone')].find((b) => b.style.background === 'rgb(22, 38, 92)')?.className || ''), H, { timeout: 4000 }).catch(() => {});
ok(/bkvue-zone-NoTransfer/.test(await page.evaluate((h) => [...document.querySelectorAll(h + ' .bkvue-zone')].find((b) => b.style.background === 'rgb(22, 38, 92)')?.className || '', H)), 'the private van seat shows No-Transfer: the zone the server priced it in (POST /v1/quote trips[].zone, ops/94)');
// split pickups
await page.click(H + ' .bkvue-alt-add');
await page.fill(H + ' .bkvue-alt-0 .bkvue-alt-who', T.who1); await page.dispatchEvent(H + ' .bkvue-alt-0 .bkvue-alt-who', 'change');
await page.fill(H + ' .bkvue-alt-0 .bkvue-alt-chd', '1'); await page.dispatchEvent(H + ' .bkvue-alt-0 .bkvue-alt-chd', 'change');
await page.waitForFunction(([h, id]) => !!document.querySelector(h + ` .bkvue-alt-0 .bkvue-alt-area option[value="${id}"]`), [H, setup.area2.id], { timeout: 4000 }).catch(() => {});
await page.selectOption(H + ' .bkvue-alt-0 .bkvue-alt-area', setup.area2.id);
await page.fill(H + ' .bkvue-alt-0 .bkvue-alt-place', T.place1);
await page.click(H + ' .bkvue-alt-add');
await page.fill(H + ' .bkvue-alt-1 .bkvue-alt-who', T.who2); await page.dispatchEvent(H + ' .bkvue-alt-1 .bkvue-alt-who', 'change');
await page.selectOption(H + ' .bkvue-alt-1 .bkvue-alt-area', setup.other.id);
await page.fill(H + ' .bkvue-alt-1 .bkvue-alt-place', T.place2);
await page.uncheck(H + ' .bkvue-alt-1 .bkvue-alt-dropsame');
await page.selectOption(H + ' .bkvue-alt-1 .bkvue-alt-droparea', setup.area.id);
await page.fill(H + ' .bkvue-alt-1 .bkvue-alt-dropplace', T.drop2);
await page.click(H + ' .bkvue-notes');
await page.waitForFunction((h) => /QUOTE TOTAL ฿15,100/.test(document.querySelector(h + ' .rv-card')?.innerText.replace(/\s+/g, ' ') || ''), H, { timeout: 6000 }).catch(() => {});
await page.waitForTimeout(500);
const V = await reviewText(H);
ok(V === L, 'the review panel reads as legacy\'s (split pickups, add-on lines with the server\'s money): ' + V + (V === L ? '' : '\n        legacy: ' + L));
const VA = await textOf(H, '.bkvue-addons');
ok(norm(VA) === norm(LA), 'the Add-ons card reads as legacy\'s: ' + VA + (norm(VA) === norm(LA) ? '' : '\n        legacy: ' + LA));
const VL = await textOf(H, '.bkvue-lock');
ok(VL === LL, 'the seat-lock banner reads as legacy\'s (the server\'s warning and sources): ' + VL + (VL === LL ? '' : '\n        legacy: ' + LL));
const VS = await textOf(H, '.bkvue-alt-sum');
ok(VS === LS && /แยกไปจุดอื่น: 3 คน/.test(VS), 'the split-pickup summary reads as legacy\'s: ' + VS + (VS === LS ? '' : '\n        legacy: ' + LS));
const vueQuote = await page.evaluate(() => window.__quotes.filter((q) => q.side === 'vue').slice(-1)[0]?.body);
ok(!!vueQuote && JSON.stringify(vueQuote) === JSON.stringify(legacyQuote), 'POST /v1/quote body = legacy\'s (add-ons, the van seat sends no zone): ' + JSON.stringify(vueQuote) + (JSON.stringify(vueQuote) === JSON.stringify(legacyQuote) ? '' : '\n        legacy: ' + JSON.stringify(legacyQuote)));
const lk = await page.evaluate(() => window.__locks.filter((q) => q.side === 'vue').slice(-1)[0]?.body);
const lkL = await page.evaluate(() => window.__locks.filter((q) => q.side === 'legacy').slice(-1)[0]?.body);
ok(!!lk && JSON.stringify(lk) === JSON.stringify(lkL), 'POST /v1/quote/lock-draws body = legacy\'s (ops/71 ldRequest): ' + JSON.stringify(lk) + (JSON.stringify(lk) === JSON.stringify(lkL) ? '' : '\n        legacy: ' + JSON.stringify(lkL)));

console.log('[c · Save Draft: legacy\'s body and question]');
dialogs.length = 0;
await page.click(H + ' .bkvue-draft');
await page.waitForFunction(() => window.__writes.some((w) => w.side === 'vue'), null, { timeout: 6000 }).catch(() => {});
await page.waitForTimeout(300);
const vueWrite = await page.evaluate(() => window.__writes.filter((w) => w.side === 'vue').slice(-1)[0]);
const vueAsked = dialogs.filter((x) => /seat lock ที่ยังไม่ได้ใช้/.test(x));
ok(vueAsked.length === 1 && JSON.stringify(vueAsked) === JSON.stringify(legacyAsked), 'asked legacy\'s "locks not used" question with the server\'s save_line: ' + (vueAsked[0] || '').replace(/\n/g, ' ') + (JSON.stringify(vueAsked) === JSON.stringify(legacyAsked) ? '' : '\n        legacy: ' + legacyAsked.join(' / ').replace(/\n/g, ' ')));
const same = !!vueWrite && !!legacyWrite && JSON.stringify(strip(vueWrite.body)) === JSON.stringify(strip(legacyWrite.body));
ok(same, 'POST /v1/bookings body = legacy\'s for the same booking (code aside)' + (same ? '' : '\n        vue:    ' + JSON.stringify(strip(vueWrite?.body || {})) + '\n        legacy: ' + JSON.stringify(strip(legacyWrite?.body || {}))));
const b = vueWrite?.body || {};
ok(J(b.addOns) === J([{ type: 'longtail-join', label: 'Longtail Join (2A + 2C)', amount: 1600, qty: 1, note: 'meet at pier', jAd: 2, jChd: 2 }, { type: 'longtail-charter', label: 'Longtail Charter × 2 ลำ', amount: 6000, qty: 2 },
  { type: setup.van, label: 'Transfer · Van PK', amount: 2500, qty: 1 }]) && !('zone' in (b.trips?.[0] || {})) && b.altPickups?.length === 2 && b.altPickups[1].dropPlace === T.drop2,
'spot checks: the add-on lines (label, the server\'s money, qty, note, the join\'s heads), the van seat with no zone, two split pickups with the drop-off');

console.log('[d · seat locks in Vue: the proposal, a step, the question, lockDraws]');
await page.click(H + ' .bkvue-lock-auto');
await page.waitForTimeout(200);
const vs = await page.$$eval(H + ' .bkvue-lock-src .bkvue-lock-v', (e) => e.map((x) => x.textContent.trim()));
ok(vs.join(',') === '3,2' && /ดึงจากล็อค 5 ที่ \(ไม่กระทบ pool\) \+ 0 ที่นั่งใหม่/.test(await textOf(H, '.bkvue-lock')), '"⚡ ใช้ lock ก่อน" draws the server\'s proposal (3 + 2): ' + vs.join(','));
ok(await page.isDisabled(H + ' .bkvue-lock-src[data-lock="LK-A"] .bkvue-lock-up'), 'every head drawn: + is off');
await page.click(H + ' .bkvue-lock-src[data-lock="LK-B"] .bkvue-lock-dn');
ok(/ดึงจากล็อค 4 ที่ \(ไม่กระทบ pool\) \+ 1 ที่นั่งใหม่/.test(await textOf(H, '.bkvue-lock')), 'a source stepped down: 4 from locks + 1 new seat');
dialogs.length = 0;
await page.click(H + ' .bkvue-draft');
await page.waitForFunction(() => window.__writes.filter((w) => w.side === 'vue').length >= 2, null, { timeout: 6000 }).catch(() => {});
await page.waitForTimeout(300);
const w2 = await page.evaluate(() => window.__writes.filter((w) => w.side === 'vue').slice(-1)[0]);
ok(dialogs.some((x) => x === 'confirm: Draw 4 locked seat(s) for this booking?\n\nThey will be taken from the held locks (own agent first, then office/global).') && !dialogs.some((x) => /ยังไม่ได้ใช้/.test(x)),
  'legacy\'s "Draw 4 locked seat(s)?" question, no "not used" one: ' + dialogs.map((x) => x.slice(0, 50).replace(/\n/g, ' ')).join(' / '));
ok(J(w2?.body?.trips?.[0]?.lockDraws) === J({ 'LK-A': 3, 'LK-B': 1 }), 'the save sends the picks as the trip\'s lockDraws {lock id: seats}: ' + JSON.stringify(w2?.body?.trips?.[0]?.lockDraws));
answerConfirm = false; dialogs.length = 0;
await page.evaluate(() => { window.__writes = []; });
await page.click(H + ' .bkvue-draft');
await page.waitForTimeout(700);
answerConfirm = true;
ok(await page.evaluate(() => window.__writes.length === 0) && dialogs.some((x) => /^confirm: Draw 4 locked/.test(x)), 'the draw question answered No: nothing sent');
await page.click(H + ' .bkvue-form .bkv2-nb-btn.ghost');
await page.waitForTimeout(300);

console.log('[e · Edit: a booking with an add-on and a split pickup edits in Vue, and sends legacy\'s request]');
await page.evaluate(() => { window.__side = 'legacy'; window.__writes = []; window.__quotes = []; });
await goView(page, 'booking', 500);
await page.evaluate(() => { window.laOps.bookings.upsert(JSON.parse(JSON.stringify(window.__db['srv-6d']))); bookingV2EditBooking('BK-T6D01'); });
await page.waitForFunction(() => window.__quotes.some((q) => q.side === 'legacy'), null, { timeout: 8000 }).catch(() => {});
await page.waitForTimeout(900);
await page.evaluate(() => { document.activeElement && document.activeElement.blur && document.activeElement.blur(); bookingV2Render(); });
await page.waitForTimeout(400);
const E0 = await reviewText('#view-booking');
await page.evaluate(() => { bookingV2SetAltPickup(0, 'place', 'Kata Beach'); bookingV2ToggleAddOn('longtail-charter'); bookingV2Render(); });
await page.waitForTimeout(900);
const EL = await page.evaluate(() => bookingV2EditDiff(_bkV2.editSnap.bk, _bkV2.newBooking).filter((x) => x.tone !== 'money').map((x) => x.lab + ': ' + x.from + ' → ' + x.to));
dialogs.length = 0;
await page.evaluate(() => bookingV2SubmitBooking());
await page.waitForSelector('#nbdiff-ask [data-ask="yes"]', { timeout: 5000 }).catch(() => {});
await page.click('#nbdiff-ask [data-ask="yes"]').catch(() => {});
await page.waitForFunction(() => window.__writes.some((w) => w.side === 'legacy'), null, { timeout: 8000 }).catch(() => {});
await page.waitForTimeout(500);
const legacyEdit = await page.evaluate(() => window.__writes.filter((w) => w.side === 'legacy').slice(-1)[0]);
ok(!!legacyEdit, 'legacy Update sent ' + (legacyEdit ? legacyEdit.method + ' ' + legacyEdit.p + ' ' + JSON.stringify(legacyEdit.body) : 'nothing'));
await page.evaluate(() => { _bkV2.newBooking = null; _bkV2.editingId = null; _bkV2.detailId = null; bookingV2Render(); window.__side = 'vue'; });
await goView(page, 'booking-vue', 300);
await page.evaluate(() => { window.laVue._test.openDetail(null); return window.laVue._test.openDetail('BK-T6D01'); });
await page.waitForFunction(() => !!document.querySelector('#bkvue-host .bkvc2-doc'), null, { timeout: 8000 }).catch(() => {});
await page.waitForTimeout(300);
ok((await page.textContent(H + ' .bkvue-edit')).trim() === 'Edit', 'a booking with add-ons and split pickups: Edit (no ↗) opens the Vue form');
await page.click(H + ' .bkvue-edit');
await page.waitForSelector(H + ' .bkvue-form', { timeout: 5000 }).catch(() => {});
await page.waitForFunction((h) => /QUOTE TOTAL/.test(document.querySelector(h + ' .rv-card')?.innerText || '') && !!document.querySelector(h + ' .bkvue-addon'), H, { timeout: 6000 }).catch(() => {});
await page.waitForTimeout(600);
const V0 = await reviewText(H);
ok(V0 === E0, 'the review panel of the untouched edit reads as legacy\'s: ' + V0 + (V0 === E0 ? '' : '\n        legacy: ' + E0));
ok(await page.isChecked(AO('longtail-join') + ' .bkvue-addon-cb') && await page.inputValue(H + ' .bkvue-alt-0 .bkvue-alt-place') === 'Kata Palm', 'the form shows the saved add-on and split pickup');
await page.fill(H + ' .bkvue-alt-0 .bkvue-alt-place', 'Kata Beach');
await page.check(AO('longtail-charter') + ' .bkvue-addon-cb');
await page.click(H + ' .bkvue-notes');
await page.waitForTimeout(800);
dialogs.length = 0;
await page.click(H + ' .bkvue-confirm');
await page.waitForSelector(H + ' .bkvue-editask', { timeout: 4000 }).catch(() => {});
const vueLines = await page.evaluate((h) => [...document.querySelectorAll(h + ' .bkvue-editask .bkvue-change')].map((r) => {
  const lab = r.firstElementChild?.firstElementChild?.textContent.trim() || '';
  const texts = [...r.querySelectorAll(':scope > div:last-child > span')].map((s) => s.textContent.trim());
  return lab + ': ' + (texts[0] === 'ว่าง' ? '' : texts[0]) + ' → ' + (texts[2] === 'ว่าง' ? '' : texts[2]);
}), H);
ok(JSON.stringify(vueLines) === JSON.stringify(EL), 'Review changes lists legacy\'s lines: ' + vueLines.join(' | ') + (JSON.stringify(vueLines) === JSON.stringify(EL) ? '' : '\n        legacy: ' + EL.join(' | ')));
await page.click(H + ' .bkvue-editask-yes');
await page.waitForFunction(() => window.__writes.some((w) => w.side === 'vue'), null, { timeout: 6000 }).catch(() => {});
await page.waitForTimeout(400);
const vueEdit = await page.evaluate(() => window.__writes.filter((w) => w.side === 'vue').slice(-1)[0]);
const sameE = !!vueEdit && !!legacyEdit && vueEdit.method === legacyEdit.method && vueEdit.p === legacyEdit.p && vueEdit.ifMatch === legacyEdit.ifMatch && J(vueEdit.body) === J(legacyEdit.body);
ok(sameE, 'Update sends legacy\'s request (method, path, If-Match, body)' + (sameE ? ' · ' + vueEdit.method + ' ' + vueEdit.p + ' ' + JSON.stringify(vueEdit.body)
  : '\n        vue:    ' + JSON.stringify(vueEdit) + '\n        legacy: ' + JSON.stringify(legacyEdit)));

const real = errors.filter((e) => /^pageerror:|\[laVue\]/.test(e));
ok(real.length === 0, 'no page or Vue errors' + (real.length ? ': ' + real.slice(0, 3).join(' / ') : ''));
await close();
console.log(fails ? '\n✖ ' + fails + ' failed' : '\n✓ ผ่านทุกข้อ');
process.exit(fails ? 1 : 0);
