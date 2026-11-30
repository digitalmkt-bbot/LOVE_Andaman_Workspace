// t_vue6c · Edit an existing booking in Vue (§vue6c) against legacy's edit, on the SAME fake server booking
//   npm run build:vue && node test/ui/t_vue6c.mjs
// One server booking (GET /v1/bookings/{id}, every column as the server keeps a form-made booking) is opened for edit in legacy
// (laOps.bookings.upsert → bookingV2EditBooking) and in Vue (the Vue detail's Edit). Compared: the review panel text of the untouched
// form, then the same change (lead name, one more adult on the trip, notes) made in both: legacy's Review changes lines, the POST /v1/quote
// body and the request Update sends (method, path, If-Match, body: only what changed, §targetedWrites). Then Vue only: a refusal keeps the
// edits; a 409 booking_closed asks legacy's question and resends with edit_anyway; the yes returns to the Vue detail, which reads the
// booking again; 409 stale_version offers the server's copy; an untouched Update sends nothing; Save Draft on a confirmed booking asks,
// then PATCH + POST /unconfirm; GET /v1/availability leaves the booking's own seats out; an upgraded booking's Edit opens legacy (§vue6e: a charter edits in Vue now).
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
    if (r) { pick = { a, r }; break; }
  }
  if (!pick) return { error: 'no seed agent with a priced marine route' };
  const { a: ag, r: RID } = pick;
  const route = ROUTES.find((x) => x.id === RID);
  const areas = (SB_PICKUP_AREAS || []).filter((x) => x && x.id);
  const AREA = areas.find((x) => x.zone === 'PK');
  if (!AREA) return { error: 'no PK pickup area in the seed' };
  const now = new Date();
  const day = (plus) => { const d = new Date(now); d.setDate(d.getDate() + plus); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const D = day(6);
  window.LA_ME = { name: 'Test Desk', username: 'test' };
  window.__side = 'legacy';
  window.__quotes = []; window.__writes = []; window.__fails = []; window.__toasts = []; window.__plan = []; window.__checks = []; window.__avail = []; window.__opened = [];
  const SRV = {
    id: 'srv-6c', external_id: 'BK-T6C01', code: 'BK-T6C01', version: 4, status: 'confirmed', schema_ver: 2, agent_id: ag.id, rate_type_ref: ag.rateTypeId,
    price_mode: 'rate', manual_total: null, staff_purpose: 'welfare', sold_by: null, staff_id: null, note: '',
    voucher_ref: 'VC-6C-01', booking_date: day(-3), created_by: 'mai', confirmed_by: 'Mai K', created_at: new Date(now.getTime() - 3 * 864e5).toISOString(),
    lead_pax: 'Anna Schmidt', lead_nationality: 'DE', lead_type: 'AD', lead_foc: false, lead_phone: '+49 151 000', lead_email: 'anna@example.com',
    pickup_area_id: AREA.id, pickup_area: AREA.name, pickup_zone: AREA.zone, pickup_self: false, hotel_name: 'Zqx Test Lodge 77', room_number: 'A-205',
    dropoff_same: true, dropoff_area_id: AREA.id, dropoff_area: AREA.name, dropoff_hotel_name: 'Zqx Test Lodge 77', large_luggage: 0, notes: 'VIP family',
    guide_english: true, guide_russian: false, guide_chinese: false, guide_other_lang: '',
    special_meals_veg: 0, special_meals_vegan: 0, special_meals_halal: 0, special_meals_allergies: '', allergy_list: [],
    cash_on_tour_amount: null, cash_on_tour_currency: null, cash_on_tour_handling: null, cash_on_tour_note: null,
    payment_method: ag.payType === 'invoice' ? 'credit' : 'prepaid', payment_net_days: ag.creditDays || 0, payment_source: 'contract', payment_contract_version: ag.contractVersion || '',
    foc_type: null, foc_reason: null, total: 3000, price_seat: 3000, owed: 3000,
    trips: [{ id: 't6c1', route_id: RID, service_date: D, booking_mode: 'seat', pax: { ad_fr: 2, chd_fr: 1 }, zone: 'PK', pickup_text: '07:30-07:45', pickup_time: '07:30', pickup_time_end: '07:45',
      pickup_at_pier: false, thai_passengers: null, ovn: null, ovn_leg: false, ovn_charge: 0, charter_price_mode: 'rate', charter_price_manual: 0, charter_price_note: '', subtotal: 3000, lock_draws: {} }],
    passengers: [{ name: 'Max Schmidt', nationality: 'DE', type: 'AD', foc: false }, { name: 'Lina Schmidt', nationality: 'DE', type: 'CHD', foc: false }],
    adjustments: [], attachments: [], add_ons: [], alt_pickups: [], upgrades: [], approvals: [], fee_items: [], reschedules: [], partial_cancels: [], addon_summary: [],
  };
  const CH = JSON.parse(JSON.stringify(SRV));
  Object.assign(CH, { id: 'srv-6c-ch', external_id: 'BK-T6C02', code: 'BK-T6C02', voucher_ref: 'VC-6C-02' });
  CH.trips[0] = { ...CH.trips[0], id: 't6c2', operations: { upgrade: { from_route_id: CH.trips[0].route_id, to_route_id: 'r-up', to_date: CH.trips[0].service_date } } };
  window.__db = { 'srv-6c': SRV, 'srv-6c-ch': CH };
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
    if (p === '/v1/availability') { window.__avail.push({ side: window.__side, q: { ...(q || {}) } }); return { days: (D >= (q?.from || '') && D <= (q?.to || '')) ? [{ route_id: RID, service_date: D, open: true, booked_pax: 0, locked_pax: 0, available_seats: 0, unplaced_pax: 0, deployments: [] }] : [] }; }
    if (p === '/v1/pickup-areas') return { areas: areas.filter((x) => !q?.zone || x.zone === q.zone).map(areaRow) };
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
  O.post = (p, body) => {
    if (p === '/v1/quote') {
      window.__quotes.push({ side: window.__side, body: JSON.parse(JSON.stringify(body)) });
      const trips = (body.trips || []).map((t) => ({ subtotal: heads(t.pax) * 1000 }));
      const seat = trips.reduce((s, t) => s + t.subtotal, 0);
      return Promise.resolve({ seat, add_on: 0, foc_discount: 0, discount: 0, extra: 0, total: seat, price_mode: 'rate', trips, warnings: [] });
    }
    if (p === '/v1/bookings/check') { window.__checks.push({ side: window.__side, body: JSON.parse(JSON.stringify(body)) }); return Promise.resolve({ warnings: [] }); }
    return Promise.resolve({});
  };
  O.call = (method, p, body) => (p === '/v1/bookings/check' ? O.post(p, body) : Promise.resolve({}));
  O.toast = (o) => { window.__toasts.push(o); };
  O.fail = (title, e) => { window.__fails.push(title + ' · ' + (e && e.message)); };
  /* the PATCH as the server would take it: the booking's own fields change, the version moves on */
  window.__apply = (method, p, body) => {
    const b = window.__db['srv-6c'];
    if (method === 'PATCH' && p === '/v1/bookings/srv-6c') {
      if (body.leadPax !== undefined) b.lead_pax = body.leadPax;
      if (body.notes !== undefined) b.notes = body.notes;
      if (Array.isArray(body.passengers)) b.passengers = body.passengers.map((x) => ({ ...x }));
      if (Array.isArray(body.trips)) body.trips.forEach((t) => { const x = b.trips.find((y) => y.id === t.id); if (x) x.pax = { ...t.pax }; });
    }
    if (/\/unconfirm$/.test(p)) b.status = 'quote';
    b.version += 1;
    return JSON.parse(JSON.stringify(b));
  };
  O.bookingWrite = (method, p, bk, body) => {
    window.__writes.push({ side: window.__side, method, p, ifMatch: bk && bk.opsVersion, body: JSON.parse(JSON.stringify(body)) });
    const next = window.__plan.shift() || { refuse: { status: 500, code: 'test_stop', message: 'test stop' } };
    if (next.refuse) return Promise.reject(Object.assign(new Error(next.refuse.message), next.refuse));
    const j = window.__apply(method, p, body);
    if (bk && j.version != null) bk.opsVersion = j.version;
    return Promise.resolve(j);
  };
  const lo = window.laOpenBooking;
  window.laOpenBooking = (o) => { window.__opened.push(o); return lo ? lo(o) : true; };
  window.laOpsFetch = (url) => { const u = new URL(url, 'http://x'); const a = answer(u.pathname, Object.fromEntries(u.searchParams));
    return Promise.resolve({ ok: !!a, status: a ? 200 : 404, json: () => Promise.resolve(a || {}), text: () => Promise.resolve(JSON.stringify(a || {})) }); };
  return { agentId: ag.id, label: '[' + mkt(ag.market) + '] ' + ag.code + ' · ' + ag.name, routeName: route.name, date: D, area: AREA.name };
});
if (setup.error) { console.log('✖ ' + setup.error); await close(); process.exit(1); }
console.log('  · agent ' + setup.label + ' · route ' + setup.routeName + ' · ' + setup.date + ' · area ' + setup.area);

const T = { lead: 'Anna Weber', notes: 'VIP family · late pickup ok' };
const canon = (v) => Array.isArray(v) ? v.map(canon) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, canon(v[k])])) : v;
const J = (v) => JSON.stringify(canon(v));
const reviewText = (host) => page.evaluate((h) => { const c = document.querySelector(h + ' .bkv2-review-inner .rv-card'); return c ? c.innerText.replace(/\s+/g, ' ').trim() : ''; }, host);
const H = '#bkvue-host';
async function vueOpen(id) {
  await goView(page, 'booking-vue', 300);
  await page.evaluate((id) => { window.laVue._test.openDetail(null); return window.laVue._test.openDetail(id); }, id);
  await page.waitForFunction(() => !!document.querySelector('#bkvue-host .bkvc2-doc'), null, { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(300);
}
async function vueEdit() {
  await page.click(H + ' .bkvue-edit');
  await page.waitForSelector(H + ' .bkvue-form', { timeout: 5000 }).catch(() => {});
  await page.waitForFunction((h) => /QUOTE TOTAL/.test(document.querySelector(h + ' .rv-card')?.innerText || '') && !!document.querySelector(h + ' #bkv2-route-input-0'), H, { timeout: 6000 }).catch(() => {});
  await page.waitForTimeout(500);
}

console.log('[a · legacy\'s edit of the server booking]');
await goView(page, 'booking', 500);
await page.evaluate(() => { window.laOps.bookings.upsert(JSON.parse(JSON.stringify(window.__db['srv-6c']))); bookingV2EditBooking('BK-T6C01'); });
await page.waitForFunction(() => window.__quotes.some((q) => q.side === 'legacy'), null, { timeout: 8000 }).catch(() => {});
await page.waitForTimeout(900);
await page.evaluate(() => { document.activeElement && document.activeElement.blur && document.activeElement.blur(); bookingV2Render(); });
await page.waitForTimeout(300);
const L0 = await reviewText('#view-booking');
ok(/Edit Booking/.test(await page.textContent('#view-booking .bkv2-nb-h1').catch(() => '')) && /QUOTE TOTAL ฿3,000/.test(L0), 'legacy opened its Edit Booking form on the server\'s copy: ' + L0);
await page.evaluate((T) => {
  const d = _bkV2.newBooking;
  d.leadPax = T.lead; d.notes = T.notes; d.trips[0].pax.ad_fr = 3;
  bookingV2SyncPassengers(); bookingV2Render();
}, T);
await page.waitForFunction(() => window.__quotes.filter((q) => q.side === 'legacy').slice(-1)[0]?.body?.trips?.[0]?.pax?.ad_fr === 3, null, { timeout: 6000 }).catch(() => {});
await page.waitForTimeout(500);
const legacyLines = await page.evaluate(() => bookingV2EditDiff(_bkV2.editSnap.bk, _bkV2.newBooking).filter((x) => x.tone !== 'money').map((x) => x.lab + ': ' + x.from + ' → ' + x.to));
const legacyQuote = await page.evaluate(() => window.__quotes.filter((q) => q.side === 'legacy').slice(-1)[0]?.body);
dialogs.length = 0;
await page.evaluate(() => bookingV2SubmitBooking());
await page.waitForSelector('#nbdiff-ask [data-ask="yes"]', { timeout: 5000 }).catch(() => {});
await page.click('#nbdiff-ask [data-ask="yes"]').catch(() => {});
await page.waitForFunction(() => window.__writes.some((w) => w.side === 'legacy'), null, { timeout: 8000 }).catch(() => {});
await page.waitForTimeout(600);
const legacyWrite = await page.evaluate(() => window.__writes.filter((w) => w.side === 'legacy').slice(-1)[0]);
ok(!!legacyWrite && legacyWrite.method === 'PATCH', 'legacy Update sent ' + (legacyWrite ? legacyWrite.method + ' ' + legacyWrite.p + ' If-Match ' + legacyWrite.ifMatch + ' ' + JSON.stringify(legacyWrite.body) : 'nothing'));
await page.evaluate(() => { _bkV2.newBooking = null; _bkV2.editingId = null; _bkV2.detailId = null; bookingV2Render(); });

console.log('[b · the Vue detail\'s Edit, the same booking]');
await page.evaluate(() => { window.__side = 'vue'; });
await vueOpen('BK-T6C01');
ok((await page.textContent(H + ' .bkvue-edit')).trim() === 'Edit', 'a plain seat booking: Edit (no ↗) opens the Vue form');
await vueEdit();
ok(/Edit Booking/.test(await page.textContent(H + ' .bkvue-form-title')) && /Editing/.test(await page.textContent(H + ' .bkv2-nb-draft')) && /Back to detail/.test(await page.textContent(H + ' .bkv2-nb-back')), 'Edit Booking · Editing · Back to detail, as legacy\'s edit form');
ok(await page.inputValue(H + ' .bkvue-lead') === 'Anna Schmidt' && await page.inputValue(H + ' .bkvue-notes') === 'VIP family' && await page.inputValue(H + ' #bkv2-hotel-input') === 'Zqx Test Lodge 77', 'the form shows the server booking\'s values');
const V0 = await reviewText(H);
ok(V0 === L0, 'the review panel reads as legacy\'s edit form: ' + V0 + (V0 === L0 ? '' : '\n        legacy: ' + L0));
ok(/ยังไม่มีการแก้ไข/.test(await page.textContent(H + ' .bkvue-nochange').catch(() => '')), 'untouched: "ยังไม่มีการแก้ไข" (legacy\'s Changes box)');
const av = await page.evaluate(() => window.__avail.filter((a) => a.side === 'vue'));
ok(av.length > 0 && av.every((a) => a.q.exclude_booking_id === 'srv-6c'), 'GET /v1/availability leaves the booking\'s own seats out (exclude_booking_id)');

console.log('[c · the same change, Update: the same request as legacy]');
await page.fill(H + ' .bkvue-lead', T.lead);
await page.click(H + ' button.bkvue-pax-up.bkvue-pax-ad_fr');
await page.fill(H + ' .bkvue-notes', T.notes);
await page.waitForFunction(() => window.__quotes.filter((q) => q.side === 'vue').slice(-1)[0]?.body?.trips?.[0]?.pax?.ad_fr === 3, null, { timeout: 6000 }).catch(() => {});
await page.waitForTimeout(500);
const vueQuote = await page.evaluate(() => window.__quotes.filter((q) => q.side === 'vue').slice(-1)[0]?.body);
ok(JSON.stringify(vueQuote) === JSON.stringify(legacyQuote), 'POST /v1/quote body = legacy\'s while editing (trip id, bookingId, rate kept): ' + JSON.stringify(vueQuote) + (JSON.stringify(vueQuote) === JSON.stringify(legacyQuote) ? '' : '\n        legacy: ' + JSON.stringify(legacyQuote)));
await page.evaluate(() => { window.__plan = [{ refuse: { status: 500, code: 'test_stop', message: 'test stop' } }]; });
await page.click(H + ' .bkvue-confirm');
await page.waitForSelector(H + ' .bkvue-editask', { timeout: 4000 }).catch(() => {});
const vueLines = await page.evaluate((h) => [...document.querySelectorAll(h + ' .bkvue-editask .bkvue-change')].map((r) => {
  const lab = r.firstElementChild?.firstElementChild?.textContent.trim() || '';
  const texts = [...r.querySelectorAll(':scope > div:last-child > span')].map((s) => s.textContent.trim());
  return lab + ': ' + (texts[0] === 'ว่าง' ? '' : texts[0]) + ' → ' + (texts[2] === 'ว่าง' ? '' : texts[2]);
}), H);
ok(JSON.stringify(vueLines) === JSON.stringify(legacyLines), 'Review changes lists legacy\'s lines: ' + vueLines.join(' | ') + (JSON.stringify(vueLines) === JSON.stringify(legacyLines) ? '' : '\n        legacy: ' + legacyLines.join(' | ')));
await page.click(H + ' .bkvue-editask-yes');
await page.waitForFunction(() => window.__writes.some((w) => w.side === 'vue'), null, { timeout: 6000 }).catch(() => {});
await page.waitForTimeout(400);
const vueWrite = await page.evaluate(() => window.__writes.filter((w) => w.side === 'vue').slice(-1)[0]);
const same = !!vueWrite && !!legacyWrite && vueWrite.method === legacyWrite.method && vueWrite.p === legacyWrite.p && vueWrite.ifMatch === legacyWrite.ifMatch && J(vueWrite.body) === J(legacyWrite.body);
ok(same, 'Update sends legacy\'s request: method, path, If-Match, body' + (same ? ' · ' + vueWrite.method + ' ' + vueWrite.p + ' "' + vueWrite.ifMatch + '" ' + JSON.stringify(vueWrite.body)
  : '\n        vue:    ' + JSON.stringify(vueWrite) + '\n        legacy: ' + JSON.stringify(legacyWrite)));
ok(!!vueWrite && !('status' in vueWrite.body) && !('intent' in vueWrite.body) && Object.keys(vueWrite.body).sort().join(',') === 'leadPax,notes,passengers,trips', 'only what changed: leadPax, notes, the trips and the guest rows the extra adult re-typed (no status)');

console.log('[d · a refusal keeps the edits; a 409 *_anyway asks and resends; the yes returns to the detail]');
ok(await page.isVisible(H + ' .bkvue-form') && await page.inputValue(H + ' .bkvue-lead') === T.lead && await page.inputValue(H + ' .bkvue-notes') === T.notes, 'refused: the form stays, with the edits');
ok(await page.evaluate(() => window.__fails.some((f) => /Booking not saved · the form is back as you left it/.test(f))), 'refused: the server\'s red toast');
await page.evaluate(() => { window.__writes = []; window.__plan = [{ refuse: { status: 409, code: 'booking_closed', message: 'Booking BK-T6C01 is closed. Send edit_anyway: true to change it anyway' } }, {}]; });
dialogs.length = 0;
await page.click(H + ' .bkvue-confirm');
await page.waitForSelector(H + ' .bkvue-editask', { timeout: 4000 }).catch(() => {});
await page.click(H + ' .bkvue-editask-yes');
await page.waitForFunction(() => window.__writes.length >= 2, null, { timeout: 6000 }).catch(() => {});
await page.waitForTimeout(600);
const w2 = await page.evaluate(() => window.__writes.slice());
ok(dialogs.includes('confirm: Booking BK-T6C01 is closed. Send edit_anyway: true to change it anyway'), 'booking_closed: legacy\'s question (the server\'s message, SAVE_RULES)');
ok(w2.length === 2 && !w2[0].body.edit_anyway && w2[1].body.edit_anyway === true && J({ ...w2[1].body, edit_anyway: undefined }) === J(w2[0].body), 'resent once with edit_anyway: true, the same body');
await page.waitForSelector(H + ' .bkvc2-doc', { timeout: 6000 }).catch(() => {});
await page.waitForTimeout(500);
ok(!(await page.isVisible(H + ' .bkvue-form').catch(() => false)) && /Anna Weber/.test(await page.textContent(H + ' .bkvc2-doc').catch(() => '')), 'saved: back on the Vue detail, which read the booking again (Anna Weber)');
ok(await page.evaluate(() => window.__toasts.some((t) => t.title === 'อัปเดต booking แล้ว' && t.status === 'CONFIRMED')), 'legacy\'s toast: อัปเดต booking แล้ว · CONFIRMED');

console.log('[e · 409 stale_version, nothing changed, Save Draft]');
await vueEdit();
await page.fill(H + ' .bkvue-notes', 'typed while someone else saved');
await page.evaluate(() => { window.__writes = []; window.__fails = []; window.__db['srv-6c'].notes = 'changed at another desk'; window.__db['srv-6c'].version += 1; window.__plan = [{ refuse: { status: 409, code: 'stale_version', message: 'Booking changed since version 5' } }]; });
dialogs.length = 0;
await page.click(H + ' .bkvue-confirm');
await page.waitForSelector(H + ' .bkvue-editask', { timeout: 4000 }).catch(() => {});
await page.click(H + ' .bkvue-editask-yes');
await page.waitForFunction(() => window.__fails.length > 0, null, { timeout: 6000 }).catch(() => {});
await page.waitForTimeout(800);
ok(await page.evaluate(() => window.__fails.some((f) => /someone else changed it meanwhile/.test(f))) && dialogs.some((x) => /Someone else saved this booking/.test(x)), 'stale_version: legacy\'s refusal, then the offer to reload');
ok(await page.inputValue(H + ' .bkvue-notes') === 'changed at another desk', 'reloaded: the form shows the server\'s copy');
await page.evaluate(() => { window.__writes = []; window.__toasts = []; });
await page.click(H + ' .bkvue-confirm');
await page.waitForTimeout(700);
ok(await page.evaluate(() => window.__writes.length === 0 && window.__toasts.some((t) => /Nothing changed/.test(t.title))) && !(await page.isVisible(H + ' .bkvue-form').catch(() => false)), 'Update with nothing changed: no request, "Nothing changed", back to the detail');
await vueEdit();
await page.fill(H + ' .bkvue-notes', 'draft again');
await page.evaluate(() => { window.__writes = []; window.__plan = [{}, {}]; });
dialogs.length = 0;
await page.click(H + ' .bkvue-draft');
await page.waitForFunction(() => window.__writes.length >= 2, null, { timeout: 6000 }).catch(() => {});
await page.waitForTimeout(500);
const w3 = await page.evaluate(() => window.__writes.map((w) => w.method + ' ' + w.p + ' ' + JSON.stringify(w.body)));
ok(dialogs.some((x) => /ยืนยันลดสถานะเป็น quote\?/.test(x)) && w3.length === 2 && w3[0] === 'PATCH /v1/bookings/srv-6c {"notes":"draft again"}' && w3[1] === 'POST /v1/bookings/srv-6c/unconfirm {}',
  'Save Draft on a confirmed booking: legacy\'s question, then PATCH (no status) + POST /unconfirm: ' + w3.join(' | '));

console.log('[f · a booking the form cannot carry yet edits in legacy]');
await vueOpen('BK-T6C02');
ok((await page.textContent(H + ' .bkvue-edit')).trim() === 'Edit ↗' && /route upgrade/.test(await page.getAttribute(H + ' .bkvue-edit', 'title')), 'an upgraded booking: Edit ↗, the title says why');
await page.evaluate(() => { window.__opened = []; });
await page.click(H + ' .bkvue-edit');
await page.waitForTimeout(400);
ok(await page.evaluate(() => window.__opened.some((o) => o.detail === 'BK-T6C02')) && !(await page.isVisible(H + ' .bkvue-form').catch(() => false)), 'its Edit opens legacy Booking (laOpenBooking), no Vue form');

const real = errors.filter((e) => /^pageerror:|\[laVue\]/.test(e));
ok(real.length === 0, 'no page or Vue errors' + (real.length ? ': ' + real.slice(0, 3).join(' / ') : ''));
await close();
console.log(fails ? '\n✖ ' + fails + ' failed' : '\n✓ ผ่านทุกข้อ');
process.exit(fails ? 1 : 0);
