/* §vueD4 · the Dashboard's two "Live bookings" cards, B2C and B2B (legacy _dashLiveFeedHtml, 04-data-core.js, as ops mode draws it:
   ops/73 §opsDashDetail replaces the header's figures with the server's summary). Every figure and flag is the server's:
     GET /v1/bookings/recent?created_from=D-29&created_to=D&source=all&limit=200&view=lite   the newest page (legacy bookingV2OpsEnsureDashboard)
     GET /v1/bookings/recent?created_from=X&created_to=X&source=b2c|b2b&view=lite             the picked day's, every page: its rows and its summary
   A row's money is the server's `owed` (legacy acctBookingTotal in ops mode: ops/81), B2C is `is_b2c_legacy` (ops/66 laIsB2C), company-free
   is `internal_free`. What is left here is legacy's layout: the newest 12 of the side by when the booking was made, and its two lines. */
import { paxOf, paxSum } from './display';

export interface LiteTrip { route_id: string; service_date: string; pax_total?: number; pax?: Record<string, number> }
export interface LiteBooking {
  id: string; external_id?: string | null; code?: string | null; voucher_ref?: string | null; status?: string; agent_id?: string | null;
  created_at?: string | null; made_at?: string | null; booked_at?: string | null; booking_date?: string | null;
  is_b2c_legacy?: boolean; internal_free?: boolean; owed?: number; total?: number; trips?: LiteTrip[];
}
export interface FeedSummary { bookings: number; pax: number; value: number; average: number; agents: number; internal_free: number }
export interface FeedPage { bookings?: LiteBooking[]; next_cursor?: string | null; summary?: FeedSummary }
export type Side = 'b2c' | 'b2b';
export interface AgentInfo { name?: string; code?: string | null; color?: string | null }
export interface RouteName { id: string; name?: string; color?: string | null; family_id?: string | null }

const CXL = ['cancelled', 'rejected', 'cancelled_weather'];
const num = (v: unknown): number => (Number.isFinite(+(v as number)) ? +(v as number) : 0);

/** legacy _dashBkTs: the history's Created line (made_at), else createdAt (created_at, else booked_at), else the booking date at noon */
export function bkTs(b: LiteBooking): number {
  const iso = b.made_at || b.created_at || b.booked_at || (b.booking_date ? b.booking_date + 'T12:00:00' : '');
  const t = iso ? Date.parse(iso) : 0;
  return isNaN(t) ? 0 : t;
}
/** legacy _dashBkDay as ops/80 runs it: the Bangkok day of bkTs (the server's created_from / created_to are Bangkok days too) */
export function bkDay(b: LiteBooking): string {
  const t = bkTs(b);
  if (t) return new Date(t + 7 * 3600 * 1000).toISOString().slice(0, 10);
  return String(b.booking_date || b.created_at || '').slice(0, 10);
}
/** legacy _dashAgo */
export function ago(ts: number, now: number): string {
  if (!ts) return '';
  const s = Math.floor(Math.max(0, now - ts) / 1000);
  if (s < 60) return s + 's';
  const m = Math.floor(s / 60); if (m < 60) return m + 'm';
  const h = Math.floor(m / 60); if (h < 24) return h + 'h';
  return Math.floor(h / 24) + 'd';
}
/** legacy _dvInk: the colour darkened until it reads on white */
export function dvInk(hex: string | null | undefined): string {
  let m = String(hex || '').replace('#', '');
  if (m.length === 3) m = m[0] + m[0] + m[1] + m[1] + m[2] + m[2];
  if (m.length < 6) return '#2c2c2a';
  let r = parseInt(m.slice(0, 2), 16), g = parseInt(m.slice(2, 4), 16), b = parseInt(m.slice(4, 6), 16);
  for (let i = 0; i < 8 && (0.299 * r + 0.587 * g + 0.114 * b) > 146; i++) { r = r * 0.86 | 0; g = g * 0.86 | 0; b = b * 0.86 | 0; }
  const h = (v: number): string => ('0' + Math.max(0, Math.min(255, v)).toString(16)).slice(-2);
  return '#' + h(r) + h(g) + h(b);
}
/** legacy _mShort (the header's money) */
export function mShort(v: number): string {
  v = +v || 0;
  return v >= 1000000 ? '฿' + (v / 1000000).toFixed(1) + 'M' : v >= 1000 ? '฿' + Math.round(v / 1000) + 'k' : '฿' + Math.round(v);
}
/** legacy _dashDateShort: "Dec 3" */
export function dateShort(ds: string): string {
  const d = new Date(ds + 'T00:00:00Z');
  return isNaN(+d) ? ds || '' : d.toLocaleDateString('en-GB', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}
/** legacy bookingV2PaxAllTot: every head of the trip (ad + chd + inf + foc, both residencies), else the server's pax_total */
export const paxOfTrip = (t: LiteTrip): number => (t.pax ? paxSum(paxOf(t.pax)) : num(t.pax_total));
const vcOf = (b: LiteBooking): string => String(b.voucher_ref || b.code || b.external_id || b.id || '');
const isSide = (b: LiteBooking, side: Side): boolean => (side === 'b2c' ? !!b.is_b2c_legacy : !b.is_b2c_legacy);

export interface FeedRow {
  id: string; cx: boolean; route: string; routeInk: string; date: string; more: number; pax: number;
  /** Match legacy's logo rule: synced b2c_ identity, not every manually keyed B2C booking. */
  loveAndaman: boolean;
  vc: string; vcFull: string; money: string; isNew: boolean; ago: string;
  /** when it was keyed (ms) and its programme's own colour, for the deck look (§dashDeck) */
  ts: number; routeCol: string;
  /** the chip on the left: the agent (its own colour, else a neutral one) or the B2C chip */
  mark: { text: string; bg: string; ink: string; title: string | null };
}

/** legacy _dashLiveFeedHtml's rows: the side's newest 12 by bkTs (rejected left out, cancelled shown struck), from every booking read */
export function feedRows(all: LiteBooking[], side: Side, agents: Record<string, AgentInfo>, routes: RouteName[], families: { id: string; name: string }[],
  inkOn: (hex: string) => string, now: number): FeedRow[] {
  const seen = new Set<string>(), list: { b: LiteBooking; ts: number }[] = [];
  for (const b of all) {
    if (!b || seen.has(b.id)) continue;
    seen.add(b.id);
    if (b.status === 'rejected' || !isSide(b, side)) continue;
    list.push({ b, ts: bkTs(b) });
  }
  list.sort((x, y) => y.ts - x.ts);
  return list.slice(0, 12).map(({ b, ts }) => {
    const a = b.agent_id ? agents[b.agent_id] : undefined;
    const nm = a ? (a.name || a.code || 'Agent') : 'B2C / Walk-in';
    const t0 = (b.trips || [])[0];
    const r = t0 ? routes.find((x) => x.id === t0.route_id) : undefined;
    const fam = r?.family_id ? families.find((f) => f.id === r.family_id) : undefined;
    const rn = r?.name || fam?.name || '—';
    const pax = (b.trips || []).reduce((s, t) => s + paxOfTrip(t), 0);
    const vcFull = vcOf(b);
    const mark = side === 'b2c'
      ? { text: nm || 'B2C', bg: '#FDE6EE', ink: '#8C2D52', title: null }
      : { text: nm || '—', bg: a?.color || '#F2EFEA', ink: a?.color ? inkOn(a.color) : '#5f5c56', title: nm || '' };
    return {
      id: b.id, loveAndaman: side === 'b2c' && /^b2c_/.test(b.external_id || b.id), cx: CXL.includes(b.status || ''), route: rn, routeInk: dvInk(r?.color || '#7d7a74'),
      date: t0 ? dateShort(t0.service_date) : '', more: Math.max(0, (b.trips || []).length - 1), pax,
      vc: vcFull.length > 18 ? vcFull.slice(0, 17) + '…' : vcFull, vcFull,
      money: '฿' + Math.round(num(b.owed)).toLocaleString(), isNew: ts > 0 && now - ts < 600000, ago: ago(ts, now), mark, ts, routeCol: r?.color || '',
    };
  });
}

export interface FeedHead { n: number; pax: number; money: string; free: number; last: string; countTitle: string; moneyTitle: string }

/** the header: the server's summary for the picked day (ops/73); the two titles list the bookings behind it as legacy's do (§liveAudit) */
export function feedHead(s: FeedSummary | null | undefined, day: LiteBooking[], side: Side, date: string, tr: (x: string) => string): FeedHead {
  let sum = 0; const lines: string[] = [];
  for (const b of day) {
    if (CXL.includes(b.status || '') || !isSide(b, side) || bkDay(b) !== date || b.internal_free) continue;
    const v = num(b.owed); sum += v;
    lines.push(String(b.voucher_ref || b.code || b.external_id || b.id || '?') + ' ' + Math.round(v).toLocaleString());
  }
  const countTitle = tr('นับตามเวลาที่ใบเข้าระบบ') + ' · ' + (lines.length ? lines.join(' · ') + ' ' + tr('บาท') : tr('ยังไม่มีใบเข้ามา'));
  const moneyTitle = Math.round(sum).toLocaleString() + ' ' + tr('บาท') + (lines.length ? ' = ' + lines.join(' + ') : '');
  return {
    n: num(s?.bookings), pax: num(s?.pax), money: mShort(num(s?.value)), free: num(s?.internal_free),
    last: side === 'b2c' ? mShort(num(s?.average)) : String(num(s?.agents)), countTitle, moneyTitle,
  };
}
