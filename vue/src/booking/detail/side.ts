/* The detail's right column below "Use this voucher" (legacy bkVcStaffCard, bkVcActivityCard): the staff-only facts and price
   lines, and the activity timeline. Display only: every amount is a stored server field (trips[].subtotal, add_ons[].amount,
   adjustments, fee_items, price_foc_discount) and the total is the server's `owed`; the history lines are the server's
   (GET /v1/bookings/{id}/history). */
import type { DetailBooking, DetailNames } from './types';
import { focOf, vcDate, vcTime } from './voucher';

const MUT = '#6B7693';
const thb = (n: number | null | undefined) => '฿' + new Intl.NumberFormat('en-US').format(Math.round(+(n ?? 0) || 0));
const paxOf = (p: Record<string, number> | undefined, k: string) => (p?.[k] || 0) + (p?.[k + '_fr'] || 0) + (p?.[k + '_th'] || 0);
const s = (v: unknown) => String(v ?? '').trim();
const SYS = /(^|[._\s-])(service|sync|system|bot)$/i;

/** legacy bkB2CActor: on a B2C booking, a sync login's name reads as the person who submitted it, marked "(B2C)" */
export function b2cActor(b: DetailBooking, by: string | null | undefined): string {
  const who = s(by);
  const key = b.external_id || b.id;
  const isB2C = /^b2c_/i.test(key) || b.agent_id === 'a_b2c' || (b as { is_b2c_legacy?: boolean }).is_b2c_legacy === true;
  const sub = s(b.created_by);
  return isB2C && SYS.test(who) && sub && !SYS.test(sub) ? sub + ' (B2C)' : who;
}

/** legacy bookingV2PayLabel */
export function payLabel(m: string | null | undefined): string {
  if (!m) return '—';
  return ({ credit: 'Invoice', invoice: 'Invoice', prepaid: 'PFM', proforma: 'Proforma', bt: 'Bank transfer', cot: 'COT' } as Record<string, string>)[m] || m;
}

export interface StaffRow { label: string; value: string; sub: string; color: string }
export interface PriceRow { label: string; sub: string; value: string; color: string; big?: boolean }
export interface StaffCard { rows: StaffRow[]; price: PriceRow[]; pax: string }

export function staffOf(b: DetailBooking, n: DetailNames): StaffCard {
  const NAVY = '#0B1E5B';
  const rows: StaffRow[] = [];
  const row = (label: string, value: string, sub = '', color = NAVY) => { if (s(value)) rows.push({ label, value, sub, color }); };
  const ag = b.agent_id ? n.agentInfo?.get(b.agent_id) : undefined;
  const rt = b.rate_type_ref ? n.rate?.get(b.rate_type_ref) : undefined;
  const bkDate = b.booking_date || b.created_at || '';
  const first = (b.trips ?? []).map((t) => t.service_date || '').filter(Boolean).sort()[0];
  let lead = '';
  if (bkDate && first) {
    const dd = Math.round((new Date(first + 'T00:00').getTime() - new Date(String(bkDate).slice(0, 10) + 'T00:00').getTime()) / 86400000);
    if (!isNaN(dd)) lead = dd + ' day' + (dd === 1 ? '' : 's') + ' ahead';
  }
  let mk = (b.market && n.market?.get(b.market)) || '';
  if (mk && b.market_sub) mk += ' / ' + b.market_sub;

  let payV = '', paySub = '';
  if (b.agent_id !== 'a_b2c') {
    payV = s(b.payment_method) + (+(b.payment_net_days ?? 0) ? ' · Net ' + +(b.payment_net_days ?? 0) + ' days' : '');
    paySub = b.payment_source ? 'From: ' + b.payment_source + (b.payment_contract_version ? ' · ' + b.payment_contract_version : '') : '';
  } else {
    /* legacy reads the paid status only when the order carried its money (fromServer: payment_paid / balance / deposit) */
    const carried = b.payment_paid != null || b.payment_balance != null || b.payment_deposit != null;
    const pst = carried ? s(b.payment_paid_status) : '';
    payV = pst === 'paid' ? 'prepaid' : (pst ? 'deposit' : s(b.payment_method));
    const term = b.payment_method ? payLabel(b.payment_method) : '';
    const paid = Number(b.payment_paid) || 0, bal = Number(b.payment_balance) || 0;
    const mon = pst === 'paid' ? 'paid in full'
      : (paid || bal) ? [paid ? 'THB ' + paid.toLocaleString() + ' received' : null, bal ? 'balance THB ' + bal.toLocaleString() : null].filter(Boolean).join(' · ') + ' · order-level'
      : (pst === 'unpaid' ? 'not yet paid' : '');
    paySub = [term, mon].filter(Boolean).join(' · ') + (term || mon ? ' · ' : '') + 'From: B2C sync';
  }
  let cotV = '', cotSub = '';
  if (b.cash_on_tour_amount != null || b.cash_on_tour_handling || b.cash_on_tour_note) {
    cotV = (b.cash_on_tour_currency || 'THB') + ' ' + (+(b.cash_on_tour_amount ?? 0) || 0).toLocaleString();
    cotSub = (b.cash_on_tour_handling === 'deduct' ? 'หักจาก invoice' : 'แยกต่างหาก') + (b.cash_on_tour_note ? ' · ' + b.cash_on_tour_note : '');
  }

  row('Agent', ag?.name || '—', ag?.code || '');
  row('Rate type', rt ? rt.code || '' : '', rt ? rt.name || '' : '');
  row('Voucher ref', s(b.voucher_ref));
  row('Booked', vcDate(bkDate), [lead, mk].filter(Boolean).join(' · '));
  row('Submitted by', s(b.created_by));
  row('Confirmed by', b2cActor(b, b.confirmed_by), '', '#0F6E56');
  row('Payment', payV, paySub);
  row('Cash on tour', cotV, cotSub, '#7A4300');

  const price: PriceRow[] = [];
  const m = (label: string, value: string, sub = '', color = NAVY, big = false) => price.push({ label, value, sub, color, big });
  let items = 0;
  for (const t of b.trips ?? []) {
    const sub = +(t.subtotal ?? 0) || 0;
    items += sub; m(n.route.get(t.route_id)?.name || t.route_id || '—', thb(sub), vcDate(t.service_date));
  }
  for (const a of b.add_ons ?? []) {
    const q = Math.max(1, Math.round(Number(a.qty) || 1)), amt = Math.round(Number(a.amount) || 0);
    const unit = q > 1 && amt > 0 && amt % q === 0 ? amt / q : null;
    items += amt; m(a.label || a.type || '—', thb(amt), unit !== null ? q + ' × ' + thb(unit) : 'Add-on');
  }
  if (+(b.price_foc_discount ?? 0)) m('FOC · given free', thb(-(+(b.price_foc_discount ?? 0))), 'value forgone · not in total', '#A05A1A');
  const base = (+(b.price_seat ?? 0) || 0) + (+(b.price_addon ?? 0) || 0);
  for (const a of b.adjustments ?? []) {
    const v = Number(a.value) || 0; if (v <= 0) continue;
    const amt = a.mode === 'percent' ? Math.round(base * v / 100) : Math.round(v);
    const sub = [(a.label || '') + (a.mode === 'percent' ? ' (' + v + '%)' : ''), a.note || ''].filter((x) => x.trim()).join(' · ');
    if (a.kind === 'extra') { items += amt; m('Extra charge', '+' + thb(amt), sub, '#A05A1A'); }
    else if (a.kind === 'discount') { items -= amt; m('Discount', '−' + thb(amt), sub, '#A32D2D'); }
  }
  for (const f of b.fee_items ?? []) {
    const amt = Math.round(+(f.amount ?? 0) || 0); if (!amt) continue;
    items += amt; m(f.label || (f.type === 'reschedule' ? 'Reschedule fee' : 'Fee'), '+' + thb(amt), '', '#A05A1A');
  }
  const total = typeof b.owed === 'number' ? b.owed : (+(b.total ?? 0) || 0);
  const gap = Math.round(total) - Math.round(items);
  if (gap !== 0) m('Not itemised', (gap > 0 ? '+' : '-') + thb(Math.abs(gap)), 'total minus the lines above', '#8A5B00');
  m('Total', thb(total), '', NAVY, true);

  const trips = b.trips ?? [];
  const sum = (k: string) => trips.reduce((x, t) => x + paxOf(t.pax, k), 0);
  const ad = sum('ad'), chd = sum('chd'), inf = sum('inf'), foc = sum('foc');
  const pax = (ad + chd + inf + foc) + ' pax · ' + `${ad}A · ${chd}C · ${inf}I` + (foc ? ` · ${foc} FOC` : '');
  return { rows, price, pax };
}

/* ── activity ── */
export interface HistoryLine { at?: string | null; by?: string | null; kind?: string | null; tag?: string | null; text?: string | null }
export interface ActivityEvent { at: string; title: string; detail: string; by: string; color: string; when: string }

/** legacy bookingV2HistTagColor (the dot is the chip's text colour) */
const TAG: Record<string, string> = {
  Created: '#185FA5', Edited: '#5B289A', Confirmed: '#0F6E56', Invoice: '#7A4A00', Payment: '#0F6E56', Reschedule: '#185FA5', Cancel: '#A32D2D',
  Refund: '#A32D2D', Credit: '#854F0B', Notify: '#7A4A00', Weather: '#A32D2D', FOC: '#854F0B', Extra: '#0F6E56', B2C: '#C2410C', Seen: '#5F5E5A', Van: '#0F6E56',
};

/** the timeline, newest first · `history` null = not read yet: the booking's own Created line (made_at), as legacy shows before its read */
export function activityOf(b: DetailBooking, history: HistoryLine[] | null): ActivityEvent[] {
  const hist: HistoryLine[] = history ?? (b.made_at ? [{ at: b.made_at, kind: 'created', tag: 'Created', by: '', text: '' }] : []);
  const has = (tag: string) => hist.some((h) => h && h.tag === tag);
  const ev: { at: string; title: string; detail: string; by: string; color: string }[] = [];
  for (const h of hist) {
    if (!h) continue;
    const by = h.by && h.by !== '—' ? b2cActor(b, h.by) : '';
    ev.push({ at: h.at || '', title: h.tag || 'Update', detail: h.text || '', by, color: TAG[h.tag || ''] || '#5F5E5A' });
  }
  const created = b.created_at || b.booked_at || '';
  if (!has('Created') && created) ev.push({ at: created, title: 'Created', detail: '', by: s(b.created_by), color: '#2E9C78' });
  const foc = focOf(b);
  if (foc && foc.requestedAt && !has('FOC')) ev.push({ at: foc.requestedAt, title: 'FOC requested', detail: (foc.count || 0) + ' pax', by: foc.requestedBy, color: '#D9952B' });
  if (foc && foc.decidedAt && !has('FOC')) ev.push({ at: foc.decidedAt, title: 'FOC ' + (foc.status || ''), detail: '', by: foc.decidedBy, color: foc.status === 'approved' ? '#2E9C78' : '#C6403F' });
  const cx = b.cancellation;
  if (b.status === 'cancelled' && !has('Cancel') && cx?.at) ev.push({ at: cx.at, title: 'Cancelled', detail: '', by: cx.by || '', color: '#C6403F' });
  const ts = (x: { at: string }) => { const v = Date.parse(x.at); return isNaN(v) ? 0 : v; };
  return ev.map((e, i) => ({ e, i })).sort((a, z) => (ts(z.e) - ts(a.e)) || (z.i - a.i))
    .map(({ e }) => ({ ...e, when: (() => { const d = vcDate(e.at); const t = vcTime(e.at); return d ? d + (t ? ' ' + t : '') : ''; })() }));
}

export { MUT };
