/* §vue5c · The Cancellations tab and §cxWhy (bookings cancelled without a reason). Display only: every figure is the server's.
   - The report is GET /v1/reports/cancellations?all=true&land= (operation-backend reports-b2.ts, cancellation-report.ts): legacy's
     tab counts every booking, all time (K2), so there is no period control, as in legacy (ops/73-ops-cancel-report.js).
   - The list is GET /v1/bookings/cancelled-without-reason (cancelled-no-reason.ts: legacy cxwList, 60 days, pier scope, order).
   - The swap notice on the detail (legacy bkSwBanner) is read from the day's deployments (GET /operations/deployments): the
     mid-trip swap record the Boat Operation screen wrote (`mid_trip_swap.moved` / `.stay`, booking id → guests). */

/* ── GET /v1/reports/cancellations ── */
export type CancelGroup = 'customer' | 'operator' | 'other';
export interface CancelReport {
  from: string | null; to: string | null; all_time?: boolean;
  empty: boolean;
  bookings_in_period: number;
  cancellations: number; partial_cancels: number; cancel_rate_pct: number;
  no_shows: number; no_show_rate_pct: number;
  pax_cancelled: number; pax_full: number; pax_partial: number;
  fees: number;
  by_reason: { code: string; label: string; group: CancelGroup | string; count: number; pax: number; fee: number }[];
  fault: { customer: number; operator: number; other: number; total: number; customer_pct: number; operator_pct: number; other_pct: number };
  by_month: { month: string; count: number }[];
  by_agent: { agent_id: string | null; name: string; count: number }[];
}

/** legacy fmt: ฿ and a rounded whole number */
export const baht = (n: number | null | undefined) => '฿' + Math.round(+(n ?? 0) || 0).toLocaleString('en-US');
/** legacy grpColor */
export const groupColor = (g: string) => (g === 'operator' ? '#185FA5' : g === 'other' ? '#8a8a82' : '#A32D2D');

export interface ReportView {
  kpis: { label: string; value: string; sub: string; color: string }[];
  reasons: { code: string; label: string; group: string; color: string; width: number; figures: string }[];
  fault: CancelReport['fault'];
  agents: { name: string; count: number }[];
  months: { month: string; count: number; width: number }[];
}
/** The cards legacy draws from the same answer (ops/73-ops-cancel-report.js): the four KPIs, the reasons (most first, bar
    against the biggest), the fault split, the top 8 agents, the months (bar against the biggest). */
export function reportView(j: CancelReport): ReportView {
  const kpis = [
    { label: 'Cancellations', value: String(j.cancellations), sub: j.cancel_rate_pct + '% of ' + j.bookings_in_period + (j.partial_cancels ? ' · +' + j.partial_cancels + ' partial' : ''), color: '#A32D2D' },
    { label: 'Pax cancelled', value: String(j.pax_cancelled), sub: j.pax_partial ? j.pax_full + ' full · ' + j.pax_partial + ' partial' : 'seats released', color: '#1B2A55' },
    { label: 'No-show rate', value: j.no_show_rate_pct + '%', sub: j.no_shows + ' no-show', color: '#A05A1A' },
    { label: 'Fees collected', value: baht(j.fees), sub: 'cancellation charges', color: '#0F6E56' },
  ];
  const rows = (j.by_reason ?? []).slice().sort((a, b) => b.count - a.count);
  const maxC = Math.max(1, ...rows.map((r) => r.count));
  const reasons = rows.map((r) => {
    const g = r.group || 'other';
    return { code: r.code, label: r.label || r.code || '—', group: g, color: groupColor(g), width: Math.round(r.count / maxC * 100),
      figures: r.count + ' · ' + r.pax + ' pax · ' + baht(r.fee) };
  });
  const agents = (j.by_agent ?? []).slice(0, 8).map((a) => ({ name: !a.agent_id || a.agent_id === 'B2C' ? 'B2C / Walk-in' : (a.name || a.agent_id), count: a.count }));
  const maxM = Math.max(1, ...(j.by_month ?? []).map((m) => m.count));
  const months = (j.by_month ?? []).map((m) => ({ month: m.month, count: m.count, width: Math.round(m.count / maxM * 100) }));
  return { kpis, reasons, fault: j.fault, agents, months };
}

/* ── §cxWhy · GET /v1/bookings/cancelled-without-reason ── */
export interface CxwBooking {
  id: string; external_id: string | null; version: number; code: string | null; voucher_ref: string | null; lead_pax: string | null;
  agent_id: string | null; b2c: boolean; last_date: string; route_id: string | null; route_name: string | null; route_ids?: string[];
  pax: number; cancelled_at: string | null;
}
export interface CxwList { as_of?: string; from?: string; days?: number; count: number; pax: number; b2c_count: number; bookings: CxwBooking[] }

/** one row of the "ระบุเหตุผลการยกเลิก" dialog (legacy cxwRender) */
export interface CxwRow { serverId: string; version: number | null; key: string; ref: string; lead: string; b2c: boolean; lastDate: string; route: string; pax: number; when: string }

export const cxwRowOf = (b: CxwBooking): CxwRow => ({
  serverId: b.id, version: b.version ?? null, key: b.external_id || b.id,
  ref: b.voucher_ref || b.code || b.external_id || b.id, lead: b.lead_pax || '—', b2c: !!b.b2c,
  lastDate: b.last_date || '', route: b.route_name || b.route_id || '—', pax: +b.pax || 0, when: String(b.cancelled_at || '').slice(0, 10),
});

/** the red bar's words (legacy cxwBanner) · null when nothing is listed */
export function cxwBanner(l: CxwList | null): { title: string; sub: string } | null {
  if (!l || !l.bookings.length) return null;
  const n = l.bookings.length, px = l.bookings.reduce((s, b) => s + (+b.pax || 0), 0), nb = l.bookings.filter((b) => b.b2c).length;
  return { title: n + ' ใบ (' + px + ' คน) ถูกยกเลิกแต่ยังไม่ระบุเหตุผล', sub: (nb ? nb + ' ใบยกเลิกจาก B2C · ' : '') + 'ต้องระบุให้ครบ รายงานยกเลิกจึงจะอ่านได้' };
}

/** the detail booking fields the card reads */
export interface CxwDetail {
  id: string; external_id?: string | null; version?: number; code?: string; voucher_ref?: string | null; lead_pax?: string | null; status: string;
  trips?: { route_id: string; service_date?: string | null; pax?: Record<string, number> }[];
  cancellation?: { category?: string | null; at?: string | null } | null;
}
/** legacy cxwNeed: cancelled (not for weather, not rejected) with no reason category */
export const cxwNeed = (b: Pick<CxwDetail, 'status' | 'cancellation'> | null | undefined) => !!b && b.status === 'cancelled' && !b.cancellation?.category;
/** legacy cxwIsB2C on the open booking: its key is a b2c_ one */
export const cxwIsB2cKey = (b: Pick<CxwDetail, 'id' | 'external_id'>) => /^b2c_/.test(String(b.external_id || b.id || ''));
/** the dialog row of the open booking (legacy cxwOpen(id) → cxwRender over that booking): the server's list row when it has
    one, else drawn from the booking (last trip date, first trip's programme, every guest, the cancellation's time) */
export function cxwRowOfDetail(b: CxwDetail, listed: CxwBooking | undefined, routeName: (id: string) => string): CxwRow {
  if (listed) return cxwRowOf(listed);
  const trips = b.trips ?? [];
  const last = trips.reduce((d, t) => (t.service_date && t.service_date > d ? t.service_date : d), '');
  const pax = trips.reduce((s, t) => s + Object.values(t.pax || {}).reduce((x, n) => x + (+n || 0), 0), 0);
  return { serverId: b.id, version: b.version ?? null, key: b.external_id || b.id, ref: b.voucher_ref || b.code || b.external_id || b.id,
    lead: b.lead_pax || '—', b2c: cxwIsB2cKey(b), lastDate: last, route: trips[0] ? routeName(trips[0].route_id) || trips[0].route_id : '—',
    pax, when: String(b.cancellation?.at || '').slice(0, 10) };
}
/** legacy cxwSave's checks, then the body POST /cancel-reason takes */
export function reasonProblem(category: string, note: string): string {
  if (!category) return 'Please choose a cancellation reason.';
  if (category === 'other' && !note.trim()) return 'Please add a note for "Other".';
  return '';
}
export const reasonBody = (category: string, note: string): { category: string; note?: string } => (note.trim() ? { category, note: note.trim() } : { category });

/* ── legacy bkSwBanner · GET /operations/deployments ── */
export interface SwapRecord { to?: string; moved?: Record<string, number>; stay?: Record<string, number>; cause?: string | null; t1?: string | null; t2?: string | null; note?: string | null }
export interface DeploymentRow { boat_id: string; service_date: string; mid_trip_swap?: SwapRecord | null }
export interface SwapNotice { date: string; from: string; text: string }
/** one line per trip day of the booking that a mid-trip swap record names it on (legacy bkSwFind + bkSwBanner's words) */
export function swapNotices(dates: string[], rows: DeploymentRow[], keys: string[], boat: (id: string) => string): SwapNotice[] {
  const out: SwapNotice[] = [];
  for (const d of [...new Set(dates.filter(Boolean))].sort()) {
    for (const r of rows) {
      const ev = r.service_date === d ? r.mid_trip_swap : null;
      if (!ev) continue;
      const of = (m?: Record<string, number>) => { for (const k of keys) { const n = +((m || {})[k] ?? 0) || 0; if (n) return n; } return 0; };
      const mv = of(ev.moved), st = of(ev.stay);
      if (!mv && !st) continue;
      let w: number | null = null;
      if (ev.t1 && ev.t2) { const a = ev.t1.split(':').map(Number), b = ev.t2.split(':').map(Number); const m = (b[0] * 60 + b[1]) - (a[0] * 60 + a[1]); if (m >= 0) w = m; }
      const from = boat(r.boat_id);
      out.push({ date: d, from: r.boat_id,
        text: from + ' เสียกลางทาง' + (ev.cause ? ' (' + ev.cause + ')' : '') + ' · ' + (mv ? 'ลูกค้ากลับด้วย ' + boat(String(ev.to || '')) + ' ' + mv + ' คน' : 'ลูกค้าอยู่กับ ' + from)
          + (w != null ? ' · รอเรือ ' + w + ' นาที' : '') + (ev.note ? ' · ' + ev.note : '') });
      break;
    }
  }
  return out;
}
