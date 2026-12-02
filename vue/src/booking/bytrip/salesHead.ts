/* §vue7m · By trip's sales-login header (legacy js/booking/bookingV2SalesHead.js §salesHead / §salesHead3, §salesDim in
   bookingV2RenderTab2.js), as data. A sales login that is view-only on operations (legacy bookingV2SalesView: laSalesScoped() and not
   laCanEditArea('operations')) sees, in place of the operations cards:
     Programmes     a blue "ฉัน N" chip per family (my pax there, waiting rows out)
     Boats running → "Agent ของฉัน · วันนี้": my agents · booking · pax · status (รออนุมัติ / ค้างจ่าย / จ่ายครบ), a grey "Agent อื่น" total row
     Van/Boat/RC   → tiles ลูกค้าของฉัน · ค้างจ่าย · รออนุมัติ (a click filters the table; again clears)
     Seat Lock     → only my agents' locks, no lock / manage buttons; the others counted, never named
     Notice        → my waiting and unpaid bookings (no amounts)
   and every other salesperson's booking row faded, its agent shown as "Agent อื่น" (unless laSeeOtherAgents()).
   "Mine" = the booking's agent's salesperson (GET /v1/agents sales_id) is this login's (legacy laMySalesId: LA_ME.salesId). Display only:
   the server decides what a login may write. Read from the legacy globals env.d.ts declares, as legacy does. */
import type { SrvBooking } from './types';
import type { DayInput, DayRow, Rows } from './bytrip';
import { familyOf, paxSum, routeOf, wxClosed } from './bytrip';
import { agentColour } from './agColor';
import { owedOf } from './money';
import { holderName, heldRemaining, type Lock } from '../locks/locks';
import { locksFor, type LockDay } from './lockCard';

/** the login's sales scope (legacy bookingV2SalesView + laMySalesId + laSeeOtherAgents) · f: the table filter picked on a tile / agent row */
export interface SalesCtx { on: boolean; my: string; seeOther: boolean; f: string }
export function salesCtx(f: string): SalesCtx {
  let on = false, my = '', seeOther = false;
  try {
    on = typeof window.laSalesScoped === 'function' && !!window.laSalesScoped()
      && !(typeof window.laCanEditArea === 'function' && window.laCanEditArea('operations'));
    my = (typeof window.laMySalesId === 'function' && window.laMySalesId()) || '';
    seeOther = typeof window.laSeeOtherAgents === 'function' && !!window.laSeeOtherAgents();
  } catch { on = false; }
  return { on, my, seeOther, f: on ? f : '' };
}

/** legacy bookingV2SalesMine: the booking's agent is this login's salesperson's */
export function salesMine(inp: DayInput, b: SrvBooking): boolean {
  const my = inp.scope?.my || '';
  return !!(b.agent_id && my && inp.names.agents[b.agent_id]?.sales === my);
}
/** legacy bookingV2OtherSales (§salesDim): another salesperson's booking on a sales login · faded, its agent hidden */
export const salesOther = (inp: DayInput, b: SrvBooking): boolean => !!(inp.scope?.on && b.agent_id && !salesMine(inp, b));
/** legacy bookingV2SalesDue (bookingV2PayOf(bk).bal > 0): the live invoice's balance, else what is owed.
    GAP: legacy takes the cash collected on tour off the owed total (bookingV2CotOf deduct); the booking read has no such figure */
export function salesDue(b: SrvBooking): boolean {
  const inv = b.invoice && b.invoice.id && b.invoice.status !== 'void' ? b.invoice : null;
  return inv ? (+(inv.balance ?? 0) || 0) > 0 : owedOf(b) > 0;
}
/** legacy bookingV2SalesRowOk: the tile / agent filter on the table */
export function salesRowOk(inp: DayInput, r: DayRow): boolean {
  const f = inp.scope?.f || ''; if (!f) return true;
  const b = r.bk; if (!salesMine(inp, b)) return false;
  if (f === '__mine') return true;
  if (f === '__due') return salesDue(b);
  if (f === '__pend') return b.status === 'pending_approval';
  return b.agent_id === f;
}
/** legacy bookingV2SalesLockOk: with a filter on, a trip's lock rows of the picked agent(s) only */
export function salesLockOk(inp: DayInput, l: Lock): boolean {
  const f = inp.scope?.f || ''; if (!f || !inp.scope?.on) return true;
  if (l.holderType !== 'agent') return false;
  if (f === '__mine') return !!(l.holderId && inp.scope.my && inp.names.agents[l.holderId]?.sales === inp.scope.my);
  if (f === '__due' || f === '__pend') return false;
  return l.holderId === f;
}

interface X { r: DayRow; b: SrvBooking; rid: string; pax: number; pend: boolean; due: boolean }
export interface SalesAgRow { id: string; nm: string; col: string; fams: string[]; tip: string; n: number; pax: number; np: number; nd: number; on: boolean }
export interface SalesTile { f: string; t: string; s: string; n: string; k: 'me' | 'warn' | 'ok'; mc: string; on: boolean }
export interface SalesLock { nm: string; route: string; qty: number; left: number; cls: string }
export interface SalesNote { kind: 'pend' | 'due'; code: string; agent: string; route: string; pax: number }
export interface SalesHeadVM {
  f: string; fam: Record<string, number>;
  ag: { rows: SalesAgRow[]; oth: { n: number; pax: number } | null; n: number; pax: number; picked: boolean };
  tiles: SalesTile[];
  lock: { items: SalesLock[]; left: number; oth: number };
  notes: SalesNote[];
}

/** legacy bookingV2SalesHead(c): c.rows = the day's rows with the pier filter (before the family / route / search / sales filters) */
export function salesHead(inp: DayInput, rows: Rows, locks: LockDay | null): SalesHeadVM | null {
  const sc = inp.scope; if (!sc || !sc.on) return null;
  const F = sc.f;
  const mine: X[] = [], oth: X[] = [];
  rows.pier.forEach((r) => {
    if (r.ovnHold || r.charter || r.cxl || wxClosed(inp, r.routeId)) return;
    const pend = r.bk.status === 'pending_approval';
    const x: X = { r, b: r.bk, rid: r.routeId, pax: paxSum(r.pax), pend, due: !pend && salesDue(r.bk) };
    (salesMine(inp, r.bk) ? mine : oth).push(x);
  });
  const sum = (a: X[]): number => a.reduce((s, x) => s + x.pax, 0);
  const nBk = (a: X[]): number => new Set(a.map((x) => x.b.id)).size;
  const rnm = (rid: string): string => routeOf(inp.cat, rid)?.name || rid;
  const famOf = (rid: string) => familyOf(inp.cat, inp.srv, rid);
  const agName = (id: string): string => inp.names.agents[id]?.name || id;
  // Programmes · "ฉัน N" per family
  const fam: Record<string, number> = {};
  mine.filter((x) => !x.pend).forEach((x) => { const id = famOf(x.rid)?.id; if (id) fam[id] = (fam[id] || 0) + x.pax; });
  // Agent ของฉัน · วันนี้
  const by: Record<string, { id: string; xs: X[] }> = {};
  mine.forEach((x) => { const id = x.b.agent_id || ''; (by[id] = by[id] || { id, xs: [] }).xs.push(x); });
  const rowsAg = Object.values(by).map((a): SalesAgRow => ({
    id: a.id, nm: agName(a.id), col: agentColour(a.id, inp.names.agents[a.id]?.color), on: F === a.id,
    fams: [...new Set(a.xs.map((x) => famOf(x.rid)?.color || '#8b909c'))], tip: [...new Set(a.xs.map((x) => rnm(x.rid)))].join(' · '),
    n: nBk(a.xs), pax: sum(a.xs), np: nBk(a.xs.filter((x) => x.pend)), nd: nBk(a.xs.filter((x) => x.due)),
  })).sort((a, b) => (b.pax - a.pax) || a.nm.localeCompare(b.nm));
  // tiles
  const nDue = nBk(mine.filter((x) => x.due)), nPend = nBk(mine.filter((x) => x.pend));
  const tile = (f: string, t: string, s: string, n: string, k: SalesTile['k']): SalesTile => ({ f, t, s, n, k, mc: k === 'warn' ? '#B45309' : (k === 'ok' ? '#0F6E56' : '#1683C7'), on: F === f });
  const tiles = [
    tile('__mine', 'ลูกค้าของฉัน', 'pax', String(sum(mine.filter((x) => !x.pend))), 'me'),
    tile('__due', 'ค้างจ่าย', nDue ? 'booking' : 'ไม่มี', nDue ? String(nDue) : '✓', nDue ? 'warn' : 'ok'),
    tile('__pend', 'รออนุมัติ', nPend ? 'booking' : 'ไม่มี', nPend ? String(nPend) : '✓', nPend ? 'warn' : 'ok'),
  ];
  // Seat Lock · Agent ของฉัน (every programme of the catalogue, as legacy's ROUTES)
  const items: SalesLock[] = []; let othLk = 0;
  if (locks) inp.cat.routes.forEach((rt) => locksFor(locks, rt.id, inp.date).forEach((l) => {
    if (l.parentId) return;
    const a = l.holderType === 'agent' && l.holderId ? inp.names.agents[l.holderId] : undefined;
    if (!(a && sc.my && a.sales === sc.my)) { othLk++; return; }
    const qty = +l.qty || 0, left = heldRemaining(l, locks.all, inp.date);
    items.push({ nm: a.name || holderName(locks.names, l), route: rnm(rt.id), qty, left, cls: qty <= 0 ? 'gone' : (left <= 0 ? 'done' : '') });
  }));
  // Notice · ของฉัน
  const seen = new Set<string>(), notes: SalesNote[] = [];
  const note = (kind: SalesNote['kind'], x: X): void => {
    if (seen.has(kind + x.b.id)) return; seen.add(kind + x.b.id);
    notes.push({ kind, code: x.b.voucher_ref || x.b.external_id || x.b.id, agent: x.b.agent_id ? (inp.names.agents[x.b.agent_id]?.name || '') : '', route: rnm(x.rid), pax: x.pax });
  };
  mine.filter((x) => x.pend).forEach((x) => note('pend', x));
  mine.filter((x) => x.due).forEach((x) => note('due', x));
  return {
    f: F, fam,
    ag: { rows: rowsAg, oth: oth.length ? { n: nBk(oth), pax: sum(oth) } : null, n: nBk(mine), pax: sum(mine), picked: !!F && !!by[F] },
    tiles, lock: { items, left: items.reduce((s, x) => s + x.left, 0), oth: othLk }, notes,
  };
}
