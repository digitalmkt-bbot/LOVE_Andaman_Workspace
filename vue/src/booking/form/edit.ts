/* §vue6c · Edit an existing booking in the Vue form (legacy bookingV2EditBooking → the same form → bookingV2CommitBooking →
   js/ops/40-ops-bookings.js saveNow / planEdit). Pure functions, tested in edit.test.ts against legacy's own planEdit.

   · editLegacyReasons(ob)  which server bookings the Vue form cannot carry yet: their Edit stays legacy's (a Vue edit must never
                            drop or misprice something it does not show)
   · draftOf(ob)            the server's booking (GET /v1/bookings/{id}) as the form's draft: the reverse of body.ts
   · editBody(d, ctx)       legacy toServer(the commit's booking, false) for the fields the Vue form owns, nothing else: a field the
                            form does not show is never sent, so the server keeps it (no carry-over list to forget)
   · planEdit(base, body)   legacy planEdit (§targetedWrites): one list item changed → that item's endpoint; else PATCH /v1/bookings/{id}
                            with the changed header fields and, whole, the lists that changed. The base is editBody of the draft as it
                            was opened, worked out with the same agent and areas, so an untouched form sends nothing.
   · editDiff(o, d, names)  legacy bookingV2EditDiff: the "what changed" lines the review panel and the Update question show (display only)
   §vue6d · add-ons, split pickups and seat-lock draws edit in Vue: the base keeps them as the booking holds them (raw), the body as
   legacy's commit rebuilds them (commitAddOns with the quote's money, commitAltPickups), the trips carry lockDraws and leave a private
   van's seat without a zone (ops/71 vanZone).
   §vue6e · charter trips (mode, boat, the agreed price and its note), the manual price and the house accounts' fields (sold by, staff
   member and purpose, company purpose) edit in Vue too: the draft carries them and the body sends them as legacy's commit → toServer.
   An overnight trip (outbound or return leg) is kept as the server holds it: its OVN fields go back as legacy's commit → toServer sends
   them, and its route, day and mode are not changed in Vue (legacy's commit moves a return leg when the return day changes: §ovnSync).
   Route upgrades, B2C and an unknown pax kind still edit in legacy.
   Statuses are the server's: an edit sends no status; Update on a quote asks POST /confirm, Save Draft on a live booking POST /unconfirm
   (ops/40 saveNow), and the server decides what the booking becomes. */
import type { AddOn, AltPickup, Attachment, FormAgent, FormDraft, FormTrip, Pax, PaxKey, Quote } from './types';
import { PAX_GRID } from './types';
import { addOnsOut, altPickupsOut, charterOut, charterPriceOut, ovnChargeOut, ovnOut, commitAddOns, commitAltPickups, isCompany, lockDrawsOut, sentZone, dmy, FOC_TYPES, focReasonText, focTotal, namedPassengers, newTrip, paxClean, paxOf, paymentSnapshotOf, pickupCellText, pickupWindow, PickupTextError, type AreaOf, type Intent } from './body';

/* ── the server's booking (GET /v1/bookings/{id}, the fields the edit reads) ── */
export interface EditTrip {
  id?: string;
  route_id: string;
  service_date?: string | null;
  booking_mode?: string | null;
  pax?: Record<string, number> | null;
  zone?: string | null;
  pickup_text?: string | null;
  pickup_time?: string | null;
  pickup_time_end?: string | null;
  pickup_at_pier?: boolean | null;
  thai_passengers?: { adults?: number; children?: number; infants?: number; free_of_charge?: number } | null;
  lock_draws?: Record<string, number> | null;
  ovn?: string | null;
  ovn_return_date?: string | null;
  ovn_of?: number | null;
  ovn_leg?: boolean | null;
  ovn_boat_back?: boolean | null;
  ovn_charge?: number | null;
  charter_boat_id?: string | null;
  charter_price_mode?: string | null;
  charter_price_manual?: number | null;
  charter_price_note?: string | null;
  operations?: { upgrade?: { from_route_id?: string; to_route_id?: string } | null } | null;
}
export interface EditBooking {
  id: string;
  external_id?: string | null;
  code?: string | null;
  version?: number | null;
  status?: string;
  agent_id?: string | null;
  rate_type_ref?: string | null;
  price_mode?: string | null;
  manual_total?: number | null;
  staff_purpose?: string | null;
  is_b2c_legacy?: boolean | null;
  is_company?: boolean | null;
  is_internal?: boolean | null;
  staff_id?: string | null;
  sold_by?: string | null;
  company_purpose?: string | null;
  voucher_ref?: string | null;
  booking_date?: string | null;
  created_by?: string | null;
  confirmed_by?: string | null;
  lead_pax?: string | null;
  lead_nationality?: string | null;
  lead_type?: string | null;
  lead_foc?: boolean | null;
  lead_phone?: string | null;
  lead_email?: string | null;
  pickup_area_id?: string | null;
  pickup_area?: string | null;
  pickup_zone?: string | null;
  pickup_self?: boolean | null;
  hotel_name?: string | null;
  room_number?: string | null;
  dropoff_same?: boolean | null;
  dropoff_area_id?: string | null;
  dropoff_area?: string | null;
  dropoff_hotel_name?: string | null;
  large_luggage?: number | null;
  notes?: string | null;
  guide_english?: boolean | null;
  guide_russian?: boolean | null;
  guide_chinese?: boolean | null;
  guide_other_lang?: string | null;
  special_meals_veg?: number | null;
  special_meals_vegan?: number | null;
  special_meals_halal?: number | null;
  special_meals_allergies?: string | null;
  allergy_list?: { name?: string; qty?: number }[] | null;
  cash_on_tour_amount?: number | null;
  cash_on_tour_currency?: string | null;
  cash_on_tour_handling?: string | null;
  cash_on_tour_note?: string | null;
  foc_type?: string | null;
  foc_reason?: string | null;
  total?: number | null;
  trips?: EditTrip[];
  passengers?: { name?: string; nationality?: string | null; type?: string | null; foc?: boolean | null }[];
  adjustments?: { kind?: string; mode?: string; value?: number; label?: string | null; note?: string | null }[];
  attachments?: { id: string; name?: string | null; mime?: string | null; size?: number | null; kind?: string | null }[];
  add_ons?: { type: string; label?: string | null; amount?: number | null; qty?: number | null; note?: string | null; join_adults?: number | null; join_children?: number | null }[] | null;
  alt_pickups?: { who?: string | null; ad?: number | null; chd?: number | null; inf?: number | null; foc?: number | null; area_id?: string | null; area?: string | null; zone?: string | null;
    place?: string | null; drop_same?: boolean | null; drop_area_id?: string | null; drop_area?: string | null; drop_zone?: string | null; drop_place?: string | null }[] | null;
  order_lines?: unknown[] | null;
  addon_of?: string | null;
}

/* ── which bookings still edit in legacy ── */
const PAX_KEYS = new Set<string>(PAX_GRID);
/** why the Vue form cannot edit this booking yet (empty = it can). One line per reason, in English, for the button's title.
    §vue6e · a charter trip, a manual price and a house account (walk-in / staff / company) edit in Vue now. */
export function editLegacyReasons(ob: EditBooking): string[] {
  const out: string[] = [];
  const trips = ob.trips ?? [];
  const add = (c: boolean, why: string) => { if (c && !out.includes(why)) out.push(why); };
  add(trips.some((t) => !!t.operations?.upgrade), 'route upgrade');
  add(trips.some((t) => Object.entries(t.pax || {}).some(([k, n]) => !PAX_KEYS.has(k) && +n > 0)), 'a pax kind the form has no box for');
  add(/^b2c_/.test(String(ob.external_id || '')) || ob.agent_id === 'a_b2c' || !!ob.is_b2c_legacy || (ob.order_lines ?? []).length > 0 || !!ob.addon_of, 'Love Kingdom (B2C) booking');
  return out;
}

/* ── server → draft ── */
/** legacy focReasonSplit (08-app.js): the saved reason back into the fixed type and the note */
export function focReasonSplit(type: string, reason: string): { type: string; note: string } {
  const r = String(reason || '').trim();
  const l = FOC_TYPES.find((x) => x.id === type)?.l || '';
  if (l && r === l) return { type, note: '' };
  if (l && r.indexOf(l + ' · ') === 0) return { type, note: r.slice(l.length + 3) };
  if (type) return { type, note: r };
  for (const t of FOC_TYPES) { if (r === t.l) return { type: t.id, note: '' }; if (r.indexOf(t.l + ' · ') === 0) return { type: t.id, note: r.slice(t.l.length + 3) }; }
  return { type: focTypeGuess(r), note: r };
}
/** legacy focTypeGuess: an old reason with no type, read for its words */
function focTypeGuess(r: string): string {
  if (!r.trim()) return '';
  if (/fam ?trip/i.test(r)) return 'fam';
  if (/inspect|อินสเปค|ดูงาน|อบรม|ลงเกาะ/i.test(r)) return 'insp';
  if (/guide|ไกด์|ไกค์|\bTL\b|tour ?lead/i.test(r)) return 'guide';
  if (/แถม|10\s*\+\s*1|1\s*\+\s*1/i.test(r)) return 'promo';
  if (/voucher|บัตรกำนัล/i.test(r)) return 'voucher';
  if (/influencer|blogger|เพจ|content|tiktok|\bPR\b/i.test(r)) return 'pr';
  if (/staff|welfare|พนักงาน/i.test(r)) return 'staff';
  if (/comp|ชดเชย|vip/i.test(r)) return 'comp';
  return '';
}
/** the trip's pax as the server keeps them (its key order first, as legacy's clone), every grid box present */
function paxOfServer(p: Record<string, number> | null | undefined): Pax {
  const out = {} as Pax;
  for (const k of Object.keys(p || {})) if (PAX_KEYS.has(k)) out[k as PaxKey] = Math.max(0, Math.round(+p![k]! || 0));
  for (const k of PAX_GRID) if (!(k in out)) out[k] = 0;
  return out;
}
const ATT_KINDS = ['upload', 'paste', 'capture'];
export function tripOf(t: EditTrip): FormTrip {
  const th = t.thai_passengers;
  const out: FormTrip = {
    routeId: t.route_id || '', date: String(t.service_date || '').slice(0, 10), zone: t.zone || '', pax: paxOfServer(t.pax),
    // §pickupTyped2 · as typed while it fits the window, else the window joined (ops/40 tripFrom)
    pickupTime: t.pickup_text || pickupCellText(t), pickupTimeEdited: false,
    ...(t.booking_mode === 'charter' ? { bookingMode: 'charter' as const, charterBoatId: t.charter_boat_id || null } : {}),
    // §vue6e · ops/40 tripFrom's OVN fields
    ...(t.ovn || t.ovn_leg || t.ovn_return_date || +(t.ovn_charge || 0) > 0 || t.ovn_boat_back ? { ovn: t.ovn || null, ovnReturnDate: t.ovn_return_date || '', ovnLeg: !!t.ovn_leg,
      ovnOf: t.ovn_boat_back === true ? 'boatback' : t.ovn_of != null ? t.ovn_of : null, ovnCharge: +(t.ovn_charge || 0) || 0 } : {}),
    opsTripId: t.id, lockDrawSel: Object.fromEntries(Object.entries(t.lock_draws || {}).map(([k, n]) => [k, +n || 0])), charterPriceMode: t.charter_price_mode || '', charterPriceManual: +(t.charter_price_manual || 0) || 0, charterPriceNote: t.charter_price_note || '',
  };
  if (th && typeof th === 'object') out.nat = { ad: Math.max(0, Math.round(+(th.adults || 0))), chd: Math.max(0, Math.round(+(th.children || 0))), inf: Math.max(0, Math.round(+(th.infants || 0))), foc: Math.max(0, Math.round(+(th.free_of_charge || 0))) };
  return out;
}
/** the server's booking as the form's draft (legacy bookingV2EditBooking's clone, for the fields the Vue form has) */
export function draftOf(ob: EditBooking): FormDraft {
  const trips = (ob.trips ?? []).map(tripOf);
  const same = ob.dropoff_same !== false;
  const foc = focReasonSplit(ob.foc_type || '', ob.foc_reason || '');
  const cotNone = ob.cash_on_tour_amount == null && !ob.cash_on_tour_handling && !ob.cash_on_tour_note;
  return {
    code: ob.external_id || ob.code || ob.id,
    bookingDate: String(ob.booking_date || '').slice(0, 10), createdBy: ob.created_by || '', confirmedBy: ob.confirmed_by || '',
    voucherRef: ob.voucher_ref || '', agentId: ob.agent_id ?? null, rateTypeRef: ob.rate_type_ref ?? null,
    leadPax: ob.lead_pax || '', leadPhone: ob.lead_phone || '', leadEmail: ob.lead_email || '', leadNationality: ob.lead_nationality || '',
    guides: { english: !!ob.guide_english, russian: !!ob.guide_russian, chinese: !!ob.guide_chinese, otherLang: ob.guide_other_lang || '' },
    notes: ob.notes || '',
    trips: trips.length ? trips : [newTrip()],
    leadFoc: !!ob.lead_foc, leadType: ob.lead_type || 'AD',
    passengers: (ob.passengers ?? []).map((p) => ({ name: p.name || '', nationality: p.nationality || '', type: p.type || 'AD', foc: !!p.foc })),
    pickupAreaId: ob.pickup_area_id ?? null, pickupZoneFilter: ob.pickup_zone || trips.find((t) => t.zone)?.zone || 'PK',
    pickupSelf: !!ob.pickup_self, hotelName: ob.hotel_name || '', roomNumber: ob.room_number || '',
    dropoffSame: same, dropoffAreaId: same ? null : ob.dropoff_area_id ?? null, dropoffHotelName: same ? '' : ob.dropoff_hotel_name || '',
    // the hotel as saved is not asked about again (legacy's near-name question is for a name typed now)
    hotelConfirmedNew: ob.hotel_name || '',
    specialMeals: {
      veg: +(ob.special_meals_veg || 0) || 0, vegan: +(ob.special_meals_vegan || 0) || 0, halal: +(ob.special_meals_halal || 0) || 0, allergies: ob.special_meals_allergies || '',
      allergyList: (ob.allergy_list ?? []).filter((a) => a && a.name).map((a) => ({ name: String(a.name), qty: +(a.qty || 0) || 1 })),
    },
    largeLuggage: +(ob.large_luggage || 0) || 0,
    cashOnTour: cotNone ? null : { amount: +(ob.cash_on_tour_amount || 0) || 0, currency: ob.cash_on_tour_currency || 'THB', handling: ob.cash_on_tour_handling === 'separate' ? 'separate' : 'deduct', note: ob.cash_on_tour_note || '' },
    focType: foc.type, focReason: foc.note,
    adjustments: (ob.adjustments ?? []).map((a) => ({ kind: a.kind === 'extra' ? 'extra' : 'discount', mode: a.mode === 'percent' ? 'percent' : 'amount', value: +(a.value || 0) || 0, label: a.label || '', note: a.note || '' })),
    attachments: (ob.attachments ?? []).filter((a) => a && a.id).map((a) => ({ id: a.id, name: a.name || '', mime: a.mime || '', size: +(a.size || 0) || 0, kind: (ATT_KINDS.includes(String(a.kind)) ? a.kind : '') as Attachment['kind'] })),
    // §vue6d · ops/40 fromServer's add-ons and split pickups
    addOns: (ob.add_ons ?? []).map((a) => {
      const o: AddOn = { type: a.type, label: a.label || '', amount: +(a.amount || 0) || 0, qty: a.qty != null ? a.qty : 1, note: a.note || '' };
      if (a.join_adults !== undefined) o.jAd = a.join_adults; if (a.join_children !== undefined) o.jChd = a.join_children;
      return o;
    }),
    altPickups: (ob.alt_pickups ?? []).map((a): AltPickup => {
      const ad = +(a.ad || 0) || 0, chd = +(a.chd || 0) || 0, inf = +(a.inf || 0) || 0, foc = +(a.foc || 0) || 0;
      return { who: a.who || '', ad, chd, inf, foc, qty: ad + chd + inf + foc, area: a.area || '', zone: a.zone || '', place: a.place || '', areaId: a.area_id || '',
        dropSame: !!a.drop_same, dropAreaId: a.drop_area_id || '', dropArea: a.drop_area || '', dropZone: a.drop_zone || '', dropPlace: a.drop_place || '' };
    }),
    // §vue6e · the price mode and the house accounts' fields (ops/40 fromServer's header)
    priceMode: ob.price_mode === 'manual' ? 'manual' : 'rate', manualTotal: +(ob.manual_total || 0) || 0,
    soldBy: ob.sold_by || '', staffId: ob.staff_id || '', staffPurpose: ob.staff_purpose || '', companyPurpose: ob.company_purpose || '',
  };
}

/* ── draft → the edit's body (legacy toServer(commit, false), the form's fields only) ── */
export interface EditCtx {
  agent: FormAgent | null;
  areaOf: AreaOf;
  intent: Intent;
  /** Submitted by / Confirmed by as the server holds them (bookingV2CommitBooking keeps them when the form's box is empty) */
  origCreatedBy: string;
  origConfirmedBy: string;
  /** the login's name (legacy bookingV2LoginUser) */
  login: string;
  /** §vue6d · the quote the server answered for this draft (the add-on lines' money and labels, as legacy's commit reads them) */
  quote?: Quote | null;
  /** §vue6d · the lists as the booking holds them (the edit's base: legacy toServer(fromServer(the server's copy))), not as the commit rebuilds them */
  raw?: boolean;
}
type Body = Record<string, unknown>;
const text = (v: unknown) => (v === null || v === '' ? v : String(v));
/** the trip as legacy's commit rebuilds it and toServer sends it (a seat trip: no charter, OVN or lock fields; the id names it) */
function tripBody(t: FormTrip, d: FormDraft): Body {
  const pk = pickupWindow(t.pickupTime);
  if (!pk) throw new PickupTextError('Pickup time "' + t.pickupTime + '" on ' + t.date + ' is not a time (07:30), a window (07:30-07:45) or "Before 08:30 at pier"');
  const o: Body = { routeId: t.routeId, date: t.date, pax: paxClean(t.pax) };
  if (t.opsTripId) o.id = t.opsTripId;
  Object.assign(o, charterOut(t));
  const draws = lockDrawsOut(t);
  if (draws) o.lockDraws = draws;
  o.thai_passengers = thaiOut(t);
  const zone = sentZone(d, t);
  if (zone) o.zone = zone;
  Object.assign(o, pk);
  o.pickup_text = String(t.pickupTime ?? '').trim() || null;
  Object.assign(o, ovnOut(t));
  o.ovnCharge = ovnChargeOut(t);
  Object.assign(o, charterPriceOut(t));
  return o;
}
function thaiOut(t: FormTrip): Record<string, number> | null {
  const n = t.nat; if (!n || !(['ad', 'chd', 'inf', 'foc'] as const).some((k) => n[k] != null)) return null;
  const F: [keyof typeof n, string][] = [['ad', 'adults'], ['chd', 'children'], ['inf', 'infants'], ['foc', 'free_of_charge']];
  return Object.fromEntries(F.map(([k, f]) => [f, Math.max(0, Math.min(Math.round(paxOf(t.pax, k)), Math.round(+n[k] || 0)))]));
}
export function editBody(d: FormDraft, c: EditCtx): Body {
  const pa = c.areaOf(d.pickupAreaId), da = c.areaOf(d.dropoffAreaId);
  const foc = focTotal(d);
  const sm = d.specialMeals;
  // bookingV2CommitBooking: Confirmed by is the form's on a plain confirm (else the saved one, else the login); kept otherwise
  const typedBy = d.confirmedBy.trim();
  const confirmedBy = c.intent === 'confirm' && foc === 0 ? typedBy || c.origConfirmedBy || c.login || '' : c.origConfirmedBy || typedBy || '';
  const b: Body = {
    leadPax: text(d.leadPax), leadNationality: d.leadNationality || '', leadType: d.leadType || 'AD', leadFoc: !!d.leadFoc, leadPhone: text(d.leadPhone), leadEmail: text(d.leadEmail),
    pickupAreaId: text(d.pickupAreaId), pickupSelf: !!d.pickupSelf, pickupArea: pa?.name || '', pickupZone: pa?.zone || 'PK',
    hotelName: d.hotelName || '', roomNumber: d.roomNumber || '',
    dropoffSame: !!d.dropoffSame, dropoffAreaId: text(d.dropoffSame ? d.pickupAreaId : d.dropoffAreaId),
    dropoffArea: d.dropoffSame ? (pa?.name || '') : (da?.name || ''), dropoffHotelName: d.dropoffSame ? (d.hotelName || '') : (d.dropoffHotelName || ''),
    largeLuggage: Math.round(Number(d.largeLuggage) || 0),
    bookingDate: String(d.bookingDate || '').slice(0, 10), createdBy: d.createdBy.trim() || c.origCreatedBy || '', confirmedBy,
    notes: d.notes || '', agentId: text(d.agentId), voucherRef: d.voucherRef || '', rateTypeRef: text(d.rateTypeRef),
    // §vue6e · the commit's price mode and house-account fields (bookingV2CommitBooking: '' goes as null, the total only while manual)
    soldBy: d.soldBy || null, staffId: d.staffId || null, staffPurpose: d.staffPurpose || null,
    priceMode: d.priceMode || 'rate', manualTotal: d.priceMode === 'manual' ? Math.max(0, Number(d.manualTotal) || 0) : null,
  };
  if (d.companyPurpose) b.companyPurpose = d.companyPurpose;
  // FOC: the readable reason while the trips have FOC heads; the type is cleared (null) when they have none (§focType)
  if (foc > 0) { const r = focReasonText(d.focType, d.focReason); if (r) b.focReason = r; }
  b.focType = foc > 0 && d.focType ? d.focType : null;
  b.adjustments = d.adjustments.filter((a) => a && (Number(a.value) || 0) > 0)
    .map((a) => ({ kind: a.kind, mode: a.mode || 'amount', value: Number(a.value) || 0, label: a.label || undefined, note: a.note || undefined }));
  b.altPickups = altPickupsOut(c.raw ? d.altPickups : commitAltPickups(d.altPickups, c.areaOf));
  b.allergy_list = sm.allergyList.filter((a) => a && a.name).map((a) => ({ name: String(a.name), qty: Math.max(1, Math.floor(+a.qty || 1)) }));
  b.attachments = d.attachments.filter((a) => a && a.id).map((a) => (ATT_KINDS.includes(a.kind) ? { id: a.id, kind: a.kind } : { id: a.id }));
  b.guides = { english: !!d.guides.english, russian: !!d.guides.russian, chinese: !!d.guides.chinese, otherLang: d.guides.otherLang || '' };
  b.specialMeals = { veg: Math.round(+sm.veg || 0), vegan: Math.round(+sm.vegan || 0), halal: Math.round(+sm.halal || 0), allergies: sm.allergies || '' };
  // §cotClear · switched off = every column named with null, so the server clears it
  b.cashOnTour = d.cashOnTour
    ? { amount: Number(d.cashOnTour.amount) || 0, currency: d.cashOnTour.currency || 'THB', handling: d.cashOnTour.handling || 'deduct', note: (d.cashOnTour.note || '').trim() }
    : { amount: null, currency: null, handling: null, note: null };
  b.paymentSnapshot = paymentSnapshotOf(c.agent);
  b.trips = d.trips.filter((t) => t.routeId && t.date).map((t) => tripBody(t, d));
  b.passengers = namedPassengers(d.passengers.map((p) => ({ name: p.name, nationality: p.nationality || '', type: p.type || 'AD', foc: !!p.foc })));
  b.addOns = addOnsOut(c.raw ? d.addOns : commitAddOns(d, c.quote ?? null, isCompany(c.agent)));
  return b;
}

/* ── §targetedWrites · legacy planEdit / listOps / fieldDiff (js/ops/40-ops-bookings.js), the lists the form sends ── */
const LISTS: Record<string, { path: string; by: 'id' | 'pos'; noPatch?: boolean }> = {
  trips: { path: 'trips', by: 'id' },
  adjustments: { path: 'adjustments', by: 'pos' },
  altPickups: { path: 'alt-pickups', by: 'pos' },
  allergy_list: { path: 'allergies', by: 'pos' },
  attachments: { path: 'attachments', by: 'id', noPatch: true },
};
const J = (v: unknown) => JSON.stringify(v === undefined ? null : v);
type Op = { m: 'POST' | 'PATCH' | 'DELETE'; ref?: string; body?: unknown } | null;
function fieldDiff(was: Body | undefined, now: Body | undefined): Body | null {
  const d: Body = {}; let any = false;
  for (const k of Object.keys(now || {})) if (J(now![k]) !== J((was || {})[k])) { d[k] = now![k]; any = true; }
  for (const k of Object.keys(was || {})) if (!(k in (now || {}))) { d[k] = null; any = true; }
  return any ? d : null;
}
function listOps(key: string, a0: unknown, b0: unknown): Op[] | null {
  const spec = LISTS[key]!; const a = (a0 || []) as Body[]; const b = (b0 || []) as Body[];
  if (J(a) === J(b)) return [];
  if (spec.by === 'id') {
    const ida = a.map((x) => x && (x.id as string)), idb = b.map((x) => x && (x.id as string));
    const kept = ida.filter((id) => id && idb.includes(id)), keptB = idb.filter((id) => id && ida.includes(id));
    if (J(kept) !== J(keptB)) return null;
    const ops: Op[] = [];
    for (const id of ida) if (id && !idb.includes(id)) ops.push({ m: 'DELETE', ref: id });
    b.forEach((x, i) => {
      const id = x && (x.id as string);
      if (!id || !ida.includes(id)) { ops.push(i !== b.length - 1 ? null : { m: 'POST', body: x }); return; }
      const df = fieldDiff(a[ida.indexOf(id)], x);
      if (df) ops.push(spec.noPatch ? null : { m: 'PATCH', ref: id, body: df });
    });
    return ops.some((o) => o === null) ? null : ops;
  }
  if (b.length === a.length + 1 && J(a) === J(b.slice(0, a.length))) return [{ m: 'POST', body: b[b.length - 1] }];
  if (b.length === a.length - 1) {
    for (let i = 0; i < a.length; i++) if (J(a.slice(0, i).concat(a.slice(i + 1))) === J(b)) return [{ m: 'DELETE', ref: String(i) }];
    return null;
  }
  if (b.length === a.length) {
    const at: number[] = [];
    a.forEach((x, i) => { if (J(x) !== J(b[i])) at.push(i); });
    if (at.length === 1) return [{ m: 'PATCH', ref: String(at[0]), body: fieldDiff(a[at[0]!], b[at[0]!]) }];
  }
  return null;
}
export type EditPlan = { item: { method: 'POST' | 'PATCH' | 'DELETE'; path: string; body: Body } } | { patch: Body };
/** the request legacy's saveNow sends for this before / after: an item write or a PATCH of what changed ({patch: {}} = nothing) */
export function planEdit(base: Body | null, body: Body): EditPlan {
  if (!base) return { patch: body };
  const patch: Body = {}; let item: { method: 'POST' | 'PATCH' | 'DELETE'; path: string; body: unknown } | null = null; let count = 0, complex = false;
  for (const k of Object.keys(body)) {
    if (LISTS[k] || k === 'rate' || k === 'external_id') continue;
    if (J(body[k]) !== J(base[k])) patch[k] = body[k];
  }
  const changed: string[] = [];
  for (const k of Object.keys(LISTS)) {
    if (!(k in body)) continue;
    const ops = listOps(k, base[k], body[k]);
    if (ops && !ops.length) continue;
    changed.push(k);
    if (ops === null) { complex = true; continue; }
    count += ops.length;
    if (ops.length === 1) { const op = ops[0]!; item = { method: op.m, path: '/' + LISTS[k]!.path + (op.ref !== undefined ? '/' + encodeURIComponent(op.ref) : ''), body: op.body }; }
  }
  if (!complex && count === 1 && !Object.keys(patch).length && item) return { item: { method: item.method, path: item.path, body: { ...((item.body as Body) || {}) } } };
  for (const k of changed) patch[k] = body[k];
  return { patch };
}
export const planEmpty = (p: EditPlan) => 'patch' in p && !Object.keys(p.patch).length;
/** the base and the plan for a draft opened from `orig`: both bodies worked out with the same agent lookup and areas, so only what the
    person changed differs (an agent changed: its contract's payment terms go with it, as legacy's commit). A base the form cannot read
    (an unreadable saved pickup text) sends the whole body, as legacy's baseFor. */
export function editPlanOf(orig: FormDraft, now: FormDraft, c: Omit<EditCtx, 'agent'> & { agentOf: (id: string | null) => FormAgent | null }): EditPlan {
  const body = editBody(now, { ...c, agent: c.agentOf(now.agentId) });
  let base: Body | null = null;
  try { base = editBody(orig, { ...c, agent: c.agentOf(orig.agentId), raw: true }); } catch { base = null; }
  return planEdit(base, body);
}

/* ── the statuses (ops/40 saveNow): a PATCH never sends one ── */
export const NOT_YET_CONFIRMED = ['draft', 'quote', 'pending'];
/** the command the save needs after the edit, for the status the server answered: Update on a quote → confirm; Save Draft on a live one → unconfirm */
export function statusCommand(intent: Intent, status: string): 'confirm' | 'unconfirm' | null {
  if (intent === 'confirm' && NOT_YET_CONFIRMED.includes(status)) return 'confirm';
  if (intent === 'quote' && ['confirmed', 'pending_foc', 'pending_approval'].includes(status)) return 'unconfirm';
  return null;
}
/** the flag a save's 409 takes (legacy SAVE_RULES: booking_closed → edit_anyway, …); other 409s name theirs */
export const SAVE_FLAGS: Record<string, string> = { booking_closed: 'edit_anyway', route_not_in_programme: 'programme_anyway', no_charter_price: 'free_anyway', charter_displaces_seats: 'displace_anyway' };

/* ── §nbDiff · legacy bookingV2EditDiff: what the person changed, from → to (display only) ── */
export interface DiffLine { lab: string; from: string; to: string; tone: '' | 'mono' | 'warn' | 'money'; chip?: string; note?: string }
export interface DiffNames { agent: (id: string) => string; rate: (id: string) => string; area: (id: string) => string; route: (id: string) => string }
export function editDiff(o: FormDraft, d: FormDraft, nm: DiffNames, money: { was: number; now: number | null; drift: boolean }): DiffLine[] {
  const out: DiffLine[] = [];
  const S = (x: unknown) => String(x == null ? '' : x).trim();
  const add = (lab: string, a: unknown, b: unknown, tone: DiffLine['tone'] = '') => { if (S(a) !== S(b)) out.push({ lab, from: S(a), to: S(b), tone }); };
  const px = (p: Pax) => { const L = { ad: 'AD', chd: 'CHD', inf: 'INF', foc: 'FOC' }; const r: string[] = []; (['ad', 'chd', 'inf', 'foc'] as const).forEach((k) => { const n = paxOf(p, k); if (n) r.push(n + ' ' + L[k]); }); return r.join(' · ') || '0'; };
  const pxN = (p: Pax) => (['ad', 'chd', 'inf', 'foc'] as const).reduce((s, k) => s + paxOf(p, k), 0);
  if (S(o.agentId) !== S(d.agentId)) add('Agent', o.agentId ? nm.agent(o.agentId) : '', d.agentId ? nm.agent(d.agentId) : '');
  add('Voucher', o.voucherRef, d.voucherRef, 'mono');
  if (S(o.rateTypeRef) !== S(d.rateTypeRef)) add('Rate type', o.rateTypeRef ? nm.rate(o.rateTypeRef) : '', d.rateTypeRef ? nm.rate(d.rateTypeRef) : '');
  add('ชื่อลูกค้า', o.leadPax, d.leadPax);
  add('เบอร์โทร', o.leadPhone, d.leadPhone, 'mono');
  add('อีเมล', o.leadEmail, d.leadEmail);
  add('สัญชาติ', o.leadNationality, d.leadNationality);
  const ot = o.trips.filter((t) => t && t.routeId), dt = d.trips.filter((t) => t && t.routeId);
  if (ot.length !== dt.length) add('จำนวนทริป', ot.length + ' ทริป', dt.length + ' ทริป');
  for (let i = 0; i < Math.min(ot.length, dt.length); i++) {
    const a = ot[i]!, b = dt[i]!, pre = Math.max(ot.length, dt.length) > 1 ? 'ทริป ' + (i + 1) + ' · ' : '';
    if (S(a.routeId) !== S(b.routeId)) add(pre + 'โปรแกรม', nm.route(a.routeId), nm.route(b.routeId));
    if (S(a.date) !== S(b.date)) add(pre + 'วันเดินทาง', a.date ? dmy(a.date) : '', b.date ? dmy(b.date) : '', 'mono');
    if (px(a.pax) !== px(b.pax)) { const dn = pxN(b.pax) - pxN(a.pax); out.push({ lab: pre + 'จำนวนคน', from: px(a.pax), to: px(b.pax), tone: 'mono', chip: dn ? (dn > 0 ? '+' : '') + dn + ' pax' : '' }); }
    if (b.pickupTimeEdited && S(a.pickupTime) !== S(b.pickupTime)) add(pre + 'เวลารับ', a.pickupTime, b.pickupTime, 'mono');
  }
  const self = (x: boolean) => (x ? 'ลูกค้ามาเองที่ท่าเรือ' : 'รถไปรับที่จุดรับ');
  if (!!o.pickupSelf !== !!d.pickupSelf) out.push({ lab: 'ขารับ', from: self(o.pickupSelf), to: self(d.pickupSelf), tone: 'warn', note: d.pickupSelf ? 'ขาไปจะไม่มีรถไปรับ และไม่ขึ้นในใบงานรถขาไป' : 'รถจะไปรับที่จุดรับ และขึ้นในใบงานรถขาไป' });
  if (S(o.pickupAreaId) !== S(d.pickupAreaId)) add('พื้นที่รับ', o.pickupAreaId ? nm.area(o.pickupAreaId) : '', d.pickupAreaId ? nm.area(d.pickupAreaId) : '');
  add('โรงแรม / จุดรับ', o.hotelName, d.hotelName);
  add('ห้อง', o.roomNumber, d.roomNumber, 'mono');
  const dr = (x: FormDraft) => ((x.dropoffSame !== false && !x.dropoffAreaId && !S(x.dropoffHotelName)) || x.dropoffSame === true ? 'เหมือนจุดรับ' : S(x.dropoffHotelName) || (x.dropoffAreaId ? nm.area(x.dropoffAreaId) : '') || '—');
  add('จุดส่งกลับ', dr(o), dr(d));
  add('กระเป๋าใหญ่', o.largeLuggage || '', d.largeLuggage || '');
  add('หมายเหตุ', o.notes, d.notes);
  const nAlt = (x: FormDraft['altPickups']) => (x || []).filter((a) => a && (S(a.who) || S(a.place) || a.areaId)).length;
  if (JSON.stringify(o.altPickups || []) !== JSON.stringify(d.altPickups || []) && (nAlt(o.altPickups) || nAlt(d.altPickups))) out.push({ lab: 'รับหลายจุด', from: nAlt(o.altPickups) + ' จุด', to: nAlt(d.altPickups) + ' จุด' + (nAlt(o.altPickups) === nAlt(d.altPickups) ? ' (แก้รายละเอียด)' : ''), tone: '' });
  const nAdj = (x: FormDraft['adjustments']) => x.filter((a) => a && (+a.value || 0)).length;
  const adjJ = (x: FormDraft['adjustments']) => JSON.stringify(x.map((a) => ({ kind: a.kind, mode: a.mode, value: +a.value || 0, label: a.label || '', note: a.note || '' })));
  if (adjJ(o.adjustments) !== adjJ(d.adjustments) && (nAdj(o.adjustments) || nAdj(d.adjustments))) out.push({ lab: 'ส่วนลด / ค่าใช้จ่ายเพิ่ม', from: nAdj(o.adjustments) + ' รายการ', to: nAdj(d.adjustments) + ' รายการ' + (nAdj(o.adjustments) === nAdj(d.adjustments) ? ' (แก้ยอด)' : ''), tone: '' });
  // the total · skipped while the saved total and today's rate disagree (§rtKeep drift: it differed before anything was touched)
  if (!money.drift && money.now != null) {
    const was = Math.round(money.was || 0), now = Math.round(money.now);
    if (was !== now && Number.isFinite(now)) out.push({ lab: 'ยอดรวม', from: '฿' + was.toLocaleString(), to: '฿' + now.toLocaleString(), tone: 'money' });
  }
  return out;
}
