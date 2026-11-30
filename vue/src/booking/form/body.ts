/* §vue6a · New booking: the request bodies and what the form shows from the server's answers. Pure functions (tested in
   body.test.ts against legacy's own laOpsToServer and laOpsQuote.buildRequest).

   · createBody  = legacy toServer(bookingV2CommitBooking's booking, true) (js/ops/40-ops-bookings.js) for the fields the 6a form has;
                   the fields it does not have yet go as legacy sends them for a form left untouched (no pickup, no add-ons, …).
   · quoteBody   = legacy laOpsQuote.buildRequest(draft) (js/ops/51-ops-quote.js): POST /v1/quote.
   · allotOf     = legacy getAllotment's seat answer as js/ops/50-ops-availability.js lays the server's GET /v1/availability over it.
   Prices, seats, zones, statuses: the server's. The form only shows them. */
import type { AddOn, Adjustment, AltPickup, FormAgent, FormAvail, FormDraft, FormTrip, Guides, Passenger, Pax, PaxKey, PickupArea, Quote, RateType, ThaiHeads } from './types';
import { PAX_GRID } from './types';

/** legacy bookingV2LocalYMD: YYYY-MM-DD in the browser's own day */
export function localYMD(d: Date): string {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
export const emptyPax = (): Pax => ({ ad_fr: 0, chd_fr: 0, inf_fr: 0, foc_fr: 0, ad_th: 0, chd_th: 0, inf_th: 0, foc_th: 0 });
/** legacy bookingV2NewTrip: no route, tomorrow, zone PK, no pax */
export function newTrip(now: Date = new Date()): FormTrip {
  return { routeId: '', date: localYMD(new Date(now.getTime() + 864e5)), zone: 'PK', pax: emptyPax(), pickupTime: '', pickupTimeEdited: false };
}
/** legacy bookingV2NewBooking, the fields the 6a form keeps */
export function newDraft(now: Date = new Date()): FormDraft {
  return {
    code: '', bookingDate: localYMD(now), createdBy: '', confirmedBy: '', voucherRef: '', agentId: null, rateTypeRef: null,
    leadPax: '', leadPhone: '', leadEmail: '', leadNationality: '',
    guides: { english: false, russian: false, chinese: false, otherLang: '' }, notes: '', trips: [newTrip(now)],
    leadFoc: false, leadType: 'AD', passengers: [],
    pickupAreaId: null, pickupZoneFilter: 'PK', pickupSelf: false, hotelName: '', roomNumber: '', dropoffSame: true, dropoffAreaId: null, dropoffHotelName: '', hotelConfirmedNew: '',
    specialMeals: { veg: 0, vegan: 0, halal: 0, allergies: '', allergyList: [] }, largeLuggage: 0, cashOnTour: null,
    focType: '', focReason: '', adjustments: [], attachments: [], addOns: [], altPickups: [],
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
/** §vue6c · an edit's quote (legacy buildRequest with ctx.editing): the booking's server id, the rate kept from the sale (§rtKeep 'keep',
    the form's only mode), and the booking's own staff purpose */
export interface QuoteEdit { bookingId: string; staffPurpose: string | null }
export function quoteBody(d: FormDraft, edit?: QuoteEdit): QuoteReq | null {
  const trips: Record<string, unknown>[] = [], map: number[] = [];
  d.trips.forEach((t, i) => {
    if (!t || !t.routeId || !t.date || paxAll(t.pax) === 0) return;
    const o: Record<string, unknown> = { routeId: t.routeId, date: t.date, pax: paxClean(t.pax) };
    if (t.opsTripId) o.id = t.opsTripId;
    const zone = sentZone(d, t);
    if (zone) o.zone = zone;
    // a new trip's defaults (bookingV2NewTrip: no overnight charge, charter priced by rate) go as legacy sends them; an edited trip's as the server holds them
    o.ovnCharge = 0;
    const mode = t.charterPriceMode ?? 'rate';
    if (mode) o.charterPriceMode = mode;
    o.charterPriceManual = Math.max(0, Number(t.charterPriceManual) || 0);
    if (t.charterPriceNote != null && String(t.charterPriceNote).trim()) o.charterPriceNote = String(t.charterPriceNote);
    trips.push(o); map.push(i);
  });
  if (!trips.length) return null;
  const body: Record<string, unknown> = { trips };
  if (d.agentId) body.agentId = d.agentId;
  if (d.rateTypeRef) body.rateTypeRef = d.rateTypeRef;
  if (d.bookingDate) body.bookingDate = String(d.bookingDate).slice(0, 10);
  body.priceMode = 'rate';
  if (!edit) body.staffPurpose = 'welfare';          // legacy's draft default (bookingV2NewBooking), sent with every quote
  else if (edit.staffPurpose) body.staffPurpose = edit.staffPurpose;
  if (d.leadNationality) body.leadNationality = d.leadNationality;
  // §w7a · the named guests' nationalities (client facts) so the server can judge nat_mix; the adjustments it prices
  const nats = namedPassengers(d.passengers);
  if (nats.length) body.passengers = nats;
  // §vue6d · the add-ons ticked (what the person picked: type, quantity, the join's heads; an amount only where the booking holds one)
  const addOns = d.addOns.filter((a) => a && a.type).map((a) => {
    const x: Record<string, unknown> = { type: String(a.type) };
    if (Number.isInteger(+a.qty) && +a.qty >= 1) x.qty = +a.qty;
    if (a.jAd != null && Number.isInteger(+a.jAd) && +a.jAd >= 0) x.jAd = +a.jAd;
    if (a.jChd != null && Number.isInteger(+a.jChd) && +a.jChd >= 0) x.jChd = +a.jChd;
    if (a.amount != null && Number.isFinite(+a.amount) && +a.amount >= 0) x.amount = +a.amount;
    return x;
  });
  if (addOns.length) body.addOns = addOns;
  const adj =d.adjustments.filter((a) => (Number(a.value) || 0) > 0).map((a) => ({ kind: a.kind, mode: a.mode, value: Number(a.value) || 0 }));
  if (adj.length) body.adjustments = adj;
  if (edit) { body.bookingId = edit.bookingId; body.rate = 'kept'; }
  return { body, map };
}

/* ── §vue6b · guests ── */
/** legacy toServer / buildRequest passengers: named rows only, trimmed */
export function namedPassengers(list: Passenger[]): Record<string, unknown>[] {
  return (list || []).filter((p) => p && String(p.name || '').trim()).map((p) => {
    const o: Record<string, unknown> = { name: String(p.name).trim() };
    if (p.nationality) o.nationality = String(p.nationality);
    if (p.type) o.type = String(p.type);
    if (p.foc != null) o.foc = !!p.foc;
    return o;
  });
}
/** the FOC heads on the draft (legacy q.totalFoc: a count; what they are worth is the server's foc_discount) */
export const focTotal = (d: Pick<FormDraft, 'trips'>) => d.trips.reduce((s, t) => s + paxOf(t.pax, 'foc'), 0);
/** legacy bookingV2SyncPassengers: the guest rows after the lead, one per head of the largest trip (the group travels on each trip),
    typed AD → CHD → INF → FOC; a row starred FOC keeps its seat while there are FOC heads. Sizes the form; decides no price. */
export function syncPassengers(d: FormDraft): void {
  let ad = 0, chd = 0, inf = 0, foc = 0, best = -1;
  for (const t of d.trips) {
    const n = paxAll(t.pax);
    if (n > best) { best = n; ad = paxOf(t.pax, 'ad'); chd = paxOf(t.pax, 'chd'); inf = paxOf(t.pax, 'inf'); foc = paxOf(t.pax, 'foc'); }
  }
  if (d.leadFoc && foc <= 0) d.leadFoc = false;
  const lead = d.leadFoc ? 'FOC' : ad > 0 ? 'AD' : foc > 0 ? 'FOC' : chd > 0 ? 'CHD' : inf > 0 ? 'INF' : 'AD';
  d.leadType = lead;
  const exAd = lead === 'AD' ? Math.max(0, ad - 1) : ad, exChd = lead === 'CHD' ? Math.max(0, chd - 1) : chd;
  const exInf = lead === 'INF' ? Math.max(0, inf - 1) : inf, exFoc = lead === 'FOC' ? Math.max(0, foc - 1) : foc;
  const expected: string[] = [...Array(exAd).fill('AD'), ...Array(exChd).fill('CHD'), ...Array(exInf).fill('INF'), ...Array(exFoc).fill('FOC')];
  const P = d.passengers;
  while (P.length < expected.length) P.push({ name: '', nationality: '', type: expected[P.length]! });
  while (P.length > expected.length) P.pop();
  if (exFoc > 0) {
    let kept = 0;
    for (const p of P) if (p.foc) { if (kept < exFoc) kept++; else p.foc = false; }
    const queue: string[] = [...Array(exAd).fill('AD'), ...Array(exChd).fill('CHD'), ...Array(exInf).fill('INF'), ...Array(exFoc - kept).fill('FOC')];
    let qi = 0;
    for (const p of P) { if (p.foc) p.type = 'FOC'; else p.type = queue[qi++] || 'AD'; }
  } else P.forEach((p, i) => { p.foc = false; p.type = expected[i]!; });
}

/* ── §vue6d · add-ons (legacy bookingV2ToggleAddOn / bookingV2AddOnInfo / bookingV2CommitBooking addOns / toServer addOns) ──
   What is offered and what it costs are the server's (POST /v1/quote add_on_offers, add_ons[], longtail). The draft keeps what was ticked. */
/** legacy bookingV2LtAddOnKind (§ltCode): the longtail family of a code */
export function ltKind(type: string): '' | 'join' | 'charter' | 'charter-pax' {
  const t = String(type || '').toLowerCase();
  if (!/^longtail-(charter|join)(-|$)/.test(t)) return '';
  if (t.indexOf('longtail-join') === 0) return 'join';
  return /-\d+-\d+$/.test(t) ? 'charter-pax' : 'charter';
}
/** legacy bookingV2TripPrivateVan: the private van add-on (transfer-<route>-<zone>-<vehicle>) a trip's route carries */
export function tripVan(d: Pick<FormDraft, 'addOns'>, t: Pick<FormTrip, 'routeId'>): AddOn | null {
  if (!t || !t.routeId) return null;
  const pre = 'transfer-' + t.routeId + '-';
  return (d.addOns || []).find((a) => a && typeof a.type === 'string' && a.type.indexOf(pre) === 0) ?? null;
}
/** ops/71 O.vanZone (Q44): a seat trip a private van carries sends no zone (the server's NoTransfer); else its own */
export const sentZone = (d: Pick<FormDraft, 'addOns'>, t: FormTrip): string | undefined => (tripVan(d, t) ? undefined : t.zone);
/** the longtail join's heads ceiling (legacy bookingV2LtJoinMax: adults + FOC, children, on the trips whose route has longtail — the
    server's longtail.routes) */
export function ltJoinMax(d: Pick<FormDraft, 'trips'>, q: Quote | null): { A: number; C: number } {
  const routes = q?.longtail?.routes ?? [];
  let A = 0, C = 0;
  for (const t of d.trips) if (t.routeId && routes.includes(t.routeId)) { A += paxOf(t.pax, 'ad') + paxOf(t.pax, 'foc'); C += paxOf(t.pax, 'chd'); }
  return { A, C };
}
/** legacy bookingV2AddOnInfo as ops/84 lays the quote over it: the line's label (legacy's words) and one unit's money (the server's) */
export function addOnInfo(d: Pick<FormDraft, 'addOns'>, a: AddOn, q: Quote | null): { label: string; total: number; joinAd?: number; joinChd?: number } {
  const type = String(a.type || '');
  const list = d.addOns.filter((x) => x && x.type);
  const idx = list.findIndex((x) => x.type === type);
  const line = idx >= 0 ? q?.add_ons?.[idx] : undefined;
  const src = idx >= 0 ? list[idx]! : a;
  const qtyQ = Number.isInteger(+src.qty) && +src.qty >= 1 ? +src.qty : 1;
  const total = line && typeof line.amount === 'number' ? line.amount / qtyQ : (Number(a.amount) || 0) / qtyQ;
  if (type === 'longtail-join') {
    const lt = q?.longtail;
    // no answer for this draft (the quote refused): the line as it was saved, the heads as typed
    if (!lt) return { label: a.label || type, total, ...(a.jAd != null ? { joinAd: +a.jAd } : {}), ...(a.jChd != null ? { joinChd: +a.jChd } : {}) };
    // legacy fills the join trip by trip up to the heads typed: what it counts is the typed heads, at most the trips' adults / children
    const A = a.jAd != null ? Math.min(Math.max(0, +a.jAd || 0), lt.max_adults) : lt.max_adults;
    const C = a.jChd != null ? Math.min(Math.max(0, +a.jChd || 0), lt.max_children) : lt.max_children;
    return { label: `Longtail Join (${A}A + ${C}C)`, total, joinAd: A, joinChd: C };
  }
  if (type === 'longtail-charter') return { label: 'Longtail Charter', total };
  if (type.startsWith('transfer-')) {
    const [, , zone = '', vehicle = ''] = type.split('-');
    return { label: `Transfer · ${vehicle.charAt(0).toUpperCase() + vehicle.slice(1)} ${zone}`, total };
  }
  return { label: type, total };
}
/** legacy bookingV2LtRoutesApply: some trip's route has longtail (the server's longtail.routes); no answer yet = kept */
export const ltRoutesApply = (q: Quote | null) => (q ? (q.longtail?.routes ?? []).length > 0 : true);
/** the add-ons as legacy's commit stores them (bookingV2CommitBooking addOns): label, the money (the quote's), qty, note, the join's heads;
    a longtail line no route of the booking supports, or a join for nobody, is left out (§ltStale) */
export function commitAddOns(d: Pick<FormDraft, 'addOns'>, q: Quote | null): AddOn[] {
  return d.addOns.map((a) => {
    const info = addOnInfo(d, a, q);
    const n = a.qty || 1;
    const o: AddOn = { type: a.type, label: info.label + (a.type === 'longtail-charter' && n > 1 ? ' × ' + n + ' ลำ' : ''), amount: info.total * n, qty: n, note: (a.note || '').trim() };
    if (a.type === 'longtail-join') { o.jAd = info.joinAd != null ? info.joinAd : null; o.jChd = info.joinChd != null ? info.joinChd : null; }
    return o;
  }).filter((o) => {
    const k = ltKind(o.type); if (!k) return true;
    if (!ltRoutesApply(q)) return false;
    if (k === 'join' && o.jAd != null && o.jChd != null && (+o.jAd || 0) + (+o.jChd || 0) === 0) return false;
    return true;
  });
}
/** legacy toServer addOns */
export function addOnsOut(list: AddOn[]): Record<string, unknown>[] {
  return (list || []).filter((a) => a && a.type).map((a) => {
    const o: Record<string, unknown> = { type: String(a.type) };
    if (a.label) o.label = String(a.label);
    if (a.amount != null && Number.isFinite(+a.amount) && +a.amount >= 0) o.amount = +a.amount;
    if (Number.isInteger(+a.qty) && +a.qty >= 1) o.qty = +a.qty;
    if (a.note) o.note = String(a.note);
    if (a.jAd != null && Number.isInteger(+a.jAd) && +a.jAd >= 0) o.jAd = +a.jAd;
    if (a.jChd != null && Number.isInteger(+a.jChd) && +a.jChd >= 0) o.jChd = +a.jChd;
    return o;
  });
}

/* ── §vue6d · split pickups (legacy §altPickups / §altDrop: bookingV2AddAltPickup … bookingV2CommitBooking altPickups, toServer) ── */
export const ALT_K = ['ad', 'chd', 'inf', 'foc'] as const;
/** legacy bkAltPax: a row's heads (an old row with only qty counts as adults) */
export function altPax(a: Partial<AltPickup>): Record<(typeof ALT_K)[number], number> {
  const has = ALT_K.some((k) => a[k] != null);
  if (has) return Object.fromEntries(ALT_K.map((k) => [k, Math.max(0, parseInt(String(a[k])) || 0)])) as Record<(typeof ALT_K)[number], number>;
  return { ad: Math.max(0, parseInt(String(a.qty)) || 0), chd: 0, inf: 0, foc: 0 };
}
export const altSum = (o: Partial<Record<(typeof ALT_K)[number], number>>) => ALT_K.reduce((s, k) => s + Math.max(0, +(o[k] || 0)), 0);
/** legacy bookingV2AddAltPickup's new row */
export const newAltPickup = (): AltPickup => ({ who: '', qty: 1, ad: 1, chd: 0, inf: 0, foc: 0, areaId: '', zone: '', place: '', dropSame: true, dropAreaId: '', dropZone: '', dropPlace: '' });
/** the rows as legacy's commit stores them (bookingV2CommitBooking altPickups): names and zones from the areas, trimmed; a row with
    nobody or nothing named is left out */
export function commitAltPickups(list: AltPickup[], areaOf: AreaOf): AltPickup[] {
  return (list || []).map((a) => {
    const ar = a.areaId ? areaOf(a.areaId) : null;
    const p = altPax(a);
    const same = a.dropSame !== false;
    const dar = !same && a.dropAreaId ? areaOf(a.dropAreaId) : null;
    return { who: (a.who || '').trim(), qty: Math.max(1, altSum(p)), areaId: a.areaId || '', area: ar ? ar.name : '', zone: ar ? ar.zone : (a.zone || '').trim(), place: (a.place || '').trim(),
      dropSame: same, dropAreaId: same ? '' : a.dropAreaId || '', dropArea: dar ? dar.name : '', dropZone: same ? '' : dar ? dar.zone : (a.dropZone || '').trim(), dropPlace: same ? '' : (a.dropPlace || '').trim(), ...p };
  }).filter((a) => (a.who || a.place || a.areaId) && altSum(altPax(a)) > 0);
}
/** legacy toServer altPickups: every field the server stores, every time (it replaces the list whole) */
export function altPickupsOut(list: AltPickup[]): Record<string, unknown>[] {
  return (list || []).map((a) => {
    const head = (k: (typeof ALT_K)[number]) => { const n = Number(a[k]); return Number.isInteger(n) && n >= 0 ? n : 0; };
    const counted = ALT_K.some((k) => a[k] != null && (a[k] as unknown) !== '');
    const qty = Number(a.qty);
    return { who: a.who || null, ad: counted ? head('ad') : (Number.isInteger(qty) && qty > 0 ? qty : 0), chd: counted ? head('chd') : 0, inf: counted ? head('inf') : 0, foc: counted ? head('foc') : 0,
      areaId: a.areaId || null, area: a.area || null, zone: a.zone || null, place: a.place || null, dropSame: !!a.dropSame,
      dropAreaId: a.dropAreaId || null, dropArea: a.dropArea || '', dropZone: a.dropZone || '', dropPlace: a.dropPlace || '' };
  });
}

/* ── §vue6d · seat-lock draws (legacy bookingV2DrawSources / bookingV2SetTripLockDraw, ops/71 Q43: POST /v1/quote/lock-draws) ── */
/** the request ops/71 ldRequest sends: seat trips with heads (a charter or an empty trip has nothing to draw), the agent, the booking edited */
export function lockDrawsReq(d: FormDraft, bookingId?: string): { key: string; body: Record<string, unknown> } | null {
  if (!d.agentId) return null;
  const trips = d.trips.filter((t) => t && t.routeId && t.date && paxAll(t.pax) > 0).map((t) => {
    const o: Record<string, unknown> = { routeId: t.routeId, date: t.date, pax: paxClean(t.pax) };
    if (t.opsTripId) o.id = t.opsTripId;
    return o;
  });
  if (!trips.length) return null;
  const body: Record<string, unknown> = { agentId: d.agentId, trips };
  if (bookingId) body.bookingId = bookingId;
  return { key: JSON.stringify(body), body };
}
/** the seats a trip draws, per source, as the write takes them (lockDraws {lock id: qty}); null = none */
export function lockDrawsOut(t: FormTrip): Record<string, number> | null {
  const out: Record<string, number> = {};
  for (const [id, n] of Object.entries(t.lockDrawSel || {})) { const q = Math.round(+n || 0); if (q > 0) out[id] = (out[id] || 0) + q; }
  return Object.keys(out).length ? out : null;
}
/** legacy bookingV2SetTripLockDraw: a source's draw within what it may give and the trip's heads (the other sources' draws counted) */
export function setLockDraw(t: FormTrip, lockId: string, qty: number, remaining: number): void {
  const sel = { ...(t.lockDrawSel || {}) };
  let v = Math.max(0, Math.min(Number(qty) || 0, remaining));
  const others = Object.keys(sel).reduce((s, k) => s + (k === lockId ? 0 : Number(sel[k]) || 0), 0);
  v = Math.min(v, Math.max(0, paxAll(t.pax) - others));
  if (v <= 0) delete sel[lockId]; else sel[lockId] = v;
  t.lockDrawSel = sel;
}

/* ── §vue6b · FOC (legacy FOC_TYPES, the server's foc_type enum with its labels: booking-header.ts FOC_TYPES) ── */
export const FOC_TYPES: { id: string; l: string; h: string }[] = [
  { id: 'guide', l: 'ไกด์ / Tour Leader', h: 'ไกด์หรือ TL ที่มากับกรุ๊ปลูกค้าจ่ายเงิน' },
  { id: 'insp', l: 'Inspection', h: 'ทีมงาน agent / ไกด์ใหม่ ลงดูโปรแกรม' },
  { id: 'fam', l: 'Fam trip', h: 'กรุ๊ปดูงานของ agent' },
  { id: 'promo', l: 'สิทธิ์แถม (10+1 · 1+1)', h: 'หัวฟรีตามสัญญา / แพ็กเกจ' },
  { id: 'voucher', l: 'Gift voucher / E-voucher', h: 'ลูกค้าใช้บัตรกำนัลที่จ่ายแล้ว' },
  { id: 'pr', l: 'Influencer / Blogger / PR', h: 'งานประชาสัมพันธ์' },
  { id: 'staff', l: 'Staff / Welfare', h: 'พนักงานและครอบครัว · ลงดูงาน' },
  { id: 'comp', l: 'ชดเชย / VIP', h: 'ชดเชยปัญหาทริปก่อน · ลูกค้า VIP · ต้องระบุ' },
  { id: 'other', l: 'อื่นๆ (ระบุ)', h: 'ต้องระบุในหมายเหตุ' },
];
/** legacy bookingV2FocNeedNote: the two types whose note the form asks for before Submit */
export const focNeedNote = (type: string) => type === 'other' || type === 'comp';
/** legacy focReasonText: the readable reason "<type label> · <note>" (the server keeps it as foc_reason) */
export function focReasonText(type: string, note: string): string {
  const l = FOC_TYPES.find((x) => x.id === type)?.l || '';
  const n = String(note || '').trim();
  return l ? (n ? l + ' · ' + n : l) : n;
}

/* ── §vue6b · pickup times (js/ops/00-ops-pickup.js, the adapter's reader of a typed pickup text) ── */
const CLOCK_RE = /^(\d{1,2})[:.](\d{2})(?::\d{2})?\s*([as]\.?m\.{0,2}|p\.?m\.{0,2})?$/i;
function clock(text: string): string | null {
  const t = String(text ?? '').trim();
  if (!t) return '';
  const m = CLOCK_RE.exec(t); if (!m) return null;
  let h = Number(m[1]); const min = Number(m[2]);
  if (m[3]) { if (h < 1 || h > 12) return null; h = /^p/i.test(m[3]) ? (h % 12) + 12 : h % 12; }
  if (h > 23 || min > 59) return null;
  return String(h).padStart(2, '0') + ':' + m[2];
}
export type PickupFields = { pickupTime?: string; pickupTimeEnd?: string; pickupAtPier?: boolean };
/** a typed pickup as the server's three fields; {} for none; null when it is not a time, a window or "Before 08:30 at pier" */
export function pickupWindow(text: string): PickupFields | null {
  const t = String(text ?? '').trim();
  let m: RegExpExecArray | null, s: string | null, e: string | null;
  if (!t) return {};
  if ((s = clock(t))) return { pickupTime: s };
  if ((m = /^before\s+(.+?)\s+at\s+(?:the\s+)?pier$/i.exec(t))) { e = clock(m[1]!); return e ? { pickupTimeEnd: e, pickupAtPier: true } : null; }
  if ((m = /^(.+?)\s*[-–+]\s*(.*)$/.exec(t))) {
    s = clock(m[1]!); if (!s) return null;
    if (!m[2]) return { pickupTime: s };
    e = clock(m[2]); return e && e > s ? { pickupTime: s, pickupTimeEnd: e } : null;
  }
  return null;
}
/** GET /v1/pickup-time's answer as legacy's text (ops/84 cellText) */
export function pickupCellText(c: { pickup_time?: string | null; pickup_time_end?: string | null; pickup_at_pier?: boolean | null } | null): string {
  if (c && c.pickup_at_pier && c.pickup_time_end) return 'Before ' + c.pickup_time_end + ' at pier';
  if (c && c.pickup_time && c.pickup_time_end) return c.pickup_time + '-' + c.pickup_time_end;
  return (c && c.pickup_time) || '';
}
/** the area field's text (legacy labelFromId): "[PK · Phuket] Patong" */
export const areaLabel = (a: Pick<PickupArea, 'zone' | 'name'> | null | undefined) => (a ? '[' + zoneLabel(a.zone) + '] ' + a.name : '');

/* ── §vue6b · the Thai heads of a trip (legacy bkNatHas / bkNatTH / toServer thaiOut) ── */
const NAT_K = ['ad', 'chd', 'inf', 'foc'] as const;
export const natHas = (t: FormTrip) => !!(t.nat && NAT_K.some((k) => t.nat![k] != null));
/** the Thai heads of a kind: the typed count (never above the kind's heads), else the TH row */
export function natTH(t: FormTrip, k: (typeof NAT_K)[number]): number {
  const all = paxOf(t.pax, k);
  if (!natHas(t)) return Math.min(+t.pax[(k + '_th') as PaxKey] || 0, all);
  return Math.max(0, Math.min(+t.nat![k] || 0, all));
}
export const natSameAsPrice = (t: FormTrip) => NAT_K.every((k) => natTH(t, k) === (+t.pax[(k + '_th') as PaxKey] || 0));
function thaiOut(t: FormTrip): Record<string, number> | null {
  if (!natHas(t)) return null;
  const F: [keyof ThaiHeads, string][] = [['ad', 'adults'], ['chd', 'children'], ['inf', 'infants'], ['foc', 'free_of_charge']];
  return Object.fromEntries(F.map(([k, f]) => [f, Math.max(0, Math.min(Math.round(paxOf(t.pax, k)), Math.round(+t.nat![k] || 0)))]));
}
/** the adjustment's money as the review line shows it (legacy: a % discount of the server's base, else the typed amount) */
export function adjustmentAmount(a: Adjustment, base: number): number {
  const v = Number(a.value) || 0;
  return a.kind === 'discount' && a.mode === 'percent' ? Math.round(base * v / 100) : Math.round(v);
}

/* ── POST /v1/bookings · legacy toServer(newBk, true) ── */
export type Intent = 'confirm' | 'quote';
/** legacy bookingV2CommitBooking's paymentSnapshot: the agent's contract terms frozen on the booking (a client fact the server keeps) */
export const paymentSnapshotOf = (a: FormAgent | null) => ({
  method: a?.pay_type === 'invoice' ? 'credit' : 'prepaid', netDays: Math.round(+(a?.credit_days || 0)) || 0, source: 'contract', contractVersion: String(a?.contract_version || ''),
});
const guidesOf = (g: Guides) => ({ english: !!g.english, russian: !!g.russian, chinese: !!g.chinese, otherLang: g.otherLang || '' });
/** a pickup text the server cannot read (legacy toServer's refusal, before anything is sent) */
export class PickupTextError extends Error {}
/** the area of an id, as the server listed it (GET /v1/pickup-areas) */
export type AreaOf = (id: string | null | undefined) => PickupArea | null;
export function createBody(d: FormDraft, agent: FormAgent | null, intent: Intent, areaOf: AreaOf = () => null, q: Quote | null = null): Record<string, unknown> {
  const b: Record<string, unknown> = {};
  /* §opsCode (Q45) · only a code the server reserved for this form is sent; without one the server numbers the booking
     (legacy sent a locally minted id as external_id then; Vue mints nothing) */
  if (d.code) { b.external_id = d.code; b.code = d.code; }
  b.intent = intent;
  const pa = areaOf(d.pickupAreaId), da = areaOf(d.dropoffAreaId);
  const foc = focTotal(d);
  const sm = d.specialMeals;
  // the HEADER fields legacy's commit fills (bookingV2CommitBooking newBk → toServer coerce): '' and null go as they are
  Object.assign(b, {
    schemaVer: 2, soldBy: null, staffId: null, staffPurpose: 'welfare',
    leadPax: d.leadPax, leadNationality: d.leadNationality || '', leadType: d.leadType || 'AD', leadFoc: !!d.leadFoc, leadPhone: d.leadPhone, leadEmail: d.leadEmail,
    pickupAreaId: d.pickupAreaId, pickupSelf: !!d.pickupSelf, pickupArea: pa?.name || '', pickupZone: pa?.zone || 'PK',
    hotelName: d.hotelName || '', roomNumber: d.roomNumber || '',
    dropoffSame: d.dropoffSame, dropoffAreaId: d.dropoffSame ? d.pickupAreaId : d.dropoffAreaId,
    dropoffArea: d.dropoffSame ? (pa?.name || '') : (da?.name || ''), dropoffHotelName: d.dropoffSame ? (d.hotelName || '') : (d.dropoffHotelName || ''),
    largeLuggage: Math.round(Number(d.largeLuggage) || 0), priceMode: 'rate', manualTotal: null,
    bookingDate: String(d.bookingDate || '').slice(0, 10), createdBy: d.createdBy.trim(), confirmedBy: d.confirmedBy.trim(),
    notes: d.notes || '', note: '', agentId: d.agentId, voucherRef: d.voucherRef || '', rateTypeRef: d.rateTypeRef,
  });
  for (const k of Object.keys(b)) if (b[k] === undefined) delete b[k];
  // FOC: the type and the readable reason go only while the draft has FOC heads (legacy focApproval)
  if (foc > 0) {
    const reason = focReasonText(d.focType, d.focReason);
    if (reason) b.focReason = reason;
    if (d.focType) b.focType = d.focType;
  }
  b.adjustments = d.adjustments.filter((a) => a && Number(a.value) > 0)
    .map((a) => ({ kind: a.kind, mode: a.mode || 'amount', value: Number(a.value) || 0, label: a.label || undefined, note: a.note || undefined }));
  b.altPickups = altPickupsOut(commitAltPickups(d.altPickups, areaOf));
  b.allergy_list = sm.allergyList.filter((a) => a && a.name).map((a) => ({ name: String(a.name), qty: Math.max(1, Math.floor(+a.qty || 1)) }));
  b.attachments = d.attachments.filter((a) => a && a.id).map((a) => ({ id: a.id, kind: a.kind }));
  b.guides = guidesOf(d.guides);
  b.specialMeals = { veg: Math.round(+sm.veg || 0), vegan: Math.round(+sm.vegan || 0), halal: Math.round(+sm.halal || 0), allergies: sm.allergies || '' };
  if (d.cashOnTour) {
    const c = d.cashOnTour;
    b.cashOnTour = { amount: Number(c.amount) || 0, currency: c.currency || 'THB', handling: c.handling || 'deduct', note: (c.note || '').trim() };
  }
  b.paymentSnapshot = paymentSnapshotOf(agent);
  b.trips = d.trips.filter((t) => t.routeId && t.date).map((t) => {
    const pk = pickupWindow(t.pickupTime);
    if (!pk) throw new PickupTextError('Pickup time "' + t.pickupTime + '" on ' + t.date + ' is not a time (07:30), a window (07:30-07:45) or "Before 08:30 at pier"');
    return {
      routeId: t.routeId, date: t.date, pax: paxClean(t.pax), ...(lockDrawsOut(t) ? { lockDraws: lockDrawsOut(t) } : {}), thai_passengers: thaiOut(t), ...(sentZone(d, t) ? { zone: sentZone(d, t) } : {}),
      ...pk, pickup_text: String(t.pickupTime ?? '').trim() || null,
      ovnCharge: 0, charterPriceMode: 'rate', charterPriceManual: 0, charterPriceNote: '',
    };
  });
  // legacy commit: every row as {name, nationality, type, foc} before toServer keeps the named ones
  b.passengers = namedPassengers(d.passengers.map((p) => ({ name: p.name, nationality: p.nationality || '', type: p.type || 'AD', foc: !!p.foc })));
  b.addOns = addOnsOut(commitAddOns(d, q));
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
  // §vue6b · a named guest needs a nationality too (legacy's insurance rule; Vue guesses none: no server answer for it)
  const noNat = d.passengers.map((p, i) => ({ p, i })).filter((x) => String(x.p.name || '').trim() && !x.p.nationality).map((x) => '#' + (x.i + 2) + ' ' + x.p.name.trim());
  if (noNat.length) out.push('Passenger nationality — ' + noNat.join(', ') + ' (cannot auto-detect · please pick)');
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
