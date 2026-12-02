/* §vue7g · By trip's last editors, the pure part: what each dialog draws and what each write sends, as legacy's adapters build them.
     ⤴ whole-van upgrade   (booking/bookingV2VanUpgrade.js, bookingV2UpgVanModal / ConfirmView / Apply, 08-app.js §upgVan;
                            ops/34-ops-vans.js: POST /operations/van-groups/{id}/upgrade · …/upgrade/undo)
     a row's pickup zone   (booking/bookingV2ZonePickOpen / Sel / Zone / Filter; ops/74-ops-pickup-plan.js: GET /v1/bookings/{id}/pickup-area-plan,
                            PATCH /v1/bookings/{id} {pickup_area_id, refresh_pickup_times?, follow_zone?} with If-Match)
     ⇆ boat split          (booking/bookingV2BoatSplit*.js; ops/37-ops-boat-assign.js bookingV2BoatSplitApply: PATCH /operations/trip-ops/{trip}
                            {boat_id} | {boat_splits}); ⚡ เกลี่ยอัตโนมัติ asks the server (POST /v1/bookings/{id}/trips/{trip}/boat-split/fill)
     ⤴ route Upgrade       (booking/bookingV2BoatUpgrade.js, bookingV2UpgModal / Pick / Chip / Ticket / Apply, 08-app.js §upgUi2;
                            ops/40 laOpsBookingAction: POST /v1/bookings/{id}/upgrade with If-Match; …/upgrade/undo (ops/40 bookingV2UpgUndo))
     the undo / blocked sheet (08-app.js bkUpgSheet, bkUpgUndoBlocked)
   Every figure comes from the server's answers (the day's bookings, GET /v1/availability, /operations/by-trip boats, the upgrade targets,
   the pickup-area plan). Nothing here decides whether a move may happen: the server's 409s do. Unit-tested in upgrades.test.ts. */
import { paxAll, shortRoute } from '../detail/actions';
import { familyOf, RELEASED, routeOf, zoneColor, zoneLabel, zoneOrder, type DayInput } from './bytrip';
import { boatCap, boatLoad, paxOnBoat, routeBoats, splitsOn, tripOf } from './boats';
import { finalText, partTime } from './vans';
import type { AvailRow, SrvBooking, SrvTrip } from './types';

const str = (x: unknown): string => (x == null ? '' : String(x));
const enc = (x: unknown): string => encodeURIComponent(str(x));
/** legacy laPierName (04-data-core.js): the pier's name in the staff's language */
export function pierName(p: string | null | undefined): string {
  try { if (typeof window !== 'undefined' && typeof window.laPierName === 'function') return String(window.laPierName(p || '')); } catch { /* none */ }
  return str(p);
}
/** legacy bkUpgRouteName */
export const routeName = (inp: DayInput, rid: string): string => routeOf(inp.cat, rid)?.name || rid || '';
/** legacy bkUpgVanDepart / pckDepOf: the programme's first departure */
export const departOf = (inp: DayInput, rid: string): string => str((routeOf(inp.cat, rid)?.times || [])[0]);
/** legacy bkUpgPierOf: the programme's pier (a land route: 'other') */
export const pierOf = (inp: DayInput, rid: string): string => { const r = routeOf(inp.cat, rid); if (!r) return ''; return r.kind === 'land' ? 'other' : (r.pier || 'other'); };
/** legacy bkUpgTripOn: the booking's seat trip that day (on that route) */
export function seatTrip(b: SrvBooking | null | undefined, date: string, rid?: string): SrvTrip | null {
  return ((b && b.trips) || []).find((t) => t && t.service_date === date && (!rid || t.route_id === rid) && t.booking_mode !== 'charter') || null;
}
/** legacy bkUpgActive over ops/40's trip.upg */
export function upgOf(t: SrvTrip | null): NonNullable<NonNullable<SrvTrip['operations']>['upgrade']> | null {
  const u = t?.operations?.upgrade;
  if (!t || !u || !u.from_route_id || !u.to_route_id || t.route_id !== u.to_route_id || (u.to_date || t.service_date) !== t.service_date) return null;
  return u;
}
const leadOf = (b: SrvBooking): string => str(b.lead_pax || b.voucher_ref || b.id);

/* ── the programmes a trip / a van can move to (GET /v1/bookings/{id}/upgrade-targets) ─────────────── */

export interface UpgTarget { rid: string; name: string; pier: string; free: number | null; allowed: boolean }
export const targetsPath = (bkId: string): string => '/v1/bookings/' + enc(bkId) + '/upgrade-targets';
/** ops/94 bookingV2UpgTargets: the server's list, its free seats as it says them */
export function targetsOf(j: unknown): UpgTarget[] {
  const list = ((j as { targets?: { route_id: string; route_name?: string; pier?: string | null; free_seats?: number | null; allowed?: boolean }[] } | null)?.targets) || [];
  return list.map((x) => ({ rid: x.route_id, name: str(x.route_name || x.route_id), pier: str(x.pier || 'other'), free: x.free_seats == null ? null : +x.free_seats || 0, allowed: x.allowed !== false }));
}
/** the piers in legacy's order: the programme's own pier first */
export function pierOrder(T: UpgTarget[], fromPier: string): string[] {
  const out: string[] = [];
  T.forEach((x) => { if (!out.includes(x.pier)) out.push(x.pier); });
  return out.sort((a, c) => (a === fromPier ? 0 : 1) - (c === fromPier ? 0 : 1));
}

/* ── the day's seats of a programme (legacy getAllotment, as ops/50 fills it from GET /v1/availability) ── */

export interface Allot { has: boolean; cap: number; free: number; used: number }
export function allotOf(inp: DayInput, rid: string): Allot & { booked: number | null } {
  const a: AvailRow | undefined = inp.avail.find((x) => x.route_id === rid && x.service_date === inp.date);
  const deps = a?.deployments || [];
  if (!a || a.unlimited || !deps.length) return { has: false, cap: 0, free: 0, used: 0, booked: null };
  const pool = deps.filter((d) => !d.chartered).reduce((n, d) => n + Math.max(0, Math.round(+d.capacity || 0)), 0);
  const all = deps.reduce((n, d) => n + Math.max(0, Math.round(+d.capacity || 0)), 0);
  const free = Math.max(0, +(a.available_seats || 0));
  return { has: true, cap: pool || all, free, used: +a.booked_pax || 0, booked: +a.booked_pax || 0 };
}

/* ── ⤴ whole-van upgrade ─────────────────────────────────────────────── */

export interface VanMember { bkId: string; tripId: string; lead: string; pax: number; pick: string; upg: ReturnType<typeof upgOf> }
/** legacy bkUpgVanMembers: the live bookings whose seat trip of the day on the programme rides the group (by its server id) */
export function vanMembers(inp: DayInput, rid: string, sid: string): VanMember[] {
  const out: VanMember[] = [];
  if (!sid) return out;
  for (const b of inp.bookings) {
    if (!b || RELEASED.includes(b.status)) continue;
    const t = seatTrip(b, inp.date, rid); if (!t) continue;
    const parts = t.operations?.van_parts || [];
    const part = parts.find((p) => p.group?.id === sid); if (!part) continue;
    const pick = (parts.length > 1 || (part.source || 'main') !== 'main' ? partTime(part) : '') || finalText(t) || str(t.pickup_text);
    out.push({ bkId: b.id, tripId: t.id, lead: leadOf(b), pax: paxAll(t.pax), pick: pick.trim(), upg: upgOf(t) });
  }
  return out;
}
/** legacy bkUpgVanOf: every member came with one whole-van upgrade onto this programme → where from (the group bar shows ↩ ยกเลิก Upgrade) */
export function vanUpgOf(m: VanMember[], rid: string): { from: string; key: string } | null {
  if (!m.length) return null;
  let key: string | null = null;
  for (const x of m) {
    const v = x.upg?.van; if (!x.upg || !v || x.upg.to_route_id !== rid) return null;
    if (key === null) key = str(v.key); else if (key !== str(v.key)) return null;
  }
  return { from: str(m[0].upg!.from_route_id), key: key || '' };
}
/** legacy bkUpgVanBoatsNeed: the fewest boats of the programme (biggest first) that seat this many · 0 none needed · -1 not enough */
export function boatsNeed(caps: number[], pax: number): number {
  const c = caps.slice().sort((a, b) => b - a);
  if (pax <= 0) return 0;
  let n = 0, s = 0;
  for (const x of c) { s += x; n++; if (s >= pax) return n; }
  return -1;
}
/** the dialog's state (legacy _bkUpgVan) */
export interface VanUpgForm {
  sid: string; g: number; rid: string; zone: string; date: string; vanId: string; vanName: string;
  to: string; reason: string; charge: string; pick: string; pick0: string;
  view: 'form' | 'confirm'; targets: UpgTarget[] | null;
}
export function vanUpgForm(inp: DayInput, vg: { sid: string; g: number; rid: string; zone: string; vid: string }): VanUpgForm | string {
  const m = vanMembers(inp, vg.rid, vg.sid);
  if (!m.length) return 'No booking in this van group.';
  const p0 = m.map((x) => x.pick).find(Boolean) || '';
  return { sid: vg.sid, g: vg.g, rid: vg.rid, zone: vg.zone, date: inp.date, vanId: vg.vid, vanName: vg.vid ? (inp.names.vans[vg.vid]?.name || vg.vid) : '',
    to: '', reason: '', charge: '0', pick: p0, pick0: p0, view: 'form', targets: null };
}
/** what the van dialog draws (bookingV2UpgVanModal / bookingV2UpgVanConfirmView) */
export function vanUpgView(inp: DayInput, f: VanUpgForm) {
  const m = vanMembers(inp, f.rid, f.sid);
  const pax = m.reduce((n, x) => n + x.pax, 0);
  const T = f.targets || [];
  const fromPier = pierOf(inp, f.rid), dFrom = departOf(inp, f.rid);
  const piers = pierOrder(T, fromPier).map((p) => ({ pier: p, name: pierName(p), same: p === fromPier,
    rows: T.filter((x) => x.pier === p).map((x) => ({ ...x, full: x.free != null && x.free < pax, on: f.to === x.rid, dep: departOf(inp, x.rid) })) }));
  const al = allotOf(inp, f.rid);
  const bkF = al.has ? al.booked : null;
  const caps = routeBoats(inp, f.rid).map((x) => x.cap || boatCap(inp, x.boatId));
  const leftF = bkF == null ? null : Math.max(0, bkF - pax);
  const math = bkF == null ? null : { from: routeName(inp, f.rid), now: bkF, nBoats: caps.length, needNow: boatsNeed(caps, bkF), left: leftF!, needAfter: boatsNeed(caps, leftF!) };
  const dTo = f.to ? departOf(inp, f.to) : '';
  const pickChanged = f.pick.trim() !== f.pick0.trim();
  const charge = Math.max(0, Math.round((parseFloat(String(f.charge).replace(/[^0-9.]/g, '')) || 0) * 100) / 100);
  return {
    m, pax, piers, fromName: routeName(inp, f.rid), fromPier, fromPierName: pierName(fromPier), dFrom, dTo, toName: f.to ? routeName(inp, f.to) : '',
    toPier: f.to ? pierOf(inp, f.to) : '', toPierName: f.to ? pierName(pierOf(inp, f.to)) : '', math, timeWarn: !!(f.to && dFrom && dTo && dFrom !== dTo), pickChanged, charge,
    vanName: f.vanName || 'ยังไม่เลือกรถ',
  };
}
/** legacy bookingV2UpgVanApply's form checks (go !== true): the alert, or '' · the seats are the server's (409 not_enough_seats) */
export function vanUpgCheck(f: VanUpgForm): string {
  if (!f.to) return 'Pick the destination programme.';
  if (!f.reason.trim()) return 'Enter a reason.';
  return '';
}
/** ops/34 bookingV2UpgVanApply(true)'s body · a changed pickup goes as the server's three fields (laOps.pickupWindow), else as typed */
export function vanUpgBody(f: VanUpgForm, win: (t: string) => { pickupTime?: string; pickupTimeEnd?: string; pickupAtPier?: boolean } | null): Record<string, unknown> {
  const pick = f.pick.trim(), changed = pick !== f.pick0.trim();
  const body: Record<string, unknown> = { to_route_id: f.to, reason: f.reason.trim(),
    charge: Math.max(0, Math.round((parseFloat(String(f.charge).replace(/[^0-9.]/g, '')) || 0) * 100) / 100) };
  if (changed) {
    const w = win(pick);
    if (w === null) body.pickup_time = pick;
    else { body.pickup_time = w.pickupTime || null; body.pickup_time_end = w.pickupTimeEnd || null; body.pickup_at_pier = !!w.pickupAtPier; }
  }
  return body;
}
export const vanUpgPath = (sid: string): string => '/operations/van-groups/' + enc(sid) + '/upgrade';
export const vanUndoPath = (sid: string): string => '/operations/van-groups/' + enc(sid) + '/upgrade/undo';

/* ── the undo / blocked sheet (legacy bkUpgSheet + bkUpgUndoBlocked) ─────────────── */

export interface SheetRow { k: string; amt?: string; text: string }
export interface SheetVM {
  blk: boolean; dd: string; wd: string; my: string; chip: string;
  head: { a: string; red?: string; tail?: string };
  who: string; ini: string; whoSub: string; pax: number;
  to: { lbl: string; name: string; rid: string; color: string; S: Allot; bad: boolean; hot: boolean; chip: { t: string; k: string } | null };
  from: { lbl: string; name: string; rid: string; color: string; S: Allot; bad: boolean; hot: boolean; chip: { t: string; k: string } | null };
  unit: number; rows: SheetRow[]; tip: { t: string; b?: boolean }[]; okLabel: string; goLabel: string; canGo: boolean;
}
const tt = (x: string): string => { try { return typeof window !== 'undefined' && window.laT ? String(window.laT(x)) : x; } catch { return x; } };
/** legacy bkUpgSheet's header date */
function dayParts(date: string): { dd: string; wd: string; my: string } {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date || ''); if (!m) return { dd: '', wd: '', my: '' };
  const D = new Date(+m[1], +m[2] - 1, +m[3]);
  return { dd: String(+m[3]), wd: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][D.getDay()],
    my: ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'][D.getMonth()] + ' ' + m[1] };
}
export interface SheetIn {
  mode: 'ask' | 'blocked'; date: string; toRid: string; fromRid: string; who: string; whoSub: string; pax: number;
  title?: string; rows?: SheetRow[]; tip?: string; okLabel?: string;
  /** blocked: the server's numbers (409 not_enough_seats {needed, free}); null = the old programme is not running */
  short?: { free: number } | null;
}
export function sheetVM(inp: DayInput, o: SheetIn): SheetVM {
  const blk = o.mode !== 'ask';
  const colOf = (rid: string): string => familyOf(inp.cat, inp.srv, rid)?.color || '#1F5FBF';
  const toA = allotOf(inp, o.toRid);
  let F: Allot = allotOf(inp, o.fromRid);
  if (blk) F = o.short ? { has: true, cap: 0, free: Math.max(0, o.short.free), used: 0 } : { has: false, cap: 0, free: 0, used: 0 };
  const need = +o.pax || 0, short = Math.max(0, need - F.free);
  const chipOf = (S: Allot, bad: boolean, tag: string): { t: string; k: string } | null => tag ? { t: tag, k: 'full' } : (!S.has ? null
    : (S.free <= 0 ? { t: bad && short ? tt('เต็ม') + ' · ' + tt('ขาด') + ' ' + short : tt('เต็ม'), k: 'full' }
      : (bad && short ? { t: tt('ว่าง') + ' ' + S.free + ' · ' + tt('ขาด') + ' ' + short, k: 'full' } : { t: tt('ว่าง') + ' ' + S.free, k: S.free <= 5 ? 'low' : 'ok' })));
  const fromNm = routeName(inp, o.fromRid), toNm = routeName(inp, o.toRid);
  const sn = shortRoute(fromNm) || fromNm;
  let head: SheetVM['head'] = { a: o.title || '' }, tip: SheetVM['tip'] = o.tip ? [{ t: o.tip }] : [];
  let fromTag = '';
  if (blk && !o.short) {
    fromTag = tt('ไม่วิ่งวันนี้');
    head = { a: sn + ' ' + tt('ไม่ได้วิ่งวันนี้'), red: tt('จึงย้ายกลับไม่ได้') };
    tip = [{ t: tt('โปรแกรมเดิมไม่มีรอบในวันที่เลือก · ถ้าต้องย้ายจริง ให้เปิดรอบของโปรแกรมนั้นก่อน') }];
  } else if (blk) {
    head = { a: sn + ' ' + (F.free > 0 ? tt('ว่างไม่พอ') : tt('เต็มแล้ว')), red: tt('ขาดอีก') + ' ' + short + ' ' + tt('ที่'), tail: tt('จึงย้ายกลับไม่ได้') };
    tip = [{ t: tt('ที่นั่งเดิมถูกใช้ไปแล้วหลังย้ายออก') + ' · ' + tt('ต้องทำให้') + ' ' + sn + ' ' + tt('ว่างอย่างน้อย') + ' ' }, { t: need + ' ' + tt('ที่'), b: true },
      { t: ' ' + tt('ก่อน เช่น ย้ายบุคกิ้งอื่นออก หรือเพิ่มเรือของโปรแกรมนั้น') }];
  }
  const ini = str(o.who).trim().split(/\s+/).slice(0, 2).map((w) => w.charAt(0)).join('').toUpperCase();
  return {
    blk, ...dayParts(o.date), chip: blk ? tt('ยกเลิก Upgrade ไม่ได้') : tt('ยกเลิก Upgrade'), head,
    who: o.who, ini: ini || '?', whoSub: o.whoSub || (need + ' pax'), pax: need,
    to: { lbl: tt('ตอนนี้อยู่ที่'), name: toNm, rid: o.toRid, color: colOf(o.toRid), S: toA, bad: false, hot: false, chip: chipOf(toA, false, '') },
    from: { lbl: tt('ย้ายกลับไป'), name: fromNm, rid: o.fromRid, color: colOf(o.fromRid), S: F, bad: blk, hot: true, chip: chipOf(F, blk, blk && !F.has ? fromTag : '') },
    unit: Math.max(1, Math.ceil(Math.max(F.cap, toA.cap, 1) / 36)), rows: o.rows || [], tip, okLabel: o.okLabel || tt('ยืนยัน'),
    goLabel: tt('ดูบุคกิ้งของ') + ' ' + sn, canGo: blk && !!o.fromRid && !!o.short,
  };
}
/** legacy bkUpgSheet's seat dots */
export function dots(S: Allot, unit: number): boolean[] {
  if (!S.has || !S.cap) return [];
  const tot = Math.ceil(S.cap / unit); let on = Math.round(S.used / unit);
  if (S.free > 0) on = Math.min(on, tot - 1); if (S.used > 0) on = Math.max(on, 1); on = Math.min(on, tot);
  return Array.from({ length: tot }, (_, i) => i < on);
}
/** the sheet's money rows (ops/34 van undo: the charges not collected go, the collected stay) */
export function vanUndoRows(inp: DayInput, m: VanMember[]): SheetRow[] {
  let uncol = 0, col = 0;
  m.forEach((x) => {
    const b = inp.bookings.find((y) => y.id === x.bkId), id = x.upg?.upgrade_id;
    const it = id ? (b?.upgrades || []).find((y) => y.id === id) : null;
    if (it) { if (it.collected) col += +(it.sell_price || 0); else uncol += +(it.sell_price || 0); }
  });
  const rw: SheetRow[] = [];
  if (uncol) rw.push({ k: tt('ค่า Upgrade'), amt: '฿' + uncol.toLocaleString(), text: ' ' + tt('ยังไม่เก็บ · จะถูกลบออก') });
  if (col) rw.push({ k: tt('เก็บแล้ว'), text: '฿' + col.toLocaleString() + ' ' + tt('คงไว้ในบุคกิ้ง') });
  return rw;
}

/* ── a row's pickup zone (legacy bookingV2ZonePickOpen …, ops/74) ──────────────── */

export interface ZoneArea { id: string; name: string; region: string; zone: string }
export interface ZonePickForm { bkId: string; tripId: string; date: string; who: string; ref: string; cur: string; curName: string; sel: string; zone: string; q: string; time: boolean; follow: boolean; plan: ZonePlan | null }
export interface ZonePlan { changes: { date: string; from: string; to: string }[]; zoneDiff: boolean; priceZones: string[]; areaZone: string; same: boolean }
const nz = (z: string | null | undefined): string => (z === 'NT' ? 'NoTransfer' : (z || ''));
export function zonePickForm(inp: DayInput, bkId: string): ZonePickForm | null {
  const b = inp.bookings.find((x) => x.id === bkId); if (!b) return null;
  const date = inp.date, cur = str(b.pickup_area_id);
  const curA = cur ? inp.names.areas[cur] : null;
  const tz = nz((b.trips || []).find((t) => t && t.service_date === date && t.zone)?.zone || (b.trips || []).find((t) => t && t.zone)?.zone);
  let def = (tz === 'NoTransfer' && curA && nz(curA.zone) !== 'NoTransfer') ? nz(curA.zone) : (tz || (curA ? nz(curA.zone) : ''));
  const zones = new Set(Object.values(inp.names.areas).map((a) => nz(a.zone)));
  if (!zones.has(def)) def = '';
  return { bkId: b.id, tripId: tripOf(b, date)?.id || '', date, who: str(b.lead_pax), ref: str(b.voucher_ref || b.external_id || b.id), cur,
    curName: (curA && curA.name) || str(b.pickup_area).trim() || '—', sel: cur, zone: def, q: '', time: true, follow: true, plan: null };
}
/** legacy bookingV2ZonePickOpen's list: the active areas by zone (zone order), each by name */
export function zoneGroups(inp: DayInput): { z: string; label: string; color: string; areas: ZoneArea[] }[] {
  const all = Object.entries(inp.names.areas).map(([id, a]) => ({ id, name: a.name || id, region: str(a.region), zone: str(a.zone) }));
  const zones = [...new Set(all.map((a) => a.zone))].sort((x, y) => zoneOrder(x) - zoneOrder(y));
  return zones.map((z) => ({ z: nz(z), label: zoneLabel(z), color: zoneColor(z), areas: all.filter((a) => a.zone === z).sort((x, y) => x.name.localeCompare(y.name)) }));
}
/** the zone chips (each zone once, then ทั้งหมด) */
export function zoneChips(inp: DayInput): { z: string; label: string; color: string }[] {
  const zs = [...new Set(zoneGroups(inp).map((g) => g.z))];
  return zs.map((z) => ({ z, label: zoneLabel(z), color: z ? zoneColor(z) : '#5F5E5A' })).concat([{ z: '', label: tt('ทั้งหมด'), color: '#5F5E5A' }]);
}
export const planPath = (bkId: string): string => '/v1/bookings/' + enc(bkId) + '/pickup-area-plan';
/** ops/74 _bkV2ZonePickPlan: the server's plan (GET …/pickup-area-plan?pickup_area_id=) */
export function planOf(j: unknown): ZonePlan {
  const d = (j || {}) as { changes?: { service_date?: string; from?: string | null; to?: string | null }[]; zone_differs?: boolean; price_zones?: string[]; area_zone?: string; same?: boolean };
  return { changes: (d.changes || []).map((c) => ({ date: str(c.service_date), from: str(c.from), to: str(c.to) })), zoneDiff: !!d.zone_differs,
    priceZones: Array.isArray(d.price_zones) ? d.price_zones.slice() : [], areaZone: str(d.area_zone), same: !!d.same };
}
/** ops/74 bookingV2ZonePickConfirm's body: the area, the time box (only when shown) and the zone box (only when shown and ticked) */
export function zonePickBody(f: ZonePickForm): Record<string, unknown> {
  const body: Record<string, unknown> = { pickup_area_id: f.sel };
  if (f.plan && f.plan.changes.length) body.refresh_pickup_times = !!f.time;
  if (f.plan && f.plan.zoneDiff && f.follow) body.follow_zone = true;
  return body;
}

/* ── ⇆ boat split (legacy bookingV2BoatSplit* · ops/37) ─────────────────────────── */

const PK = ['ad', 'chd', 'inf', 'foc'] as const;
export type BsKey = typeof PK[number];
export const BS_KEYS = PK;
export const BS_LBL: Record<BsKey, string> = { ad: 'AD', chd: 'CHD', inf: 'INF', foc: 'FOC' };
export type Heads = Record<BsKey, number>;
const hsum = (p: Heads): number => p.ad + p.chd + p.inf + p.foc;
function tripHeads(t: SrvTrip): Heads {
  const o: Heads = { ad: 0, chd: 0, inf: 0, foc: 0 };
  for (const [k, v] of Object.entries(t.pax || {})) { const c = k.replace(/_(fr|th)$/, '') as BsKey; if ((PK as readonly string[]).includes(c)) o[c] += +v || 0; }
  return o;
}
export interface BsPart extends Heads { boatId: string }
export interface BsForm { bkId: string; tripId: string; rid: string; date: string; lead: string; pool: Heads; parts: BsPart[] }
/** legacy bookingV2BoatSplit: the booking's biggest trip of the day, the parts it has, else its boat + an empty part */
export function bsOpen(inp: DayInput, bkId: string, rid: string): BsForm | string {
  const b = inp.bookings.find((x) => x.id === bkId); if (!b) return '';
  const date = inp.date;
  let pool: Heads = { ad: 0, chd: 0, inf: 0, foc: 0 };
  (b.trips || []).forEach((t) => { if (t.service_date !== date) return; const p = tripHeads(t); if (hsum(p) > hsum(pool)) pool = p; });
  if (hsum(pool) < 2) return 'บุคกิ้งนี้มีคนเดียว แยกลงหลายลำไม่ได้';
  const t = tripOf(b, date, rid) || tripOf(b, date);
  const ex = splitsOn(t);
  const parts: BsPart[] = ex
    ? ex.map((s) => ({ boatId: s.boat_id || '', ad: +(s.ad || 0), chd: +(s.chd || 0), inf: +(s.inf || 0), foc: +(s.foc || 0) }))
    : [{ boatId: t?.operations?.boat_id || t?.charter_boat_id || '', ...pool }, { boatId: '', ad: 0, chd: 0, inf: 0, foc: 0 }];
  return { bkId: b.id, tripId: t?.id || '', rid: t?.route_id || rid, date, lead: str(b.lead_pax || b.voucher_ref || b.id), pool, parts };
}
/** legacy bkBoatSplitPool: the boats deployed on the trip's route that day, the booking's own, its charter boat */
export function bsBoats(inp: DayInput, f: BsForm): { id: string; name: string }[] {
  const b = inp.bookings.find((x) => x.id === f.bkId), t = tripOf(b, f.date);
  const out: string[] = [];
  const push = (id: string | null | undefined): void => { if (id && !out.includes(id) && inp.names.boats[id]) out.push(id); };
  inp.avail.filter((a) => a.service_date === f.date && (!f.rid || a.route_id === f.rid)).forEach((a) => (a.deployments || []).forEach((d) => push(d.boat_id)));
  (splitsOn(t) || []).forEach((s) => push(s.boat_id)); push(t?.operations?.boat_id); push(t?.charter_boat_id);
  return out.map((id) => ({ id, name: inp.names.boats[id]?.name || id }));
}
/** what the split dialog draws (legacy bookingV2BoatSplitRender) · the loads are the server's (/operations/by-trip boats) */
export function bsView(inp: DayInput, f: BsForm) {
  const b = inp.bookings.find((x) => x.id === f.bkId) || null;
  const other = (id: string): number => Math.max(0, boatLoad(inp, id) - (b ? paxOnBoat(b, f.date, id) : 0));
  const pool = bsBoats(inp, f);
  const tot = hsum(f.pool), used = f.parts.reduce((s, p) => s + hsum(p), 0), leftN = tot - used;
  const ids = f.parts.map((p) => p.boatId).filter(Boolean);
  const dup = ids.some((x, i) => ids.indexOf(x) !== i);
  const noBoat = f.parts.some((p) => hsum(p) > 0 && !p.boatId);
  const over: string[] = [];
  const parts = f.parts.map((p, i) => {
    const n = hsum(p), cap = p.boatId ? boatCap(inp, p.boatId) : 0, oth = p.boatId ? other(p.boatId) : 0, load = oth + n;
    const bad = cap > 0 && load > cap;
    if (p.boatId && bad) over.push((inp.names.boats[p.boatId]?.name || p.boatId) + ' เกิน ' + (load - cap));
    const opts = pool.map((x) => {
      const taken = f.parts.some((q, j) => j !== i && q.boatId === x.id), xo = other(x.id);
      return { id: x.id, text: x.name + ' · จุ ' + boatCap(inp, x.id) + (xo ? ' · มีอยู่แล้ว ' + xo : '') + (taken ? ' · เลือกไปแล้ว' : ''), taken };
    });
    const boxes = PK.map((k) => { const o2 = f.parts.reduce((s, q, j) => s + (j === i ? 0 : q[k]), 0); return { k, room: Math.max(0, f.pool[k] - o2), v: p[k] }; });
    return { i, n, cap, other: oth, load, bad, pct: cap > 0 ? Math.min(100, load / cap * 100) : 0, color: p.boatId ? (inp.names.boats[p.boatId]?.color || '#5B289A') : '#b9b6ae', opts, boxes, boatId: p.boatId };
  });
  const tallyOk = leftN === 0 && !dup && !noBoat;
  const tallyMsg = dup ? 'เลือกเรือซ้ำลำ' : (noBoat ? 'มีก้อนที่ยังไม่ได้เลือกเรือ' : (leftN > 0 ? 'ยังไม่ได้จัด ' + leftN + ' คน' : (leftN < 0 ? 'เกินมา ' + (-leftN) + ' คน' : 'ครบพอดี')));
  return { tot, used, leftN, parts, over, noPool: !pool.length, can: leftN === 0 && used > 0 && !dup && !noBoat, tallyOk, tallyMsg, nSave: f.parts.filter((p) => hsum(p) > 0).length };
}
/** legacy bookingV2BoatSplitSet: a typed figure, between 0 and what the other parts left */
export function bsSet(f: BsForm, i: number, k: BsKey, v: string | number): BsForm {
  if (!f.parts[i]) return f;
  const o2 = f.parts.reduce((s, p, j) => s + (j === i ? 0 : p[k]), 0);
  const parts = f.parts.map((p, j) => (j === i ? { ...p, [k]: Math.max(0, Math.min(Math.max(0, f.pool[k] - o2), parseInt(String(v), 10) || 0)) } : p));
  return { ...f, parts };
}
export const bsSetBoat = (f: BsForm, i: number, id: string): BsForm => ({ ...f, parts: f.parts.map((p, j) => (j === i ? { ...p, boatId: id || '' } : p)) });
export const bsAdd = (f: BsForm): BsForm => ({ ...f, parts: f.parts.concat([{ boatId: '', ad: 0, chd: 0, inf: 0, foc: 0 }]) });
export const bsDel = (f: BsForm, i: number): BsForm => (f.parts.length <= 1 ? f : { ...f, parts: f.parts.filter((_, j) => j !== i) });
/** ops/37 bookingV2BoatSplitApply's checks and body: the alert, nothing (a courtesy stop), or the PATCH body */
export function bsBody(f: BsForm): { alert: string } | null | { body: { boat_id: string } | { boat_splits: { boat_id: string; ad: number; chd: number; inf: number; foc: number }[] }; parts: BsPart[] } {
  const parts = f.parts.filter((p) => hsum(p) > 0);
  if (!parts.length) return null;
  if (parts.reduce((n, p) => n + hsum(p), 0) !== hsum(f.pool)) return null;
  if (parts.some((p) => !p.boatId)) return { alert: 'ยังมีก้อนที่ไม่ได้เลือกเรือ' };
  const ids = parts.map((p) => p.boatId);
  if (ids.some((x, i) => ids.indexOf(x) !== i)) return { alert: 'เลือกเรือซ้ำลำ — รวมให้เป็นก้อนเดียว หรือเปลี่ยนลำ' };
  return { body: parts.length === 1 ? { boat_id: parts[0].boatId } : { boat_splits: parts.map((p) => ({ boat_id: p.boatId, ad: p.ad, chd: p.chd, inf: p.inf, foc: p.foc })) }, parts };
}
export const fillPath = (bkId: string, tripId: string): string => '/v1/bookings/' + enc(bkId) + '/trips/' + enc(tripId) + '/boat-split/fill';
export const fillBody = (f: BsForm) => ({ parts: f.parts.map((p) => ({ boat_id: p.boatId || null, ad: p.ad, chd: p.chd, inf: p.inf, foc: p.foc })) });
/** the server's spread (its answer's parts, in the same order) back into the dialog */
export function fillApply(f: BsForm, j: unknown): BsForm {
  const ps = ((j as { parts?: { boat_id?: string | null; ad?: number; chd?: number; inf?: number; foc?: number }[] } | null)?.parts) || [];
  if (ps.length !== f.parts.length) return f;
  return { ...f, parts: f.parts.map((p, i) => ({ boatId: p.boatId, ad: +(ps[i].ad || 0), chd: +(ps[i].chd || 0), inf: +(ps[i].inf || 0), foc: +(ps[i].foc || 0) })) };
}
export const bsSum = hsum;

/* ── ⤴ route Upgrade (legacy bookingV2BoatUpgrade → bookingV2UpgModal, §upgUi2) ───────────────── */

export const UPG_C: Record<string, [string, string, string]> = { fill: ['#6B289A', '#F7F1FC', '#4A1D6E'], promise: ['#0F766E', '#E6F6F2', '#115E59'] };
export interface UpgForm {
  bkId: string; tripId: string; date: string; from: string; to: string; reason: string; charge: string; kind: '' | 'fill' | 'promise'; boat: string;
  chargeOn: boolean; showOther: boolean; targets: UpgTarget[] | null; who: string; pax: number;
}
export function upgForm(inp: DayInput, bkId: string, rid: string): UpgForm | null {
  const b = inp.bookings.find((x) => x.id === bkId); if (!b) return null;
  const t = seatTrip(b, inp.date, rid) || seatTrip(b, inp.date); if (!t) return null;
  return { bkId: b.id, tripId: t.id, date: inp.date, from: t.route_id, to: '', reason: '', charge: '', kind: '', boat: '', chargeOn: false, showOther: false, targets: null,
    who: str(b.lead_pax || b.id), pax: paxAll(t.pax) };
}
/** the promised boat's choices (legacy baBoatsForRoute + boatCapFor − baAssignedPax, from the server's loads) */
export function promiseBoats(inp: DayInput, f: UpgForm): { id: string; name: string; cap: number; free: number; full: boolean }[] {
  if (!f.to) return [];
  return routeBoats(inp, f.to).map((x) => {
    const cap = x.cap || boatCap(inp, x.boatId), free = cap - boatLoad(inp, x.boatId);
    return { id: x.boatId, name: inp.names.boats[x.boatId]?.name || x.boatId, cap, free, full: cap > 0 && free < f.pax };
  });
}
/** legacy bookingV2UpgPick */
export function upgPick(inp: DayInput, f: UpgForm, k: 'to' | 'kind' | 'boat' | 'chg', v: string | boolean): UpgForm {
  const n = { ...f };
  const room = (): string[] => promiseBoats(inp, n).filter((x) => !x.full).map((x) => x.id);
  if (k === 'to') { n.to = String(v); if (n.kind === 'promise') { const B = room(); if (!B.includes(n.boat)) n.boat = B.length === 1 ? B[0] : ''; } }
  else if (k === 'kind') { if (!n.to) return f; n.kind = v as UpgForm['kind']; if (v === 'promise' && !n.boat) { const B = room(); if (B.length === 1) n.boat = B[0]; } }
  else if (k === 'boat') n.boat = String(v);
  else { n.chargeOn = !!v; if (!v) n.charge = ''; }
  return n;
}
/** legacy bookingV2UpgChip */
export function upgChip(f: UpgForm, txt: string): UpgForm {
  const r = f.reason.trim();
  return { ...f, reason: !r ? txt : (r.includes(txt) ? r : txt + ' · ' + r) };
}
/** what the Upgrade dialog draws (legacy bookingV2UpgModal) */
export function upgView(inp: DayInput, f: UpgForm) {
  const T = f.targets || [], pax = f.pax, fromPier = pierOf(inp, f.from);
  const room = (x: UpgTarget): boolean => x.free == null || x.free >= pax;
  const piers = pierOrder(T, fromPier);
  const sameT = T.filter((x) => x.pier === fromPier), sameOk = sameT.some(room);
  const selOther = !!(f.to && T.some((x) => x.rid === f.to && x.pier !== fromPier));
  const auto = !sameOk || selOther, openO = f.showOther || auto;
  const otherP = piers.filter((p) => p !== fromPier);
  const otherN = T.filter((x) => x.pier !== fromPier && room(x)).length;
  const fold = !otherP.length ? '' : (!openO ? 'open' : (!auto ? 'close' : ''));
  const sameNote = !sameOk && otherP.length ? (sameT.length ? tt('ท่าเดิมไม่มีทริปที่พอ · ดูท่าอื่นด้านล่าง') : tt('ท่าเดิมไม่มีทริปอื่น · ดูท่าอื่นด้านล่าง')) : '';
  const groups = piers.filter((p) => p === fromPier || openO).map((p) => ({ pier: p, name: pierName(p), same: p === fromPier,
    tiles: T.filter((x) => x.pier === p).map((x) => ({ ...x, no: x.free != null && x.free < pax, on: f.to === x.rid, dep: departOf(inp, x.rid) })) }));
  const dst = T.find((x) => x.rid === f.to) || null;
  const K = f.kind, C = UPG_C[K] || ['#14233F', '#EEF0F4', '#14233F'];
  const boatNm = (id: string): string => inp.names.boats[id]?.name || id || '';
  const lines: { ic: string; t: string; c: string; k: string }[] = [];
  if (dst) {
    if (dst.pier !== fromPier) lines.push({ ic: '!', t: tt('ต่างท่า') + ' · ' + tt('ไปขึ้นเรือที่') + ' ' + pierName(dst.pier) + ' · ' + tt('ตรวจรถรับ / เวลารับ'), c: '#B45309', k: 'diff' });
    if (K === 'promise') lines.push({ ic: '★', t: f.boat ? tt('ล็อกกับ') + ' ' + boatNm(f.boat) + ' · ' + tt('จัดเรืออัตโนมัติ / สลับทั้งลำ จะข้ามใบนี้') : tt('เลือกลำที่สัญญา'), c: '#0F766E', k: 'pr' });
    else if (K === 'fill') lines.push({ ic: '⊘', t: tt('เรือเดิมถูกล้าง · รอจัดเรือในโปรแกรมใหม่'), c: '#B42318', k: 'fill' });
    else lines.push({ ic: '?', t: tt('ตอบข้อ 2 ว่าใครขอให้ย้าย'), c: '#5B6472', k: 'q' });
  }
  const amt = Math.max(0, parseFloat(String(f.charge || '').replace(/[^0-9.]/g, '')) || 0);
  const money = f.chargeOn && amt > 0 ? tt('เก็บเพิ่ม') + ' ฿' + amt.toLocaleString() + ' ' + tt('ที่หน้าท่า') : tt('ยึดราคาที่จอง') + ' · ' + tt('ไม่เก็บเพิ่ม');
  const ready = !!(f.to && K && (K !== 'promise' || f.boat));
  const btn = !f.to ? tt('เลือกทริปก่อน') : (!K ? tt('เลือกว่าใครขอให้ย้าย') : ((K === 'promise' && !f.boat) ? tt('เลือกลำที่สัญญา')
    : (K === 'promise' ? tt('ยืนยัน') + ' · ' + tt('สัญญาลำ') + ' ' + boatNm(f.boat) : tt('ยืนยัน') + ' · ' + tt('เติมที่นั่ง'))));
  const chips = K === 'promise' ? [tt('ลูกค้าขอเปลี่ยน'), tt('ทริปเดิมไม่ออก'), tt('ลูกค้าจ่ายเพิ่ม')] : [tt('เรือเดิมเต็ม'), tt('รวมคนให้เต็มลำ'), tt('ทริปเดิมไม่ออก')];
  return {
    pax, fromName: routeName(inp, f.from), fromPier, fromPierName: pierName(fromPier), groups, sameNote, sameEmpty: !sameT.length, fold,
    otherPiers: otherP.map(pierName).join(' · '), otherN, dst, dstPierName: dst ? pierName(dst.pier) : '', dstDep: dst ? departOf(inp, dst.rid) : '', diff: !!dst && dst.pier !== fromPier,
    K, C, lines, money, ready, btn, chips, boats: K === 'promise' ? promiseBoats(inp, f) : [], boatNm: f.boat ? boatNm(f.boat) : '',
  };
}
/** legacy bookingV2UpgApply's form checks (the dialog's own; the seats, the promised boat's room and the lock draw are the server's 409s) */
export function upgCheck(f: UpgForm): string {
  if (!f.to) return 'Pick the destination programme.';
  if (!f.kind) return 'Choose who asked for the move (step 2).';
  if (!f.reason.trim()) return 'Enter a reason.';
  if (f.kind === 'promise' && !f.boat) return 'Pick the boat promised to the customer.';
  return '';
}
/** legacy bookingV2UpgApply → laOpsBookingAction(…, 'upgrade', upgBody) */
export function upgBody(f: UpgForm): Record<string, unknown> {
  const charge = f.chargeOn === false ? 0 : Math.max(0, Math.round((parseFloat(String(f.charge).replace(/[^0-9.]/g, '')) || 0) * 100) / 100);
  const body: Record<string, unknown> = { trip_id: f.tripId, to_route_id: f.to, reason: f.reason.trim(), charge };
  if (f.kind === 'promise') { body.kind = 'promise'; body.boat_id = f.boat; }
  return body;
}
/** ops/40 bookingV2UpgUndo's sheet: the charge of the upgrade in force */
export function routeUndoRows(b: SrvBooking, u: ReturnType<typeof upgOf>): SheetRow[] {
  const it = u?.upgrade_id ? (b.upgrades || []).find((x) => x.id === u.upgrade_id) : null;
  if (!it) return [];
  return [it.collected ? { k: tt('ค่า Upgrade'), text: tt('เก็บแล้ว · คงไว้ในบุคกิ้ง') } : { k: tt('ค่า Upgrade'), amt: '฿' + (+(it.sell_price || 0)).toLocaleString(), text: ' ' + tt('ยังไม่เก็บ · จะถูกลบออก') }];
}
