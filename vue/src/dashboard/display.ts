/* Presentation helpers from the Vue By-trip implementation. Kept independent
   here so shipping Dashboard does not pull in the unshipped Booking migration. */
export interface RouteInfo {
  id: string; name: string; kind?: string | null; pier?: string | null; family_id?: string | null; color?: string | null;
  sort?: number | null; times?: string[] | null;
  days?: { date?: string; service_date?: string; open: boolean; source?: string }[] | Record<string, { open: boolean; source?: string }>;
}
export interface FamilyInfo { id: string; name: string; color?: string | null; sort?: number }
export interface AvailRow {
  route_id: string; service_date: string; booked_pax: number; locked_pax: number; available_seats: number | null;
  unlimited?: boolean; deployed_capacity?: number;
  deployments?: { boat_id: string; capacity: number; chartered: boolean }[];
}
export interface ByTripRoute {
  route_id: string; route_name?: string; family_id?: string | null; pier?: string | null; departs?: string | null;
  bookings: number; pax: { ad: number; chd: number; inf: number; foc: number; total: number };
  seat_pax?: number; charter_pax?: number;
}
export interface Catalogue { routes: RouteInfo[]; families: FamilyInfo[] }
type Pax4 = { ad: number; chd: number; inf: number; foc: number };
export function paxOf(pax: Record<string, number> | null | undefined): Pax4 {
  const o: Pax4 = { ad: 0, chd: 0, inf: 0, foc: 0 };
  for (const [k, v] of Object.entries(pax || {})) {
    const c = k.replace(/_(fr|th)$/, '') as keyof Pax4;
    if (['ad', 'chd', 'inf', 'foc'].includes(c)) o[c] += +v || 0;
  }
  return o;
}
export const paxSum = (p: Pax4): number => p.ad + p.chd + p.inf + p.foc;
export function routeOpen(c: Catalogue, id: string, date: string): boolean {
  const days = c.routes.find(r => r.id === id)?.days;
  const d = Array.isArray(days) ? days.find(x => (x.date ?? x.service_date) === date) : days?.[date];
  return d ? !!d.open : true;
}
function routeOrd(c: Catalogue, id: string): [number, number, number] {
  const i = c.routes.findIndex(r => r.id === id);
  if (i < 0) return [99, 1e9, 1e9];
  const r = c.routes[i];
  const p = ['tublamu', 'panwa', 'ranong', 'other'].indexOf(r.kind === 'land' ? 'other' : (r.pier || 'other'));
  return [p < 0 ? 4 : p, r.sort == null ? 1e9 : (Number(r.sort) || 0), i];
}
export function routeOrdCmp(c: Catalogue, a: string, b: string): number {
  const x = routeOrd(c, a), y = routeOrd(c, b);
  return (x[0] - y[0]) || (x[1] - y[1]) || (x[2] - y[2]);
}
export function subName(c: Catalogue, _srv: null, id: string): string {
  const r = c.routes.find(r => r.id === id);
  const rn = r?.name || id;
  const fm = c.families.find(f => f.id === r?.family_id)?.name || '';
  return String(rn).replace(fm, '').replace(/^[\s·-]*by[\s·-]*/i, '').replace(/^[\s·-]+/, '').trim() || rn;
}
export function seatsOf(av: AvailRow | undefined) {
  if (!av) return { has: false, booked: 0, sold: 0, cap: 0, free: 0, locked: 0 };
  const deps = av.deployments;
  const noBoat = Array.isArray(deps) ? !deps.length : !(+(av.deployed_capacity || 0) > 0);
  if (av.unlimited || noBoat) return { has: false, booked: av.unlimited ? (+av.booked_pax || 0) : 0, sold: +av.booked_pax || 0, cap: 0, free: 0, locked: av.unlimited ? (+av.locked_pax || 0) : 0 };
  const cap = Array.isArray(deps) ? deps.filter(d => !d.chartered).reduce((s, d) => s + (+d.capacity || 0), 0) : (+(av.deployed_capacity || 0));
  return { has: true, booked: +av.booked_pax || 0, sold: +av.booked_pax || 0, cap, free: Math.max(0, +(av.available_seats ?? 0) || 0), locked: +av.locked_pax || 0 };
}
export function agentInk(hex: string): string {
  const m = String(hex || '').replace('#', ''); if (m.length < 6) return '#fff';
  const lum = (r: number, g: number, b: number): number => {
    const f = (x: number): number => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const ratio = (a: number, b: number): number => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  const L = lum(parseInt(m.slice(0, 2), 16), parseInt(m.slice(2, 4), 16), parseInt(m.slice(4, 6), 16));
  return ratio(L, lum(255, 255, 255)) >= ratio(L, lum(0x2c, 0x2c, 0x2a)) ? '#fff' : '#2c2c2a';
}
