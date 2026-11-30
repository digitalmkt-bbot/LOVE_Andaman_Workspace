/* §vue5a · The booking detail's commands (legacy bookingV2DetailCancel / DetailPartial / DetailReschedule / RestoreBooking and
   ops/40-ops-bookings.js laOpsBookingAction): which buttons the top bar shows, the request bodies the dialogs send, and the
   calls themselves. Server first: nothing here changes what is on screen; after the server's yes every screen reads again
   (api.wrote), and a refusal is the server's red toast. The money (what "Full charge" is, the per-passenger split of a
   partial cancel) is the server's: `owed` on the booking and POST /partial-cancel/preview. */
import { api } from '../../core/api';
import type { DetailBooking } from './types';
import { useBookingDetail } from '../stores/useBookingDetail';

/* ── top bar (legacy bookingV2RenderBookingDetail) ── */
export type ActionKey = 'edit' | 'reschedule' | 'partial' | 'cancel' | 'restore';
const RELEASED = ['cancelled', 'cancelled_weather', 'rejected'];
/** the buttons legacy shows for a status, in its order (a server booking is always schemaVer 2, so Edit is not hidden for that) */
export function topActions(status: string): ActionKey[] {
  const out: ActionKey[] = [];
  const canEdit = !['cancelled', 'rejected'].includes(status);
  const canCancel = !['cancelled', 'completed', 'rejected'].includes(status);
  if (canEdit) out.push('edit');
  if (canCancel) out.push('reschedule', 'partial', 'cancel');
  if (RELEASED.includes(status)) out.push('restore');
  return out;
}
/** legacy bookingV2DetailReschedule / DetailPartial: the alert a click gets on a booking that cannot take it, or '' */
export function blockedReason(key: ActionKey, b: Pick<DetailBooking, 'status' | 'trips'>): string {
  const st = String(b.status || '');
  const closed = ['cancelled', 'completed', 'rejected', 'cancelled_weather'].includes(st);
  if (key === 'reschedule') {
    if (closed) return 'Cannot reschedule a ' + st + ' booking';
    if (!(b.trips ?? []).some((t) => t.service_date)) return 'This booking has no trip date to reschedule';
  }
  if (key === 'partial') {
    if (closed) return 'Cannot edit a ' + st + ' booking';
    if (!(b.trips ?? []).length) return 'This booking has no trips';
  }
  if (key === 'cancel' && ['cancelled', 'completed', 'rejected'].includes(st)) return 'Already ' + st;
  if (key === 'restore' && !RELEASED.includes(st)) return 'Booking is not cancelled';
  return '';
}

/* ── shared ── */
export interface CancelCategory { code: string; en: string; th: string; group?: string; default_charge?: 'none' | 'full' | 'partial' | string }
export type ChargeType = 'none' | 'full' | 'partial';
/** BKV2_PAX_KEYS (08-app.js) · the pax kinds and their labels, in legacy's order */
export const PAX_KEYS: [string, string][] = [
  ['ad', 'Adult'], ['ad_fr', 'Adult · FR'], ['ad_th', 'Adult · TH'],
  ['chd', 'Child'], ['chd_fr', 'Child · FR'], ['chd_th', 'Child · TH'],
  ['inf', 'Infant'], ['inf_fr', 'Infant · FR'], ['inf_th', 'Infant · TH'],
  ['foc', 'FOC'], ['foc_fr', 'FOC · FR'], ['foc_th', 'FOC · TH'],
];
/** legacy bookingV2PaxAllTot: every head on the trip */
export const paxAll = (pax: Record<string, number> | undefined) => Object.values(pax || {}).reduce((s, n) => s + (+n || 0), 0);
/** legacy bookingV2ShortenRouteName (display only) */
export function shortRoute(name: string): string {
  if (!name) return '';
  return name
    .replace('Whale Shark Phi Phi Maiton Sunset', 'Whale Shark').replace('Similan Islands by Speedboat', 'Similan SB')
    .replace('Similan Islands by Catamaran', 'Similan Cat').replace('Similan Islands - PG', 'Similan PG')
    .replace('Early Tratato Similan Islands', 'Early Tratato').replace('Early Tiger Similan Islands', 'Early Tiger')
    .replace('Surin Islands by Speedboat', 'Surin SB').replace('Phi Phi Bamboo by Speedboat', 'Phi Phi SB')
    .replace('Phi Phi Bamboo - FS', 'Phi Phi FS').replace('Early SY Phi Phi Bamboo', 'Early SY')
    .replace('Early OTA Phi Phi Bamboo', 'Early OTA').replace('Early Krabi + Phang Nga', 'Early Krabi+PN');
}
/** what "Full charge" bills: the booking's price plus its fee items (legacy acctBookingTotal = server `owed`) */
export const owedOf = (b: Pick<DetailBooking, 'owed' | 'total'>) => +(b.owed ?? b.total ?? 0) || 0;
/** the code legacy's dialogs print under their title (bk.code || bk.id) */
export const codeOf = (b: Pick<DetailBooking, 'code' | 'external_id' | 'id'>) => b.code || b.external_id || b.id;

/* ── Cancel (legacy bookingV2CancelConfirm) ── */
export interface CancelForm { category: string; charge: ChargeType; amount: string | number; note: string }
/** the alert legacy gives before sending, or '' */
export function cancelProblem(f: CancelForm): string {
  if (!f.category) return 'Please pick a cancellation reason';
  if (f.category === 'other' && !f.note.trim()) return 'Please enter the details for "Other"';
  if (f.charge === 'partial' && !(Number(f.amount) > 0)) return 'Please enter the partial charge amount';
  return '';
}
export const cancelBody = (f: CancelForm) => ({ category: f.category, note: f.note.trim(), charge_type: f.charge, charge_amount: Number(f.amount) || 0 });
/** legacy's success toast sub-line */
export const cancelToastSub = (f: CancelForm) =>
  (f.charge === 'none' ? 'ไม่คิดค่าใช้จ่าย' : f.charge === 'full' ? 'คิดค่าปรับเต็มจำนวน' : 'คิดค่าปรับบางส่วน') + (f.note.trim() ? ' · ' + f.note.trim() : '');

/* ── Reduce pax (legacy bookingV2PartialConfirm) ── */
export interface PartialForm { tripId: string; tripPax: Record<string, number>; remove: Record<string, string | number>; category: string; note: string;
  chargedCount: string | number; chargedAmount: string | number; waivedAmount: string | number }
/** the pax to remove, each clamped to what the trip holds (legacy) */
export function removedPax(f: Pick<PartialForm, 'tripPax' | 'remove'>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [k] of PAX_KEYS) {
    if (!(k in f.remove)) continue;
    const n = Math.max(0, Math.min(parseInt(String(f.remove[k])) || 0, +(f.tripPax[k] || 0)));
    if (n > 0) out[k] = n;
  }
  return out;
}
/** legacy bookingV2PartialRecalc's split: charged clamped to 0..removed, the rest waived */
export function partialSplit(f: Pick<PartialForm, 'tripPax' | 'remove' | 'chargedCount'>): { total: number; charged: number; waived: number } {
  const total = paxAll(removedPax(f));
  const charged = Math.max(0, Math.min(parseInt(String(f.chargedCount)) || 0, total));
  return { total, charged, waived: Math.max(0, total - charged) };
}
export function partialProblem(f: PartialForm): string {
  if (!f.category) return 'Please pick a cancellation reason';
  if (f.category === 'other' && !f.note.trim()) return 'Please enter the details for "Other"';
  if (!partialSplit(f).total) return 'Please enter how many passengers to remove';
  if (!f.tripId) return 'This trip has no operation-backend id yet. Save the booking once, then try again';
  return '';
}
/** POST /partial-cancel · the amounts are the two ฿ boxes as typed (the server keeps each within 0 .. count x average) */
export function partialBody(f: PartialForm) {
  const s = partialSplit(f);
  return { trip_id: f.tripId, pax: removedPax(f), category: f.category, note: f.note.trim(),
    charged: { count: s.charged, amount: Math.max(0, Number(f.chargedAmount) || 0) }, waived: { count: s.waived, amount: Math.max(0, Number(f.waivedAmount) || 0) } };
}
/** POST /partial-cancel/preview · no amounts, so the server answers its own proposal for each box (legacy's auto ฿ figures).
    The money does not depend on the reason, but the preview checks one: until a usable one is picked, any other listed one is sent. */
export function previewBody(f: PartialForm, cats: CancelCategory[]) {
  const s = partialSplit(f);
  const usable = f.category && !(f.category === 'other' && !f.note.trim());
  const category = usable ? f.category : (cats.find((c) => c.code !== 'other')?.code || f.category || 'other');
  return { trip_id: f.tripId, pax: removedPax(f), category, ...(usable && f.note.trim() ? { note: f.note.trim() } : {}),
    charged: { count: s.charged }, waived: { count: s.waived } };
}
export interface PartialPreview { per_pax: number; count: number; charged: { count: number; amount: number; max: number }; waived: { count: number; amount: number; max: number }; total_after: number | null }

/* ── Reschedule (legacy bookingV2RescheduleConfirm) ── */
export interface RescheduleForm { from: string; to: string; charge: ChargeType; amount: string | number; collect: 'invoice' | 'separate'; reason: string }
export const tripDates = (b: Pick<DetailBooking, 'trips'>) => [...new Set((b.trips ?? []).map((t) => t.service_date || '').filter(Boolean))].sort();
export function rescheduleProblem(f: RescheduleForm): string {
  if (!f.to) return 'Please pick the new date';
  if (f.to === f.from) return 'New date is the same as the current date';
  if (!f.reason.trim()) return 'Please enter a reschedule reason';
  if (f.charge === 'partial' && !(Number(f.amount) > 0)) return 'Please enter the partial charge amount';
  return '';
}
export const rescheduleBody = (f: RescheduleForm) =>
  ({ from_date: f.from, to_date: f.to, reason: f.reason.trim(), charge_type: f.charge, charge_amount: Number(f.amount) || 0, collect: f.collect });
export const rescheduleToastSub = (f: RescheduleForm) => f.from + ' → ' + f.to + (f.charge === 'none' ? '' : ' · ค่าปรับ ' + (f.charge === 'full' ? 'เต็มจำนวน' : 'บางส่วน'));

/* ── Restore ── */
export interface RestoreWarning { code?: string; lock_id?: string; got?: number; wanted?: number; boat_id?: string; service_date?: string; route_id?: string; short_by?: number }
/** legacy's toasts after /restore: the restored line (with the charter-boat note) and the seat-lock shortfalls (ops/40 tx) */
export function restoreToasts(id: string, warnings: RestoreWarning[] | undefined) {
  const w = Array.isArray(warnings) ? warnings : [];
  const taken = w.filter((x) => x.code === 'charter_boat_taken').length;
  const short = w.filter((x) => x.lock_id && x.code !== 'charter_boat_taken');
  const out: Parameters<typeof api.toast>[0][] = [{ kind: 'success', title: 'กู้คืน booking แล้ว', id, status: 'RESTORED',
    sub: (taken ? '⚠ เรือเหมา ' + taken + ' วันถูกจองซ้ำ — จัดเรือใหม่ · ' : '') + 'ใบแจ้งหนี้เดิมถูกยกเลิก · ออกใหม่ที่ปุ่ม Pay ถ้าต้องใช้', dur: 5200 }];
  if (short.length) out.push({ kind: 'pending', title: 'Restored with seat-lock shortfalls', id, status: 'CHECK', sub: short.map((x) => x.lock_id + ' ' + x.got + '/' + x.wanted).join(' · '), dur: 9000 });
  return out;
}

/* ── *_anyway (ops/00-ops-core.js anyway, §opsAnyway) ── */
type Refusal = { status?: number; code?: string; message?: string; declined?: boolean };
/** the flag a 409 says it would accept: a code that is itself `x_anyway`, or the `Send x_anyway` the message names */
export function anywayFlagOf(e: unknown): string | null {
  const r = (e || {}) as Refusal;
  if (r.status !== 409) return null;
  if (/^[a-z_]+_anyway$/.test(String(r.code || ''))) return String(r.code);
  const m = /\b([a-z]+(?:_[a-z]+)*_anyway)\b/.exec(String(r.message || ''));
  return m ? m[1]! : null;
}
/** the question asked: the server's message without its "Send x_anyway ..." tail */
export const anywayQuestion = (e: unknown) =>
  String((e as Refusal)?.message || 'The server asks to confirm').replace(/\.?\s*(Send|send|Saving needs)\s+[a-z_]+_anyway.*$/s, '').trim() + '\n\nConfirm anyway?';
/** send, and on a 409 naming a flag: ask, then send once more with it (Cancel: the refusal goes on, marked declined) */
export async function withAnyway<T>(send: (flags: Record<string, boolean>) => Promise<T>, ask: (q: string) => boolean = (q) => window.confirm(q),
  questionOf: (e: unknown) => string = anywayQuestion, flagOf: (e: unknown) => string | null = anywayFlagOf): Promise<T> {
  const flags: Record<string, boolean> = {};
  for (;;) {
    try { return await send({ ...flags }); } catch (e) {
      const flag = flagOf(e);
      if (!flag || flags[flag]) throw e;
      if (!ask(questionOf(e))) { try { (e as Refusal).declined = true; } catch { /* frozen */ } throw e; }
      flags[flag] = true;
    }
  }
}

/* ── the calls ── */
/** `202 held_for_review` (holdOnBadInput): the server kept the request for ops and changed nothing */
export interface Held { code: 'held_for_review'; message?: string; held_order?: { id?: string } }
export const isHeld = (j: unknown): j is Held => !!j && typeof j === 'object' && (j as { code?: string }).code === 'held_for_review';

export type Outcome<T> = { ok: true; answer: T } | { ok: false; error: unknown };
const path = (b: DetailBooking, cmd: string) => '/v1/bookings/' + encodeURIComponent(b.id) + '/' + cmd;
/** one booking command, server first: the sending toast, the queued write with If-Match = the version read, then `wrote` on a yes
    (a held answer changed nothing: no wrote) or the red toast on a refusal */
export async function command<T>(b: DetailBooking, cmd: string, body: unknown, title: string, flags = false): Promise<Outcome<T>> {
  const bk = { opsId: b.id, opsVersion: b.version ?? undefined };
  api.toast({ kind: 'neutral', title: title + '…', id: b.external_id || b.id, status: 'SENDING', dur: 1500 });
  try {
    const send = (f: Record<string, boolean>) => api.queue(() => api.bookingWrite<T>('POST', path(b, cmd), bk, { ...(body as object), ...f }));
    const j = flags ? await withAnyway(send) : await send({});
    if (isHeld(j)) {
      api.toast({ kind: 'pending', title: title + ' held for review · nothing changed', id: b.external_id || b.id, status: 'HELD', sub: j.message || '', dur: 9000 });
    } else api.wrote('booking');
    return { ok: true, answer: j };
  } catch (e) {
    if (!(e as Refusal)?.declined) api.fail(title + ' refused · nothing changed', e);
    /* someone saved the booking first (409 stale_version): laOps reloads legacy's copy; the open detail reads it again too */
    if ((e as Refusal)?.code === 'stale_version') { try { const d = useBookingDetail(); if (d.id) void d.load(d.id); } catch { /* no store */ } }
    return { ok: false, error: e };
  }
}
export const loadCategories = () => api.get<{ categories?: CancelCategory[] }>('/v1/cancel-categories').then((j) => j?.categories ?? [], () => [] as CancelCategory[]);
/** the agent's contract cancellation policy (legacy agent.bookingChannel.cancelPolicy = GET /v1/agents/{id} booking_channel.cancel_policy) */
export const loadPolicy = (agentId: string | null | undefined) => !agentId ? Promise.resolve('')
  : api.get<{ booking_channel?: { cancel_policy?: string | null } }>('/v1/agents/' + encodeURIComponent(agentId)).then((j) => String(j?.booking_channel?.cancel_policy || ''), () => '');
export const previewPartial = (b: DetailBooking, body: unknown) => api.post<PartialPreview>(path(b, 'partial-cancel/preview'), body);
