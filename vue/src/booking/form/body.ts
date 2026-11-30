/* §vue6a · New booking: the request bodies and what the form shows from the server's answers. Pure functions (tested in
   body.test.ts against legacy's own laOpsToServer and laOpsQuote.buildRequest).

   · createBody  = legacy toServer(bookingV2CommitBooking's booking, true) (js/ops/40-ops-bookings.js) for the fields the 6a form has;
                   the fields it does not have yet go as legacy sends them for a form left untouched (no pickup, no add-ons, …).
   · quoteBody   = legacy laOpsQuote.buildRequest(draft) (js/ops/51-ops-quote.js): POST /v1/quote.
   · allotOf     = legacy getAllotment's seat answer as js/ops/50-ops-availability.js lays the server's GET /v1/availability over it.
   Prices, seats, zones, statuses: the server's. The form only shows them. */
import type { FormAgent, FormAvail, FormDraft, FormTrip, Guides, Pax, PaxKey, Quote, RateType } from './types';
import { PAX_GRID } from './types';

/** legacy bookingV2LocalYMD: YYYY-MM-DD in the browser's own day */
export function localYMD(d: Date): string {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
export const emptyPax = (): Pax => ({ ad_fr: 0, chd_fr: 0, inf_fr: 0, foc_fr: 0, ad_th: 0, chd_th: 0, inf_th: 0, foc_th: 0 });
/** legacy bookingV2NewTrip: no route, tomorrow, zone PK, no pax */
export function newTrip(now: Date = new Date()): FormTrip {
  return { routeId: '', date: localYMD(new Date(now.getTime() + 864e5)), zone: 'PK', pax: emptyPax() };
}
/** legacy bookingV2NewBooking, the fields the 6a form keeps */
export function newDraft(now: Date = new Date()): FormDraft {
  return {
    code: '', bookingDate: localYMD(now), createdBy: '', confirmedBy: '', voucherRef: '', agentId: null, rateTypeRef: null,
    leadPax: '', leadPhone: '', leadEmail: '', leadNationality: '',
    guides: { english: false, russian: false, chinese: false, otherLang: '' }, notes: '', trips: [newTrip(now)],
  };
}

/* ── pax (legacy bookingV2PaxTot / bookingV2PaxAllTot: counts, not prices) ── */
export const paxOf = (p: Partial<Pax> | undefined, kind: 'ad' | 'chd' | 'inf' | 'foc') => (+(p?.[(kind + '_fr') as PaxKey] || 0)) + (+(p?.[(kind + '_th') as PaxKey] || 0));
export const paxAll = (p: Partial<Pax> | undefined) => PAX_GRID.reduce((s, k) => s + (+(p?.[k] || 0)), 0);
/** legacy paxClean: whole positive counts only */
export function paxClean(p: Partial<Pax> | undefined): Partial<Pax> {
  const out: Partial<Pax> = {};
  for (const k of Object.keys(p || {}) as PaxKey[]) { const n = Math.round(+(p![k] || 0)); if (n > 0) out[k] = n; }
  return out;
}

/** the agent field's text (legacy bookingV2GetAgentDDOptions label) */
export const agentLabel = (a: Pick<FormAgent, 'code' | 'name'>, market: string) => '[' + market + '] ' + (a.code ?? '') + ' · ' + (a.name ?? '');
/** legacy bookingV2RouteDDOpts' source (bkV2BookableRoutes): the agent's contract programmes when it has any, else its rate type's routes */
export function bookableRouteIds(agent: FormAgent | null, rt: RateType | null): { ids: string[]; src: 'contract' | 'ratetype'; rtIds: string[] } {
  const rtIds = (rt?.routes ?? []).map((r) => r.route_id);
  const prog = [...new Set((agent?.program_route_ids ?? []).filter(Boolean))];
  return prog.length ? { ids: prog, src: 'contract', rtIds } : { ids: rtIds, src: 'ratetype', rtIds };
}
/** LA_PICKUP_ZONES / laZoneLabel (08-app.js) */
export const ZONES = ['PK', 'KL', 'RN', 'NoTransfer'] as const;
export const zoneLabel = (z: string) => ({ PK: 'PK · Phuket', KL: 'KL · Khao Lak', RN: 'RN · Ranong', NoTransfer: 'No Transfer', NT: 'No Transfer' } as Record<string, string>)[z] || z || 'No Transfer';
/** the rate type's net seat prices of a route-zone (legacy rt.seatRates[route][zone], ops/17 fromServer: the net tier) */
export const netOf = (rt: RateType | null, routeId: string, zone: string) => rt?.routes?.find((r) => r.route_id === routeId)?.zones?.[zone]?.net ?? null;
/** legacy zoneAvailable (bookingV2RenderTripsSection): a zone the rate type has an adult price for, FR or TH. Draws the strike-through
    button only; the server prices the trip (a zone without a rate comes back as the quote's no_rate warning) */
export function zoneOffered(rt: RateType | null, routeId: string, zone: string): boolean {
  if (!routeId || !rt) return true;
  const n = netOf(rt, routeId, zone);
  return !!n && ((n.ad_fr || 0) > 0 || (n.ad_th || 0) > 0);
}

/* ── POST /v1/quote · legacy laOpsQuote.buildRequest(draft) ── */
export interface QuoteReq { body: Record<string, unknown>; map: number[] }
export function quoteBody(d: FormDraft): QuoteReq | null {
  const trips: Record<string, unknown>[] = [], map: number[] = [];
  d.trips.forEach((t, i) => {
    if (!t || !t.routeId || !t.date || paxAll(t.pax) === 0) return;
    const o: Record<string, unknown> = { routeId: t.routeId, date: t.date, pax: paxClean(t.pax) };
    if (t.zone) o.zone = t.zone;
    // a new trip's defaults (bookingV2NewTrip: no overnight charge, charter priced by rate) go as legacy sends them
    o.ovnCharge = 0; o.charterPriceMode = 'rate'; o.charterPriceManual = 0;
    trips.push(o); map.push(i);
  });
  if (!trips.length) return null;
  const body: Record<string, unknown> = { trips };
  if (d.agentId) body.agentId = d.agentId;
  if (d.rateTypeRef) body.rateTypeRef = d.rateTypeRef;
  if (d.bookingDate) body.bookingDate = String(d.bookingDate).slice(0, 10);
  body.priceMode = 'rate';
  body.staffPurpose = 'welfare';          // legacy's draft default (bookingV2NewBooking), sent with every quote
  if (d.leadNationality) body.leadNationality = d.leadNationality;
  return { body, map };
}

/* ── POST /v1/bookings · legacy toServer(newBk, true) ── */
export type Intent = 'confirm' | 'quote';
/** legacy bookingV2CommitBooking's paymentSnapshot: the agent's contract terms frozen on the booking (a client fact the server keeps) */
export const paymentSnapshotOf = (a: FormAgent | null) => ({
  method: a?.pay_type === 'invoice' ? 'credit' : 'prepaid', netDays: Math.round(+(a?.credit_days || 0)) || 0, source: 'contract', contractVersion: String(a?.contract_version || ''),
});
const guidesOf = (g: Guides) => ({ english: !!g.english, russian: !!g.russian, chinese: !!g.chinese, otherLang: g.otherLang || '' });
export function createBody(d: FormDraft, agent: FormAgent | null, intent: Intent): Record<string, unknown> {
  const b: Record<string, unknown> = {};
  /* §opsCode (Q45) · only a code the server reserved for this form is sent; without one the server numbers the booking
     (legacy sent a locally minted id as external_id then; Vue mints nothing) */
  if (d.code) { b.external_id = d.code; b.code = d.code; }
  b.intent = intent;
  Object.assign(b, {
    schemaVer: 2, soldBy: null, staffId: null, staffPurpose: 'welfare',
    leadPax: d.leadPax, leadNationality: d.leadNationality || '', leadType: 'AD', leadFoc: false, leadPhone: d.leadPhone, leadEmail: d.leadEmail,
    // pickup (6b): legacy's commit for a form with no pickup area chosen
    pickupAreaId: null, pickupSelf: false, pickupArea: '', pickupZone: 'PK', hotelName: '', roomNumber: '',
    dropoffSame: true, dropoffAreaId: null, dropoffArea: '', dropoffHotelName: '',
    largeLuggage: 0, priceMode: 'rate', manualTotal: null,
    bookingDate: String(d.bookingDate || '').slice(0, 10), createdBy: d.createdBy.trim(), confirmedBy: d.confirmedBy.trim(),
    notes: d.notes || '', note: '', agentId: d.agentId, voucherRef: d.voucherRef || '', rateTypeRef: d.rateTypeRef,
    adjustments: [], altPickups: [], allergy_list: [], attachments: [],
    guides: guidesOf(d.guides),
    specialMeals: { veg: 0, vegan: 0, halal: 0, allergies: '' },
    paymentSnapshot: paymentSnapshotOf(agent),
  });
  b.trips = d.trips.filter((t) => t.routeId && t.date).map((t) => ({
    routeId: t.routeId, date: t.date, pax: paxClean(t.pax), thai_passengers: null, ...(t.zone ? { zone: t.zone } : {}),
    pickup_text: null, ovnCharge: 0, charterPriceMode: 'rate', charterPriceManual: 0, charterPriceNote: '',
  }));
  b.passengers = [];
  b.addOns = [];
  return b;
}

/** legacy bookingV2CommitBooking's hard checks that are plain presence checks (its "Cannot save — please complete" list).
    The pickup rule for a confirm and everything about seats and prices are the server's (400 booking_incomplete, 409s). */
export function missing(d: FormDraft): string[] {
  const out: string[] = [];
  if (!d.agentId) out.push('Agent / B2C channel');
  if (!d.trips.some((t) => t.routeId && t.date)) out.push('Trip (route + date)');
  if (d.trips.reduce((s, t) => s + paxAll(t.pax), 0) <= 0) out.push('Pax (at least 1)');
  if (!d.leadPax.trim()) out.push('Lead passenger name');
  if (!d.rateTypeRef) out.push('Rate Type');
  if (!d.leadNationality) out.push('Lead nationality (cannot auto-detect — please pick)');
  const g = d.guides;
  if (!(g.english || g.russian || g.chinese || g.otherLang.trim())) out.push('Guide language');
  return out;
}
export const missingAlert = (list: string[]) => 'Cannot save — please complete:\n\n· ' + list.join('\n· ');

/* ── the quote laid over the form (legacy overlay: the server's numbers) ── */
export interface Money { seat: number; addOn: number; focDiscount: number; discount: number; extra: number; base: number; total: number; perTrip: (number | null)[] }
export function moneyOf(q: Quote | null, map: number[], tripCount: number): Money {
  const n = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : 0);
  const perTrip: (number | null)[] = Array.from({ length: tripCount }, () => null);
  if (q) map.forEach((di, ri) => { const s = q.trips?.[ri]; if (s && typeof s.subtotal === 'number') perTrip[di] = s.subtotal; });
  const seat = n(q?.seat), addOn = n(q?.add_on);
  return { seat, addOn, focDiscount: Math.abs(n(q?.foc_discount)), discount: Math.abs(n(q?.discount)), extra: n(q?.extra), base: seat + addOn, total: n(q?.total), perTrip };
}
/** legacy bookingV2NoRateTrips from the quote's no_rate / not_offered warnings: draft trip index → the server's message */
export function noRateTrips(q: Quote | null, map: number[]): Map<number, string> {
  const out = new Map<number, string>();
  for (const w of q?.warnings ?? []) if ((w.code === 'no_rate' || w.code === 'not_offered') && typeof w.trip === 'number' && map[w.trip] != null) out.set(map[w.trip]!, w.message || '');
  return out;
}

/* ── seats: legacy getAllotment as ops/50 apply() lays GET /v1/availability over it ── */
export type AllotState = 'open' | 'tight' | 'full' | 'all-chartered' | 'no-allotment' | 'no-limit';
export interface Allot { state: AllotState; hasAllotment: boolean; seatsAvailable: number; seatsConsumed: number; availableCapacity: number; boats: number; chartered: number; unplacedPax: number }
export function allotOf(s: FormAvail | undefined, land: boolean): Allot | null {
  if (!s) return null;
  const deps = s.deployments ?? [];
  const base = { seatsAvailable: 0, seatsConsumed: 0, availableCapacity: 0, boats: deps.length, chartered: deps.filter((x) => x.chartered).length, unplacedPax: +(s.unplaced_pax || 0) };
  if (land || s.unlimited) return { ...base, state: 'no-limit', hasAllotment: false };
  if (!deps.length) return { ...base, state: 'no-allotment', hasAllotment: false };
  const cap = deps.filter((x) => !x.chartered).reduce((t, x) => t + (+x.capacity || 0), 0);
  const consumed = +s.booked_pax || 0, locked = +s.locked_pax || 0, avail = Math.max(0, +(s.available_seats ?? 0) || 0);
  const fill = cap > 0 ? Math.round((consumed + locked) / cap * 100) : 0;
  const state: AllotState = deps.every((x) => x.chartered) ? 'all-chartered' : avail <= 0 ? 'full' : fill >= 80 ? 'tight' : 'open';
  return { ...base, state, hasAllotment: true, seatsAvailable: avail, seatsConsumed: consumed, availableCapacity: cap };
}
/** the review panel's seat chip (legacy bookingV2RenderReviewPanel allotChip) */
export interface Chip { text: string; style: string }
export function reviewChip(al: Allot | null, pax: number): Chip | null {
  if (!al) return null;
  if (!al.hasAllotment) return al.state === 'no-limit'
    ? { text: 'NO LIMIT', style: 'background:#F3EAFB;border:1px dashed #D7B5F0;color:#5B289A;font-size:9px;padding:1px 5px;border-radius:3px;font-weight:600' }
    : { text: 'PROVISIONAL', style: 'background:#fafafa;border:1px dashed #d3d1c7;color:#5A5A52;font-size:9px;padding:1px 5px;border-radius:3px;font-weight:600' };
  if (pax > al.seatsAvailable && pax > 0) return { text: 'OVER ' + pax + '/' + al.seatsAvailable, style: 'background:#FDE7E7;color:#a32d2d;font-size:9px;padding:1px 5px;border-radius:3px;font-weight:700' };
  if (al.state === 'full') return { text: 'FULL', style: 'background:#FDE7E7;color:#a32d2d;font-size:9px;padding:1px 5px;border-radius:3px;font-weight:700' };
  if (al.state === 'tight') return { text: al.seatsAvailable + ' left', style: 'background:#FFF6E5;color:#A05A1A;font-size:9px;padding:1px 5px;border-radius:3px;font-weight:600' };
  return { text: al.seatsAvailable + ' free', style: 'background:#E1F5EE;color:#0F6E56;font-size:9px;padding:1px 5px;border-radius:3px;font-weight:600' };
}
/** the trip card's seat badge (legacy bookingV2RenderTripsSection allotBadge): its look, its tag, its line (HTML: numbers only, no typed text) */
export interface Badge { bg: string; border: string; color: string; tag: string; dashed: boolean; html: string; over: string }
const B: Record<AllotState, Omit<Badge, 'html' | 'over'>> = {
  open: { bg: '#DDF1EA', border: '#DDF1EA', color: '#0B5A43', tag: 'OPEN', dashed: false },
  tight: { bg: '#FBEBD3', border: '#FBEBD3', color: '#7A4300', tag: 'TIGHT', dashed: false },
  full: { bg: '#FBE3E0', border: '#FBE3E0', color: '#8E2019', tag: 'FULL', dashed: false },
  'all-chartered': { bg: '#F4E8FB', border: '#D7B5F0', color: '#6B289A', tag: 'CHARTERED', dashed: false },
  'no-allotment': { bg: '#fafafa', border: '#d3d1c7', color: '#5A5A52', tag: 'PROVISIONAL', dashed: true },
  'no-limit': { bg: '#F3EAFB', border: '#D7B5F0', color: '#5B289A', tag: 'NO LIMIT', dashed: true },
};
export function tripBadge(al: Allot | null, pax: number): Badge | null {
  if (!al) return null;
  const num = (n: number) => `<strong style="font-family:'DM Mono',monospace;font-weight:500;font-variant-numeric:tabular-nums">${n}</strong>`;
  let html = '';
  if (al.state === 'open' || al.state === 'tight') {
    html = num(al.seatsAvailable) + ` seat${al.seatsAvailable === 1 ? '' : 's'} available · ${al.boats} boat${al.boats === 1 ? '' : 's'} (${al.seatsConsumed}/${al.availableCapacity} booked${al.chartered ? ` · ${al.chartered} chartered` : ''})`;
  } else if (al.state === 'full') html = `Sold out · all ${al.availableCapacity} seats booked. Ask dispatcher to add more boats in Boat Operation.`;
  else if (al.state === 'all-chartered') html = `All ${al.boats} boat${al.boats === 1 ? '' : 's'} chartered for this date · no seats available.`;
  else if (al.state === 'no-limit') html = 'Land programme · no daily quota set, so seats are <strong>not limited</strong>. Set one in Config &rarr; Programme if you want a cap.';
  else html = 'No boat assigned yet · this booking will be <strong>provisional</strong>. Confirmed once dispatcher assigns a boat in Boat Operation.'
    + (al.unplacedPax > 0 ? ` <strong style="font-family:Manrope,sans-serif;font-variant-numeric:tabular-nums">${al.unplacedPax}</strong> pax already waiting for a boat this day.` : '');
  const over = al.hasAllotment && pax > al.seatsAvailable && pax > 0
    ? `⚠ Over capacity · ${pax} pax requested · only ${al.seatsAvailable} seat${al.seatsAvailable === 1 ? '' : 's'} left. Booking can be saved but needs dispatcher action.` : '';
  return { ...B[al.state], html, over };
}

/** the question a save's 409 asks (legacy SAVE_RULES in ops/40-ops-bookings.js, by code); another *_anyway 409 asks the server's message */
export function saveQuestion(e: unknown, fallback: (e: unknown) => string): string {
  const r = (e || {}) as { code?: string; message?: string };
  const m = String(r.message || '');
  if (r.code === 'route_not_in_programme') return m.replace(/\. Add it to the agent's programme first, or send programme_anyway.*$/s, '') + '\n\nConfirm to save anyway?';
  if (r.code === 'no_charter_price') return 'WARNING - charter trip will be saved at 0 THB\n\n' + m.replace(/\. Send the agreed price.*$/s, '') +
    '\n\nPress Cancel to go back and enter the agreed charter price in the red box.\nPress OK only if this charter is really free.';
  if (r.code === 'charter_displaces_seats') return m.replace(/\. Send displace_anyway.*$/s, '') + '\n\nConfirm anyway · Notify dispatcher?';
  return fallback(e);
}

/** legacy bkNbfDMY: DD/MM/YYYY */
export function dmy(s: string): string { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s ?? '')); return m ? m[3] + '/' + m[2] + '/' + m[1] : String(s ?? ''); }

/** after the create: legacy's save toast (bookingV2CommitBooking) for the status the server decided */
export function savedToast(j: { status?: string }, id: string): { kind: 'success' | 'pending' | 'error'; title: string; id: string; status: string; sub: string } {
  const st = String(j.status || '').toUpperCase();
  if (j.status === 'pending_approval') return { kind: 'pending', title: 'บันทึกแล้ว · รออนุมัติ', id, status: 'PENDING APPROVAL', sub: 'ผจก.ต้องอนุมัติในแท็บ "รออนุมัติ"' };
  return { kind: st.indexOf('PENDING') >= 0 ? 'pending' : st.indexOf('REJECT') >= 0 ? 'error' : 'success', title: 'บันทึก booking แล้ว', id, status: st, sub: '' };
}
/** 400 booking_incomplete (a confirm the server finds incomplete): legacy's alert with the server's list (ops/40 commit wrapper) */
export function incompleteAlert(e: unknown): string | null {
  const r = (e || {}) as { code?: string; message?: string; body?: { incomplete?: { message?: string }[] } };
  if (r.code !== 'booking_incomplete') return null;
  const miss = (r.body?.incomplete ?? []).map((i) => i && i.message).filter(Boolean);
  return miss.length ? 'Cannot confirm — please complete:\n\n· ' + miss.join('\n· ') : String(r.message || '');
}
