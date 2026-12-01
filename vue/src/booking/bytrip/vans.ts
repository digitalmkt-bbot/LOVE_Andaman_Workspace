/* §vue7c · By trip · date: Van mode (legacy bookingV2RenderTab2 vanMode, bookingV2VanCellHTML, the VANS card) and its writes,
   sent as legacy's adapter sends them to operation-backend (allotment_v2/js/ops/34-ops-vans.js, ops/36-ops-day-actions.js):
     POST   /operations/van-groups {service_date, route_id, zone, members[{trip_id, idx}]} (+ self_arrive)    ticked rows → a new group
     POST   /operations/van-groups/{id}/members {members} (+ self_arrive)                                      ticked rows → group N
     PATCH  /operations/van-groups/{id} {van_id} · {pickup_time, pickup_time_end, pickup_at_pier} · {return_van_id}
     DELETE /operations/van-groups/{id}                                                                        ✕ disband
     PUT    /operations/van-groups/{id}/order {clear:true} · {members}                                         ↻ by time · Save
     PUT    /operations/van-groups/order {service_date, route_id, zone, group_ids, version}                    the drag order
     POST   /operations/van-groups/clear {service_date, route_id}                                              ล้าง (the route's vans)
     PATCH  /operations/trip-ops/{trip_id} {pickup_time_final…} · {return_same_van} · {van_parts, van_parts_version, return_same_van}
     POST   /operations/trip-ops/{trip_id}/van-unsplit {}                                                      รวม
   Day-of writes: no If-Match (CLAUDE.md §1). Every rule (one van per group, the van's pool, capacity, a self-arrive booking,
   No-Transfer) is the server's: its refusal is shown and nothing changes; nothing here picks a van (ห้ามเดา).
   Pure: what Van mode draws and the request bodies. Unit-tested in vans.test.ts. */
import { enc } from './boats';
import type { ByTripNames, SrvTrip, VanBoard, VanDay, VanGroupView, VanPart } from './types';

/* ── requests ───────────────────────────────────────────────────────── */

export const VG = '/operations/van-groups';
export const groupPath = (id: string): string => VG + '/' + enc(id);
export const tripPath = (tripId: string): string => '/operations/trip-ops/' + enc(tripId);
export interface Member { trip_id: string; idx: number }
export type SelfArrive = 'return_only' | 'clear' | '';
const selfOf = (s: SelfArrive): { self_arrive?: string } => (s === 'return_only' || s === 'clear' ? { self_arrive: s } : {});
/** ops/34 bookingV2VanGroupSelected · a new group */
export const newGroupBody = (date: string, rid: string, zone: string, members: Member[], self: SelfArrive = '') =>
  Object.assign({ service_date: date, route_id: rid, zone, members }, selfOf(self));
/** ops/34 bookingV2VanGroupSelected · into an existing group */
export const addMembersBody = (members: Member[], self: SelfArrive = '') => Object.assign({ members }, selfOf(self));
/** ops/34 saveVan (group with a server id) · '' clears */
export const vanBody = (van: string | null | undefined): { van_id: string | null } => ({ van_id: van || null });
/** ops/34 bookingV2VanGroupSetReturn · '' = back on the outbound van */
export const returnBody = (van: string | null | undefined): { return_van_id: string | null } => ({ return_van_id: van || null });
/** ops/34 typedWindow: a typed pickup as the server's three fields, or null while it is half typed ('07:', '07:15-0') */
export interface PickupWin { pickupTime?: string; pickupTimeEnd?: string; pickupAtPier?: boolean }
export interface Win { start: string | null; end: string | null; pier: boolean }
export function typedWindow(w: PickupWin | null | undefined): Win | null {
  if (!w) return null;
  return { start: w.pickupTime || null, end: w.pickupTimeEnd || null, pier: !!w.pickupAtPier };
}
/** ops/34 windowBody(w, 'pickup_time') · the group's time box */
export const groupTimeBody = (w: Win) => ({ pickup_time: w.start, pickup_time_end: w.end, pickup_at_pier: w.pier });
/** ops/36 bookingV2SetPickupFinal · a row's time box (the text as typed rides along: pickup_final_text) */
export const finalBody = (w: Win, typed: string) => ({ pickup_time_final: w.start, pickup_time_final_end: w.end, pickup_final_at_pier: w.pier, pickup_final_text: String(typed || '').trim() || null });
/** ops/34 bookingV2VanGroupClearSeq */
export const clearSeqBody = (): { clear: true } => ({ clear: true });
/** ops/34 bookingV2VanGroupSave · the ticked rows first, in tick order, then the group's other members in the server's order */
export function orderMembers(ticked: Member[], current: Member[]): Member[] {
  const seen = new Set(ticked.map((m) => m.trip_id + '#' + m.idx));
  return ticked.concat(current.filter((m) => !seen.has(m.trip_id + '#' + m.idx)).map((m) => ({ trip_id: m.trip_id, idx: +m.idx })));
}
/** ops/34 bookingV2GrpOrderSet · the zone's groups in the order shown (server ids), with the zone's order version as read */
export function zoneOrderBody(date: string, rid: string, zone: string, ids: string[], version: number | null | undefined) {
  const b: { service_date: string; route_id: string; zone: string; group_ids?: string[]; clear?: true; version?: number } = { service_date: date, route_id: rid, zone };
  if (ids.length) b.group_ids = ids; else b.clear = true;
  if (version != null) b.version = version;
  return b;
}
/** legacy bookingV2GrpMove: `from` dropped on `to` · down = after it, up = before it · null when nothing moves */
export function moveGroup(cur: number[], from: number, to: number): number[] | null {
  if (!from || !to || from === to) return null;
  const iF = cur.indexOf(from), iT = cur.indexOf(to);
  if (iF < 0 || iT < 0) return null;
  const out = cur.slice(); out.splice(iF, 1);
  out.splice(out.indexOf(to) + (iF < iT ? 1 : 0), 0, from);
  return out;
}
/** ops/34 bookingV2VanClearRoute */
export const clearRouteBody = (date: string, rid: string) => ({ service_date: date, route_id: rid });
/** ops/34 bookingV2SetReturnSameVan */
export const sameVanBody = (v: boolean): { return_same_van: boolean } => ({ return_same_van: !!v });
/** the server's part as ops/34 tripPatch reads it back (GET /v1/bookings/{id}) */
export interface SrvPart { idx: number; ad?: number; chd?: number; inf?: number; foc?: number; group?: { id?: string } | null; sequence?: number | null; return_van_id?: string | null }
export interface PartsBody {
  van_parts: { idx: number; ad?: number; chd?: number; inf?: number; foc?: number; group_id: string | null; sequence: number | null; return_van_id: string | null; pick_time?: string | null; pick_time_end?: string | null; pick_at_pier?: boolean; pick_text?: string | null }[];
  van_parts_version?: number; return_same_van?: false;
}
/** ops/34 tripPatch with van_parts: the trip's whole part list as the server has it, with one part's return van (`ret`) or own pickup time
    (`pick`) changed · 'part_missing' when that part is gone · a return van set takes "กลับคันเดิม" off (§retSepVan) */
export function partsBody(parts: SrvPart[], version: number | null | undefined, ret: { idx: number; van: string | null } | null,
  pick: { idx: number; w: Win; text: string | null } | null): PartsBody | 'part_missing' {
  const want = ret ? ret.idx : pick ? pick.idx : -1;
  if (!parts.some((p) => +p.idx === want)) return 'part_missing';
  const out: PartsBody = {
    van_parts: parts.map((p) => {
      const idx = +p.idx;
      const row: PartsBody['van_parts'][number] = { idx, ad: p.ad, chd: p.chd, inf: p.inf, foc: p.foc, group_id: p.group ? (p.group.id || null) : null,
        sequence: p.sequence == null ? null : p.sequence, return_van_id: ret && ret.idx === idx ? (ret.van || null) : (p.return_van_id || null) };
      if (pick && pick.idx === idx) { row.pick_time = pick.w.start; row.pick_time_end = pick.w.end == null ? null : pick.w.end; row.pick_at_pier = !!pick.w.pier; row.pick_text = pick.text == null ? null : pick.text; }
      return row;
    }),
  };
  if (version != null) out.van_parts_version = version;
  if (ret && ret.van) out.return_same_van = false;
  return out;
}

/* ── the questions and messages, word for word as legacy's ─────────── */

export const QV = {
  /** ops/34 bookingV2VanClearRoute */
  clearRoute: (date: string, n: number): string => 'Clear van assignments for this program on ' + date + '? (' + n + ' booking(s))',
  /** ops/34 §selfAsk (laAskSheet) */
  selfTitle: (n: number): string => 'มีลูกค้าติ๊ก "มาเอง" ' + n + ' ราย',
  selfBody: (lines: string[]): string => lines.join('\n') + '\n\nขาไปลูกค้ามาเองที่ท่าเรือ รถจะไม่ไปรับ และไม่ขึ้นในใบงานรถขาไป\nจับเข้ากรุ๊ปนี้ = ใช้รถคันนี้ส่งกลับอย่างเดียว\n\nถ้าต้องให้รถไปรับที่โรงแรมด้วย เลือก "เอาติ๊กออก"',
  selfLine: (lead: string, ref: string, hotel: string): string => '• ' + (lead || '-') + ' (' + ref + ')' + (hotel ? (' · ' + hotel) : ''),
  /** ops/34 refuse() subs */
  oneZone: 'Tick rows of one zone and one route, then group them',
  partGone: 'This split part no longer exists · reload the day',
  orderPick: 'Pick the rows of a van group that is saved to operation-backend',
  notSaved: 'A group here is not on operation-backend yet',
};

/* ── readings for the screen ───────────────────────────────────────── */

/** the server's groups of a route (in the board's order) and the zone's order version */
export function groupsOf(vd: VanDay | null | undefined, rid: string): VanGroupView[] {
  return ((vd?.routes || []).find((r) => r.route_id === rid)?.groups) || [];
}
export function orderVersion(vd: VanDay | null | undefined, rid: string, zone: string): number | null {
  const v = (vd?.routes || []).find((r) => r.route_id === rid)?.order_versions?.[zone];
  return v == null ? null : +v;
}
/** legacy bookingV2GrpOrderGet: the group numbers of a zone that were dragged into an order (display_order), in that order */
export function dragOrder(vd: VanDay | null | undefined, rid: string, zone: string): number[] {
  return groupsOf(vd, rid).filter((g) => g.zone === zone && g.display_order != null).sort((a, b) => +a.display_order! - +b.display_order!).map((g) => +g.number);
}
/** the server's id of group `n` of a route and zone (the bookings' van parts carry it; the day's groups too) */
export function groupId(vd: VanDay | null | undefined, rid: string, n: number): string {
  return groupsOf(vd, rid).find((g) => +g.number === +n)?.id || '';
}

/** one van as the select lists it (legacy vehGet + the board's day van) */
export interface VanRef { id: string; name: string; plate: string; capacity: number; partner: boolean; driver: string; phone: string }
export function vanRef(names: ByTripNames, board: VanBoard | null, id: string): VanRef {
  const n = names.vans[id], b = (board?.vans || []).find((v) => v.id === id);
  return { id, name: String(n?.name || b?.name || id), plate: String(n?.plate ?? b?.plate ?? ''), capacity: +(n?.capacity || b?.capacity || 0),
    partner: (n?.ownership ?? b?.ownership) === 'partner', driver: String(n?.driver || b?.driver || ''), phone: String(n?.phone || b?.driver_phone || '') };
}
/** legacy vanVehiclesForRoute (ops/82: GET /operations/van-board routes[].pool.outbound) */
export function outPool(board: VanBoard | null, rid: string): string[] {
  return ((board?.routes || []).find((r) => r.route_id === rid)?.pool?.outbound) || [];
}
/** legacy's return pool: the route's pool, then the zone's return vans not in it (the server's pool.return_by_zone) */
export function retPool(board: VanBoard | null, rid: string, zone: string | null): string[] {
  const r = (board?.routes || []).find((x) => x.route_id === rid);
  const out = r?.pool?.outbound || [], z = (zone && r?.pool?.return_by_zone?.[zone]) || [];
  return out.concat(z.filter((id) => !out.includes(id)));
}

export interface Opt { value: string; text: string; selected: boolean; disabled: boolean }
/** the group's van select (legacy _grpHeaderRow opts): the pool, each with seats and plate, a van another group of the zone already runs
    marked "รอบถัดไป", one with too few seats disabled · the group's own van is kept even when it left the pool */
export function vanOptions(names: ByTripNames, board: VanBoard | null, rid: string, vid: string, gpax: number, used: Record<string, { g: number; tm: string }>): Opt[] {
  const pool = outPool(board, rid);
  const out: Opt[] = [{ value: '', text: pool.length ? 'เลือกรถ' : 'ยังไม่มีรถจัดให้โปรแกรมนี้', selected: !vid, disabled: false }];
  pool.forEach((id) => {
    const v = vanRef(names, board, id), uu = id !== vid ? used[id] : null;
    const overCap = id !== vid && v.capacity > 0 && gpax > v.capacity;
    out.push({ value: id, selected: vid === id, disabled: overCap,
      text: v.name + (v.capacity ? ' · ' + v.capacity + ' ที่นั่ง' : '') + (v.plate && v.plate !== '-' ? ' · ' + v.plate : '')
        + (uu ? ' · ↻ รอบถัดไป (อยู่กรุ๊ป ' + uu.g + (uu.tm ? ' · ' + uu.tm : '') + ')' : '') + (overCap ? ' · ที่นั่งไม่พอ' : '') });
  });
  if (vid && !pool.includes(vid)) out.push({ value: vid, text: vanRef(names, board, vid).name, selected: true, disabled: false });
  return out;
}
/** a return select: `first` is the empty choice's text, `pre` each van's prefix (the group bar 'กลับ: ', a row '↩ ') */
export function retOptions(names: ByTripNames, board: VanBoard | null, ids: string[], cur: string, first: string, pre: string): Opt[] {
  const out: Opt[] = [{ value: '', text: first, selected: !cur, disabled: false }];
  ids.forEach((id) => out.push({ value: id, text: pre + vanRef(names, board, id).name, selected: cur === id, disabled: false }));
  if (cur && !ids.includes(cur)) out.push({ value: cur, text: pre + vanRef(names, board, cur).name, selected: true, disabled: false });
  return out;
}

/** legacy bkSplitOwnPick / bkSplitPickTime: a part picked up somewhere of its own, and its own time (pick_text, else the window) */
export function ownPick(p: VanPart | null | undefined): boolean {
  return !!(p && p.source !== 'main' && (String(p.alt?.pick_hotel || '').trim() || p.alt?.pick_area_id));
}
export function pickupText(start: string | null | undefined, end: string | null | undefined, pier: boolean | null | undefined): string {
  if (pier && end) return 'Before ' + end + ' at pier';
  if (start && end) return start + '-' + end;
  return start || '';
}
export function partTime(p: VanPart | null | undefined): string {
  if (!ownPick(p)) return '';
  const a = p!.alt || {};
  return String(a.pick_text || pickupText(a.pick_time, a.pick_time_end, a.pick_at_pier) || '').trim();
}
/** the trip's final pickup as legacy shows it (pickup_final_text, else the window) */
export function finalText(t: SrvTrip | null | undefined): string {
  const o = t?.operations || {};
  return String(o.pickup_final_text || pickupText(o.pickup_time_final, o.pickup_time_final_end, o.pickup_final_at_pier) || '');
}
