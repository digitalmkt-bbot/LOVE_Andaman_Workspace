/* §vueD1 · Dashboard in Vue · the server's answers and the small display mapping over them.
   GET /v1/dashboard?date=D&mode=day          summary, routes[], boats[], unbilled, needs_action (operation-backend domain/dashboard.ts)
   GET /v1/routes                             the catalogue: each route's pier and colour (the pier block and boat rows)
   GET /v1/bookings/daily-counts?from=D&to=D  bookings made on D (the header's "จองเข้า N ใบ")
   Every figure is the server's. Here only: which field each legacy number reads (the same mapping as ops/60-ops-dashboard.js),
   adding the server's route rows up per pier, and the labels. */

export interface DashSummary {
  total_capacity: number; booked_pax: number; pending_approval_pax: number; pending_approval_count: number;
  free_seats: number | null; fill_percent: number | null; active_boats: number; available_boats: number;
  fixing_boats: number; unavailable_boats: number; operating_percent: number | null; ready_boats?: number; seats_left?: number;
}
export interface DashRoute {
  route_id: string; name: string; capacity: number; booked_pax: number; pending_approval_pax: number; locked_pax: number;
  free_seats: number | null; fill_percent: number | null; state: 'open' | 'tight' | 'full' | 'no-allotment' | 'closed'; charter_pax: number; unlimited: boolean;
}
export interface DashBoat { boat_id: string; name: string; status: 'available' | 'fixing' | 'unavailable'; route_id: string | null; capacity: number; booked_pax: number }
export interface OverCredit { count: number; baht: number; agents: { agent_id: string; name: string; over: number }[] }
export interface NeedsAction { pending_approval: number; weather_to_resolve: number; weather_first_date: string; cancelled_today: number; over_credit?: OverCredit }
export interface DashAnswer {
  version: 1; date: string; mode: string; generated_at: string;
  summary: DashSummary; routes: DashRoute[]; boats: DashBoat[];
  unbilled?: { count: number; baht: number; agents: number };
  needs_action?: NeedsAction;
}
export interface CatRoute { id: string; name?: string; pier?: string | null; color?: string | null }

const num = (v: unknown): number => (Number.isFinite(+(v as number)) ? +(v as number) : 0);

/** The header chips and the Boat Operating card's three figures (legacy renderDash with the server answer, ops/60 mapping). */
export interface DayKpi { pax: number; cap: number; fill: number; free: number; operating: number; ready: number }
export function dayKpi(s: DashSummary): DayKpi {
  // seats_left = capacity less booked (legacy totFree); free_seats is null when a land route is in the catalogue (legacy showed 0)
  const free = s.seats_left != null ? num(s.seats_left) : s.free_seats == null ? 0 : num(s.free_seats);
  // legacy operatingCount: deployed boats that are ready; ready_boats = every ready boat, deployed or not (the "of 13")
  const operating = s.available_boats != null ? num(s.available_boats) : num(s.active_boats);
  const ready = s.ready_boats != null ? num(s.ready_boats) : num(s.available_boats);
  return { pax: num(s.booked_pax), cap: num(s.total_capacity), fill: s.fill_percent == null ? 0 : Math.round(num(s.fill_percent)), free, operating, ready };
}

/** "⚠ ต้องจัดการ N" and its popover rows (legacy _dvHead with _dashBoardData, the server's needs_action / unbilled). */
export interface Todo {
  total: number; pend: number; wx: number; wxDate: string; cxl: number;
  unN: number; unB: number; unAg: number; crN: number; crB: number; crNames: string[];
}
export function todo(a: Partial<DashAnswer> | null, today: string): Todo {
  const n = a?.needs_action, u = a?.unbilled, oc = n?.over_credit;
  const pend = Math.max(0, num(n?.pending_approval)), wx = Math.max(0, num(n?.weather_to_resolve)), cxl = Math.max(0, num(n?.cancelled_today));
  return {
    total: pend + wx + cxl, pend, wx, wxDate: n?.weather_first_date || today, cxl,
    unN: Math.max(0, Math.round(num(u?.count))), unB: Math.round(num(u?.baht)), unAg: Math.max(0, Math.round(num(u?.agents))),
    crN: Math.max(0, num(oc?.count)), crB: Math.round(num(oc?.baht)), crNames: (oc?.agents ?? []).map((x) => String(x.name || x.agent_id || '')),
  };
}

/** The piers legacy's card knows, in its order, with its colours and short names (PIER_COL / PIER_LBL). */
export const PIERS: { id: string; name: string; short: string; color: string }[] = [
  { id: 'tublamu', name: 'Tub Lamu', short: 'TL', color: '#185FA5' },
  { id: 'panwa', name: 'Visit Panwa', short: 'VP', color: '#0F6E56' },
  { id: 'ranong', name: 'Ranong', short: 'RN', color: '#BA7517' },
  { id: 'other', name: 'อื่น ๆ', short: 'OT', color: '#5B289A' },
];
const PIER_SHORT: Record<string, string> = Object.fromEntries(PIERS.map((p) => [p.id, p.short]));

/** the boats out on the day: deployed on a route that runs, and ready (legacy opBoatsAll) */
function outBoats(a: DashAnswer): DashBoat[] {
  const closed = new Set(a.routes.filter((r) => r.state === 'closed').map((r) => r.route_id));
  return a.boats.filter((b) => b.route_id && b.status === 'available' && !closed.has(b.route_id));
}

export interface PierRow { id: string; name: string; short: string; color: string; boats: number; cap: number; booked: number; free: number; pct: number }
/** The "ท่าเรือ" block: the server's route rows added up by the route's pier; a pier with no boat and no seat is left out. */
export function pierRows(a: DashAnswer, cat: readonly CatRoute[]): PierRow[] {
  const pierOf = new Map(cat.map((r) => [r.id, r.pier || ''] as const));
  const by = new Map<string, PierRow>(PIERS.map((p) => [p.id, { ...p, boats: 0, cap: 0, booked: 0, free: 0, pct: 0 }]));
  for (const r of a.routes) {
    if (r.state === 'closed') continue;
    const row = by.get(pierOf.get(r.route_id) || '');
    if (!row) continue;                     // legacy: a pier it does not list is not drawn
    row.cap += num(r.capacity); row.booked += num(r.booked_pax);
  }
  for (const b of outBoats(a)) { const row = by.get(pierOf.get(b.route_id!) || ''); if (row) row.boats++; }
  return [...by.values()].filter((p) => p.boats > 0 || p.cap > 0)
    .map((p) => ({ ...p, free: p.cap - p.booked, pct: p.cap > 0 ? Math.round(p.booked / p.cap * 100) : 0 }));
}

export interface BoatRow { id: string; name: string; badge: string; color: string; pier: string; route: string; cap: number; booked: number; free: number; pct: number; tone: string }
/** "เรือที่ออกวันนี้": each boat out, its seats and the heads the server put on it, fullest first. */
export function boatRows(a: DashAnswer, cat: readonly CatRoute[]): BoatRow[] {
  const byId = new Map(cat.map((r) => [r.id, r] as const));
  const routeName = new Map(a.routes.map((r) => [r.route_id, r.name] as const));
  return outBoats(a).map((b) => {
    const r = byId.get(b.route_id!), cap = num(b.capacity), booked = num(b.booked_pax);
    const pct = cap > 0 ? Math.round(booked / cap * 100) : 0;
    return {
      id: b.boat_id, name: b.name, badge: b.name.slice(0, 2).toUpperCase(), color: r?.color || '#7d7a74',
      pier: PIER_SHORT[r?.pier || ''] || '', route: routeName.get(b.route_id!) || r?.name || b.route_id!,
      cap, booked, free: cap - booked, pct, tone: pct >= 95 ? '#A32D2D' : pct >= 70 ? '#B4560A' : '#0C6B47',
    };
  }).sort((x, y) => y.pct - x.pct);
}

/** legacy _dashMoneyShort */
export function moneyShort(v: number): string {
  v = num(v);
  if (v >= 1e6) return '฿' + (v / 1e6).toFixed(v >= 1e8 ? 0 : 1) + 'M';
  if (v >= 1e4) return '฿' + Math.round(v / 1e3) + 'K';
  return '฿' + Math.round(v).toLocaleString();
}

/** YYYY-MM-DD moved by n days (calendar arithmetic, no time zone) */
export function shiftDay(ds: string, n: number): string {
  const d = new Date(ds + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

const WD_L = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MO_L = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];
/** the header's date parts (legacy _dvHead) */
export function dateParts(ds: string): { day: number; weekday: string; month: string; monthIdx: number } {
  const d = new Date(ds + 'T00:00:00Z');
  return { day: d.getUTCDate(), weekday: WD_L[d.getUTCDay()], month: MO_L[d.getUTCMonth()] + ' ' + d.getUTCFullYear(), monthIdx: d.getUTCMonth() };
}
