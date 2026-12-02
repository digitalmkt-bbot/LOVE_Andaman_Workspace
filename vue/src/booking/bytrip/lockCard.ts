/* §vue7m · By trip's seat locks, as data: the Seat Lock card's holder lines and whole-boat holds (legacy _btLock), the highlight of a
   holder's bookings (§btLkHit), the "🔒 <holder>" tag on a booking drawn from a lock (§btLkBand), each trip's lock rows and hold rows
   (§btLkOne / §bkLockRow), the band chips (⏳ Pending, ⛴ กันไว้) and the lock lines of an empty trip's why (_btWhy).
   The locks are the day's GET /v1/seat-locks?from=D&to=D&include=log and GET /v1/seat-lock-groups, built into legacy's shape by
   locks.ts buildLocks (ops/30 build); every figure is the server's (remaining / held / pending / drawn / overdue / boat_capacity), read
   through the same helpers the Seat Locks tab uses. The booking ↔ lock link is the lock's own log (type 'draw', booking_id, trip_date),
   as legacy reads it. */
import type { AvailRow, ByTripNames } from './types';
import { agentInk } from './agColor';
import {
  boatCap, boatFixed, boatLocksOn, boatOverdue, children, cutoffLabel, drawnOn, expTxt, freeOn, heldRemaining, holderColor, holderName, isBoat,
  kidDated, locksOnDate, overdue, pendOn, released, spans, type Lock, type Names,
} from '../locks/locks';

export interface LockDay { all: Lock[]; names: Names }
type Tr = (s: string) => string;
type Trp = (s: string, ...a: unknown[]) => string;

/** the Seat Locks names from By trip's catalogue (agents, boats) */
export function lockNames(n: ByTripNames): Names {
  const agent = new Map<string, { name: string; color: string | null }>(), boat = new Map<string, string>();
  Object.entries(n.agents || {}).forEach(([id, a]) => agent.set(id, { name: a.name, color: a.color ?? null }));
  Object.entries(n.boats || {}).forEach(([id, b]) => boat.set(id, b.name));
  return { route: new Map(), agent, boat };
}

/** legacy bookingV2LocksFor (ops mode): the route's active seat locks that hold that day, sub-groups included, a released round out */
export const locksFor = (ld: LockDay, rid: string, date: string): Lock[] =>
  ld.all.filter((l) => l.routeId === rid && !isBoat(l) && l.status === 'active' && (spans(l) ? l.days.includes(date) && !released(l, date) : l.date === date));
/** legacy _btHoldsOf: the route's whole-boat holds that day */
export const holdsFor = (ld: LockDay, rid: string, date: string): Lock[] => boatLocksOn(ld.all, date).filter((l) => l.routeId === rid);
/** legacy _btHoldChips (§bkLockMf): a held boat is not a running boat, so it is drawn as its own chip after the boat list */
export const holdChips = (ld: LockDay | null, rid: string, date: string): { id: string; boat: string; who: string; reason: string }[] =>
  ld ? holdsFor(ld, rid, date).map((l) => ({ id: l.id, boat: (l.boatId && ld.names.boat.get(l.boatId)) || String(l.boatId || ''), who: holderName(ld.names, l) || String(l.holderId || ''), reason: l.reason || '' })) : [];
/** routes with a seat lock or a hold that day (legacy routeIds lists them) */
export function lockRoutes(ld: LockDay | null | undefined, date: string): string[] {
  if (!ld) return [];
  return [...new Set([...locksOnDate(ld.all, date).filter((l) => !released(l, date)).map((l) => l.routeId), ...boatLocksOn(ld.all, date).map((l) => l.routeId)])];
}
const boatName = (ld: LockDay, id: string | null): string => (id && ld.names.boat.get(id)) || String(id || '');

/* ── the Seat Lock card ── */
export interface CardItem { id: string; nm: string; qty: number; left: number; kids: number; cls: string; on: boolean }
export interface CardHold { id: string; nm: string; boat: string; cap: number; reason: string }
export interface LockCardVM { items: CardItem[]; holds: CardHold[]; tot: number; left: number; n: number; sel: string; hitN: number }
export function lockCard(ld: LockDay, rids: string[], date: string, sel: string, shownIds: string[]): LockCardVM {
  const by: Record<string, CardItem> = {};
  let n = 0;
  rids.forEach((rid) => {
    const L = locksFor(ld, rid, date); n += L.length;
    L.forEach((l) => {
      if (l.parentId) return;
      const nm = holderName(ld.names, l) || '—';
      const a = by[nm] = by[nm] || { id: l.id, nm, qty: 0, left: 0, kids: 0, cls: '', on: false };
      a.qty += +l.qty || 0;
      a.left += heldRemaining(l, ld.all, date);
      a.kids += children(ld.all, l.id).length;
    });
  });
  const items = Object.values(by).sort((a, b) => (b.left - a.left) || (b.qty - a.qty));
  items.forEach((a) => { a.cls = a.qty <= 0 ? 'gone' : a.left <= 0 ? 'done' : ''; a.on = !!sel && sel === a.nm; });
  const holds = boatLocksOn(ld.all, date).filter((l) => rids.includes(l.routeId)).map((l) => ({
    id: l.id, nm: holderName(ld.names, l) || '—', boat: boatName(ld, l.boatId), cap: boatCap(l, ld.all), reason: l.reason || '',
  }));
  const hits = hitIds(ld, date, sel);
  return {
    items, holds, n, sel, tot: items.reduce((s, a) => s + a.qty, 0), left: items.reduce((s, a) => s + a.left, 0),
    hitN: sel ? new Set(shownIds.filter((id) => hits.has(id))).size : 0,
  };
}
/** legacy bookingV2Tab2SetLk: the clicked holder, or none when it was already the one */
export function toggleHolder(ld: LockDay, cur: string, lockId: string): string {
  const l = ld.all.find((x) => x.id === lockId); const nm = l ? holderName(ld.names, l) : '';
  return cur === nm ? '' : nm;
}

/** §btLkHit · the bookings that drew seats that day from the selected holder's locks (their log's draw lines) */
export function hitIds(ld: LockDay, date: string, sel: string): Set<string> {
  const out = new Set<string>(); if (!sel) return out;
  ld.all.forEach((l) => {
    if (holderName(ld.names, l) !== sel) return;
    (l.log || []).forEach((e) => { if (!e || e.type !== 'draw' || !e.bookingId) return; if (e.tripDate && e.tripDate !== date) return; out.add(String(e.bookingId)); });
  });
  return out;
}
export interface DrawTag { lk: string; nm: string; c: string; ink: string; q: number }
/** §btLkBand · per booking id: the locks it drew from that day (a day lock's old line without a trip date: the lock's own day) */
export function drawTags(ld: LockDay, date: string): Record<string, DrawTag[]> {
  const map: Record<string, DrawTag[]> = {};
  ld.all.forEach((l) => (l.log || []).forEach((e) => {
    if (!e || e.type !== 'draw' || !e.bookingId) return;
    const d = e.tripDate || (l.scope === 'day' ? l.date || '' : '');
    if (d !== date) return;
    const arr = (map[String(e.bookingId)] = map[String(e.bookingId)] || []);
    let hit = arr.find((x) => x.lk === l.id);
    if (!hit) { const c = holderColor(ld.names, l); hit = { lk: l.id, nm: holderName(ld.names, l), c, ink: agentInk(c), q: 0 }; arr.push(hit); }
    hit.q += Number(e.qty) || 0;
  }));
  return map;
}
/** a row's tags / highlight: the log names the booking by the id the save was sent with (the server id or the external id) */
export const tagsOf = (m: Record<string, DrawTag[]>, ids: (string | null | undefined)[]): DrawTag[] => ids.filter(Boolean).flatMap((id) => m[String(id)] || []);

/* ── a trip's lock rows and hold rows ── */
/** legacy laInk (04-data-core.js): the colour darkened until it reads on white (WCAG 4.5) */
export function laInk(c: string): string {
  let s = String(c || '#888').replace('#', ''); if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
  const [r0, g0, b0] = [0, 2, 4].map((i) => { const v = parseInt(s.slice(i, i + 2), 16); return Number.isFinite(v) ? v : 136; });
  const f = (x: number): number => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); };
  const lum = (r: number, g: number, b: number): number => 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  const Lb = lum(255, 255, 255);
  for (let k = 100; k >= 0; k--) {
    const q = k / 100, r = Math.round(r0 * q), g = Math.round(g0 * q), b = Math.round(b0 * q), L = lum(r, g, b);
    if ((Math.max(L, Lb) + 0.05) / (Math.min(L, Lb) + 0.05) >= 4.5) return 'rgb(' + r + ',' + g + ',' + b + ')';
  }
  return 'rgb(0,0,0)';
}
export interface LockRowVM {
  id: string; c: string; ink: string; ci: string; nm: string; code: string; held: number; pd: number; pdCan: number; qty: number;
  kids: number; kidPd: number; kidTip: string; cut: string; od: boolean; story: string;
}
export interface HoldRowVM { id: string; c: string; ink: string; ci: string; nm: string; code: string; boat: string; cap: number; od: boolean; expiry: string; story: string; note: string }
export interface TripLocksVM { rows: LockRowVM[]; holds: HoldRowVM[]; pend: number; boatSeats: number }
const codeOf = (pre: string, nm: string): string => pre + String(nm || '').replace(/\s+/g, '').slice(0, 12).toUpperCase();
export function tripLocks(ld: LockDay, rid: string, date: string, avail: AvailRow | null | undefined, now: number, tr: Tr, trp: Trp, keep?: (l: Lock) => boolean): TripLocksVM {
  const all = ld.all, parents = locksFor(ld, rid, date).filter((l) => !l.parentId);
  const rows: LockRowVM[] = [];
  // §salesHead3 · a sales filter keeps the picked agent's lock rows only (legacy lkShow); the band's figures stay the trip's
  parents.filter((l) => !keep || keep(l)).forEach((l) => {
    const c = holderColor(ld.names, l), nm = holderName(ld.names, l), qty = +l.qty || 0, used = drawnOn(l, all, date);
    const held = heldRemaining(l, all, date), pd = pendOn(l, all, date);
    if (!(held > 0 || pd > 0)) return;
    const free = pd ? freeOn(avail ? { route_id: rid, service_date: date, available_seats: avail.available_seats, deployed_capacity: avail.deployed_capacity, unlimited: avail.unlimited } : null) : 0;
    const kids = children(all, l.id).filter((k) => !kidDated(k) || k.date === date);
    const subPend = (k: Lock): number => +(k.srv.pend[date] ?? 0) || 0;
    const rem = (k: Lock): number => { const v = k.srv.rem[date]; return v !== undefined ? v : Math.max(0, (k.qty || 0) - (k.used || 0)); };
    const kidTip = kids.map((k) => { const kp = subPend(k); return (k.subName || tr('ย่อย')) + ' ' + rem(k) + (kp ? ' (Pending ' + kp + ')' : ''); }).join(' · ');
    rows.push({
      id: l.id, c, ink: agentInk(c), ci: laInk(c), nm, code: codeOf('LK-', nm), held, pd, pdCan: pd ? (free == null ? pd : Math.min(pd, free)) : 0, qty,
      kids: kids.length, kidPd: kids.filter((k) => subPend(k) > 0).length, kidTip, cut: cutoffLabel(l, tr, trp), od: overdue(l, date, now),
      story: trp('{0} ที่ · ขายไปแล้ว {1}', qty, used) + (pd ? ' · ' + trp('รอที่ว่าง {0}', pd) : '') + (spans(l) ? ' · ' + tr('ล็อกแบบช่วง') : '') + (l.reason ? ' · ' + l.reason : ''),
    });
  });
  const holds: HoldRowVM[] = holdsFor(ld, rid, date).map((l) => {
    const c = holderColor(ld.names, l), nm = holderName(ld.names, l), bn = boatName(ld, l.boatId), cap = boatCap(l, all);
    return {
      id: l.id, c, ink: agentInk(c), ci: laInk(c), nm, code: codeOf('BT-', nm), boat: bn, cap, od: boatOverdue(l, date), expiry: l.expiry ? expTxt(l) : '',
      story: bn + ' · ' + trp('ทั้งลำ {0} ที่', cap) + ' · ' + (boatFixed(l) ? tr('สัญญาลำนี้เลย') : trp('ไม่น้อยกว่า {0} ที่', Math.max(0, Math.trunc(l.qty || 0)))),
      note: l.reason || '',
    };
  });
  return { rows, holds, pend: parents.reduce((s, l) => s + pendOn(l, all, date), 0), boatSeats: holds.reduce((s, h) => s + h.cap, 0) };
}

/** legacy _btWhy's lock lines: the seats still held and who holds them, then the whole-boat holds */
export function whyLocks(ld: LockDay, rid: string, date: string, trp: Trp): { k: string; t: string; go: string }[] {
  const out: { k: string; t: string; go: string }[] = [];
  const lks = locksFor(ld, rid, date).filter((l) => !l.parentId);
  const who = (L: Lock[]): string => [...new Set(L.map((l) => holderName(ld.names, l)))].filter(Boolean).slice(0, 2).join(' · ');
  if (lks.length) {
    const left = lks.reduce((n, l) => n + heldRemaining(l, ld.all, date), 0), w = who(lks);
    out.push({ k: 'lock', t: trp('ล็อกที่นั่งค้างไว้ {0} ที่', left) + (w ? ' · ' + w : ''), go: 'locks' });
  }
  const bh = holdsFor(ld, rid, date);
  if (bh.length) { const w = who(bh); out.push({ k: 'lock', t: trp('เรือกันไว้ทั้งลำ {0} ลำ', bh.length) + (w ? ' · ' + w : ''), go: 'locks' }); }
  return out;
}
