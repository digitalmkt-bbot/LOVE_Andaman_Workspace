/* §vue7d · By trip's day actions, sent as legacy's adapters send them:
     Re-confirm (ops/39-ops-reconfirm.js): a row's List / โทร  → PUT /v1/bookings/{id}/reconfirm {status:'done', via:'list'|'phone'}
                                          its ×             → DELETE /v1/bookings/{id}/reconfirm?all=true
                                          the trip's "all"  → legacy's question, then one PUT per live booking of the route and day not yet
                                                              done, one at a time; a refusal stops the rest (what was saved stays)
       a day-of write: no If-Match (laOps.call), through laOps.queue; after a yes laOps.wrote('booking-reconfirm' / '-clear' / '-all')
     Restore (ops/40 tx bookingV2RestoreBooking): the booking detail's command (detail/actions.ts: POST /v1/bookings/{id}/restore, If-Match)
   Server first: nothing on screen changes until the tab reads the day again; a refusal is the server's red toast. */
import { api } from '../../core/api';
import type { SrvBooking } from './types';

const RELEASED = ['cancelled', 'cancelled_weather', 'rejected'];
const enc = (s: string): string => encodeURIComponent(s);

/** what a day write needs from the page · swapped in unit tests */
export interface DayIO {
  call(method: string, path: string, body?: unknown): Promise<unknown>;
  queue<T>(fn: () => Promise<T>): Promise<T>;
  fail(title: string, e: unknown): void;
  wrote(kind: string): void;
  confirm(msg: string): boolean;
}
export function pageIO(): DayIO {
  return {
    call: (m, p, b) => api.call(m, p, b),
    queue: (fn) => api.queue(fn),
    fail: (t, e) => api.fail(t, e),
    wrote: (k) => api.wrote(k),
    confirm: (m) => window.confirm(m),
  };
}

export const rcPath = (bkId: string): string => '/v1/bookings/' + enc(bkId) + '/reconfirm';
export const rcBody = (via: string): { status: 'done'; via: 'list' | 'phone' } => ({ status: 'done', via: via === 'phone' ? 'phone' : 'list' });

/** legacy bookingV2Reconfirm */
export async function reconfirm(io: DayIO, bkId: string, via: string): Promise<boolean> {
  try {
    await io.queue(() => io.call('PUT', rcPath(bkId), rcBody(via)));
    io.wrote('booking-reconfirm');
    return true;
  } catch (e) { io.fail('Could not save re-confirm', e); return false; }
}
/** legacy bookingV2ReconfirmClear (legacy drops the whole record: all=true) */
export async function reconfirmClear(io: DayIO, bkId: string): Promise<boolean> {
  try {
    await io.queue(() => io.call('DELETE', rcPath(bkId) + '?all=true'));
    io.wrote('booking-reconfirm-clear');
    return true;
  } catch (e) { io.fail('Could not clear re-confirm', e); return false; }
}
/** ops/39 bulkTargets: live bookings with a trip on that route and day that are not re-confirmed yet (the day's bookings, in their order) */
export function rcTargets(bookings: SrvBooking[], date: string, rid: string): string[] {
  return bookings.filter((b) => !RELEASED.includes(b.status) && b.reconfirm?.status !== 'done'
    && (b.trips || []).some((t) => t.service_date === date && t.route_id === rid)).map((b) => b.id);
}
/** legacy bookingV2ReconfirmAll: the question, then one PUT each in order · null = not asked to (Cancel), else how many were saved */
export async function reconfirmAll(io: DayIO, ids: string[], via: string): Promise<number | null> {
  if (!io.confirm('Mark ALL un-confirmed bookings on this trip as re-confirmed (' + (via === 'phone' ? 'phone' : 'list') + ')?')) return null;
  let done = 0;
  try {
    for (const id of ids) { await io.queue(() => io.call('PUT', rcPath(id), rcBody(via))); done++; }
    io.wrote('booking-reconfirm-all');
    return done;
  } catch (e) {
    if (done) io.wrote('booking-reconfirm-all');
    io.fail('Could not re-confirm every booking (' + done + ' of ' + ids.length + ' saved)', e);
    return done;
  }
}
