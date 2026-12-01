/* §vue7b · By trip · date: the boat writes (legacy bookingV2BoatPicker / bookingV2AssignBoat / bookingV2BoatUnsplit /
   bookingV2BoatClearTrip / bookingV2BoatAssignSelected / baAutoAssign, as ops/37-ops-boat-assign.js and ops/83-ops-boat-auto.js
   send them to operation-backend). Pure: what the picker and Boat mode show, the request bodies and the questions legacy asks.
   Every rule (deployed on the route, chartered, capacity + 2, the licence, a guaranteed boat) is the server's: a refusal or a
   409 with its code comes back and is shown; nothing here decides whether a boat may take a booking. Unit-tested in boats.test.ts. */
import { paxAll, shortRoute } from '../detail/actions';
import { boatInitials, RELEASED, routeOf, type DayInput } from './bytrip';
import type { SrvBooking, SrvTrip } from './types';

/* ── requests (ops/37 setBoat / splitBody, ops/83) ─────────────────── */

export const enc = (x: unknown): string => encodeURIComponent(x == null ? '' : String(x));
/** PATCH /operations/trip-ops/{trip_id} · day-of dispatch: no If-Match (CLAUDE.md §1) */
export const tripOpsPath = (tripId: string): string => '/operations/trip-ops/' + enc(tripId);
/** one boat · null clears (legacy bookingV2AssignBoat / the picker's × / Boat mode's ✕ ถอดทั้งลำ) */
export const boatBody = (boatId: string | null | undefined): { boat_id: string | null } => ({ boat_id: boatId || null });
/** back to one boat: the first split's boat (legacy bookingV2BoatUnsplit) */
export const unsplitBody = (splits: { boat_id?: string | null }[]): { boat_id: string | null } => ({ boat_id: (splits[0] && splits[0].boat_id) || null });
/** a guaranteed booking moved anyway: the reason rides along (409 guaranteed_boat → ask → resend) */
export const withPromise = <T extends object>(body: T, reason: string): T & { promise_reason: string } => Object.assign({}, body, { promise_reason: reason });
/** the emergency raise of the boat's capacity for the day (409 boat_full → ask → resend) */
export const withRaise = <T extends object>(body: T, reason: string): T & { raise_capacity: { reason: string } } => Object.assign({}, body, { raise_capacity: { reason } });
/** POST /operations/deployments/{date}/auto-assign {route_id}: the server picks the boats */
export const autoPath = (date: string): string => '/operations/deployments/' + enc(date) + '/auto-assign';

/* ── the questions, word for word as legacy asks them ──────────────── */

export const Q = {
  /** ops/37 bookingV2AssignBoat: choosing one boat for a booking split across boats */
  splitDrop: (n: number): string => 'บุคกิ้งนี้แยกลง ' + n + ' ลำอยู่\nเลือกลำเดียวจะยกเลิกการแยกทั้งหมด — ยืนยันไหม',
  /** ops/37 bookingV2BoatUnsplit */
  unsplit: (tot: number, boatName: string): string => 'รวมกลับเป็นลำเดียว — คนทั้ง ' + tot + ' คนจะไปอยู่ ' + boatName + ' ลำเดียว\nถ้าเกินความจุจะขึ้นเตือนที่หน้าจัดเรือ · ยืนยันไหม',
  /** ops/37 promiseReason (409 guaranteed_boat) */
  promise: (promisedName: string, date: string, toName: string): string => 'GUARANTEED UPGRADE\nThe customer was promised boat ' + promisedName + ' on ' + date + '.\nMoving this booking'
    + (toName ? ' to ' + toName : ' off the boat') + ' breaks that promise.\n\nType the reason to move it anyway (recorded in the booking history):',
  /** ops/37 setBoat (409 boat_full, the user may raise) */
  raise: (message: string): string => message + '\n\nEMERGENCY ONLY: raise this boat\'s capacity for the day?\nType the reason (your name is recorded), or Cancel to leave it.',
  /** ops/37 bookingV2BoatClearTrip */
  clearTrip: (name: string, n: number, pax: number, date: string, splitRefs: string[]): string => 'Remove boat ' + name + ' from ' + n + ' booking(s) (' + pax + ' pax) on this trip?\n' + date
    + '\n\nThey go back to "not assigned".' + splitNote(splitRefs),
  clearTripOnlySplit: (name: string, splitRefs: string[]): string => 'Nothing to remove from ' + name + ' except split bookings.' + splitNote(splitRefs),
  clearTripDone: (name: string, done: number, kept: string[], refused: string[]): string => {
    const msgs: string[] = [];
    if (kept.length) msgs.push('Kept ' + kept.length + ' GUARANTEED booking(s) on ' + name + ': ' + kept.join(', ') + '\nThe customer was promised this boat. Move them one by one if you really must.');
    if (refused.length) msgs.push('Removed ' + done + ' booking(s) from ' + name + '.\nNot removed ' + refused.length + ': ' + refused.join(', '));
    return msgs.join('\n\n');
  },
  /** ops/37 bookingV2BoatAssignSelected */
  selNone: 'Tick at least one row first.',
  selDone: (name: string, done: number, skipped: string[]): string => 'Assigned ' + done + ' booking(s) to ' + name + '.\nSkipped ' + skipped.length + ': ' + skipped.join(', ')
    + '\n\nboat_full: assign a skipped row on its own to raise this boat\'s capacity for the day (reason required).'
    + '\nguaranteed_boat: the customer was promised another boat. Move that row on its own if you really must.',
  /** ops/83 baAutoAssign: the server's own words, else this */
  autoFail: 'Auto assign did not run',
};
function splitNote(refs: string[]): string {
  return refs.length ? '\n\n' + refs.length + ' booking(s) split across several boats are not changed - open each one to change its split:\n  ' + refs.join(', ') : '';
}
/** ops/37 failCode: the refusal's code for the toast title */
export const failCode = (e: unknown): string => String((e as { code?: string; status?: number } | null)?.code || (e as { status?: number } | null)?.status || 'error');

/* ── readings of the stored booking (display only) ─────────────────── */

/** the booking's trip on that route and day (legacy bkUpgTripOn / tripOn) */
export function tripOf(b: SrvBooking | null | undefined, date: string, rid?: string | null): SrvTrip | null {
  return ((b && b.trips) || []).find((t) => t && t.service_date === date && (!rid || t.route_id === rid)) || null;
}
/** legacy bkBoatSplits: the boat parts of the day, or null */
export function splitsOn(t: SrvTrip | null): { boat_id: string; ad?: number; chd?: number; inf?: number; foc?: number }[] | null {
  const s = t?.operations?.boat_splits;
  return Array.isArray(s) && s.length ? s : null;
}
const partHeads = (s: { ad?: number; chd?: number; inf?: number; foc?: number }): number => (+(s.ad || 0)) + (+(s.chd || 0)) + (+(s.inf || 0)) + (+(s.foc || 0));
/** every head of the booking that day (legacy myPax: all its trips of the date) */
export function dayPax(b: SrvBooking, date: string): number {
  return (b.trips || []).filter((t) => t.service_date === date).reduce((n, t) => n + paxAll(t.pax), 0);
}
/** legacy bkBoatPoolOn: the largest trip of the day */
const poolPax = (b: SrvBooking, date: string): number => (b.trips || []).filter((t) => t.service_date === date).reduce((m, t) => Math.max(m, paxAll(t.pax)), 0);
/** legacy bkBoatPaxOnBoat: the heads the booking puts on that boat that day */
export function paxOnBoat(b: SrvBooking, date: string, boatId: string): number {
  const t = tripOf(b, date), sp = splitsOn(t);
  if (sp) return sp.filter((s) => s.boat_id === boatId).reduce((n, s) => n + partHeads(s), 0);
  return (t?.operations?.boat_id || '') === boatId ? dayPax(b, date) : 0;
}
/** the route upgrade in force on that trip (legacy bkUpgActive over ops/40's trip.upg) */
export function upgradeOn(t: SrvTrip | null, date: string): { from: string; promised: string } | null {
  const u = t?.operations?.upgrade;
  if (!t || !u || !u.from_route_id || !u.to_route_id) return null;
  if (t.route_id !== u.to_route_id || (u.to_date || date) !== date) return null;
  return { from: u.from_route_id, promised: u.kind === 'promise' ? (u.promised_boat_id || '') : '' };
}
/** the boat a guaranteed upgrade promised (legacy bkUpgPromise → t.upg.boatId) · '' when none */
export function promisedBoat(t: SrvTrip | null): string {
  const u = t?.operations?.upgrade;
  return u && u.kind === 'promise' ? (u.promised_boat_id || '') : '';
}

/* ── the boats of the day (legacy baDayBoats / baBoatsForRoute / baAssignedPax / boatCapFor, from the server's answers) ── */

export interface DayBoat { boatId: string; routeId: string; cap: number }
/** the boats deployed that day, not taken whole by a charter (GET /v1/availability deployments[], chartered = false) */
export function dayBoats(inp: DayInput): DayBoat[] {
  const out: DayBoat[] = [];
  inp.avail.filter((a) => a.service_date === inp.date).forEach((a) => (a.deployments || []).forEach((d) => {
    if (!d.chartered) out.push({ boatId: d.boat_id, routeId: a.route_id, cap: +d.capacity || 0 });
  }));
  return out;
}
export const routeBoats = (inp: DayInput, rid: string): DayBoat[] => dayBoats(inp).filter((x) => x.routeId === rid);
/** the heads on a boat that day, every route (the server's /operations/by-trip routes[].boats[].pax) */
export function boatLoad(inp: DayInput, boatId: string): number {
  return (inp.srv?.routes || []).reduce((n, r) => n + (r.boats || []).filter((b) => b.boat_id === boatId).reduce((m, b) => m + (+b.pax || 0), 0), 0);
}
/** the boat's seats that day (the server's: the deployment's capacity, else the by-trip boat's) */
export function boatCap(inp: DayInput, boatId: string): number {
  for (const a of inp.avail) if (a.service_date === inp.date) for (const d of a.deployments || []) if (d.boat_id === boatId && +d.capacity) return +d.capacity;
  for (const r of inp.srv?.routes || []) for (const b of r.boats || []) if (b.boat_id === boatId && +b.capacity) return +b.capacity;
  return 0;
}
/** legacy _baPierShort */
export const pierShort = (p: string | null | undefined): string => (p === 'panwa' ? 'VP' : p === 'tublamu' ? 'TL' : p === 'ranong' ? 'RN' : (p ? String(p).slice(0, 2).toUpperCase() : '—'));

/* ── the picker (legacy bookingV2BoatPicker, §bpk2) ─────────────────── */

export interface PickRow {
  id: string; name: string; initials: string; color: string; pier: string; routeLabel: string;
  load: number; next: number; cap: number; on: boolean; over: boolean; pct: number; pct2: number; myPax: number;
}
export interface PickerVM {
  bkId: string; tripId: string; rid: string; date: string;
  who: string; myPax: number; code: string; route: string;
  up: { from: string; fromName: string } | null; splitN: number; canSplit: boolean; cur: string;
  wide: boolean; ovnFallback: boolean; rows: PickRow[];
}
export function pickerVM(inp: DayInput, bkId: string, rid: string): PickerVM | null {
  const b = inp.bookings.find((x) => x.id === bkId); if (!b) return null;
  const date = inp.date;
  const t = tripOf(b, date, rid); if (!t) return null;
  const rb = routeBoats(inp, rid);
  const ovnFallback = !!t.ovn_leg && !rb.length;
  const wide = ovnFallback;
  const pool = wide ? dayBoats(inp) : rb;
  const cur = t.operations?.boat_id || '';
  const myPax = dayPax(b, date);
  const isB2c = /^b2c_/.test(String(b.external_id || ''));
  const code = isB2c ? String(b.display_code || b.voucher_ref || '') : String(b.voucher_ref || '');
  const sp = splitsOn(t);
  const ut = (b.trips || []).find((x) => x.service_date === date && x.route_id === rid && x.booking_mode !== 'charter') || null;
  const up = upgradeOn(ut, date);
  const rows: PickRow[] = pool.map((x) => {
    const bo = inp.names.boats[x.boatId];
    const nm = bo?.name || x.boatId;
    const cap = x.cap || boatCap(inp, x.boatId), load = boatLoad(inp, x.boatId);
    const on = cur === x.boatId, next = on ? load : load + myPax;
    const over = cap > 0 && next > cap;
    return {
      id: x.boatId, name: nm, initials: boatInitials(nm), color: bo?.color || '#185FA5', pier: pierShort(bo?.pier),
      routeLabel: (wide && x.routeId !== rid) ? (routeOf(inp.cat, x.routeId)?.name || x.routeId) : '',
      load, next, cap, on, over, myPax,
      pct: cap > 0 ? Math.min(100, Math.round(load / cap * 100)) : 0, pct2: cap > 0 ? Math.min(100, Math.round(next / cap * 100)) : 0,
    };
  });
  return {
    bkId, tripId: t.id, rid, date, who: b.lead_pax || '—', myPax, code, route: shortRoute(routeOf(inp.cat, rid)?.name || '') || rid,
    up: up ? { from: up.from, fromName: routeOf(inp.cat, up.from)?.name || up.from } : null,
    splitN: sp ? sp.length : 0, canSplit: !!sp || poolPax(b, date) >= 2, cur, wide, ovnFallback, rows,
  };
}

/* ── Boat mode (legacy bookingV2RenderTab2 boatMode) ───────────────── */

/** legacy bookingV2BoatClearScan: the bookings of the trip on that boat alone, and those split onto it (left alone) */
export function clearScan(inp: DayInput, boatId: string, rid: string): { one: SrvBooking[]; split: SrvBooking[]; pax: number } {
  const one: SrvBooking[] = [], split: SrvBooking[] = []; let pax = 0;
  for (const b of inp.bookings) {
    if (!b || RELEASED.includes(b.status)) continue;
    if (!(b.trips || []).some((t) => t && t.service_date === inp.date && t.route_id === rid)) continue;
    const sp = splitsOn(tripOf(b, inp.date));
    if (sp) { if (sp.some((x) => x && x.boat_id === boatId)) split.push(b); continue; }
    if ((tripOf(b, inp.date)?.operations?.boat_id || '') !== boatId) continue;
    one.push(b); pax += paxOnBoat(b, inp.date, boatId);
  }
  return { one, split, pax };
}
/** ops/37 ref(): what legacy lists a booking by in its alerts */
export const refOf = (b: SrvBooking): string => String(b.voucher_ref || b.code || b.external_id || b.id);
/** ops/37: the name a booking is listed by when a row is skipped */
export const leadOf = (b: SrvBooking): string => String(b.lead_pax || b.external_id || b.id);

/** the bulk bar's boats (legacy boatSelStrip <option>s): load / cap · ว่าง n · เกิน n · เต็ม */
export function selOptions(inp: DayInput, rid: string): { id: string; text: string }[] {
  return routeBoats(inp, rid).map((x) => {
    const cap = x.cap || boatCap(inp, x.boatId), load = boatLoad(inp, x.boatId), room = cap - load;
    const nm = String(inp.names.boats[x.boatId]?.name || x.boatId).replace(/</g, '');
    return { id: x.boatId, text: nm + ' · ' + load + '/' + cap + (room > 0 ? ' · ว่าง ' + room : (room < 0 ? ' · เกิน ' + (-room) : ' · เต็ม')) };
  });
}
