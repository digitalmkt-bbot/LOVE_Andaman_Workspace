/* How the All-bookings screen writes things (legacy bookingV2Norm / FmtDate / Dow / RelTime / FmtClock / DayLabel / StatusLabel /
   ActKindLabel / ActIcon / MonthLabel / FmtTHB / DisplayCode, copied so the two tabs read the same). Display only: every figure
   and flag comes from the server row. Dates are the browser's local time, as legacy's. */
import type { ListRow, ListTrip } from './types';

export const CXL = ['cancelled', 'cancelled_weather', 'rejected'];

export function localYMD(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
const parse = (d: string) => new Date(d.length <= 10 ? d + 'T00:00' : d);

export function fmtDate(d: string | null | undefined): string {
  if (!d) return '—';
  const dt = parse(String(d));
  if (isNaN(+dt)) return '—';
  return dt.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }).replace('.', '');
}
export function dow(d: string | null | undefined): string {
  if (!d) return '';
  const dt = parse(String(d));
  return isNaN(+dt) ? '' : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][dt.getDay()];
}
export function fmtClock(iso: string | null | undefined): string {
  const d = new Date(String(iso ?? ''));
  return isNaN(+d) ? '' : `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}
export function relTime(iso: string | null | undefined, now = Date.now()): string {
  if (!iso) return '';
  const t = new Date(iso).getTime(); if (isNaN(t)) return '';
  const m = Math.round((now - t) / 60000);
  if (m < 1) return 'เมื่อกี้'; if (m < 60) return m + ' นาทีที่แล้ว';
  const h = Math.round(m / 60); if (h < 24) return h + ' ชม. ที่แล้ว';
  const d = Math.round(h / 24); if (d === 1) return 'เมื่อวาน'; if (d < 30) return d + ' วันก่อน';
  return fmtDate(iso);
}
export function localDayKey(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  return isNaN(+d) ? String(iso).slice(0, 10) : localYMD(d);
}
/** a day group's label: [main text, italic tail] (legacy bookingV2DayLabel) */
export function dayLabel(k: string, relative: boolean): [string, string] | null {
  if (!k) return null;
  const today = localYMD(new Date()), yest = localYMD(new Date(Date.now() - 86400000));
  const rel = relative && (k === today || k === yest);
  const base = relative && k === today ? 'วันนี้' : relative && k === yest ? 'เมื่อวาน' : fmtDate(k);
  return [base, '· ' + dow(k) + (rel ? ' ' + fmtDate(k) : '')];
}
export const fmtTHB = (n: number | null | undefined) => new Intl.NumberFormat('en-US').format(Math.round(n || 0));
export function statusLabel(st: string): string {
  return ({ quote: 'Quote', pending_foc: 'Pending FOC', confirmed: 'Confirmed', completed: 'Completed', rejected: 'Rejected', cancelled: 'Cancelled' } as Record<string, string>)[st] || st;
}
export function actKindLabel(k: string | undefined): string {
  return ({ create: 'สร้างใบจอง', edit: 'แก้ไข', cancel: 'ยกเลิก', foc: 'FOC', notify: 'แจ้งเอเยนต์', weather: 'สภาพอากาศ', reschedule: 'เลื่อนวัน', extra: 'บริการเสริม', note: 'บันทึก' } as Record<string, string>)[k || ''] || (k || '');
}
export function actIcon(k: string | undefined): string {
  return ({ create: '+', edit: '✎', cancel: '✕', foc: '★', notify: '✉', weather: '☁', reschedule: '↻', extra: '◆' } as Record<string, string>)[k || ''] || '•';
}
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export function monthLabel(k: string, short = false): string {
  if (k === 'all') return 'All time';
  const p = String(k || '').split('-');
  const name = MONTHS[(+p[1] || 1) - 1] || p[1] || '';
  return short ? `${name.slice(0, 3)} ${String(p[0] || '').slice(2)}` : `${name} ${p[0] || ''}`;
}
export function monthShift(k: string, by: number): string {
  const [y, m] = k.split('-').map(Number);
  const d = new Date(y, m - 1 + by, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

/* pax of a trip by kind: the mixed (ad_fr / ad_th) and plain (ad) shapes (legacy bookingV2PaxTot) */
const paxOf = (p: Record<string, number> | undefined, k: string) => (p?.[k] || 0) + (p?.[k + '_fr'] || 0) + (p?.[k + '_th'] || 0);

export interface RowView {
  /** the id legacy keys the booking by (its detail page) */
  key: string;
  code: string;
  isB2C: boolean;
  agentName: string;
  agentSub: string;
  tripSummary: string;
  travelDate: string;
  paxTotal: number;
  paxBreak: string;
  focCount: number;
  total: number;
  createdAt: string;
}

export interface Names { agent: Map<string, string>; rate: Map<string, string>; route: Map<string, string> }

/** one server row as the list shows it (legacy bookingV2Norm on the converted booking) */
export function rowView(r: ListRow, n: Names): RowView {
  const key = r.external_id || r.id;
  const isB2C = key.startsWith('b2c_');
  const trips: ListTrip[] = r.trips ?? [];
  const sum = (k: string) => trips.reduce((s, t) => s + paxOf(t.pax, k), 0);
  const ad = sum('ad'), chd = sum('chd'), inf = sum('inf'), foc = sum('foc');
  const routeName = (id: string) => n.route.get(id) ?? '';
  const agentName = r.agent_id ? (n.agent.get(r.agent_id) || (isB2C ? 'B2C' : r.agent_id)) : (isB2C ? 'B2C' : (r.b2c_channel ? 'Direct' : '—'));
  const agentSub = r.rate_type_ref ? (n.rate.get(r.rate_type_ref) || r.rate_type_ref) : ((isB2C || r.b2c_channel) ? 'B2C · Direct' : '—');
  const tripSummary = trips.length === 1
    ? (routeName(trips[0].route_id) || trips[0].route_id)
    : `${trips.length} trips · ${trips.map((t) => routeName(t.route_id).split(' ')[0]).filter(Boolean).join(' + ')}`;
  return {
    key, isB2C,
    code: isB2C ? (r.display_code || r.voucher_ref || key) : key,
    agentName, agentSub, tripSummary,
    travelDate: trips[0]?.service_date || r.created_at || '',
    paxTotal: ad + chd + inf + foc,
    paxBreak: `${ad}A · ${chd}C · ${inf}I` + (foc ? ` · ${foc} FOC` : ''),
    focCount: foc,
    total: +(r.total ?? 0) || 0,
    createdAt: r.created_at || '',
  };
}
