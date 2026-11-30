/* §vue6d · add-ons, split pickups and seat-lock draws against legacy's own code. Legacy's path on a save is
     bookingV2CommitBooking (its addOns / altPickups lines, taken out of the file as written) with bookingV2AddOnInfo as ops/84 lays the
     quote over it → js/ops/40-ops-bookings.js toServer (ops/71 O.vanZone for a private van) → planEdit for an edit;
   POST /v1/quote is js/ops/51-ops-quote.js buildRequest. The Vue path is body.ts / edit.ts. Both must send the same requests. */
import { describe, expect, it } from 'vitest';
import PICKUP from '../../../../allotment_v2/js/ops/00-ops-pickup.js?raw';
import BOOKINGS from '../../../../allotment_v2/js/ops/40-ops-bookings.js?raw';
import QUOTE from '../../../../allotment_v2/js/ops/51-ops-quote.js?raw';
import FORM from '../../../../allotment_v2/js/ops/71-ops-booking-form.js?raw';
import CALC from '../../../../allotment_v2/js/ops/84-ops-booking-calc.js?raw';
import INFO from '../../../../allotment_v2/js/booking/bookingV2AddOnInfo.js?raw';
import JMAX from '../../../../allotment_v2/js/booking/bookingV2LtJoinMax.js?raw';
import KIND from '../../../../allotment_v2/js/booking/bookingV2LtAddOnKind.js?raw';
import APPLY from '../../../../allotment_v2/js/booking/bookingV2LtRoutesApply.js?raw';
import VAN from '../../../../allotment_v2/js/booking/bookingV2TripPrivateVan.js?raw';
import PAXTOT from '../../../../allotment_v2/js/shared/bookingV2PaxTot.js?raw';
import COMMIT from '../../../../allotment_v2/js/booking/bookingV2CommitBooking.js?raw';
import APP from '../../../../allotment_v2/js/08-app.js?raw';
import { addOnsOut, commitAddOns, createBody, lockDrawsReq, newAltPickup, newDraft, newTrip, quoteBody, setLockDraw, tripVan } from './body';
import { draftOf, editLegacyReasons, editPlanOf, type EditBooking, type EditPlan } from './edit';
import type { AddOn, FormAgent, FormDraft, PickupArea, Quote } from './types';

type Bk = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
/** a piece of legacy source between two markers (legacy's own lines, run as written) */
function cut(src: string, from: string, to: string): string {
  const a = src.indexOf(from); const b = src.indexOf(to, a);
  if (a < 0 || b < 0) throw new Error('legacy source moved: ' + from);
  return src.slice(a, b);
}
const RT = { addOns: { longtail: { applies: ['r1'], byRoute: { r1: { join: { adult: 500, child: 300 }, charter: { price: 3000, capacity: 6 } } } }, privateTransfer: { r1: { PK: { van: 2500 } } } } };
const AREAS: Record<string, PickupArea> = { a_patong: { id: 'a_patong', name: 'Patong', zone: 'PK' }, a_kata: { id: 'a_kata', name: 'Kata', zone: 'PK' }, a_kl: { id: 'a_kl', name: 'Khao Lak', zone: 'KL' } };
const areaOf = (id: string | null | undefined) => (id ? AREAS[id] ?? null : null);

/** legacy, loaded once: the ops files on a window, the booking functions in one scope with what they read */
function legacy() {
  const holder: { newBooking: Bk | null } = { newBooking: null };
  let answer: unknown = null;
  const w: Record<string, unknown> = { bookingV2CalcQuote: () => ({}), _bkV2: holder };
  (globalThis as Record<string, unknown>)._bkV2 = holder;      // ops/84 reads the bare global (`window._bkV2 && _bkV2.newBooking`)
  const base: Record<string, unknown> = { enabled: () => true, reservedCode: () => true, locks: { serverIdFor: (id: string) => id, clientIdFor: (id: string) => id } };
  w.laOps = new Proxy(base, { get: (t, k: string) => (k in t ? t[k] : () => null), set: (t, k: string, v) => { t[k] = v; return true; } });
  const helpers = cut(APP, 'const PAX_K = ', '\nconst PAX_LBL') + '\n' + cut(APP, 'function bkPaxSum(o)', '\nfunction bkPaxSub') + '\n' + cut(APP, 'function bkAltPax(a)', '\n// แยกคนแบบ manual') + '\n'
    + cut(APP, 'function _rtNormalizeLongtail(lt)', '\n// Effective longtail price');
  const addOnsMap = cut(COMMIT, 'd.addOns.map(a => {', '\n    adjustments: Array.isArray(d.adjustments)').replace(/,\s*$/, '');
  const altMap = cut(COMMIT, 'Array.isArray(d.altPickups) ? d.altPickups.map(', '   // §altPickups · บางคนรับคนละที่').replace(/,\s*$/, '');
  const fns = new Function('_bkV2', 'bookingV2AddOnRT', 'bookingV2GetArea', 'window', [PAXTOT, INFO, JMAX, KIND, APPLY, VAN, helpers,
    'return { bookingV2AddOnInfo, bookingV2TripPrivateVan, commitAddOns: function(d){ var bookingV2AddOnInfo = window.bookingV2AddOnInfo; return ' + addOnsMap + '; },',
    '  commitAlt: function(d){ return ' + altMap + '; } };'].join('\n'))(holder, () => RT, areaOf, w) as {
    bookingV2AddOnInfo: unknown; bookingV2TripPrivateVan: unknown; commitAddOns: (d: Bk) => Bk[]; commitAlt: (d: Bk) => Bk[] };
  w.bookingV2AddOnInfo = fns.bookingV2AddOnInfo; w.bookingV2TripPrivateVan = fns.bookingV2TripPrivateVan;
  for (const src of [PICKUP, BOOKINGS, QUOTE]) new Function('window', src)(w);
  (w.laOpsQuote as { answered: () => unknown }).answered = () => answer;
  for (const src of [FORM, CALC]) new Function('window', src)(w);
  const B = (w.laOps as { bookings: { fromServer: (ob: unknown) => Bk; toServer: (bk: Bk, create: boolean) => Record<string, unknown>; planEdit: (bk: Bk, body: Record<string, unknown>) => EditPlan } }).bookings;
  return {
    B, buildRequest: (w.laOpsQuote as { buildRequest: (d: unknown, ctx: unknown) => { body: Record<string, unknown>; map: number[] } | null }).buildRequest,
    /** legacy's commit lines for this draft, with the server's quote answered for it (ops/84) */
    commit(d: Bk, q: Quote | null) {
      holder.newBooking = d;
      const req = q ? { map: [0, 1, 2, 3].slice(0, (d.trips || []).length), body: {} } : null;
      answer = q ? { key: 'k', req, quote: q } : null;
      try { return { addOns: fns.commitAddOns(d), altPickups: fns.commitAlt(d) }; } finally { holder.newBooking = null; answer = null; }
    },
  };
}
const L = legacy();
const canon = (v: unknown): unknown => Array.isArray(v) ? v.map(canon) : v && typeof v === 'object'
  ? Object.fromEntries(Object.keys(v as object).sort().map((k) => [k, canon((v as Record<string, unknown>)[k])])) : v;
const asJson = (v: unknown) => canon(JSON.parse(JSON.stringify(v)));
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

const agent: FormAgent = { id: 'a1', code: 'ATL', name: 'Atlas Tours', rate_type_id: 'rt1', pay_type: 'invoice', credit_days: 30, contract_version: 'v3' };
/** a draft with two trips: r1 (longtail, a van priced) and r2 (no longtail), add-ons, split pickups and a lock draw on r1 */
function draft(): FormDraft {
  const d = newDraft(new Date('2026-12-01T09:00:00'));
  Object.assign(d, { code: 'BK-26120009', agentId: 'a1', rateTypeRef: 'rt1', leadPax: 'Anna Schmidt', leadNationality: 'DE', pickupAreaId: 'a_patong', hotelName: 'Thavorn' });
  d.guides.english = true;
  const t1 = newTrip(new Date('2026-12-01T09:00:00')); Object.assign(t1, { routeId: 'r1', date: '2026-12-05', zone: 'PK' }); Object.assign(t1.pax, { ad_fr: 3, chd_fr: 2, foc_fr: 1 });
  const t2 = newTrip(new Date('2026-12-01T09:00:00')); Object.assign(t2, { routeId: 'r2', date: '2026-12-06', zone: 'PK' }); Object.assign(t2.pax, { ad_fr: 2 });
  t1.lockDrawSel = { L1: 2, L2: 0 };
  d.trips = [t1, t2];
  d.addOns = [{ type: 'longtail-join', qty: 1, jAd: 2, jChd: 2, note: ' meet at pier ' }, { type: 'longtail-charter', qty: 2 }, { type: 'transfer-r1-PK-van', qty: 1 }];
  d.altPickups = [
    { ...newAltPickup(), who: ' Max ', ad: 1, chd: 1, areaId: 'a_kata', zone: 'PK', place: ' Kata Palm ' },
    { ...newAltPickup(), who: 'Lina', areaId: 'a_kl', zone: 'KL', place: 'KL Resort', dropSame: false, dropAreaId: 'a_patong', dropZone: 'PK', dropPlace: ' Airport ' },
    { ...newAltPickup(), who: '', ad: 0, place: '' },          // nobody, nothing named: left out by the commit
  ];
  return d;
}
/** the server's quote for that draft (the add-ons it prices, the longtail routes and heads) */
function quoteOf(d: FormDraft): Quote {
  const lines = d.addOns.map((a) => ({ amount: a.type === 'longtail-join' ? 1600 : a.type === 'longtail-charter' ? 3000 * (a.qty || 1) : 2500 * (a.qty || 1) }));
  return { seat: 5000, add_on: lines.reduce((s, x) => s + x.amount, 0), foc_discount: 0, discount: 0, extra: 0, total: 0, trips: [{ subtotal: 3000 }, { subtotal: 2000 }], warnings: [],
    add_ons: lines, longtail: { routes: ['r1'], max_adults: 3, max_children: 2 } };
}
/** the booking legacy's commit builds from the draft (the fields of a plain booking as body.test's, plus the 6d ones) */
function committed(d: FormDraft, q: Quote | null) {
  const lg = { ...clone(d), trips: d.trips.map((t) => ({ ...clone(t), bookingMode: 'seat' })) } as Bk;
  const c = L.commit(lg, q);
  return {
    id: d.code, schemaVer: 2, createdBy: '', voucherRef: '', agentId: d.agentId, rateTypeRef: d.rateTypeRef,
    leadPax: d.leadPax, leadNationality: d.leadNationality, leadType: 'AD', leadFoc: false, leadPhone: '', leadEmail: '',
    attachments: [], pickupAreaId: d.pickupAreaId, pickupSelf: false, pickupArea: 'Patong', pickupZone: 'PK', hotelName: d.hotelName, roomNumber: '',
    dropoffSame: true, dropoffAreaId: d.pickupAreaId, dropoffArea: 'Patong', dropoffHotelName: d.hotelName, altPickups: c.altPickups,
    guides: { ...d.guides }, notes: '', passengers: [], specialMeals: { veg: 0, vegan: 0, halal: 0, allergies: '', allergyList: [] }, largeLuggage: 0, cashOnTour: null,
    trips: d.trips.map((t) => ({
      routeId: t.routeId, date: t.date, zone: t.zone, pax: { ...t.pax }, pickupTime: '', bookingMode: 'seat', charterBoatId: null, charterPriceMode: 'rate', charterPriceManual: 0, charterPriceNote: '',
      ovn: null, ovnReturnDate: '', ovnCharge: 0, ovnLeg: false, ovnOf: null, lockDrawSel: { ...(t.lockDrawSel || {}) },
      // legacy's draw step: one draw per source picked (bookingV2DrawLock gives what was asked)
      lockDraws: Object.entries(t.lockDrawSel || {}).filter(([, n]) => n > 0).map(([lockId, qty]) => ({ lockId, qty })),
    })),
    addOns: c.addOns, adjustments: [], focType: '', focApproval: null,
    paymentSnapshot: { method: 'credit', netDays: 30, source: 'contract', contractVersion: 'v3' }, status: 'confirmed', soldBy: null, priceMode: 'rate', manualTotal: null,
    staffId: null, staffPurpose: 'welfare', note: '', bookingDate: d.bookingDate, confirmedBy: '',
  };
}

describe('§vue6d · POST /v1/bookings = legacy commit → toServer', () => {
  it('add-ons (join with its heads and note, charter × 2, a private van), split pickups and a lock draw: same body as legacy', () => {
    const d = draft(); const q = quoteOf(d);
    for (const t of d.trips) if (tripVan(d, t)) t.zone = 'NoTransfer';      // the van's toggle (legacy bookingV2ToggleAddOn)
    const want = L.B.toServer(committed(d, q), true);
    const got = createBody(d, agent, 'confirm', areaOf, q);
    expect(asJson(got.addOns)).toEqual(asJson(want.addOns));
    expect(asJson(got.altPickups)).toEqual(asJson(want.altPickups));
    expect(asJson(got.trips)).toEqual(asJson(want.trips));
    expect(got.addOns).toEqual([
      { type: 'longtail-join', label: 'Longtail Join (2A + 2C)', amount: 1600, qty: 1, note: 'meet at pier', jAd: 2, jChd: 2 },
      { type: 'longtail-charter', label: 'Longtail Charter × 2 ลำ', amount: 6000, qty: 2 },
      { type: 'transfer-r1-PK-van', label: 'Transfer · Van PK', amount: 2500, qty: 1 },
    ]);
    const trips = got.trips as Record<string, unknown>[];
    expect(trips[0]!.lockDraws).toEqual({ L1: 2 });
    expect('zone' in trips[0]!).toBe(false);                                   // a private van's seat: the server's NoTransfer (Q44)
    expect(trips[1]!.zone).toBe('PK');
    expect((got.altPickups as unknown[]).length).toBe(2);
    expect((got.altPickups as Record<string, unknown>[])[1]).toEqual({ who: 'Lina', ad: 1, chd: 0, inf: 0, foc: 0, areaId: 'a_kl', area: 'Khao Lak', zone: 'KL', place: 'KL Resort',
      dropSame: false, dropAreaId: 'a_patong', dropArea: 'Patong', dropZone: 'PK', dropPlace: 'Airport' });
  });
  it('the join for nobody, and longtail lines when no trip route has longtail, are left out (§ltStale) as legacy', () => {
    const d = draft(); d.addOns[0]!.jAd = 0; d.addOns[0]!.jChd = 0;
    const q = quoteOf(d);
    expect(asJson(createBody(d, agent, 'confirm', areaOf, q).addOns)).toEqual(asJson(L.B.toServer(committed(d, q), true).addOns));
    expect((createBody(d, agent, 'confirm', areaOf, q).addOns as { type: string }[]).map((a) => a.type)).toEqual(['longtail-charter', 'transfer-r1-PK-van']);
    const q2 = { ...q, longtail: { routes: [], max_adults: 0, max_children: 0 } };
    expect((commitAddOns(d, q2)).map((a) => a.type)).toEqual(['transfer-r1-PK-van']);
  });
  it('the join with no heads typed counts every adult and child on the longtail routes', () => {
    const d = draft(); d.addOns = [{ type: 'longtail-join', qty: 1 }];
    const q = quoteOf(d);
    expect(asJson(createBody(d, agent, 'confirm', areaOf, q).addOns)).toEqual(asJson(L.B.toServer(committed(d, q), true).addOns));
    expect((createBody(d, agent, 'confirm', areaOf, q).addOns as AddOn[])[0]!.label).toBe('Longtail Join (3A + 2C)');
  });
});

describe('§vue6d · POST /v1/quote = legacy buildRequest', () => {
  it('the add-ons (type, qty, the join\'s heads) and the van seat\'s zone left out, as legacy', () => {
    const d = draft();
    for (const t of d.trips) if (tripVan(d, t)) t.zone = 'NoTransfer';
    const lg = { ...clone(d), trips: d.trips.map((t) => ({ ...clone(t), bookingMode: 'seat', charterBoatId: null, charterPriceMode: 'rate', charterPriceManual: 0, charterPriceNote: '', ovn: null, ovnCharge: 0, ovnLeg: false })),
      priceMode: 'rate', staffPurpose: 'welfare', passengers: [], adjustments: [] };
    const want = L.buildRequest(lg, {});
    const got = quoteBody(d);
    expect(JSON.stringify(got!.body)).toBe(JSON.stringify(want!.body));
    expect(got!.body.addOns).toEqual([{ type: 'longtail-join', qty: 1, jAd: 2, jChd: 2 }, { type: 'longtail-charter', qty: 2 }, { type: 'transfer-r1-PK-van', qty: 1 }]);
  });
  it('POST /v1/quote/lock-draws: seat trips with heads, the agent, the edited booking (ops/71 ldRequest)', () => {
    const d = draft(); d.trips[1]!.pax.ad_fr = 0;
    expect(lockDrawsReq(d)!.body).toEqual({ agentId: 'a1', trips: [{ routeId: 'r1', date: '2026-12-05', pax: { ad_fr: 3, chd_fr: 2, foc_fr: 1 } }] });
    expect(lockDrawsReq(d, 'srv-9')!.body.bookingId).toBe('srv-9');
    d.agentId = null; expect(lockDrawsReq(d)).toBeNull();
  });
  it('a draw stays within the source and the trip\'s heads (legacy bookingV2SetTripLockDraw)', () => {
    const t = draft().trips[0]!; t.lockDrawSel = { L1: 2 };
    setLockDraw(t, 'L2', 9, 10);  expect(t.lockDrawSel).toEqual({ L1: 2, L2: 4 });          // 6 heads, 2 drawn elsewhere
    setLockDraw(t, 'L1', 5, 3);   expect(t.lockDrawSel).toEqual({ L1: 2, L2: 4 });          // within the 6 heads: L1 stays at 2
    setLockDraw(t, 'L2', 0, 10);  expect(t.lockDrawSel).toEqual({ L1: 2 });
  });
});

/* ── Edit ── */
function server(): EditBooking {
  return {
    id: 'srv-6', external_id: 'BK-26120006', code: 'BK-26120006', version: 2, status: 'confirmed', agent_id: 'a1', rate_type_ref: 'rt1', price_mode: 'rate',
    voucher_ref: '', booking_date: '2026-12-01', created_by: 'mai', confirmed_by: 'Mai K', lead_pax: 'Anna Schmidt', lead_nationality: 'DE', lead_type: 'AD', lead_foc: false, lead_phone: '', lead_email: '',
    pickup_area_id: 'a_patong', pickup_area: 'Patong', pickup_zone: 'PK', pickup_self: false, hotel_name: 'Thavorn', room_number: '', dropoff_same: true, dropoff_area_id: 'a_patong', dropoff_area: 'Patong',
    dropoff_hotel_name: 'Thavorn', large_luggage: 0, notes: '', guide_english: true, guide_russian: false, guide_chinese: false, guide_other_lang: '',
    special_meals_veg: 0, special_meals_vegan: 0, special_meals_halal: 0, special_meals_allergies: '', allergy_list: [], cash_on_tour_amount: null, foc_type: null, foc_reason: null, total: 9000,
    ...({ payment_method: 'credit', payment_net_days: 30, payment_source: 'contract', payment_contract_version: 'v3', schema_ver: 2, staff_purpose: 'welfare', note: '' } as object),
    trips: [
      { id: 't1', route_id: 'r1', service_date: '2026-12-05', booking_mode: 'seat', pax: { ad_fr: 3, chd_fr: 2 }, zone: 'PK', pickup_text: '07:30', pickup_time: '07:30', thai_passengers: null, ovn_charge: 0,
        charter_price_mode: 'rate', charter_price_manual: 0, charter_price_note: '', lock_draws: { L1: 2 } },
      { id: 't2', route_id: 'r2', service_date: '2026-12-06', booking_mode: 'seat', pax: { ad_fr: 2 }, zone: 'PK', pickup_text: '08:00', pickup_time: '08:00', thai_passengers: null, ovn_charge: 0,
        charter_price_mode: 'rate', charter_price_manual: 0, charter_price_note: '' },
    ],
    passengers: [], adjustments: [], attachments: [],
    add_ons: [{ type: 'longtail-join', label: 'Longtail Join (3A + 2C)', amount: 2100, qty: 1, note: 'meet at pier', join_adults: 3, join_children: 2 }],
    alt_pickups: [{ who: 'Max', ad: 1, chd: 1, inf: 0, foc: 0, area_id: 'a_kata', area: 'Kata', zone: 'PK', place: 'Kata Palm', drop_same: true, drop_area_id: null, drop_area: '', drop_zone: '', drop_place: '' }],
  };
}
const ectx = (q: Quote | null) => ({ areaOf, intent: 'confirm' as const, origCreatedBy: 'mai', origConfirmedBy: 'Mai K', login: 'Desk', agentOf: (id: string | null) => (id === 'a1' ? agent : null), quote: q });
/** the quote for an edited draft: the join priced as saved (2,100), the others as quoteOf */
const quoteEd = (d: FormDraft): Quote => ({ ...quoteOf(d), add_ons: d.addOns.map((a) => ({ amount: a.type === 'longtail-join' ? 2100 : a.type === 'longtail-charter' ? 3000 * (a.qty || 1) : 2500 * (a.qty || 1) })) });
function legacyPlan(change: (bk: Bk) => void): EditPlan {
  const bk = L.B.fromServer(clone(server()));
  change(bk);
  // the commit rebuilds the add-on and split-pickup lines from the form (as the save does)
  const vd = draftOf(server()); vd.addOns = clone(bk.addOns); vd.altPickups = clone(bk.altPickups);
  vd.trips.forEach((t, i) => { t.pax = { ...t.pax, ...bk.trips[i]?.pax }; });
  const c = L.commit({ ...bk, trips: bk.trips }, quoteEd(vd));
  bk.addOns = c.addOns; bk.altPickups = c.altPickups;
  bk.trips.forEach((t: Bk) => { t.lockDraws = Object.entries(t.lockDrawSel || {}).filter(([, n]) => +(n as number) > 0).map(([lockId, qty]) => ({ lockId, qty })); });
  return L.B.planEdit(bk, L.B.toServer(bk, false));
}
function vuePlan(change: (d: FormDraft) => void): EditPlan {
  const orig = draftOf(server()); const d = clone(orig);
  change(d);
  return editPlanOf(orig, d, ectx(quoteEd(d)));
}

describe('§vue6d · Edit: the request legacy planEdit asks for the same change', () => {
  it('the untouched booking (an add-on, a split pickup, a lock draw) sends nothing, as legacy', () => {
    expect(vuePlan(() => {})).toEqual({ patch: {} });
    expect(legacyPlan(() => {})).toEqual({ patch: {} });
  });
  it('the draft carries them', () => {
    const d = draftOf(server());
    expect(d.addOns).toEqual([{ type: 'longtail-join', label: 'Longtail Join (3A + 2C)', amount: 2100, qty: 1, note: 'meet at pier', jAd: 3, jChd: 2 }]);
    expect(d.altPickups[0]).toMatchObject({ who: 'Max', ad: 1, chd: 1, qty: 2, areaId: 'a_kata', area: 'Kata', zone: 'PK', place: 'Kata Palm', dropSame: true });
    expect(d.trips[0]!.lockDrawSel).toEqual({ L1: 2 });
  });
  const cases: [string, (bk: Bk) => void, (d: FormDraft) => void, (p: EditPlan) => void][] = [
    ['the join\'s heads: PATCH {addOns}', (bk) => { bk.addOns[0].jAd = 2; }, (d) => { d.addOns[0]!.jAd = 2; },
      (p) => expect(Object.keys((p as { patch: object }).patch)).toEqual(['addOns'])],
    ['a longtail charter ticked', (bk) => { bk.addOns.push({ type: 'longtail-charter', qty: 1 }); }, (d) => { d.addOns.push({ type: 'longtail-charter', qty: 1 }); }, () => {}],
    ['a private van ticked: the van line, and its seat sends no zone', (bk) => { bk.addOns.push({ type: 'transfer-r1-PK-van', qty: 1 }); bk.trips[0].zone = 'NoTransfer'; },
      (d) => { d.addOns.push({ type: 'transfer-r1-PK-van', qty: 1 }); d.trips[0]!.zone = 'NoTransfer'; },
      (p) => { const P = (p as { patch: Record<string, unknown> }).patch; expect(Object.keys(P).sort()).toEqual(['addOns', 'trips']); expect('zone' in (P.trips as Record<string, unknown>[])[0]!).toBe(false); }],
    ['the add-on removed: PATCH {addOns: []}', (bk) => { bk.addOns = []; }, (d) => { d.addOns = []; }, (p) => expect(p).toEqual({ patch: { addOns: [] } })],
    ['a split pickup\'s place: PATCH /alt-pickups/0', (bk) => { bk.altPickups[0].place = 'Kata Beach'; }, (d) => { d.altPickups[0]!.place = 'Kata Beach'; },
      (p) => expect(p).toEqual({ item: { method: 'PATCH', path: '/alt-pickups/0', body: { place: 'Kata Beach' } } })],
    ['a split pickup added: POST /alt-pickups', (bk) => { bk.altPickups.push({ who: 'Lina', ad: 1, chd: 0, inf: 0, foc: 0, qty: 1, areaId: 'a_kl', zone: 'KL', place: 'KL Resort', dropSame: true }); },
      (d) => { d.altPickups.push({ ...newAltPickup(), who: 'Lina', areaId: 'a_kl', zone: 'KL', place: 'KL Resort' }); },
      (p) => expect('item' in p && p.item.method === 'POST' && p.item.path === '/alt-pickups').toBe(true)],
    ['the split pickup removed: DELETE /alt-pickups/0', (bk) => { bk.altPickups = []; }, (d) => { d.altPickups = []; },
      (p) => expect(p).toEqual({ item: { method: 'DELETE', path: '/alt-pickups/0', body: {} } })],
    ['a lock draw changed: PATCH /trips/t1 {lockDraws}', (bk) => { bk.trips[0].lockDrawSel = { L1: 3 }; }, (d) => { d.trips[0]!.lockDrawSel = { L1: 3 }; },
      (p) => expect(p).toEqual({ item: { method: 'PATCH', path: '/trips/t1', body: { lockDraws: { L1: 3 } } } })],
    ['the lock draw released: PATCH /trips/t1 {lockDraws: null}', (bk) => { bk.trips[0].lockDrawSel = {}; }, (d) => { d.trips[0]!.lockDrawSel = {}; },
      (p) => expect(p).toEqual({ item: { method: 'PATCH', path: '/trips/t1', body: { lockDraws: null } } })],
  ];
  for (const [name, lg, vu, more] of cases) {
    it(name, () => {
      const want = legacyPlan(lg), got = vuePlan(vu);
      expect(asJson(got)).toEqual(asJson(want));
      expect(got).not.toEqual({ patch: {} });
      more(got);
    });
  }
  it('add-ons, split pickups and lock draws no longer send the edit to legacy', () => {
    expect(editLegacyReasons(server())).toEqual([]);
    const b = server(); b.external_id = 'b2c_LOV-1_1';
    expect(editLegacyReasons(b)).toEqual(['Love Kingdom (B2C) booking']);
  });
  it('the review line of a saved add-on before the quote answers: its saved label and amount', () => {
    const d = draftOf(server());
    expect(addOnsOut(commitAddOns(d, null))).toEqual([{ type: 'longtail-join', label: 'Longtail Join (3A + 2C)', amount: 2100, qty: 1, note: 'meet at pier', jAd: 3, jChd: 2 }]);
  });
});
