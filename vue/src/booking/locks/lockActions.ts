/* §vue4c · The Seat Locks tab's writes, one legacy action at a time, each the server command legacy's ops adapter sends
   (allotment_v2/js/ops/30-ops-locks.js): the same method, path, If-Match (the version read) and body, legacy's own question
   before it and legacy's words after it. Server first: nothing on screen changes until the server says yes; then every screen
   reads again (api.wrote). A refusal is the server's red toast (api.fail) and changes nothing. What may be done is the
   server's to say: a number the dialog shows as its ceiling is the server's own figure for that lock (sub_group_room,
   allocated_pax, drawn_pax), and the server judges the write again (409 below_floor, seats_short, no_free_seats).

     Release a round          POST /v1/seat-locks/{day row}/release-departure        If-Match, {}
     Release overdue of a day POST /v1/seat-locks/release-overdue                    {service_date}
     Confirm pending seats    POST /v1/seat-locks/{day row}/confirm-pending          If-Match, {}
     + seats                  POST /v1/seat-locks/{id}/add                            If-Match, {pax, note?, auto_adjust? , pending?}
                              POST /v1/seat-lock-groups/{id}/add (a bulk lock)        If-Match, {pax, note?, pending?}
                              a bulk lock's sub-group: one /add per departure from today on
     Release seats (คืน)      POST /v1/seat-locks/{id}/release                        If-Match, {pax}
                              POST /v1/seat-lock-groups/{id}/release (a bulk lock)   If-Match, {pax}
                              a bulk lock's sub-group: one /release per departure from today on
     Release a whole-boat hold POST /v1/seat-locks/{id}/release                       If-Match, {}
   §vue4d · the forms (new / edit lock, holds, sub-groups, history, sweep) build their requests in lockForms.ts and send them
   through runLock below; a hold's 409 fixed_boat is asked and resent with change_boat_anyway (sendAnyway).
*/
import { api, todayTh } from '../../core/api';
import { poolHold, spans, kidDated, overdue as isOverdue, locksOnDate, type Lock } from './locks';

const E = encodeURIComponent;

/** one request · `version` set: sent as If-Match through laOps.call (ops/30 W), else a plain laOps.post */
export interface LockReq { method: 'POST' | 'PATCH'; path: string; version?: number | null; ifMatch: boolean; body: Record<string, unknown> }
const W = (method: LockReq['method'], path: string, version: number | null | undefined, body: Record<string, unknown> = {}): LockReq =>
  ({ method, path, version: version ?? null, ifMatch: true, body });

/** the version of one day's row (ops/30 ver): that day's, else the lock's own */
export const verOf = (l: Lock, date: string) => (date && l.vers[date] != null ? l.vers[date] : l.version);
const isGroup = (l: Lock) => l.isGroup;
const lockPath = (l: Lock) => (isGroup(l) ? '/v1/seat-lock-groups/' : '/v1/seat-locks/') + E(l.id);
const onBulkChild = (l: Lock) => !!(l.parentId && l.scope === 'bulk');
/** the departures of a bulk sub-group that can still change: today on (ops/30 eachDay) */
export const daysAhead = (l: Lock, today: string) => Object.keys(l.ids).filter((d) => d >= today).sort();

/* ── release one round (legacy bookingV2LockReleaseRoundGo) ── */
export function releaseRoundAsk(holder: string, date: string, seats: number, bulk: boolean): string {
  return 'ปล่อยที่นั่งของรอบนี้คืนเข้า pool\n\n' + holder + ' · ' + date + ' · ' + seats + ' ที่'
    + '\n\nที่นั่งจะกลับไปขายให้ใครก็ได้ทันที' + (bulk ? '\nรอบอื่นของล็อกนี้ไม่กระทบ' : '') + '\n\nยืนยัน?';
}
export function releaseRoundReq(l: Lock, date: string): LockReq | null {
  const id = l.ids[date];
  return id ? W('POST', '/v1/seat-locks/' + E(id) + '/release-departure', verOf(l, date)) : null;
}

/* ── release every overdue lock of a day (legacy bookingV2LockReleaseOverdueGo) ── */
/** legacy bookingV2LockOverdueOn: every route's top-level lock of the day that is overdue and still holds seats (the server
    releases them all, whatever page asks) */
export function overdueOn(all: Lock[], day: string, now: number): { locks: number; seats: number } {
  const list = locksOnDate(all, day).filter((l) => !l.parentId && isOverdue(l, day, now) && poolHold(l, all, day) > 0);
  return { locks: list.length, seats: list.reduce((a, l) => a + poolHold(l, all, day), 0) };
}
export function releaseOverdueAsk(day: string, locks: number, seats: number): string {
  return 'ปล่อยที่นั่งของทุกล็อกที่เลยกำหนดในวันนี้\n\n' + day + ' · ' + locks + ' ล็อก · ' + seats + ' ที่'
    + '\n\nที่นั่งทั้งหมดจะกลับไปขายให้ใครก็ได้ทันที\nล็อกที่ยังไม่ถึงกำหนดไม่กระทบ\n\nยืนยัน?';
}
export const releaseOverdueReq = (day: string): LockReq => ({ method: 'POST', path: '/v1/seat-locks/release-overdue', ifMatch: false, body: { service_date: day } });

/* ── pending seats → held (legacy bookingV2LockPendConfirmGo) ── */
export function confirmPendingReq(l: Lock, date: string): LockReq | null {
  const id = l.ids[date];
  return id ? W('POST', '/v1/seat-locks/' + E(id) + '/confirm-pending', verOf(l, date)) : null;
}
export const NO_FREE_SEATS = 'No free seats on this trip yet - the lock stays pending';

/* ── + seats (legacy bookingV2LockAddSubmit) ── */
export type PendMode = 'split' | 'all';
/** the alert legacy gives before sending, or '' */
export const addProblem = (add: string | number) => ((parseInt(String(add), 10) || 0) <= 0 ? 'ใส่จำนวนที่จะเพิ่ม' : '');
export function addReqs(l: Lock, add: string | number, note: string, mode: PendMode | null, today: string): LockReq[] {
  const n = parseInt(String(add), 10) || 0;
  if (isGroup(l)) return [W('POST', lockPath(l) + '/add', l.version, { pax: n, ...(note ? { note: String(note) } : {}), ...(mode ? { pending: mode } : {}) })];
  const one = (id: string, v: number | null | undefined) => {
    const b: Record<string, unknown> = { pax: n };
    if (note) b.note = String(note);
    if (mode) b.pending = mode;
    if (l.parentId) b.auto_adjust = true;   // a sub-group short of its parent's room grows the parent (autoAdjustedMsg)
    return W('POST', '/v1/seat-locks/' + E(id) + '/add', v, b);
  };
  if (onBulkChild(l)) return daysAhead(l, today).map((d) => one(l.ids[d], l.vers[d]));
  return [one(l.id, l.version)];
}
/** the answer's "the parent grew" alert (ops/30 autoAdjusted), or '' */
export function autoAdjustedMsg(r: unknown): string {
  const a = (r || {}) as { adjusted_pax?: number; adjusted_parent?: { pending_pax?: number } };
  const n = +(a.adjusted_pax ?? 0);
  if (!(n > 0)) return '';
  const pend = +(a.adjusted_parent?.pending_pax ?? 0) || 0;
  return 'ที่นั่งในล็อกแม่ไม่พอ · เพิ่มที่นั่งให้ล็อกแม่อัตโนมัติ ' + n + ' ที่'
    + (pend > 0 ? '\n\nเรือว่างไม่พอ · รอที่ว่าง (Pending) ' + pend + ' ที่\nกด "ยืนยัน" ที่ล็อกแม่เมื่อมีที่ว่าง' : '');
}

/* ── 409 seats_short → legacy's "ที่นั่งว่างไม่พอ" dialog (ops/30 askPending) ── */
export interface ShortDay { date: string; free: number; want: number; short: number }
export function shortOf(e: unknown): ShortDay[] | null {
  const r = (e || {}) as { status?: number; code?: string; body?: { short?: { service_date?: string; free?: number; want?: number; short?: number }[] } };
  if (r.code !== 'seats_short') return null;
  return (r.body?.short ?? []).map((x) => ({ date: String(x.service_date || ''), free: +(x.free ?? 0) || 0, want: +(x.want ?? 0) || 0, short: +(x.short ?? 0) || 0 }));
}
/** the dialog's words (legacy bookingV2LkPendAskModal) */
export function pendAskView(kind: 'create' | 'add' | 'edit', short: ShortDay[]) {
  const one = short.length === 1 ? short[0] : null;
  return {
    one,
    splitLbl: one ? (one.free > 0 ? `ล็อก ${one.free} ที่ทันที · อีก ${one.short} ที่เป็น Pending` : `Pending ทั้ง ${one.want} ที่ · รอที่ว่าง`) : 'ล็อกเท่าที่ว่างของแต่ละรอบ · ส่วนที่ขาดเป็น Pending',
    allLbl: one ? `Pending ทั้ง ${one.want} ที่ · ไม่แบ่ง` : 'รอบที่ไม่พอ Pending ทั้งจำนวน · ไม่แบ่ง',
    showAll: kind === 'create' && !(one && one.free <= 0),
  };
}

/* ── release seats, the whole lock (legacy bookingV2LockReleaseConfirm → bookingV2ReleaseModalCommit) ── */
/** the dialog's ceiling: what the server lets go (seat-lock-service release / releaseGroup): a top-level lock its seats in no
    sub-group less what it drew itself (qty − allocated_pax − drawn_pax), a bulk lock the tightest open departure, a sub-group its
    seats less what it drew (a bulk one: the tightest departure from today on) · all the server's figures */
export function releaseMax(l: Lock, today: string): number {
  if (l.status !== 'active') return 0;
  const room = (d: string) => Math.max(0, l.qty - (l.parentId ? 0 : +(l.srv.alloc[d] ?? 0) || 0) - (+(l.srv.drawn[d] ?? 0) || 0));
  let days: string[];
  if (l.parentId) days = spans(l) ? daysAhead(l, today) : [l.date];
  else days = spans(l) ? l.days.filter((d) => !l.releasedDates.includes(d)) : [l.date];
  return days.length ? Math.min(...days.map(room)) : 0;
}
/** the line under the number (legacy §lkSubDay scopeTxt) · wide = a bulk lock (every day of its range) */
export function releaseScope(l: Lock): { text: string; wide: boolean } {
  if (spans(l)) return { text: 'ลดทุกวันในช่วง ' + l.dateFrom + ' → ' + (l.dateTo || l.dateFrom) + ' · ถ้าจะคืนแค่วันเดียว ใช้ปุ่ม "ปล่อยรอบ" ในหน้า By trip date', wide: true };
  if (kidDated(l)) return { text: 'คืนเฉพาะวันที่ ' + l.date + ' · วันอื่นไม่กระทบ', wide: false };
  return { text: '', wide: false };
}
export function releaseReqs(l: Lock, n: number, today: string): LockReq[] {
  if (onBulkChild(l)) return daysAhead(l, today).map((d) => W('POST', '/v1/seat-locks/' + E(l.ids[d]) + '/release', l.vers[d], { pax: n }));
  return [W('POST', lockPath(l) + '/release', l.version, { pax: n })];
}

/* ── a whole-boat hold (legacy bookingV2BoatLockReleaseGo) ── */
export function boatReleaseAsk(boat: string, cap: number, date: string): string {
  return 'Release the whole-boat hold?\n\n' + boat + ' (' + cap + ' seats) on ' + date
    + '\n\nThe boat goes back into the seat pool immediately and anyone can book it.';
}
export const boatReleaseReq = (l: Lock): LockReq => W('POST', '/v1/seat-locks/' + E(l.id) + '/release', l.version);

/* ── sending ── */
export type LockOutcome<T> = { ok: true; answer: T } | { ok: false; error: unknown; short: ShortDay[] | null; declined?: boolean };
const sendOne = (r: LockReq) => (r.ifMatch ? api.lockWrite<unknown>(r.method, r.path, r.version, r.body) : api.post<unknown>(r.path, r.body));
/** §vue4d · ops/00 O.anyway: a 409 whose code names a "do it anyway" flag asks the server's own message (window.confirm); OK resends
    the same request with the flag, Cancel sends nothing more */
export async function sendAnyway(r: LockReq, rules: Record<string, string>): Promise<unknown> {
  const flags: Record<string, boolean> = {};
  for (;;) {
    try { return await sendOne({ ...r, body: { ...r.body, ...flags } }); } catch (e) {
      const x = e as { status?: number; code?: string; message?: string; declined?: boolean };
      const flag = x?.status === 409 ? rules[String(x.code || '')] : undefined;
      if (!flag || flags[flag]) throw e;
      if (!window.confirm(String(x.message || ''))) { x.declined = true; throw e; }
      flags[flag] = true;
    }
  }
}
/** the requests of one click, in order, through the write queue (ops/30 go). A yes: every screen reads again. A refusal: the
    server's red toast, unless the caller handles it (seats_short → its dialog; `quiet` codes → the caller's own words; a "do it
    anyway" question answered Cancel → nothing more); when part of a several-request click went through, the screen reads again
    too, so it never keeps a guess. `anyway`: code → flag (sendAnyway). */
export async function runLock<T = unknown>(title: string, reqs: LockReq[], o: { onShort?: boolean; quiet?: string[]; anyway?: Record<string, string> } = {}): Promise<LockOutcome<T>> {
  let done = 0;
  try {
    const answer = await api.queue(async () => {
      let last: unknown = null;
      for (const r of reqs) { last = await (o.anyway ? sendAnyway(r, o.anyway) : sendOne(r)); done++; }
      return last;
    });
    api.wrote('seat_lock');
    return { ok: true, answer: answer as T };
  } catch (e) {
    const short = o.onShort ? shortOf(e) : null;
    const code = String((e as { code?: string })?.code || '');
    const declined = !!(e as { declined?: boolean })?.declined;
    if (declined) { if (done > 0) api.wrote('seat_lock'); return { ok: false, error: e, short: null, declined }; }
    if (!short && !(o.quiet || []).includes(code)) api.fail(title, e);
    if (done > 0) api.wrote('seat_lock');
    return { ok: false, error: e, short };
  }
}

/** today in Thailand, as the server's "from today on" (ops O.today) */
export const lockToday = () => todayTh();
