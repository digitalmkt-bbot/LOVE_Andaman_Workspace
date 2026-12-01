/* §vue7c · the van writes of By trip's Van mode, sent as legacy's adapter sends them (ops/34-ops-vans.js, ops/36-ops-day-actions.js
   bookingV2SetPickupFinal): the paths and bodies are vans.ts's; the questions, refusal toasts and warnings are legacy's words.
   Server first: nothing on screen changes until the server has said yes and the day is read again (the tab's `done`). A refusal is the
   server's own message in the red toast; nothing changes. Day-of writes: no If-Match. After a yes laOps.wrote(kind): 'van-group' for a
   van-group write, 'trip-ops' for a trip's own (every screen reads again; legacy By trip re-reads its van groups on its next draw). */
import { api } from '../../core/api';
import { failCode } from './boats';
import {
  addMembersBody, clearRouteBody, clearSeqBody, finalBody, groupPath, groupTimeBody, newGroupBody, orderMembers, partsBody, QV, returnBody,
  sameVanBody, tripPath, typedWindow, vanBody, VG, zoneOrderBody, type Member, type PickupWin, type SelfArrive, type SrvPart,
} from './vans';

/** what a van write needs from the page · swapped in unit tests */
export interface VanIO {
  call(method: string, path: string, body?: unknown): Promise<unknown>;
  post(path: string, body?: unknown): Promise<unknown>;
  patch(path: string, body?: unknown): Promise<unknown>;
  del(path: string): Promise<unknown>;
  get(path: string): Promise<unknown>;
  queue<T>(fn: () => Promise<T>): Promise<T>;
  fail(title: string, e: unknown): void;
  toast(o: { kind: 'success' | 'error' | 'pending' | 'neutral'; title: string; status?: string; sub?: string; dur?: number }): void;
  wrote(kind: string): void;
  confirm(msg: string): boolean;
  /** legacy laAskSheet (ok / no / cancel) → 'yes' | 'no' | null */
  ask(o: { title: string; body: string; okLabel: string; noLabel: string; cancelLabel: string; color: string }): Promise<'yes' | 'no' | null>;
  /** laOps.pickupWindow (00-ops-pickup.js): the one reader of a typed pickup */
  pickupWindow(text: string): PickupWin | null;
}
export function pageIO(): VanIO {
  return {
    call: (m, p, b) => api.call(m, p, b),
    post: (p, b) => api.post(p, b),
    patch: (p, b) => api.patch(p, b),
    del: (p) => api.del(p),
    get: (p) => api.get(p),
    queue: (fn) => api.queue(fn),
    fail: (t, e) => api.fail(t, e),
    toast: (o) => api.toast(o),
    wrote: (k) => api.wrote(k),
    confirm: (m) => window.confirm(m),
    ask: (o) => new Promise((res) => {
      if (typeof window.laAskSheet !== 'function') { res(window.confirm(o.title + '\n\n' + o.body) ? 'yes' : null); return; }
      window.laAskSheet({ title: o.title, body: o.body, okLabel: o.okLabel, color: o.color, noLabel: o.noLabel, cancelLabel: o.cancelLabel,
        onYes: () => res('yes'), onNo: () => res('no'), onCancel: () => res(null) });
    }),
    pickupWindow: (t) => { try { return window.laOps?.pickupWindow ? window.laOps.pickupWindow(t) : null; } catch { return null; } },
  };
}

const codeOf = (e: unknown): string => String((e as { code?: string } | null)?.code || '');
/** ops/34 refuse(): a refusal decided before any request */
export function refuse(io: VanIO, title: string, sub: string): false {
  io.toast({ kind: 'error', title, status: 'REFUSED', sub: sub || '', dur: 7000 });
  return false;
}
/** ops/34 warn(): the server's warnings on a group answer (van_in_other_group) as an info toast, not a failure */
function warn(io: VanIO, g: unknown): void {
  ((g as { warnings?: { message?: string; code?: string }[] } | null)?.warnings || []).forEach((w) => {
    io.toast({ kind: 'neutral', title: 'Van is on another round', status: 'INFO', sub: (w && (w.message || w.code)) || '', dur: 8000 });
  });
}
async function send(io: VanIO, title: string, kind: string, fn: () => Promise<unknown>): Promise<boolean> {
  try {
    const g = await io.queue(fn);
    warn(io, g);
    io.wrote(kind);
    return true;
  } catch (e) { io.fail(title + ' · ' + failCode(e), e); return false; }
}

/** the ticked rows grouped (legacy bookingV2VanGroupSelected): the members in tick order, the target group ('new' or its server id),
    and the self-arrive bookings among them, which legacy asks about first (§selfAsk) */
export interface Ticked { date: string; rid: string; zone: string; target: string; members: Member[]; selfLines: string[] }
export async function groupSelected(io: VanIO, t: Ticked): Promise<boolean> {
  if (!t.members.length) return false;
  let self: SelfArrive = '';
  if (t.selfLines.length) {
    const a = await io.ask({ title: QV.selfTitle(t.selfLines.length), body: QV.selfBody(t.selfLines), okLabel: 'ส่งกลับอย่างเดียว', color: '#5B289A',
      noLabel: 'เอาติ๊กออก · ให้รถไปรับ', cancelLabel: 'ยกเลิก ไม่จับกรุ๊ป' });
    if (!a) return false;
    self = a === 'yes' ? 'return_only' : 'clear';
  }
  return send(io, 'Group not created', 'van-group', () => (t.target === 'new'
    ? io.post(VG, newGroupBody(t.date, t.rid, t.zone, t.members, self))
    : io.post(groupPath(t.target) + '/members', addMembersBody(t.members, self))));
}
/** the group bar's van (legacy bookingV2VanGroupSetVan → saveVan, a group the server has: PATCH {van_id}) */
export async function setVan(io: VanIO, sid: string, van: string): Promise<boolean> {
  if (!sid) return refuse(io, 'Van not assigned', 'No group selected');
  return send(io, 'Van not assigned', 'van-group', () => io.patch(groupPath(sid), vanBody(van)));
}
/** the group bar's time box (legacy bookingV2VanGroupSetTime, on every key): only a whole pickup is sent; nothing for a half-typed one.
    `null` = nothing sent. The write kind is told when the box is left (see `typed`), so the day is not read again under the typing. */
export async function setGroupTime(io: VanIO, sid: string, text: string): Promise<boolean | null> {
  if (!sid) return refuse(io, 'Pickup time not saved', 'The van group is not on operation-backend yet · reload the day');
  const w = typedWindow(io.pickupWindow(text));
  if (w === null) return null;
  try { const g = await io.queue(() => io.patch(groupPath(sid), groupTimeBody(w))); warn(io, g); return true; } catch (e) { io.fail('Pickup time not saved · ' + failCode(e), e); return false; }
}
/** legacy bookingV2VanGroupSetReturn (dayCmd: then the day is read again) */
export async function setGroupReturn(io: VanIO, sid: string, van: string): Promise<boolean> {
  if (!sid) return refuse(io, 'Return van not set', 'This group is not on operation-backend yet');
  return send(io, 'Return van not set', 'van-group', () => io.patch(groupPath(sid), returnBody(van)));
}
/** ✕ legacy bookingV2VanGroupDisband (no question, as legacy) */
export async function disband(io: VanIO, sid: string): Promise<boolean> {
  if (!sid) return refuse(io, 'Disband not done', 'The van group is not on operation-backend yet · reload the day');
  return send(io, 'Disband not done', 'van-group', () => io.del(groupPath(sid)));
}
/** ↻ legacy bookingV2VanGroupClearSeq: back to pickup time order */
export async function clearSeq(io: VanIO, sid: string): Promise<boolean> {
  if (!sid) return refuse(io, 'Pickup order not cleared', 'This group is not on operation-backend yet');
  return send(io, 'Pickup order not cleared', 'van-group', () => io.call('PUT', groupPath(sid) + '/order', clearSeqBody()));
}
/** Save (legacy bookingV2VanGroupSave): per group, the ticked rows first in tick order, then its other members as the server lists them */
export async function saveOrder(io: VanIO, jobs: { sid: string; ticked: Member[]; current: Member[] }[] | string): Promise<boolean> {
  if (typeof jobs === 'string') return refuse(io, 'Pickup order not saved', jobs);
  if (!jobs.length) return false;
  if (jobs.some((j) => !j.sid)) return refuse(io, 'Pickup order not saved', QV.notSaved);
  return send(io, 'Pickup order not saved', 'van-group', async () => {
    for (const j of jobs) await io.call('PUT', groupPath(j.sid) + '/order', { members: orderMembers(j.ticked, j.current) });
    return null;
  });
}
/** the drag order of a zone's groups (legacy bookingV2GrpOrderSet): sent first, shown when the server has it · stale_version → read again */
export async function zoneOrder(io: VanIO, date: string, rid: string, zone: string, ids: string[], version: number | null): Promise<boolean | 'stale'> {
  if (ids.some((x) => !x)) return refuse(io, 'Group order not saved', QV.notSaved);
  try {
    await io.queue(() => io.call('PUT', VG + '/order', zoneOrderBody(date, rid, zone, ids, version)));
    io.wrote('van-group');
    return true;
  } catch (e) {
    if (codeOf(e) === 'stale_version') { io.fail('Group order not saved: it was changed by someone else, the saved order is shown', e); return 'stale'; }
    io.fail('Group order not saved · ' + failCode(e), e);
    return false;
  }
}
/** ล้าง (legacy bookingV2VanClearRoute): its question with the number of bookings on a van, then POST …/clear */
export async function clearRoute(io: VanIO, date: string, rid: string, n: number): Promise<boolean> {
  if (!n) return false;
  if (!io.confirm(QV.clearRoute(date, n))) return false;
  return send(io, 'Vans not cleared', 'van-group', () => io.post(VG + '/clear', clearRouteBody(date, rid)));
}

/* ── a trip's own (PATCH /operations/trip-ops/{trip_id}) ── */

/** a row's time box (legacy bookingV2SetPickupFinal, ops/36): a whole pickup only · null = nothing sent */
export async function setFinal(io: VanIO, tripId: string, text: string): Promise<boolean | null> {
  const w = typedWindow(io.pickupWindow(text));
  if (w === null) return null;
  try { await io.queue(() => io.call('PATCH', tripPath(tripId), finalBody(w, text))); return true; } catch (e) { io.fail('Pickup time not saved', e); return false; }
}
/** ops/34 tripPatch with van_parts: the booking is read first (its parts and their version), then the whole list goes back with one part changed */
async function partsPatch(io: VanIO, bookingId: string, tripId: string, title: string,
  change: { ret: { idx: number; van: string | null } | null; pick: { idx: number; text: string } | null }): Promise<boolean | null> {
  let w = null as ReturnType<typeof typedWindow>;
  if (change.pick) { w = typedWindow(io.pickupWindow(change.pick.text)); if (w === null) return null; }
  try {
    await io.queue(async () => {
      const bk = await io.get('/v1/bookings/' + encodeURIComponent(bookingId)) as { trips?: { id: string; operations?: { van_parts?: SrvPart[]; van_parts_version?: number | null } }[] } | null;
      const trip = (bk?.trips || []).find((x) => x && x.id === tripId);
      const body = partsBody(trip?.operations?.van_parts || [], trip?.operations?.van_parts_version, change.ret,
        change.pick && w ? { idx: change.pick.idx, w, text: String(change.pick.text == null ? '' : change.pick.text).trim() || null } : null);
      if (body === 'part_missing') throw Object.assign(new Error('The selected split part no longer exists'), { code: 'part_missing' });
      return io.call('PATCH', tripPath(tripId), body);
    });
    return true;
  } catch (e) {
    if (codeOf(e) === 'part_missing') return refuse(io, title, (e as Error).message);
    if (codeOf(e) === 'stale_version') { io.fail(title + ': the van parts were changed by someone else, the saved ones are shown', e); return false; }
    io.fail(title + ' · ' + failCode(e), e);
    return false;
  }
}
/** a row's return van (legacy bookingV2AssignVanReturn / …Split, bookingV2NtRetSel): part `idx` (0 = the booking's main part) */
export async function setRowReturn(io: VanIO, bookingId: string, tripId: string, idx: number, van: string, closed: string): Promise<boolean> {
  if (closed) return refuse(io, 'Return van not set', 'This booking is ' + closed);
  const r = await partsPatch(io, bookingId, tripId, 'Return van not set', { ret: { idx, van: van || null }, pick: null });
  if (r) io.wrote('trip-ops');
  return !!r;
}
/** a split row's own pickup time (legacy bookingV2SetSplitPickTime): that part's pick_time through the parts list · null = nothing sent */
export async function setPartTime(io: VanIO, bookingId: string, tripId: string, idx: number, text: string, closed: string): Promise<boolean | null> {
  if (closed) return refuse(io, 'Pickup time not saved', 'This booking is ' + closed);
  return partsPatch(io, bookingId, tripId, 'Pickup time not saved', { ret: null, pick: { idx, text } });
}
/** ↩ กลับคันเดิม on / off (legacy bookingV2SetReturnSameVan) */
export async function setSameVan(io: VanIO, tripId: string, on: boolean, closed: string): Promise<boolean> {
  if (closed) return refuse(io, 'Same van not set', 'This booking is ' + closed);
  return send(io, 'Same van not set', 'trip-ops', () => io.call('PATCH', tripPath(tripId), sameVanBody(on)));
}
/** รวม (legacy bookingV2VanUnsplit → POST …/van-unsplit): the server merges the parts; its warnings are info toasts */
export async function vanUnsplit(io: VanIO, tripId: string): Promise<boolean> {
  try {
    const j = await io.queue(() => io.post(tripPath(tripId) + '/van-unsplit', {}));
    ((j as { warnings?: unknown[] } | null)?.warnings || []).forEach((w) => {
      const code = (w && ((w as { code?: string }).code || (w as { message?: string }).message)) || w;
      if (code === 'child_without_adult') return;
      io.toast({ kind: 'neutral', title: 'Merge not done', status: 'INFO', sub: String((w as { message?: string })?.message || code), dur: 8000 });
    });
    io.wrote('trip-ops');
    return true;
  } catch (e) { io.fail('Merge not done · ' + failCode(e), e); return false; }
}
