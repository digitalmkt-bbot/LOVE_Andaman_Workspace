/* §vueD4 · the "รายละเอียดทั้งวัน" popup (legacy §dayDetail, 04-data-core.js _ddHeadHtml / _ddBodyHtml / _ddExecHtml / _ddSideBlock, as ops
   mode draws it: ops/73 §opsDashDetail takes every figure from the server). Every figure is the server's:
     GET /v1/dashboard/day-detail?from=&to=          the two summary cards, the bars, the header chips, the Executive Summary (one day)
     GET /v1/bookings/recent?created_from=&created_to=&source=all&view=lite   the booking list under the bars (rows, not figures)
   What is left here is legacy's layout and wording: the labels, the order, the HTML of the summary block and the "Copy for LINE" text. */
import { moneyShort } from './dashboard';
import { bkDay, bkTs, dateShort, dvInk, paxOfTrip, type AgentInfo, type LiteBooking, type LiteTrip, type RouteName } from './live';

const n = (v: unknown): number => (Number.isFinite(+(v as number)) ? +(v as number) : 0);
const esc = (s: unknown): string => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const N = (v: unknown): string => Number(v || 0).toLocaleString('en-US');
const pl = (c: number, w: string): string => N(c) + ' ' + w + (c === 1 ? '' : 's');

/* ── the server's answer ──────────────────────────────────────────── */

export interface SrvAgg { key: string; n: number; pax: number; value: number; color?: string | null }
export interface SrvSummary { bookings: number; pax: number; value: number; average: number; internal_free: number; agents: number; cancelled: number }
export interface SrvSide { summary: SrvSummary; by_route?: SrvAgg[]; by_who?: SrvAgg[]; by_travel_month?: SrvAgg[]; by_nationality?: SrvAgg[]; by_created?: { key: string; n: number }[] }
export interface SrvCell {
  date: string; route_id: string; capacity: number; booked: number; available: number; fill_percent: number; break_even: number | null;
  need: number | null; boats: number; keyed: number; state: string; price: number;
}
export interface SrvTravelGroup { kind: string; key: string; n: number; pax: number; b2b: number; b2c: number; top_routes: { route: string; n: number }[] }
export interface SrvExec {
  days: string[]; cells?: SrvCell[];
  totals?: { capacity: number; booked: number; available: number; need: number; short?: SrvCell[]; full?: SrvCell[]; near?: SrvCell[]; idle?: SrvCell[]; weather?: SrvCell[]; never?: SrvCell[]; unknown?: SrvCell[] };
  by_day?: { date: string; capacity: number; booked: number; available: number; need: number; trips: number; unknown: number; idle: number; never: number }[];
  routes?: { route_id: string; name: string; color?: string | null; pier?: string | null; never?: boolean; break_even_avg?: number | null }[];
  good_routes?: string[];
}
export interface DdAnswer {
  from: string; to: string; days: number; b2c: SrvSide; b2b: SrvSide;
  totals: { bookings: number; pax: number; value: number; internal_free: number; cancelled: number };
  top_agents?: SrvAgg[]; top_route?: SrvAgg | null;
  travel: { groups?: SrvTravelGroup[]; next7?: { bookings: number; pax: number }; peak?: string | null; later_bookings?: number };
  executive?: SrvExec | null;
}

export type DdSide = 'b2c' | 'b2b';
export interface Rg { from: string; to: string; days: number }

/* ── dates ─────────────────────────────────────────────────────────── */

const ymdUtc = (d: Date): string => d.getUTCFullYear() + '-' + ('0' + (d.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + d.getUTCDate()).slice(-2);
export function addDays(ymd: string, by: number): string { const d = new Date(ymd + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + (+by || 0)); return ymdUtc(d); }
export function span(a: string, b: string): number { return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000) + 1; }
export function rgOf(from: string, to: string): Rg { if (from > to) [from, to] = [to, from]; return { from, to, days: span(from, to) }; }

const WD_S = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MO_S = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const at = (ymd: string): Date => new Date(ymd + 'T00:00:00Z');
/** legacy _ddDLbl: "Fri 4" / "Fri 4 Dec" */
export function dLbl(ymd: string, withMo = false): string { const d = at(ymd); return WD_S[d.getUTCDay()] + ' ' + d.getUTCDate() + (withMo ? ' ' + MO_S[d.getUTCMonth()] : ''); }
/** legacy _ddMoLbl: "Dec 2026" */
export function moLbl(ym: string): string { const p = String(ym).split('-'); return (MO_S[(+p[1] || 1) - 1] || p[1]) + ' ' + (p[0] || ''); }

/** legacy _ddRgLabel: the big date on the head (one day, or the range) */
export function rgLabel(rg: Rg, tp: (s: string, ...a: unknown[]) => string): { num: string; wk: string; mo: string; wide: boolean } {
  const WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const MO = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];
  const a = at(rg.from), b = at(rg.to);
  if (rg.days <= 1) return { num: String(a.getUTCDate()), wk: WD[a.getUTCDay()], mo: MO[a.getUTCMonth()] + ' ' + a.getUTCFullYear(), wide: false };
  if (a.getUTCFullYear() === b.getUTCFullYear() && a.getUTCMonth() === b.getUTCMonth()) return { num: a.getUTCDate() + '–' + b.getUTCDate(), wk: tp('{0} วัน', rg.days), mo: MO[a.getUTCMonth()] + ' ' + a.getUTCFullYear(), wide: true };
  if (a.getUTCFullYear() === b.getUTCFullYear()) return { num: a.getUTCDate() + ' ' + MO_S[a.getUTCMonth()] + ' – ' + b.getUTCDate() + ' ' + MO_S[b.getUTCMonth()], wk: tp('{0} วัน', rg.days), mo: String(a.getUTCFullYear()), wide: true };
  return { num: a.getUTCDate() + ' ' + MO_S[a.getUTCMonth()] + ' ' + String(a.getUTCFullYear()).slice(2) + ' – ' + b.getUTCDate() + ' ' + MO_S[b.getUTCMonth()] + ' ' + String(b.getUTCFullYear()).slice(2), wk: tp('{0} วัน', rg.days), mo: '', wide: true };
}
/** legacy _ddPresets: always counted from the real today */
export function presets(today: string): { k: string; th: string; from: string; to: string }[] {
  return [{ k: 'd1', th: 'วันนี้', from: today, to: today }, { k: 'd7', th: '7 วัน', from: addDays(today, -6), to: today },
    { k: 'd30', th: '30 วัน', from: addDays(today, -29), to: today }, { k: 'mtd', th: 'เดือนนี้', from: today.slice(0, 8) + '01', to: today }];
}

/* ── the booking list (legacy _ddRows / _ddList) ───────────────────── */

const CXL = ['cancelled', 'rejected', 'cancelled_weather'];
/** legacy LA_INTERNAL_PURPOSE: the label of a company booking's purpose */
const PURPOSE: Record<string, string> = { company_guest: 'แขกบริษัท', pr_foc: 'PR / Influencer', company_special: 'ราคาพิเศษ', staff_welfare: 'สวัสดิการพนักงาน', staff_inspection: 'ตรวจงาน' };

export interface LiteBookingDd extends LiteBooking {
  lead_pax?: string | null; lead_nationality?: string | null; hotel_name?: string | null; pickup_area?: string | null;
  purpose?: string | null; is_internal?: boolean; b2c_channel?: string | null;
  trips?: (LiteTrip & { booking_mode?: string })[];
}
export interface DdRow {
  id: string; vc: string; side: DdSide; cxl: boolean; ts: number; pax: number; val: number; intFree: boolean; intLbl: string;
  agent: string; agentColor: string; channel: string; lead: string; nat: string; hotel: string;
  t0: { route: string; color: string; date: string; mode: string } | null; more: number;
}
/** the bookings made in the range, newest first, cancelled ones kept (marked) */
export function ddRows(all: LiteBookingDd[], rg: Rg, agents: Record<string, AgentInfo>, routes: RouteName[]): DdRow[] {
  const seen = new Set<string>(), out: DdRow[] = [];
  for (const b of all) {
    if (!b || seen.has(b.id)) continue;
    seen.add(b.id);
    const d = bkDay(b);
    if (d < rg.from || d > rg.to) continue;
    const b2c = !!b.is_b2c_legacy;
    const a = b.agent_id ? agents[b.agent_id] : undefined;
    const trs = (b.trips || []).map((t) => {
      const r = routes.find((x) => x.id === t.route_id);
      return { route: r?.name || t.route_id || '—', color: r?.color || '#7d7a74', date: t.service_date, mode: t.booking_mode || 'seat', pax: paxOfTrip(t) };
    });
    out.push({
      id: b.id, vc: String(b.voucher_ref || b.code || b.external_id || b.id || ''), side: b2c ? 'b2c' : 'b2b', cxl: CXL.includes(b.status || ''), ts: bkTs(b),
      pax: trs.reduce((s, t) => s + t.pax, 0), val: n(b.owed), intFree: !!b.internal_free,
      intLbl: (b.purpose && PURPOSE[b.purpose]) || (b.is_internal ? 'ของบริษัท (ยังไม่ระบุเหตุผล)' : ''),
      agent: b2c ? 'Love Andaman' : ((a && (a.name || a.code)) || b.agent_id || '—'), agentColor: a?.color || '', channel: b2c ? (b.b2c_channel || '') : '',
      lead: b.lead_pax || '', nat: b.lead_nationality || '', hotel: b.hotel_name || b.pickup_area || '',
      t0: trs[0] ? { route: trs[0].route, color: trs[0].color, date: trs[0].date, mode: trs[0].mode } : null, more: Math.max(0, trs.length - 1),
    });
  }
  out.sort((x, y) => y.ts - x.ts);
  return out;
}
export interface DdListRow { id: string; cx: boolean; tm: string; chip: { text: string; bg: string; ink: string; title: string | null }; route: string; routeInk: string;
  charter: boolean; intFree: boolean; intLbl: string; sub: string; dt: string; pax: number; vc: string; vcFull: string; money: string }
export function listRow(r: DdRow, inkOn: (hex: string) => string): DdListRow {
  const tm = r.ts ? (() => { const d = new Date(r.ts); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); })() : '—';
  return {
    id: r.id, cx: r.cxl, tm,
    chip: r.side === 'b2c' ? { text: r.channel || 'B2C', bg: '#FDE6EE', ink: '#8C2D52', title: null } : { text: r.agent, bg: r.agentColor || '#F2EFEA', ink: r.agentColor ? inkOn(r.agentColor) : '#5f5c56', title: r.agent },
    route: r.t0?.route || '—', routeInk: dvInk(r.t0?.color), charter: r.t0?.mode === 'charter', intFree: r.intFree, intLbl: r.intLbl,
    sub: (r.lead || '—') + (r.nat ? ' · ' + r.nat : '') + (r.hotel ? ' · ' + r.hotel : ''),
    dt: (r.t0 ? dateShort(r.t0.date) : '') + (r.more ? ' +' + r.more : ''), pax: r.pax,
    vc: r.vc.length > 16 ? r.vc.slice(0, 15) + '…' : r.vc, vcFull: r.vc, money: '฿' + Math.round(r.val).toLocaleString(),
  };
}

/* ── the bars (legacy _ddBars, _ddDaily, _ddHours with ops/73's figures) ── */

export interface Agg { k: string; n: number; pax: number; val: number; col: string }
export const aggOf = (x: SrvAgg | null | undefined): Agg | null => (x ? { k: x.key, n: n(x.n), pax: n(x.pax), val: n(x.value), col: x.color ? dvInk(x.color) : '' } : null);
export const aggs = (l: SrvAgg[] | undefined): Agg[] => (l ?? []).map((x) => aggOf(x)!);
export interface Bar { k: string; label: string; w: number; c: string; money: string; n: number; pax: number; title: string }
export function bars(list: Agg[], color: string, label: (k: string) => string, tp: (s: string, ...a: unknown[]) => string, top = 9): Bar[] {
  let max = 1; list.forEach((x) => { if (x.val > max) max = x.val; });
  return list.slice(0, top).map((x) => ({
    k: x.k, label: label(x.k), w: Math.max(2, Math.round(x.val / max * 100)), c: x.col || color, money: moneyShort(x.val), n: x.n, pax: x.pax,
    title: x.k + ' · ' + tp('{0} ใบ', x.n) + ' · ' + x.pax + ' pax · ฿' + Math.round(x.val).toLocaleString(),
  }));
}
export interface HBar { title: string; h: number; z: boolean; u: string }
/** keyed per day (a range) or per hour 06–23 (one day), from by_created */
export function createdBars(side: SrvSide | undefined, rg: Rg, tp: (s: string, ...a: unknown[]) => string): HBar[] {
  const m: Record<string, number> = {}; (side?.by_created ?? []).forEach((x) => { m[x.key] = n(x.n); });
  const ks: string[] = [];
  if (rg.days > 1) { let d = rg.from; while (d <= rg.to && ks.length < 400) { ks.push(d); d = addDays(d, 1); } }
  else for (let i = 6; i <= 23; i++) ks.push(('0' + i).slice(-2));
  let mx = 1; ks.forEach((k) => { if ((m[k] || 0) > mx) mx = m[k]; });
  const every = Math.max(1, Math.ceil(ks.length / 8));
  return ks.map((k, i) => {
    const v = m[k] || 0;
    return { title: (rg.days > 1 ? k : k + ':00') + ' · ' + tp('{0} ใบ', v), h: v ? Math.max(8, Math.round(v / mx * 100)) : 2, z: !v,
      u: rg.days > 1 ? (i % every === 0 ? k.slice(8) : '') : ((6 + i) % 3 === 0 ? k : '') };
  });
}

/* ── the Executive Summary (one day · legacy _ddExecData from ops/73, _ddExecHtml, _ddExecRow2Html) ── */

interface Cell { d: string; rid: string; cap: number; bk: number; av: number; pct: number; be: number | null; need: number | null; boats: number; plus: number; price: number; st: string }
const cellOf = (c: SrvCell): Cell => ({ d: c.date, rid: c.route_id, cap: n(c.capacity), bk: n(c.booked), av: n(c.available), pct: n(c.fill_percent),
  be: c.break_even == null ? null : n(c.break_even), need: c.need == null ? null : n(c.need), boats: n(c.boats), plus: n(c.keyed), price: n(c.price), st: c.state });
interface Trav { k: string; lbl: string; sub: string; soon: boolean; n: number; pax: number; b2b: number; b2c: number; rts: string[] }
interface TravM extends Trav { days: Trav[]; open: boolean; rt: Record<string, number> }
export interface ExecX {
  n: number; pax: number; val: number; S: Record<DdSide, { n: number; pax: number; val: number; ag: number }>;
  topAgs: Agg[]; topRt: Agg | null; travelM: TravM[]; w7: { n: number; pax: number }; peak: Trav | null; later: { n: number; months: string[] };
  days: string[]; cells: Record<string, Cell>; routes: { rid: string; name: string; color: string; pier: string; never: boolean; be: number | null }[];
  colTot: Record<string, { cap: number; bk: number; av: number; need: number; n: number; unk: number }>;
  tot: { cap: number; bk: number; av: number; need: number; short: Cell[]; full: Cell[]; near: Cell[]; idle: Cell[]; never: Cell[] };
  good: { name: string }[];
}
export function execX(j: DdAnswer, rg: Rg): ExecX | null {
  const ex = j.executive;
  if (!ex) return null;
  const sm = (s: SrvSummary) => ({ n: n(s.bookings), pax: n(s.pax), val: n(s.value), ag: n(s.agents) });
  const travel: Trav[] = [], travelM: TravM[] = [], monthOf: Record<string, TravM> = {};
  const line = (g: SrvTravelGroup): string[] => g.top_routes.map((x) => x.route + ' ' + x.n);
  for (const g of j.travel.groups ?? []) {
    const first = g.kind === 'by_end', soon = g.kind === 'day';
    const k = first ? '<' + rg.to : g.key;
    const lbl = first ? 'By ' + dLbl(rg.to, true) : soon ? dLbl(g.key, true) : moLbl(g.key);
    const sub = first ? 'travels today or earlier' : soon ? (g.key === addDays(rg.to, 1) ? 'tomorrow' : '') : '';
    travel.push({ k, lbl, sub, soon, n: n(g.n), pax: n(g.pax), b2b: n(g.b2b), b2c: n(g.b2c), rts: line(g) });
    const mk = first ? '<' : g.key.slice(0, 7);
    let M = monthOf[mk];
    if (!M) { M = monthOf[mk] = { k: mk, lbl: first ? 'By ' + dLbl(rg.to, true) : moLbl(mk), sub: '', n: 0, pax: 0, b2b: 0, b2c: 0, soon: false, days: [], rt: {}, rts: [], open: false }; travelM.push(M); }
    M.n += n(g.n); M.pax += n(g.pax); M.b2b += n(g.b2b); M.b2c += n(g.b2c);
    g.top_routes.forEach((x) => { M.rt[x.route] = (M.rt[x.route] || 0) + n(x.n); });
    if (soon) M.soon = true;
    if (first || soon) M.days.push({ k, lbl: first ? 'today or earlier' : dLbl(g.key, true), sub, soon, n: n(g.n), pax: n(g.pax), b2b: n(g.b2b), b2c: n(g.b2c), rts: line(g) });
  }
  travelM.forEach((M) => {
    M.rts = Object.keys(M.rt).sort((a, b) => M.rt[b] - M.rt[a]).slice(0, 3).map((x) => x + ' ' + M.rt[x]);
    M.open = M.soon || M.k === '<';
  });
  const peak = travel.find((t) => t.k === j.travel.peak) ?? null;
  const cells: Record<string, Cell> = {};
  (ex.cells ?? []).map(cellOf).forEach((c) => { cells[c.d + '|' + c.rid] = c; });
  const pick = (l?: SrvCell[]): Cell[] => (l ?? []).map(cellOf);
  const T = ex.totals ?? { capacity: 0, booked: 0, available: 0, need: 0 };
  const colTot: ExecX['colTot'] = {};
  (ex.by_day ?? []).forEach((d) => { colTot[d.date] = { cap: n(d.capacity), bk: n(d.booked), av: n(d.available), need: n(d.need), n: n(d.trips), unk: n(d.unknown) }; });
  const routes = (ex.routes ?? []).map((r) => ({ rid: r.route_id, name: r.name, color: r.color || '#7d7a74', pier: r.pier || '', never: !!r.never, be: r.break_even_avg == null ? null : n(r.break_even_avg) }));
  const good = new Set(ex.good_routes ?? []);
  const tt = j.totals;
  return {
    n: n(tt.bookings), pax: n(tt.pax), val: n(tt.value), S: { b2c: sm(j.b2c.summary), b2b: sm(j.b2b.summary) },
    topAgs: aggs(j.top_agents), topRt: aggOf(j.top_route), travelM,
    w7: { n: n(j.travel.next7?.bookings), pax: n(j.travel.next7?.pax) }, peak,
    later: { n: n(j.travel.later_bookings), months: travel.filter((t) => !t.soon && t.k.charAt(0) !== '<').map((t) => t.lbl) },
    days: ex.days.slice(), cells, routes, colTot,
    tot: { cap: n(T.capacity), bk: n(T.booked), av: n(T.available), need: n(T.need), short: pick(T.short), full: pick(T.full), near: pick(T.near), idle: pick(T.idle), never: pick(T.never) },
    good: routes.filter((r) => good.has(r.rid)),
  };
}

/** legacy _ddExecHtml + _ddExecRow2Html: the summary block's HTML (English on purpose, §ddEn), every value escaped */
export function execHtml(X: ExecX, rg: Rg, routeName: (rid: string) => string): string {
  const M = moneyShort;
  const cellName = (c: Cell): string => routeName(c.rid) || c.rid;
  const shB2B = X.val ? Math.round(X.S.b2b.val / X.val * 100) : 0;
  const li = (cls: string, lb: string, main: string, sub: string): string => '<li><i class="dot ' + cls + '"></i><div><b class="lb">' + lb + '</b> ' + main + (sub ? '<div class="sub">' + sub + '</div>' : '') + '</div></li>';
  const b1 = li('in', 'Keyed today',
    X.n ? '<b>' + pl(X.n, 'booking') + ' · ' + N(X.pax) + ' pax · ' + M(X.val) + '</b> — B2B ' + N(X.S.b2b.n) + ' (' + shB2B + '%) from ' + pl(X.S.b2b.ag, 'agent') + ' · B2C ' + N(X.S.b2c.n) + ' (' + (100 - shB2B) + '%)'
      : '<b>No bookings keyed in yet today</b>',
    X.n ? ((X.topRt ? 'Top route <b>' + esc(X.topRt.k) + ' ' + pl(X.topRt.n, 'booking') + (X.topRt.val ? ' ' + M(X.topRt.val) : '') + '</b>' : '')
      + (X.topAgs.length ? '<br>Top agents ' + X.topAgs.map((a, i) => '<b>' + (i + 1) + '. ' + esc(a.k) + '</b> ' + (a.val ? M(a.val) : N(a.n) + ' bk')).join(' · ') : '')) : '');
  const p7 = X.n ? Math.round(X.w7.n / X.n * 100) : 0;
  const b2 = li('go', 'Travelling',
    X.w7.n ? '<b>' + pl(X.w7.n, 'booking') + ' · ' + N(X.w7.pax) + ' pax within 7 days</b> (' + p7 + '% of today)' + (X.peak ? ' — busiest <b>' + esc(X.peak.lbl) + ' · ' + N(X.peak.pax) + ' pax</b>' : '')
      : (X.n ? '<b>None of today\'s bookings travel in the next 7 days</b>' : '—'),
    X.later.n ? 'Remaining ' + pl(X.later.n, 'booking') + ' spread over ' + esc(X.later.months.length > 3 ? X.later.months[0] + ' – ' + X.later.months[X.later.months.length - 1] : X.later.months.join(' · ')) : '');
  const nCells = Object.keys(X.cells).length;
  const fillPct = X.tot.cap ? Math.round(X.tot.bk / X.tot.cap * 100) : 0;
  const b3 = nCells
    ? li((X.good.length || X.tot.full.length) ? 'ok' : 'in', X.good.length ? 'Next 7 days · strong' : 'Next 7 days · seats',
      (X.good.length ? '<b>' + X.good.map((r) => esc(r.name)).join(' · ') + ' 80%+ full every day</b> · ' : '')
        + '<b>' + N(X.tot.av) + '</b> of ' + N(X.tot.cap) + ' seats open (' + fillPct + '% sold)'
        + (X.tot.idle.length ? ' · ' + pl(X.tot.idle.length, 'departure') + ' with no bookings yet, not counted' : ''),
      (X.tot.full.length ? 'Full: ' + X.tot.full.map((c) => esc(cellName(c)) + ' ' + dLbl(c.d)).join(' · ') + ' → consider adding a boat' : '')
        + (X.tot.near.length ? (X.tot.full.length ? ' · ' : '') + 'Nearly full: ' + X.tot.near.map((c) => esc(cellName(c)) + ' ' + dLbl(c.d) + ' (' + c.av + ' left)').join(' · ') : ''))
    : li('ok', 'Next 7 days', '<b>No boats assigned yet on the Boat Operation sheet</b> · assign boats to see open seats and break-even', '');
  let b4 = nCells ? (X.tot.short.length
    ? li('bad', 'Next 7 days · still to sell', '<b class="red">' + N(X.tot.need) + ' pax across ' + pl(X.tot.short.length, 'departure') + '</b> to reach break-even on every boat',
      '<span class="red2">' + X.tot.short.slice(0, 6).map((c) => esc(cellName(c)) + ' ' + dLbl(c.d) + ' <b>short ' + N(c.need) + '</b> (' + c.bk + '/' + c.cap + ' booked)').join(' · ')
        + (X.tot.short.length > 6 ? ' · ' + (X.tot.short.length - 6) + ' more in the table' : '') + '</span>')
    : li('ok', 'Next 7 days · break-even', '<b>Every departure with a cost plan has reached break-even</b>', '')) : '';
  if (nCells && X.tot.never.length) b4 += li('bad', 'Check pricing', '<b class="red">' + pl(X.tot.never.length, 'departure') + ' can\'t break even even when full</b> at the current average price',
    '<span class="red2">' + X.tot.never.slice(0, 5).map((c) => esc(cellName(c)) + ' ' + dLbl(c.d) + ' <b>avg ฿' + N(c.price) + '/pax</b>').join(' · ') + ' · check the cost plan or the agent rates</span>');
  const K = (cls: string, l: string, v: string, u: string, nn: string): string => '<div class="k ' + cls + '"><div class="l">' + l + '</div><div class="v">' + v + '<small>' + u + '</small></div><div class="n">' + nn + '</div></div>';
  const kv = '<div class="kv">'
    + K('', 'Keyed today', N(X.n), 'bookings · ' + N(X.pax) + ' pax', M(X.val) + (X.n ? ' · avg ' + M(X.val / X.n) + '/booking' : ''))
    + K('', 'Travel within 7 days', N(X.w7.n), 'bookings · ' + N(X.w7.pax) + ' pax', p7 + '% of today\'s bookings')
    + K(nCells ? (X.tot.cap && X.tot.av / X.tot.cap > 0.4 ? 'warn' : '') : '', 'Open seats · 7 days', nCells ? N(X.tot.av) : '—', 'seats', nCells ? 'of ' + N(X.tot.cap) + ' · ' + fillPct + '% sold' : 'no boats assigned')
    + K(X.tot.need > 0 ? 'bad' : '', 'Still to sell', nCells ? N(X.tot.need) : '—', 'pax', nCells ? pl(X.tot.short.length, 'departure') + ' below break-even' : 'no boats assigned')
    + '</div>';
  type Act = { c: string; d: string; r: string; bk: number; cap: number; av: number; be: number | null; pct: number; bePct: number | null; kind: string; pill: string; why: string };
  const mk = (c: Cell, kind: string): Act => {
    const be = c.be != null ? c.be : null;
    const o: Act = { c: kind === 'short' ? ((c.need ?? 0) > 5 ? '' : 'w') : (kind === 'near' ? 'a' : 'g'), d: dLbl(c.d, true), r: cellName(c), bk: c.bk, cap: c.cap, av: c.av, be,
      pct: Math.min(100, c.pct), bePct: (be != null && c.cap) ? Math.min(100, Math.round(be / c.cap * 100)) : null, kind, pill: '', why: '' };
    if (kind === 'short') { o.pill = 'Sell ' + N(c.need) + ' more'; o.why = 'to reach break-even'; }
    else if (kind === 'near') { o.pill = c.av === 1 ? '1 seat left' : c.av + ' seats left'; o.why = 'close OTA sales'; }
    else { o.pill = 'Full'; o.why = 'add a boat or stop sales'; }
    return o;
  };
  let acts: Act[] = [];
  X.tot.short.slice(0, 4).forEach((c) => acts.push(mk(c, 'short')));
  X.tot.near.slice(0, 2).forEach((c) => acts.push(mk(c, 'near')));
  X.tot.full.slice(0, 2).forEach((c) => acts.push(mk(c, 'full')));
  acts = acts.slice(0, 5);
  const ah = '<div class="acts"><div class="dv-ddh">To do today' + (acts.length ? '<span>' + pl(acts.length, 'departure') + '</span>' : '') + '</div>'
    + (acts.length ? acts.map((a, i) => '<div class="act2 ' + a.c + '" data-todo="' + a.kind + '"><i class="' + a.c + '">' + (i + 1) + '</i>'
      + '<div class="b"><div class="h"><b>' + esc(a.d) + '</b> · ' + esc(a.r) + '</div>'
      + '<div class="mr"><div class="m"><i style="width:' + a.pct + '%"></i>' + (a.bePct != null ? '<em style="left:' + a.bePct + '%" title="break-even ' + N(a.be) + '"></em>' : '') + '</div>'
      + '<span class="s">' + N(a.bk) + '/' + N(a.cap) + (a.be != null ? ' · BE ' + N(a.be) : '') + ' · ' + N(a.av) + ' open</span></div></div>'
      + '<div class="p"><b>' + esc(a.pill) + '</b><small>' + esc(a.why) + '</small></div></div>').join('')
      : '<div class="act"><i class="g">✓</i><span>' + (nCells ? 'Nothing urgent to sell in the next 7 days' : 'Assign boats on the Boat Operation sheet first') + '</span></div>')
    + '</div>';
  return '<div class="dv-ddfit" id="dv-ddfit"><div class="dv-ddexec" data-dd="exec">' + kv
    + '<div class="ex2"><div class="dv-c exc"><div class="dv-ddh">Executive Summary · ' + esc(dLbl(rg.to, true)) + '</div>'
    + '<ul class="bul">' + b1 + b2 + b3 + b4 + '</ul></div>'
    + '<div class="dv-c exc">' + ah + '</div></div></div>'
    + row2Html(X) + '</div>';
}
function row2Html(X: ExecX): string {
  let mx = 0; X.travelM.forEach((m) => m.days.forEach((t) => { if (t.pax > mx) mx = t.pax; }));
  let mxM = 0; X.travelM.forEach((m) => { if (m.pax > mxM) mxM = m.pax; });
  const bar = (t: Trav, m: number): string => { const w = m ? Math.round(t.pax / m * 100) : 0, wb = t.pax ? Math.round(t.b2b / t.pax * w) : 0;
    return '<span class="bar"><i style="width:' + wb + '%"></i><i class="b2c" style="left:' + wb + '%;width:' + (w - wb) + '%"></i></span>'; };
  const tl = X.travelM.length ? X.travelM.map((m) => {
    if (m.k === '<') return '<div class="mg" data-m="<"><div class="r mh flat"><span class="dt">' + esc(m.lbl) + '<small>today or earlier</small></span>'
      + bar(m, mxM) + '<span class="n">' + N(m.n) + ' · ' + N(m.pax) + '</span><span class="rt" title="' + esc(m.rts.join(' · ')) + '">' + esc(m.rts.join(' · ')) + '</span></div></div>';
    return '<div class="mg' + (m.open ? ' open' : '') + '" data-m="' + esc(m.k) + '">'
      + '<div class="r mh" onclick="this.parentNode.classList.toggle(\'open\')"><span class="dt"><i class="chev"></i>' + esc(m.lbl) + '<small>' + m.days.length + (m.days.length === 1 ? ' day' : ' days') + '</small></span>'
      + bar(m, mxM) + '<span class="n">' + N(m.n) + ' · ' + N(m.pax) + '</span><span class="rt" title="' + esc(m.rts.join(' · ')) + '">' + esc(m.rts.join(' · ')) + '</span></div>'
      + m.days.map((t) => '<div class="r day' + (t.soon ? ' soon' : '') + '" data-k="' + esc(t.k) + '"><span class="dt">' + esc(t.lbl) + (t.sub ? '<small>' + esc(t.sub) + '</small>' : '') + '</span>'
        + bar(t, mx) + '<span class="n">' + N(t.n) + ' · ' + N(t.pax) + '</span><span class="rt" title="' + esc(t.rts.join(' · ')) + '">' + esc(t.rts.join(' · ')) + '</span></div>').join('')
      + '</div>';
  }).join('') : '<div class="dv-ddnone">No bookings keyed in today</div>';
  const left = '<div class="dv-c dv-ddtrav" data-dd="travel"><div class="dv-ddh">Today\'s bookings · travel date<span>' + N(X.n) + ' bookings · ' + X.travelM.length + ' months</span></div>'
    + '<div class="tl"><div class="r hd"><span>Travel date</span><span>pax · B2B / B2C</span><span style="text-align:right">bk · pax</span><span>Main routes</span></div>' + tl + '</div>'
    + '<div class="lg"><span><i style="background:#1272B3"></i>B2B</span><span><i style="background:#C2416B"></i>B2C</span><span style="margin-left:auto">grey rows = within 7 days · click a month to fold</span></div></div>';
  const head = '<tr><th class="l">Route</th>' + X.days.map((d, i) => { const dd = at(d); return '<th' + (i === 0 ? ' class="first"' : '') + '>' + WD_S[dd.getUTCDay()] + '<span class="dd">' + dd.getUTCDate() + '</span></th>'; }).join('') + '</tr>';
  const pierEn: Record<string, string> = { panwa: 'Visit Panwa', tublamu: 'Tub Lamu', ranong: 'Ranong' };
  const body = X.routes.map((r) => '<tr data-rid="' + esc(r.rid) + '"><td class="l"><div class="rn"><i style="background:' + esc(r.color) + '"></i>' + esc(r.name) + '<small>' + esc(pierEn[r.pier] || r.pier || '')
    + (r.be != null ? ' · break-even ~' + N(r.be) + ' pax' : (r.never ? ' · won\'t break even at current price' : ' · no cost plan')) + '</small></div></td>'
    + X.days.map((d) => {
      const c = X.cells[d + '|' + r.rid];
      if (!c) return '<td><div class="c off">no trip</div></td>';
      const bePct = (c.be != null && c.cap) ? Math.min(100, Math.round(c.be / c.cap * 100)) : null;
      if (c.st === 'wx') return '<td><div class="c off" data-cell="' + esc(d + '|' + r.rid) + '">weather closed</div></td>';
      if (c.st === 'idle') return '<td><div class="c idle" data-cell="' + esc(d + '|' + r.rid) + '" title="A boat is on the board but nobody has booked · not counted until the first booking">' + (c.plus ? '<span class="tag">+' + N(c.plus) + '</span>' : '') + '<div class="top2"><span class="bk">0<small>/' + N(c.cap) + '</small></span></div><div class="ft"><b class="mut">no bookings yet</b></div></div></td>';
      const ft = c.st === 'unk' ? '<b class="mut">no cost plan</b>' : (c.st === 'never' ? '<b title="At the current average price this boat does not break even even when full · check the cost plan or the rates">won\'t break even</b>'
        : ((c.need ?? 0) > 0 ? '<b>short ' + N(c.need) + '</b>' : (c.av <= 0 ? '<b>full</b>' : (c.av <= 5 ? '<b>nearly full</b>' : '<b>break-even ✓</b>'))));
      return '<td><div class="c ' + c.st + '" data-cell="' + esc(d + '|' + r.rid) + '"' + (c.price ? ' title="avg price ฿' + N(c.price) + '/pax from bookings' + (c.be != null ? ' · break-even ' + N(c.be) + ' pax' : '') + '"' : '') + '>' + (c.plus ? '<span class="tag">+' + N(c.plus) + '</span>' : '')
        + '<div class="top2"><span class="bk">' + N(c.bk) + '<small>/' + N(c.cap) + '</small></span><span class="pct">' + c.pct + '%</span></div>'
        + '<div class="m"><i style="width:' + Math.min(100, c.pct) + '%"></i>' + (bePct != null ? '<em style="left:' + bePct + '%"></em>' : '') + '</div>'
        + '<div class="ft"><span>' + N(c.av) + ' open</span>' + ft + '</div></div></td>';
    }).join('') + '</tr>').join('');
  const totRow = '<tr class="tot"><td class="l"><div class="rn">All routes<small>boats assigned that day</small></div></td>'
    + X.days.map((d) => { const T = X.colTot[d]; if (!T || !T.n) return '<td><div class="c off">—</div></td>';
      const pct = T.cap ? Math.round(T.bk / T.cap * 100) : 0;
      return '<td><div class="c"><div class="top2"><span class="bk">' + N(T.bk) + '<small>/' + N(T.cap) + '</small></span><span class="pct">' + pct + '%</span></div><div class="m"><i style="width:' + Math.min(100, pct) + '%"></i></div>'
        + '<div class="ft"><span>' + N(T.av) + ' open</span><b>' + (T.need > 0 ? 'short ' + N(T.need) : 'all at break-even') + (T.unk ? ' *' : '') + '</b></div></div></td>'; }).join('') + '</tr>';
  const right = '<div class="dv-c dv-ddgrid" data-dd="grid"><div class="dv-ddh">Next 7 days · open seats and still to sell'
    + '<span>' + X.routes.length + ' routes with boats · ' + esc(dLbl(X.days[0])) + ' – ' + esc(dLbl(X.days[6], true)) + '</span></div>'
    + (X.routes.length
      ? '<div class="gw"><table><thead>' + head + '</thead><tbody>' + body + totRow + '</tbody></table></div>'
        + '<div class="lg"><span><i style="background:#2E9C78"></i>at break-even</span><span><i style="background:#D9952B"></i>short ≤ 5</span><span><i style="background:#C8473C"></i>short &gt; 5</span><span><i style="background:#F7F7F5;border:1px dashed #CFCFC8"></i>no bookings yet · not counted</span><span><i style="background:#8E3A6B"></i>won\'t break even at current price</span><span><i class="be"></i>break-even line</span><span><i class="pl"></i>+N = keyed today</span><span style="margin-left:auto">seats from boats on the Boat Operation sheet · break-even from the cost plan at the day\'s real average price (hover a cell)</span></div>'
      : '<div class="dv-ddnone">No boats assigned on the Boat Operation sheet for the next 7 days</div>')
    + '</div>';
  return '<div class="dv-ddexr2">' + left + right + '</div>';
}

/** legacy dashDayDetailLineText: the "Copy for LINE" text (English, §ddLine2 / §ddEmoji / §ddTop5) */
export function lineText(X: ExecX, rg: Rg, code: (rid: string) => string): string {
  const M = moneyShort;
  let L = ['📋 Booking summary · ' + dLbl(rg.to, true) + ' · LOVE Andaman', ''];
  L.push('🧾 KEYED TODAY');
  L.push('• ' + N(X.n) + ' bookings · ' + N(X.pax) + ' pax · ' + M(X.val));
  L.push('• B2B ' + N(X.S.b2b.n) + ' · B2C ' + N(X.S.b2c.n));
  if (X.topRt) L.push('• Top route: ' + X.topRt.k + ' · ' + N(X.topRt.n) + ' bk');
  if (X.topAgs.length) {
    L.push('• Top agents:'); const MED = ['🥇', '🥈', '🥉', '4.', '5.'];
    X.topAgs.forEach((a, i) => { L.push('  ' + MED[i] + ' ' + a.k + ' · ' + (a.val ? M(a.val) : N(a.n) + ' bk') + (a.val ? ' · ' + N(a.n) + ' bk' : '')); });
  }
  L.push('');
  L.push('🧳 TRAVELLING');
  L.push('• Within 7 days: ' + N(X.w7.n) + ' bookings · ' + N(X.w7.pax) + ' pax');
  if (X.peak) L.push('• 🔥 Peak: ' + X.peak.lbl + ' · ' + N(X.peak.pax) + ' pax');
  if (X.later.n) L.push('• Later: ' + N(X.later.n) + ' bookings · ' + (X.later.months.length > 3 ? X.later.months[0] + ' – ' + X.later.months[X.later.months.length - 1] : X.later.months.join(' / ')));
  L.push('');
  L.push('🚤 NEXT 7 DAYS');
  if (Object.keys(X.cells).length) {
    L.push('• Open seats: ' + N(X.tot.av) + ' / ' + N(X.tot.cap));
    L.push(X.tot.need > 0 ? '• 🔴 Still to sell: ' + N(X.tot.need) + ' pax (' + X.tot.short.length + ' departures)' : '• ✅ All departures at break-even');
    if (X.tot.idle.length) L.push('• ⚪ No bookings yet: ' + X.tot.idle.length + ' departures (not counted)');
    if (X.tot.never.length) L.push('• 🟣 Below cost even when full: ' + X.tot.never.length + ' dep. · check pricing');
    const used: Record<string, string> = {}; let todo: string[] = [];
    X.days.forEach((d) => {
      const bits: string[] = [];
      X.routes.forEach((r) => {
        const c = X.cells[d + '|' + r.rid]; if (!c || c.st === 'idle' || c.st === 'wx') return;
        const cd = code(r.rid); let s = '';
        const need = c.need ?? 0;
        if (c.av <= 0) s = '✅ ' + cd + ' FULL';
        else if (need > 5) s = '🔴 ' + cd + ' sell ' + N(need) + ' more · ' + N(c.av) + ' open · ' + c.bk + '/' + c.cap;
        else if (need > 0) s = '🟠 ' + cd + ' sell ' + N(need) + ' more · ' + N(c.av) + ' open · ' + c.bk + '/' + c.cap;
        else if (c.av <= 5) s = '⚠️ ' + cd + ' ' + c.av + ' left · ' + c.bk + '/' + c.cap;
        else return;
        used[cd] = r.name; bits.push('• ' + s);
      });
      if (bits.length) { todo.push(dLbl(d)); todo = todo.concat(bits); }
    });
    if (todo.length) {
      L.push(''); L.push('🎯 TO DO'); L = L.concat(todo);
      const codes = Object.keys(used); if (codes.length) { L.push(''); codes.forEach((k) => L.push(k + ' = ' + used[k])); }
      L.push('sell N more = pax needed to break even'); L.push('open = seats still sellable · booked/seats');
    } else { L.push(''); L.push('🎯 TO DO'); L.push('• ✅ Nothing urgent'); }
  } else L.push('• ⚪ No boats assigned yet');
  return L.join('\n');
}
