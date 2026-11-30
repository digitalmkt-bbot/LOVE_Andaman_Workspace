/* §vue6e · charter trips, the manual price and the house accounts against legacy's own code. Legacy's path on a save is
     bookingV2CommitBooking (its trip charter lines and its header lines, taken out of the file as written) → js/ops/40-ops-bookings.js
     toServer → planEdit for an edit; POST /v1/quote is js/ops/51-ops-quote.js buildRequest; the agent's rules are
     bookingV2ApplyAgentRules and bookingV2SetBookingField's hooks. The Vue path is body.ts / edit.ts. Both must send the same requests. */
import { describe, expect, it } from 'vitest';
import PICKUP from '../../../../allotment_v2/js/ops/00-ops-pickup.js?raw';
import BOOKINGS from '../../../../allotment_v2/js/ops/40-ops-bookings.js?raw';
import QUOTE from '../../../../allotment_v2/js/ops/51-ops-quote.js?raw';
import COMMIT from '../../../../allotment_v2/js/booking/bookingV2CommitBooking.js?raw';
import RULES from '../../../../allotment_v2/js/booking/bookingV2ApplyAgentRules.js?raw';
import SETF from '../../../../allotment_v2/js/booking/bookingV2SetBookingField.js?raw';
import MODE from '../../../../allotment_v2/js/booking/bookingV2SetTripBookingMode.js?raw';
import { applyAgentRules, charterCap, charterOpts, createBody, displacementOf, houseKind, houseMissing, missing, newDraft, newTrip, noCharterPrice, quoteBody, setPriceMode, setStaffPurpose, zoneOffered } from './body';
import { draftOf, editLegacyReasons, editPlanOf, type EditBooking, type EditPlan } from './edit';
import type { FormAgent, FormDraft, FormTrip, PickupArea, Quote, RateType } from './types';

type Bk = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
function cut(src: string, from: string, to: string): string {
  const a = src.indexOf(from); const b = src.indexOf(to, a);
  if (a < 0 || b < 0) throw new Error('legacy source moved: ' + from);
  return src.slice(a, b);
}
const AREAS: Record<string, PickupArea> = { a_patong: { id: 'a_patong', name: 'Patong', zone: 'PK' } };
const areaOf = (id: string | null | undefined) => (id ? AREAS[id] ?? null : null);
const AGENTS: Record<string, FormAgent & Bk> = {
  a1: { id: 'a1', code: 'ATL', name: 'Atlas Tours', rate_type_id: 'rt1', rateTypeId: 'rt1', pay_type: 'invoice', credit_days: 30, contract_version: 'v3' },
  a_walkin: { id: 'a_walkin', code: 'WALKIN', name: 'Walk-in', rate_type_id: 'rt_w', rateTypeId: 'rt_w', pay_type: 'cash' },
  a_staff: { id: 'a_staff', code: 'STAFF', name: 'Staff', rate_type_id: 'rt_s', rateTypeId: 'rt_s', pay_type: 'cash' },
  a_company: { id: 'a_company', code: 'COMPANY', name: 'Love Andaman · Company', rate_type_id: null, rateTypeId: null, pay_type: 'cash' },
};

/** legacy, loaded once */
function legacy() {
  const w: Record<string, unknown> = { bookingV2CalcQuote: () => ({}) };
  const base: Record<string, unknown> = { enabled: () => true, reservedCode: () => true, vanZone: (_b: unknown, t: { zone?: string }) => t.zone,
    locks: { serverIdFor: (id: string) => id, clientIdFor: (id: string) => id } };
  w.laOps = new Proxy(base, { get: (t, k: string) => (k in t ? t[k] : () => null), set: (t, k: string, v) => { t[k] = v; return true; } });
  for (const src of [PICKUP, BOOKINGS, QUOTE]) new Function('window', src)(w);
  const sbGetAgent = (id: string) => AGENTS[id] ?? null;
  // bookingV2CommitBooking's trip lines (mode, boat, charter price, OVN) and header lines (sold by … staff purpose), as written
  const tripLines = new Function('t', 'return {' + cut(COMMIT, "bookingMode: t.bookingMode || 'seat',", '      seatSource: (() => {') + '};') as (t: Bk) => Bk;
  const headLines = new Function('d', 'sbGetAgent', 'return {' + cut(COMMIT, 'soldBy: d.soldBy || null,', "    note: d.note || ''") + '};') as (d: Bk, g: unknown) => Bk;
  const holder: { newBooking: Bk | null; editingId: string | null } = { newBooking: null, editingId: null };
  const apply = new Function('_bkV2', 'SB_BOOKINGS', RULES + '; return bookingV2ApplyAgentRules;')(holder, []) as (a: Bk | null) => void;
  const setField = new Function('_bkV2', 'sbGetAgent', 'bookingV2ApplyAgentRules', 'bookingV2GuessNationality', 'bookingV2Render', '_BKV2_NO_RENDER_KEYS', 'bookingV2NbRefreshSide',
    SETF + '; return bookingV2SetBookingField;')(holder, sbGetAgent, apply, () => '', () => {}, new Set(), () => {}) as (k: string, v: unknown) => void;
  const setMode = new Function('_bkV2', 'bookingV2Render', MODE + '; return bookingV2SetTripBookingMode;')(holder, () => {}) as (i: number, m: string) => void;
  const B = (w.laOps as { bookings: { fromServer: (ob: unknown) => Bk; toServer: (bk: Bk, create: boolean) => Record<string, unknown>; planEdit: (bk: Bk, body: Record<string, unknown>) => EditPlan } }).bookings;
  return {
    B, toServer: w.laOpsToServer as (bk: Bk, create: boolean) => Record<string, unknown>,
    buildRequest: (w.laOpsQuote as { buildRequest: (d: unknown, ctx: unknown) => { body: Record<string, unknown>; map: number[] } | null }).buildRequest,
    tripLines, head: (d: Bk) => headLines(d, sbGetAgent),
    /** run a legacy form setter on a draft (legacy's _bkV2.newBooking) */
    on<T>(d: Bk, fn: () => T): T { holder.newBooking = d; try { return fn(); } finally { holder.newBooking = null; } },
    apply, setField, setMode,
  };
}
const L = legacy();
const canon = (v: unknown): unknown => Array.isArray(v) ? v.map(canon) : v && typeof v === 'object'
  ? Object.fromEntries(Object.keys(v as object).sort().map((k) => [k, canon((v as Record<string, unknown>)[k])])) : v;
const asJson = (v: unknown) => canon(JSON.parse(JSON.stringify(v)));
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

/** a draft with a charter trip (boat b1, RATE) and a seat trip, for agent a1 */
function draft(agentId = 'a1'): FormDraft {
  const now = new Date('2026-12-01T09:00:00');
  const d = newDraft(now);
  Object.assign(d, { code: 'BK-26120011', agentId, rateTypeRef: AGENTS[agentId]!.rate_type_id, leadPax: 'Anna Schmidt', leadNationality: 'DE', pickupAreaId: 'a_patong', hotelName: 'Thavorn' });
  d.guides.english = true;
  const t1 = newTrip(now); Object.assign(t1, { routeId: 'r1', date: '2026-12-05', zone: 'PK', bookingMode: 'charter', charterBoatId: 'b1', charterPriceMode: 'rate', charterPriceManual: 0, charterPriceNote: '' }); Object.assign(t1.pax, { ad_fr: 8, chd_fr: 2 });
  const t2 = newTrip(now); Object.assign(t2, { routeId: 'r2', date: '2026-12-06', zone: 'PK' }); Object.assign(t2.pax, { ad_fr: 2 });
  d.trips = [t1, t2];
  return d;
}
/** legacy's draft trip for a Vue trip (bookingV2NewTrip's defaults under what the Vue form holds) */
const legacyTrip = (t: FormTrip): Bk => ({ bookingMode: 'seat', charterBoatId: null, charterPriceMode: 'rate', charterPriceManual: 0, charterPriceNote: '', ovn: null, ovnReturnDate: '', ovnCharge: 0, ovnLeg: false, lockDrawSel: {}, ...clone(t) });
/** the booking legacy's commit builds from the draft: the trips' and header's lines run from the commit itself */
function committed(d: FormDraft): Bk {
  const ag = AGENTS[d.agentId!]!;
  return {
    id: d.code, schemaVer: 2, createdBy: '', voucherRef: '', agentId: d.agentId, rateTypeRef: d.rateTypeRef,
    leadPax: d.leadPax, leadNationality: d.leadNationality, leadType: 'AD', leadFoc: false, leadPhone: '', leadEmail: '',
    attachments: [], pickupAreaId: d.pickupAreaId, pickupSelf: false, pickupArea: 'Patong', pickupZone: 'PK', hotelName: d.hotelName, roomNumber: '',
    dropoffSame: true, dropoffAreaId: d.pickupAreaId, dropoffArea: 'Patong', dropoffHotelName: d.hotelName, altPickups: [],
    guides: { ...d.guides }, notes: '', passengers: [], specialMeals: { veg: 0, vegan: 0, halal: 0, allergies: '', allergyList: [] }, largeLuggage: 0, cashOnTour: null,
    trips: d.trips.filter((t) => t.routeId && t.date).map((t) => {
      const lt = legacyTrip(t);
      return { routeId: t.routeId, date: t.date, zone: t.zone, pax: { ...t.pax }, pickupTime: '', ...L.tripLines(lt),
        lockDrawSel: lt.bookingMode === 'charter' ? {} : { ...(lt.lockDrawSel || {}) }, lockDraws: [] };
    }),
    addOns: [], adjustments: [], focType: '', focApproval: null,
    paymentSnapshot: { method: ag.pay_type === 'invoice' ? 'credit' : 'prepaid', netDays: Math.round(+(ag.credit_days || 0)) || 0, source: 'contract', contractVersion: String(ag.contract_version || '') },
    status: 'confirmed', ...L.head(clone(d) as unknown as Bk), note: '', bookingDate: d.bookingDate, confirmedBy: '',
  };
}
const legacyDraft = (d: FormDraft): Bk => ({ ...clone(d), trips: d.trips.map(legacyTrip), passengers: [], addOns: [], adjustments: [], id: undefined });

describe('§vue6e · charter trips: POST /v1/bookings and POST /v1/quote = legacy', () => {
  it('a charter (boat, RATE) beside a seat trip: same body as legacy commit → toServer', () => {
    const d = draft();
    const want = L.toServer(committed(d), true);
    const got = createBody(d, AGENTS.a1!, 'confirm', areaOf);
    expect(asJson(got)).toEqual(asJson(want));
    const trips = got.trips as Record<string, unknown>[];
    expect(trips[0]).toMatchObject({ bookingMode: 'charter', charterBoatId: 'b1', charterPriceMode: 'rate', charterPriceManual: 0, charterPriceNote: '', zone: 'PK' });
    expect('bookingMode' in trips[1]!).toBe(false);
  });
  it('FLEXIBLE: the agreed price and its note go; back on RATE the commit clears them (legacy charterPriceManual 0, note \'\')', () => {
    const d = draft(); Object.assign(d.trips[0]!, { charterPriceMode: 'manual', charterPriceManual: 64500, charterPriceNote: 'repeat charter' });
    expect(asJson(createBody(d, AGENTS.a1!, 'confirm', areaOf))).toEqual(asJson(L.toServer(committed(d), true)));
    expect((createBody(d, AGENTS.a1!, 'confirm', areaOf).trips as Bk[])[0]).toMatchObject({ charterPriceMode: 'manual', charterPriceManual: 64500, charterPriceNote: 'repeat charter' });
    d.trips[0]!.charterPriceMode = 'rate';
    expect(asJson(createBody(d, AGENTS.a1!, 'confirm', areaOf))).toEqual(asJson(L.toServer(committed(d), true)));
    expect((createBody(d, AGENTS.a1!, 'confirm', areaOf).trips as Bk[])[0]).toMatchObject({ charterPriceManual: 0, charterPriceNote: '' });
  });
  it('a charter draws no seat lock: the picks are not sent, and POST /v1/quote/lock-draws leaves the trip out (ops/71)', () => {
    const d = draft(); d.trips[0]!.lockDrawSel = { L1: 2 };
    expect('lockDraws' in (createBody(d, AGENTS.a1!, 'confirm', areaOf).trips as Bk[])[0]!).toBe(false);
  });
  it('POST /v1/quote: legacy\'s body (mode and boat after the trip id, before the zone), key for key', () => {
    const d = draft(); Object.assign(d.trips[0]!, { charterPriceMode: 'manual', charterPriceManual: 50000, charterPriceNote: 'agreed' });
    const want = L.buildRequest(legacyDraft(d), {});
    const got = quoteBody(d);
    expect(JSON.stringify(got!.body)).toBe(JSON.stringify(want!.body));
    expect(got!.map).toEqual(want!.map);
  });
  it('a charter with no boat yet: no quote at all, as legacy (the server would refuse it)', () => {
    const d = draft(); d.trips[0]!.charterBoatId = null;
    expect(L.buildRequest(legacyDraft(d), {})).toBeNull();
    expect(quoteBody(d)).toBeNull();
  });
  it('legacy bookingV2SetTripBookingMode: back to Seat drops the boat (the Vue store does the same: setTripMode)', () => {
    const lg = legacyDraft(draft());
    L.on(lg, () => L.setMode(0, 'seat'));
    expect(lg.trips[0]).toMatchObject({ bookingMode: 'seat', charterBoatId: null });
  });
});

describe('§vue6e · charter: what the trip card shows comes from the server', () => {
  const q: Quote = { seat: 30000, add_on: 0, foc_discount: 0, discount: 0, extra: 0, total: 32000, trips: [{ subtotal: 30000 }, { subtotal: 2000 }],
    warnings: [{ code: 'charter_displaces_seats', trip: 0, seats_sold: 12, available_after: 8, oversold_by: 4, boat_ids: ['b1'], message: 'x' }, { code: 'no_charter_price', trip: 0, message: 'y' }] };
  it('the displacement figures and the missing price are the quote\'s warnings for that trip', () => {
    expect(displacementOf(q, [0, 1], 0)).toMatchObject({ seats_sold: 12, available_after: 8, oversold_by: 4 });
    expect(displacementOf(q, [0, 1], 1)).toBeNull();
    expect(noCharterPrice(q, [0, 1], 0)).toBe(true);
    expect(noCharterPrice(q, [1], 0)).toBe(false);
  });
  it('the cap line: the boat\'s seats that day and its licence (GET /v1/availability deployments), as legacy bookingV2CharterCap', () => {
    const t = draft().trips[0]!;
    const day = { route_id: 'r1', service_date: '2026-12-05', booked_pax: 0, locked_pax: 0, available_seats: 0, deployments: [{ boat_id: 'b1', capacity: 9, license_pax: 12, chartered: false }] };
    expect(charterCap(t, day, { id: 'b1', name: 'Hermetis', capacity: 65 })).toEqual({ name: 'Hermetis', cap: 9, lic: 12, pax: 10, overLic: false, overCap: true });
    expect(charterCap({ ...t, bookingMode: 'seat' }, day, null)).toBeNull();
  });
  it('the boat picker: the day\'s boats, ALREADY CHARTERED off (not the booking\'s own), the rate card\'s note', () => {
    const t = draft().trips[0]!;
    const rt: RateType = { id: 'rt1', routes: [{ route_id: 'r1', zones: {}, charter: { speedboat: { starter_price: 30000 } } }] };
    const boats: Record<string, { id: string; name: string; type: string; capacity: number }> = { b1: { id: 'b1', name: 'Hermetis', type: 'Speedboat', capacity: 65 }, b2: { id: 'b2', name: 'LKC33', type: 'Catamaran', capacity: 80 }, b3: { id: 'b3', name: 'Sea Star', type: 'speedboat', capacity: 40 } };
    const deps = [{ boat_id: 'b1', route_id: 'r1', service_date: '2026-12-05' }, { boat_id: 'b2', route_id: 'r1', service_date: '2026-12-05' }, { boat_id: 'b3', route_id: 'r1', service_date: '2026-12-05', charter_booking_id: 'other' }];
    const p = charterOpts(t, deps, (id) => boats[id] ?? null, rt, null, true);
    expect(p.opts.map((o) => [o.label, o.disabled])).toEqual([
      ['Hermetis · 65 cap · Speedboat · has existing seat bookings (will need confirm)', false],
      ['LKC33 · 80 cap · Catamaran · no charter rate · enter agreed price', false],
      ['Sea Star · 40 cap · speedboat · ALREADY CHARTERED', true],
    ]);
    // editing the booking that charters b3: its own boat is "current", not taken
    const own = charterOpts({ ...t, charterBoatId: 'b3' }, deps.map((x) => (x.boat_id === 'b3' ? { ...x, charter_booking_id: 'srv-9' } : x)), (id) => boats[id] ?? null, rt, 'srv-9', false);
    expect(own.opts[2]).toEqual({ id: 'b3', label: 'Sea Star · 40 cap · speedboat · current', disabled: false });
    expect(charterOpts(t, [], () => null, rt, null, false).none).toBe(true);
    expect(charterOpts(t, [deps[2]!], (id) => boats[id] ?? null, rt, null, false).allTaken).toBe(true);
  });
  it('a charter\'s zones are its pier\'s (legacy rtZonesForRoute); a manual price strikes none', () => {
    expect(['PK', 'KL', 'RN', 'NoTransfer'].filter((z) => zoneOffered(null, 'r1', z, { charterPier: 'ranong' }))).toEqual(['RN', 'NoTransfer']);
    expect(['PK', 'KL', 'RN', 'NoTransfer'].filter((z) => zoneOffered(null, 'r1', z, { charterPier: 'tublamu' }))).toEqual(['PK', 'KL', 'NoTransfer']);
    expect(zoneOffered({ id: 'rt', routes: [{ route_id: 'r1', zones: {} }] }, 'r1', 'RN', { manual: true })).toBe(true);
  });
});

describe('§vue6e · the manual price and the house accounts = legacy', () => {
  const pickAgent = (d: FormDraft, id: string) => { d.agentId = id; applyAgentRules(d, AGENTS[id]!); };
  const pickLegacy = (lg: Bk, id: string) => L.on(lg, () => L.setField('agentId', id));
  const fields = (x: Bk) => ({ rateTypeRef: x.rateTypeRef, priceMode: x.priceMode, manualTotal: +x.manualTotal || 0, soldBy: x.soldBy || '', staffId: x.staffId || '', staffPurpose: x.staffPurpose || '', companyPurpose: x.companyPurpose || '' });
  it('picking each kind of agent sets the form\'s fields as legacy bookingV2ApplyAgentRules (from a draft with every field filled)', () => {
    for (const id of ['a_walkin', 'a_staff', 'a_company', 'a1']) {
      for (const purpose of ['welfare', 'inspection']) {
        const d = draft(); Object.assign(d, { soldBy: 's1', staffId: 'st1', companyPurpose: 'pr_foc', staffPurpose: purpose, priceMode: 'manual', manualTotal: 900 });
        const lg = legacyDraft(d);
        pickAgent(d, id); pickLegacy(lg, id);
        expect(fields(d as unknown as Bk), id + ' ' + purpose).toEqual(fields(lg));
      }
    }
  });
  it('the Pricing switch and the staff purpose: a company stays manual, an inspection is manual at 0, welfare is by rate (legacy bookingV2SetBookingField)', () => {
    for (const [id, act] of [['a_company', (d: FormDraft) => setPriceMode(d, AGENTS.a_company!, 'rate')], ['a_walkin', (d: FormDraft) => setPriceMode(d, AGENTS.a_walkin!, 'manual')],
      ['a_staff', (d: FormDraft) => setStaffPurpose(d, 'inspection')], ['a_staff', (d: FormDraft) => setStaffPurpose(d, 'welfare')]] as [string, (d: FormDraft) => void][]) {
      const d = draft(id); d.manualTotal = 700; applyAgentRules(d, AGENTS[id]!);
      const lg = legacyDraft(d);
      act(d);
      const k = act.toString().includes('setStaffPurpose') ? 'staffPurpose' : 'priceMode';
      const v = k === 'staffPurpose' ? d.staffPurpose : act.toString().includes("'rate'") ? 'rate' : 'manual';
      L.on(lg, () => L.setField(k, v));
      expect(fields(d as unknown as Bk), id + ' ' + k + ' ' + v).toEqual(fields(lg));
    }
  });
  it('a walk-in sold by a salesperson at a manual total: same POST /v1/bookings and POST /v1/quote as legacy', () => {
    const d = draft('a_walkin'); d.trips = [d.trips[1]!]; applyAgentRules(d, AGENTS.a_walkin!);
    setPriceMode(d, AGENTS.a_walkin!, 'manual'); d.manualTotal = 4500; d.soldBy = 's07';
    const got = createBody(d, AGENTS.a_walkin!, 'confirm', areaOf);
    expect(asJson(got)).toEqual(asJson(L.toServer(committed(d), true)));
    expect(got).toMatchObject({ priceMode: 'manual', manualTotal: 4500, soldBy: 's07', staffId: null });
    expect(JSON.stringify(quoteBody(d)!.body)).toBe(JSON.stringify(L.buildRequest(legacyDraft(d), {})!.body));
    expect(quoteBody(d)!.body).toMatchObject({ priceMode: 'manual', manualTotal: 4500, staffPurpose: 'welfare' });
  });
  it('a staff inspection (member, purpose, free) and a company booking (its reason, no rate type): same bodies as legacy', () => {
    const s = draft('a_staff'); s.trips = [s.trips[1]!]; applyAgentRules(s, AGENTS.a_staff!); s.staffId = 'st1'; setStaffPurpose(s, 'inspection');
    expect(asJson(createBody(s, AGENTS.a_staff!, 'confirm', areaOf))).toEqual(asJson(L.toServer(committed(s), true)));
    expect(createBody(s, AGENTS.a_staff!, 'confirm', areaOf)).toMatchObject({ staffId: 'st1', staffPurpose: 'inspection', priceMode: 'manual', manualTotal: 0 });
    expect(JSON.stringify(quoteBody(s)!.body)).toBe(JSON.stringify(L.buildRequest(legacyDraft(s), {})!.body));
    const c = draft('a_company'); applyAgentRules(c, AGENTS.a_company!); c.companyPurpose = 'company_guest'; c.manualTotal = 12000;
    expect(asJson(createBody(c, AGENTS.a_company!, 'confirm', areaOf))).toEqual(asJson(L.toServer(committed(c), true)));
    expect(createBody(c, AGENTS.a_company!, 'confirm', areaOf)).toMatchObject({ companyPurpose: 'company_guest', priceMode: 'manual', manualTotal: 12000, rateTypeRef: null });
    expect(JSON.stringify(quoteBody(c)!.body)).toBe(JSON.stringify(L.buildRequest(legacyDraft(c), {})!.body));
  });
  it('the checks before the save: no Rate Type is fine on a manual price; the staff member and the company reason are asked for', () => {
    const c = draft('a_company'); applyAgentRules(c, AGENTS.a_company!);
    expect(missing(c)).toEqual([]);
    expect(houseMissing(c, AGENTS.a_company!)).toBe('Please choose a reason for this company booking (guest / PR / special price)');
    const s = draft('a_staff'); applyAgentRules(s, AGENTS.a_staff!);
    expect(houseMissing(s, AGENTS.a_staff!)).toBe('Please choose a Staff member for this booking');
    expect(houseMissing(draft(), AGENTS.a1!)).toBeNull();
    expect([houseKind(AGENTS.a_walkin), houseKind(AGENTS.a_staff), houseKind(AGENTS.a_company), houseKind(AGENTS.a1), houseKind({ id: 'x', code: 'STAFF' })]).toEqual(['walk_in', 'staff', 'company', '', 'staff']);
  });
});

/* ── Edit ── */
function server(): EditBooking {
  return {
    id: 'srv-e', external_id: 'BK-26120012', code: 'BK-26120012', version: 4, status: 'confirmed', agent_id: 'a1', rate_type_ref: 'rt1', price_mode: 'rate', manual_total: null,
    voucher_ref: '', booking_date: '2026-12-01', created_by: 'mai', confirmed_by: 'Mai K', lead_pax: 'Anna Schmidt', lead_nationality: 'DE', lead_type: 'AD', lead_foc: false, lead_phone: '', lead_email: '',
    pickup_area_id: 'a_patong', pickup_area: 'Patong', pickup_zone: 'PK', pickup_self: false, hotel_name: 'Thavorn', room_number: '', dropoff_same: true, dropoff_area_id: 'a_patong', dropoff_area: 'Patong',
    dropoff_hotel_name: 'Thavorn', large_luggage: 0, notes: '', guide_english: true, guide_russian: false, guide_chinese: false, guide_other_lang: '',
    special_meals_veg: 0, special_meals_vegan: 0, special_meals_halal: 0, special_meals_allergies: '', allergy_list: [], cash_on_tour_amount: null, foc_type: null, foc_reason: null, total: 32000,
    staff_purpose: 'welfare', sold_by: null, staff_id: null, company_purpose: null,
    ...({ payment_method: 'credit', payment_net_days: 30, payment_source: 'contract', payment_contract_version: 'v3', schema_ver: 2, note: '' } as object),
    trips: [
      { id: 'tc', route_id: 'r1', service_date: '2026-12-05', booking_mode: 'charter', charter_boat_id: 'b1', pax: { ad_fr: 8, chd_fr: 2 }, zone: 'PK', pickup_text: '07:30', pickup_time: '07:30', thai_passengers: null, ovn_charge: 0,
        charter_price_mode: 'rate', charter_price_manual: 0, charter_price_note: '' },
      { id: 'ts', route_id: 'r2', service_date: '2026-12-06', booking_mode: 'seat', pax: { ad_fr: 2 }, zone: 'PK', pickup_text: '08:00', pickup_time: '08:00', thai_passengers: null, ovn_charge: 0,
        charter_price_mode: 'rate', charter_price_manual: 0, charter_price_note: '' },
    ],
    passengers: [], adjustments: [], attachments: [], add_ons: [], alt_pickups: [],
  };
}
const ectx = { areaOf, intent: 'confirm' as const, origCreatedBy: 'mai', origConfirmedBy: 'Mai K', login: 'Desk', agentOf: (id: string | null) => (id ? AGENTS[id] ?? null : null), quote: null };
function legacyPlan(ob: EditBooking, change: (bk: Bk) => void): EditPlan {
  const bk = L.B.fromServer(clone(ob));
  // legacy bookingV2EditBooking: the saved boat-back flag becomes the form's tick (§ovnBoatBack3)
  (bk.trips || []).forEach((t: Bk) => { if (t && t.ovnOf === 'boatback' && !t.ovnLeg) t.ovnBoatBack = 1; });
  change(bk);
  // the commit rebuilds the trips' charter lines and the header lines from the form, as the save does
  bk.trips = bk.trips.map((t: Bk) => ({ ...t, ...L.tripLines(t) }));
  Object.assign(bk, L.head(bk));
  return L.B.planEdit(bk, L.B.toServer(bk, false));
}
function vuePlan(ob: EditBooking, change: (d: FormDraft) => void): EditPlan {
  const orig = draftOf(ob); const d = clone(orig);
  change(d);
  return editPlanOf(orig, d, ectx);
}
describe('§vue6e · Edit: the request legacy planEdit asks for the same change', () => {
  it('the draft carries the charter (mode, boat, price) and the header\'s price mode and house fields', () => {
    const d = draftOf({ ...server(), price_mode: 'manual', manual_total: 4500, sold_by: 's07', staff_id: 'st1', staff_purpose: 'inspection', company_purpose: 'pr_foc' });
    expect(d.trips[0]).toMatchObject({ bookingMode: 'charter', charterBoatId: 'b1', charterPriceMode: 'rate', opsTripId: 'tc' });
    expect(d.trips[1]!.bookingMode).toBeUndefined();
    expect(d).toMatchObject({ priceMode: 'manual', manualTotal: 4500, soldBy: 's07', staffId: 'st1', staffPurpose: 'inspection', companyPurpose: 'pr_foc' });
  });
  it('the untouched charter booking sends nothing, as legacy', () => {
    expect(vuePlan(server(), () => {})).toEqual({ patch: {} });
    expect(legacyPlan(server(), () => {})).toEqual({ patch: {} });
  });
  const walkin = (): EditBooking => ({ ...server(), agent_id: 'a_walkin', rate_type_ref: 'rt_w', price_mode: 'manual', manual_total: 4500, sold_by: 's07', trips: [server().trips![1]!] });
  const staff = (): EditBooking => ({ ...server(), agent_id: 'a_staff', rate_type_ref: 'rt_s', price_mode: 'manual', manual_total: 0, staff_id: 'st1', staff_purpose: 'inspection', trips: [server().trips![1]!] });
  const company = (): EditBooking => ({ ...server(), agent_id: 'a_company', rate_type_ref: null, price_mode: 'manual', manual_total: 12000, company_purpose: 'company_guest' });
  const cases: [string, () => EditBooking, (bk: Bk) => void, (d: FormDraft) => void, (p: EditPlan) => void][] = [
    ['another boat: PATCH /trips/tc {charterBoatId}', server, (bk) => { bk.trips[0].charterBoatId = 'b2'; }, (d) => { d.trips[0]!.charterBoatId = 'b2'; },
      (p) => expect(p).toEqual({ item: { method: 'PATCH', path: '/trips/tc', body: { charterBoatId: 'b2' } } })],
    ['FLEXIBLE at an agreed price with a note', server, (bk) => { Object.assign(bk.trips[0], { charterPriceMode: 'manual', charterPriceManual: 64500, charterPriceNote: 'repeat' }); },
      (d) => { Object.assign(d.trips[0]!, { charterPriceMode: 'manual', charterPriceManual: 64500, charterPriceNote: 'repeat' }); },
      (p) => expect(p).toEqual({ item: { method: 'PATCH', path: '/trips/tc', body: { charterPriceMode: 'manual', charterPriceManual: 64500, charterPriceNote: 'repeat' } } })],
    ['the seat trip turned into a charter', server, (bk) => { bk.trips[1].bookingMode = 'charter'; bk.trips[1].charterBoatId = 'b3'; bk.trips[1].lockDrawSel = {}; },
      (d) => { d.trips[1]!.bookingMode = 'charter'; d.trips[1]!.charterBoatId = 'b3'; },
      (p) => expect(p).toEqual({ item: { method: 'PATCH', path: '/trips/ts', body: { bookingMode: 'charter', charterBoatId: 'b3' } } })],
    ['the charter turned back into seats', server, (bk) => { bk.trips[0].bookingMode = 'seat'; bk.trips[0].charterBoatId = null; },
      (d) => { d.trips[0]!.bookingMode = 'seat'; d.trips[0]!.charterBoatId = null; }, () => {}],
    ['a walk-in\'s manual total: PATCH {manualTotal}', walkin, (bk) => { bk.manualTotal = 5200; }, (d) => { d.manualTotal = 5200; },
      (p) => expect(p).toEqual({ patch: { manualTotal: 5200 } })],
    ['a walk-in back on the rate: PATCH {priceMode, manualTotal: null}', walkin, (bk) => { bk.priceMode = 'rate'; }, (d) => { d.priceMode = 'rate'; },
      (p) => expect(p).toEqual({ patch: { priceMode: 'rate', manualTotal: null } })],
    ['another salesperson: PATCH {soldBy}', walkin, (bk) => { bk.soldBy = 's08'; }, (d) => { d.soldBy = 's08'; }, (p) => expect(p).toEqual({ patch: { soldBy: 's08' } })],
    ['another staff member: PATCH {staffId}', staff, (bk) => { bk.staffId = 'st2'; }, (d) => { d.staffId = 'st2'; }, (p) => expect(p).toEqual({ patch: { staffId: 'st2' } })],
    ['a company booking\'s reason: PATCH {companyPurpose}', company, (bk) => { bk.companyPurpose = 'pr_foc'; }, (d) => { d.companyPurpose = 'pr_foc'; },
      (p) => expect(p).toEqual({ patch: { companyPurpose: 'pr_foc' } })],
  ];
  for (const [name, ob, lg, vu, more] of cases) {
    it(name, () => {
      const want = legacyPlan(ob(), lg), got = vuePlan(ob(), vu);
      expect(asJson(got)).toEqual(asJson(want));
      expect(got).not.toEqual({ patch: {} });
      more(got);
    });
  }
  it('the untouched house bookings send nothing, as legacy', () => {
    for (const ob of [walkin, staff, company]) {
      expect(vuePlan(ob(), () => {})).toEqual({ patch: {} });
      expect(legacyPlan(ob(), () => {})).toEqual({ patch: {} });
    }
  });
  it('charter, manual price, house accounts and OVN edit in Vue; upgrades and B2C still in legacy', () => {
    for (const ob of [server(), walkin(), staff(), company(), ovnBk()]) expect(editLegacyReasons(ob)).toEqual([]);
    const o = server(); o.trips![0]!.operations = { upgrade: { from_route_id: 'r1', to_route_id: 'r9' } };
    expect(editLegacyReasons(o)).toEqual(['route upgrade']);
  });
});

/** an overnight booking: a seat outbound with its return leg, and an overnight charter whose boat goes back between the days */
function ovnBk(): EditBooking {
  const b = server();
  b.trips = [
    { id: 'to', route_id: 'r2', service_date: '2026-12-06', booking_mode: 'seat', pax: { ad_fr: 2 }, zone: 'PK', pickup_text: '08:00', pickup_time: '08:00', thai_passengers: null,
      ovn: 'return', ovn_return_date: '2026-12-08', ovn_leg: false, ovn_charge: 1500, charter_price_mode: 'rate', charter_price_manual: 0, charter_price_note: '' },
    { id: 'tl', route_id: 'r2', service_date: '2026-12-08', booking_mode: 'seat', pax: { ad_fr: 2 }, zone: 'NoTransfer', pickup_text: '', thai_passengers: null,
      ovn: null, ovn_leg: true, ovn_of: 0, ovn_charge: 0, charter_price_mode: 'rate', charter_price_manual: 0, charter_price_note: '' },
    { id: 'tc', route_id: 'r1', service_date: '2026-12-10', booking_mode: 'charter', charter_boat_id: 'b1', pax: { ad_fr: 8 }, zone: 'PK', pickup_text: '07:30', pickup_time: '07:30', thai_passengers: null,
      ovn: 'return', ovn_return_date: '2026-12-12', ovn_boat_back: true, ovn_charge: 0, charter_price_mode: 'manual', charter_price_manual: 90000, charter_price_note: 'two days' },
  ];
  return b;
}
describe('§vue6e · an overnight booking edits in Vue and keeps its OVN trips as saved', () => {
  it('the draft carries the OVN fields (ops/40 tripFrom)', () => {
    const d = draftOf(ovnBk());
    expect(d.trips[0]).toMatchObject({ ovn: 'return', ovnReturnDate: '2026-12-08', ovnLeg: false, ovnOf: null, ovnCharge: 1500 });
    expect(d.trips[1]).toMatchObject({ ovn: null, ovnLeg: true, ovnOf: 0, ovnCharge: 0 });
    expect(d.trips[2]).toMatchObject({ ovn: 'return', ovnOf: 'boatback', bookingMode: 'charter' });
  });
  it('untouched: nothing sent, as legacy', () => {
    expect(vuePlan(ovnBk(), () => {})).toEqual({ patch: {} });
    expect(legacyPlan(ovnBk(), () => {})).toEqual({ patch: {} });
  });
  const cases: [string, (bk: Bk) => void, (d: FormDraft) => void, (p: EditPlan) => void][] = [
    ['the outbound heads: PATCH /trips/to {pax}', (bk) => { bk.trips[0].pax.ad_fr = 3; }, (d) => { d.trips[0]!.pax.ad_fr = 3; },
      (p) => expect(p).toEqual({ item: { method: 'PATCH', path: '/trips/to', body: { pax: { ad_fr: 3 } } } })],
    ['a note on the booking: PATCH {notes}, the OVN trips untouched', (bk) => { bk.notes = 'late check-out'; }, (d) => { d.notes = 'late check-out'; },
      (p) => expect(p).toEqual({ patch: { notes: 'late check-out' } })],
    ['the overnight charter agreed price: its OVN fields stay', (bk) => { bk.trips[2].charterPriceManual = 95000; }, (d) => { d.trips[2]!.charterPriceManual = 95000; },
      (p) => expect(p).toEqual({ item: { method: 'PATCH', path: '/trips/tc', body: { charterPriceManual: 95000 } } })],
  ];
  for (const [name, lg, vu, more] of cases) {
    it(name, () => {
      const want = legacyPlan(ovnBk(), lg), got = vuePlan(ovnBk(), vu);
      expect(asJson(got)).toEqual(asJson(want));
      more(got);
    });
  }
  it('a whole PATCH of the trips sends each OVN field as legacy toServer (the leg link, the return day, boat-back, the charge)', () => {
    const want = legacyPlan(ovnBk(), (bk) => { bk.trips[0].pax.ad_fr = 3; bk.notes = 'x'; });
    const got = vuePlan(ovnBk(), (d) => { d.trips[0]!.pax.ad_fr = 3; d.notes = 'x'; });
    expect(asJson(got)).toEqual(asJson(want));
    const trips = (got as { patch: { trips: Bk[] } }).patch.trips;
    expect(trips[0]).toMatchObject({ ovn: 'return', ovnReturnDate: '2026-12-08', ovnCharge: 1500 });
    expect(trips[1]).toMatchObject({ ovnLeg: true, ovnOf: 0, ovnCharge: 0, zone: 'NoTransfer' });
    expect(trips[2]).toMatchObject({ ovn: 'return', ovnBoatBack: true, bookingMode: 'charter' });
  });
  it('POST /v1/quote for the edit: legacy buildRequest body, key for key', () => {
    const lg = L.B.fromServer(clone(ovnBk()));
    lg._rtKeep = { mode: 'keep' };
    const want = L.buildRequest(lg, { editing: { opsId: 'srv-e' } });
    const got = quoteBody(draftOf(ovnBk()), { bookingId: 'srv-e' });
    expect(JSON.stringify(got!.body)).toBe(JSON.stringify(want!.body));
  });
});
