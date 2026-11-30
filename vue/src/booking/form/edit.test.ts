/* §vue6c · Edit: the request an edit sends against legacy's own code. Legacy's path is js/ops/40-ops-bookings.js as it runs on a save:
   fromServer(the server's booking) → the person's change on that booking → toServer(bk, false) → planEdit(bk, body) (§targetedWrites).
   The Vue path is draftOf(the same booking) → the same change on the form → editPlanOf. Both must ask the same request. */
import { describe, expect, it } from 'vitest';
import PICKUP from '../../../../allotment_v2/js/ops/00-ops-pickup.js?raw';
import BOOKINGS from '../../../../allotment_v2/js/ops/40-ops-bookings.js?raw';
import QUOTE from '../../../../allotment_v2/js/ops/51-ops-quote.js?raw';
import { draftOf, editDiff, editLegacyReasons, editPlanOf, focReasonSplit, planEdit, statusCommand, type EditBooking, type EditPlan } from './edit';
import { newTrip, quoteBody } from './body';
import type { FormAgent, FormDraft, PickupArea } from './types';

type Bk = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
interface Legacy { fromServer: (ob: unknown) => Bk; toServer: (bk: Bk, create: boolean) => Record<string, unknown>; planEdit: (bk: Bk, body: Record<string, unknown>) => EditPlan;
  buildRequest: (d: unknown, ctx: unknown) => { body: Record<string, unknown>; map: number[] } | null }
function legacy(): Legacy {
  const w: Record<string, unknown> = { bookingV2CalcQuote: () => ({}) };
  const base: Record<string, unknown> = { enabled: () => true, reservedCode: () => false, vanZone: (_b: unknown, t: { zone?: string }) => t.zone };
  w.laOps = new Proxy(base, { get: (t, k: string) => (k in t ? t[k] : () => null), set: (t, k: string, v) => { t[k] = v; return true; } });
  for (const src of [PICKUP, BOOKINGS, QUOTE]) new Function('window', src)(w);
  const B = (w.laOps as { bookings: Legacy }).bookings;
  return { fromServer: B.fromServer, toServer: B.toServer, planEdit: B.planEdit, buildRequest: (w.laOpsQuote as { buildRequest: Legacy['buildRequest'] }).buildRequest };
}
const L = legacy();
const canon = (v: unknown): unknown => Array.isArray(v) ? v.map(canon) : v && typeof v === 'object'
  ? Object.fromEntries(Object.keys(v as object).sort().map((k) => [k, canon((v as Record<string, unknown>)[k])])) : v;
const asJson = (v: unknown) => canon(JSON.parse(JSON.stringify(v)));
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

const AREAS: Record<string, PickupArea> = { a_patong: { id: 'a_patong', name: 'Patong', zone: 'PK' }, a_kata: { id: 'a_kata', name: 'Kata', zone: 'PK' } };
const areaOf = (id: string | null | undefined) => (id ? AREAS[id] ?? null : null);
const agent: FormAgent = { id: 'a1', code: 'ATL', name: 'Atlas Tours', rate_type_id: 'rt1', pay_type: 'invoice', credit_days: 30, contract_version: 'v3' };
const ctx = { areaOf, intent: 'confirm' as const, origCreatedBy: 'mai', origConfirmedBy: 'Mai K', login: 'Test Desk', agentOf: (id: string | null) => (id === 'a1' ? agent : null) };

/** a server booking as GET /v1/bookings/{id} answers it: every column the edit reads filled, as the server keeps a booking made by the form */
function server(): EditBooking {
  return {
    id: 'srv-1', external_id: 'BK-26120001', code: 'BK-26120001', version: 4, status: 'confirmed', agent_id: 'a1', rate_type_ref: 'rt1', price_mode: 'rate',
    voucher_ref: 'VC-77', booking_date: '2026-12-01', created_by: 'mai', confirmed_by: 'Mai K',
    lead_pax: 'Anna Schmidt', lead_nationality: 'DE', lead_type: 'AD', lead_foc: false, lead_phone: '+49 1', lead_email: 'anna@x.de',
    pickup_area_id: 'a_patong', pickup_area: 'Patong', pickup_zone: 'PK', pickup_self: false, hotel_name: 'Thavorn Beach', room_number: 'A-205',
    dropoff_same: true, dropoff_area_id: 'a_patong', dropoff_area: 'Patong', dropoff_hotel_name: 'Thavorn Beach', large_luggage: 1, notes: 'VIP family',
    guide_english: true, guide_russian: false, guide_chinese: false, guide_other_lang: '',
    special_meals_veg: 1, special_meals_vegan: 0, special_meals_halal: 0, special_meals_allergies: 'no spicy', allergy_list: [{ name: 'Peanut', qty: 2 }],
    cash_on_tour_amount: null, cash_on_tour_currency: null, cash_on_tour_handling: null, cash_on_tour_note: null,
    foc_type: null, foc_reason: null, total: 5000,
    ...({ payment_method: 'credit', payment_net_days: 30, payment_source: 'contract', payment_contract_version: 'v3', schema_ver: 2, staff_purpose: 'welfare', note: '' } as object),
    trips: [
      { id: 't1', route_id: 'r1', service_date: '2026-12-05', booking_mode: 'seat', pax: { ad_fr: 2, chd_fr: 1 }, zone: 'PK', pickup_text: '07:30-07:45', pickup_time: '07:30', pickup_time_end: '07:45', pickup_at_pier: false,
        thai_passengers: null, ovn: null, ovn_charge: 0, charter_price_mode: 'rate', charter_price_manual: 0, charter_price_note: '' },
      { id: 't2', route_id: 'r2', service_date: '2026-12-06', booking_mode: 'seat', pax: { ad_fr: 2, chd_fr: 1 }, zone: 'PK', pickup_text: null, pickup_time: '08:00', pickup_time_end: null, pickup_at_pier: false,
        thai_passengers: { adults: 0, children: 0, infants: 0, free_of_charge: 0 }, ovn: null, ovn_charge: 0, charter_price_mode: 'rate', charter_price_manual: 0, charter_price_note: '' },
    ],
    passengers: [{ name: 'Max Schmidt', nationality: 'DE', type: 'AD', foc: false }],
    adjustments: [{ kind: 'discount', mode: 'percent', value: 10, label: 'Promo', note: 'boss ok' }],
    attachments: [{ id: 'att1', name: 'v.pdf', mime: 'application/pdf', size: 1000, kind: 'upload' }],
    add_ons: [], alt_pickups: [],
  };
}
function legacyPlan(change: (bk: Bk) => void): EditPlan {
  const bk = L.fromServer(clone(server()));
  change(bk);
  return L.planEdit(bk, L.toServer(bk, false));
}
function vuePlan(change: (d: FormDraft) => void): EditPlan {
  const orig = draftOf(server());
  const d = clone(orig);
  change(d);
  return editPlanOf(orig, d, ctx);
}

describe('server booking → draft → no change: nothing to send', () => {
  it('the untouched form plans an empty PATCH, as legacy does for the untouched booking', () => {
    expect(vuePlan(() => {})).toEqual({ patch: {} });
    expect(legacyPlan(() => {})).toEqual({ patch: {} });
  });
  it('the draft carries the booking\'s values', () => {
    const d = draftOf(server());
    expect(d).toMatchObject({ code: 'BK-26120001', agentId: 'a1', rateTypeRef: 'rt1', leadPax: 'Anna Schmidt', pickupAreaId: 'a_patong', hotelName: 'Thavorn Beach', dropoffSame: true, largeLuggage: 1, cashOnTour: null });
    expect(d.trips.map((t) => [t.opsTripId, t.routeId, t.date, t.pickupTime, t.pax.ad_fr, t.pax.chd_fr])).toEqual([['t1', 'r1', '2026-12-05', '07:30-07:45', 2, 1], ['t2', 'r2', '2026-12-06', '08:00', 2, 1]]);
    expect(d.trips[1]!.nat).toEqual({ ad: 0, chd: 0, inf: 0, foc: 0 });
    expect(d.specialMeals).toEqual({ veg: 1, vegan: 0, halal: 0, allergies: 'no spicy', allergyList: [{ name: 'Peanut', qty: 2 }] });
    expect(d.adjustments).toEqual([{ kind: 'discount', mode: 'percent', value: 10, label: 'Promo', note: 'boss ok' }]);
  });
});

describe('the edit asks what legacy planEdit asks for the same change', () => {
  const cases: [string, (bk: Bk) => void, (d: FormDraft) => void, (p: EditPlan) => void][] = [
    ['lead name: PATCH {leadPax}', (bk) => { bk.leadPax = 'Anna Weber'; }, (d) => { d.leadPax = 'Anna Weber'; },
      (p) => expect(p).toEqual({ patch: { leadPax: 'Anna Weber' } })],
    ['pax on one trip: PATCH /trips/t1 with its pax', (bk) => { bk.trips[0].pax.ad_fr = 3; }, (d) => { d.trips[0]!.pax.ad_fr = 3; },
      (p) => expect(p).toEqual({ item: { method: 'PATCH', path: '/trips/t1', body: { pax: { ad_fr: 3, chd_fr: 1 } } } })],
    ['pickup area, hotel and room: the header fields, drop-off following', (bk) => {
      Object.assign(bk, { pickupAreaId: 'a_kata', pickupArea: 'Kata', pickupZone: 'PK', hotelName: 'Kata Palm', roomNumber: 'B-1', dropoffAreaId: 'a_kata', dropoffArea: 'Kata', dropoffHotelName: 'Kata Palm' });
    }, (d) => { Object.assign(d, { pickupAreaId: 'a_kata', hotelName: 'Kata Palm', roomNumber: 'B-1' }); }, () => {}],
    ['a typed pickup time on a trip', (bk) => { bk.trips[1].pickupTime = '08.10 a.m.'; }, (d) => { d.trips[1]!.pickupTime = '08.10 a.m.'; d.trips[1]!.pickupTimeEdited = true; },
      (p) => expect(p).toEqual({ item: { method: 'PATCH', path: '/trips/t2', body: { pickupTime: '08:10', pickup_text: '08.10 a.m.' } } })],
    ['add a trip: POST /trips', (bk) => {
      bk.trips.push({ routeId: 'r3', date: '2026-12-07', zone: 'PK', pax: { ad_fr: 1 }, pickupTime: '', bookingMode: 'seat', ovnCharge: 0, charterPriceMode: 'rate', charterPriceManual: 0, charterPriceNote: '' });
    }, (d) => { const t = newTrip(); Object.assign(t, { routeId: 'r3', date: '2026-12-07' }); t.pax.ad_fr = 1; d.trips.push(t); },
      (p) => expect('item' in p && p.item.method === 'POST' && p.item.path === '/trips').toBe(true)],
    ['remove a trip: DELETE /trips/t2', (bk) => { bk.trips.splice(1, 1); }, (d) => { d.trips.splice(1, 1); },
      (p) => expect(p).toEqual({ item: { method: 'DELETE', path: '/trips/t2', body: {} } })],
    ['add an extra charge: POST /adjustments', (bk) => { bk.adjustments.push({ kind: 'extra', mode: 'amount', value: 300, label: 'Extra charge', note: '' }); },
      (d) => { d.adjustments.push({ kind: 'extra', mode: 'amount', value: 300, label: 'Extra charge', note: '' }); },
      (p) => expect(p).toEqual({ item: { method: 'POST', path: '/adjustments', body: { kind: 'extra', mode: 'amount', value: 300, label: 'Extra charge' } } })],
    ['change a discount: PATCH /adjustments/0', (bk) => { bk.adjustments[0].value = 15; }, (d) => { d.adjustments[0]!.value = 15; },
      (p) => expect(p).toEqual({ item: { method: 'PATCH', path: '/adjustments/0', body: { value: 15 } } })],
    ['remove the discount: DELETE /adjustments/0', (bk) => { bk.adjustments = []; }, (d) => { d.adjustments = []; }, () => {}],
    ['FOC: a FOC head, its type and reason (one PATCH: header + the trips whole)', (bk) => {
      bk.trips[0].pax.foc_fr = 1; bk.focType = 'guide'; bk.focReason = 'ไกด์ / Tour Leader · Mr. Lee';
    }, (d) => { d.trips[0]!.pax.foc_fr = 1; d.focType = 'guide'; d.focReason = ' Mr. Lee '; },
      (p) => { expect('patch' in p && Object.keys(p.patch).sort()).toEqual(['focReason', 'focType', 'trips']); }],
    ['two changes in one save stay ONE PATCH (lead + a trip\'s date)', (bk) => { bk.leadPax = 'X'; bk.trips[1].date = '2026-12-08'; },
      (d) => { d.leadPax = 'X'; d.trips[1]!.date = '2026-12-08'; }, (p) => { expect('patch' in p && Object.keys(p.patch).sort()).toEqual(['leadPax', 'trips']); }],
    ['an allergy added, a document removed, guides and dietary', (bk) => {
      bk.specialMeals.allergyList.push({ name: 'Egg', qty: 1 }); bk.attachments = []; bk.guides.russian = true; bk.specialMeals.halal = 2;
    }, (d) => { d.specialMeals.allergyList.push({ name: 'Egg', qty: 1 }); d.attachments = []; d.guides.russian = true; d.specialMeals.halal = 2; }, () => {}],
    ['cash on tour switched on', (bk) => { bk.cashOnTour = { amount: 1500, currency: 'USD', handling: 'separate', note: 'longtail' }; },
      (d) => { d.cashOnTour = { amount: 1500, currency: 'USD', handling: 'separate', note: ' longtail ' }; }, () => {}],
    ['a named guest', (bk) => { bk.passengers.push({ name: 'Lina', nationality: 'TH', type: 'CHD', foc: false }); },
      (d) => { d.passengers.push({ name: 'Lina', nationality: 'TH', type: 'CHD', foc: false }); }, (p) => expect(Object.keys((p as { patch: object }).patch)).toEqual(['passengers'])],
  ];
  for (const [name, lg, vu, more] of cases) {
    it(name, () => {
      const want = legacyPlan(lg), got = vuePlan(vu);
      expect(asJson(got)).toEqual(asJson(want));
      expect(got).not.toEqual({ patch: {} });
      more(got);
    });
  }
  it('no base (a saved pickup the reader cannot read): the whole body, as legacy\'s baseFor', () => {
    const orig = draftOf(server()); orig.trips[0]!.pickupTime = 'soon';
    const d = clone(orig); d.trips[0]!.pickupTime = '07:30'; d.leadPax = 'Y';
    const p = editPlanOf(orig, d, ctx);
    expect('patch' in p && p.patch.leadPax === 'Y' && Array.isArray(p.patch.trips) && 'notes' in p.patch).toBe(true);
    expect(planEdit(null, { a: 1 })).toEqual({ patch: { a: 1 } });
  });
});

describe('statuses, quote and the rest', () => {
  it('a PATCH sends no status; the button\'s status is the server\'s command (ops/40 saveNow)', () => {
    expect(statusCommand('confirm', 'quote')).toBe('confirm');
    expect(statusCommand('confirm', 'confirmed')).toBeNull();
    expect(statusCommand('quote', 'confirmed')).toBe('unconfirm');
    expect(statusCommand('quote', 'pending_approval')).toBe('unconfirm');
    expect(statusCommand('quote', 'quote')).toBeNull();
    const p = vuePlan((d) => { d.leadPax = 'Z'; });
    expect(JSON.stringify(p)).not.toMatch(/"status"|"intent"/);
  });
  it('POST /v1/quote while editing = legacy buildRequest with ctx.editing (trip ids, bookingId, rate kept)', () => {
    const ob = server();
    const bk = L.fromServer(clone(ob));
    bk._rtKeep = { mode: 'keep' };
    const want = L.buildRequest(bk, { editing: { opsId: 'srv-1' } });
    const d = draftOf(ob);
    const got = quoteBody(d, { bookingId: 'srv-1' });
    expect(JSON.stringify(got!.body)).toBe(JSON.stringify(want!.body));
    expect(got!.body).toMatchObject({ bookingId: 'srv-1', rate: 'kept' });
  });
  it('the FOC reason back into type + note (legacy focReasonSplit)', () => {
    expect(focReasonSplit('guide', 'ไกด์ / Tour Leader · Mr. Lee')).toEqual({ type: 'guide', note: 'Mr. Lee' });
    expect(focReasonSplit('', 'Fam trip · ATL')).toEqual({ type: 'fam', note: 'ATL' });
    expect(focReasonSplit('', 'old guide free')).toEqual({ type: 'guide', note: 'old guide free' });
  });
  it('the "what changed" lines (legacy bookingV2EditDiff)', () => {
    const o = draftOf(server()), d = clone(o);
    d.leadPax = 'Anna Weber'; d.trips[0]!.pax.ad_fr = 3; d.pickupSelf = true;
    const nm = { agent: (x: string) => x, rate: (x: string) => x, area: (x: string) => AREAS[x]?.name || x, route: (x: string) => x };
    const L2 = editDiff(o, d, nm, { was: 5000, now: 6000, drift: false });
    expect(L2.map((x) => x.lab)).toEqual(['ชื่อลูกค้า', 'ทริป 1 · จำนวนคน', 'ขารับ', 'ยอดรวม']);
    expect(L2[1]).toMatchObject({ from: '2 AD · 1 CHD', to: '3 AD · 1 CHD', chip: '+1 pax' });
    expect(editDiff(o, clone(o), nm, { was: 5000, now: 5000, drift: false })).toEqual([]);
  });
});

describe('which bookings still edit in legacy', () => {
  const t0 = () => server().trips![0]!;
  it('a plain seat booking edits in Vue', () => expect(editLegacyReasons(server())).toEqual([]));
  const cases: [string, Partial<EditBooking> | ((b: EditBooking) => void), string][] = [
    ['route upgrade', (b) => { b.trips![0] = { ...t0(), operations: { upgrade: { from_route_id: 'r1', to_route_id: 'r9' } } }; }, 'route upgrade'],
    ['plain pax kind', (b) => { b.trips![0] = { ...t0(), pax: { ad: 2 } }; }, 'a pax kind the form has no box for'],
    ['B2C', { external_id: 'b2c_LOV-1_1' }, 'Love Kingdom (B2C) booking'],
    ['B2C order line', { order_lines: [{}] }, 'Love Kingdom (B2C) booking'],
    ['an upgraded overnight trip', (b) => { b.trips![0] = { ...t0(), ovn: 'return', operations: { upgrade: { from_route_id: 'r1', to_route_id: 'r9' } } }; }, 'route upgrade'],
  ];
  for (const [name, ch, why] of cases) {
    it(name, () => {
      const b = server();
      if (typeof ch === 'function') ch(b); else Object.assign(b, ch);
      expect(editLegacyReasons(b)).toEqual([why]);
    });
  }
  it('§vue6e · a charter, a manual price, a house account and an overnight trip edit in Vue', () => {
    for (const ch of [(b: EditBooking) => { b.trips![0] = { ...t0(), booking_mode: 'charter', charter_boat_id: 'b1', charter_price_mode: 'manual' }; },
      (b: EditBooking) => { b.price_mode = 'manual'; b.manual_total = 3000; }, (b: EditBooking) => { b.is_company = true; b.company_purpose = 'pr_foc'; },
      (b: EditBooking) => { b.staff_id = 's1'; b.is_internal = true; }, (b: EditBooking) => { b.sold_by = 's9'; }, (b: EditBooking) => { b.trips![0] = { ...t0(), ovn: 'return', ovn_charge: 500 }; }]) {
      const b = server(); ch(b); expect(editLegacyReasons(b)).toEqual([]);
    }
  });
  it('a zero OVN charge is not one; add-ons, split pickups and lock draws (§vue6d) edit in Vue', () => {
    const b = server(); b.trips![0] = { ...t0(), lock_draws: { L1: 2 }, ovn_charge: 0 }; b.add_ons = [{ type: 'longtail-join' }]; b.alt_pickups = [{ who: 'x' }];
    expect(editLegacyReasons(b)).toEqual([]);
  });
});
