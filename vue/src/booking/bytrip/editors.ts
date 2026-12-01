/* §vue7f · By trip's van editors, the pure part: what the screen draws and what each write sends, as legacy's adapters build them.
     Van stops        (08-app.js §vanStop vsOpen / vsEditOpen / vsSubmit / vsDelGo, ops/35-ops-van-jobs.js stopBody / vsSave / vsDel)
     driver of the day (08-app.js vanJobsDriverInfo, ops/35 vanJobsSetDriver: PUT /operations/van-days/{date}/{van} with the typed fields)
     ✂ van split       (booking/bookingV2VanSplit.js + bookingV2SplitRender.js, ops/34 bookingV2SplitApply: POST …/van-split {ad,chd,inf,foc})
   The rows read the server's answers only (GET /operations/van-stops, /operations/van-days, the booking's van_parts). Unit-tested in editors.test.ts. */
import type { ByTripNames, DriverDay, SrvBooking, SrvTrip, VanPart, VanStop } from './types';

const PAX_K = ['ad', 'chd', 'inf', 'foc'] as const;
export type SplitKey = typeof PAX_K[number];
export const PAX_LBL: Record<SplitKey, string> = { ad: 'AD', chd: 'CHD', inf: 'INF', foc: 'FOC' };
export const SPLIT_KEYS = PAX_K;
export type Heads4 = Record<SplitKey, number>;
const sum = (o: Heads4): number => o.ad + o.chd + o.inf + o.foc;
const str = (x: unknown): string => (x == null ? '' : String(x));

/* ── van stops ───────────────────────────────────────────────────────── */

/** legacy VS_KIND / VS_LEG */
export const VS_KIND: Record<string, { t: string; ic: string }> = { staff: { t: 'คนติดรถ', ic: '\u{1F464}' }, cargo: { t: 'ของ', ic: '\u{1F4E6}' } };
export const VS_LEG: Record<string, { t: string; ic: string; c: string; bg: string }> = {
  out: { t: 'ขาไป', ic: '→', c: '#0E7490', bg: '#E3F2F6' },
  ret: { t: 'ขากลับ', ic: '↩', c: '#8A6A1A', bg: '#FBF3E0' },
  both: { t: 'ไป-กลับ', ic: '⇆', c: '#534AB7', bg: '#EAE8FA' },
};
/** legacy vsLegOf: an unknown leg is the way out */
export const legOf = (s: { leg?: string | null } | null): 'out' | 'ret' | 'both' => { const v = s?.leg || 'out'; return v === 'ret' || v === 'both' ? v : 'out'; };

/** a stop row under its group (legacy _vsGrpRows): the stops riding that group's van, in the server's order */
export interface StopRowVM {
  id: string; kindIc: string; kindTxt: string; label: string; seats: number;
  leg: { t: string; ic: string; c: string; bg: string } | null; time: string; place: string; area: string; note: string;
}
/** the group's stops (legacy vsFor(date, rid) filtered to the group's van and number: here the server's group id) */
export function stopsOf(stops: VanStop[] | undefined, groupId: string): VanStop[] {
  if (!groupId) return [];
  return (stops || []).filter((s) => s.group_id === groupId);
}
/** legacy vsSeatsOfVan(…, isRet false): the seats the group's stops take on the way out (the server's `seats` of each stop on that leg) */
export function stopSeatsOut(stops: VanStop[]): number {
  return stops.filter((s) => legOf(s) !== 'ret').reduce((n, s) => n + (+(s.seats || 0)), 0);
}
export function stopRowVM(s: VanStop, names: ByTripNames): StopRowVM {
  const K = VS_KIND[s.kind] || VS_KIND.staff, lg = legOf(s);
  // legacy vsAreaName: the area's catalogue name, else the name kept on the stop
  const area = (s.area_id && names.areas[s.area_id]?.name) || str(s.area).trim();
  return { id: s.id, kindIc: K.ic, kindTxt: K.t, label: str(s.label), seats: +(s.seats || 0), leg: lg === 'out' ? null : VS_LEG[lg],
    time: str(s.time), place: str(s.place), area, note: str(s.note) };
}

/** the stop form (legacy #vanstop-modal's fields) */
export interface StopForm {
  id: string; date: string; rid: string; routeName: string; groupId: string;
  kind: 'staff' | 'cargo'; leg: 'out' | 'ret' | 'both'; label: string; pax: string; time: string; place: string; areaId: string;
  /** a stop's area kept by name only (legacy vs-zone: an area no longer in the catalogue) */
  zone: string;
  phone: string; note: string; payOn: boolean; payAmt: string; payWho: 'pier' | 'driver' | 'office'; payMethod: 'cash' | 'transfer';
}
/** legacy vsOpen: a new stop on the group's van */
export function newStopForm(date: string, rid: string, routeName: string, groupId: string): StopForm {
  return { id: '', date, rid, routeName, groupId, kind: 'staff', leg: 'out', label: '', pax: '1', time: '', place: '', areaId: '', zone: '', phone: '', note: '',
    payOn: false, payAmt: '', payWho: 'pier', payMethod: 'cash' };
}
/** legacy vsEditOpen: the stop as the server has it (an area the catalogue no longer has shows "— ไม่ระบุ —", as legacy's select) */
export function editStopForm(s: VanStop, routeName: string, names: ByTripNames): StopForm {
  const p = s.pay && +(s.pay.amount || 0) > 0 ? s.pay : null;
  return { id: s.id, date: s.service_date, rid: s.route_id, routeName, groupId: s.group_id || '', kind: s.kind === 'cargo' ? 'cargo' : 'staff', leg: legOf(s),
    label: str(s.label), pax: String(s.pax || 1), time: str(s.time), place: str(s.place),
    areaId: s.area_id && names.areas[s.area_id] ? s.area_id : '', zone: str(s.area), phone: str(s.phone), note: str(s.note),
    payOn: !!p, payAmt: p ? String(p.amount) : '', payWho: p && (p.who === 'driver' || p.who === 'office') ? p.who : 'pier', payMethod: p && p.method === 'transfer' ? 'transfer' : 'cash' };
}
/** legacy _vsFillAreas: the pickup areas by coarse zone (PK / KL / …), each sorted by name */
export function areaGroups(names: ByTripNames): { label: string; areas: { id: string; name: string }[] }[] {
  const all = Object.entries(names.areas).map(([id, a]) => ({ id, name: a.name || id, zone: a.zone || '' }));
  const zl = (z: string): string => (z === 'PK' ? 'ภูเก็ต · Phuket' : z === 'KL' ? 'เขาหลัก · Khao Lak' : (z || 'อื่น ๆ'));
  const zones = [...new Set(all.map((a) => a.zone))];
  return zones.map((z) => ({ label: zl(z), areas: all.filter((a) => a.zone === z).sort((a, b) => a.name.localeCompare(b.name)).map((a) => ({ id: a.id, name: a.name })) }))
    .filter((g) => g.areas.length);
}
/** legacy vsSubmit's checks, in its order: the alert it shows, or '' */
export function stopFormCheck(f: StopForm): string {
  if (!f.label.trim()) return 'Type what this stop is for';
  if (!f.place.trim()) return 'Type where the van stops';
  if (f.kind === 'staff' && !((parseInt(f.pax, 10) || 0) > 0)) return 'How many people ride along? Enter at least 1';
  if (f.payOn && !((parseFloat(f.payAmt) || 0) > 0)) return 'Enter the amount to collect, or choose No charge';
  if (!f.date || !f.rid) return 'Stop must belong to a programme on a date';
  return '';
}
/** ops/35 stopBody (from vsSubmit's record) + group_id, as vsSave sends it */
export function stopBody(f: StopForm, names: ByTripNames): Record<string, unknown> {
  const areaId = f.areaId.trim();
  const ar = areaId ? names.areas[areaId] : null;
  const zone = ar ? (ar.name || '') : f.zone.trim();
  const amt = f.payOn ? f.payAmt : 0;
  const body: Record<string, unknown> = {
    kind: f.kind === 'cargo' ? 'cargo' : 'staff', label: f.label.trim(),
    pax: f.kind === 'cargo' ? 0 : (parseInt(f.pax, 10) || 0),
    time: f.time.trim() || null, place: f.place.trim(),
    area_id: areaId || null, area: zone.trim() || null,
    leg: f.leg === 'ret' || f.leg === 'both' ? f.leg : 'out',
    phone: f.phone.trim() || null, note: f.note.trim() || null,
  };
  body.pay = (parseFloat(String(amt)) || 0) > 0 ? { amount: Math.round(parseFloat(String(amt)) * 100) / 100,
    who: f.payWho === 'driver' || f.payWho === 'office' ? f.payWho : 'pier', method: f.payMethod === 'transfer' ? 'transfer' : 'cash' } : null;
  body.group_id = f.groupId;
  return body;
}

/* ── the driver of the day ───────────────────────────────────────────── */

/** legacy vanJobsDriverInfo: the day's override over the van's own driver / phone / plate */
export function driverInfo(van: { driver: string; phone: string; plate: string }, o: DriverDay | null | undefined):
  { driver: string; phone: string; plate: string; override: boolean; plateOverride: boolean } {
  const od = str(o?.driver).trim() ? str(o?.driver) : '', op = str(o?.phone).trim() ? str(o?.phone) : '', opl = str(o?.plate).trim() ? str(o?.plate) : '';
  return { driver: od || van.driver || '', phone: op || van.phone || '', plate: opl || van.plate || '', override: !!(od || op || opl), plateOverride: !!opl };
}
/** ops/35 DRIVER_FIELD: the input → the field PUT /operations/van-days/{date}/{van} takes */
export const DRIVER_FIELD: Record<string, 'driver' | 'driver_phone' | 'plate'> = { driver: 'driver', phone: 'driver_phone', plate: 'plate' };
export const driverPath = (date: string, vanId: string): string => '/operations/van-days/' + encodeURIComponent(date) + '/' + encodeURIComponent(vanId);

/* ── ✂ van split ──────────────────────────────────────────────────────── */

const partHeads = (p: VanPart): Heads4 => ({ ad: +(p.ad || 0), chd: +(p.chd || 0), inf: +(p.inf || 0), foc: +(p.foc || 0) });
function tripHeads(t: SrvTrip): Heads4 {
  const o: Heads4 = { ad: 0, chd: 0, inf: 0, foc: 0 };
  for (const [k, v] of Object.entries(t.pax || {})) { const c = k.replace(/_(fr|th)$/, '') as SplitKey; if ((PAX_K as readonly string[]).includes(c)) o[c] += +v || 0; }
  return o;
}
/** legacy bookingV2VanSplit: the heads the dialog splits from · split again → the first part; else the booking's biggest trip */
export function splitPool(b: SrvBooking, t: SrvTrip | null): { pool: Heads4; again: boolean } {
  const parts = t?.operations?.van_parts || [];
  const split = parts.length > 1 || (parts.length === 1 && (parts[0].source || 'main') !== 'main');
  if (split) return { pool: partHeads(parts[0]), again: true };
  let pool: Heads4 = { ad: 0, chd: 0, inf: 0, foc: 0 };
  (b.trips || []).forEach((x) => { const p = tripHeads(x); if (sum(p) > sum(pool)) pool = p; });
  return { pool, again: false };
}
/** the dialog's state (legacy _bkSplitM) */
export interface SplitForm { bkId: string; tripId: string; lead: string; pool: Heads4; again: boolean; mv: Heads4 }
/** legacy bookingV2SplitRender's figures */
export function splitView(m: SplitForm): { n: number; tot: number; keep: Heads4; warn: string; can: boolean; line: (o: Heads4) => string } {
  const n = sum(m.mv), tot = sum(m.pool);
  const keep: Heads4 = { ad: Math.max(0, m.pool.ad - m.mv.ad), chd: Math.max(0, m.pool.chd - m.mv.chd), inf: Math.max(0, m.pool.inf - m.mv.inf), foc: Math.max(0, m.pool.foc - m.mv.foc) };
  const strand = (o: Heads4): boolean => (o.chd + o.inf) > 0 && !o.ad;
  const warn = n > 0 ? (strand(m.mv) ? 'คันใหม่' : (strand(keep) ? 'คันเดิม' : '')) : '';
  const line = (o: Heads4): string => PAX_K.filter((k) => o[k]).map((k) => o[k] + ' ' + PAX_LBL[k]).join(' · ') || '—';
  return { n, tot, keep, warn, can: n >= 1 && n < tot, line };
}
/** legacy bookingV2SplitSet: a typed figure, kept between 0 and what the pool has */
export function splitSet(m: SplitForm, k: SplitKey, v: string | number): SplitForm {
  return { ...m, mv: { ...m.mv, [k]: Math.max(0, Math.min(+m.pool[k] || 0, parseInt(String(v), 10) || 0)) } };
}
/** ops/34 bookingV2SplitApply's body: the heads to move off the main part */
export const splitBody = (m: SplitForm): Heads4 => ({ ad: +m.mv.ad || 0, chd: +m.mv.chd || 0, inf: +m.mv.inf || 0, foc: +m.mv.foc || 0 });
export const sumHeads = sum;
