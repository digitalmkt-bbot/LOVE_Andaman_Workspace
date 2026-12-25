/* §vueD3 · the Dashboard's "Seats available" card (legacy _dashSeatCalHtml + _dashProgHtml, 04-data-core.js §dashProg, as ops mode
   draws them: ops/60 §opsDashSeatCal and ops/99 §opsDashProg). Layout only; every figure is the server's:
     📅 calendar   GET /v1/dashboard?date=YYYY-MM-01&mode=month[&family=]   days[] {date, cap, free, booked, weather_closed, state}
     ☰ programmes  GET /v1/routes?from=D&to=D (open that day), /v1/route-families, /v1/availability (seats, locks),
                   /v1/weather-closures (closed trips), /operations/by-trip (heads by type, bookings; marine and land page) */
import { routeOpen, routeOrdCmp, subName, seatsOf, type Catalogue, type AvailRow, type ByTripRoute, type FamilyInfo, type RouteInfo } from './display';

/* ── 📅 the month grid ─────────────────────────────────────────────── */

export type SeatState = 'soldout' | 't5' | 't4' | 't3' | 't2' | 't1' | 'none' | 'wx';
export interface SeatDay { date: string; cap: number; free: number; booked: number; weather_closed: number; state: SeatState | string }
export interface SeatMonth { days?: SeatDay[] }

/** legacy PAL (INVERTED + 5-TIER, 2026-07-08): [background, ink] */
export const SEAT_PAL: Record<SeatState, [string, string]> = {
  soldout: ['#BCE595', '#1F4D2C'], t5: ['#CFE9AC', '#1F4D2C'], t4: ['#E8F5D8', '#3B6D11'], t3: ['#FAF0C8', '#8A6A0B'],
  t2: ['#FBE1C6', '#B4600F'], t1: ['#FBE9E9', '#A32D2D'], none: ['#F5F5F2', '#b9beb6'], wx: ['#F7E7E7', '#A32D2D'],
};

export interface CalCell {
  date: string; day: number; today: boolean; bg: string; ink: string; closed: boolean;
  /** the big figure: free seats, ⛈ (wx) or — (closed) */
  num: string; sub: string;
  /** "N pax · ⛈k" under a running day */
  extra: string | null;
}
export interface CalGrid { label: string; lead: number; cells: CalCell[] }

const pad = (n: number): string => String(n).padStart(2, '0');

/** ops/60 seatCal: the month's cells from the server's days (a day the answer lacks is closed) */
export function calGrid(month: string, m: SeatMonth | null, today: string): CalGrid {
  const yy = parseInt(month.slice(0, 4), 10), mm = parseInt(month.slice(5, 7), 10);
  const first = new Date(Date.UTC(yy, mm - 1, 1));
  const lead = (first.getUTCDay() + 6) % 7;            // Monday = 0
  const daysIn = new Date(Date.UTC(yy, mm, 0)).getUTCDate();
  const label = first.toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const by = new Map((m?.days ?? []).map((d) => [d.date, d] as const));
  const cells: CalCell[] = [];
  for (let day = 1; day <= daysIn; day++) {
    const ds = yy + '-' + pad(mm) + '-' + pad(day);
    const d = by.get(ds) ?? { date: ds, cap: 0, free: 0, booked: 0, weather_closed: 0, state: 'none' };
    const state = (d.state in SEAT_PAL ? d.state : 'none') as SeatState;
    const [bg, ink] = SEAT_PAL[state];
    const closed = state === 'none' || state === 'wx';
    cells.push({
      date: ds, day, today: ds === today, bg, ink, closed,
      num: state === 'wx' ? '⛈' : state === 'none' ? '—' : String(+d.free || 0),
      sub: state === 'wx' ? 'Cancelled' : state === 'none' ? 'Closed' : '/' + (+d.cap || 0) + ' free',
      extra: closed ? null : (+d.booked || 0) + ' pax' + (+d.weather_closed > 0 ? ' · ⛈' + (+d.weather_closed) : ''),
    });
  }
  return { label, lead, cells };
}

/** the "today" footer: today's own day from today's month (ops/60) · null until that month is in */
export function todayFoot(m: SeatMonth | null, today: string): { has: boolean; booked: number; free: number; cap: number } | null {
  const t = m?.days?.find((x) => x.date === today);
  if (!t) return null;
  return { has: t.state !== 'none' && t.state !== 'wx', booked: +t.booked || 0, free: +t.free || 0, cap: +t.cap || 0 };
}

/** the programme chips (legacy fams: each route's family once, in the catalogue's route order) */
export function famChips(routes: { family_id?: string | null }[], families: FamilyInfo[]): { id: string; name: string }[] {
  const seen = new Set<string>(), out: { id: string; name: string }[] = [];
  for (const r of routes) {
    const f = r.family_id ? families.find((x) => x.id === r.family_id) : null;
    if (f && !seen.has(f.id)) { seen.add(f.id); out.push({ id: f.id, name: f.name }); }
  }
  return out;
}

/** §dashChipLine · the programmes' three-letter codes on the chips, in the style of the route codes (js/08-app.js LA_ROUTE_CODE_PRESET: SLV, NOP
    and CTR are the same there). A programme not in the list gets a code made from its name. */
const FAM_CODE: Record<string, string> = { similan: 'SIM', surin: 'SUR', phiphi: 'PPB', krabi: 'KPN', whaleshark: 'WSM', selava: 'SLV', nyaung: 'NOP',
  transfer: 'TRF', citytour: 'CTR', activity: 'ACT', lavoya: 'LAV' };
export function famCodes(fams: { id: string; name: string }[]): string[] {
  const used = new Set(fams.map((f) => FAM_CODE[f.id]).filter(Boolean));
  return fams.map((f) => {
    if (FAM_CODE[f.id]) return FAM_CODE[f.id];
    const w = f.name.replace(/^Day Trip\s*[-–]\s*/i, '').replace(/\bIslands?\b/gi, '').split(/[^\p{L}\p{N}\p{M}]+/u).filter(Boolean);
    const base = (!w.length ? f.name.slice(0, 3) : w.length >= 3 ? w[0][0] + w[1][0] + w[2][0] : w.length === 2 ? w[0][0] + w[1].slice(0, 2) : w[0].slice(0, 3)).toUpperCase();
    let c = base;
    for (let n = 2; used.has(c); n++) c = base.slice(0, 2) + n;
    used.add(c);
    return c;
  });
}

/** §dashChipLine · which chips stay on one line of `width`. The first (All) and the chosen one (`on`) always stay; `more` is the room of "+N". */
export function chipsThatFit(widths: number[], width: number, gap: number, more: number, on: number): boolean[] {
  const total = widths.reduce((a, w) => a + w, 0) + gap * Math.max(0, widths.length - 1);
  if (total <= width + 0.5) return widths.map(() => true);
  const must = (i: number): boolean => i === 0 || i === on;
  let left = width - more - widths.reduce((a, w, i) => a + (must(i) ? w + gap : 0), 0), full = false;
  return widths.map((w, i) => {
    if (must(i)) return true;
    if (full || w + gap > left) { full = true; return false; }
    left -= w + gap;
    return true;
  });
}

export function shiftMonth(month: string, by: number): string {
  const yy = parseInt(month.slice(0, 4), 10), mm = parseInt(month.slice(5, 7), 10);
  const d = new Date(Date.UTC(yy, mm - 1 + by, 1));
  return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1);
}

/* ── ☰ the day's programmes ────────────────────────────────────────── */

export type Bd = { ad: number; chd: number; inf: number; foc: number };
const zero = (): Bd => ({ ad: 0, chd: 0, inf: 0, foc: 0 });
const KEYS = ['ad', 'chd', 'inf', 'foc'] as const;
const paxOf = (o: Bd | undefined): number => (o ? o.ad + o.chd + o.inf + o.foc : 0);

export interface ProgDayInput {
  date: string;
  /** GET /v1/routes?from=D&to=D, in the catalogue's order (each with its days) */
  routes: RouteInfo[];
  families: FamilyInfo[];
  avail: AvailRow[];
  /** route ids with a live weather closure that day */
  wx: Set<string>;
  /** GET /operations/by-trip routes[], the marine page's and the land page's */
  trips: ByTripRoute[];
  fam: string;
  pier: string;
  /** families folded or opened by hand (legacy _dashProgOpen) */
  open: Record<string, boolean>;
}
export interface ProgRow {
  id: string; name: string; time: string; run: boolean; wx: boolean; bd: Bd; pax: number;
  lk: number; has: boolean; bk: number; cap: number; av: number;
}
export interface ProgFam {
  id: string; name: string; color: string; open: boolean; pax: number; bd: Bd; lk: number;
  bk: number; cap: number; av: number; capN: number; run: number; off: number; rows: ProgRow[];
}
export interface ProgView { fams: ProgFam[]; bookings: number; bd: Bd; pax: number; tFree: number; tCap: number; tBkd: number }

const PIER_AB: Record<string, string> = { tublamu: 'TL', panwa: 'VP', ranong: 'RN' };

/** ops/99 progHtml: which trips show, grouped by programme, and the day's totals (= the calendar's dayAgg) */
export function progView(inp: ProgDayInput): ProgView {
  const cat: Catalogue = { routes: inp.routes, families: inp.families };
  const famOf = (r: RouteInfo): FamilyInfo | null => (r.family_id ? inp.families.find((f) => f.id === r.family_id) ?? null : null);
  const inF = (r: RouteInfo | undefined): r is RouteInfo => {
    if (!r) return false;
    if (inp.fam && famOf(r)?.id !== inp.fam) return false;
    if (inp.pier !== 'all' && (r.pier || '') !== inp.pier) return false;
    return true;
  };
  // the heads by type and the booking count are the by-trip answers' (the pending bookings are not in them)
  const BD: Record<string, Bd> = {}, BS: Record<string, number> = {};
  const day = zero(); let bookings = 0;
  for (const R of inp.trips) {
    const r = inp.routes.find((x) => x.id === R.route_id);
    if (!inF(r)) continue;
    const o = BD[R.route_id] || (BD[R.route_id] = zero());
    for (const k of KEYS) { const v = +((R.pax as unknown as Record<string, number>)?.[k]) || 0; o[k] += v; day[k] += v; }
    bookings += +R.bookings || 0;
    BS[R.route_id] = (BS[R.route_id] || 0) + (+(R.seat_pax ?? 0) || 0);
  }
  const G = new Map<string, ProgFam & { f: FamilyInfo; all: number }>();
  let tFree = 0, tCap = 0, tBkd = 0;
  for (const r of inp.routes) {
    if (!inF(r)) continue;
    const av = inp.avail.find((a) => a.route_id === r.id && a.service_date === inp.date);
    // the availability row's own open (ops/50 §vue1open2), else the route calendar of GET /v1/routes?from=&to=, else open
    const avOpen = (av as (AvailRow & { open?: boolean }) | undefined)?.open;
    const open = typeof avOpen === 'boolean' ? avOpen : routeOpen(cat, r.id, inp.date);
    const wx = inp.wx.has(r.id);
    const s = seatsOf(av);
    const bk = s.has ? s.booked : (BS[r.id] || 0);
    const cap = s.has ? s.cap : 0, free = s.has ? s.free : 0;
    const lk = av ? (+av.locked_pax || 0) : 0;
    const px = paxOf(BD[r.id]);
    if (open && !wx && s.has) { tCap += cap; tFree += free; tBkd += s.booked; }
    const run = open && !wx;
    if (!(run && (cap > 0 || bk > 0 || lk > 0 || px > 0)) && !(px > 0)) continue;
    const f = famOf(r) ?? { id: '_', name: 'อื่น ๆ', color: '#8b909c' };
    let g = G.get(f.id);
    if (!g) { g = { f, id: f.id, name: f.name, color: f.color || '#8b909c', open: false, pax: 0, bd: zero(), lk: 0, bk: 0, cap: 0, av: 0, capN: 0, run: 0, off: 0, rows: [], all: 0 }; G.set(f.id, g); }
    const tm = ((r.times || [])[0] || '') + (r.pier ? ' · ' + (PIER_AB[r.pier] ?? r.pier) : '');
    g.rows.push({ id: r.id, name: subName(cat, null, r.id), time: tm, run, wx, bd: BD[r.id] ?? zero(), pax: px, lk, has: s.has, bk, cap, av: free });
    g.all++;
    g.pax += px; for (const k of KEYS) g.bd[k] += (BD[r.id]?.[k] || 0);
    if (run) { g.run++; g.bk += bk; g.lk += lk; if (s.has) { g.cap += cap; g.av += free; g.capN++; } }
  }
  const fi = (id: string): number => { const i = inp.families.findIndex((x) => x.id === id); return i < 0 ? 999 : i; };
  const dep = (r: ProgRow): string => (inp.routes.find((x) => x.id === r.id)?.times || [])[0] || '';
  const fams = [...G.values()].sort((a, b) => fi(a.id) - fi(b.id)).map((g) => {
    const rows = g.rows.slice().sort((a, b) => dep(a).localeCompare(dep(b)) || routeOrdCmp(cat, a.id, b.id));
    const open = Object.prototype.hasOwnProperty.call(inp.open, g.id) ? !!inp.open[g.id] : g.all > 1;
    return { id: g.id, name: g.name, color: g.color, open, pax: g.pax, bd: g.bd, lk: g.lk, bk: g.bk, cap: g.cap, av: g.av, capN: g.capN, run: g.run, off: g.all - g.run, rows };
  });
  return { fams, bookings, bd: day, pax: paxOf(day), tFree, tCap, tBkd };
}

/** legacy bdHtml: the non-zero head types, in order */
export function bdChips(o: Bd): { n: number; k: string; foc: boolean }[] {
  return ([['ad', 'A'], ['chd', 'C'], ['inf', 'I'], ['foc', 'F']] as const).filter(([k]) => (+o[k] || 0) > 0).map(([k, l]) => ({ n: +o[k], k: l, foc: k === 'foc' }));
}
/** legacy frHtml: the free chip's class and text key */
export function frChip(cap: number, av: number, bk: number): { cls: string; text: string; n: number | null } {
  if (!(cap > 0)) return { cls: 'none', text: bk > 0 ? 'ไม่จำกัด' : '—', n: null };
  if (av <= 0) return { cls: 'full', text: 'เต็ม', n: null };
  return { cls: av / cap < 0.2 ? 'low' : '', text: 'ว่าง', n: av };
}
/** legacy dl: "Thu, 3 Dec" (the day at noon) */
export function progLabel(date: string): string {
  const d = new Date(date + 'T12:00:00Z');
  return isNaN(+d) ? date : d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
}
