/* §vue7b · the boat writes of By trip, sent as legacy's adapter sends them (ops/37-ops-boat-assign.js setBoat, ops/83-ops-boat-auto.js):
     PATCH /operations/trip-ops/{trip_id} {boat_id}            one booking's boat · null clears · no If-Match (a day-of write)
       409 guaranteed_boat → legacy's prompt for the reason → the same body + promise_reason
       409 boat_full       → when the user may raise (boatCapMayRaise): legacy's prompt → the same body + raise_capacity {reason}
       any other refusal   → the red toast; nothing changes on screen
     POST /operations/deployments/{date}/auto-assign {route_id}   409 no_boats → the server's words in legacy's alert
   After a yes laOps.wrote('trip-boat'): every screen reads again (this tab through core/changes.ts, legacy By trip through its
   by-trip / day-bookings caches). Server first: the tab only changes when the server's answer is read again. */
import { api } from '../../core/api';
import { autoPath, boatBody, failCode, Q, tripOpsPath, unsplitBody, withPromise, withRaise } from './boats';

type Body = { boat_id?: string | null; boat_splits?: { boat_id: string }[] } & Record<string, unknown>;

/** what a boat write needs from the page: the server, the questions, the toast · swapped in unit tests */
export interface BoatIO {
  call(method: string, path: string, body?: unknown): Promise<unknown>;
  post(path: string, body?: unknown): Promise<unknown>;
  queue<T>(fn: () => Promise<T>): Promise<T>;
  fail(title: string, e: unknown): void;
  wrote(kind: string): void;
  confirm(msg: string): boolean;
  prompt(msg: string): string | null;
  alert(msg: string): void;
  /** legacy boatCapMayRaise: the user holds act-capunlock (the server still checks) */
  canRaise(): boolean;
}
export function pageIO(): BoatIO {
  return {
    call: (m, p, b) => api.call(m, p, b),
    post: (p, b) => api.post(p, b),
    queue: (fn) => api.queue(fn),
    fail: (t, e) => api.fail(t, e),
    wrote: (k) => api.wrote(k),
    confirm: (m) => window.confirm(m),
    prompt: (m) => window.prompt(m, ''),
    alert: (m) => window.alert(m),
    canRaise: () => { try { return typeof window.boatCapMayRaise !== 'function' || !!window.boatCapMayRaise(); } catch { return false; } },
  };
}

const codeOf = (e: unknown): string => String((e as { code?: string } | null)?.code || '');
const msgOf = (e: unknown): string => String((e as { message?: string } | null)?.message || '');

/** who the questions name: the trip's day, the boat a guaranteed upgrade promised, and boat names */
export interface BoatCtx { date: string; promised: string; name: (id: string) => string }

/** ops/37 setBoat: one booking's boat for one day · resolves with the server's answer, rejects with the refusal */
export function setBoat(io: BoatIO, tripId: string, body: Body, ctx: BoatCtx, ask = true): Promise<unknown> {
  const send = (b: Body): Promise<unknown> => io.queue(() => io.call('PATCH', tripOpsPath(tripId), b));
  let sent = body;
  return send(sent).catch((err) => {
    if (codeOf(err) !== 'guaranteed_boat' || !ask) throw err;
    const to = sent.boat_id || (sent.boat_splits && sent.boat_splits[0] && sent.boat_splits[0].boat_id) || '';
    const why = io.prompt(Q.promise(ctx.name(ctx.promised) || '—', ctx.date, to ? ctx.name(to) : ''));
    if (!why || !String(why).trim()) throw err;
    sent = withPromise(sent, String(why).trim());
    return send(sent);
  }).catch((err) => {
    if (codeOf(err) !== 'boat_full' || !ask || !io.canRaise()) throw err;
    const reason = io.prompt(Q.raise(msgOf(err)));
    if (!reason || !String(reason).trim()) throw err;
    return send(withRaise(sent, String(reason).trim()));
  }).then((res) => { io.wrote('trip-boat'); return res; });
}

/** the picker's boat or × (legacy bookingV2BoatPickSet → bookingV2AssignBoat, ops/37) · true after a yes */
export async function assignBoat(io: BoatIO, tripId: string, boatId: string | null, splitN: number, ctx: BoatCtx): Promise<boolean> {
  if (splitN && !io.confirm(Q.splitDrop(splitN))) return false;
  try { await setBoat(io, tripId, boatBody(boatId), ctx); return true; } catch (e) { io.fail('Boat not assigned · ' + failCode(e), e); return false; }
}

/** รวมกลับ: back to the first part's boat (legacy bookingV2BoatUnsplit, ops/37) */
export async function unsplit(io: BoatIO, tripId: string, splits: { boat_id: string; ad?: number; chd?: number; inf?: number; foc?: number }[], ctx: BoatCtx): Promise<boolean> {
  if (!splits.length) return false;
  const tot = splits.reduce((n, s) => n + (+(s.ad || 0)) + (+(s.chd || 0)) + (+(s.inf || 0)) + (+(s.foc || 0)), 0);
  if (!io.confirm(Q.unsplit(tot, ctx.name(splits[0].boat_id || '')))) return false;
  try { await setBoat(io, tripId, unsplitBody(splits), ctx); return true; } catch (e) { io.fail('Boats not merged · ' + failCode(e), e); return false; }
}

export interface Each { tripId: string; ref: string; lead: string; promised: string }
/** ✕ ถอดทั้งลำ: one PATCH {boat_id:null} each, in order; a refused row stays and is listed (legacy bookingV2BoatClearTrip, ops/37) */
export async function clearTrip(io: BoatIO, boatId: string, date: string, one: Each[], pax: number, splitRefs: string[], name: (id: string) => string): Promise<boolean> {
  const nm = name(boatId);
  if (!one.length) { if (splitRefs.length) io.alert(Q.clearTripOnlySplit(nm, splitRefs)); return false; }
  if (!io.confirm(Q.clearTrip(nm, one.length, pax, date, splitRefs))) return false;
  let done = 0; const kept: string[] = [], refused: string[] = [];
  for (const x of one) {
    try { await setBoat(io, x.tripId, boatBody(null), { date, promised: x.promised, name }, false); done++; } catch (e) {
      if (codeOf(e) === 'guaranteed_boat') kept.push(x.ref); else refused.push(x.ref + ' (' + failCode(e) + ')');
    }
  }
  const msg = Q.clearTripDone(nm, done, kept, refused);
  if (msg) io.alert(msg);
  return done > 0;
}

/** the bulk bar: the ticked rows to one boat, one PATCH each in order; a refused row is skipped and listed (legacy bookingV2BoatAssignSelected, ops/37) */
export async function assignSelected(io: BoatIO, boatId: string, date: string, rows: Each[], name: (id: string) => string): Promise<string[]> {
  if (!boatId) return [];
  if (!rows.length) { io.alert(Q.selNone); return []; }
  const ok: string[] = [], skipped: string[] = [];
  for (const x of rows) {
    try { await setBoat(io, x.tripId, boatBody(boatId), { date, promised: x.promised, name }, false); ok.push(x.tripId); } catch (e) { skipped.push(x.lead + ' (' + failCode(e) + ')'); }
  }
  if (skipped.length) io.alert(Q.selDone(name(boatId), ok.length, skipped));
  return ok;
}

/** the Boat column's "auto": the server gives every seat booking of the route-day with no boat one (legacy baAutoAssign, ops/83) */
export async function autoAssign(io: BoatIO, date: string, rid: string): Promise<boolean> {
  try {
    await io.queue(() => io.post(autoPath(date), { route_id: rid }));
    io.wrote('trip-boat');
    return true;
  } catch (e) { io.alert(msgOf(e) || Q.autoFail); return false; }
}
