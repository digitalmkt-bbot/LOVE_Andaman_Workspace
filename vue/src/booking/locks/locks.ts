/* Booking › Seat Locks (legacy bookingV2RenderLocks on operation-backend), as data (its writes: lockActions.ts).

   GET /v1/seat-locks lists every lock row the server keeps (day locks, each departure of a bulk lock, sub-groups, whole-boat
   holds) with its numbers worked out (remaining_pax, pending_pax, held_pax, holding, allocated_pax, drawn_pax, used_pax,
   sub_group_room, release_at, overdue, boat_capacity); GET /v1/seat-lock-groups lists the bulk locks (departures,
   departures_past). buildLocks() turns them into legacy's lock shape exactly as ops/30-ops-locks.js build() does
   (one entry per day lock / bulk lock / sub-group / hold, the server's numbers kept per date in `srv`), and every figure
   below answers from those numbers, as the ops/30 + ops/81 wrappers of legacy's helpers do. Legacy's own arithmetic runs
   only where the server sent no answer for that lock and date (noted at each helper). */

// ── the server's shapes (operation-backend src/domain/seat-locks.ts SeatLock / SeatLockGroup) ──
export interface SrvLock {
  id: string; version?: number; route_id: string; service_date: string;
  pax: number; pending_pax?: number; released_pax?: number;
  holder_type?: string | null; agent_id?: string | null; holder_name?: string | null;
  status: string; state?: string; expiry?: string | null; /** §lkExpTime · the release time on the expiry day (Thai time) */ expiry_time?: string | null; reason?: string | null;
  group_id?: string | null; parent_id?: string | null; sub_name?: string | null;
  boat_id?: string | null; boat_deal?: string | null; converted_booking_id?: string | null;
  created_at?: string;
  drawn_pax?: number; used_pax?: number | null; remaining_pax?: number; held_pax?: number | null;
  allocated_pax?: number; sub_group_room?: number; holding?: boolean;
  release_at?: string | null; overdue?: boolean; boat_capacity?: number | null;
  /** §vue7m · with include=log: the lock's events (a draw names its booking and trip day) */
  log?: SrvLogLine[];
}
export interface SrvLogLine { day?: string; at?: string; type: string; qty?: number; by?: string; note?: string; trip_date?: string | null; booking_id?: string | null; imported?: boolean }
/** ops/30 logLine (what By trip reads of it) */
export interface LogLine { type: string; qty: number; bookingId: string; tripDate: string }
const logLine = (e: SrvLogLine): LogLine => ({ type: e.type, qty: +(e.qty ?? 0) || 0, bookingId: e.booking_id || '', tripDate: e.trip_date || '' });
export interface SrvGroup {
  id: string; version?: number; route_id: string; holder_type?: string | null; agent_id?: string | null; holder_name?: string | null;
  date_from: string; date_to: string; weekdays?: number[]; pax: number;
  release_days_before?: number | null; release_time?: string | null; reason?: string | null; created_at?: string;
  departures?: number; departures_past?: number; state?: string; used_pax?: number | null;
}
/** GET /v1/seat-locks/sweep (legacy §lkSweep, the "seats held for nothing" bar) */
export interface SrvSweep { n_bad?: number; n_over?: number; seats?: number; seats_over?: number }
/** one route-day of GET /v1/availability */
export interface AvailRow { route_id: string; service_date: string; available_seats?: number | null; deployed_capacity?: number | null; unlimited?: boolean }

// ── legacy's lock shape (SB_SEAT_LOCKS as ops/30 builds it) ──
type ByDate<T> = Record<string, T>;
export interface Srv {
  rem: ByDate<number>; pend: ByDate<number>; room: ByDate<number>; relAt: ByDate<string>; overdue: ByDate<boolean>;
  held: ByDate<number | null>; holding: ByDate<boolean | undefined>; alloc: ByDate<number>; drawn: ByDate<number>; cap: ByDate<number>;
}
export interface Lock {
  id: string; scope: 'day' | 'bulk' | 'boat'; routeId: string; date: string;
  dateFrom: string; dateTo: string; dow: number[]; releaseDaysBefore: number | null; releaseTime: string;
  holderType: string; holderId: string | null; holderName: string;
  reason: string; expiry: string; /** §lkExpTime (main 8f51ea2b) · the release time on the expiry day, '' = end of day */ expiryTime: string; qty: number; used: number; releasedPax: number; usedBy: ByDate<number>; pendQty: number; pendBy: ByDate<number>;
  releasedDates: string[]; status: string; parentId: string | null; subName: string; boatId: string | null;
  isGroup: boolean; departures: number | null; departuresPast: number;
  /** the dates the server has a row for (a bulk lock: its departures) */
  days: string[];
  srv: Srv;
  /** §vue4c · the write's target (ops/30 opsIds / opsVers / opsVersion): the server lock id of each day, its version, and the
      version of the lock itself (a bulk lock: the group's) */
  ids: ByDate<string>; vers: ByDate<number | undefined>; version: number | undefined;
  /** §vue7m · the lock's log as read with include=log (a bulk lock / sub-group: its departures' lines, ops/30 K4) */
  log: LogLine[];
}

/** §lkExpTime · legacy bookingV2LockExpTxt: "2026-12-02 18:00", the date alone when no time (released at the end of the day) */
export const expTxt = (l: { expiry?: string; expiryTime?: string } | null | undefined): string => (!l || !l.expiry ? '' : l.expiry + (l.expiryTime ? ' ' + l.expiryTime : ''));
function emptySrv(): Srv { return { rem: {}, pend: {}, room: {}, relAt: {}, overdue: {}, held: {}, holding: {}, alloc: {}, drawn: {}, cap: {} }; }
function common(r: SrvLock | SrvGroup, id: string): Lock {
  return {
    id, scope: 'day', routeId: r.route_id, date: '', dateFrom: '', dateTo: '', dow: [], releaseDaysBefore: null, releaseTime: '',
    holderType: r.holder_type || (r.agent_id ? 'agent' : 'office'), holderId: r.agent_id || null, holderName: r.holder_name || '',
    reason: r.reason || '', expiry: ('expiry' in r && r.expiry) || '', expiryTime: ('expiry_time' in r && r.expiry_time) || '', qty: 0, used: 0, releasedPax: +(('released_pax' in r && r.released_pax) || 0) || 0, usedBy: {}, pendQty: 0, pendBy: {},
    releasedDates: [], status: 'active', parentId: null, subName: '', boatId: null, isGroup: false, departures: null, departuresPast: 0,
    days: [], srv: emptySrv(), ids: {}, vers: {}, version: r.version,
    log: 'log' in r && Array.isArray(r.log) ? r.log.map(logLine) : [],
  };
}
/* the server's numbers for one row, kept by date (ops/30 srvOf) */
function srvOf(o: Lock, d: string, r: SrvLock): void {
  const s = o.srv;
  s.rem[d] = +(r.remaining_pax ?? 0) || 0; s.pend[d] = +(r.pending_pax ?? 0) || 0; s.room[d] = +(r.sub_group_room ?? 0) || 0;
  s.held[d] = r.held_pax == null ? null : +r.held_pax;
  s.holding[d] = r.holding === undefined ? undefined : !!r.holding;
  s.alloc[d] = +(r.allocated_pax ?? 0) || 0; s.drawn[d] = +(r.drawn_pax ?? 0) || 0;
  if (r.boat_capacity != null) s.cap[d] = +r.boat_capacity;
  if (r.release_at) s.relAt[d] = r.release_at;
  s.overdue[d] = !!r.overdue;
  if (!o.days.includes(d)) o.days.push(d);
  o.ids[d] = r.id; o.vers[d] = r.version;
}
const legacyStatus = (state: string) => state;
/* legacy's `used` counter is the server's used_pax (drawn + the drift legacy's counter left, §lkSweep) */
const usedOf = (r: SrvLock) => (r.used_pax != null ? +r.used_pax || 0 : +(r.drawn_pax ?? 0) || 0);
function one(r: SrvLock): Lock {
  const d = r.service_date, o = common(r, r.id), drawn = usedOf(r);
  o.scope = 'day'; o.date = d; o.qty = (+r.pax || 0) - (+(r.released_pax ?? 0) || 0);
  o.used = drawn; if (drawn) o.usedBy[d] = drawn;
  o.pendQty = +(r.pending_pax ?? 0) || 0;
  o.status = legacyStatus(r.state || r.status);
  srvOf(o, d, r);
  return o;
}
const byKey = <T>(a: T[], k: keyof T) => a.slice().sort((x, y) => String(x[k] ?? '').localeCompare(String(y[k] ?? '')));

/** the server's lists in legacy's lock shape · ops/30-ops-locks.js build() */
export function buildLocks(rows: SrvLock[], groups: SrvGroup[]): Lock[] {
  const depsOf: Record<string, SrvLock[]> = {}, subsOf: Record<string, SrvLock[]> = {}, out: Lock[] = [];
  rows.forEach((r) => {
    if (r.parent_id) (subsOf[r.parent_id] = subsOf[r.parent_id] || []).push(r);
    else if (r.group_id) (depsOf[r.group_id] = depsOf[r.group_id] || []).push(r);
  });
  rows.forEach((r) => {
    if (r.group_id || r.parent_id) return;
    if (r.boat_id) {
      const h = one(r); h.scope = 'boat'; h.boatId = r.boat_id; h.qty = +r.pax || 0;
      h.subName = r.boat_deal || 'fixed';
      h.status = r.status === 'released' ? 'released' : r.status === 'converted' ? 'converted' : 'active';
      out.push(h); return;
    }
    const L = one(r); out.push(L);
    byKey(subsOf[r.id] || [], 'created_at').forEach((c) => {
      const k = one(c); k.parentId = L.id; k.subName = c.sub_name || ''; k.holderType = L.holderType; k.holderId = L.holderId;
      k.expiry = L.expiry; k.expiryTime = L.expiryTime; out.push(k);
    });
  });
  groups.forEach((g) => {
    const deps = byKey(depsOf[g.id] || [], 'service_date');
    const G = common(g, g.id);
    G.scope = 'bulk'; G.dateFrom = g.date_from; G.dateTo = g.date_to; G.dow = (g.weekdays || []).slice();
    G.releaseDaysBefore = g.release_days_before ?? null; G.releaseTime = g.release_time || '';
    G.departures = g.departures ?? null; G.departuresPast = +(g.departures_past ?? 0) || 0; G.isGroup = true; G.expiry = '';
    let open: SrvLock | null = null, anyLeft = false;
    deps.forEach((r) => {
      const d = r.service_date, drawn = +(r.drawn_pax ?? 0) || 0;
      srvOf(G, d, r);
      if (Array.isArray(r.log)) r.log.forEach((e) => G.log.push(logLine(e)));
      if (drawn) { G.usedBy[d] = drawn; G.used += drawn; }
      if (+(r.pending_pax ?? 0)) G.pendBy[d] = +(r.pending_pax ?? 0);
      if (r.status === 'released') G.releasedDates.push(d);
      else { if (!open) open = r; if (r.state !== 'depleted') anyLeft = true; }
    });
    if (g.used_pax != null) G.used = +g.used_pax || 0;
    // legacy's qty is what is still held (asked − released): the first open round, else the last round
    const ref: SrvLock | null = open || deps[deps.length - 1] || null;
    G.releasedPax = ref ? (+(ref.released_pax ?? 0) || 0) : 0;
    G.qty = ref ? (+ref.pax || 0) - G.releasedPax : (+g.pax || 0);
    G.status = g.state === 'released' ? 'released' : g.state === 'expired' ? 'expired' : (G.used > 0 && open && !anyLeft) ? 'depleted' : 'active';
    out.push(G);
    // a sub-group of a bulk lock is one child per name across the days (one per legacy lock for imported rows lg_<id>_<date>)
    const kids: Record<string, Lock> = {};
    deps.forEach((r) => byKey(subsOf[r.id] || [], 'created_at').forEach((c) => {
      const stem = /^lg_(.+)_\d{4}-\d{2}-\d{2}$/.exec(c.id || '');
      const key = stem ? 'lg:' + stem[1] : (c.sub_name || '');
      let K = kids[key];
      if (!K) {
        K = kids[key] = common(c, c.id);
        K.scope = 'bulk'; K.parentId = G.id; K.subName = c.sub_name || '';
        K.dateFrom = G.dateFrom; K.dateTo = G.dateTo; K.dow = G.dow.slice(); K.releaseDaysBefore = G.releaseDaysBefore; K.releaseTime = G.releaseTime;
        K.holderType = G.holderType; K.holderId = G.holderId; K.expiry = ''; K.log = [];
        K.qty = (+c.pax || 0) - (+(c.released_pax ?? 0) || 0);
        K.status = legacyStatus(c.status === 'active' && c.state === 'released' ? 'active' : (c.state || c.status));
        out.push(K);
      }
      const drawn = usedOf(c); srvOf(K, c.service_date, c);
      if (Array.isArray(c.log)) c.log.forEach((e) => K.log.push(logLine(e)));
      if (drawn) { K.usedBy[c.service_date] = drawn; K.used += drawn; }
    }));
  });
  return out;
}

// ── dates (local date parts, as legacy bookingV2LocalYMD) ──
export function ymd(d: Date): string { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
export function addDays(day: string, n: number): string { const d = new Date(day + 'T00:00:00'); d.setDate(d.getDate() + n); return ymd(d); }

// ── legacy's lock helpers, answered from the server's numbers (ops/30 + ops/81 wrappers) ──
export const spans = (l: Lock) => l.scope === 'bulk';
export const isBoat = (l: Lock) => l.scope === 'boat';
function sv<K extends keyof Srv>(l: Lock, key: K, date: string): Srv[K][string] | undefined {
  const m = l.srv[key] as Record<string, unknown>;
  return (date && m[date] !== undefined ? m[date] : undefined) as Srv[K][string] | undefined;
}
/** a one-day lock's own day, or the day asked */
const dateOf = (l: Lock, date?: string) => date || (!spans(l) ? l.date : '');
export const released = (l: Lock, date: string) => l.releasedDates.includes(date);
/** legacy bookingV2LockChildren (no date: every sub-group) */
export const children = (all: Lock[], id: string) => all.filter((x) => x.parentId === id);
function usedOn(l: Lock, date?: string): number { return date && spans(l) ? +(l.usedBy[date] ?? 0) || 0 : +l.used || 0; }
/** seats drawn on a day, sub-groups included · the server's drawn_pax */
export function drawnOn(l: Lock, all: Lock[], date?: string): number {
  const v = sv(l, 'drawn', dateOf(l, date));
  return v !== undefined ? v : usedOn(l, date) + children(all, l.id).reduce((s, c) => s + usedOn(c, date), 0);
}
/** pending seats of a day · the server's pending_pax (a sub-group and a hold: 0) */
export function pendOn(l: Lock, all: Lock[], date?: string): number {
  if (l.parentId || isBoat(l)) return 0;
  const v = sv(l, 'pend', dateOf(l, date));
  if (v !== undefined) return v;
  const n = spans(l) ? (date ? +(l.pendBy[date] ?? 0) || 0 : 0) : (!date || date === l.date ? l.pendQty : 0);
  return n > 0 ? Math.max(0, Math.min(n, l.qty - drawnOn(l, all, date))) : 0;
}
/** legacy bookingV2LockHeldRemaining · the server's held_pax; a bulk lock asked with no day: its seats per round */
export function heldRemaining(l: Lock, all: Lock[], date?: string): number {
  if (!date && spans(l)) return Math.max(0, l.qty);
  const v = !l.parentId && !isBoat(l) ? sv(l, 'held', dateOf(l, date)) : undefined;
  if (v !== undefined && v !== null) return v;
  return Math.max(0, l.qty - drawnOn(l, all, date) - pendOn(l, all, date));
}
/** legacy bookingV2LockPoolHold · what a top-level lock keeps off sale that day (a sub-group: 0) */
export const poolHold = (l: Lock, all: Lock[], date: string) => (l.parentId ? 0 : heldRemaining(l, all, date));
/** legacy bookingV2LockHoldsOn · the server's holding */
export function holdsOn(l: Lock, date: string): boolean {
  const v = sv(l, 'holding', dateOf(l, date));
  return v === undefined ? !released(l, date) : v;
}
/** legacy bookingV2LockReleaseCutoff · the server's release_at (no rule on the lock: none) */
export function cutoff(l: Lock, date: string): Date | null {
  const at = sv(l, 'relAt', date);
  if (at) return new Date(at);
  if (l.releaseDaysBefore == null && !l.releaseTime) return null;
  // no server row for that day: legacy's reading of the lock's stored rule (local clock)
  const tm = String(l.releaseTime || '00:00'), d = new Date(date + 'T00:00:00');
  if (isNaN(d.getTime())) return null;
  d.setDate(d.getDate() - Math.max(0, +(l.releaseDaysBefore ?? 0) || 0)); d.setHours(parseInt(tm.slice(0, 2), 10) || 0, parseInt(tm.slice(3, 5), 10) || 0, 0, 0);
  return d;
}
/** legacy bookingV2LockOverdue · the server's overdue flag (cutoff passed and still holding) */
export function overdue(l: Lock, date: string, now: number): boolean {
  const v = sv(l, 'overdue', date);
  if (v !== undefined) return v;
  const c = cutoff(l, date);
  return !!c && now >= c.getTime() && !released(l, date);
}
/** a whole-boat hold past its expiry · the server's overdue */
export function boatOverdue(l: Lock, today: string): boolean {
  const v = sv(l, 'overdue', l.date);
  return v !== undefined ? v : (!!l.expiry && l.expiry < today);
}
/** a hold's seats that day · the server's boat_capacity */
export function boatCap(l: Lock, all: Lock[]): number {
  const same = all.filter((x) => isBoat(x) && x.boatId === l.boatId && x.date === l.date);
  for (const x of same) { const v = sv(x, 'cap', x.date); if (v !== undefined && v > 0) return v; }
  return 0;
}
/** "x of y rounds gone" · the bulk lock's departures and departures_past */
export function rounds(l: Lock, all: Lock[]): { total: number; past: number } {
  if (!spans(l)) return { total: 1, past: 0 };
  const G = l.isGroup ? l : all.find((x) => x.id === l.parentId);
  return G && G.departures != null ? { total: G.departures, past: G.departuresPast } : { total: 0, past: 0 };
}
/** the locks that hold seats on a day: active top-level seat locks; a bulk lock on the days the server made a departure for */
export function locksOnDate(all: Lock[], day: string): Lock[] {
  return all.filter((l) => !isBoat(l) && !l.parentId && l.status === 'active' && (spans(l) ? l.days.includes(day) : l.date === day));
}
export const boatLocksOn = (all: Lock[], day: string) => all.filter((l) => isBoat(l) && l.status === 'active' && l.date === day);
/** legacy bookingV2LockPendDates · today on, not released, the server's pending_pax > 0 */
export function pendDates(l: Lock, all: Lock[], today: string): { date: string; n: number }[] {
  if (l.parentId) return [];
  const ds = spans(l) ? Object.keys(l.pendBy) : (l.date ? [l.date] : []);
  return ds.filter((d) => d >= today && !released(l, d)).map((d) => ({ date: d, n: pendOn(l, all, d) })).filter((x) => x.n > 0)
    .sort((a, b) => (a.date < b.date ? -1 : 1));
}
/** legacy bookingV2LockSubRoom · the server's sub_group_room (a bulk lock: the tightest day from today on) */
export function subRoom(l: Lock, today: string): number {
  const ds = Object.keys(l.srv.room);
  let v = ds.filter((d) => d >= today).map((d) => l.srv.room[d]);
  if (!v.length) v = ds.map((d) => l.srv.room[d]);
  return v.length ? Math.min(...v) : 0;
}
/** legacy bookingV2LockUnalloc · seats in no sub-group: qty − the server's allocated_pax */
export function unalloc(l: Lock, today: string): number {
  const ds = Object.keys(l.srv.alloc).sort();
  const d = ds.filter((x) => x >= today)[0] || ds[0] || l.date;
  return Math.max(0, l.qty - (+(l.srv.alloc[d] ?? 0) || 0));
}
/** legacy bookingV2LockFreeOn on operation-backend: the day's available_seats (null = no daily quota or no boat) */
export function freeOn(a: AvailRow | null | undefined): number | null {
  if (!a || a.available_seats == null) return null;
  if (a.unlimited || !(+(a.deployed_capacity ?? 0) > 0)) return null;
  return Math.max(0, +a.available_seats || 0);
}
export const kidDated = (c: Lock) => !!(c.parentId && !spans(c) && c.date);
export const kidLive = (c: Lock) => c.status === 'active' || (c.status === 'depleted' && spans(c) && c.qty > 0);
export const boatFixed = (l: Lock) => l.subName !== 'any';

// ── names and colours ──
export interface Names {
  /** pier / sort: the lock form's route list (legacy laPierName + laRouteOrdCmp), when the server sent them */
  route: Map<string, { name: string; color: string; land: boolean; pier?: string; sort?: number | null }>;
  agent: Map<string, { name: string; color: string | null }>;
  boat: Map<string, string>;
}
export const routeName = (n: Names, id: string) => n.route.get(id)?.name || id;
export const routeColor = (n: Names, id: string) => n.route.get(id)?.color || '#9C9C95';
/** a route on this page (legacy _lkOk): the land page shows land routes, the marine page the rest */
export const routeOnPage = (n: Names, id: string, land: boolean) => !!n.route.get(id)?.land === land;
/** legacy bookingV2LockHolderName (the server's holder_name first) */
export function holderName(n: Names, l: Lock): string {
  if (l.holderName) return l.holderName;
  if (l.holderType === 'office') return 'Office hold';
  if (l.holderType === 'global') return 'Global pool';
  return (l.holderId ? n.agent.get(l.holderId)?.name || l.holderId : '') || 'Agent';
}
/* legacy BKV2_AGENT_PALETTE / bookingV2AgentColor: an agent's own colour, else one picked from its id */
const PALETTE = ['#9b59b6', '#27ae60', '#e08283', '#f1c40f', '#2e86de', '#7B3FA0', '#16a085', '#e67e22', '#C0563B', '#2c7a45', '#d35400', '#8e44ad', '#BA8A2C', '#185FA5', '#0F6E56', '#7f8c8d'];
export function agentColor(n: Names, id: string): string {
  const c = n.agent.get(id)?.color; if (c) return c;
  let h = 0; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return PALETTE[h % PALETTE.length];
}
export function holderColor(n: Names, l: Lock): string {
  if (l.holderType === 'agent' && l.holderId) return agentColor(n, l.holderId);
  if (l.holderType === 'office') return '#64748B';
  if (l.holderType === 'global') return '#8A6A0B';
  return '#9C9C95';
}
/* legacy _calRgba / _calDk (04-data-core.js) */
function hx(c: string): number[] {
  let s = String(c || '#888').replace('#', ''); if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
  return [0, 2, 4].map((i) => { const v = parseInt(s.slice(i, i + 2), 16); return Number.isFinite(v) ? v : 136; });
}
export function rgba(c: string, a: number): string { const [r, g, b] = hx(c); return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')'; }
export function dk(c: string, k = 0.45): string { const [r, g, b] = hx(c); return 'rgb(' + Math.round(r * (1 - k)) + ',' + Math.round(g * (1 - k)) + ',' + Math.round(b * (1 - k)) + ')'; }

/** legacy bookingV2LockCutoffLabel · tr / trp = laT / laTp */
export function cutoffLabel(l: Lock, tr: (s: string) => string, trp: (s: string, ...a: unknown[]) => string): string {
  if (l.releaseDaysBefore == null && !l.releaseTime) return '';
  const d = Math.max(0, +(l.releaseDaysBefore ?? 0) || 0);
  return tr('ปล่อย') + ' ' + (d === 0 ? tr('วันเดินทาง') : trp('{0} วันก่อน', d)) + ' ' + (l.releaseTime || '18:00');
}

// ── the tab's figures ──
export interface Ctx { all: Lock[]; names: Names; land: boolean; today: string; now: number }
/** the seat locks (no holds) of this page */
export const seatLocksOnPage = (c: Ctx) => c.all.filter((l) => !isBoat(l) && routeOnPage(c.names, l.routeId, c.land));

export interface Kpis {
  active: number; nDay: number; nBulk: number;
  tomorrowHeld: number; tomorrowLocks: number; tomorrowRoutes: number; spark: number[];
  used: number; conv: number;
  boatActive: number; boatSeats: number; boatOd: number;
  odRounds: number; odSeats: number; soonRounds: number; soonSeats: number;
}
export function kpis(c: Ctx): Kpis {
  const { all, today, now } = c;
  const seats = seatLocksOnPage(c);
  const act = seats.filter((l) => !l.parentId && l.status === 'active');
  const boatAct = all.filter((l) => isBoat(l) && l.status === 'active' && routeOnPage(c.names, l.routeId, c.land));
  const used = seats.reduce((s, l) => s + (l.used || 0), 0);
  const offered = seats.reduce((s, l) => (l.parentId ? s : s + (!spans(l) ? l.qty || 0 : (l.qty || 0) * (rounds(l, all).past || 0))), 0);
  const onPage = (d: string) => locksOnDate(all, d).filter((l) => routeOnPage(c.names, l.routeId, c.land));
  const spark: number[] = []; let odRounds = 0, odSeats = 0, soonRounds = 0, soonSeats = 0;
  for (let i = 0; i < 14; i++) {
    const ds = addDays(today, i); let held = 0;
    onPage(ds).forEach((l) => {
      const cut = cutoff(l, ds), h = holdsOn(l, ds) ? poolHold(l, all, ds) : 0;
      held += h;
      if (!cut || !h) return;
      const diff = cut.getTime() - now;
      if (diff <= 0) { odRounds++; odSeats += h; } else if (diff <= 48 * 3600e3) { soonRounds++; soonSeats += h; }
    });
    spark.push(held);
  }
  const tmr = addDays(today, 1), tl = onPage(tmr);
  return {
    active: act.length, nDay: act.filter((l) => !spans(l)).length, nBulk: act.filter(spans).length,
    tomorrowHeld: tl.reduce((a, l) => a + (holdsOn(l, tmr) ? poolHold(l, all, tmr) : 0), 0), tomorrowLocks: tl.length, tomorrowRoutes: new Set(tl.map((l) => l.routeId)).size, spark,
    used, conv: offered ? Math.round((used / offered) * 100) : 0,
    boatActive: boatAct.length, boatSeats: boatAct.reduce((s, l) => s + boatCap(l, all), 0), boatOd: boatAct.filter((l) => boatOverdue(l, today)).length,
    odRounds, odSeats, soonRounds, soonSeats,
  };
}

/** the release column of the day box (legacy relHtml) */
export type RelCell = { kind: 'released' } | { kind: 'overdue' } | { kind: 'soon'; hours: number } | { kind: 'at'; text: string } | { kind: 'none'; text: string };
export interface DayRow {
  lock: Lock; holder: string; holderColor: string; route: string; routeColor: string; bulk: boolean;
  qty: number; pend: number; pendCan: number; used: number; held: number; released: boolean; rel: RelCell;
}
export interface DayBoatRow { lock: Lock; holder: string; holderColor: string; reason: string; route: string; boat: string; cap: number; overdue: boolean; expiry: string }
export interface DayBox {
  day: string; label: string; tag: string; rows: DayRow[]; boats: DayBoatRow[];
  locks: number; qty: number; pend: number; used: number; held: number; overdueLocks: number; overdueSeats: number;
}
const p2 = (n: number) => String(n).padStart(2, '0');
export function dayBox(c: Ctx, dayOff: number, avail: (routeId: string, date: string) => AvailRow | null | undefined): DayBox {
  const { all, names, today, now } = c;
  const day = dayOff ? addDays(today, dayOff) : today;
  const label = new Date(day + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  const tag = day === today ? 'วันนี้' : dayOff === 1 ? 'พรุ่งนี้' : '';
  const list = locksOnDate(all, day).filter((l) => routeOnPage(names, l.routeId, c.land))
    .sort((a, b) => holderName(names, a).localeCompare(holderName(names, b)) || routeName(names, a.routeId).localeCompare(routeName(names, b.routeId)));
  const rows: DayRow[] = list.map((l) => {
    const pd = pendOn(l, all, day), free = pd ? freeOn(avail(l.routeId, day)) : 0;
    const cut = cutoff(l, day), rel0 = released(l, day);
    let rel: RelCell;
    if (cut) {
      const diff = cut.getTime() - now;
      rel = rel0 ? { kind: 'released' } : diff <= 0 ? { kind: 'overdue' } : diff <= 48 * 3600e3 ? { kind: 'soon', hours: Math.max(1, Math.round(diff / 3600e3)) }
        : { kind: 'at', text: cut.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }) + ' ' + p2(cut.getHours()) + ':' + p2(cut.getMinutes()) };
    } else rel = { kind: 'none', text: l.expiry ? 'หมดอายุ ' + expTxt(l) : '—' };
    return {
      lock: l, holder: holderName(names, l), holderColor: holderColor(names, l), route: routeName(names, l.routeId), routeColor: routeColor(names, l.routeId), bulk: spans(l),
      qty: l.qty || 0, pend: pd, pendCan: pd ? (free == null ? pd : Math.min(pd, free)) : 0, used: drawnOn(l, all, day), held: poolHold(l, all, day), released: rel0, rel,
    };
  });
  const boats: DayBoatRow[] = boatLocksOn(all, day).filter((l) => routeOnPage(names, l.routeId, c.land)).map((l) => ({
    lock: l, holder: holderName(names, l), holderColor: holderColor(names, l), reason: l.reason, route: routeName(names, l.routeId),
    boat: (l.boatId && names.boat.get(l.boatId)) || l.boatId || '', cap: boatCap(l, all), overdue: boatOverdue(l, today), expiry: expTxt(l) || '—',
  }));
  const od = list.filter((l) => overdue(l, day, now) && poolHold(l, all, day) > 0);
  return {
    day, label, tag, rows, boats, locks: list.length,
    qty: rows.reduce((a, r) => a + r.qty - r.pend, 0), pend: rows.reduce((a, r) => a + r.pend, 0), used: rows.reduce((a, r) => a + r.used, 0),
    held: list.reduce((a, l) => a + (holdsOn(l, day) ? poolHold(l, all, day) : 0), 0),
    overdueLocks: od.length, overdueSeats: od.reduce((a, l) => a + poolHold(l, all, day), 0),
  };
}

export interface BoatBoxRow { lock: Lock; boat: string; cap: number; holder: string; holderColor: string; route: string; date: string; fixed: boolean; minCap: number; reason: string; expiry: string; overdue: boolean }
export interface BoatBox { rows: BoatBoxRow[]; seats: number; odCount: number; odSeats: number }
export function boatBox(c: Ctx): BoatBox | null {
  const { all, names, today } = c;
  const act = all.filter((l) => isBoat(l) && l.status === 'active' && routeOnPage(names, l.routeId, c.land));
  if (!act.length) return null;
  const rows = act.slice().sort((a, b) => ((boatOverdue(a, today) ? 0 : 1) - (boatOverdue(b, today) ? 0 : 1)) || String(a.date).localeCompare(String(b.date)))
    .map((l) => ({
      lock: l, boat: (l.boatId && names.boat.get(l.boatId)) || l.boatId || '', cap: boatCap(l, all), holder: holderName(names, l), holderColor: holderColor(names, l),
      route: routeName(names, l.routeId), date: l.date, fixed: boatFixed(l), minCap: Math.max(0, Math.trunc(l.qty || 0)), reason: l.reason, expiry: l.expiry, overdue: boatOverdue(l, today),
    }));
  const od = rows.filter((r) => r.overdue);
  return { rows, seats: rows.reduce((s, r) => s + r.cap, 0), odCount: od.length, odSeats: od.reduce((s, r) => s + r.cap, 0) };
}

// ── the list ──
export interface ListFilter { q: string; route: string; holder: string; scope: '' | 'day' | 'bulk'; st: 'active' | 'all'; grp: 'holder' | 'route' | 'none' }
export interface KidRow { lock: Lock; name: string; dated: boolean; date: string; qty: number; used: number; pct: number; left: number; live: boolean }
export interface ListRow {
  lock: Lock; holder: string; holderColor: string; route: string; routeColor: string; status: string; kids: KidRow[]; bulk: boolean;
  from: string; to: string; healMissing: boolean; zeroRounds: boolean; noEnd: boolean; dow: boolean[] | null;
  qty: number; pendDates: { date: string; n: number }[]; pendTitle: string; usedTot: number; rounds: { total: number; past: number }; pct: number; left: number; rel: string;
  confirm: { date: string; n: number } | null; canSub: boolean; active: boolean;
}
export interface ListGroup { key: string; color: string; bg: string; fg: string; bd: string; meta: string; daySeats: number; bulkSeats: number; rows: ListRow[] }
export interface ListView { routes: { id: string; name: string }[]; holders: string[]; count: number; groups: ListGroup[]; showHolder: boolean }

export function listView(c: Ctx, f: ListFilter, avail: (routeId: string, date: string) => AvailRow | null | undefined,
  tr: (s: string) => string, trp: (s: string, ...a: unknown[]) => string): ListView {
  const { all, names, today } = c;
  const top = seatLocksOnPage(c).filter((l) => !l.parentId);
  const holders = [...new Set(top.map((l) => holderName(names, l)))].sort();
  const routes = [...names.route.entries()].filter(([id]) => routeOnPage(names, id, c.land)).map(([id, r]) => ({ id, name: r.name }));
  const q = f.q.toLowerCase();
  const rows = top.filter((l) => {
    if (f.st === 'active' && l.status !== 'active') return false;
    if (f.route && l.routeId !== f.route) return false;
    if (f.holder && holderName(names, l) !== f.holder) return false;
    if (f.scope === 'day' && spans(l)) return false;
    if (f.scope === 'bulk' && !spans(l)) return false;
    if (f.q && (routeName(names, l.routeId) + ' ' + holderName(names, l) + ' ' + (l.reason || '')).toLowerCase().indexOf(q) < 0) return false;
    return true;
  });
  const sortKey = (l: Lock) => (spans(l) ? l.dateFrom || '' : l.date || '');
  rows.sort((a, b) => sortKey(a).localeCompare(sortKey(b)) || routeName(names, a.routeId).localeCompare(routeName(names, b.routeId)));
  const row = (l: Lock): ListRow => {
    const kids = children(all, l.id), bulk = spans(l);
    const usedTot = (l.used || 0) + kids.reduce((s, k) => s + (k.used || 0), 0);
    const rd = bulk ? rounds(l, all) : { total: 1, past: 1 };
    const offered = bulk ? (l.qty || 0) * (rd.past || 0) : l.qty || 0;
    const pds = l.status === 'active' && !l.parentId ? pendDates(l, all, today) : [];
    const pd1 = !bulk && pds.length ? pds[0] : null;
    const free1 = pd1 ? freeOn(avail(l.routeId, pd1.date)) : 0;
    const can1 = pd1 ? (free1 == null ? pd1.n : Math.min(pd1.n, free1)) : 0;
    const on = l.dow.length ? l.dow : null;
    return {
      lock: l, holder: holderName(names, l), holderColor: holderColor(names, l), route: routeName(names, l.routeId), routeColor: routeColor(names, l.routeId), status: l.status, bulk,
      kids: kids.map((k) => ({ lock: k, name: k.subName || 'ย่อย', dated: kidDated(k) && bulk, date: k.date, qty: k.qty || 0, used: k.used || 0,
        pct: k.qty ? Math.round(((k.used || 0) / k.qty) * 100) : 0, left: Math.max(0, (k.qty || 0) - (k.used || 0)), live: kidLive(k) })),
      from: l.dateFrom, to: l.dateTo || l.dateFrom, healMissing: bulk && !l.dateFrom, zeroRounds: bulk && !rounds(l, all).total, noEnd: !l.dateTo,
      dow: bulk ? [0, 1, 2, 3, 4, 5, 6].map((i) => !on || on.indexOf(i) >= 0) : null,
      qty: l.qty || 0, pendDates: pds, pendTitle: pds.slice(0, 12).map((x) => x.date + ' · ' + x.n).join('\n') + (pds.length > 12 ? '\n...' : ''),
      usedTot, rounds: rd, pct: offered ? Math.round((usedTot / offered) * 100) : 0,
      left: bulk ? l.qty || 0 : heldRemaining(l, all),
      rel: cutoffLabel(l, tr, trp) || (l.expiry ? 'หมดอายุ ' + expTxt(l) : '—'),
      confirm: can1 > 0 && pd1 ? { date: pd1.date, n: can1 } : null,
      canSub: l.status === 'active' && (bulk ? subRoom(l, today) : unalloc(l, today)) > 0, active: l.status === 'active',
    };
  };
  const keyOf = (l: Lock) => (f.grp === 'holder' ? holderName(names, l) : f.grp === 'route' ? routeName(names, l.routeId) : '');
  const groups = [...new Set(rows.map(keyOf))].sort().map((k) => {
    const list = rows.filter((l) => keyOf(l) === k);
    const col = f.grp === 'route' ? routeColor(names, list[0].routeId) : holderColor(names, list[0]);
    return {
      key: k, color: col, bg: rgba(col, 0.15), fg: dk(col, 0.45), bd: rgba(col, 0.32),
      meta: f.grp === 'holder' ? list.length + ' ล็อก · ' + new Set(list.map((l) => l.routeId)).size + ' เส้นทาง'
        : list.length + ' ล็อก · ' + new Set(list.map((l) => holderName(names, l))).size + ' ผู้ถือ',
      daySeats: list.filter((l) => !spans(l)).reduce((a, l) => a + heldRemaining(l, all), 0),
      bulkSeats: list.filter(spans).reduce((a, l) => a + (l.qty || 0), 0),
      rows: list.map(row),
    };
  });
  return { routes, holders, count: rows.length, groups, showHolder: f.grp !== 'holder' };
}
