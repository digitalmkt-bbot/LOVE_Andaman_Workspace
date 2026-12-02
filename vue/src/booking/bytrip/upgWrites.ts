/* §vue7g · By trip's last editors, sent as legacy's adapters send them:
     ⤴ whole van   (ops/34 bookingV2UpgVanApply(true))  → POST /operations/van-groups/{id}/upgrade {to_route_id, reason, charge[, pickup_time…]}
                   (ops/34 bookingV2VanUpgUndo)          → POST /operations/van-groups/{id}/upgrade/undo {}
                     409 route_closed / not_enough_seats ({needed, free}) → legacy's blocked sheet (bkUpgUndoBlocked) instead of a red toast
     pickup zone   (ops/74 bookingV2ZonePickConfirm)     → PATCH /v1/bookings/{id} {pickup_area_id, refresh_pickup_times?, follow_zone?} with If-Match
                   its preview                           → GET /v1/bookings/{id}/pickup-area-plan?pickup_area_id=
     ⇆ boat split  (ops/37 bookingV2BoatSplitApply)      → PATCH /operations/trip-ops/{trip} {boat_id} | {boat_splits} (boatWrites.setBoat: the
                                                           guaranteed-boat and boat_full questions as legacy's) · no If-Match (day-of)
                   ⚡ เกลี่ยอัตโนมัติ                       → POST /v1/bookings/{id}/trips/{trip}/boat-split/fill {parts} (a read; legacy spreads in the browser)
     ⤴ Upgrade     (ops/40 laOpsBookingAction 'upgrade') → POST /v1/bookings/{id}/upgrade {trip_id, to_route_id, reason, charge[, kind, boat_id]} with If-Match
                   (ops/40 bookingV2UpgUndo)             → POST /v1/bookings/{id}/upgrade/undo {trip_id} with If-Match; 409s → the blocked sheet
   Server first: nothing on screen changes until the server says yes and the tab reads the day again; a refusal is the server's message in the
   red toast and the dialog stays open with what was typed. */
import { api } from '../../core/api';
import { failCode } from './boats';
import { setBoat, type BoatCtx, type BoatIO } from './boatWrites';
import { command } from '../detail/actions';
import type { DetailBooking } from '../detail/types';
import {
  bsBody, bsSum, fillApply, fillBody, fillPath, planOf, planPath, upgBody, vanUndoPath, vanUpgBody, vanUpgPath, zonePickBody,
  type BsForm, type UpgForm, type VanUpgForm, type ZonePickForm, type ZonePlan,
} from './upgrades';
import type { SrvBooking } from './types';

/** what these writes need from the page · swapped in unit tests */
export interface UpgIO {
  get(path: string, q?: Record<string, unknown>): Promise<unknown>;
  post(path: string, body?: unknown): Promise<unknown>;
  bookingWrite(method: string, path: string, bk: { opsId?: string; opsVersion?: number }, body?: unknown): Promise<unknown>;
  queue<T>(fn: () => Promise<T>): Promise<T>;
  fail(title: string, e: unknown): void;
  toast(o: { kind: 'success' | 'error' | 'pending' | 'neutral'; title: string; id?: string; status?: string; sub?: string; dur?: number }): void;
  wrote(kind: string): void;
  pickupWindow(text: string): { pickupTime?: string; pickupTimeEnd?: string; pickupAtPier?: boolean } | null;
}
export function pageIO(): UpgIO {
  return {
    get: (p, q) => api.get(p, q), post: (p, b) => api.post(p, b), bookingWrite: (m, p, bk, b) => api.bookingWrite(m, p, bk, b),
    queue: (fn) => api.queue(fn), fail: (t, e) => api.fail(t, e), toast: (o) => api.toast(o), wrote: (k) => api.wrote(k),
    pickupWindow: (t) => { try { return window.laOps?.pickupWindow ? window.laOps.pickupWindow(t) : null; } catch { return null; } },
  };
}
const codeOf = (e: unknown): string => String((e as { code?: string } | null)?.code || '');
const statusOf = (e: unknown): number => +((e as { status?: number } | null)?.status || 0);
const bodyOf = (e: unknown): { needed?: number; free?: number } => ((e as { body?: { needed?: number; free?: number } } | null)?.body || {});
const enc = (s: string): string => encodeURIComponent(s);
/** a 409 the undo sheet answers: the old programme closed (null) or short of seats ({needed, free}) */
export type Blocked = { blocked: { needed: number; free: number } | null };
function blockedOf(e: unknown, pax: number): Blocked | null {
  if (statusOf(e) !== 409) return null;
  if (codeOf(e) === 'route_closed') return { blocked: null };
  if (codeOf(e) === 'not_enough_seats') { const b = bodyOf(e); return { blocked: { needed: +(b.needed || 0) || pax, free: Math.max(0, +(b.free || 0)) } }; }
  return null;
}

/** ops/34 bookingV2UpgVanApply(true) · true after a yes */
export async function vanUpgrade(io: UpgIO, f: VanUpgForm): Promise<boolean> {
  if (!f.sid) { io.fail('Upgrade refused', new Error('van group has no server id')); return false; }
  const body = vanUpgBody(f, (t) => io.pickupWindow(t));
  try { await io.queue(() => io.post(vanUpgPath(f.sid), body)); io.wrote('van-group'); return true; } catch (e) { io.fail('Upgrade refused · ' + failCode(e), e); return false; }
}
/** ops/34 bookingV2VanUpgUndo(…, true) · true after a yes, the blocked sheet's numbers on its 409s */
export async function vanUndo(io: UpgIO, sid: string, pax: number): Promise<true | false | Blocked> {
  if (!sid) { io.fail('Undo refused', new Error('van group has no server id')); return false; }
  try { await io.queue(() => io.post(vanUndoPath(sid), {})); io.wrote('van-group'); return true; } catch (e) {
    const b = blockedOf(e, pax); if (b) return b;
    io.fail('Undo refused · ' + failCode(e), e); return false;
  }
}

/** ops/74 _bkV2ZonePickPlan: the server's plan for the area picked */
export async function zonePlan(io: UpgIO, bkId: string, areaId: string): Promise<ZonePlan | null> {
  try { return planOf(await io.get(planPath(bkId), { pickup_area_id: areaId })); } catch { return null; }
}
/** ops/74 bookingV2ZonePickConfirm · 'same' = nothing to send (the area it has) · true after a yes */
export async function zoneSave(io: UpgIO, b: SrvBooking, f: ZonePickForm): Promise<boolean | 'same'> {
  if (f.sel === (b.pickup_area_id || '')) return 'same';
  try {
    await io.queue(() => io.bookingWrite('PATCH', '/v1/bookings/' + enc(b.id), { opsId: b.id, opsVersion: b.version ?? undefined }, zonePickBody(f)));
    io.wrote('booking');
    return true;
  } catch (e) { io.fail('Pickup zone not saved · nothing changed', e); return false; }
}

/** ops/37 bookingV2BoatSplitApply · the alert legacy shows, or true after a yes (its green toast) */
export async function boatSplitSave(bio: BoatIO, io: UpgIO, f: BsForm, ctx: BoatCtx, alert: (m: string) => void): Promise<boolean> {
  const r = bsBody(f);
  if (!r) return false;
  if ('alert' in r) { alert(r.alert); return false; }
  if (!f.tripId) { io.fail('Boats not split · not_synced', new Error('This booking is not saved to operation-backend yet')); return false; }
  try {
    await setBoat(bio, f.tripId, r.body, ctx);
    io.toast({ kind: 'success', title: r.parts.length > 1 ? 'แยกลงเรือแล้ว' : 'จัดลงลำเดียว', sub: r.parts.map((p) => ctx.name(p.boatId) + ' ' + bsSum(p)).join(' · ') });
    return true;
  } catch (e) { io.fail('Boats not split · ' + failCode(e), e); return false; }
}
/** ⚡ เกลี่ยอัตโนมัติ: the server spreads the heads left over the parts with a boat (its room that day) · the dialog as it was on a refusal */
export async function boatSplitFill(io: UpgIO, f: BsForm): Promise<BsForm> {
  if (!f.tripId) return f;
  try { return fillApply(f, await io.post(fillPath(f.bkId, f.tripId), fillBody(f))); } catch (e) { io.fail('Auto spread not done · ' + failCode(e), e); return f; }
}

/** ops/40 laOpsBookingAction(…, 'upgrade', …, 'Upgrade route', true) · true after a yes */
export async function routeUpgrade(b: SrvBooking, f: UpgForm): Promise<boolean> {
  const r = await command(b as unknown as DetailBooking, 'upgrade', upgBody(f), 'Upgrade route');
  return r.ok;
}
/** ops/40 bookingV2UpgUndo(…, true) · true after a yes, the blocked sheet's numbers on its 409s */
export async function routeUndo(io: UpgIO, b: SrvBooking, tripId: string, pax: number): Promise<true | false | Blocked> {
  io.toast({ kind: 'neutral', title: 'Undo upgrade…', id: b.external_id || b.id, status: 'SENDING', dur: 1500 });
  try {
    await io.queue(() => io.bookingWrite('POST', '/v1/bookings/' + enc(b.id) + '/upgrade/undo', { opsId: b.id, opsVersion: b.version ?? undefined }, { trip_id: tripId }));
    io.wrote('booking');
    return true;
  } catch (e) {
    const bl = blockedOf(e, pax); if (bl) return bl;
    io.fail('Undo upgrade refused · nothing changed', e); return false;
  }
}
