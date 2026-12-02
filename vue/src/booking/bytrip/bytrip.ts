/* §vue7a · By trip · date (legacy bookingV2RenderTab2, Classic view) as a view model, from the server's answers only.
   Every count, seat figure, boat load, prep tally, warning and per-row amount is the server's (GET /operations/by-trip,
   /v1/availability, /operations/van-board). What is left here is how legacy lays them out: which trips show and in which order,
   zone bands, van-group clusters, split rows, and the cells of a booking row read straight from the stored booking.
   Where legacy decided a cell with a browser rule the server does not answer, the cell is a display-only reading of the
   stored fields and the gap is named where it is read (GAP:). Pure functions: unit-tested in bytrip.test.ts. */
import type {
  AvailRow, ByTripBoat, ByTripDay, ByTripFilter, ByTripNames, ByTripRoute, ByTripRow, FamilyInfo, FollowUp, Heads, PfmRow, RouteInfo,
  SrvBooking, SrvTrip, TourSale, VanBoard, VanDay, VanPart, VanStop, DriverDay,
} from './types';
import { driverInfo, stopRowVM, stopSeatsOut, stopsOf, type StopRowVM } from './editors';
import { boatCap, boatLoad, selOptions, splitsOn, upgradeOn } from './boats';
import { dragOrder, finalText, groupsOf, ownPick, partTime, pickupText, retOptions, retPool, vanOptions, vanRef, type Opt } from './vans';
import { moneyChips, moneyOf, type ChipVM, type MoneyVM } from './money';
import { ckBadge, ckLeft, ckLost, pierAt, tbBadge, tbOf, tbPending, vanAt, wxCell, type CkBadge, type WxCell } from './dayActs';
import { vanMembers, vanUpgOf } from './upgrades';
import { agentColour, agentInk } from './agColor';
import { TCX_R } from './weather';
import { holdsFor, lockRoutes, tripLocks, whyLocks, type LockDay, type TripLocksVM } from './lockCard';
import { t as tr, tp } from '../../core/i18n';
import { salesLockOk, salesOther, salesRowOk, type SalesCtx } from './salesHead';

export const RELEASED = ['cancelled', 'cancelled_weather', 'rejected'];
const PAX_KEYS = ['ad', 'chd', 'inf', 'foc'] as const;
type PaxKey = typeof PAX_KEYS[number];
export type Pax4 = Record<PaxKey, number>;

/* ── small readings ─────────────────────────────────────────────────── */

/** a trip's heads by type, whatever the residency (legacy bookingV2PaxTot per key: ad_fr + ad_th …) */
export function paxOf(pax: Record<string, number> | null | undefined): Pax4 {
  const o: Pax4 = { ad: 0, chd: 0, inf: 0, foc: 0 };
  for (const [k, v] of Object.entries(pax || {})) {
    const c = k.replace(/_(fr|th)$/, '') as PaxKey;
    if ((PAX_KEYS as readonly string[]).includes(c)) o[c] += +v || 0;
  }
  return o;
}
export const paxSum = (p: Pax4): number => p.ad + p.chd + p.inf + p.foc;

/** legacy _btPier: the pier's display name */
export function pierLabel(p: string | null | undefined): string {
  return p === 'tublamu' ? 'Tub Lamu' : p === 'panwa' ? 'Visit Panwa' : p === 'ranong' ? 'Ranong' : (p || '');
}
/** legacy bookingV2ZoneLabel / ZoneOrder / ZoneColor */
export function zoneLabel(z: string): string {
  return ({ PK: 'Phuket', KL: 'Khao Lak', RN: 'Ranong', NoTransfer: 'Own transportation', NT: 'Own transportation' } as Record<string, string>)[z] || z || 'Own transportation';
}
export function zoneOrder(z: string): number { return ({ PK: 0, KL: 1, RN: 2, NoTransfer: 3, NT: 3 } as Record<string, number>)[z] ?? 4; }
export function zoneColor(z: string): string { return ({ PK: '#185FA5', KL: '#3B6D11', RN: '#6A3FA0', NoTransfer: '#8b909c', NT: '#8b909c' } as Record<string, string>)[z] || '#8b909c'; }
const isOwnZone = (z: string | null | undefined): boolean => z === 'NoTransfer' || z === 'NT';

/** legacy bookingV2BoatInitials */
export function boatInitials(name: string): string {
  const n = String(name || ''); const w = n.trim().split(/\s+/);
  if (w.length >= 2) return (w[0][0] + w[1][0]).toUpperCase();
  if (n.length >= 2 && /\d/.test(n)) return ((n.match(/[A-Z]/g) || [])[0] || n[0]) + n.slice(-1);
  return n.slice(0, 2).toUpperCase();
}
/** legacy bookingV2FmtTHB */
export const fmtTHB = (n: number): string => new Intl.NumberFormat('en-US').format(Math.round(n || 0));

/** the day as legacy's header writes it (en-GB, the date's own calendar day) */
export function dayParts(date: string): { dnum: string; weekday: string; monthYear: string } {
  const d = new Date(date + 'T00:00:00Z');
  return {
    dnum: String(d.getUTCDate()),
    weekday: d.toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'UTC' }),
    monthYear: d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }),
  };
}
export function shiftDay(date: string, by: number): string {
  const d = new Date(date + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + by);
  return d.toISOString().slice(0, 10);
}
const fmtShort = (d: string): string => {
  const x = new Date(d + 'T00:00:00Z');
  return isNaN(+x) ? d : x.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }).replace('Sept', 'Sep');
};

/** the trip of a booking on a route and day */
export const tripOn = (b: SrvBooking, date: string, routeId: string): SrvTrip | undefined =>
  (b.trips || []).find((t) => t.service_date === date && t.route_id === routeId);

/* ── the catalogue ──────────────────────────────────────────────────── */

export interface Catalogue {
  routes: RouteInfo[];
  families: FamilyInfo[];
}
export function routeOf(c: Catalogue, id: string): RouteInfo | undefined { return c.routes.find((r) => r.id === id); }
/** the route's programme: the by-trip answer's family, else the catalogue's (legacy bookingV2RouteFamily) */
export function familyOf(c: Catalogue, srv: ByTripDay | null, id: string): FamilyInfo | null {
  const fid = srv?.routes.find((r) => r.route_id === id)?.family_id ?? routeOf(c, id)?.family_id ?? null;
  return fid ? (c.families.find((f) => f.id === fid) ?? null) : null;
}
export const isLandRoute = (c: Catalogue, id: string): boolean => routeOf(c, id)?.kind === 'land';
const depOf = (c: Catalogue, id: string): string => (routeOf(c, id)?.times || [])[0] || '';
/** the route is open that day (the server's calendar on GET /v1/routes?from=&to=) · no calendar = open, as legacy */
export function routeOpen(c: Catalogue, id: string, date: string): boolean {
  const d = routeDay(c, id, date);
  return d ? !!d.open : true;
}
/** §vue7m · the route's calendar entry for the day (GET /v1/routes days: keyed by date, or a list) · null = no calendar */
export function routeDay(c: Catalogue, id: string, date: string): { open: boolean; source?: string } | null {
  const days = routeOf(c, id)?.days;
  if (!days) return null;
  if (Array.isArray(days)) return days.find((x) => (x.date ?? x.service_date) === date) || null;
  return (days as Record<string, { open: boolean; source?: string }>)[date] || null;
}
/** legacy §btNotRun's why (bookingV2RouteOpenWhy): the calendar's source for a closed day */
export function notRunWhy(c: Catalogue, id: string, date: string): string {
  const src = routeDay(c, id, date)?.source || '';
  return src === 'override' ? 'ปิดเฉพาะวันนี้ (ตั้ง override ไว้)'
    : src === 'outside-season' ? 'อยู่นอกทุกช่วง season ที่ตั้งไว้ — น่าจะยังไม่ได้ตั้ง season ของปีนี้' : 'ปิดตามฤดูกาล (season)';
}
/** legacy laRouteOrdCmp: pier (Tub Lamu, Panwa, Ranong, other) · the Program Config sort · catalogue position */
const PIER_ORDER = ['tublamu', 'panwa', 'ranong', 'other'];
function routeOrd(c: Catalogue, id: string): [number, number, number] {
  const i = c.routes.findIndex((r) => r.id === id);
  if (i < 0) return [99, 1e9, 1e9];
  const r = c.routes[i];
  const s = r.sort == null ? 1e9 : (Number(r.sort) || 0);
  const pier = r.kind === 'land' ? 'other' : (r.pier || 'other');
  const pr = PIER_ORDER.indexOf(pier);
  return [pr < 0 ? PIER_ORDER.length : pr, s, i];
}
export function routeOrdCmp(c: Catalogue, a: string, b: string): number {
  const x = routeOrd(c, a), y = routeOrd(c, b);
  return (x[0] - y[0]) || (x[1] - y[1]) || (x[2] - y[2]);
}
/** legacy _btSub: the variant's name without its programme's name */
export function subName(c: Catalogue, srv: ByTripDay | null, id: string): string {
  const rn = routeOf(c, id)?.name || id;
  const fm = familyOf(c, srv, id)?.name || '';
  const x = String(rn).replace(fm, '').replace(/^[\s·-]*by[\s·-]*/i, '').replace(/^[\s·-]+/, '').trim();
  return x || rn;
}

/* ── seats (legacy getAllotment in ops mode: the server's availability) ── */

/** booked: legacy getAllotment's seatsConsumed (0 on a marine day with no boat: ops/50 noLimit, parity F4) · sold: the server's booked pax whatever the boats */
export interface Seats { has: boolean; booked: number; sold: number; cap: number; free: number; locked: number }
export function seatsOf(av: AvailRow | undefined): Seats {
  if (!av) return { has: false, booked: 0, sold: 0, cap: 0, free: 0, locked: 0 };
  const deps = av.deployments;
  const noBoat = Array.isArray(deps) ? !deps.length : !(+(av.deployed_capacity || 0) > 0);
  if (av.unlimited || noBoat) return { has: false, booked: av.unlimited ? (+av.booked_pax || 0) : 0, sold: +av.booked_pax || 0, cap: 0, free: 0, locked: av.unlimited ? (+av.locked_pax || 0) : 0 };
  const cap = Array.isArray(deps) ? deps.filter((d) => !d.chartered).reduce((s, d) => s + (+d.capacity || 0), 0) : (+(av.deployed_capacity || 0));
  return { has: true, booked: +av.booked_pax || 0, sold: +av.booked_pax || 0, cap, free: Math.max(0, +(av.available_seats ?? 0) || 0), locked: +av.locked_pax || 0 };
}
/** legacy's chip class for free seats: full / low (< 20 %) / ok */
export const freeCls = (free: number, cap: number): string => (free <= 0 ? 'full' : (cap > 0 && free / cap < 0.2 ? 'low' : 'ok'));

/* ── the day's rows (legacy rows / rowsPier / rowsF) ────────────────── */

export interface DayRow {
  bk: SrvBooking; t: SrvTrip | null; routeId: string; zone: string; pax: Pax4; charter: boolean;
  charterBoatId: string | null; pickupTime: string; cxl: boolean; pending: boolean;
  ovnHold?: { day: number; days: number; pax: number; from: string; to: string } | null;
}
/** one row per booking trip on the day (+ the server's overnight holding rows), on this page's kind (marine / land) */
export function dayRows(date: string, land: boolean, cat: Catalogue, bookings: SrvBooking[], srv: ByTripDay | null): DayRow[] {
  const out: DayRow[] = [];
  for (const b of bookings) {
    for (const t of b.trips || []) {
      if (t.service_date !== date) continue;
      if (isLandRoute(cat, t.route_id) !== land) continue;
      // GAP: legacy's bookingV2EffZone also reads a No-Transfer seat's private van zone (bookingV2TripPrivateVan); the server has no such field on the trip
      const zone = t.zone || b.pickup_zone || 'NoTransfer';
      out.push({ bk: b, t, routeId: t.route_id, zone, pax: paxOf(t.pax), charter: t.booking_mode === 'charter', charterBoatId: t.charter_boat_id || null,
        pickupTime: t.pickup_text || '', cxl: RELEASED.includes(b.status), pending: b.status === 'pending_approval' });
    }
  }
  for (const h of srv?.ovn_holds || []) {
    const b = bookings.find((x) => x.id === h.booking_id);
    if (!b) continue;   // legacy reads the booking first (ops/75 ensureHoldBookings) and skips the row meanwhile
    const t = (b.trips || []).find((x) => x.booking_mode === 'charter' && x.ovn === 'return' && x.route_id === h.route_id) || null;
    if (!t) continue;
    out.push({ bk: b, t, routeId: h.route_id, zone: '__CHARTER__', pax: { ad: 0, chd: 0, inf: 0, foc: 0 }, charter: true, charterBoatId: h.charter_boat_id || t.charter_boat_id || null,
      pickupTime: '', cxl: false, pending: false, ovnHold: { day: h.day, days: h.days, pax: h.island_pax, from: h.from, to: h.to } });
  }
  return out;
}

/** legacy _btHit: the search box (voucher · code · name · phone · hotel · agent) */
export function searchHit(r: DayRow, q: string, names: ByTripNames): boolean {
  const s = String(q || '').toLowerCase().trim();
  if (!s) return true;
  const b = r.bk, ag = b.agent_id ? names.agents[b.agent_id] : null;
  const hay = [b.voucher_ref, b.code, b.external_id || b.id, b.display_code, b.lead_pax, b.hotel_name, b.pickup_area, ag?.name]
    .filter(Boolean).join(' ').toLowerCase();
  return hay.includes(s);
}

/* ── the trips on screen, in legacy's order ─────────────────────────── */

export interface DayInput {
  date: string; today: string; land: boolean;
  srv: ByTripDay | null; bookings: SrvBooking[]; board: VanBoard | null; avail: AvailRow[];
  cat: Catalogue; names: ByTripNames; ghosts: SrvBooking[];
  filter: ByTripFilter;
  /** §vue7d · GET /v1/pfm?date= rows (the Pay chip's PFM steps) and GET /v1/tour-sales?date= (the add-on cell's extras) */
  pfm?: PfmRow[]; sales?: TourSale[];
  /** §vue7d · Re-confirm mode (legacy _bkV2.reconfirmMode): the Re-confirm column and strip */
  rc?: boolean;
  /** §vue7e · a closed trip's follow-up list by booking id (GET /v1/weather-closures/{closure_id}) */
  follow?: Record<string, FollowUp>;
  /** §vue7e · the Agency / Zone header sort (legacy _bkV2T2Sort, bookingV2Tab2SetSort) */
  sort?: { col: 'agency' | 'zone' | ''; dir: 'asc' | 'desc' };
  /** §vue7f · the day's van stops (GET /operations/van-stops) and each van's driver / phone / plate of the day (GET /operations/van-days) */
  stops?: VanStop[]; drivers?: Record<string, DriverDay>;
  /** §vue7m · the day's seat locks and whole-boat holds (GET /v1/seat-locks?from=D&to=D&include=log + /v1/seat-lock-groups, lockCard.ts) ·
      null while not read: the trips then show the server's locked seats only */
  locks?: LockDay | null;
  /** §vue7m · the clock the lock rows' overdue reads (Date.now() on screen) */
  now?: number;
  /** §vue7m · a sales login's scope and the tile / agent filter (salesHead.ts) · absent / off: the operations page */
  scope?: SalesCtx;
  /** §vue7n · the re-confirm colours staff picked (GET /v1/config/rc_status_colors, legacy rcStatusColors) · absent: legacy's defaults */
  rcColors?: Record<string, string> | null;
}
/** legacy RC_STATES (08-app.js): each re-confirm status, its label and default colour */
export const RC_STATES: { v: string; l: string; c: string }[] = [
  { v: '', l: 'Not started', c: '#8A8880' }, { v: 'wa', l: 'WhatsApp sent · awaiting', c: '#1D9E5A' }, { v: 'noans', l: 'Called · no answer', c: '#8A5A1C' },
  { v: 'off', l: 'Called · phone off', c: '#A32D2D' }, { v: 'callback', l: 'Call back later', c: '#534AB7' }, { v: 'done', l: 'Confirmed', c: '#0F6E56' },
];
/** legacy rcStateColor: the colour staff picked for the status, else its default, else grey */
export const rcColor = (v: string, own?: Record<string, string> | null): string => (own && own[v]) || RC_STATES.find((s) => s.v === v)?.c || '#8A8880';
/** legacy §btRcLead: a booking with a re-confirm status shows its lead name on the status colour (any mode), its label in the title */
export function rcLead(b: SrvBooking, own?: Record<string, string> | null): { c: string; ink: string; label: string } | null {
  const s = String(b.reconfirm?.status || ''); if (!s) return null;
  const c = rcColor(s, own);
  return { c, ink: agentInk(c), label: (RC_STATES.find((x) => x.v === s) || RC_STATES[0]).l };
}
/** legacy's 🚶 tag after the lead (bookingV2SelfLegLabel / bookingV2SelfLegTip): a self-arrive booking outside the No-Transfer zone,
    "มาเอง · กลับเอง" when it also returns by itself (the server's drop.self_return, legacy bookingV2RetInfo selfRet) */
export function selfTag(b: SrvBooking, zone: string): { text: string; title: string } | null {
  if (!b.pickup_self || zone === 'NoTransfer' || zone === 'NT') return null;
  return (b.drop?.separate && b.drop?.self_return)
    ? { text: 'มาเอง · กลับเอง', title: 'ติ๊กลูกค้ามาเอง (self-arrive) และกลับเอง · ไม่ขึ้นในใบงานรถทั้งสองขา' }
    : { text: 'มาเอง · ส่งกลับ', title: 'ติ๊กลูกค้ามาเอง (self-arrive) · ขาไปไม่มีรถไปรับ จึงไม่ขึ้นในใบงานรถขาไป · ขากลับรถยังส่ง · ถ้าต้องให้รถไปรับ เอาติ๊กออกในหน้าแก้ไข booking' };
}
/** legacy _sortVal / _rowCmp: by the agent's name, or by the booking's pickup area as typed, lower case */
export function rowCmp(inp: DayInput): ((a: DayRow, b: DayRow) => number) | null {
  const col = inp.sort?.col, dir = inp.sort?.dir;
  if (!col) return null;
  const val = (r: DayRow): string => (col === 'agency' ? String((r.bk.agent_id && inp.names.agents[r.bk.agent_id]?.name) || r.bk.agent_id || '')
    : String(r.bk.pickup_area || '')).toLowerCase();
  return (a, b) => { const va = val(a), vb = val(b); if (va < vb) return dir === 'desc' ? 1 : -1; if (va > vb) return dir === 'desc' ? -1 : 1; return 0; };
}

export function availOf(inp: DayInput, rid: string): AvailRow | undefined { return inp.avail.find((a) => a.route_id === rid && a.service_date === inp.date); }
const srvRoute = (inp: DayInput, rid: string): ByTripRoute | undefined => inp.srv?.routes.find((r) => r.route_id === rid);
/** the trip was closed from the Cancellations tab (the server's routes[].cancelled) */
export const wxClosed = (inp: DayInput, rid: string): boolean => !!srvRoute(inp, rid)?.cancelled;

export interface Rows { all: DayRow[]; pier: DayRow[]; shown: DayRow[] }
export function filteredRows(inp: DayInput): Rows {
  const all = dayRows(inp.date, inp.land, inp.cat, inp.bookings, inp.srv);
  const pierF = inp.filter.pier || 'all';
  const pier = all.filter((r) => pierF === 'all' || routeOf(inp.cat, r.routeId)?.pier === pierF);
  const shown = pier.filter((r) => {
    if (inp.filter.family && familyOf(inp.cat, inp.srv, r.routeId)?.id !== inp.filter.family) return false;
    if (inp.scope?.on && !salesRowOk(inp, r)) return false;
    if (inp.filter.route && r.routeId !== inp.filter.route) return false;
    return searchHit(r, inp.filter.q, inp.names);
  });
  return { all, pier, shown };
}

/** legacy routeIds: trips with rows, waiting rows, seat locks, rescheduled-away bookings and deployed boats (not while searching), sea routes only, ordered */
export function tripIds(inp: DayInput, rows: Rows): string[] {
  const { cat, date, filter } = inp;
  const pierF = filter.pier || 'all';
  const keep = (rid: string): boolean => {
    if (!routeOf(cat, rid)) return false;
    if (isLandRoute(cat, rid) !== inp.land) return false;
    if (filter.family && familyOf(cat, inp.srv, rid)?.id !== filter.family) return false;
    if (filter.route && rid !== filter.route) return false;
    if (pierF !== 'all' && routeOf(cat, rid)?.pier !== pierF) return false;
    return true;
  };
  const fromRows = rows.shown.map((r) => r.routeId);
  // the routes with a seat lock or a whole-boat hold that day (legacy bookingV2LocksFor / bookingV2BoatLocksOn); the server's locked_pax too
  const locked = [...inp.avail.filter((a) => a.service_date === date && (+a.locked_pax || 0) > 0).map((a) => a.route_id), ...lockRoutes(inp.locks, date)].filter(keep);
  const ghosts = inp.ghosts.flatMap((b) => (b.trips || []).map((t) => t.route_id)).filter(keep);
  const deployed = filter.q ? [] : inp.avail.filter((a) => a.service_date === date && (a.deployments || []).length > 0).map((a) => a.route_id).filter(keep);
  // §salesHead3 · a sales filter on: only the trips with a picked booking (legacy _allRidsAll)
  const ids = (inp.scope?.f ? [...new Set(fromRows)] : [...new Set([...fromRows, ...locked, ...ghosts, ...deployed])]).filter((rid) => !!routeOf(cat, rid));
  // §btOther: a programme without a boat goes to the section below the boards (legacy _btOtherSection) · GAP: not drawn here
  const sea = ids.filter((rid) => !isLandRoute(cat, rid));
  const famOf = (rid: string): string => familyOf(cat, inp.srv, rid)?.id || 'zzz';
  const timeOf = (rid: string): string => depOf(cat, rid) || '99:99';
  const famMin: Record<string, string> = {};
  sea.forEach((rid) => { const f = famOf(rid), t = timeOf(rid); if (!(f in famMin) || t < famMin[f]) famMin[f] = t; });
  return sea.sort((a, b) => {
    const fa = famOf(a), fb = famOf(b);
    if (fa !== fb) return (famMin[fa] || '99').localeCompare(famMin[fb] || '99') || fa.localeCompare(fb);
    return timeOf(a).localeCompare(timeOf(b)) || routeOrdCmp(cat, a, b);
  });
}

/* ── header: Programmes card ────────────────────────────────────────── */

export interface Bd { ad: number; chd: number; inf: number; foc: number }
export interface VariantVM {
  rid: string; name: string; dep: string; pier: string; on: boolean; title: string;
  kind: 'cxl' | 'off' | 'run';
  cxlPax?: number; cxlLabel?: string;
  bd?: Bd | null; locked?: number; /** §vue7m · the whole-boat holds on the trip (legacy _btHoldsOf) */ holds?: number; noCap?: boolean; booked?: number; cap?: number; free?: number; freeCls?: string; lost?: number; lostBooked?: number;
}
export interface FamilyVM {
  id: string; name: string; color: string; on: boolean; pax: number; bd: Bd | null; nRun: number; nOff: number;
  sum: { locked: number; tot: number; cap: number; capN: number; free: number; cls: string } | null;
  variants: VariantVM[];
}
export interface ProgVM { count: number; bookings: number; pax: number; bd: Bd; families: FamilyVM[] }

const bdOfRoutes = (inp: DayInput, rids: string[]): Bd => {
  const o: Bd = { ad: 0, chd: 0, inf: 0, foc: 0 };
  (inp.srv?.routes || []).forEach((r) => { if (rids.includes(r.route_id)) PAX_KEYS.forEach((k) => { o[k] += +(r.pax?.[k] || 0); }); });
  return o;
};

/** legacy _famAgg / _btProgBody: the programmes of the day, their variants and seats */
export function programmes(inp: DayInput, rows: Rows): ProgVM {
  const { cat, date, filter } = inp;
  const pierF = filter.pier || 'all';
  const agg: Record<string, { fam: FamilyInfo; rids: Set<string>; locked: number }> = {};
  const add = (rid: string): { fam: FamilyInfo; rids: Set<string>; locked: number } | null => {
    const f = familyOf(cat, inp.srv, rid); if (!f) return null;
    return (agg[f.id] = agg[f.id] || { fam: f, rids: new Set(), locked: 0 });
  };
  rows.pier.forEach((r) => { if (r.cxl) return; const a = add(r.routeId); if (a) a.rids.add(r.routeId); });
  cat.routes.forEach((rr) => {
    if (isLandRoute(cat, rr.id) !== inp.land) return;
    if (pierF !== 'all' && rr.pier !== pierF) return;
    const lk = +(availOf(inp, rr.id)?.locked_pax || 0);
    if (lk <= 0) return;
    const a = add(rr.id); if (!a) return; a.locked += lk; a.rids.add(rr.id);
  });
  inp.avail.forEach((av) => {
    if (av.service_date !== date || !(av.deployments || []).length) return;
    const rr = routeOf(cat, av.route_id); if (!rr) return;
    if (isLandRoute(cat, rr.id) !== inp.land) return;
    if (pierF !== 'all' && rr.pier !== pierF) return;
    const a = add(rr.id); if (a) a.rids.add(rr.id);
  });
  const famIdx = (id: string): number => { const i = cat.families.findIndex((f) => f.id === id); return i < 0 ? 999 : i; };
  const list = Object.values(agg).sort((a, b) => famIdx(a.fam.id) - famIdx(b.fam.id));
  const families: FamilyVM[] = list.map((a) => {
    const rids = [...a.rids].filter((x) => pierF === 'all' || routeOf(cat, x)?.pier === pierF)
      .sort((x, y) => depOf(cat, x).localeCompare(depOf(cat, y)) || routeOrdCmp(cat, x, y));
    const nRun = rids.filter((r) => !wxClosed(inp, r) && routeOpen(cat, r, date)).length;
    let fBk = 0, fCap = 0, fLk = 0, fAv = 0, fCapN = 0;
    const variants: VariantVM[] = rids.map((rid) => {
      const nm = subName(cat, inp.srv, rid), dep = depOf(cat, rid), pr = pierLabel(routeOf(cat, rid)?.pier);
      const base = { rid, name: nm, dep, pier: pr, on: filter.route === rid };
      const sr = srvRoute(inp, rid);
      if (wxClosed(inp, rid)) {
        // legacy _btWxLbl: ยกเลิก · the reason's Thai word (legacy TCX_R[reason].th, 'weather' when the server names none; no word for a reason legacy has no word for)
        return { ...base, kind: 'cxl', title: '', cxlPax: sr?.cancelled_trip?.pax?.total || 0, cxlLabel: 'ยกเลิก' + (TCX_R[sr?.cancelled?.reason || 'weather'] ? ' · ' + TCX_R[sr?.cancelled?.reason || 'weather'].th : '') };
      }
      if (!routeOpen(cat, rid, date)) return { ...base, kind: 'off', title: '' };
      const s = seatsOf(availOf(inp, rid));
      const lost = sr?.checkin_lost?.total || 0, lostBooked = sr?.checkin_lost?.booked || 0;
      const bk = s.has ? s.booked : s.sold;   // legacy: getSeatsConsumed when the trip has no seat quota
      fBk += bk; fLk += s.locked; if (s.has) { fCap += s.cap; fAv += Math.max(0, s.free); fCapN++; }
      const title = nm + ' · ' + (s.has ? `booked ${bk}/${s.cap} · ${s.free} free` : `booked ${bk} · ไม่ได้ตั้งโควตา (ขายได้ไม่จำกัด)`);
      return { ...base, kind: 'run', title, bd: bdOfRoutes(inp, [rid]), locked: s.locked, holds: inp.locks ? holdsFor(inp.locks, rid, inp.date).length : 0, noCap: !s.has, booked: bk, cap: s.cap, free: s.free, freeCls: freeCls(s.free, s.cap), lost, lostBooked };
    });
    const tot = fBk + fLk;
    const sum = (!fLk && !fCapN) ? null : { locked: fLk, tot, cap: fCap, capN: fCapN, free: fAv, cls: fAv <= 0 ? 'full' : (fCap > 0 && fAv / fCap < 0.2 ? 'low' : 'ok') };
    const pax = [...a.rids].reduce((n, rid) => n + (srvRoute(inp, rid)?.pax.total || 0), 0);
    return { id: a.fam.id, name: a.fam.name, color: a.fam.color || '#8b909c', on: filter.family === a.fam.id, pax,
      bd: nRun > 1 ? bdOfRoutes(inp, rids) : null, nRun, nOff: rids.length - nRun, sum, variants };
  });
  const dp = inp.srv?.day.pax;
  return { count: families.length, bookings: inp.srv?.day.bookings ?? 0, pax: dp?.total ?? 0, bd: { ad: dp?.ad ?? 0, chd: dp?.chd ?? 0, inf: dp?.inf ?? 0, foc: dp?.foc ?? 0 }, families };
}

/* ── header: Boats running card ─────────────────────────────────────── */

export interface BoatChipVM { id: string; name: string; color: string; pax: number; cap: number; over: boolean; overBy: number; charter: boolean; ovnTo: string | null; bd: Bd | null }
export interface TripBoatsVM { rid: string; name: string; dep: string; pier: string; color: string; booked: number; cap: number; free: number; cls: string; label: string; boats: BoatChipVM[]; prep: PrepChip[]; why: WhyVM[] }
export interface PrepChip { text: string; bg: string; fg: string }
export interface WhyVM { k: string; t: string; go: string }
export interface BoatCardVM {
  sel: null | { rid: string; name: string; dep: string; pier: string; color: string; free: number; freeCls: string; booked: number; bd: Bd; cap: number; locked: number; boats: BoatChipVM[]; nOver: number; prep: PrepChip[]; why: WhyVM[] };
  trips: TripBoatsVM[]; nBoats: number; nTrips: number; nOver: number;
}

/** legacy laOpsByTripBoats: a trip's boats as the server counts them (GAP: a boat's colour is legacy's getBoatColor; the catalogue's colour here) */
export function boatsOf(inp: DayInput, rid: string): BoatChipVM[] {
  return (srvRoute(inp, rid)?.boats || []).map((b: ByTripBoat) => ({
    id: b.boat_id, name: inp.names.boats[b.boat_id]?.name || b.boat_name || b.boat_id, color: inp.names.boats[b.boat_id]?.color || '#5b6472',
    pax: +b.pax || 0, cap: +b.capacity || 0, over: !!b.over, overBy: +(b.over_by || 0), charter: !!b.charter, ovnTo: b.ovn_hold ? b.ovn_hold.to : null,
    bd: b.pax_by_type || null,
  }));
}
/** legacy _btPrepHtml from the server's prep */
export function prepChips(inp: DayInput, rid: string): PrepChip[] {
  const q = srvRoute(inp, rid)?.prep; if (!q) return [];
  const out: PrepChip[] = [];
  const lang = q.languages || {};
  Object.keys(lang).sort((a, b) => lang[b] - lang[a]).forEach((k) => { const c = langColors(k); out.push({ text: k + ' · ' + lang[k], bg: c[0], fg: c[1] }); });
  if (q.veg) out.push({ text: q.veg + ' veg', bg: '#EAF6EE', fg: '#0F6E56' });
  if (q.vegan) out.push({ text: q.vegan + ' vegan', bg: '#EAF6EE', fg: '#0F6E56' });
  if (q.halal) out.push({ text: q.halal + ' halal', bg: '#EAF6EE', fg: '#0F6E56' });
  if (q.allergy) out.push({ text: '⚠ ' + q.allergy + ' allergy', bg: '#FBEAE7', fg: '#A32D2D' });
  if (q.longtail_join) out.push({ text: 'Longtail join · ' + q.longtail_join, bg: '#F1EFE8', fg: '#3C3B37' });
  if (q.longtail_charter) out.push({ text: 'Longtail charter · ' + q.longtail_charter, bg: '#EFEAFB', fg: '#5B289A' });
  return out;
}
/** legacy bookingV2LangColors */
export function langColors(code: string): [string, string] {
  return ({ EN: ['#E6F1FB', '#185FA5'], RU: ['#FBEAF0', '#993556'], CN: ['#FCEBEB', '#A32D2D'] } as Record<string, [string, string]>)[code] || ['#EEEDFE', '#534AB7'];
}
/** legacy _btWhy: why an empty trip is still on the board */
export function whyOf(inp: DayInput, rows: Rows, rid: string): WhyVM[] {
  const live = rows.shown.filter((r) => r.routeId === rid && !r.cxl && !r.pending).length;
  if (live) return [];
  const why: WhyVM[] = [];
  // §vue7m · the holders and what is left of their locks (legacy bookingV2LockHeldRemaining), then the whole-boat holds; the server's locked seats until the locks are read
  if (inp.locks) why.push(...whyLocks(inp.locks, rid, inp.date, tp));
  else { const lk = +(availOf(inp, rid)?.locked_pax || 0); if (lk > 0) why.push({ k: 'lock', t: 'ล็อกที่นั่งค้างไว้ ' + lk + ' ที่', go: 'locks' }); }
  const pend = rows.shown.filter((r) => r.routeId === rid && r.pending).length;
  if (pend) why.push({ k: 'pend', t: 'ใบรออนุมัติ ' + pend + ' ใบ', go: 'approvals' });
  if (inp.ghosts.some((b) => (b.trips || []).some((t) => t.route_id === rid))) why.push({ k: 'resch', t: 'มีใบที่ย้ายวันออกจากวันนี้', go: '' });
  return why.length ? why : [{ k: 'none', t: 'ไม่เหลือ booking แล้ว', go: '' }];
}

export function boatCard(inp: DayInput, rows: Rows, ids: string[]): BoatCardVM {
  const { cat, date } = inp;
  const color = (rid: string): string => familyOf(cat, inp.srv, rid)?.color || '#8b909c';
  const sel = inp.filter.route;
  if (sel) {
    const bl = boatsOf(inp, sel), s = seatsOf(availOf(inp, sel));
    return {
      sel: { rid: sel, name: routeOf(cat, sel)?.name || sel, dep: depOf(cat, sel), pier: pierLabel(routeOf(cat, sel)?.pier), color: color(sel),
        free: s.free, freeCls: s.cap <= 0 ? (s.booked > 0 ? 'full' : 'idle') : (s.free <= 0 ? 'full' : (s.free / s.cap < 0.2 ? 'low' : '')),
        booked: s.booked, bd: bdOfRoutes(inp, [sel]), cap: s.cap, locked: s.locked, boats: bl, nOver: bl.filter((b) => b.over).length,
        prep: prepChips(inp, sel), why: whyOf(inp, rows, sel) },
      trips: [], nBoats: bl.length, nTrips: 1, nOver: bl.filter((b) => b.over).length,
    };
  }
  const open = ids.filter((rid) => routeOpen(cat, rid, date));
  const trips = open.map((rid) => {
    const s = seatsOf(availOf(inp, rid));
    const cls = s.cap <= 0 ? (s.booked > 0 ? 'full' : 'idle') : (s.free <= 0 ? 'full' : (s.free / s.cap < 0.2 ? 'low' : 'ok'));
    const label = s.cap <= 0 ? (s.booked > 0 ? 'ไม่มีเรือ' : 'ไม่มีที่นั่ง') : (s.free <= 0 ? 'full' : s.free + ' free');
    return { rid, name: routeOf(cat, rid)?.name || rid, dep: depOf(cat, rid), pier: pierLabel(routeOf(cat, rid)?.pier), color: color(rid),
      booked: s.booked, cap: s.cap, free: s.free, cls, label, boats: boatsOf(inp, rid), prep: prepChips(inp, rid), why: whyOf(inp, rows, rid) };
  });
  return { sel: null, trips, nBoats: ids.reduce((n, rid) => n + boatsOf(inp, rid).length, 0), nTrips: open.length, nOver: ids.reduce((n, rid) => n + boatsOf(inp, rid).filter((b) => b.over).length, 0) };
}

/* ── header: modes and Notice (the server's warnings) ───────────────── */

export interface WarnChip { kind: 'boat' | 'van' | 'ret' | 'rc'; label: string; text: string; bg: string; title: string; by: { name: string; pax: number }[] }
/** legacy's Notice table (08-app.js §btCompact noticeTable, §ntClassic: drawn in Classic too): one row per programme, one column per chip */
export interface NoticeTable {
  cols: { kind: WarnChip['kind']; head: string; title: string; bg: string; fg: string }[];
  rows: { name: string; cells: number[] }[];
  tot: number[] | null;
}
export interface NoticeVM {
  modes: { van: number; boat: number; rc: number }; chips: WarnChip[]; table: NoticeTable | null; pending: number; cxl: { bookings: number; pax: number; pending: number; text: string } | null;
  /** §vue7e · legacy _ckBar: the day's check-ins (van: bookings with a van / checked in / no-show heads; pier: with a boat) */
  ck: { vD: number; vT: number; vN: number; pD: number; pT: number; pN: number } | null;
  /** §vue7e · legacy's turn-back line (§turnBack _tbN): bookings, pax, per programme, money not agreed yet */
  tb: { n: number; pax: number; text: string; pend: number } | null;
}
const NT_KIND: { kind: WarnChip['kind']; head: string; bg: string; fg: string }[] = [
  { kind: 'van', head: 'รถ', bg: '#FFF1DE', fg: '#9A4A06' }, { kind: 'boat', head: 'เรือ', bg: '#FDECEA', fg: '#B42318' },
  { kind: 'ret', head: 'รถกลับ', bg: '#FBF3D5', fg: '#7A5300' }, { kind: 'rc', head: 'Re-confirm', bg: '#EAF0FF', fg: '#1D4ED8' },
];
/** the chips as legacy's noticeTable reads them back: programmes in the order the chips name them, a column per kind present */
export function noticeTable(chips: WarnChip[]): NoticeTable | null {
  const data: Record<string, Partial<Record<WarnChip['kind'], number>>> = {}, order: string[] = [];
  chips.forEach((c) => c.by.forEach((x) => { if (!data[x.name]) { data[x.name] = {}; order.push(x.name); } data[x.name][c.kind] = (data[x.name][c.kind] || 0) + x.pax; }));
  const cols = NT_KIND.filter((k) => chips.some((c) => c.kind === k.kind)).map((k) => ({ ...k, title: chips.find((c) => c.kind === k.kind)?.title || '' }));
  if (!cols.length) return null;
  const rows = order.map((name) => ({ name, cells: cols.map((c) => data[name][c.kind] || 0) }));
  const tot = order.length > 1 ? cols.map((_, i) => rows.reduce((n, r) => n + r.cells[i], 0)) : null;
  return { cols, rows, tot };
}

/** legacy _unRn: the programme's name, else the route's */
const unRn = (inp: DayInput, rid: string): string => familyOf(inp.cat, inp.srv, rid)?.name || routeOf(inp.cat, rid)?.name || rid;
/** legacy _brkHtml's figures: the pax per programme, biggest first */
function brkBy(inp: DayInput, list: { route_id: string; pax: number }[]): { name: string; pax: number }[] {
  const m: Record<string, number> = {}, first: string[] = [];
  list.forEach((x) => { const l = unRn(inp, x.route_id); if (!(l in m)) first.push(l); m[l] = (m[l] || 0) + (+x.pax || 0); });
  return first.sort((a, b) => m[b] - m[a]).map((name) => ({ name, pax: m[name] }));
}
/** legacy _brkHtml (as text): "Name n · Name m pax" */
function brk(inp: DayInput, list: { route_id: string; pax: number }[]): string {
  return brkBy(inp, list).map((x) => x.name + ' ' + x.pax).join(' · ') + ' pax';
}
export function notice(inp: DayInput): NoticeVM {
  const w = inp.srv?.warnings || {};
  const boat = w.boat || { bookings: 0, pax: 0, by_route: [] }, van = w.van || { bookings: 0, pax: 0, by_route: [] }, rc = w.reconfirm || { bookings: 0, pax: 0, by_route: [] };
  // the return van: the van board's return_unarranged on this page's routes, a closed trip out (legacy §opsByTripExtras)
  const ret: { route_id: string; pax: number }[] = [];
  (inp.board?.routes || []).forEach((r) => {
    if (isLandRoute(inp.cat, r.route_id) !== inp.land) return;
    if (wxClosed(inp, r.route_id)) return;
    (r.return_unarranged || []).forEach((x) => ret.push({ route_id: r.route_id, pax: +x.pax || 0 }));
  });
  const retPax = ret.reduce((s, x) => s + x.pax, 0);
  const chips: WarnChip[] = [];
  if (boat.bookings > 0 && !inp.land) chips.push({ kind: 'boat', label: 'Boat', text: brk(inp, boat.by_route), by: brkBy(inp, boat.by_route), bg: '#C0392B', title: `ยังไม่จัดเรือ ${boat.bookings} booking · ${boat.pax} pax · คลิกเข้าโหมดจัดเรือ` });
  if (van.bookings > 0) chips.push({ kind: 'van', label: 'Van', text: brk(inp, van.by_route), by: brkBy(inp, van.by_route), bg: '#E07C24', title: `ยังไม่จัดรถ (ขาไป) ${van.bookings} booking · ${van.pax} pax · คลิกเข้าโหมดจัดรถ` });
  if (ret.length > 0) chips.push({ kind: 'ret', label: 'รถกลับ', text: brk(inp, ret), by: brkBy(inp, ret), bg: '#B8860B', title: `ยังไม่จัดรถกลับ (ส่งคนละที่) ${ret.length} booking · ${retPax} pax · คลิกเข้าโหมดจัดรถ` });
  // GAP: legacy's "รถปนกันในกรุ๊ป" chip (bookingV2VanGroupConflicts) has no server answer
  if (rc.bookings > 0) chips.push({ kind: 'rc', label: 'Re-confirm', text: brk(inp, rc.by_route), by: brkBy(inp, rc.by_route), bg: '#185FA5', title: `ยังไม่ได้ re-confirm ${rc.bookings} booking · ${rc.pax} pax · คลิกเข้าโหมด Re-Confirm` });
  const c = inp.srv?.cancelled_trip;
  return {
    modes: { van: van.bookings, boat: boat.bookings, rc: rc.bookings }, chips, table: noticeTable(chips),
    pending: inp.srv?.day.pending_approval?.bookings ?? 0,
    cxl: c && c.bookings > 0 ? { bookings: c.bookings, pax: c.pax, pending: c.pending, text: brk(inp, c.by_route) } : null,
    ck: ckBar(inp), tb: tbLine(inp),
  };
}
/** the page's live bookings with their trips that day (legacy: not cancelled; marine or land page) */
function dayTrips(inp: DayInput): { b: SrvBooking; ts: SrvTrip[] }[] {
  const out: { b: SrvBooking; ts: SrvTrip[] }[] = [];
  inp.bookings.forEach((b) => {
    if (RELEASED.includes(b.status)) return;
    const ts = (b.trips || []).filter((t) => t.service_date === inp.date && isLandRoute(inp.cat, t.route_id) === inp.land);
    if (ts.length) out.push({ b, ts });
  });
  return out;
}
/** legacy _ckBar: per booking (its first trip that day) with a van / a boat, how many were checked in and the no-show heads */
export function ckBar(inp: DayInput): NoticeVM['ck'] {
  let vD = 0, vT = 0, vN = 0, pD = 0, pT = 0, pN = 0;
  dayTrips(inp).forEach(({ ts }) => {
    const t = ts[0], s = t.aboard?.summary; if (!s) return;
    if (mainPart(t)?.group?.van_id) { vT++; if (vanAt(t)) { vD++; vN += +(s.van_no_show || 0); } }
    if (t.operations?.boat_id) { pT++; if (pierAt(t)) { pD++; pN += +(s.pier_no_show || 0); } }
  });
  return (vD || pD) ? { vD, vT, vN, pD, pT, pN } : null;
}
/** legacy §turnBack's Notice line: the bookings that turned back that day, their heads per programme, the money not agreed yet */
export function tbLine(inp: DayInput): NoticeVM['tb'] {
  let n = 0, pax = 0, pend = 0; const by: { route_id: string; pax: number }[] = [];
  dayTrips(inp).forEach(({ ts }) => {
    const tb = tbOf(ts[0]); if (!tb) return;
    const p = ts.reduce((s, t) => s + paxSum(paxOf(t.pax)), 0);
    n++; pax += p; by.push({ route_id: ts[0].route_id, pax: p }); if (tbPending(tb)) pend++;
  });
  return n ? { n, pax, text: brk(inp, by), pend } : null;
}

/* ── the trip tables ────────────────────────────────────────────────── */

export interface Alloc {
  r: DayRow; key: string; idx: number; head: number; bd: Pax4; g: number; seq: number; vanId: string | null; retVanId: string | null;
  split: boolean; first: boolean; bsplit: boolean; bsN: number; boatId: string | null; own: boolean; ovnBack: boolean;
  pick: { areaId: string; hotel: string; zone: string; who: string; main: boolean; time: string } | null;
}
const partPax = (p: VanPart): Pax4 => ({ ad: +(p.ad || 0), chd: +(p.chd || 0), inf: +(p.inf || 0), foc: +(p.foc || 0) });
/** legacy ops.vanSplits: the parts of a trip when it is split (more than one, or one that is not the main part) */
export function splitsOf(t: SrvTrip | null): VanPart[] | null {
  const parts = t?.operations?.van_parts;
  if (!Array.isArray(parts) || !parts.length) return null;
  if (parts.length === 1 && (parts[0].source || 'main') === 'main') return null;
  return parts;
}
const mainPart = (t: SrvTrip | null): VanPart | null => (t?.operations?.van_parts || []).find((p) => (+(p.idx || 0)) === 0) || null;
/** legacy bookingV2SplitIsSelf: a part that comes by itself (its own pickup zone or area is No-Transfer) */
export function partIsSelf(p: VanPart | null, names: ByTripNames): boolean {
  if (!p || p.source === 'main') return false;
  const z = String(p.alt?.pick_zone || '').trim(); if (isOwnZone(z)) return true;
  const ar = p.alt?.pick_area_id ? names.areas[p.alt.pick_area_id] : null;
  return !!(ar && isOwnZone(ar.zone));
}

/** legacy _allocsOf (read mode): one row per boat part, else one per van part, else the booking · Boat mode: no van parts (§vanBoatBoth) */
export function allocsOf(r: DayRow, boatMode = false): Alloc[] {
  const b = r.bk, t = r.t, o = t?.operations || {};
  const bsp = Array.isArray(o.boat_splits) && o.boat_splits.length > 1 ? o.boat_splits : null;
  const mp = mainPart(t);
  const g0 = +(mp?.group?.number || 0), s0 = +(mp?.sequence || 0), v0 = mp?.group?.van_id || null;
  const r0 = mp ? (mp.return_van_id || mp.group?.return_van_id || null) : null;
  if (bsp) {
    return bsp.map((sp, i) => {
      const bd: Pax4 = { ad: +(sp.ad || 0), chd: +(sp.chd || 0), inf: +(sp.inf || 0), foc: +(sp.foc || 0) };
      return { r, key: b.id + '#' + i, idx: i, head: paxSum(bd), bd, g: g0, seq: s0, vanId: v0, retVanId: r0, split: true, first: i === 0, bsplit: true, bsN: bsp.length,
        boatId: sp.boat_id || null, own: false, ovnBack: false, pick: null };
    });
  }
  const sps = boatMode ? null : splitsOf(t);
  if (sps) {
    return sps.map((s, i) => {
      const bd = partPax(s);
      return { r, key: b.id + '@' + i, idx: i, head: paxSum(bd), bd, g: +(s.group?.number || 0), seq: +(s.sequence || 0), vanId: s.group?.van_id || null,
        retVanId: s.return_van_id || s.group?.return_van_id || null, split: true, first: i === 0, bsplit: false, bsN: 0, boatId: null, own: false, ovnBack: false,
        pick: { areaId: s.alt?.pick_area_id || '', hotel: s.alt?.pick_hotel || '', zone: s.alt?.pick_zone || '', who: s.alt?.alt_who || '', main: s.source === 'main',
          // the part's own time as Van mode reads it (partTime): the typed text, else its pick_time window (the server keeps a typed text only beside one)
          time: String(s.alt?.pick_text || pickupText(s.alt?.pick_time, s.alt?.pick_time_end, s.alt?.pick_at_pier) || '') } };
    });
  }
  const ownZ = r.charter ? ((t?.zone || b.pickup_zone || '')) : r.zone;
  return [{ r, key: b.id, idx: -1, head: paxSum(r.pax), bd: r.pax, g: g0, seq: s0, vanId: v0, retVanId: r0, split: false, first: true, bsplit: false, bsN: 0,
    boatId: null, own: isOwnZone(ownZ), ovnBack: !r.charter && !!t?.ovn_leg, pick: null }];
}

export interface CellBadge { text: string; bg: string; fg: string; title?: string }
export interface RowVM {
  key: string; bkKey: string; date: string; rid: string; cls: string; style: string; tog: string;
  voucher: { text: string; split: boolean; color: string } | null; b2c: boolean;
  agent: { name: string; color: string; ink: string } | null; agentText: string;
  /** §vue7m · §salesDim: another salesperson's booking on a sales login shows "Agent อื่น" */
  agOther: boolean;
  lead: string;
  /** §vue7n · the lead on its re-confirm colour (rcLead) and the 🚶 self-arrive tag after it (selfTag) */
  rcLead: { c: string; ink: string; label: string } | null; self: { text: string; title: string } | null;
  more: number; leadOnly: boolean; first: boolean; people: { name: string; nat: string }[]; nxt: { arr: string; text: string; more: number; /** §vue7o */ date?: string } | null;
  /** §vue7o · a Ranong row (legacy _tmR: the route's pier is ranong, not cancelled, not a split pickup's part): the ตม. line and grid */
  tm?: boolean;
  pax: Pax4; splitPax: boolean;
  time: { kind: 'ovnh' | 'ovnleg' | 'self' | 'final' | 'plain'; text: string; orig?: string; sub?: string };
  pickup: { kind: 'split' | 'ovnleg' | 'self' | 'hotel' | 'none'; text: string; back?: string }; unvan: boolean;
  room: string; zone: { text: string; raw: boolean; lend: boolean } | null;
  /** §vue7g · the Zone cell opens the pickup-zone picker (legacy _zp: the booking's own area, not a split part's) */
  zp: boolean;
  sendBack: { place: string; chip: { text: string; bg: string; /** §vue7c · กลับคันเดิม ✓ (a click takes it off, in Van mode) */ same?: boolean } | null; warn: boolean; ovn: string } | null;
  addons: CellBadge[]; req: { moved: string; split: string; altPick: string; badges: CellBadge[]; allergy: string; note: string; /** §vue7e · the turn-back badge (legacy _tbBadge) */ tb: { text: string; title: string } | null };
  /** §vue7e · the No-show / ✓ badge after the lead (legacy ckNoShowBadge) · a closed trip's Manage cell (legacy bookingV2WeatherInlineCell) */
  ck: CkBadge | null; wx: WxCell | null;
  /** §vue7e · legacy's pax cells once people did not travel (ckPaxLeft): the travelling heads of each type that differs */
  ckLeft: Record<PaxKey, number | null> | null;
  second: boolean; pay: CellBadge | null; total: number;
  /** §vue7d · the Pay / Total cells (money.ts) and the add-on cell's extras / upgrades / fees chips */
  money: MoneyVM | null; mchips: ChipVM[];
  /** §vue7d · Re-confirm mode's cell (legacy rcMode td): done (via, time) or the List / โทร buttons */
  rc: { done: boolean; via: string; at: string } | null;
  boat: { name: string; initials: string; color: string; pulled: boolean } | null; charterRow: boolean;
  /** §vue7b · the server's booking and trip ids the boat writes go to; whether legacy draws the boat picker on this row (bookingV2BoatPickWrap) */
  bkId: string; tripId: string; pickable: boolean;
  /** Boat mode (legacy boatMode): the boat cell (baBoatCellHTML / baBoatSplitRowCellHTML / baBoatSplitCellHTML), the tick, the van chips under the time */
  bm: BoatCellVM | null; sel: boolean; vanChips: { text: string; van: boolean }[];
  /** §vue7c · Van mode: the row's time box (null = the text cell stays: overnight / no pickup leg / self-arrive) and its group cell */
  vm: { time: { value: string; placeholder: string; title: string; own: boolean; partIdx: number } | null; cell: VanCellVM } | null;
}
/** §vue7c · Van mode's group cell (legacy bookingV2VanCellHTML): a No-Transfer row's "self-arrive" (+ its return van when it is dropped
    elsewhere, bookingV2NtRetSel), else the tick, the group chip, the return van and the split buttons */
export type VanCellVM =
  | { kind: 'nt'; ret: { opts: Opt[]; cur: string; title: string } | null }
  | { kind: 'cell'; key: string; sel: boolean; g: number; chip: string; chipBg: string; chipFg: string; ret: { opts: Opt[]; cur: string; partIdx: number } | null; split: 'one' | 'first' | '' };
/** §vue7c · what Van mode needs from the tab: on, the ticked rows (alloc key → tick order) and the day's van groups */
export interface VanModeIn { on: boolean; sel: Record<string, number>; vd: VanDay | null }
export type BoatCellVM =
  | { kind: 'split'; id: string; name: string; head: number; load: number; cap: number; over: boolean; first: boolean }
  | { kind: 'charter'; chips: { name: string; n: number }[]; sp: boolean }
  | { kind: 'pick'; label: string; cur: boolean; pulled: boolean; up: boolean; canSplit: boolean; splitOn: boolean; /** §vue7g · the programme it was upgraded from (the ⤴ title) */ upFrom: string };
/** what Boat mode needs from the tab: on, and the rows ticked for the bulk bar (by the server's booking id) */
export interface BoatMode { on: boolean; sel: Record<string, boolean>; /** §vue7c */ van?: VanModeIn }

/** legacy _bkV2SplitColor: one colour per booking for its split rows */
export function splitColor(id: string): string {
  let h = 0; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  const pal = ['#5B289A', '#185FA5', '#0F6E56', '#BA7517', '#A32D2D', '#7F77DD', '#993556', '#0E7C86', '#C0392B', '#1D9E75'];
  return pal[h % pal.length];
}

/** legacy bookingV2TogColor: a booking split into 2+ pickups that day gets the day's next colour (the split bookings in id order) */
const TOG_PAL = ['#7C3AED', '#0E7490', '#C2410C', '#15803D', '#BE185D', '#1D4ED8', '#A16207', '#4338CA'];
export function togColor(inp: DayInput, b: SrvBooking): string {
  const ids = inp.bookings.filter((x) => !RELEASED.includes(x.status)
    && (x.trips || []).some((t) => t.service_date === inp.date && (splitsOf(t) || []).length >= 2)).map((x) => String(x.external_id || x.id)).sort();
  const i = ids.indexOf(String(b.external_id || b.id));
  return TOG_PAL[(i < 0 ? 0 : i) % TOG_PAL.length];
}

/** the server's by-trip row of a booking trip (legacy laOpsByTripRow) */
function srvRow(inp: DayInput, r: DayRow): ByTripRow | null {
  const sr = srvRoute(inp, r.routeId); if (!sr || !Array.isArray(sr.rows)) return null;
  const tid = r.t?.id; let hit: ByTripRow | null = null;
  sr.rows.forEach((x) => { if (x.booking_id !== r.bk.id) return; if (tid) { if (x.trip_id === tid) hit = x; } else if (!hit) hit = x; });
  return hit;
}

/** legacy bookingV2PayChip, read from stored fields: the server's payment_state (none / invoiced / partial / paid) and the agent's billing
    term (pay_type); a proforma booking shows Pro Forma / Awaiting / Paid. §vue7d: the row draws money.ts's payChips instead (the server's
    invoice, internal_free, GET /v1/pfm and payment_paid_status); this stays as the reading without those answers (RowVM.pay). */
export function payChip(state: string | null | undefined, payType: string | null | undefined, method: string | null | undefined, b2c: boolean): CellBadge {
  const st = String(state || 'none');
  if (payType === 'proforma') {
    const pm = st === 'paid' ? ['Paid', '#E1F5EE', '#0F6E56', '#9FE1CB'] : (st !== 'none' ? ['Awaiting', '#FBF0DD', '#7A4A00', '#EAD7A8'] : ['Pro Forma', '#FBF0DD', '#7A4A00', '#EAD7A8']);
    return { text: pm[0], bg: pm[1], fg: pm[2], title: pm[3] };
  }
  const inv: Record<string, [string, string, string]> = { invoiced: ['Awaiting', '#FBF0DD', '#7A4A00'], partial: ['Partial', '#E6F1FB', '#185FA5'], paid: ['Paid', '#E1F5EE', '#0F6E56'] };
  if (inv[st]) return { text: inv[st][0], bg: inv[st][1], fg: inv[st][2], title: 'var(--border)' };
  const pt = (b2c ? method : '') || payType || method || '';
  const label = !pt ? '—' : (({ credit: 'Invoice', invoice: 'Invoice', prepaid: 'PFM', proforma: 'Proforma', bt: 'Bank transfer', cot: 'COT' } as Record<string, string>)[pt] || pt);
  const c = ({ invoice: ['#E6F1FB', '#185FA5', '#BBD7F0'], credit: ['#E6F1FB', '#185FA5', '#BBD7F0'], proforma: ['#FBF0DD', '#7A4A00', '#EAD7A8'], prepaid: ['#FBF0DD', '#7A4A00', '#EAD7A8'], cot: ['#E0F7FA', '#00838F', '#9FE3EC'], bt: ['#F1EFE8', '#5F5E5A', '#E0DDD4'] } as Record<string, string[]>)[pt] || ['#fff', '#5F5E5A', 'var(--border)'];
  return { text: label, bg: c[0], fg: c[1], title: c[2] };
}

/** one booking row's cells (legacy's <tr class="t2-row">, read mode) */
export function rowVM(inp: DayInput, a: Alloc, rid: string, unassigned: boolean, multiBoat: boolean, bm: BoatMode | null = null, vx: RowVanCtx | null = null): RowVM {
  const { names, date } = inp, r = a.r, b = r.bk, t = r.t, o = t?.operations || {};
  const whoSplit = (a.split && !a.bsplit && a.pick && !a.pick.main) ? String(a.pick.who || '').trim() : '';
  const lead = whoSplit || b.lead_pax || '—';
  const others = whoSplit ? [] : (b.passengers || []);
  const bkKey = b.external_id || b.id;
  const isB2c = /^b2c_/.test(String(b.external_id || ''));
  const vref = String(b.voucher_ref || '');
  const tog = (a.split && !a.bsplit && a.idx >= 0) ? togColor(inp, b) : '';
  const voucher = (vref && vref.trim().toLowerCase() !== String(lead || '').trim().toLowerCase())
    ? { text: isB2c ? (b.display_code || vref) : vref, split: a.split, color: tog || splitColor(bkKey) } : null;
  const ag = b.agent_id ? names.agents[b.agent_id] : null;
  const sr = srvRow(inp, r);
  // §tripNext · the server's other_trips and its pick (legacy bkOtherTripsChip)
  let nxt: RowVM['nxt'] = null;
  if (!r.cxl && sr?.other_trips?.length && sr.other_trips_pick != null) {
    const L = sr.other_trips, p = L[sr.other_trips_pick] || L[L.length - 1];
    const rn = String(routeOf(inp.cat, p.route_id)?.name || p.route_id).replace(/^Day Trip\s*-\s*/i, '');
    nxt = { arr: p.date > date ? '→' : p.date < date ? '←' : '+', text: (p.date === date ? '' : fmtShort(p.date) + ' ') + rn, more: L.length - 1, date: p.date };
  }
  // the time cell
  const fin = finalText(t);
  const spOwn = !!(a.split && a.pick && !a.pick.main && (a.pick.hotel || a.pick.areaId));
  let time: RowVM['time'];
  if (r.ovnHold) time = { kind: 'ovnh', text: `🌕 ค้างเกาะ · วันที่ ${r.ovnHold.day}/${r.ovnHold.days}`, sub: `${r.ovnHold.pax} คนอยู่บนเกาะ` };
  else if (t?.ovn_leg) time = { kind: 'ovnleg', text: '↩ ไม่มีขารับ' };
  else if (b.pickup_self) time = { kind: 'self', text: '🚶 มาเอง' };
  else {
    const orig = r.pickupTime || '';
    const f = spOwn ? ((a.pick?.time || '') || fin) : fin;
    time = (f && f !== orig) ? { kind: 'final', text: f, orig } : { kind: 'plain', text: orig || '—' };
  }
  // the pickup cell
  let pickup: RowVM['pickup'];
  if (spOwn && a.pick) {
    const ar = a.pick.areaId ? names.areas[a.pick.areaId] : null;
    pickup = { kind: 'split', text: a.pick.hotel || ar?.name || '—' };
  } else if (t?.ovn_leg) pickup = { kind: 'ovnleg', text: '↩ ไม่มีขารับ · มาจากเกาะ' };
  else if (b.pickup_self) {
    const d = b.drop || {};
    const back = d.self_return ? '' : ((d.separate && d.name) ? d.name : (b.hotel_name || ''));
    pickup = { kind: 'self', text: '🚶 มาเองที่ท่าเรือ', back };
  } else if (b.hotel_name) pickup = { kind: 'hotel', text: b.hotel_name };
  else pickup = { kind: 'none', text: '⚠ no pickup' };
  // the zone cell (legacy §splitZone / §Zone cell)
  let zone: RowVM['zone'] = null, zp = false;
  if (a.split && a.pick && !a.pick.main) {
    const sa = a.pick.areaId ? names.areas[a.pick.areaId] : null;
    if (sa?.name) zone = { text: sa.name, raw: false, lend: false };
    else if (String(a.pick.zone || '').trim()) zone = { text: String(a.pick.zone).trim(), raw: false, lend: false };
    else {
      const pa = b.pickup_area_id ? names.areas[b.pickup_area_id] : null;
      if (pa?.name) zone = { text: pa.name, raw: false, lend: true };
      else if ((b.pickup_area || '').trim()) zone = { text: String(b.pickup_area).trim(), raw: true, lend: true };
    }
  } else {
    zp = true;
    const pa = b.pickup_area_id ? names.areas[b.pickup_area_id] : null;
    if (pa?.name) zone = { text: pa.name, raw: false, lend: false };
    else if ((b.pickup_area || '').trim()) zone = { text: String(b.pickup_area).trim(), raw: true, lend: false };
  }
  if (zone) zone.text = zone.text.replace(/\s*\((?:self[- ]?arrive|มาเอง)[^)]*\)\s*$/i, '') || zone.text;
  // send back (legacy bookingV2RetInfo: the server's drop + the stored return van)
  const d = b.drop || {};
  const ovnOut = !!t && !!t.ovn && !t.ovn_leg;
  let sendBack: RowVM['sendBack'] = null;
  const ovnTxt = t?.ovn_leg ? '🌙 OVN ขากลับ' : '';
  if (d.separate) {
    const place = d.self_return ? String(d.name || '').replace(/\s*\(self-?arrive\)/i, '').trim() : String(d.name || '');
    let chip: { text: string; bg: string; same?: boolean } | null = null, warn = false;
    if (ovnOut) chip = null;
    else if (d.self_return) chip = { text: '↩ ลูกค้ากลับเอง', bg: '#6B7280' };
    else if (a.retVanId) chip = { text: '↩ กลับ ' + (names.vans[a.retVanId]?.name || a.retVanId), bg: '#0F6E56' };
    else if (o.return_same_van) chip = { text: '↩ กลับคันเดิม ✓', bg: '#2C5F94', same: true };
    else warn = true;
    sendBack = { place: place || '—', chip, warn, ovn: ovnTxt };
  } else if (ovnTxt) sendBack = { place: '', chip: null, warn: false, ovn: ovnTxt };
  // add-ons (legacy: longtail label first, then the other add-on labels; B2C fee lines out)
  const addons: CellBadge[] = [];
  let lt = '', ltNote = '';
  (b.add_ons || []).forEach((x) => {
    if (x.fee) return;
    const ty = String(x.type || ''), lbl = String(x.label || x.type || '');
    if (/longtail|หางยาว/i.test(ty) || /longtail|หางยาว/i.test(lbl)) { lt = (lbl || 'Longtail').replace(/\s*\(per boat[^)]*\)/i, ''); if ((x.note || '').trim()) ltNote = String(x.note).trim(); }
    else if (lbl) addons.push({ text: lbl, bg: '#EDE7FB', fg: '#5B289A', title: lbl });
  });
  // GAP: a longtail bundled by the trip (bundle / longtailManual) or by the rate type (routeBundles) is legacy's reading; the server counts it in prep only
  if (lt) addons.unshift({ text: lt + (ltNote ? ' 📝 ' + ltNote : ''), bg: '#E6F1FB', fg: '#1683C7', title: lt + (ltNote ? ' · หมายเหตุ: ' + ltNote : '') });
  // special request
  const badges: CellBadge[] = [];
  if (b.special_meals_veg) badges.push({ text: b.special_meals_veg + ' veg', bg: '#EAF3DE', fg: '#3B6D11' });
  if (b.special_meals_vegan) badges.push({ text: b.special_meals_vegan + ' vegan', bg: '#EAF3DE', fg: '#3B6D11' });
  if (b.special_meals_halal) badges.push({ text: b.special_meals_halal + ' halal', bg: '#E1F5EE', fg: '#0F6E56' });
  if (b.large_luggage) badges.push({ text: b.large_luggage + ' bag', bg: '#FAEEDA', fg: '#854F0B' });
  const gl: string[] = [];
  if (b.guide_english) gl.push('EN'); if (b.guide_russian) gl.push('RU'); if (b.guide_chinese) gl.push('CN');
  if ((b.guide_other_lang || '').trim()) gl.push(String(b.guide_other_lang).trim());
  gl.forEach((c) => { const lc = langColors(c); badges.push({ text: c, bg: lc[0], fg: lc[1] }); });
  const moved = (b.reschedule && b.reschedule.to_date === date && b.reschedule.from_date) ? '↩ Moved from ' + String(b.reschedule.from_date).slice(5) : '';
  const splitTxt = (a.split && a.bsplit) ? `🚤 แยกลงเรือ · ลำ ${a.idx + 1}/${a.bsN}`
    : ((a.split && !tog) ? `${a.pick && a.pick.main ? 'จุดหลัก' : 'แยกรับ'} · เดียวกัน ${vref || bkKey}${a.pick && !a.pick.main && a.pick.who ? ' · ' + a.pick.who : ''}` : '');
  // GAP: legacy cuts a cash-on-tour line out of the note (bookingV2CotChip) and splits the meal note from allergies (bookingV2MealNoteOnly)
  const note = String(b.notes || '').trim();
  const allergy = String(b.special_meals_allergies || '').trim();
  // the boat (legacy bkOpsRead(bk, date).boatId, a boat part's own boat, else the charter's boat)
  const bid = a.boatId || o.boat_id || r.charterBoatId || null;
  const boat = bid ? { name: names.boats[bid]?.name || bid, initials: boatInitials(names.boats[bid]?.name || bid), color: names.boats[bid]?.color || '#5b6472', pulled: !!o.boat_pulled } : null;
  const second = a.split && !a.first;
  const amount = sr ? (+(sr.amount || 0)) : (+(t?.subtotal || 0));
  const vanOn = !!(bm && bm.van && bm.van.on);
  const oth = salesOther(inp, b);
  const cls = ['t2-row', r.cxl ? 't2-cxl' : '', oth ? 't2-othsales' : '', !r.cxl && ckLost(t) ? 't2-cklost' : '', unassigned ? 't2-unassigned' : '', vanOn && vx && !r.cxl ? vx.novan : ''].filter(Boolean).join(' ');
  // row tint: a split row shares its booking's colour; with 2+ boats on the trip each row takes its boat's
  const boatOn = !!(bm && bm.on), sel = boatOn && !!bm!.sel[b.id];
  let style = '';
  const vsel = vanOn && !!bm!.van!.sel[a.key];
  if (vanOn && vx && vx.color) style = 'background:' + vx.color[0] + ';box-shadow:inset 4px 0 0 ' + vx.color[1];
  else if (vsel) style = 'background:#EEF5FC';
  else if (vanOn && bid) style = 'background:' + boat?.color + '0D;box-shadow:inset 5px 0 0 ' + boat?.color;
  else if (sel && !a.g) style = 'background:#E8F1FB;box-shadow:inset 5px 0 0 #185FA5';
  else if ((multiBoat || boatOn) && bid && !a.g) style = `background:${boat?.color}0D;box-shadow:inset 5px 0 0 ${boat?.color}`;
  else if (a.split && !a.g) { const c = tog || splitColor(bkKey); style = `background:${c}0D;box-shadow:inset 4px 0 0 ${c}`; }
  // §vue7b · Boat mode's boat cell (legacy baBoatCellHTML), and the van chips under the time (legacy _vanChipHtml)
  let bmCell: BoatCellVM | null = null;
  const vanChips: { text: string; van: boolean }[] = [];
  if (boatOn) {
    const nm = (id: string): string => names.boats[id]?.name || id;
    const sp = splitsOn(t);
    const chT = (b.trips || []).find((x) => x.service_date === date && x.booking_mode === 'charter' && x.charter_boat_id) || (b.trips || []).find((x) => x.booking_mode === 'charter' && x.charter_boat_id);
    if (a.bsplit) {
      const id = a.boatId || '', load = id ? boatLoad(inp, id) : 0, cap = id ? boatCap(inp, id) : 0;
      bmCell = { kind: 'split', id, name: id ? nm(id) : '', head: a.head, load, cap, over: cap > 0 && load > cap, first: a.first };
    } else if (chT) {
      bmCell = { kind: 'charter', sp: !!sp, chips: sp ? sp.map((x) => ({ name: nm(x.boat_id || '') || '—', n: (+(x.ad || 0)) + (+(x.chd || 0)) + (+(x.inf || 0)) + (+(x.foc || 0)) }))
        : [{ name: nm(o.boat_id || chT.charter_boat_id || '') || '—', n: 0 }] };
    } else {
      const cur = o.boat_id || '';
      const pool = (b.trips || []).filter((x) => x.service_date === date).reduce((m, x) => Math.max(m, paxSum(paxOf(x.pax))), 0);
      const ut = (b.trips || []).find((x) => x.service_date === date && x.route_id === rid && x.booking_mode !== 'charter') || null;
      bmCell = { kind: 'pick', label: cur ? nm(cur) : '+ assign', cur: !!cur, pulled: !!cur && !!o.boat_pulled, up: !!upgradeOn(ut, date), canSplit: !!sp || pool >= 2, splitOn: !!sp,
        upFrom: upgradeOn(ut, date) ? (routeOf(inp.cat, upgradeOn(ut, date)!.from)?.name || upgradeOn(ut, date)!.from) : '' };
    }
    const chip = (vid: string | null | undefined, g: number, pax: number | null): void => {
      const vn = vid ? (names.vans[vid]?.name || vid) : (g ? 'กรุ๊ป ' + g + ' · ยังไม่เลือกรถ' : '');
      if (vn) vanChips.push({ text: vn + (pax != null ? ' ·' + pax : ''), van: !!vid });
    };
    const sps = splitsOf(t), mp = mainPart(t);
    if (sps) sps.forEach((s) => chip(s.group?.van_id || null, +(s.group?.number || 0), paxSum(partPax(s))));
    else if (mp?.group?.van_id) chip(mp.group.van_id, +(mp.group.number || 0), null);
    else if (mp?.group?.number) chip(null, +mp.group.number, null);
  }
  return {
    key: a.key, bkKey, date, rid, cls, style, tog,
    voucher, b2c: isB2c, agent: ag ? { name: ag.name, color: agentColour(b.agent_id || '', ag.color), ink: agentInk(agentColour(b.agent_id || '', ag.color)) } : null, agentText: ag?.name || (b.agent_id || ''), agOther: oth && !inp.scope?.seeOther,
    tm: !r.cxl && !whoSplit && routeOf(inp.cat, r.routeId)?.pier === 'ranong',
    lead, rcLead: rcLead(b, inp.rcColors), self: selfTag(b, r.zone), more: others.length, leadOnly: !whoSplit && !others.length, first: a.first, people: others.map((p) => ({ name: String(p.name || ''), nat: String(p.nationality || '') })), nxt,
    pax: a.split ? a.bd : r.pax, splitPax: a.split,
    time, pickup, unvan: unassigned && !vanOn, room: String(b.room_number || ''), zone, zp, sendBack,
    addons, req: { moved, split: splitTxt, altPick: '', badges, allergy, note, tb: tbBadge(t) }, second,
    ck: r.cxl ? null : ckBadge(t), ckLeft: (r.cxl || a.split) ? null : ckLeft(t, r.pax), wx: wxClosed(inp, rid) ? wxCell(inp.follow?.[b.id], (id) => routeOf(inp.cat, id)?.name || id) : null, pay: payChip(b.payment_state, ag?.payType, b.payment_method, isB2c), total: amount,
    money: second ? null : moneyOf(b, date, names, (inp.pfm || []).find((x) => x.booking_id === b.id) || null, inp.bookings, (id) => routeOf(inp.cat, id)?.name || id),
    mchips: second ? [] : moneyChips(b, inp.sales || []),
    rc: inp.rc ? { done: b.reconfirm?.status === 'done', via: String(b.reconfirm?.via || ''), at: rcTime(b.reconfirm?.at) } : null,
    boat, charterRow: r.charter,
    bkId: b.id, tripId: t?.id || '', pickable: !r.cxl && !r.charter && !r.charterBoatId && !!t,
    bm: bmCell, sel, vanChips,
    vm: vanOn ? vanRowVM(inp, a, rid, vsel, vx, spOwn, fin) : null,
  };
}

/** legacy's re-confirm time (toLocaleTimeString en-GB, HH:MM) */
function rcTime(at: string | null | undefined): string {
  if (!at) return '';
  try { const d = new Date(at); return isNaN(+d) ? '' : d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); } catch { return ''; }
}

/** §vue7c · what a row needs from its zone in Van mode: its group's colours, and the red frame of a group with no van yet */
export interface RowVanCtx { color: [string, string] | null; novan: string }

/** §vue7c · Van mode's time box and group cell of a row (legacy bookingV2RenderTab2 vanMode time input, bookingV2VanCellHTML) */
function vanRowVM(inp: DayInput, a: Alloc, rid: string, sel: boolean, vx: RowVanCtx | null, spOwn: boolean, fin: string): NonNullable<RowVM['vm']> {
  const { names, board, date } = inp, r = a.r, b = r.bk, t = r.t;
  const sps = splitsOf(t), part = a.split && !a.bsplit && sps ? (sps[a.idx] || null) : null;
  let time: NonNullable<RowVM['vm']>['time'] = null;
  if (!r.ovnHold && !t?.ovn_leg && !b.pickup_self) {
    const val = spOwn ? partTime(part) : fin, fb = (spOwn ? fin : '') || r.pickupTime || '';
    time = { value: spOwn ? val : (val || fb), placeholder: fb || 'เวลา', title: spOwn ? 'เวลารับของจุดแยกรับนี้ · ไม่กระทบจุดหลัก' : 'เวลารับของโรงแรมนี้', own: spOwn, partIdx: part ? +(part.idx || 0) : 0 };
  }
  let cell: VanCellVM;
  if (isOwnZone(r.zone)) {
    // bookingV2NtRetSel: dropped elsewhere, not a self return → its return van (the route's pool, then the drop zone's)
    const d = b.drop || {};
    const dz = b.dropoff_area_id ? (names.areas[b.dropoff_area_id]?.zone || null) : null;
    const selfRet = !!d.self_return;
    const cur = (t?.operations?.van_parts || []).find((p) => (+(p.idx || 0)) === 0)?.return_van_id || '';
    cell = { kind: 'nt', ret: (d.separate && !selfRet && (!a.split || a.first)) ? { opts: retOptions(names, board, retPool(board, rid, dz), cur, '↩ รถกลับ', '↩ '), cur, title: 'มาเอง แต่ขากลับส่ง ' + (d.name || '') + ' · เลือกรถขากลับ' } : null };
  } else {
    const vid = a.vanId || '', vn = vid ? vanRef(names, board, vid).name : '';
    // legacy: the part's (or booking's) vanReturnId, which ops/34 applyGroup sets to the member's own return van, else the group's
    const cur = a.retVanId || '';
    cell = { kind: 'cell', key: a.key, sel, g: a.g, chip: a.g ? a.g + (vn ? ' · ' + vn : '') : '', chipBg: vx?.color ? vx.color[0] : '#E6F1FB', chipFg: vx?.color ? vx.color[1] : '#185FA5',
      ret: a.g ? { opts: retOptions(names, board, retPool(board, rid, r.zone), cur, '↩', '↩ '), cur, partIdx: part ? +(part.idx || 0) : -1 } : null,
      split: !a.split ? 'one' : (a.first ? 'first' : '') };
  }
  void date;
  return { time, cell };
}

export type BodyItem =
  | { kind: 'zband'; z: string; label: string; color: string; bookings: number; pax: number; charter: boolean; cbd: string; boats: { name: string; text: string }[] }
  | { kind: 'grp'; g: number; vanName: string; color: string; retName: string; plate: string; driver: string; phone: string; count: string;
      /** §vue7f · the group's server id and van (its + จุดแวะ), its stops (N), the stops' seats beside the customers (legacy's
          "(ลูกค้า X + ติดรถ Y)"), the pickup time, and the day's plate / driver pins (legacy _pin) */
      head: string; sid: string; vid: string; stopN: number; stopSeats: number; gpax: number; gtime: string; plateOv: boolean; drvOv: boolean }
  /** §vue7f · a van stop under its group (legacy _vsGrpRows, tr.t2-vsrow) */
  | { kind: 'stop'; s: StopRowVM }
  /** §vue7c · Van mode's group bar (legacy §vgBar tr.vgb) */
  | { kind: 'vgb'; vg: VanGroupVM }
  | { kind: 'unhd'; n: number; pax: number; /** Van mode: legacy's hint replaces the button */ hint?: boolean }
  | { kind: 'ownhd'; n: number; pax: number }
  | { kind: 'ovnhd'; n: number; pax: number }
  | { kind: 'sp' }
  | { kind: 'chgap' }
  | { kind: 'zgap' }
  /** Boat mode's per-boat header (legacy _boatHdrRow) · id '' = the rows on no boat */
  | { kind: 'boathd'; id: string; name: string; initials: string; color: string; n: number; pax: number; xZone: boolean; dayPax: number; cap: number; over: boolean }
  | { kind: 'row'; row: RowVM };

/** §vue7c · one van group's bar in Van mode (legacy _grpHeaderRow, vanMode): what it shows and the ids its controls write to */
export interface VanGroupVM {
  g: number; zone: string; rid: string; gk: string; sid: string; vid: string; color: string; bg: string;
  gseat: number; gpax: number; stopSeats: number; cap: number; over: boolean; capPct: number; n: number;
  vanOpts: Opt[]; ctime: string; retOpts: Opt[]; rvid: string; hasSeq: boolean; noPool: boolean;
  driver: { driver: string; phone: string; plate: string; partner: boolean } | null;
  /** §vue7f · the day's override in the driver boxes (legacy VANJOB_DRIVER date::van: the boxes' values) · the stops (N) on + จุดแวะ */
  drvDay: DriverDay; stopN: number;
  /** legacy "รถปนกัน": the distinct vans of the group's rows (one van per group on the server, so never more than one) */
  conf: string[];
  /** §vue7g · the group came with one whole-van upgrade onto this programme (legacy bkUpgVanOf): the ↩ ยกเลิก Upgrade button names where from */
  undoFrom: string;
}

/** legacy's reason line on a waiting row (pnwhy): the server's approval (over capacity / a discount), else legacy's reading of the
    stored booking (bookingV2PendReason: a closed day, a Love Kingdom hold, else over capacity) · Thai as legacy writes it (t()/tp() in the view) */
/** the approval legacy reads (ops/40 latestOf): the pending one, else the newest */
function approvalOf(b: SrvBooking) {
  const list = (b.approvals || []).filter((a) => a && a.kind === 'approval');
  for (let i = list.length - 1; i >= 0; i--) if (list[i].status === 'pending') return list[i];
  return list.length ? list[list.length - 1] : null;
}
/** §vue7n · legacy bkPendHoldsSeat's "over capacity" (approval.over / totOver from the server's approval): such a booking holds no seat */
export function pendOverCap(b: SrvBooking): boolean {
  const ap = approvalOf(b); if (!ap || !ap.over_capacity) return false;
  const days = ap.days || [], tot = ap.over_total != null ? +ap.over_total : days.reduce((n, d) => n + (+(d.over_by || 0)), 0);
  return days.length > 0 || tot > 0;
}
export function pendWhy(b: SrvBooking, cat: Catalogue): { th: string; n?: number; amt?: number } {
  const ap = approvalOf(b);
  if (ap && ap.over_capacity) {
    const days = ap.days || [], tot = ap.over_total != null ? +ap.over_total : days.reduce((n, d) => n + (+(d.over_by || 0)), 0);
    if (days.length || tot > 0) return { th: 'เกิน cap +{0} ที่', n: tot };
  }
  if (ap && +(ap.discount || 0) > 0) return { th: 'ส่วนลด', amt: +(ap.discount || 0) };
  const closed = (b.trips || []).some((t) => t.route_id && t.service_date && !routeOpen(cat, t.route_id, t.service_date));
  if (closed) return { th: 'ทริปไม่ออกวันนั้น' };
  if (/^b2c_/.test(String(b.external_id || ''))) return { th: 'B2C · ระบบพักไว้' };
  return { th: 'เกิน capacity' };
}

export interface TripVM {
  rid: string; name: string; dep: string; pier: string; color: string; notRun: boolean; wx: boolean;
  /** §vue7m · a closed day's why (legacy _notRunWhy) and its live rows (legacy _notRunLive) */
  notRunWhy: string; notRunLive: number;
  /** §vue7m · the trip's seat-lock rows, whole-boat hold rows and band chips (lockCard.ts tripLocks) · null: locks not read */
  lk: TripLocksVM | null;
  band: { ad: number; chd: number; inf: number; foc: number; booked: number; cap: number; free: number; cls: string; locked: number; seatPax: number; nBoats: number };
  pend: { rows: { key: string; bkKey: string; voucher: string; agent: string; lead: string; why: { th: string; n?: number; amt?: number }; pax: Pax4; time: string; pickup: string; zone: string;
    /** §vue7n · whether it holds its seats while it waits, and the trip's amount */ held: boolean; total: number }[]; pax: number };
  body: BodyItem[];
  empty: { boats: { name: string; cap: number }[] } | null;
  cancelled: { key: string; bkKey: string; voucher: string; agent: string; lead: string; pax: number; charge: string; reason: string }[];
  ghosts: { key: string; bkKey: string; voucher: string; agent: string; lead: string; pax: number; moved: string }[];
  /** §vue7b · Boat mode on this table, and its bulk bar (legacy boatSelStrip) while rows are ticked */
  boatMode: boolean;
  /** §vue7c · Van mode on this table (legacy vanMode: Add-on / Pay / Total / VC out, the ✓ กลุ่ม column in) */
  vanMode: boolean;
  selBar: { pax: number; n: number; options: { id: string; text: string }[] } | null;
  /** §vue7d · Re-confirm mode on this table, and its roll-up strip (legacy rcStrip): the live rows re-confirmed / all */
  rcMode: boolean; rcStrip: { done: number; tot: number } | null;
}

/** the van's chip colours (legacy vehChipPair) · GAP: legacy keeps a colour per van in the browser; one neutral pair here */
const VAN_PAL: [string, string][] = [['#E6F1FB', '#185FA5'], ['#E1F5EE', '#0F6E56'], ['#EEEDFE', '#534AB7'], ['#FAEEDA', '#854F0B'], ['#FAECE7', '#993C1D'], ['#FBEAF0', '#993556'], ['#EAF3DE', '#3B6D11']];

/** the van part an alloc row stands for (a split row's part, else the main part) */
export function partOf(a: Alloc): VanPart | null {
  const sps = splitsOf(a.r.t);
  if (a.split && !a.bsplit && sps) return sps[a.idx] || null;
  return mainPart(a.r.t);
}
/** §vue7c · one group's bar in Van mode (legacy _grpHeaderRow, vanMode branch) */
export function vanGroupVM(inp: DayInput, alist: Alloc[], g: number, z: string, rid: string, c: [string, string], vd: VanDay | null): VanGroupVM {
  const { names, board, date } = inp;
  const mem = alist.filter((a) => a.g === g);
  const gpax = mem.reduce((n, a) => n + a.head, 0);
  const vid = mem.find((a) => a.vanId)?.vanId || '';
  const sid = mem.map((a) => partOf(a)?.group?.id || '').find(Boolean) || groupsOf(vd, rid).find((x) => +x.number === g && x.zone === z)?.id || '';
  const srvG = groupsOf(vd, rid).find((x) => x.id === sid) || null;
  // the seats the group's stops take (legacy vsSeatsOfVan → ops/82: the server group's stop_seats, outbound)
  const stopSeats = vid ? +(srvG?.stop_seats || 0) : 0;
  const gseat = gpax + stopSeats;
  // a van another group of the zone runs: "รอบถัดไป" (legacy _usedG, the first such group and its booking's final pickup)
  const used: Record<string, { g: number; tm: string }> = {};
  alist.forEach((a) => { if (a.g && a.g !== g && a.vanId && !used[a.vanId]) used[a.vanId] = { g: a.g, tm: finalText(a.r.t) }; });
  const v = vid ? vanRef(names, board, vid) : null;
  const cap = v ? v.capacity : 0, over = !!cap && gseat > cap;
  const aTime = (a: Alloc): string => (a.split && !a.bsplit ? partTime(partOf(a)) : '') || finalText(a.r.t);
  const rvid = mem.filter((a) => a.vanId).map((a) => { const mp = mainPart(a.r.t); return mp ? (mp.return_van_id || mp.group?.return_van_id || '') : ''; }).find(Boolean) || '';
  const vans = [...new Set(mem.map((a) => a.vanId).filter(Boolean) as string[])];
  return {
    g, zone: z, rid, gk: date + '::' + rid + '::' + z, sid, vid, color: vid ? c[1] : '#D9534A', bg: vid ? c[0] : '#FBE9E6',
    gseat, gpax, stopSeats, cap, over, capPct: cap ? Math.min(100, Math.round(gseat * 100 / cap)) : 0, n: mem.length,
    vanOpts: vanOptions(names, board, rid, vid, gpax, used), ctime: mem.map(aTime).find(Boolean) || '',
    retOpts: retOptions(names, board, retPool(board, rid, z), rvid, 'กลับคันเดิม', 'กลับ: '), rvid,
    hasSeq: mem.some((a) => a.seq > 0), noPool: !((board?.routes || []).find((r) => r.route_id === rid)?.pool?.outbound || []).length,
    driver: v ? { driver: v.driver, phone: v.phone, plate: v.plate, partner: v.partner } : null,
    drvDay: { driver: '', phone: '', plate: '', ...((vid && inp.drivers?.[vid]) || {}) }, stopN: vid ? stopsOf(inp.stops, sid).length : 0,
    conf: vans.length > 1 ? vans.map((id) => vanRef(names, board, id).name) : [],
    undoFrom: (() => { const u = vanUpgOf(vanMembers(inp, rid, sid), rid); return u ? (routeOf(inp.cat, u.from)?.name || u.from) : ''; })(),
  };
}

/** §vue7c · one trip's part of the VANS card (legacy vanMode "Van summary strip" → _btVanParts) */
export interface VanCardTrip {
  rid: string; name: string; dep: string; color: string; n: number;
  cards: { id: string; name: string; plate: string; badge: string; badgeTitle: string; text: string; paxTxt: string; over: boolean; area: string; dot: string }[];
  un: number; self: number;
  /** the grouping row: the ticked rows of one zone, or null (legacy's hint) */
  grp: { zone: string; pax: number; n: number; existing: number[] } | null;
}
export interface VansCardVM { trips: VanCardTrip[]; nVan: number; one: boolean; anySel: boolean; grpTrips: VanCardTrip[] }
export function vanCardTrip(inp: DayInput, rows: Rows, rid: string, sel: Record<string, number>): VanCardTrip {
  const { names, board, cat } = inp;
  const grp = rows.shown.filter((r) => r.routeId === rid && !r.pending);
  const agg: Record<string, { pax: number; bk: number; grp: Record<number, number>; area: string[] }> = {};
  let un = 0, self = 0;
  const add = (vid: string, hp: number, g: number, area: string): void => {
    const x = agg[vid] = agg[vid] || { pax: 0, bk: 0, grp: {}, area: [] };
    x.pax += hp; x.bk++; if (g > 0) x.grp[g] = (x.grp[g] || 0) + hp; if (area && !x.area.includes(area)) x.area.push(area);
  };
  grp.filter((r) => !r.cxl).forEach((r) => {
    const full = paxSum(r.pax), b = r.bk;
    if (isOwnZone(r.zone)) { self += full; return; }
    const amn = b.pickup_area || (b.pickup_area_id ? names.areas[b.pickup_area_id]?.name || '' : '');
    const sps = splitsOf(r.t), mp = mainPart(r.t);
    if (sps) sps.forEach((s) => { const hp = paxSum(partPax(s)), vid = s.group?.van_id || '';
      if (vid) add(vid, hp, +(s.group?.number || 0), s.alt?.pick_area_id ? (names.areas[s.alt.pick_area_id]?.name || s.alt.pick_zone || '') : amn); else un += hp; });
    else if (mp?.group?.van_id) add(mp.group.van_id, full, +(mp.group.number || 0), amn);
    else un += full;
  });
  const cards = Object.keys(agg).map((vid) => {
    const v = vanRef(names, board, vid), g = agg[vid], cap = v.capacity;
    const gs = Object.keys(g.grp).map(Number).filter((x) => x > 0).sort((a, b) => a - b);
    const multi = gs.length >= 2, rp = multi ? gs.map((x) => g.grp[x]) : [];
    const max = multi ? Math.max(...rp) : g.pax;
    return { id: vid, name: v.name, plate: v.plate && v.plate !== '-' ? v.plate : '', dot: '',
      badge: gs.length ? (multi ? '↻ ' : '') + gs.join('+') : '', badgeTitle: multi ? 'วิ่ง ' + gs.length + ' รอบ · ' + gs.map((x, i) => 'รอบ ' + (i + 1) + ' ' + rp[i] + ' คน').join(' · ') + (cap ? ' · รถ ' + cap + ' ที่นั่ง' : '') : 'กรุ๊ป ' + gs.join(' · '),
      text: g.bk + ' booking · ', paxTxt: (multi ? rp.join('+') : String(g.pax)) + (cap ? '/' + cap : '') + ' pax', over: cap > 0 && max > cap, area: g.area.filter(Boolean).join(' · ') };
  });
  // the ticked rows of this trip (legacy _selTrip: in tick order; the first one's zone decides)
  const keys = Object.keys(sel).filter((k) => sel[k]).sort((a, b) => sel[a] - sel[b]);
  const picked: { zone: string; head: number }[] = [];
  keys.forEach((k) => {
    const p = k.split('@'), r = grp.find((x) => !x.cxl && x.bk.id === p[0]); if (!r) return;
    const sps = splitsOf(r.t);
    const head = p.length > 1 && sps && sps[+p[1]] ? paxSum(partPax(sps[+p[1]])) : paxSum(r.pax);
    picked.push({ zone: r.charter && !r.cxl ? '__CHARTER__' : r.zone, head });
  });
  let gr: VanCardTrip['grp'] = null;
  if (picked.length) {
    const sz = picked[0].zone, inZ = picked.filter((x) => x.zone === sz);
    const ex = new Set<number>();
    grp.filter((r) => (r.charter && !r.cxl ? '__CHARTER__' : r.zone) === sz).forEach((r) => {
      const sps = splitsOf(r.t); if (sps) sps.forEach((s) => ex.add(+(s.group?.number || 0))); else ex.add(+(mainPart(r.t)?.group?.number || 0));
    });
    gr = { zone: sz, pax: inZ.reduce((n, x) => n + x.head, 0), n: inZ.length, existing: [...ex].filter((g) => g > 0).sort((a, b) => a - b) };
  }
  const route = routeOf(cat, rid), fam = familyOf(cat, inp.srv, rid);
  return { rid, name: route?.name || rid, dep: depOf(cat, rid), color: fam?.color || '#8b909c', n: cards.length, cards, un, self, grp: gr };
}
/** legacy §btVanCard: the trips' parts as one card on the header */
export function vansCard(inp: DayInput, rows: Rows, ids: string[], sel: Record<string, number>): VansCardVM {
  const trips = ids.filter((rid) => rows.shown.some((r) => r.routeId === rid && !r.pending)).map((rid) => vanCardTrip(inp, rows, rid, sel));
  const withSel = trips.filter((t) => t.grp);
  return { trips, nVan: trips.reduce((n, t) => n + t.n, 0), one: trips.length === 1, anySel: withSel.length > 0, grpTrips: withSel.length ? withSel : trips.slice(0, 1) };
}

/* ── §vue7c · what the van writes send, read from the rows on screen ── */

const zoneKey = (r: DayRow): string => (r.charter && !r.cxl ? '__CHARTER__' : r.zone);
const tickOrder = (sel: Record<string, number>): string[] => Object.keys(sel).filter((k) => sel[k]).sort((a, b) => sel[a] - sel[b]);
/** legacy bookingV2VanGroupSelected: the ticked rows as members {trip_id, idx} in tick order, all on the route and zone · the self-arrive
    bookings among them for legacy's question · a string = legacy's refusal (a row of another zone or route, a split part gone) */
export function tickedPlan(inp: DayInput, rid: string, zone: string, sel: Record<string, number>): { members: { trip_id: string; idx: number }[]; selfLines: string[] } | string {
  const all = filteredRows(inp).all, members: { trip_id: string; idx: number }[] = [], selfLines: string[] = [], seen = new Set<string>();
  for (const k of tickOrder(sel)) {
    const p = k.split('@');
    const r = all.find((x) => x.bk.id === p[0] && x.routeId === rid && zoneKey(x) === zone && !!x.t);
    if (!r) return 'Tick rows of one zone and one route, then group them';
    let idx = 0;
    if (p.length > 1) { const sp = (splitsOf(r.t) || [])[+p[1]]; if (!sp) return 'This split part no longer exists · reload the day'; idx = +(sp.idx || 0); }
    members.push({ trip_id: r.t!.id, idx });
    if (r.bk.pickup_self && !seen.has(r.bk.id)) { seen.add(r.bk.id); selfLines.push('• ' + (r.bk.lead_pax || '-') + ' (' + (r.bk.voucher_ref || r.bk.external_id || r.bk.id) + ')' + (String(r.bk.hotel_name || '').trim() ? ' · ' + String(r.bk.hotel_name).trim() : '')); }
  }
  return { members, selfLines };
}
/** legacy bookingV2VanGroupSave: per group (by its server id), the ticked rows in tick order and the group's members as the server lists them */
export function savePlan(inp: DayInput, sel: Record<string, number>, vd: VanDay | null): { sid: string; ticked: { trip_id: string; idx: number }[]; current: { trip_id: string; idx: number }[] }[] | string {
  const by: Record<string, { rid: string; n: number; ticked: { trip_id: string; idx: number }[] }> = {};
  for (const k of tickOrder(sel)) {
    const p = k.split('@'), b = inp.bookings.find((x) => x.id === p[0]); if (!b) continue;
    const t = (b.trips || []).find((x) => x && x.service_date === inp.date) || null;
    let num = +(mainPart(t)?.group?.number || 0), idx = 0;
    if (p.length > 1) { const sp = (splitsOf(t) || [])[+p[1]]; if (!sp) return 'This split part no longer exists · reload the day'; num = +(sp.group?.number || 0); idx = +(sp.idx || 0); }
    if (!num || !t) return 'Pick the rows of a van group that is saved to operation-backend';
    const key = t.route_id + '|' + num;
    (by[key] = by[key] || { rid: t.route_id, n: num, ticked: [] }).ticked.push({ trip_id: t.id, idx });
  }
  return Object.keys(by).map((key) => {
    const x = by[key], g = groupsOf(vd, x.rid).find((y) => +y.number === x.n);
    return { sid: g?.id || '', ticked: x.ticked, current: (g?.members || []).map((m) => ({ trip_id: m.trip_id, idx: +m.idx })) };
  });
}
/** legacy bookingV2VanClearRoute's count: the route's seat bookings that have a van */
export function vannedCount(inp: DayInput, rid: string): number {
  return filteredRows(inp).all.filter((r) => r.routeId === rid && !r.cxl && !r.charter && !!mainPart(r.t)?.group?.van_id).length;
}
/** the group numbers of a zone in the order drawn (legacy bookingV2GrpMove reads them off the screen) */
export function drawnGroups(trip: TripVM, zone: string): number[] {
  return trip.body.filter((x) => x.kind === 'vgb' && x.vg.zone === zone).map((x) => (x as Extract<BodyItem, { kind: 'vgb' }>).vg.g);
}

export function tripVM(inp: DayInput, rows: Rows, rid: string, bm: BoatMode | null = null): TripVM {
  const vanOn = !!(bm && bm.van && bm.van.on), vd = bm?.van?.vd || null;
  const boatOn = !!(bm && bm.on) && !vanOn;
  const { cat, date, names } = inp;
  const route = routeOf(cat, rid);
  const fam = familyOf(cat, inp.srv, rid);
  const grp = rows.shown.filter((r) => r.routeId === rid && !r.pending);
  const pend = rows.shown.filter((r) => r.routeId === rid && r.pending);
  const s = seatsOf(availOf(inp, rid));
  const live = grp.filter((r) => !r.cxl);
  const seat = live.filter((r) => !r.charter), chtr = live.filter((r) => r.charter);
  const sumK = (L: DayRow[], k: PaxKey): number => L.reduce((n, r) => n + r.pax[k], 0);
  const seatPax = seat.reduce((n, r) => n + paxSum(r.pax), 0);
  const nBoats = (availOf(inp, rid)?.deployments || []).filter((d) => !d.chartered).length;
  // zones · a charter has its own band, first (legacy '__CHARTER__')
  const zg: Record<string, DayRow[]> = {};
  grp.forEach((r) => { const zk = (r.charter && !r.cxl) ? '__CHARTER__' : r.zone; (zg[zk] = zg[zk] || []).push(r); });
  const zord = (z: string): number => (z === '__CHARTER__' ? -100 : zoneOrder(z));
  const zones = Object.keys(zg).sort((a, b) => zord(a) - zord(b));
  // §splitOwn · a split part that comes by itself moves to the Own transportation zone
  const ownZ = zones.find((z) => isOwnZone(z)) || 'NoTransfer';
  const ownMoved = boatOn ? [] : grp.filter((r) => {
    if (r.cxl || r.charter || isOwnZone(r.zone)) return false;
    const o = r.t?.operations || {};
    if (Array.isArray(o.boat_splits) && o.boat_splits.length > 1) return false;
    const sp = splitsOf(r.t); if (!sp || sp.length < 2) return false;
    return sp.some((p) => partIsSelf(p, names));
  });
  if (ownMoved.length && !zones.includes(ownZ)) { zones.push(ownZ); zones.sort((a, b) => zord(a) - zord(b)); }
  const boatIds = [...new Set(live.map((r) => r.t?.operations?.boat_id).filter(Boolean))];
  const multiBoat = boatIds.length >= 2;
  const body: BodyItem[] = [];
  const cmp = rowCmp(inp);
  zones.forEach((z) => {
    const list = (zg[z] || []).filter((r) => !r.cxl);
    if (cmp) list.sort(cmp);
    const inRows = z === ownZ ? ownMoved : [];
    if (!list.length && !inRows.length) return;
    const spOwnPax = (r: DayRow): number => (splitsOf(r.t) || []).filter((p) => partIsSelf(p, names)).reduce((n, p) => n + paxSum(partPax(p)), 0);
    const zpax = list.reduce((n, r) => n + paxSum(r.pax) - (ownMoved.includes(r) ? spOwnPax(r) : 0), 0) + inRows.reduce((n, r) => n + spOwnPax(r), 0);
    let alist: Alloc[] = [];
    list.forEach((r) => allocsOf(r, boatOn).forEach((a) => alist.push(a)));
    if (ownMoved.length) {
      alist = alist.filter((a) => !(ownMoved.includes(a.r) && a.split && !a.bsplit && partIsSelf((splitsOf(a.r.t) || [])[a.idx] || null, names)));
      inRows.forEach((r) => allocsOf(r).forEach((a) => { if (a.split && !a.bsplit && partIsSelf((splitsOf(r.t) || [])[a.idx] || null, names)) alist.push(a); }));
    }
    const grouped = vanOn || alist.some((a) => a.g > 0);
    const rowTime = (r: DayRow): string => String(finalText(r.t) || r.pickupTime || '').trim();
    // legacy bookingV2GrpOrderGet (ops/34: the groups' display_order, GET /operations/van-groups/day): the dragged groups first, the rest by number
    // GAP: the order is only known once Van mode has read the day's groups (legacy likewise holds it from its own van-groups read)
    const gOrd = dragOrder(vd, rid, z);
    const gKey = (g: number): number => { if (!(g > 0)) return -1; const i = gOrd.indexOf(g); return i >= 0 ? i : 1e6 + g; };
    // §vue7b · Boat mode: rows clustered by their boat, the rows on no boat first, then the boats in the catalogue's order, then pickup time
    const boatOf = (a: Alloc): string => a.boatId || a.r.t?.operations?.boat_id || '';
    if (boatOn) {
      const order = Object.keys(names.boats);
      const idx = (id: string): number => { if (!id) return -1; const i = order.indexOf(id); return i < 0 ? 999 : i; };
      alist.sort((x, y) => {
        const bx = boatOf(x), by = boatOf(y), ua = bx ? 0 : -1, ub = by ? 0 : -1;
        if (ua !== ub) return ua - ub;
        const ka = idx(bx), kb = idx(by); if (ka !== kb) return ka - kb;
        const ta = rowTime(x.r) || '~~', tb = rowTime(y.r) || '~~'; return ta < tb ? -1 : ta > tb ? 1 : 0;
      });
    } else if (grouped) {
      alist.sort((x, y) => {
        const ka = (x.ovnBack && !x.g) ? 5e6 : gKey(x.g), kb = (y.ovnBack && !y.g) ? 5e6 : gKey(y.g);
        if (ka !== kb) return ka - kb;
        // legacy bug kept for parity: ka > 0 skips the pickup order of the group dragged to the top (its key is 0)
        if (ka > 0) { const sa = x.seq || 0, sb = y.seq || 0; if (sa || sb) { const da = sa || 9999, db = sb || 9999; if (da !== db) return da - db; } }
        // the tiebreak: the Agency / Zone sort when one is on, else the pickup time
        if (cmp) { const c = cmp(x.r, y.r); if (c) return c; }
        const ta = rowTime(x.r) || '~~', tb = rowTime(y.r) || '~~'; return ta < tb ? -1 : ta > tb ? 1 : 0;
      });
    } else {
      const ob = alist.filter((a) => a.ovnBack);
      if (ob.length && ob.length < alist.length) alist = alist.filter((a) => !a.ovnBack).concat(ob);
    }
    // the band
    if (z === '__CHARTER__') {
      const cbd = [['AD', sumK(chtr, 'ad')], ['CHD', sumK(chtr, 'chd')], ['INF', sumK(chtr, 'inf')], ['FOC', sumK(chtr, 'foc')]].filter((x) => x[1]).map((x) => x[0] + ' ' + x[1]).join(' · ');
      const boats = list.map((r) => {
        const bid = r.charterBoatId || r.t?.operations?.boat_id || '';
        const bo = bid ? names.boats[bid] : null;
        const cap = (srvRoute(inp, rid)?.boats || []).find((x) => x.boat_id === bid)?.capacity || 0;
        const px = paxSum(r.pax);
        return { name: bo?.name || bid || 'ยังไม่ระบุเรือ', text: cap ? px + '/' + cap : px + ' pax' };
      });
      body.push({ kind: 'zband', z, label: 'CHARTER', color: '', bookings: list.length, pax: zpax, charter: true, cbd, boats });
    } else {
      body.push({ kind: 'zband', z, label: zoneLabel(z), color: zoneColor(z), bookings: list.length + inRows.length, pax: zpax, charter: false, cbd: '', boats: [] });
    }
    // the rows, with legacy's van-group headers
    const gcolor: Record<number, [string, string]> = {};
    if (grouped) [...new Set(alist.map((a) => a.g).filter((g) => g > 0))].forEach((g, i) => { gcolor[g] = VAN_PAL[i % VAN_PAL.length]; });
    const unN = alist.filter((a) => !a.g && !a.own && !a.ovnBack), ownN = alist.filter((a) => !a.g && a.own);
    let pg: number | null = null, inUn = false, inOb = false;
    // §vue7c · Van mode: a group's colours on its rows, and the red frame of a group with no van yet (legacy _grpVan / _novanLast)
    const hasG = alist.some((a) => a.g > 0);
    const grpVan: Record<number, boolean> = {}, novanLast: Record<number, string> = {};
    alist.forEach((a) => { if (a.g > 0 && a.vanId) grpVan[a.g] = true; });
    alist.forEach((a) => { if (a.g > 0 && !grpVan[a.g]) novanLast[a.g] = a.key; });
    const vxOf = (a: Alloc): RowVanCtx | null => (vanOn ? { color: a.g ? (gcolor[a.g] || null) : null,
      novan: a.g > 0 && !grpVan[a.g] ? 't2-novan' + (novanLast[a.g] === a.key ? ' t2-novan-last' : '') : '' } : null);
    const rowsOf = (L: Alloc[]): void => {
      // §vue7k · legacy §unBlock _unLast: the last row of the "not in a van" block (its rounded bottom, Compact / Layer card edges)
      let unLast: Alloc | null = null;
      L.forEach((a) => { if (grouped && !a.g && !a.ovnBack) unLast = a; });
      L.forEach((a) => {
        if (a.ovnBack && !inOb) {
          if (inUn) { body.push({ kind: 'sp' }); inUn = false; }
          const ob = alist.filter((x) => x.ovnBack && !x.g);
          body.push({ kind: 'sp' }); body.push({ kind: 'ovnhd', n: L.filter((x) => x.ovnBack).length, pax: ob.reduce((n, x) => n + x.head, 0) });
          inOb = true; pg = a.g;
          body.push({ kind: 'row', row: rowVM(inp, a, rid, false, multiBoat, bm, vxOf(a)) }); return;
        }
        if (inOb) { body.push({ kind: 'row', row: rowVM(inp, a, rid, false, multiBoat, bm, vxOf(a)) }); return; }
        if (grouped && a.g !== pg) {
          if (inUn) { body.push({ kind: 'sp' }); inUn = false; }
          if (a.g > 0 && vanOn) {
            const vg = vanGroupVM(inp, alist, a.g, z, rid, gcolor[a.g] || ['#EEEDF0', '#555'], vd);
            body.push({ kind: 'vgb', vg });
            if (vg.vid) stopsOf(inp.stops, vg.sid).forEach((st) => body.push({ kind: 'stop', s: stopRowVM(st, names) }));
          } else if (a.g > 0) {
            const mem = alist.filter((x) => x.g === a.g);
            const vid = mem.find((x) => x.vanId)?.vanId || '';
            const ret = mem.map((x) => x.retVanId).find((rv) => rv && rv !== vid) || '';
            const v = vid ? names.vans[vid] : null;
            const gpax = mem.reduce((n, x) => n + x.head, 0);
            // §vue7f · the group's server id (its members' van part), its stops and the seats they take on the way out (legacy vsSeatsOfVan)
            const sid = mem.map((x) => partOf(x)?.group?.id || '').find(Boolean) || '';
            const gst = vid ? stopsOf(inp.stops, sid) : [], vsSeat = stopSeatsOut(gst), gseat = gpax + vsSeat;
            const rd = driverInfo({ driver: String(v?.driver || ''), phone: String(v?.phone || ''), plate: String(v?.plate || '') }, vid ? inp.drivers?.[vid] : null);
            const selfN = mem.filter((x) => x.r.bk.pickup_self), sP = selfN.reduce((n, x) => n + x.head, 0);
            const rN = selfN.filter((x) => x.r.bk.drop?.self_return || !x.r.bk.drop?.separate).length, rP = selfN.filter((x) => x.r.bk.drop?.self_return || !x.r.bk.drop?.separate).reduce((n, x) => n + x.head, 0);
            // legacy _aTime: a split part's own pickup time, else the booking's final pickup (the same reading as Van mode's bar)
            const gtime = mem.map((x) => (x.split && !x.bsplit ? partTime(partOf(x)) : '') || finalText(x.r.t)).find(Boolean) || '';
            const head = selfN.length ? `ขาไป ${mem.length - selfN.length} ราย ${gseat - sP} pax · ขากลับ ${mem.length - rN} ราย ${gseat - rP} pax` : `${mem.length} ราย · ${gseat} pax`;
            body.push({ kind: 'grp', g: a.g, vanName: vid ? (v?.name || vid) : '', color: (gcolor[a.g] || ['#EEEDF0', '#555'])[1], retName: ret ? (names.vans[ret]?.name || ret) : '',
              plate: vid ? rd.plate : '', driver: vid ? rd.driver : '', phone: vid ? rd.phone : '', count: head + (gtime ? ' · ' + gtime : ''), head,
              sid, vid, stopN: gst.length, stopSeats: vsSeat, gpax, gtime, plateOv: rd.plateOverride, drvOv: rd.override && !rd.plateOverride });
            // §vue7f · the group's stops right under its header (legacy _grpHeaderRow(g) + _vsGrpRows(g))
            gst.forEach((st) => body.push({ kind: 'stop', s: stopRowVM(st, names) }));
          } else {
            // legacy _unassignedHdr: the red block's head, else the self-arrive head; either way the block is open (_inUn), so a spacer closes it
            if (unN.length) { body.push({ kind: 'sp' }); body.push({ kind: 'unhd', n: unN.length, pax: unN.reduce((n, x) => n + x.head, 0), hint: vanOn }); }
            else if (ownN.length) body.push({ kind: 'ownhd', n: ownN.length, pax: ownN.reduce((n, x) => n + x.head, 0) });
            inUn = true;
          }
          pg = a.g;
        }
        const row = rowVM(inp, a, rid, hasG && !a.g && !a.own, multiBoat, bm, vxOf(a));
        if (a === unLast && inUn && row.cls.split(' ').includes('t2-unassigned')) row.cls = row.cls.replace('t2-unassigned', 't2-unassigned t2-un-last');
        body.push({ kind: 'row', row });
      });
    };
    if (boatOn) {
      let pb: string | null = null;
      alist.forEach((a) => {
        const id = boatOf(a);
        if (id !== pb) {
          const mem = alist.filter((x) => boatOf(x) === id), bpax = mem.reduce((n, x) => n + x.head, 0);
          const nm = id ? (names.boats[id]?.name || id) : '', cap = id ? boatCap(inp, id) : 0, day = id ? boatLoad(inp, id) : bpax;
          body.push({ kind: 'boathd', id, name: nm, initials: boatInitials(nm), color: names.boats[id]?.color || '#5b6472', n: mem.length, pax: bpax, xZone: day !== bpax, dayPax: day, cap, over: !!cap && day > cap });
          pb = id;
        }
        body.push({ kind: 'row', row: rowVM(inp, a, rid, grouped && !a.g && !a.own, multiBoat, bm) });
      });
    } else if (z === '__CHARTER__' && new Set(alist.map((a) => a.r.bk.id)).size > 1) {
      const ord: string[] = [], by: Record<string, Alloc[]> = {};
      alist.forEach((a) => { const k = a.r.bk.id; if (!by[k]) { by[k] = []; ord.push(k); } by[k].push(a); });
      ord.forEach((k, i) => { if (i) body.push({ kind: 'chgap' }); rowsOf(by[k]); });
    } else rowsOf(alist);
    if (inUn) body.push({ kind: 'sp' });
    if (z === '__CHARTER__') body.push({ kind: 'zgap' });
  });
  const agentName = (b: SrvBooking): string => (b.agent_id ? (names.agents[b.agent_id]?.name || b.agent_id) : '');
  const pendRows = pend.map((r) => ({ key: r.bk.id, bkKey: r.bk.external_id || r.bk.id, voucher: r.bk.voucher_ref || r.bk.code || r.bk.external_id || r.bk.id, agent: agentName(r.bk), lead: r.bk.lead_pax || '—',
    why: pendWhy(r.bk, cat), pax: r.pax, time: r.pickupTime, pickup: r.bk.hotel_name || '', zone: r.zone ? zoneLabel(r.zone) : '',
    // §vue7n · legacy's hold / total cells: bkPendHoldsSeat (over capacity = no seat held) and the trip's amount as the server's by-trip row has it
    held: !pendOverCap(r.bk), total: +(r.t?.subtotal || r.bk.total || 0) }));
  const cancelled = grp.filter((r) => r.cxl).map((r) => {
    const cc = r.bk.cancellation;
    const charge = cc ? (cc.charge_type === 'full' ? 'Full charge ฿' + Math.round(cc.charge_amount || 0).toLocaleString('en-US')
      : cc.charge_type === 'partial' ? 'Charge ฿' + Math.round(cc.charge_amount || 0).toLocaleString('en-US') : 'No charge') : '—';
    return { key: r.bk.id, bkKey: r.bk.external_id || r.bk.id, voucher: r.bk.voucher_ref || r.bk.code || r.bk.id, agent: agentName(r.bk), lead: r.bk.lead_pax || '—', pax: paxSum(r.pax), charge, reason: r.bk.cancellation_reason || cc?.note || '' };
  });
  const ghosts = inp.ghosts.filter((b) => (b.trips || []).some((t) => t.route_id === rid)).map((b) => {
    const last = (b.reschedules || [])[(b.reschedules || []).length - 1] || b.reschedule || {};
    const nd = last.to_date || '';
    const mt = (b.trips || []).find((t) => t.route_id === rid && t.service_date === nd) || (b.trips || []).find((t) => t.route_id === rid);
    const lbl = nd ? new Date(nd + 'T00:00:00Z').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }) : '';
    return { key: b.id, bkKey: b.external_id || b.id, voucher: b.voucher_ref || b.code || b.id, agent: agentName(b), lead: b.lead_pax || '—', pax: paxSum(paxOf(mt?.pax)),
      moved: '⏱ Moved → ' + lbl + (last.reason ? ' · ' + last.reason : '') };
  });
  const selRows = boatOn ? grp.filter((r) => !r.cxl && bm!.sel[r.bk.id]) : [];
  const selBar = selRows.length ? { pax: selRows.reduce((n, r) => n + paxSum(r.pax), 0), n: selRows.length, options: selOptions(inp, rid) } : null;
  const lk = inp.locks ? tripLocks(inp.locks, rid, date, availOf(inp, rid), inp.now ?? Date.now(), tr, tp, (l) => salesLockOk(inp, l)) : null;
  const notRun = !routeOpen(cat, rid, date);
  const emptyTrip = grp.length === 0 && pend.length === 0 && !(lk && (lk.rows.length || lk.holds.length))
    ?{ boats: (availOf(inp, rid)?.deployments || []).map((d) => ({ name: names.boats[d.boat_id]?.name || d.boat_id, cap: +d.capacity || 0 })) }
    : null;
  return {
    rid, name: route?.name || rid, dep: depOf(cat, rid), pier: pierLabel(route?.pier), color: fam?.color || '#8b909c',
    notRun, wx: wxClosed(inp, rid), notRunWhy: notRun ? notRunWhy(cat, rid, date) : '', notRunLive: live.length, lk,
    band: { ad: sumK(seat, 'ad'), chd: sumK(seat, 'chd'), inf: sumK(seat, 'inf'), foc: sumK(seat, 'foc'), booked: s.booked, cap: s.cap, free: s.free, cls: freeCls(s.free, s.cap), locked: s.locked, seatPax, nBoats },
    pend: { rows: pendRows, pax: pend.reduce((n, r) => n + paxSum(r.pax), 0) },
    body, empty: emptyTrip, cancelled, ghosts, boatMode: boatOn, vanMode: vanOn, selBar,
    rcMode: !!inp.rc, rcStrip: inp.rc ? { done: live.filter((r) => r.bk.reconfirm?.status === 'done').length, tot: live.length } : null,
  };
}

export interface DayVM {
  date: string; parts: { dnum: string; weekday: string; monthYear: string }; isToday: boolean; brand: string; bandColor: string;
  prog: ProgVM; boats: BoatCardVM; notice: NoticeVM; trips: TripVM[]; hits: number;
  /** the seats the day's locks still hold on the trips shown (the server's locked_pax) */
  locked: number;
  /** §vue7c · Van mode's VANS card (replaces the Seat Lock and Notice cards, as legacy's) */
  vans: VansCardVM | null;
}
/** the whole tab · null until the by-trip answer is in (legacy draws nothing for the day meanwhile either: "กำลังโหลด…") */
export function dayVM(inp: DayInput, bm: BoatMode | null = null): DayVM {
  const rows = filteredRows(inp);
  const ids = tripIds(inp, rows);
  const prog = programmes(inp, rows);
  const selFam = inp.filter.route ? familyOf(inp.cat, inp.srv, inp.filter.route) : (inp.filter.family ? (inp.cat.families.find((f) => f.id === inp.filter.family) || null) : null);
  return {
    date: inp.date, parts: dayParts(inp.date), isToday: inp.date === inp.today, brand: selFam ? selFam.name : 'LOVE ANDAMAN', bandColor: selFam?.color || '',
    prog, boats: boatCard(inp, rows, ids), notice: notice(inp), trips: ids.map((rid) => tripVM(inp, rows, rid, bm)),
    hits: rows.shown.filter((r) => !r.cxl).length,
    locked: ids.reduce((n, rid) => n + (+(availOf(inp, rid)?.locked_pax || 0)), 0),
    vans: bm?.van?.on ? vansCard(inp, rows, ids, bm.van.sel) : null,
  };
}

/** heads → legacy's A/C/I/F mini-figures (bt-bd: zero types left out) */
export function bdParts(o: Bd | null | undefined): { k: string; n: number; l: string }[] {
  if (!o) return [];
  return ([['ad', 'A'], ['chd', 'C'], ['inf', 'I'], ['foc', 'F']] as const).filter((x) => (+o[x[0]] || 0) > 0).map((x) => ({ k: x[0], n: +o[x[0]], l: x[1] }));
}
export type { Heads };
