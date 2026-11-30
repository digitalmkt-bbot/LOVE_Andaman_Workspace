/* §vue6a · the New booking request bodies against legacy's own code: js/ops/40-ops-bookings.js laOpsToServer (the create body
   bookingV2CommitBooking's booking turns into) and js/ops/51-ops-quote.js laOpsQuote.buildRequest (POST /v1/quote). */
import { describe, expect, it } from 'vitest';
import PICKUP from '../../../../allotment_v2/js/ops/00-ops-pickup.js?raw';
import BOOKINGS from '../../../../allotment_v2/js/ops/40-ops-bookings.js?raw';
import QUOTE from '../../../../allotment_v2/js/ops/51-ops-quote.js?raw';
import { allotOf, createBody, incompleteAlert, missing, moneyOf, newDraft, noRateTrips, quoteBody, reviewChip, saveQuestion, savedToast, tripBadge, zoneOffered } from './body';
import type { FormAgent, FormDraft, RateType } from './types';

type Legacy = { toServer: (bk: unknown, create: boolean) => Record<string, unknown>; buildRequest: (d: unknown, ctx: unknown) => { body: Record<string, unknown>; map: number[] } | null };
function legacy(reserved: boolean): Legacy {
  const w: Record<string, unknown> = { bookingV2CalcQuote: () => ({}) };
  // O.vanZone as ops/71 answers it for a trip with no private van: the trip's own zone
  const base: Record<string, unknown> = { enabled: () => true, reservedCode: () => reserved, vanZone: (_b: unknown, t: { zone?: string }) => t.zone };
  w.laOps = new Proxy(base, { get: (t, k: string) => (k in t ? t[k] : () => null), set: (t, k: string, v) => { t[k] = v; return true; } });
  for (const src of [PICKUP, BOOKINGS, QUOTE]) new Function('window', src)(w);
  return { toServer: w.laOpsToServer as Legacy['toServer'], buildRequest: (w.laOpsQuote as { buildRequest: Legacy['buildRequest'] }).buildRequest };
}
/** sorted keys, so two bodies compare by content */
const canon = (v: unknown): unknown => Array.isArray(v) ? v.map(canon) : v && typeof v === 'object'
  ? Object.fromEntries(Object.keys(v as object).sort().map((k) => [k, canon((v as Record<string, unknown>)[k])])) : v;

const agent: FormAgent = { id: 'a1', code: 'ATL', name: 'Atlas Tours', market_id: 'eu', rate_type_id: 'rt1', pay_type: 'invoice', credit_days: 30, contract_version: 'v3' };
function draft(): FormDraft {
  const d = newDraft(new Date('2026-12-01T09:00:00'));
  Object.assign(d, { code: 'BK-26120001', createdBy: ' mai ', confirmedBy: 'Mai K', voucherRef: 'VC-77', agentId: 'a1', rateTypeRef: 'rt1',
    leadPax: 'Anna Schmidt', leadPhone: '+49 1', leadEmail: 'anna@x.de', leadNationality: 'DE', notes: 'VIP family' });
  d.guides.english = true;
  d.trips = [
    { routeId: 'r1', date: '2026-12-05', zone: 'PK', pax: { ad_fr: 2, chd_fr: 1, inf_fr: 0, foc_fr: 0, ad_th: 1, chd_th: 0, inf_th: 0, foc_th: 0 } },
    { routeId: 'r2', date: '2026-12-06', zone: 'NoTransfer', pax: { ad_fr: 2, chd_fr: 0, inf_fr: 0, foc_fr: 0, ad_th: 0, chd_th: 0, inf_th: 0, foc_th: 0 } },
    { routeId: '', date: '2026-12-07', zone: 'PK', pax: { ad_fr: 1, chd_fr: 0, inf_fr: 0, foc_fr: 0, ad_th: 0, chd_th: 0, inf_th: 0, foc_th: 0 } },
  ];
  return d;
}
/** the booking bookingV2CommitBooking builds from that draft (its fields for a form with no pickup, add-ons, FOC or locks) */
function committed(d: FormDraft, status: string) {
  return {
    id: d.code, schemaVer: 2, createdAt: '2026-12-01', createdBy: d.createdBy.trim(), voucherRef: d.voucherRef, agentId: d.agentId, rateTypeRef: d.rateTypeRef,
    leadPax: d.leadPax, leadNationality: d.leadNationality, leadType: 'AD', leadFoc: false, leadPhone: d.leadPhone, leadEmail: d.leadEmail,
    attachments: [], docCheck: null, pickupAreaId: null, pickupSelf: false, pickupArea: '', pickupZone: 'PK', hotelName: '', roomNumber: '',
    dropoffSame: true, dropoffAreaId: null, dropoffArea: '', dropoffHotelName: '', altPickups: [],
    guides: { ...d.guides }, notes: d.notes, paxType: undefined, passengers: [],
    specialMeals: { veg: 0, vegan: 0, halal: 0, allergies: '', allergyList: [], pierAt: undefined, pierBy: undefined }, largeLuggage: 0, cashOnTour: null,
    trips: d.trips.filter((t) => t.routeId && t.date).map((t) => ({
      opsTripId: undefined, routeId: t.routeId, date: t.date, upg: undefined, zone: t.zone, pax: { ...t.pax }, nat: undefined, pickupTime: '', bookingMode: 'seat',
      charterBoatId: null, charterPriceMode: 'rate', charterPriceManual: 0, charterPriceNote: '', charterDisplacementAck: false, ovn: null, ovnReturnDate: '',
      ovnCharge: 0, ovnLeg: false, ovnOf: null, seatSource: { locked: 0, general: 3 }, lockDrawSel: {}, ops: undefined, lockDraws: [], promoId: null, rtRef: 'rt1', subtotal: 1000,
    })),
    addOns: [], adjustments: [], focType: '', focApproval: null,
    paymentSnapshot: { method: 'credit', netDays: 30, source: 'contract', contractVersion: 'v3' },
    priceBreakdown: { seat: 2000, addOn: 0, focDiscount: -0, discount: -0, extra: 0, total: 2000 }, status, total: 2000,
    soldBy: null, priceMode: 'rate', manualTotal: null, purpose: 'sale', companyPurpose: null, staffId: null, staffPurpose: 'welfare', note: '',
    incomplete: [], bookedAt: '2026-12-01T02:00:00.000Z', bookingDate: d.bookingDate, marketSnapshot: { market: 'eu', sub: null, agentId: 'a1', at: '2026-12-01' },
    confirmedBy: d.confirmedBy.trim(), confirmedAt: status === 'confirmed' ? '2026-12-01T02:00:00.000Z' : null,
  };
}

describe('POST /v1/bookings body = legacy toServer(commit, true)', () => {
  it('Confirm: same body as legacy for the same draft (reserved code)', () => {
    const d = draft();
    const want = legacy(true).toServer(committed(d, 'confirmed'), true);
    const got = createBody(d, agent, 'confirm');
    expect(canon(JSON.parse(JSON.stringify(got)))).toEqual(canon(JSON.parse(JSON.stringify(want))));
    expect(got.intent).toBe('confirm');
    expect(got.code).toBe('BK-26120001');
    expect((got.trips as unknown[]).length).toBe(2);
  });
  it('Save Draft: intent quote, as legacy', () => {
    const d = draft();
    const want = legacy(true).toServer(committed(d, 'quote'), true);
    expect(canon(JSON.parse(JSON.stringify(createBody(d, agent, 'quote'))))).toEqual(canon(JSON.parse(JSON.stringify(want))));
  });
  it('no reserved code: no external_id and no code (the server numbers it)', () => {
    const d = draft(); d.code = '';
    const b = createBody(d, agent, 'confirm');
    expect('external_id' in b || 'code' in b).toBe(false);
  });
  it('a prepaid agent with no contract: prepaid, 0 days', () => {
    expect(createBody(draft(), { id: 'a2', pay_type: 'cash' }, 'confirm').paymentSnapshot).toEqual({ method: 'prepaid', netDays: 0, source: 'contract', contractVersion: '' });
  });
});

describe('POST /v1/quote body = legacy laOpsQuote.buildRequest', () => {
  it('same body and trip map as legacy for the same draft', () => {
    const d = draft();
    // legacy's draft trips carry bookingV2NewTrip's defaults
    const trips = d.trips.map((t) => ({ ...t, bookingMode: 'seat', charterBoatId: null, charterPriceMode: 'rate', charterPriceManual: 0, charterPriceNote: '', ovn: null, ovnReturnDate: '', ovnCharge: 0, ovnLeg: false, lockUse: 0, lockDrawSel: {}, pickupTime: '' }));
    const legacyDraft = { ...d, trips, priceMode: 'rate', staffPurpose: 'welfare', passengers: [], addOns: [], adjustments: [], id: undefined, code: d.code };
    const want = legacy(false).buildRequest(legacyDraft, {});
    const got = quoteBody(d);
    expect(got).not.toBeNull();
    expect(JSON.stringify(got!.body)).toBe(JSON.stringify(want!.body));
    expect(got!.map).toEqual(want!.map);
    expect(got!.map).toEqual([0, 1]);
  });
  it('nothing to price: null (no request)', () => {
    const d = newDraft();
    expect(quoteBody(d)).toBeNull();
  });
});

describe('what the form shows from the server', () => {
  it('the quote laid over the trips, and NO RATE from its warnings', () => {
    const q = { seat: 3000, add_on: 200, foc_discount: -500, discount: -100, extra: 50, total: 2650, trips: [{ subtotal: 1800 }, { subtotal: 1200 }],
      warnings: [{ code: 'no_rate', trip: 1, message: 'no rate' }] };
    const m = moneyOf(q, [0, 2], 3);
    expect(m).toEqual({ seat: 3000, addOn: 200, focDiscount: 500, discount: 100, extra: 50, base: 3200, total: 2650, perTrip: [1800, null, 1200] });
    expect([...noRateTrips(q, [0, 2]).keys()]).toEqual([2]);
  });
  it('seats: open, tight, full, over, provisional, no limit (legacy getAllotment over GET /v1/availability)', () => {
    const day = (o: object) => ({ route_id: 'r1', service_date: '2026-12-05', booked_pax: 10, locked_pax: 0, available_seats: 30, deployments: [{ boat_id: 'b1', capacity: 40, chartered: false }], ...o });
    expect(allotOf(day({}), false)!.state).toBe('open');
    expect(allotOf(day({ booked_pax: 34, available_seats: 6 }), false)!.state).toBe('tight');
    expect(allotOf(day({ booked_pax: 40, available_seats: 0 }), false)!.state).toBe('full');
    expect(allotOf(day({ deployments: [] }), false)!.state).toBe('no-allotment');
    expect(allotOf(day({ unlimited: true, available_seats: null }), false)!.state).toBe('no-limit');
    expect(reviewChip(allotOf(day({}), false), 3)!.text).toBe('30 free');
    expect(reviewChip(allotOf(day({ available_seats: 2 }), false), 3)!.text).toBe('OVER 3/2');
    expect(reviewChip(allotOf(day({ deployments: [] }), false), 3)!.text).toBe('PROVISIONAL');
    expect(reviewChip(allotOf(day({}), true), 3)!.text).toBe('NO LIMIT');
    const b = tripBadge(allotOf(day({}), false), 3)!;
    expect(b.tag).toBe('OPEN');
    expect(b.html.replace(/<[^>]+>/g, '')).toBe('30 seats available · 1 boat (10/40 booked)');
    expect(tripBadge(allotOf(day({ available_seats: 2 }), false), 3)!.over).toMatch(/^⚠ Over capacity · 3 pax requested · only 2 seats left/);
  });
  it('a zone is offered when the rate type has an adult price there', () => {
    const rt: RateType = { id: 'rt1', routes: [{ route_id: 'r1', zones: { PK: { net: { ad_fr: 1500, chd_fr: 900 } }, KL: { net: { ad_fr: 0, ad_th: 0 } } } }] };
    expect(zoneOffered(rt, 'r1', 'PK')).toBe(true);
    expect(zoneOffered(rt, 'r1', 'KL')).toBe(false);
    expect(zoneOffered(rt, 'r1', 'RN')).toBe(false);
    expect(zoneOffered(rt, '', 'RN')).toBe(true);
  });
});

describe('checks and answers', () => {
  it('the plain checks list legacy\'s words, in its order', () => {
    expect(missing(newDraft())).toEqual(['Agent / B2C channel', 'Trip (route + date)', 'Pax (at least 1)', 'Lead passenger name', 'Rate Type', 'Lead nationality (cannot auto-detect — please pick)', 'Guide language']);
    expect(missing(draft())).toEqual([]);
  });
  it('409 questions: legacy SAVE_RULES text, else the generic one', () => {
    const e = { status: 409, code: 'route_not_in_programme', message: 'Route r9 is not in the agent\'s programme. Add it to the agent\'s programme first, or send programme_anyway: true' };
    expect(saveQuestion(e, () => 'x')).toBe('Route r9 is not in the agent\'s programme\n\nConfirm to save anyway?');
    expect(saveQuestion({ status: 409, code: 'over_quota' }, () => 'generic')).toBe('generic');
  });
  it('400 booking_incomplete: legacy\'s alert with the server\'s list', () => {
    expect(incompleteAlert({ code: 'booking_incomplete', body: { incomplete: [{ message: 'Guide language' }, { message: 'Hotel / pickup location' }] } }))
      .toBe('Cannot confirm — please complete:\n\n· Guide language\n· Hotel / pickup location');
    expect(incompleteAlert({ code: 'other' })).toBeNull();
  });
  it('the save toast follows the status the server decided', () => {
    expect(savedToast({ status: 'confirmed' }, 'BK-1')).toEqual({ kind: 'success', title: 'บันทึก booking แล้ว', id: 'BK-1', status: 'CONFIRMED', sub: '' });
    expect(savedToast({ status: 'pending_approval' }, 'BK-1').title).toBe('บันทึกแล้ว · รออนุมัติ');
    expect(savedToast({ status: 'quote' }, 'BK-1').kind).toBe('success');
  });
});
