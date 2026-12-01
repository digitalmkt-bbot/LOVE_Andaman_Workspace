/* §vue7f · By trip's van editors, sent as legacy's adapters send them:
     a van stop   (ops/35 vsSave / vsDel)  → POST /operations/van-stops · PATCH /operations/van-stops/{id} (stopBody + group_id)
                                             409 van_over_capacity → legacy's "Add anyway?" (window.confirm), the same body again with seats_anyway: true
                                           → DELETE /operations/van-stops/{id} after legacy's "Delete this stop?"
     the driver of the day (ops/35 vanJobsSetDriver) → PUT /operations/van-days/{date}/{van} with the fields typed since the last send
     ✂ van split  (ops/34 bookingV2SplitApply) → POST /operations/trip-ops/{trip_id}/van-split {ad, chd, inf, foc}
   Day-of writes: no If-Match, through laOps.queue. Server first: the tab reads the day again only after a yes; a refusal is the server's own
   message in the red toast and nothing on screen changes (a dialog stays open with what was typed). */
import { failCode } from './boats';
import { driverPath, stopBody, stopFormCheck, type SplitForm, splitBody, splitView, type StopForm } from './editors';
import type { VanIO } from './vanWrites';
import type { ByTripNames } from './types';

const codeOf = (e: unknown): string => String((e as { code?: string } | null)?.code || '');
const msgOf = (e: unknown): string => String((e as { message?: string } | null)?.message || '');
const enc = (s: string): string => encodeURIComponent(s);
function refuse(io: VanIO, title: string, sub: string): false { io.toast({ kind: 'error', title, status: 'REFUSED', sub, dur: 7000 }); return false; }

/** legacy vsSubmit → vsSave (ops/35): its alerts first, then the server · true = saved */
export async function saveStop(io: VanIO, f: StopForm, names: ByTripNames, alert: (m: string) => void): Promise<boolean> {
  const why = stopFormCheck(f);
  if (why) { alert(why); return false; }
  if (!f.groupId) return refuse(io, 'Stop not saved', 'Pick the van group first: a stop rides a group\'s van');
  const body = stopBody(f, names);
  const send = (): Promise<unknown> => io.queue(() => (f.id ? io.patch('/operations/van-stops/' + enc(f.id), body) : io.post('/operations/van-stops', body)));
  try {
    try { await send(); } catch (e) {
      if (codeOf(e) === 'van_over_capacity' && io.confirm(msgOf(e) + '\n\nAdd anyway?')) { body.seats_anyway = true; await send(); } else throw e;
    }
    io.wrote('van-stop');
    return true;
  } catch (e) {
    io.fail('Stop not saved · ' + failCode(e), e);
    return false;
  }
}
/** legacy vsDelGo → vsDel (ops/35) */
export async function deleteStop(io: VanIO, id: string, label: string, place: string): Promise<boolean> {
  if (!id) return false;
  if (!io.confirm('Delete this stop?\n\n' + (label || '') + ' · ' + (place || ''))) return false;
  try { await io.queue(() => io.del('/operations/van-stops/' + enc(id))); io.wrote('van-stop'); return true; } catch (e) { io.fail('Stop not deleted · ' + failCode(e), e); return false; }
}
/** ops/35 putDriver: the fields typed since the last send ({driver_phone: '…'} …) · no redraw on a yes, as legacy (the box keeps the focus) */
export async function putDriver(io: VanIO, date: string, vanId: string, body: Record<string, string | null>): Promise<boolean> {
  try { await io.queue(() => io.call('PUT', driverPath(date, vanId), body)); return true; } catch (e) { io.fail('Driver not saved · ' + failCode(e), e); return false; }
}
/** ops/34 bookingV2SplitApply → partsCommand('/van-split') · its warnings are info toasts; legacy's green toast after a yes */
export async function vanSplit(io: VanIO, m: SplitForm): Promise<boolean> {
  const v = splitView(m);
  if (v.n < 1 || v.n >= v.tot) return false;   // the dialog's own courtesy check; the server decides
  if (!m.tripId) return refuse(io, 'Split not done', 'This booking has no operation-backend trip for this day');
  try {
    const j = await io.queue(() => io.post('/operations/trip-ops/' + enc(m.tripId) + '/van-split', splitBody(m)));
    ((j as { warnings?: unknown[] } | null)?.warnings || []).forEach((w) => {
      const code = (w && ((w as { code?: string }).code || (w as { message?: string }).message)) || w;
      if (code === 'child_without_adult') return;
      io.toast({ kind: 'neutral', title: 'Split not done', status: 'INFO', sub: String((w as { message?: string })?.message || code), dur: 8000 });
    });
    io.wrote('trip-ops');
    io.toast({ kind: 'success', title: 'แยกคนแล้ว', sub: v.n + ' คนไปอีกคัน · เหลือ ' + (v.tot - v.n) + ' คนคันเดิม' });
    return true;
  } catch (e) { io.fail('Split not done · ' + failCode(e), e); return false; }
}
