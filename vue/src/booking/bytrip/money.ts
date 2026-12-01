/* §vue7d · By trip · a booking row's money cells (legacy bookingV2RenderTab2's Pay / Total / Add-on cells) from the server's answers only:
     the Pay chip        legacy bookingV2PayChip as ops/94 (§opsMoneyW6) and ops/83 (§opsPayChip) feed it: the staff trip's FREE chip from the
                         booking's internal_free, the Daily PFM steps from GET /v1/pfm?date= (status, past_cutoff: hold / approved / paid / alert /
                         awaiting / no_invoice), the invoice's state from the booking's own invoice, Love Kingdom's paid chip from payment_paid_status
     the COT chip        legacy bookingV2CotChip (§opsCot: structured only): cash_on_tour_amount / _currency
     the cash reschedule legacy reschCashChip: the last reschedule's collect 'separate' and charge_amount
     the upgrade chip    legacy bkUpgPayChip(bk, date, 'fl') / bkUpgNote: the trip's operations.upgrade and the booking's upgrades[].collected
     paid / balance      legacy bookingV2PaidSplit / bookingV2PaidLine: the invoice's paid / balance (a shared invoice: its total is not the
                         booking's owed), a Love Kingdom order's payment_paid over its lines, a proforma booking's owed
     extras · upgrades · fees  legacy's add-on cell chips: GET /v1/tour-sales?date= (SB_EXTRAS), upgrades[], fee_items[]
   Nothing here decides money: every figure is a field the server answered; what is left is legacy's choice of label and colour.
   Pure functions: unit-tested in money.test.ts. */
import type { ByTripNames, PfmRow, SrvBooking, SrvTrip, TourSale } from './types';
import { t as tr } from '../../core/i18n';

export interface PayChipVM { text: string; bg: string; fg: string; bd: string; title: string; click: boolean; lk?: boolean }
export interface PaidVM { paid: number; bal: number; multi?: number; invNo?: string; order?: number }
export interface MoneyVM {
  chips: PayChipVM[];
  cot: string;
  resch: { text: string; title: string } | null;
  upg: { text: string; bg: string; title: string } | null;
  paid: PaidVM | null;
}
export interface ChipVM { text: string; bg: string; fg: string; title: string; kind: 'extra' | 'upgrade' | 'fee'; got?: boolean; short?: string; tail?: string }

const RELEASED = ['cancelled', 'cancelled_weather', 'rejected'];
const n = (v: unknown): number => +(v as number) || 0;
/** legacy acctBookingTotal = the server's owed (total + fee items) */
export const owedOf = (b: SrvBooking): number => (b.owed != null ? n(b.owed) : n(b.total) + (b.fee_items || []).reduce((s, f) => s + n(f.amount), 0));
/** legacy acctBookingInvoice through ops/83's stand-in: the booking's live invoice (a void one is none) */
const invOf = (b: SrvBooking) => (b.invoice && b.invoice.id && b.invoice.status !== 'void' ? b.invoice : null);

/** legacy bookingV2PayLabel */
export function payLabel(m: string | null | undefined): string {
  if (!m) return '—';
  return ({ credit: 'Invoice', invoice: 'Invoice', prepaid: 'PFM', proforma: 'Proforma', bt: 'Bank transfer', cot: 'COT' } as Record<string, string>)[m] || m;
}
const PM: Record<string, [string | null, string, string, string]> = {
  hold: ['On hold', '#FCEBEB', '#A32D2D', '#E6C9C3'], approved: ['Extended', '#E1F5EE', '#0F6E56', '#9FE1CB'], paid: ['Paid', '#E1F5EE', '#0F6E56', '#9FE1CB'],
  alert: [null, '#FCEBEB', '#A32D2D', '#E6C9C3'], awaiting: ['Awaiting', '#FBF0DD', '#7A4A00', '#EAD7A8'], no_invoice: ['Pro Forma', '#FBF0DD', '#7A4A00', '#EAD7A8'],
};
const isStaffTrip = (b: SrvBooking): boolean => b.purpose === 'staff_welfare' || b.purpose === 'staff_inspection' || !!b.staff_id;

/** legacy bookingV2PayChip (ops/94 wrap first, then legacy's own reading): the chip(s) of the Pay column */
export function payChips(b: SrvBooking, payType: string | null | undefined, pfm: PfmRow | null): PayChipVM[] {
  const inv = invOf(b);
  const manage = tr('จัดการการชำระเงิน');
  const chip = (c: string[], text: string, title: string): PayChipVM => ({ text, bg: c[0], fg: c[1], bd: c[2], title, click: true });
  // a staff trip that collects nothing: the server's internal_free (ops/94); the label is the trip's own purpose
  if (isStaffTrip(b) && b.internal_free && !inv) {
    const insp = b.staff_purpose === 'inspection' || b.purpose === 'staff_inspection';
    return [chip(insp ? ['#EEE9FB', '#6c5ce7', '#D9CFFA'] : ['#FCE9B5', '#7A5A12', '#EAD7A8'], insp ? 'Inspection · FREE' : 'FOC · Welfare', 'Staff trip · no charge')];
  }
  // a proforma agent's booking: the Daily PFM status the server gives it (GET /v1/pfm row, kind proforma)
  const pfmTip = tr('สถานะ PFM · จัดการที่หน้า Daily PFM (Extend/Hold) หรือคลิกเพื่อออก/รับเงิน');
  if (payType === 'proforma') {
    const pm = pfm && pfm.kind === 'proforma' && pfm.status ? PM[pfm.status] : null;
    if (pm) return [chip(pm.slice(1) as string[], pm[0] === null ? '⚠ ' + tr('เลย cutoff') : pm[0], pfmTip)];
    // GAP: no PFM row from the server (not in its scope): legacy then reads the 18:00 cutoff in the browser (pfmCutoff); not done here
    const bal = inv ? n(inv.balance) : owedOf(b);
    const pm2 = (bal <= 0 && inv) ? ['Paid', '#E1F5EE', '#0F6E56', '#9FE1CB'] : inv ? ['Awaiting', '#FBF0DD', '#7A4A00', '#EAD7A8'] : ['Pro Forma', '#FBF0DD', '#7A4A00', '#EAD7A8'];
    return [chip(pm2.slice(1), pm2[0], pfmTip)];
  }
  if (inv) {
    const m = ({ issued: ['Awaiting', '#FBF0DD', '#7A4A00'], partial: ['Partial', '#E6F1FB', '#185FA5'], paid: ['Paid', '#E1F5EE', '#0F6E56'], void: ['Void', '#F1EFE8', '#5F5E5A'] } as Record<string, string[]>)[String(inv.status || '')] || ['—', '#F1EFE8', '#5F5E5A'];
    return [chip([m[1], m[2], 'var(--border)'], m[0], manage)];
  }
  // the billing term: a Love Kingdom booking's own method (paymentSnapshot.method), else the agent's term
  const lk = b.agent_id === 'a_b2c';
  const pt = (lk ? b.payment_method : '') || payType || b.payment_method || '';
  const c = ({ invoice: ['#E6F1FB', '#185FA5', '#BBD7F0'], credit: ['#E6F1FB', '#185FA5', '#BBD7F0'], proforma: ['#FBF0DD', '#7A4A00', '#EAD7A8'], prepaid: ['#FBF0DD', '#7A4A00', '#EAD7A8'], cot: ['#E0F7FA', '#00838F', '#9FE3EC'], bt: ['#F1EFE8', '#5F5E5A', '#E0DDD4'] } as Record<string, string[]>)[pt] || ['#fff', '#5F5E5A', 'var(--border)'];
  const term = chip(c, payLabel(pt), manage);
  if (lk) {
    const ps = String(b.payment_paid_status || '');
    const sm = ({ paid: ['Paid', '#E1F5EE', '#0F6E56', '#9FE1CB'], deposit: ['Deposit', '#E6F1FB', '#185FA5', '#BBD7F0'], unpaid: ['Unpaid', '#FCEBEB', '#A32D2D', '#E6C9C3'] } as Record<string, string[]>)[ps];
    if (sm) {
      const amt = n(b.payment_paid);
      const tip = `B2C received ${amt ? 'THB ' + amt.toLocaleString() : 'THB 0'} of the order total (payments + credits). Billing term is ${term.text}.`;
      const pc: PayChipVM = { text: sm[0], bg: sm[1], fg: sm[2], bd: sm[3], title: tip, click: ps === 'paid', lk: true };
      return ps === 'paid' ? [pc] : [term, pc];
    }
  }
  return [term];
}

/** legacy bookingV2CotChip (structured cash on tour only, §opsCot) · '' = none */
export function cotLabel(b: SrvBooking): string {
  const amt = n(b.cash_on_tour_amount);
  if (!(amt > 0)) return '';
  const cur = b.cash_on_tour_currency || 'THB';
  return 'COT ' + ((cur === 'THB' || cur === '฿') ? '฿' : cur + ' ') + Number(amt).toLocaleString();
}

/** legacy reschCashChip: the last move's fee collected as cash, apart from the invoice */
export function reschCash(b: SrvBooking): MoneyVM['resch'] {
  const L = b.reschedules || [], r = L[L.length - 1];
  if (!r || r.collect !== 'separate' || !(n(r.charge_amount) > 0)) return null;
  const amt = Math.round(n(r.charge_amount));
  return { text: '💵 เลื่อน · เก็บสด ฿' + amt.toLocaleString(), title: 'ค่าเลื่อนวัน ' + (r.from_date || '') + ' → ' + (r.to_date || '') + ' · เก็บเงินสด ฿' + amt.toLocaleString() + (r.reason ? ' · ' + r.reason : '') };
}

/** legacy bkUpgActive over ops/40's trip.upg: the upgrade in force on a trip of that day */
export function upgOf(b: SrvBooking, date: string): { t: SrvTrip; u: NonNullable<NonNullable<SrvTrip['operations']>['upgrade']> } | null {
  for (const t of b.trips || []) {
    const u = t.operations?.upgrade;
    if (!u || !u.from_route_id || !u.to_route_id) continue;
    if (t.route_id !== u.to_route_id || t.service_date !== (u.to_date || t.service_date)) continue;
    if (date && t.service_date !== date) continue;
    return { t, u };
  }
  return null;
}
/** legacy bkUpgNote: the upgrade's line (the chip's title) */
export function upgNote(b: SrvBooking, date: string, routeName: (id: string) => string): string {
  const x = upgOf(b, date); if (!x) return '';
  const u = x.u, ch = n(u.charge);
  return (u.kind === 'promise' ? '★ ' : '') + '⤴ Upgrade ' + tr('จาก') + ' ' + routeName(u.from_route_id || '') + (u.reason ? ' · ' + u.reason : '') + (ch > 0 ? ' · +฿' + ch.toLocaleString() : '');
}
/** legacy bkUpgPayChip(b, date, 'fl'): the floating chip under the Pay cell */
export function upgChip(b: SrvBooking, date: string, routeName: (id: string) => string): MoneyVM['upg'] {
  const x = upgOf(b, date); if (!x) return null;
  const amt = n(x.u.charge);
  const it = x.u.upgrade_id ? (b.upgrades || []).find((y) => y.id === x.u.upgrade_id) : null;
  const got = !!(it && it.collected);
  const lbl = !amt ? 'Free Upgrade' : (got ? tr('เก็บแล้ว') : tr('ต้องเก็บ')) + ' ฿' + amt.toLocaleString();
  return { text: '⤴ ' + lbl, bg: !amt ? '#0F6E56' : (got ? '#0C6B47' : '#B45309'), title: upgNote(b, date, routeName) };
}

/** legacy bookingV2PaidSplit: what was paid and what is left, or null when legacy draws no line */
export function paidSplit(b: SrvBooking, payType: string | null | undefined, lines: SrvBooking[]): PaidVM | null {
  const inv = invOf(b);
  if (inv) {
    const paid = Math.max(0, n(inv.paid)), bal = n(inv.balance);
    // ops/83: an invoice whose total is not this booking's covers others too (legacy's two booking ids)
    const tot = owedOf(b), shared = tot > 0 && Math.abs(n(inv.total) - tot) > 1;
    if (!shared) return { paid, bal };
    if (bal <= 0) return { paid: tot, bal: 0 };
    if (paid <= 0) return { paid: 0, bal: tot };
    return { paid, bal, multi: 2, invNo: inv.number || '' };
  }
  if (b.agent_id === 'a_b2c') {
    // the order's lines are b2c_<ref>_<n>; the order's paid rides on the lowest line only (GAP: legacy reads every line it holds, here the day's)
    const id = String(b.external_id || b.id), m = /^(.*)_(\d+)$/.exec(id); if (!m) return null;
    const key = (x: SrvBooking) => /^(.*)_(\d+)$/.exec(String(x.external_id || x.id));
    const L = lines.filter((x) => { const k = key(x); return !!k && k[1] === m[1]; });
    if (!L.some((x) => x.id === b.id)) L.push(b);
    const first = L.reduce((lo, x) => (+key(x)![2] < +key(lo)![2] ? x : lo), L[0]);
    if (first.id !== b.id) return null;
    const live = L.filter((x) => !RELEASED.includes(x.status));
    const tot = live.reduce((s, x) => s + owedOf(x), 0); if (tot <= 0) return null;
    const paid = L.reduce((s, x) => s + n(x.payment_paid), 0);
    return { paid, bal: Math.max(0, tot - paid), order: live.length > 1 ? live.length : 0 };
  }
  if (payType === 'proforma') { const tot = owedOf(b); if (tot > 0) return { paid: 0, bal: tot }; }
  return null;
}

/** the Pay and Total cells of a row */
export function moneyOf(b: SrvBooking, date: string, names: ByTripNames, pfm: PfmRow | null, lines: SrvBooking[], routeName: (id: string) => string): MoneyVM {
  const payType = b.agent_id ? names.agents[b.agent_id]?.payType : null;
  return { chips: payChips(b, payType, pfm), cot: cotLabel(b), resch: reschCash(b), upg: upgChip(b, date, routeName), paid: paidSplit(b, payType, lines) };
}

const PM_TH: Record<string, string> = { cash: 'เงินสด', transfer: 'โอนเงิน', card: 'บัตรเครดิต', cot: 'เก็บวันเดินทาง', pier: 'หน้าท่า' };
/** legacy bkxExPayLabel (the chip's title) */
function salePay(s: TourSale): string {
  const parts = s.method === 'split' && Array.isArray(s.split) && s.split.length > 1 ? s.split : null;
  if (!parts) { const m = s.method === 'split' && s.split && s.split[0] ? s.split[0].method : (s.method || 'cash'); return PM_TH[m] || m || 'เงินสด'; }
  return parts.map((p) => (PM_TH[p.method] || p.method) + ' ฿' + n(p.amount).toLocaleString()).join(' + ');
}
/** the add-on cell's chips after legacy's add-on badges: on-tour sales (bkxExGot: cash on tour not collected and not covered by the pier =
    not got), upgrade sales, fee items */
export function moneyChips(b: SrvBooking, sales: TourSale[]): ChipVM[] {
  const out: ChipVM[] = [];
  sales.filter((s) => s.booking_id === b.id).forEach((s) => {
    const qty = n(s.qty) || 1, tot = n(s.total);
    const got = !(s.method === 'cot' && s.settle !== 'done') || !!s.covered_by_pier;
    out.push({ kind: 'extra', got, short: String(s.service || 'Extra'), tail: (qty > 1 ? ' ×' + qty : '') + ' +฿' + tot.toLocaleString() + (got ? '' : ' ⏳'),
      text: String(s.service || 'Extra') + (qty > 1 ? ' ×' + qty : '') + ' +฿' + tot.toLocaleString() + (got ? '' : ' ⏳'),
      bg: got ? '#E1F5EE' : '#FDF3E3', fg: got ? '#0F6E56' : '#8A5300',
      title: String(s.service || 'Extra') + (qty > 1 ? ' ×' + qty : '') + ' +฿' + tot.toLocaleString() + ' · กดเพื่อแก้ไข/ลบ · ' + (got ? 'ขายหน้างาน ' + salePay(s) : 'ขายล่วงหน้า · เก็บเงินวันเดินทาง · ยังไม่ได้เก็บ') });
  });
  (b.upgrades || []).forEach((u) => {
    const lbl = String(u.label || 'Upgrade'), sell = n(u.sell_price);
    out.push({ kind: 'upgrade', short: lbl, tail: ' ฿' + sell.toLocaleString() + (u.collected ? '' : ' ⚠'), text: '⬆ ' + lbl + ' ฿' + sell.toLocaleString() + (u.collected ? '' : ' ⚠'), bg: '#EEEDFE', fg: '#534AB7',
      title: 'อัพเกรด: ' + lbl + ' · ขาย ฿' + sell.toLocaleString() + ' · บริษัท ฿' + n(u.to_company).toLocaleString() + ' · คอม ฿' + n(u.commission).toLocaleString() + (u.collected ? ' · เก็บแล้ว' : ' · รอเก็บ') + ' · กดแก้ไข' });
  });
  (b.fee_items || []).forEach((f) => {
    const amt = Math.round(n(f.amount)); if (!amt) return;
    out.push({ kind: 'fee', text: '↻ +฿' + amt.toLocaleString(), bg: '#FAEEDA', fg: '#854F0B', title: (f.label || (f.type === 'reschedule' ? 'Reschedule fee' : 'Fee')) + ' · บน invoice' });
  });
  return out;
}
