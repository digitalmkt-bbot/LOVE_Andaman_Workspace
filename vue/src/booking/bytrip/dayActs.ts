/* §vue7e · By trip's day actions from the server's answers, and the writes legacy's adapters send for them:
     check-in    the row's No-show / ✓ badge (legacy ckNoShowBadge) and red row (t2-cklost: ckLostByType) from the trip's aboard block
                 (ops/71-ops-aboard: trips[].aboard.summary / .lost, operation-backend src/domain/aboard-block.ts) and its check-in
                 records (operations.checkins: slot 0 = legacy ops.vanCheckin / pierCheckin)
     turn-back   the row's "⛵ กลับเข้าท่า" badge (legacy §turnBack tbOf / tbMoneyLbl) from operations.turn_back; its dialog (tbOpen)
                 saves as ops/36-ops-day-actions.js tbSave / tbRemove do:
                   PUT    /operations/trip-ops/{trip_id}/turn-back {reason, note, money:{kind, pct, amt, note}}
                   DELETE /operations/trip-ops/{trip_id}/turn-back            (legacy's question first)
                 a day-of write: no If-Match (laOps.call), through laOps.queue; after a yes laOps.wrote('trip-ops')
     weather     a closed trip's ⛈ Manage cell (legacy bookingV2WeatherInlineCell) from GET /v1/weather-closures/{closure_id}
                 (bookings[]: status, outcome, new_date, new_route_id, partner); Notify agent as ops/27-ops-weather.js sends it:
                   POST /v1/weather-closures/{closure_id}/bookings/{booking_id}/notify {}   (laOps.post in the queue, then wrote('weather'))
   The labels are legacy's own tables (TB_REASON, TB_MONEY, the outcome words); every figure is the server's.
   Pure readings + request builders: unit-tested in dayActs.test.ts. */
import { api } from '../../core/api';
import type { FollowUp, SrvTrip, TurnBack } from './types';

const enc = (s: string): string => encodeURIComponent(s);

/* ── check-in ─────────────────────────────────────────────────────────── */

/** legacy ckRead(b, date, 'van' | 'pier'): the main part's record (slot 0) */
const slot0 = (t: SrvTrip | null | undefined, k: 'van' | 'pier') => (t?.operations?.checkins?.[k] || []).find((r) => r && +r.slot === 0) || null;
export const vanAt = (t: SrvTrip | null | undefined): boolean => !!slot0(t, 'van')?.checked_in_at;
export const pierAt = (t: SrvTrip | null | undefined): boolean => !!slot0(t, 'pier')?.checked_in_at;

/** legacy ckLostByType(bk, date).total > 0 → the row is red (t2-cklost) */
export const ckLost = (t: SrvTrip | null | undefined): boolean => (+(t?.aboard?.lost?.total || 0)) > 0;

/** legacy §check-in pax cells (ckPaxLeft): with people lost, each type whose travelling heads differ from the booked ones (else null =
    the booked figure stays) · the server's aboard.left, only where its booked heads are the row's (legacy's rule otherwise: GAP, not drawn) */
export function ckLeft(t: SrvTrip | null | undefined, pax: Record<'ad' | 'chd' | 'inf' | 'foc', number>): Record<'ad' | 'chd' | 'inf' | 'foc', number | null> | null {
  if (!ckLost(t)) return null;
  const ab = t!.aboard!, out = { ad: null, chd: null, inf: null, foc: null } as Record<'ad' | 'chd' | 'inf' | 'foc', number | null>;
  let any = false;
  (['ad', 'chd', 'inf', 'foc'] as const).forEach((k) => {
    const bkd = +(pax[k] || 0);
    if (!ab.left || !ab.booked || +(ab.booked[k] || 0) !== bkd) return;
    const left = +(ab.left[k] || 0);
    if (left !== bkd) { out[k] = left; any = true; }
  });
  return any ? out : null;
}
export interface CkBadge { cls: string; text: string; title: string }
/** legacy ckNoShowBadge: "⚠ NS n" when people did not travel, else "✓ ขึ้นเรือ" / "✓ ขึ้นรถ" once checked in, else nothing */
export function ckBadge(t: SrvTrip | null | undefined): CkBadge | null {
  const s = t?.aboard?.summary; if (!s) return null;
  const booked = +(s.booked || 0), ns = +(s.no_show || 0);
  if (ns <= 0) {
    if (pierAt(t)) return { cls: 't2-ckok', text: '✓ ขึ้นเรือ', title: 'เช็คอินขึ้นเรือครบแล้ว ' + booked + ' คน' };
    if (vanAt(t)) return { cls: 't2-ckok', text: '✓ ขึ้นรถ', title: 'เช็คอินขึ้นรถครบแล้ว ' + booked + ' คน' };
    return null;
  }
  const stage = s.stage === 'pier' ? 'ท่าเรือ' : 'รถรับ';
  const title = 'No-show ' + ns + '/' + booked + ' คน (' + stage + ')' + (s.at ? ' · ' + s.at : '') + (s.reason_text ? ' · ' + s.reason_text : '')
    + ' — บันทึกจากหน้าเช็คอิน · ไม่ได้แก้ยอดจอง/ราคา (สรุปที่ Travel Summary)';
  return { cls: 't2-ckns' + (ns >= booked ? ' t2-ckns-full' : ''), text: '⚠ NS ' + ns, title };
}

/* ── turn-back ────────────────────────────────────────────────────────── */

/** legacy TB_REASON / TB_MONEY (08-app.js §turnBack; the server keeps the same words, turn-back.ts) */
export const TB_REASON: Record<string, string> = { weather: 'อากาศ · คลื่นลม', boat: 'เรือขัดข้อง', guest: 'ลูกค้าขอกลับ', other: 'อื่นๆ' };
export const TB_MONEY: Record<string, string> = { pending: 'รอตกลง', full: 'เก็บเต็ม 100%', refund: 'คืนเงินบางส่วน', resched: 'ไปใหม่วันอื่น', other: 'อื่นๆ ตามตกลง' };
/** legacy tbMoneyLbl */
export function tbMoneyLbl(tb: TurnBack | null | undefined): string {
  const m = tb?.money || {}, k = m.kind || 'pending';
  if (k === 'refund') return 'คืน' + (m.pct ? ' ' + m.pct + '%' : '') + (m.amt ? ' ฿' + Math.round(+m.amt).toLocaleString('en-US') : '') + ((!m.pct && !m.amt) ? 'เงินบางส่วน' : '');
  return TB_MONEY[k] || k;
}
export const tbOf = (t: SrvTrip | null | undefined): TurnBack | null => t?.operations?.turn_back || null;
/** the money is not agreed yet (legacy: no kind, or pending) */
export const tbPending = (tb: TurnBack): boolean => !(tb.money && tb.money.kind && tb.money.kind !== 'pending');
/** legacy _tbBadge (the Special request cell): "⛵ กลับเข้าท่า · <money>" */
export function tbBadge(t: SrvTrip | null | undefined): { text: string; title: string } | null {
  const tb = tbOf(t); if (!tb) return null;
  const lbl = tbMoneyLbl(tb);
  return { text: '⛵ กลับเข้าท่า · ' + lbl, title: 'ออกเรือแล้วกลับเข้าท่า · ' + (TB_REASON[tb.reason || ''] || '') + (tb.note ? ' · ' + tb.note : '') + ' · เงิน: ' + lbl };
}

/** what legacy's turn-back dialog (tbOpen) holds */
export interface TbForm { reason: string; money: string; note: string; pct: string; amt: string; mnote: string }
export function tbForm(tb: TurnBack | null): TbForm {
  const m = tb?.money || {};
  return { reason: tb?.reason || 'weather', money: m.kind || 'pending', note: tb?.note || '', pct: m.pct != null ? String(m.pct) : '', amt: m.amt != null ? String(m.amt) : '', mnote: m.note || '' };
}
/** legacy tbOpen's second line: voucher · lead · จอง n · ขึ้นเรือ m (the pier count, else all of them once checked in) */
export function tbHead(t: SrvTrip | null | undefined): { booked: number; on: number } {
  const booked = +(t?.pax_total ?? 0) || Object.values(t?.pax || {}).reduce((s, v) => s + (+v || 0), 0);
  const ck = slot0(t, 'pier');
  return { booked, on: ck && ck.actual_pax != null ? +ck.actual_pax : (ck?.checked_in_at ? booked : 0) };
}
export interface TbBody { reason: string; note: string | null; money: { kind: string; pct: number | null; amt: number | null; note: string | null } }
/** ops/36 tbSave's body (and its refusal before sending: a refund needs a % or an amount) */
export function tbBody(f: TbForm): { body: TbBody } | { alert: string } {
  const str = (v: unknown): string => String(v ?? '').trim();
  const pct = str(f.pct), amt = str(f.amt);
  if (f.money === 'refund' && !pct && !amt) return { alert: 'Enter the refund as a % or an amount' };
  return { body: { reason: f.reason || 'other', note: str(f.note) || null,
    money: { kind: f.money || 'pending', pct: f.money === 'refund' && pct ? +pct : null, amt: f.money === 'refund' && amt ? +amt : null, note: str(f.mnote) || null } } };
}
export const tbPath = (tripId: string): string => '/operations/trip-ops/' + enc(tripId) + '/turn-back';

/* ── weather: the closed trip's Manage cell ──────────────────────────── */

export type WxCell =
  | { kind: 'none' }
  | { kind: 'done'; text: string }
  | { kind: 'partner'; name: string; line: string }
  | { kind: 'notified' }
  | { kind: 'awaiting' };
const OUT_L: Record<string, string> = { reschedule: 'Rescheduled', refund: 'Refunded', credit: 'Credit', cancel: 'Cancelled', move: 'Moved' };
/** legacy bookingV2WeatherInlineCell (and tcxPtCell for a booking sent to a partner) */
export function wxCell(f: FollowUp | null | undefined, routeName: (id: string) => string): WxCell {
  if (!f) return { kind: 'none' };
  if (f.status === 'resolved') {
    if (f.outcome === 'partner') {
      const p = f.partner || {};
      const line = (p.cost != null ? '฿' + Math.round(+p.cost || 0).toLocaleString('en-US') + ' · ' : '')
        + (p.van === 'partner' ? 'partner picks up' : 'our van' + (p.drop_point ? ' → ' + p.drop_point : '') + (p.drop_time ? ' ' + p.drop_time : ''));
      return { kind: 'partner', name: '→ ' + (p.name || 'Partner'), line };
    }
    const o = String(f.outcome || '');
    const ex = (o === 'reschedule' && f.new_date) ? ' → ' + String(f.new_date).slice(5)
      : (o === 'move' && f.new_route_id) ? ' → ' + routeName(f.new_route_id) + (f.new_date ? ' ' + String(f.new_date).slice(5) : '') : '';
    return { kind: 'done', text: '✓ ' + (OUT_L[o] || o) + ex };
  }
  if (f.status === 'notified') return { kind: 'notified' };
  return { kind: 'awaiting' };
}
export const notifyPath = (closureId: string, bookingId: string): string => '/v1/weather-closures/' + enc(closureId) + '/bookings/' + enc(bookingId) + '/notify';

/* ── the writes ───────────────────────────────────────────────────────── */

/** what the writes need from the page · swapped in unit tests */
export interface ActIO {
  call(method: string, path: string, body?: unknown): Promise<unknown>;
  post(path: string, body?: unknown): Promise<unknown>;
  queue<T>(fn: () => Promise<T>): Promise<T>;
  fail(title: string, e: unknown): void;
  wrote(kind: string): void;
  confirm(msg: string): boolean;
  alert(msg: string): void;
}
export function pageIO(): ActIO {
  return {
    call: (m, p, b) => api.call(m, p, b),
    post: (p, b) => api.post(p, b),
    queue: (fn) => api.queue(fn),
    fail: (t, e) => api.fail(t, e),
    wrote: (k) => api.wrote(k),
    confirm: (m) => window.confirm(m),
    alert: (m) => window.alert(m),
  };
}
/** ops/36 tbSave: true = saved (the dialog closes, the day is read again) · false = refused or not sent (the dialog stays) */
export async function tbSave(io: ActIO, tripId: string, f: TbForm): Promise<boolean> {
  const b = tbBody(f);
  if ('alert' in b) { io.alert(b.alert); return false; }
  try {
    await io.queue(() => io.call('PUT', tbPath(tripId), b.body));
    io.wrote('trip-ops');
    return true;
  } catch (e) { io.fail('Turn-back not saved', e); return false; }
}
/** ops/36 tbRemove: legacy's question, then DELETE · null = not asked to (Cancel) */
export async function tbRemove(io: ActIO, tripId: string): Promise<boolean | null> {
  if (!io.confirm('Remove the turn-back record from this booking?')) return null;
  try {
    await io.queue(() => io.call('DELETE', tbPath(tripId)));
    io.wrote('trip-ops');
    return true;
  } catch (e) { io.fail('Turn-back not removed', e); return false; }
}
/** ops/27 bookingV2WeatherNotify (notifyAct): staff told the agent · nothing is sent to anyone */
export async function wxNotify(io: ActIO, closureId: string, bookingId: string): Promise<boolean> {
  try {
    await io.queue(() => io.post(notifyPath(closureId, bookingId), {}));
    io.wrote('weather');
    return true;
  } catch (e) { io.fail('Notify agent failed', e); return false; }
}
/** §vue7h · ops/27 tcxPtUndo: a partner booking's undo · legacy's question, then POST /v1/weather-closures/{id}/bookings/{bid}/undo-partner {}
    in the queue (wrote weather); refused: 'Undo refused (<partner>) · nothing changed' */
export const undoPartnerPath = (closureId: string, bookingId: string): string => '/v1/weather-closures/' + encodeURIComponent(closureId) + '/bookings/' + encodeURIComponent(bookingId) + '/undo-partner';
export async function wxUndoPartner(io: ActIO, closureId: string, bookingId: string, ref: string, partner: string): Promise<boolean> {
  if (!io.confirm('Undo "sent to partner" for ' + ref + '?\nIt goes back to awaiting a decision. Boat/van assignments are not restored.')) return false;
  try {
    await io.queue(() => io.post(undoPartnerPath(closureId, bookingId), {}));
    io.wrote('weather');
    return true;
  } catch (e) { io.fail('Undo refused' + (partner ? ' (' + partner + ')' : '') + ' · nothing changed', e); return false; }
}
