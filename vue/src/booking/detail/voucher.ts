/* The booking sheet ("BOOKING CONFIRMATION", agent copy / guest copy) as legacy bkVcDoc prints it, read from the server's booking
   (GET /v1/bookings/{id}). Display only: the money is the server's (owed, price_*), the add-on services are the server's
   (trips[].addon_flags is not needed: the sheet prints the add-on lines and the private transfer), the pickup text is the server's.
   What legacy reads from a stored field is read from the same field here; nothing is worked out that the server does not store. */
import type { DetailBooking, DetailNames, DetailTrip } from './types';
import { statusLabel } from '../list/format';

const PIER: Record<string, string> = { tublamu: 'Tub Lamu', panwa: 'Visit Panwa', ranong: 'Ranong' };
const MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const DOW = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const NT = (z: unknown) => z === 'NoTransfer' || z === 'NT';

export const money = (n: number | null | undefined) => '฿' + Math.round(+(n ?? 0) || 0).toLocaleString('en-US');
const paxOf = (p: Record<string, number> | undefined, k: string) => (p?.[k] || 0) + (p?.[k + '_fr'] || 0) + (p?.[k + '_th'] || 0);
const s = (v: unknown) => String(v ?? '').trim();

/** "05 DEC 2026" (legacy bkVcDate) */
export function vcDate(v: string | null | undefined): string {
  if (!v) return '';
  const d = new Date(String(v).length > 10 ? v : v + 'T12:00:00');
  if (isNaN(d.getTime())) return String(v);
  return String(d.getDate()).padStart(2, '0') + ' ' + MON[d.getMonth()] + ' ' + d.getFullYear();
}
/** "09:15" for a timestamp, '' for a bare date (legacy bkVcTime) */
export function vcTime(v: string | null | undefined): string {
  if (!v || String(v).length <= 10) return '';
  const d = new Date(v);
  return isNaN(d.getTime()) ? '' : String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
}
/** the three pickup fields as legacy's text (00-ops-pickup.js pickupText) */
export function pickupText(start?: string | null, end?: string | null, atPier?: boolean | null): string {
  if (atPier && end) return 'Before ' + end + ' at pier';
  if (start && end) return start + '-' + end;
  return start || '';
}
/** a trip's pickup as printed: the final one ops set, else the booked one (legacy bkOpsRead().pickupTimeFinal || t.pickupTime) */
export function tripPickup(t: DetailTrip): string {
  const o = t.operations || {};
  const fin = o.pickup_final_text || pickupText(o.pickup_time_final, o.pickup_time_final_end, o.pickup_final_at_pier);
  return s(fin || t.pickup_text || pickupText(t.pickup_time, t.pickup_time_end, t.pickup_at_pier));
}
/** a private van booked for this trip (add-on "transfer-<route>-<zone>-<vehicle>", legacy bookingV2TripPrivateVan) */
export function privateVan(b: DetailBooking, t: DetailTrip): boolean {
  const pre = 'transfer-' + t.route_id + '-';
  return (b.add_ons ?? []).some((a) => typeof a?.type === 'string' && a.type.startsWith(pre));
}

export interface VcTrip {
  key: string;
  routeName: string;
  color: string;
  kinds: string[];
  upgrade: string;
  date: string;
  dow: string;
  pier: string;
  departs: string;
  vehicle: { name: string; qty: string } | null;
  pax: { ad: number; chd: number; inf: number; foc: number; total: number };
  self: boolean;
  /** self-arrive: the be-at-pier time; else the pickup time */
  time: string;
  /** a self-arrive trip with no time on the booking: the pickup-area table is asked for this route/area/date */
  askTime: { route_id: string; area_id: string; date: string } | null;
}

export interface Voucher {
  guest: boolean;
  code: string;
  vref: string;
  status: string;
  statusTone: 'bad' | 'wait' | '';
  when: string;
  whenTime: string;
  by: string;
  isB2C: boolean;
  agentName: string;
  lead: string;
  leadBits: string[];
  langs: string[];
  paxAll: number;
  hotel: string;
  room: string;
  zoneTxt: string;
  dropName: string;
  dropDiff: boolean;
  trips: VcTrip[];
  alt: { qty: number; place: string; drop: string }[];
  services: string[];
  cot: string;
  guests: { name: string; tag: string; type: string; nat: string }[];
  requests: { label: string; text: string; pre?: boolean }[];
  billing: { rows: { label: string; amount: string; tone: '' | 'extra' | 'disc' }[]; total: string; pill: string } | null;
}

/** legacy bkUpgNote: the route upgrade in force on this trip */
function upgradeNote(t: DetailTrip, n: DetailNames, tr: (th: string) => string): string {
  const u = t.operations?.upgrade;
  if (!u || !u.from_route_id || !u.to_route_id) return '';
  if (t.route_id !== u.to_route_id || (t.service_date || '') !== (u.to_date || t.service_date || '')) return '';
  const from = n.route.get(u.from_route_id)?.name || u.from_route_id;
  return (u.kind === 'promise' ? '★ ' : '') + '⤴ Upgrade ' + tr('จาก') + ' ' + from
    + (u.reason ? ' · ' + u.reason : '') + (+(u.charge ?? 0) > 0 ? ' · +฿' + Number(u.charge).toLocaleString() : '');
}

export function voucherOf(b: DetailBooking, n: DetailNames, mode: 'agent' | 'guest', pierTimes: Record<string, string> = {}, tr: (th: string) => string = (x) => x): Voucher {
  const guest = mode === 'guest';
  const trips = b.trips ?? [];
  const key = b.external_id || b.id;
  const st = s(b.status);
  const isB2C = b.agent_id === 'a_b2c';
  const agentName = (b.agent_id && n.agent.get(b.agent_id)) || (isB2C ? 'Direct booking' : 'Walk-in / Direct');
  const code = key.startsWith('b2c_') ? (b.display_code || key) : key;
  const vref = s(b.voucher_ref);
  let by = s(b.confirmed_by || b.created_by); if (by === 'b2c_sync') by = '';
  const when = b.confirmed_at || b.booking_date || b.created_at || '';

  let paxAll = 0;
  for (const t of trips) { const x = paxOf(t.pax, 'ad') + paxOf(t.pax, 'chd') + paxOf(t.pax, 'inf') + paxOf(t.pax, 'foc'); if (x > paxAll) paxAll = x; }
  const langs: string[] = [];
  if (b.guide_english) langs.push('English'); if (b.guide_russian) langs.push('Russian'); if (b.guide_chinese) langs.push('Chinese');
  if (s(b.guide_other_lang)) langs.push(s(b.guide_other_lang));
  const leadBits = [b.lead_phone, b.lead_email, b.lead_nationality, paxAll ? paxAll + ' guest' + (paxAll === 1 ? '' : 's') : ''].map(s).filter(Boolean);

  const hotel = s(b.hotel_name);
  const room = s(b.room_number);
  const zoneTxt = [b.pickup_area || '', b.pickup_zone || ''].filter(Boolean).join(' · ');
  const selfArr = /NoTransfer/i.test(String(b.pickup_zone || ''));
  const dropName = s(b.dropoff_hotel_name) || (b.dropoff_same === false ? s(b.dropoff_area) : '');
  const dropDiff = !!dropName && dropName !== hotel;
  const area = b.pickup_area_id ? n.area.get(b.pickup_area_id) : undefined;

  const vcTrips: VcTrip[] = trips.map((t, i) => {
    const r = n.route.get(t.route_id);
    const ad = paxOf(t.pax, 'ad'), chd = paxOf(t.pax, 'chd'), inf = paxOf(t.pax, 'inf'), foc = paxOf(t.pax, 'foc');
    const d = new Date((t.service_date || '') + 'T12:00:00');
    const tm = tripPickup(t);
    const veh = r?.ext_id === 'TR-OTHER' ? String(b.notes || '').split('\n')[0].match(/^(.+?)\s*[×x]\s*(\d+)/i) : null;
    const self = !privateVan(b, t) && (NT(t.zone) || NT(area?.zone) || !!b.pickup_self || (selfArr && !hotel));
    let askTime: VcTrip['askTime'] = null;
    let time = tm;
    if (self && !time) {
      const aid = NT(area?.zone) ? b.pickup_area_id! : ({ panwa: 'nt-panwa-pier', tublamu: 'nt-tublamu-pier' } as Record<string, string>)[r?.pier || ''];
      if (aid && t.service_date) {
        askTime = { route_id: t.route_id, area_id: aid, date: t.service_date };
        time = s(pierTimes[t.route_id + '|' + aid + '|' + t.service_date]);
      }
    }
    return {
      key: t.id || String(i),
      routeName: r?.name || t.route_id || '—',
      color: r?.color || '#00B4E0',
      kinds: [t.booking_mode === 'charter' ? 'Charter' : ''].filter(Boolean),
      upgrade: upgradeNote(t, n, tr),
      date: vcDate(t.service_date) || '—',
      dow: isNaN(d.getTime()) ? '' : DOW[d.getDay()],
      pier: PIER[r?.pier || ''] || '',
      departs: (r?.times ?? [])[0] || '',
      vehicle: veh ? { name: veh[1].trim(), qty: veh[2] } : null,
      pax: { ad, chd, inf, foc, total: ad + chd + inf + foc },
      self,
      time: self ? time.replace(/\s*at\s+(the\s+)?pier\s*$/i, '') || '' : tm,
      askTime,
    };
  });

  const alt = (b.alt_pickups ?? []).map((a) => {
    const ar = a.area_id ? n.area.get(a.area_id) : undefined;
    const dr = a.drop_area_id ? n.area.get(a.drop_area_id) : undefined;
    const hasDrop = a.drop_same === false && (s(a.drop_place) || a.drop_area_id);
    const qty = Math.max(1, (+(a.ad ?? 0) || 0) + (+(a.chd ?? 0) || 0) + (+(a.inf ?? 0) || 0) + (+(a.foc ?? 0) || 0));
    return { qty, place: s(a.place) || ar?.name || '—', drop: hasDrop ? (s(a.drop_place) || dr?.name || '') : '' };
  });

  /* the Add-ons line is the server's (addon_summary: legacy's longtail join / charter, private transfer, then the other add-on labels) */
  const services = (b.addon_summary ?? []).map(String).filter(Boolean);
  const cotAmt = +(b.cash_on_tour_amount ?? 0) > 0 ? +(b.cash_on_tour_amount ?? 0) : 0;
  const cot = cotAmt ? ((b.cash_on_tour_currency && b.cash_on_tour_currency !== 'THB') ? b.cash_on_tour_currency + ' ' : '฿') + Math.round(cotAmt).toLocaleString('en-US') : '';

  const TY: Record<string, string> = { AD: 'Adult', CHD: 'Child', INF: 'Infant', FOC: 'FOC' };
  const guests: Voucher['guests'] = [];
  if (s(b.lead_pax)) guests.push({ name: String(b.lead_pax), tag: '(lead)', type: '', nat: b.lead_nationality || '' });
  for (const p of b.passengers ?? []) if (p && s(p.name)) guests.push({ name: String(p.name), tag: '', type: TY[String(p.type || '').toUpperCase()] || p.type || '', nat: p.nationality || '' });

  const requests: Voucher['requests'] = [];
  const diet: string[] = [];
  if (b.special_meals_veg) diet.push(b.special_meals_veg + ' vegetarian'); if (b.special_meals_vegan) diet.push(b.special_meals_vegan + ' vegan'); if (b.special_meals_halal) diet.push(b.special_meals_halal + ' halal');
  if (diet.length) requests.push({ label: 'Diet:', text: diet.join(' · ') });
  const allergy = [...(b.allergy_list ?? []).filter((a) => a && a.name).map((a) => a.name + (+(a.qty ?? 0) > 1 ? ' ×' + Math.floor(+(a.qty ?? 0)) : '')), s(b.special_meals_allergies)].filter(Boolean).join(' · ');
  if (allergy) requests.push({ label: 'Allergy:', text: allergy });
  if (s(b.notes)) requests.push({ label: 'Note:', text: s(b.notes), pre: true });

  let billing: Voucher['billing'] = null;
  if (!guest) {
    const rows: NonNullable<Voucher['billing']>['rows'] = [];
    let sum = 0;
    const add = (label: string, v: number, tone: '' | 'extra' | 'disc' = '') => { rows.push({ label, amount: (tone === 'extra' ? '+' : tone === 'disc' ? '−' : '') + money(Math.abs(v)), tone }); sum += v; };
    const seat = +(b.price_seat ?? 0) || 0, addOn = +(b.price_addon ?? 0) || 0;
    if (seat) add('Seat rates', seat); if (addOn) add('Add-ons', addOn);
    for (const a of b.adjustments ?? []) {
      const v = Number(a.value) || 0; if (v <= 0) continue;
      const amt = a.mode === 'percent' ? Math.round((seat + addOn) * v / 100) : Math.round(v);
      if (a.kind === 'extra') add('Extra charge' + (a.label ? ' · ' + a.label : ''), amt, 'extra');
      else if (a.kind === 'discount') add('Discount' + (a.label ? ' · ' + a.label : ''), -amt, 'disc');
    }
    for (const f of b.fee_items ?? []) { const amt = Math.round(+(f.amount ?? 0) || 0); if (amt) add(f.label || (f.type === 'reschedule' ? 'Reschedule fee' : 'Fee'), amt, 'extra'); }
    const total = typeof b.owed === 'number' ? b.owed : (+(b.total ?? 0) || 0);
    let pill = '';
    if (isB2C) { const pst = s(b.payment_paid_status); pill = pst === 'paid' ? 'PREPAID' : (pst ? 'DEPOSIT' : String(b.payment_method || '').toUpperCase()); }
    else pill = String(b.payment_method || '').toUpperCase() + (+(b.payment_net_days ?? 0) ? ' · NET ' + +(b.payment_net_days ?? 0) : '');
    billing = { rows: rows.length && Math.round(sum) === Math.round(total) ? rows : [], total: money(total), pill };
  }

  return {
    guest, code, vref,
    status: statusLabel(st) || '—',
    statusTone: /cancel|reject/.test(st) ? 'bad' : /pending|quote/.test(st) ? 'wait' : '',
    when: vcDate(when) || '—', whenTime: vcTime(when), by,
    isB2C, agentName, lead: s(b.lead_pax), leadBits, langs, paxAll,
    hotel, room, zoneTxt, dropName, dropDiff,
    trips: vcTrips, alt, services, cot, guests, requests, billing,
  };
}

/* the FOC and cancellation cards above the sheet (legacy bookingV2RenderBookingDetail) */
export interface FocCard { status: string; count: number; reason: string; requestedBy: string; requestedAt: string; decidedBy: string; decidedAt: string; rejectReason: string }
export function focOf(b: DetailBooking): FocCard | null {
  const list = (b.approvals ?? []).filter((a) => a && a.kind === 'foc');
  let a = [...list].reverse().find((x) => x.status === 'pending') || list[list.length - 1];
  if (!a && b.status === 'pending_foc') {
    let c = 0; for (const t of b.trips ?? []) for (const k of Object.keys(t.pax ?? {})) if (/^foc/.test(k)) c += +(t.pax![k]) || 0;
    a = { kind: 'foc', status: 'pending', foc_count: c, requested_at: b.created_at ?? '', requested_by: '' };
  }
  if (!a) return null;
  return { status: a.status, count: +(a.foc_count ?? 0) || 0, reason: s(b.foc_reason), requestedBy: a.requested_by || '', requestedAt: a.requested_at || '',
    decidedBy: a.decided_by || '', decidedAt: a.decided_at || '', rejectReason: a.status === 'rejected' ? (a.note || '') : '' };
}
export function focCount(b: DetailBooking): number {
  let c = 0; for (const t of b.trips ?? []) c += paxOf(t.pax, 'foc'); return c;
}
/** legacy bookingV2FmtDateTime */
export function fmtDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso.length > 10 ? iso : iso + 'T00:00'); if (isNaN(+d)) return iso;
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) + ' · ' + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}
