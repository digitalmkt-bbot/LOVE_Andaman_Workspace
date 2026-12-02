/* §vue4d · The Seat Locks tab's forms, one legacy form at a time, each building the request legacy's ops adapter sends
   (allotment_v2/js/ops/30-ops-locks.js): the same alert before sending (shape checks only), the same method, path, If-Match and
   body. Whether the lock may be made, moved, grown or split is the server's to say (409 seats_short → legacy's pending question,
   409 fixed_boat → legacy's "names a specific boat" question → change_boat_anyway, any other refusal → its red toast).

     New lock (day)            POST  /v1/seat-locks                      {route_id, pax, holder…, reason?, service_date, expiry?, pending?}
     New lock (bulk)           POST  /v1/seat-lock-groups                {route_id, pax, holder…, reason?, date_from, date_to, weekdays,
                                                                           release_days_before?, release_time?, pending?}
     Edit lock                 PATCH /v1/seat-locks/{id}  (a bulk lock: /v1/seat-lock-groups/{id})   If-Match, only what changed (+ pending?)
     + sub-group               POST  /v1/seat-locks/{id}/sub-groups (a bulk lock: /v1/seat-lock-groups/{id}/sub-groups)
                                                                           If-Match, {sub_name, pax, auto_adjust: true, reason?, service_date (bulk)}
     New whole-boat hold       POST  /v1/seat-locks                      {route_id, service_date, boat_id, pax, boat_deal, expiry, holder…, reason}
     Edit hold                 PATCH /v1/seat-locks/{id}                 If-Match, the same fields (+ change_boat_anyway after the question)
     Swap boat                 PATCH /v1/seat-locks/{id}                 If-Match, {boat_id (+ change_boat_anyway)}
     The boat list             GET   /v1/seat-locks/boat-options?route_id&service_date[&lock_id]
     History                   GET   /v1/seat-locks/{id}/log (a bulk lock: /v1/seat-lock-groups/{id}/log), and each sub-group's
     Sweep fix                 POST  /v1/seat-locks/sweep/fix            {}
*/
import { children, holderName, routeName, spans, type Lock, type Names } from './locks';
import { daysAhead, type LockReq } from './lockActions';

const E = encodeURIComponent;
const W = (method: LockReq['method'], path: string, version: number | null | undefined, body: Record<string, unknown> = {}): LockReq =>
  ({ method, path, version: version ?? null, ifMatch: true, body });
const P = (path: string, body: Record<string, unknown>): LockReq => ({ method: 'POST', path, ifMatch: false, body });
const lockPath = (l: Lock) => (l.isGroup ? '/v1/seat-lock-groups/' : '/v1/seat-locks/') + E(l.id);
const str = (v: unknown) => String(v == null ? '' : v);
export type Problem = { alert: string };

/* ── the holder (ops/30 holder): the server takes an agent, never free text ── */
export type HolderType = 'office' | 'agent' | 'global';
export function agentIdByName(names: Names, name: string): string | null {
  const nm = String(name || '').trim().toLowerCase();
  for (const [id, a] of names.agent) if (String(a.name || '').toLowerCase() === nm) return id;
  return null;
}
export function holderBody(names: Names, type: HolderType, name: string): Problem | { body: Record<string, unknown> } {
  if (type !== 'agent') return { body: { holder_type: type === 'global' ? 'global' : 'office' } };
  const nm = String(name || '').trim();
  if (!nm) return { alert: 'Type the agent that holds the lock' };
  const id = agentIdByName(names, nm);
  if (!id) return { alert: '"' + nm + '" is not an agent · pick an agent from the list' };
  return { body: { holder_type: 'agent', agent_id: id } };
}

/** §lkExpTime · ops/30 expPassed: the day and time (Thai) already gone */
export function expPassed(day: string, hm: string, now: number = Date.now()): boolean { const t = Date.parse(day + 'T' + hm + ':00+07:00'); return !isNaN(t) && now >= t; }
/* ── new lock / edit lock (legacy _bkV2LockForm, bookingV2LockFormFields) ── */
export interface LockForm {
  scope: 'day' | 'bulk'; routeId: string; date: string; dateFrom: string; dateTo: string; dow: number[];
  holderType: HolderType; holderName: string; qty: string; reason: string; expiry: string; /** §lkExpTime · the release time on the expiry day (Thai time), '' = end of day */ expiryTime: string; releaseDaysBefore: string; releaseTime: string;
}
/** legacy's starting form (08-app.js _bkV2LockForm) */
export const newLockForm = (): LockForm => ({ scope: 'day', routeId: '', date: '', dateFrom: '', dateTo: '', dow: [], holderType: 'agent', holderName: '',
  qty: '', reason: '', expiry: '', expiryTime: '', releaseDaysBefore: '1', releaseTime: '18:00' });
/** legacy bookingV2LockEditOpen: the form filled from the lock */
export function editLockForm(l: Lock, names: Names): LockForm {
  const ht = (l.holderType === 'agent' || l.holderType === 'global' ? l.holderType : 'office') as HolderType;
  return { scope: spans(l) ? 'bulk' : 'day', routeId: l.routeId || '', date: l.date || '', dateFrom: l.dateFrom || '', dateTo: l.dateTo || '', dow: l.dow.slice(),
    holderType: ht, holderName: ht === 'agent' ? holderName(names, l) : '', qty: String(l.qty || ''), reason: l.reason || '', expiry: l.expiry || '', expiryTime: l.expiryTime || '',
    releaseDaysBefore: l.releaseDaysBefore == null ? '' : String(l.releaseDaysBefore), releaseTime: l.releaseTime || '' };
}
/** legacy bookingV2LockEditLocked: a lock something was drawn from (it or a sub-group) keeps its route, dates and holder · the
    server's used figures */
export function editLocked(l: Lock, all: Lock[]): boolean {
  const used = (x: Lock) => (+x.used || 0) > 0 || Object.values(x.usedBy).some((n) => (+n || 0) > 0);
  return used(l) || children(all, l.id).some(used);
}
/** legacy bookingV2LockCreateSubmit (ops/30): the alert, or the request (`pending` is added by the "ที่นั่งว่างไม่พอ" answer) */
export function createReq(f: LockForm, names: Names, mode: 'split' | 'all' | null = null): Problem | { req: LockReq } {
  const bulk = f.scope === 'bulk';
  if (!f.routeId) return { alert: 'เลือกเส้นทางก่อน' };
  if (bulk) {
    if (!f.dateFrom) return { alert: 'Pick the first day of the range' };
    if (!f.dateTo) return { alert: 'Pick the last day of the range' };
    if (f.dateTo < f.dateFrom) return { alert: 'The last day cannot be before the first day' };
  } else if (!f.date) return { alert: 'เลือกวันที่' };
  if (!(Number(f.qty) > 0)) return { alert: 'ใส่จำนวนที่นั่งที่จะกันไว้' };
  const h = holderBody(names, f.holderType, f.holderName); if ('alert' in h) return h;
  const body: Record<string, unknown> = { route_id: f.routeId, pax: Number(f.qty), ...h.body };
  if (f.reason) body.reason = f.reason;
  let path: string;
  if (bulk) {
    path = '/v1/seat-lock-groups';
    body.date_from = f.dateFrom; body.date_to = f.dateTo; body.weekdays = (f.dow || []).slice();
    if (f.releaseDaysBefore !== '' && f.releaseDaysBefore != null && f.releaseTime) {
      body.release_days_before = Math.max(0, parseInt(f.releaseDaysBefore, 10) || 0); body.release_time = f.releaseTime;
    }
  } else {
    path = '/v1/seat-locks'; body.service_date = f.date;
    if (f.expiry) {
      body.expiry = f.expiry;
      // §lkExpTime (ops/30): the release time rides along; one already past makes a lock that holds nothing: legacy's alert, nothing sent
      if (f.expiryTime) {
        body.expiry_time = f.expiryTime;
        if (expPassed(f.expiry, f.expiryTime)) return { alert: 'เวลาปล่อยคืน ' + f.expiry + ' ' + f.expiryTime + ' ผ่านไปแล้ว · ล็อกจะไม่กันที่นั่งเลย' };
      }
    }
  }
  return { req: P(path, mode ? { ...body, pending: mode } : body) };
}
/** legacy bookingV2LockEditSubmit (ops/30): the alert, or only what changed (empty = nothing to send) */
export function editBody(l: Lock, f: LockForm, names: Names): Problem | { body: Record<string, unknown> } {
  const bulk = f.scope === 'bulk';
  if (!f.routeId) return { alert: 'Pick a route first' };
  if (bulk) {
    if (!f.dateFrom) return { alert: 'Pick the first day of the range' };
    if (!f.dateTo) return { alert: 'Pick the last day of the range' };
    if (f.dateTo < f.dateFrom) return { alert: 'The last day cannot be before the first day' };
  } else if (!f.date) return { alert: 'Pick a date' };
  const qty = Number(f.qty); if (!(qty > 0)) return { alert: 'Enter the number of seats' };
  const body: Record<string, unknown> = {};
  if (qty !== l.qty) body.pax = qty + (l.releasedPax || 0);
  if (str(f.reason) !== str(l.reason)) body.reason = f.reason || '';
  if (l.parentId) {
    if (body.pax !== undefined) body.auto_adjust = true;   // more seats than the parent has left → the parent grows
  } else {
    const h = holderBody(names, f.holderType, f.holderName); if ('alert' in h) return h;
    if (h.body.holder_type !== l.holderType || ((h.body.agent_id as string | undefined) || null) !== (l.holderId || null)) Object.assign(body, h.body);
    if (f.routeId !== l.routeId) body.route_id = f.routeId;
    if (bulk) {
      const rdb = f.releaseDaysBefore === '' || f.releaseDaysBefore == null ? null : Math.max(0, parseInt(f.releaseDaysBefore, 10) || 0);
      if (rdb !== l.releaseDaysBefore || str(f.releaseTime) !== str(l.releaseTime)) { body.release_days_before = rdb; body.release_time = f.releaseTime || null; }
      // the range and weekdays are the server's to refuse (400 server_owned) when they changed
      if (f.dateFrom !== l.dateFrom) body.date_from = f.dateFrom;
      if (f.dateTo !== l.dateTo) body.date_to = f.dateTo;
      if ((f.dow || []).join(',') !== (l.dow || []).join(',')) body.weekdays = (f.dow || []).slice();
    } else {
      if (f.date !== l.date) body.service_date = f.date;
      if (str(f.expiry) !== str(l.expiry)) body.expiry = f.expiry || null;
      // §lkExpTime (ops/30): no expiry date = no time (the server clears it)
      if (f.expiry && str(f.expiryTime) !== str(l.expiryTime)) body.expiry_time = f.expiryTime || null;
    }
  }
  return { body };
}
export function editReqs(l: Lock, body: Record<string, unknown>, mode: 'split' | 'all' | null, today: string): LockReq[] {
  const b = mode ? { ...body, pending: mode } : body;
  if (l.parentId && l.scope === 'bulk') return daysAhead(l, today).map((d) => W('PATCH', '/v1/seat-locks/' + E(l.ids[d]), l.vers[d], b));
  return [W('PATCH', lockPath(l), l.version, b)];
}

/* the form's words (legacy bookingV2LockFormFields) */
const DOWL = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];
const TH_MON = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
export const dmy = (ds: string) => { if (!ds) return '—'; const p = String(ds).split('-'); return (+p[2]) + ' ' + (TH_MON[(+p[1]) - 1] || '') + ' ' + p[0]; };
export const dowTxt = (dow: number[]) => (dow.length ? dow.slice().sort((a, b) => a - b).map((i) => DOWL[i]).join(' · ') : 'ทุกวัน');
/** the route list: boat routes only (the lock's own route stays), under their pier, in the Program Config order (legacy
    laIsLandRoute + laRouteOrdCmp + laPierName) */
const PIER_ORDER = ['tublamu', 'panwa', 'ranong', 'other'];
const PIER_TH: Record<string, string> = { tublamu: 'ทับละมุ', panwa: 'พันวา', ranong: 'ระนอง', other: 'โปรแกรมบก' };
export function routeGroups(names: Names, keep: string, tr: (s: string) => string = (s) => s): { pier: string; label: string; routes: { id: string; name: string }[] }[] {
  const list = [...names.route.entries()].map(([id, r], i) => ({ id, r, i })).filter((x) => x.id === keep || !x.r.land);
  const pierOf = (x: (typeof list)[number]) => (x.r.land ? 'other' : x.r.pier || 'other');
  const rank = (p: string) => { const i = PIER_ORDER.indexOf(p); return i < 0 ? PIER_ORDER.length : i; };
  list.sort((a, b) => rank(pierOf(a)) - rank(pierOf(b)) || ((a.r.sort ?? 1e9) - (b.r.sort ?? 1e9)) || a.i - b.i);
  const out: { pier: string; label: string; routes: { id: string; name: string }[] }[] = [];
  for (const x of list) {
    const p = pierOf(x);
    let g = out.find((o) => o.pier === p);
    if (!g) out.push(g = { pier: p, label: PIER_TH[p] ? tr(PIER_TH[p]) : p, routes: [] });
    g.routes.push({ id: x.id, name: x.r.name });
  }
  return out;
}

/* ── + sub-group (legacy bookingV2SubOpen / bookingV2SubCommit) ── */
export interface SubForm { name: string; qty: string; reason: string; date: string }
/** a bulk lock's travel days a sub-group can go on: the server's departures from today on, the released ones left out, each with
    the server's sub_group_room for that day */
export function subDays(l: Lock, today: string): { date: string; room: number }[] {
  if (!spans(l)) return [];
  return daysAhead(l, today).filter((d) => !l.releasedDates.includes(d)).map((d) => ({ date: d, room: +(l.srv.room[d] ?? 0) || 0 }));
}
export function subReq(l: Lock, m: SubForm): Problem | { req: LockReq } {
  if (!String(m.name || '').trim()) return { alert: 'Type a sub-group name (e.g. A)' };
  const q = Number(m.qty) || 0; if (q <= 0) return { alert: 'Enter the number of seats for this sub-group' };
  const body: Record<string, unknown> = { sub_name: String(m.name).trim(), pax: q, auto_adjust: true };
  if (m.reason) body.reason = m.reason;
  if (l.isGroup) {
    if (!m.date) return { alert: 'เลือกวันเดินทางของกรุ๊ปย่อยก่อน' };
    body.service_date = m.date;
  }
  return { req: W('POST', lockPath(l) + '/sub-groups', l.version, body) };
}
const TH_DOW = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];
/** legacy _sdTh: "ศ 12 ธ.ค." */
export const sdTh = (d: string) => { const x = new Date(d + 'T00:00:00'); return isNaN(x.getTime()) ? d : TH_DOW[x.getDay()] + ' ' + x.getDate() + ' ' + TH_MON[x.getMonth()]; };

/* ── whole-boat holds (legacy _bkBoatForm, bookingV2BoatLockModal / Submit / SwapGo) ── */
/** one row of GET /v1/seat-locks/boat-options (boat-hold-service BoatOption) */
export interface BoatOption {
  boat_id: string; name: string; capacity: number; pier?: string | null; own?: boolean; ok: boolean; why?: { code?: string; message?: string } | null;
  placed_route_id?: string | null;
  blockers?: { bookings?: { booking_id: string; voucher_ref?: string | null; agent_id?: string | null; pax: number; from_lock?: number }[]; pax?: number } | null;
}
export interface HoldForm {
  editId: string | null; routeId: string; date: string; boatId: string; holderType: 'agent' | 'office'; holderName: string;
  fixed: boolean; minCap: string; capTouched: boolean; expiry: string; reason: string;
}
/** legacy bookingV2BoatLockOpen: tomorrow, an agent, "this boat" */
export const newHoldForm = (tomorrow: string): HoldForm => ({ editId: null, routeId: '', date: tomorrow, boatId: '', holderType: 'agent', holderName: '',
  fixed: true, minCap: '0', capTouched: false, expiry: '', reason: '' });
/** legacy bookingV2BoatLockEditOpen */
export const editHoldForm = (l: Lock, names: Names): HoldForm => ({ editId: l.id, routeId: l.routeId, date: l.date, boatId: l.boatId || '',
  holderType: l.holderType === 'agent' ? 'agent' : 'office', holderName: l.holderType === 'agent' && l.holderId ? names.agent.get(l.holderId)?.name || l.holderId : '',
  fixed: l.subName !== 'any', minCap: String(Math.max(0, Math.trunc(l.qty || 0))), capTouched: true, expiry: l.expiry || '', reason: l.reason || '' });
/** a boat row's words (legacy bookingV2BoatLockModal boatRows): the server's ok / why / placed route */
export function boatRowLabel(o: BoatOption, names: Names, tr: (s: string) => string = (s) => s): string {
  if (o.own) return 'ลำที่กันไว้ตอนนี้';
  if (o.ok) return 'ว่าง · ' + (o.placed_route_id ? tr('วางไว้ที่') + ' ' + routeName(names, o.placed_route_id) : tr('ยังไม่ได้วางเส้นทาง'));
  return o.why?.message || o.why?.code || '';
}
/** legacy bookingV2BoatLockSubmit (ops/30): the alert, or the request (`flags`: change_boat_anyway after the question) */
export function holdReq(f: HoldForm, names: Names, l: Lock | null, flags: Record<string, unknown> = {}): Problem | { req: LockReq } {
  if (!f.routeId) return { alert: 'Choose a route' };
  if (!f.date) return { alert: 'Choose a date' };
  if (!f.boatId) return { alert: 'Choose a boat' };
  if (!f.expiry) return { alert: 'Expiry date is required for a whole-boat hold' };
  if (f.expiry > f.date) return { alert: 'Expiry must be on or before the travel date' };
  const cap = Math.max(0, parseInt(String(f.minCap), 10) || 0);
  if (cap <= 0) return { alert: 'Enter the minimum seats promised' };
  const h = holderBody(names, f.holderType, f.holderName); if ('alert' in h) return h;
  const body: Record<string, unknown> = { route_id: f.routeId, service_date: f.date, boat_id: f.boatId, pax: cap,
    boat_deal: f.fixed === false ? 'any' : 'fixed', expiry: f.expiry, ...h.body };
  if (f.reason != null) body.reason = f.reason;
  if (!l) return { req: P('/v1/seat-locks', body) };
  return { req: W('PATCH', '/v1/seat-locks/' + E(l.id), l.version, { ...body, ...flags }) };
}
/** legacy bookingV2BoatLockSwapGo: the free boats (not this one), the prompt, the request */
export const swapFree = (opts: BoatOption[], l: Lock) => opts.filter((b) => b.ok && b.boat_id !== l.boatId);
export function swapPrompt(boat: string, free: BoatOption[], min: number): string {
  const lines = free.map((b, i) => (i + 1) + ') ' + b.name + ' - ' + b.capacity + ' seats' + (b.capacity < min ? '  [below promised ' + min + ']' : '')).join('\n');
  return 'Swap ' + boat + ' to which boat?\n\n' + lines + '\n\nType the number:';
}
export const swapReq = (l: Lock, boatId: string, flags: Record<string, unknown> = {}): LockReq => W('PATCH', '/v1/seat-locks/' + E(l.id), l.version, { boat_id: boatId, ...flags });
/** the server's "do it anyway" questions on a hold (ops/30 HOLD_ASK) */
export const HOLD_ANYWAY: Record<string, string> = { fixed_boat: 'change_boat_anyway' };

/* ── history (legacy bookingV2LockHistoryHtml, its lines from GET …/log) ── */
export interface LogEvent { id?: number; lock_id?: string | null; type: string; qty?: number | null; trip_date?: string | null; note?: string | null; day?: string; at?: string | null; by?: string | null }
/** where a lock's lines are: its own log (a bulk lock: the group's) and each sub-group row's */
export function historyPaths(l: Lock, all: Lock[]): { lockId: string; path: string }[] {
  const out = [{ lockId: l.id, path: (l.isGroup ? '/v1/seat-lock-groups/' : '/v1/seat-locks/') + E(l.id) + '/log' }];
  for (const k of children(all, l.id)) for (const id of [...new Set(Object.values(k.ids))]) out.push({ lockId: k.id, path: '/v1/seat-locks/' + E(id) + '/log' });
  return out;
}
const HT: Record<string, [string, string]> = { release: ['ปล่อยที่นั่ง', '#A32D2D'], 'release-round': ['ปล่อยรอบ', '#A32D2D'], add: ['เพิ่มที่นั่ง', '#0F6E56'],
  expire: ['หมดอายุ', '#64748B'], reactivate: ['เปิดใหม่', '#64748B'] };
export interface HistoryRow { what: string; color: string; sub: string; when: string }
/** the window's lines: newest first, 40 at most · `logs` = each lock's events (its own, then its sub-groups') */
export function historyRows(l: Lock, all: Lock[], logs: Record<string, LogEvent[]>): HistoryRow[] {
  const rows: { l: Lock; e: LogEvent; i: number }[] = [];
  [l, ...children(all, l.id)].forEach((x) => (logs[x.id] || []).forEach((e, i) => { if (e && HT[e.type]) rows.push({ l: x, e, i }); }));
  const key = (r: (typeof rows)[number]) => String(r.e.at || ((r.e.day || '') + 'T99')) + '|' + String(r.i).padStart(5, '0');
  rows.sort((a, b) => key(b).localeCompare(key(a)));
  const pad = (n: number) => String(n).padStart(2, '0');
  const tm = (e: LogEvent) => {
    if (!e.at) return e.day || '';
    const d = new Date(e.at); if (isNaN(d.getTime())) return e.day || '';
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  };
  return rows.slice(0, 40).map(({ l: x, e }) => {
    const t = HT[e.type];
    return { what: t[0] + (e.qty ? ' ' + e.qty + ' ที่' : '') + (e.trip_date ? ' · รอบ ' + e.trip_date : ''), color: t[1], sub: x.parentId ? x.subName || 'ย่อย' : '',
      when: tm(e) + (e.by ? ' · ' + e.by : '') + (e.note ? ' · ' + e.note : '') };
  });
}

/* ── the sweep list (legacy §lkSweep window, GET /v1/seat-locks/sweep) ── */
export interface SweepRow { lock_id?: string | null; group_id?: string | null; parent_id?: string | null; sub_name?: string | null; agent_id?: string | null; holder_type?: string | null;
  service_date?: string | null; route_id?: string | null; qty?: number; used?: number; live?: number; diff?: number; vcs?: string[]; alloc?: number; over?: number }
export interface SweepFull { rows?: SweepRow[]; over?: SweepRow[]; locks?: number; n_bad?: number; n_over?: number; seats?: number; seats_moved?: number; seats_dead?: number; seats_over?: number }
/** a sweep row's name (ops/30 bookingV2LockSweep nameOf): the lock it names (a bulk lock's departure: its lock), else the raw holder */
export function sweepName(r: SweepRow, all: Lock[], names: Names): string {
  const id = r.lock_id || r.group_id || '';
  const L = all.find((x) => x.id === id) || all.find((x) => !x.parentId === !r.parent_id && Object.values(x.ids).includes(id)) || null;
  const nm = L ? holderName(names, L) : (r.agent_id || (r.holder_type === 'global' ? 'Global pool' : 'Office hold'));
  return nm + ((r.parent_id || L?.parentId) ? ' · ' + ((L && L.subName) || r.sub_name || 'ย่อย') : '');
}
export function sweepFixAsk(S: SweepFull): string {
  return 'คืนที่นั่งที่ไม่มีใบจองรออยู่ กลับเข้าล็อคทั้งหมด?\n\n'
    + (+(S.n_bad ?? 0) || 0) + ' ล็อค · ' + (+(S.seats ?? 0) || 0) + ' ที่\n'
    + '· ใบย้ายวันไปแล้ว ' + (+(S.seats_moved ?? 0) || 0) + ' ที่\n'
    + '· ใบยกเลิกไปแล้ว ' + (+(S.seats_dead ?? 0) || 0) + ' ที่\n\n'
    + 'จำนวนที่กันไว้ (qty) ไม่เปลี่ยน · แก้เฉพาะตัวนับที่ใช้ไป';
}
export const sweepFixReq = (): LockReq => P('/v1/seat-locks/sweep/fix', {});
export const sweepFixDone = (r: unknown) => { const a = (r || {}) as { seats?: number; locks?: number }; return 'คืนแล้ว ' + (+(a.seats ?? 0) || 0) + ' ที่ จาก ' + (+(a.locks ?? 0) || 0) + ' ล็อค'; };
