/* §vue7i · a closed trip's results on By trip (legacy §tripCxl / §tcxDlg / §tcxPartner, 08-app.js, as ops/27-ops-weather.js runs them):
     the trip's banner     legacy tcxByTripBanner (ops/27): the reason, the note, the closure's snapshot, "To resolve n / total" from its counts,
                           "Move all n…" (the bulk dialog) and "Resolve by booking" (the follow-up panel)
     Choose result…        legacy tcxDlgOpen → tcxDlgRender → tcxDlgApply (ops/27's wrappers): Move program / Reschedule / Refund / Credit /
                           Cancel / → Partner for one notified booking; the bulk dialog (tcxDlgBulk) chooses Move program or Send to partner
     the panel             legacy bookingV2WeatherPanel → renderPanel: Notify agent, the result select + Resolve, Email / Resend a partner
   What each sends (ops/27, word for word):
     move one        POST /v1/bookings/{id}/move-program {trip_id, to_route_id, to_date} with If-Match (bookingWrite); 409 not_enough_seats →
                     legacy's "…\nMove anyway?" → again with move_anyway: true                                       refused: 'Move refused · nothing changed'
     move all        POST /v1/weather-closures/{id}/move-program {to_route_id, to_date}, the same question → move_anyway (no If-Match)
     reschedule      POST /v1/bookings/{id}/reschedule {from_date, to_date, reason: 'weather'} with If-Match        refused: 'Resolve refused · nothing changed'
     refund / credit / cancel  POST /v1/bookings/{id}/cancel-weather {outcome} with If-Match, then the money toast
     partner         POST /v1/weather-closures/{id}/send-to-partner {name, price_per_head, booking_ids, vans, ref?, drop_point?, drop_time?,
                     partner_id?, email?: false}                                                     refused: 'Send to partner refused · nothing changed'
     notify          POST /v1/weather-closures/{id}/bookings/{bid}/notify {} (dayActs.ts wxNotify)
     email again     POST /v1/weather-closures/{id}/email-partner {booking_ids: [bid]}
     partner list    POST /v1/partner-companies · PATCH /v1/partner-companies/{id} (the editor over the dialog)
   all through laOps.queue, then laOps.wrote('weather'). The programmes to move to are the server's (GET /v1/weather-closures/{id}/move-targets),
   the partner names GET /v1/weather-closures/partners and GET /v1/partner-companies, the money to refund the follow-up's `refundable`.
   The words and tables (TCX_R, the outcome labels) are legacy's own. Pure readings + request builders: unit-tested in weather.test.ts. */
import { api } from '../../core/api';
import { shiftDay } from './bytrip';
import type { ClosureView, FollowUp, SrvBooking } from './types';

const enc = encodeURIComponent;
const fmt0 = (n: number): string => Math.round(+n || 0).toLocaleString('en-US');

/** legacy TCX_R (08-app.js §tripCxl): the reason's words and colours */
export interface Reason { th: string; en: string; ic: string; bg: string; fg: string; bd: string }
export const TCX_R: Record<string, Reason> = {
  weather: { th: 'อากาศ', en: 'Weather', ic: '☁', bg: '#E6F1FB', fg: '#0B4F7A', bd: '#BBD7F0' },
  minpax: { th: 'ไม่ถึงคุ้มทุน', en: 'Below break-even', ic: '⊘', bg: '#F1EFFB', fg: '#4F3EA3', bd: '#CFC6F2' },
  boat: { th: 'เรือเสีย / ไม่มีเรือ', en: 'No boat', ic: '⚙', bg: '#F4F1EA', fg: '#6B5B3A', bd: '#E2D8C2' },
  other: { th: 'อื่นๆ', en: 'Other', ic: '✕', bg: '#FBE4E0', fg: '#A32D2D', bd: '#E89A92' },
};
/** legacy tcxReason: the closure's reason, 'weather' when none, 'other' when legacy has no such word */
export const reasonKey = (c: { reason?: string | null } | null | undefined): string => { const k = (c && c.reason) || 'weather'; return TCX_R[k] ? k : 'other'; };
export const reasonOf = (c: { reason?: string | null } | null | undefined): Reason => TCX_R[reasonKey(c)];

/* ── the banner (legacy tcxByTripBanner, ops/27) ─────────────────────── */
export interface BannerVM { r: Reason; sub: string; open: number; total: number }
export function bannerVM(c: ClosureView | null | undefined, note: string | null | undefined): BannerVM {
  const r = reasonOf(c), n = c?.counts || { awaiting: 0, notified: 0, resolved: 0 };
  const open = (+n.awaiting || 0) + (+n.notified || 0), total = open + (+n.resolved || 0);
  const s = c?.snapshot;
  const snap = s ? ((+(s.pax ?? 0) || 0) + ((+(s.break_even ?? 0) || 0) > 0 ? ' / ' + (+(s.break_even ?? 0)) : '') + ' pax · ' + (s.by || '') + ' ' + String(s.at || '').slice(5, 16).replace('T', ' ')) : '';
  return { r, sub: (note ? note + ' · ' : '') + (snap ? snap + ' · ' : '') + 'resolve booking by booking', open, total };
}

/* ── one booking on the closed trip ─────────────────────────────────── */
/** what the dialog reads of a booking (legacy's local booking: voucherRef, agent, tcxPaxOf, tcxPtRev, the partner message's fields) */
export interface WxBk {
  id: string; ref: string; agent: string; pax: number; rev: number; version: number | null; tripId: string | null;
  hotel: string; room: string; pk: string; ad: number; chd: number; inf: number; allergies: string[];
  /** the booking has a trip on the same day on another programme (ops/27's reschedule guard) */
  others: boolean; resolved: boolean; lead: string;
}
const sumKeys = (p: Record<string, number> | undefined, k: string): number => Object.keys(p || {}).filter((x) => x === k || x.startsWith(k + '_')).reduce((s, x) => s + (+(p as Record<string, number>)[x] || 0), 0);
/** legacy tcxPaxOf / tcxPtRev / tcxPtMsg's fields over the server's booking · rev: the row's amount as By trip shows it (the server's
    per-row amount; GAP: legacy's tsTripAmount reads the booking's price breakdown) */
export function wxBk(b: SrvBooking, rid: string, ds: string, agent: string | null, rev: number, f: FollowUp | null | undefined, finalText: (t: NonNullable<SrvBooking['trips']>[number]) => string): WxBk {
  const on = (b.trips || []).filter((t) => t.route_id === rid && t.service_date === ds);
  const t = on[0] || null;
  const pax = on.reduce((s, x) => s + Object.values(x.pax || {}).reduce((n, v) => n + (+v || 0), 0), 0);
  const al = ((b as { allergy_list?: { name?: string }[] }).allergy_list || []).map((x) => x && x.name).filter(Boolean) as string[];
  if (b.special_meals_allergies) al.push(String(b.special_meals_allergies));
  return {
    id: b.id, ref: String(b.voucher_ref || b.code || b.external_id || b.id), agent: agent || 'B2C', pax, rev, version: b.version != null ? +b.version : null, tripId: t ? t.id : null,
    hotel: String(b.hotel_name || ''), room: String(b.room_number || ''), pk: t ? (finalText(t) || String(t.pickup_text || '')) : '',
    ad: sumKeys(t?.pax, 'ad'), chd: sumKeys(t?.pax, 'chd'), inf: sumKeys(t?.pax, 'inf'), allergies: al, lead: String(b.lead_pax || ''),
    others: (b.trips || []).some((x) => x.service_date === ds && x.route_id !== rid), resolved: !!f && f.status === 'resolved',
  };
}

/* ── the dialog (legacy _tcxD) ──────────────────────────────────────── */
export type Out = 'move' | 'reschedule' | 'refund' | 'credit' | 'cancel' | 'partner';
export interface PtForm { name: string; ppx: string; drop: string; time: string; ref: string; van: Record<string, 'ours' | 'partner'>; noEmail: boolean }
export interface WxDlg {
  cid: string; rid: string; ds: string; bulk: boolean;
  /** the bookings' server ids (one when not bulk) */
  ids: string[]; n: number; bulkPax: number;
  out: Out; toDs: string; rsDs: string; all: boolean; nr: string; pt: PtForm;
}
/** legacy tcxPtInit */
export const ptInit = (ids: string[]): PtForm => ({ name: '', ppx: '', drop: '', time: '', ref: '', van: Object.fromEntries(ids.map((i) => [i, 'ours' as const])), noEmail: false });
/** legacy tcxDlgOpen: below break-even opens on Move program, else on Reschedule the day after */
export function dlgOne(cid: string, rid: string, ds: string, bkId: string, reason: string): WxDlg {
  return { cid, rid, ds, bulk: false, ids: [bkId], n: 1, bulkPax: 0, out: reason === 'minpax' ? 'move' : 'reschedule', toDs: ds, rsDs: shiftDay(ds, 1), all: false, nr: '', pt: ptInit([bkId]) };
}
/** ops/27 tcxDlgBulk: every follow-up still open and on the trip · null = none */
export function dlgBulk(c: ClosureView): WxDlg | null {
  const L = (c.bookings || []).filter((e) => e.status !== 'resolved' && e.on_trip);
  if (!L.length) return null;
  const ids = L.map((e) => e.booking_id);
  return { cid: c.id, rid: c.route_id, ds: c.service_date, bulk: true, ids, n: L.length, bulkPax: L.reduce((s, e) => s + (+(e.pax || 0)), 0),
    out: 'move', toDs: c.service_date, rsDs: c.service_date, all: false, nr: '', pt: ptInit(ids) };
}
/** legacy tcxDlgSet: a new date or pier choice drops the programme picked */
export function dlgSet(D: WxDlg, k: 'out' | 'toDs' | 'all' | 'nr' | 'rsDs', v: string | boolean): WxDlg {
  const n = { ...D, [k]: v } as WxDlg;
  if (k === 'toDs' || k === 'all') n.nr = '';
  return n;
}
/** GET /v1/weather-closures/{id}/move-targets · the server's answer */
export interface TargetsAns { targets?: { route_id: string; name: string; pier?: string | null; free?: number | null; time?: string | null; fits?: boolean }[]; suggested_route_id?: string | null; pax?: number }
export interface Target { id: string; name: string; pier: string; free: number | null; time: string; fits: boolean }
export const mapTargets = (a: TargetsAns | null | undefined): Target[] => ((a && a.targets) || []).map((t) => ({ id: t.route_id, name: t.name, pier: t.pier || '', free: t.free ?? null, time: t.time || '', fits: t.fits !== false }));
/** ops/27 targetsFor's read (an empty value is not sent, as laOps.get drops it) */
export const targetsKey = (D: WxDlg): string => [D.cid, D.toDs, D.all ? 1 : 0, D.bulk ? '' : D.ids[0]].join('|');
export const targetsPath = (cid: string): string => '/v1/weather-closures/' + enc(cid) + '/move-targets';
export const targetsQuery = (D: WxDlg): Record<string, string> => ({ to_date: D.toDs, all_piers: D.all ? 'true' : '', booking_id: D.bulk ? '' : D.ids[0] });
/** ops/27: the programme picked, else the server's suggestion, else the first */
export function pickedTarget(D: WxDlg, a: TargetsAns | null | undefined): string {
  if (D.nr) return D.nr;
  const T = mapTargets(a); if (!a || !T.length) return '';
  return (T.find((t) => t.id === a.suggested_route_id) || T[0]).id;
}

/** the dialog's text, as ops/27 tcxDlgRender draws it */
export interface DlgVM {
  r: Reason; head: string; title: string; paid: number;
  seg: { k: Out; label: string; dis: boolean; on: boolean; bg: string; fg: string }[];
  apply: string;
  /** move */ targets: Target[] | null; nr: string; dateChange: boolean;
  /** refund / credit / cancel */ text: string;
}
const SEG1: [Out, string][] = [['move', 'Move program'], ['reschedule', 'Reschedule'], ['refund', 'Refund'], ['credit', 'Credit'], ['cancel', 'Cancel'], ['partner', '→ Partner']];
const SEGB: [Out, string][] = [['move', 'Move program'], ['partner', '→ Send to partner']];
export function dlgVM(D: WxDlg, ctx: { routeName: string; bk: WxBk | null; paid: number; reason: string; targets: TargetsAns | null }): DlgVM {
  const R = TCX_R[ctx.reason] || TCX_R.weather;
  const pax = D.bulk ? D.bulkPax : (ctx.bk ? ctx.bk.pax : 0);
  const title = D.bulk ? ((D.out === 'partner' ? 'Send all ' : 'Move all ') + D.n + ' booking' + (D.n === 1 ? '' : 's') + ' · ' + pax + ' pax')
    : (ctx.bk ? ctx.bk.ref + ' · ' + ctx.bk.agent + ' · ' + pax + ' pax' : '');
  const paid = D.bulk ? 0 : ctx.paid;
  const seg = (D.bulk ? SEGB : SEG1).map(([k, label]) => {
    const dis = !D.bulk && k === 'credit' && !(paid > 0), on = D.out === k;
    return { k, label, dis, on, bg: on ? (D.bulk && k === 'partner' ? '#0F6E56' : '#16265C') : 'transparent', fg: on ? '#fff' : (dis ? '#B9BFCC' : '#3E4658') };
  });
  const text = D.out === 'refund' ? 'Booking is cancelled and ' + (paid > 0 ? '฿' + fmt0(paid) + ' is refunded' : 'nothing has been paid') + '.'
    : D.out === 'credit' ? 'Booking is cancelled and ฿' + fmt0(paid) + ' stays as agent credit.'
    : D.out === 'cancel' ? 'Booking is cancelled · invoice voided · no refund.' : '';
  return { r: R, head: R.ic + ' TRIP CANCELLED · ' + String(R.en).toUpperCase() + ' · ' + ctx.routeName + ' · ' + D.ds, title, paid, seg,
    apply: 'Apply' + (D.bulk ? ' to ' + D.n : ''), targets: D.out === 'move' && ctx.targets ? mapTargets(ctx.targets) : null,
    nr: pickedTarget(D, ctx.targets), dateChange: D.toDs !== D.ds, text };
}

/* ── the partner form (legacy tcxPtBody / tcxPtMoney / tcxPtMsg, ops/27's names and email line) ── */
export interface Company { id: string; name: string; email?: string | null; price_per_head?: number | null; active?: boolean; contact_name?: string | null; phone?: string | null; line_id?: string | null; note?: string | null }
export interface UsedName { name: string; n: number; last: string; ppx: number }
/** GET /v1/weather-closures/partners → legacy's {name, n, last, ppx} */
export const usedNames = (j: { partners?: { name: string; uses?: number; last_at?: string; price_per_head?: number }[] } | null | undefined): UsedName[] =>
  ((j && j.partners) || []).map((n) => ({ name: n.name, n: +(n.uses || 0), last: n.last_at || '', ppx: +(n.price_per_head || 0) }));
export function companyByName(list: Company[] | null, name: string): Company | null {
  const k = String(name || '').trim().toLowerCase();
  return k ? ((list || []).find((c) => String(c.name).trim().toLowerCase() === k) || null) : null;
}
/** ops/27's tcxPtNames: the partner list's active companies first (their usual price), then names typed in before */
export function ptNames(companies: Company[] | null, used: UsedName[] | null): UsedName[] {
  const u = used || [], usedOf = (n: string) => { const k = String(n).trim().toLowerCase(); return u.find((x) => String(x.name).trim().toLowerCase() === k); };
  const listed = (companies || []).filter((c) => c.active).map((c) => { const x = usedOf(c.name); return { name: c.name, n: x ? x.n : 0, last: x ? x.last : '', ppx: c.price_per_head != null ? +c.price_per_head : (x ? x.ppx : 0) }; });
  return listed.concat(u.filter((x) => !companyByName(companies, x.name)));
}
/** legacy tcxPtMoney's three boxes */
export function ptMoney(rev: number, pax: number, ppx: string): { k: string; v: string; sub: string; bg: string; bd: string; col: string }[] {
  const f = (n: number) => '฿' + fmt0(n), has = String(ppx) !== '' && +ppx >= 0, cost = has ? (+ppx || 0) * pax : 0, left = rev - cost;
  return [
    { k: 'Agent pays (unchanged)', v: f(rev), sub: 'existing invoice · not touched', bg: '#FAFBFD', bd: '#E6E8EE', col: '#0F1B3D' },
    { k: 'Pay partner', v: has ? f(cost) : '—', sub: has ? ((+ppx || 0).toLocaleString('en-US') + ' × ' + pax + ' pax') : 'enter price / head', bg: '#FAFBFD', bd: '#E6E8EE', col: '#A32D2D' },
    { k: 'Left', v: has ? f(left) : '—', sub: has && rev > 0 ? (Math.round(left / rev * 100) + '% before van cost') : '', bg: '#F1F9F5', bd: '#BFE3D0', col: left < 0 ? '#A32D2D' : '#0F6E56' },
  ];
}
/** legacy tcxPtMsg: the message to copy for the partner */
export function ptMsg(P: PtForm, rid: string, ds: string, routeName: string, L: WxBk[]): string {
  const dd = String(ds || '').split('-'), d = dd.length === 3 ? dd[2] + '/' + dd[1] + '/' + dd[0] : ds, lines: string[] = [];
  void rid;
  lines.push('Guests for partner · ' + routeName + ' · ' + d);
  L.forEach((b) => {
    const paxTxt = [b.ad ? b.ad + ' AD' : '', b.chd ? b.chd + ' CHD' : '', b.inf ? b.inf + ' INF' : ''].filter(Boolean).join(' ') || (b.pax + ' pax');
    lines.push('');
    lines.push(b.ref + ' · ' + (b.lead || '—') + ' · ' + paxTxt);
    if ((P.van[b.id] || 'ours') === 'ours') lines.push('Our van: ' + (b.hotel || '—') + (b.pk ? ' ' + b.pk : '') + ' → ' + (P.drop || '(drop-off point)') + (P.time ? ' by ' + P.time : ''));
    else lines.push('Partner picks up: ' + (b.hotel || '—') + (b.pk ? ' ' + b.pk : '') + (b.room ? ' · room ' + b.room : ''));
    if (b.allergies.length) lines.push('⚠ Allergy: ' + b.allergies.join(', '));
  });
  if (String(P.ppx) !== '') { const pax = L.reduce((s, b) => s + b.pax, 0); lines.push(''); lines.push('Price ' + (+P.ppx || 0).toLocaleString('en-US') + '/head × ' + pax + ' = ' + ((+P.ppx || 0) * pax).toLocaleString('en-US') + ' THB · bill to Love Andaman'); }
  return lines.join('\n');
}
/** ops/27 mailRowHtml: who gets the guest list, or why nobody does · the button opens the partner list editor with `arg` */
export interface MailRow { kind: 'mail' | 'noemail' | 'notlisted' | 'none'; email: string; name: string; btn: string; arg: string }
export function mailRow(companies: Company[] | null, P: PtForm): MailRow {
  const c = companyByName(companies, P.name), name = String(P.name || '').trim();
  if (c && c.email) return { kind: 'mail', email: c.email, name: c.name, btn: 'Edit partner', arg: c.id };
  if (c) return { kind: 'noemail', email: '', name: c.name, btn: 'Add email', arg: c.id };
  if (name) return { kind: 'notlisted', email: '', name, btn: 'Add to list', arg: '+' + name };
  return { kind: 'none', email: '', name: '', btn: 'Partners', arg: '' };
}
/** legacy tcxPtPickName: a name picked from the list takes its spelling and (when none typed) its usual price */
export function ptPick(P: PtForm, v: string, names: UsedName[]): PtForm {
  const n = names.find((x) => x.name.toLowerCase() === String(v || '').trim().toLowerCase());
  const out = { ...P, name: v };
  if (n) { out.name = n.name; if (String(P.ppx) === '' && n.ppx) out.ppx = String(n.ppx); }
  return out;
}
/** ops/27 sendPartner: its checks before sending, then the body · L = the dialog's bookings not yet resolved */
export function partnerReq(D: WxDlg, L: WxBk[], companies: Company[] | null): { alert: string } | { body: Record<string, unknown>; ask: string | null } {
  const P = D.pt, name = String(P.name || '').trim();
  if (!name) return { alert: 'Enter the partner company.' };
  if (String(P.ppx).trim() === '' || !(+P.ppx >= 0)) return { alert: 'Enter the partner price per head (0 if there is no charge).' };
  const ppx = +P.ppx || 0;
  const open = L.filter((b) => !b.resolved);
  if (!open.length) return { alert: 'Nothing left to send on this trip.' };
  const pax = open.reduce((s, b) => s + b.pax, 0);
  const ask = open.length > 1 ? 'Send ' + open.length + ' booking(s) · ' + pax + ' guest(s) to ' + name + '?\nPrice ' + ppx.toLocaleString('en-US') + '/head · total ' + (ppx * pax).toLocaleString('en-US') + ' THB.' : null;
  const vans: Record<string, string> = {}; open.forEach((b) => { vans[b.id] = P.van[b.id] || 'ours'; });
  const body: Record<string, unknown> = { name, price_per_head: ppx, booking_ids: open.map((b) => b.id), vans };
  const ref = String(P.ref || '').trim(), drop = String(P.drop || '').trim(), time = String(P.time || '').trim();
  if (ref) body.ref = ref;
  if (drop) body.drop_point = drop;
  if (time) body.drop_time = time;
  const c = companyByName(companies, name);
  if (c) { body.partner_id = c.id; if (P.noEmail) body.email = false; }
  return { body, ask };
}
/** ops/27 PT_FIELDS: the partner list editor's boxes */
export const PT_FIELDS: [keyof Company, string][] = [['name', 'Company name'], ['contact_name', 'Contact person'], ['email', 'Email (gets the guest list)'], ['phone', 'Phone'], ['line_id', 'LINE ID'], ['price_per_head', 'Usual price / head (฿)'], ['note', 'Note']];
/** ops/27 savePartnerForm's body: typed fields; on an edit an emptied field is sent as null (the name is never cleared) */
export function companyBody(id: string, vals: Record<string, string>, active: boolean): { alert: string } | { body: Record<string, unknown> } {
  const body: Record<string, unknown> = {};
  PT_FIELDS.forEach(([k]) => {
    const s = String(vals[k as string] ?? '').trim();
    if (k === 'price_per_head') { if (s !== '') body[k] = +s; else if (id) body[k] = null; }
    else if (s !== '') body[k] = s; else if (id && k !== 'name') body[k] = null;
  });
  body.active = active;
  if (!body.name) return { alert: 'Enter the partner company name.' };
  return { body };
}

/* ── the follow-up panel (ops/27 renderPanel) ────────────────────────── */
export const OUT_LBL: Record<string, string> = { reschedule: 'Rescheduled', refund: 'Refunded', credit: 'Credit', cancel: 'Cancelled', move: 'Moved', partner: 'Sent to partner' };
export interface PanelRow {
  bid: string; head: string; st: string; badge: { text: string; bg: string; fg: string }; money: string; payment: string; pax: number; refundable: number;
  done: string; mail: { label: string; line: string; err: string; color: string } | null;
}
export function panelRows(c: ClosureView, routeName: (id: string) => string): PanelRow[] {
  return (c.bookings || []).map((b) => {
    const st = b.status;
    const badge = st === 'awaiting' ? { text: 'To notify', bg: '#F1EFE8', fg: '#5F5E5A' }
      : st === 'notified' ? { text: 'Notified' + (b.notified_at ? ' · ' + String(b.notified_at).slice(0, 10) : '') + ' · awaiting', bg: '#FBF0DD', fg: '#7A4A00' }
      : { text: 'Resolved', bg: '#E1F5EE', fg: '#0F6E56' };
    let done = '', mail: PanelRow['mail'] = null;
    if (st !== 'awaiting' && st !== 'notified') {
      const extra = (b.outcome === 'reschedule' && b.new_date) ? ' → ' + b.new_date
        : (b.outcome === 'move' && b.new_route_id) ? ' → ' + routeName(b.new_route_id) + (b.new_date ? ' ' + String(b.new_date).slice(5) : '')
        : (b.outcome === 'partner' && b.partner) ? ' · ' + (b.partner.name || '') + ' · ฿' + fmt0(+(b.partner.cost || 0)) : '';
      done = '✓ ' + (OUT_LBL[b.outcome || ''] || b.outcome || '') + extra;
      const pt = b.outcome === 'partner' ? b.partner : null;
      if (pt && pt.partner_id) {
        mail = pt.emailed_at ? { label: 'Resend', line: 'Emailed ' + String(pt.emailed_at).slice(0, 16).replace('T', ' ') + ' · ' + (pt.emailed_to || ''), err: '', color: 'var(--fd-ink-soft)' }
          : pt.email_error ? { label: 'Resend', line: 'Email not sent', err: pt.email_error, color: '#A32D2D' }
          : { label: 'Email', line: 'Not emailed', err: '', color: 'var(--fd-ink-soft)' };
      }
    }
    const refundable = +(b.refundable || 0);
    return { bid: b.booking_id, head: (b.voucher_ref || b.booking_id) + ' · ' + (b.lead_pax || '') + ' ', st, badge, pax: +(b.pax || 0),
      money: refundable > 0 ? 'Refundable ฿' + fmt0(refundable) : 'Nothing refundable', payment: b.payment_state || '', refundable, done, mail };
  });
}

/* ── the writes ──────────────────────────────────────────────────────── */
type BkRef = { opsId?: string; opsVersion?: number };
export interface WxIO {
  get(path: string, q?: Record<string, unknown>): Promise<unknown>;
  post(path: string, body?: unknown): Promise<unknown>;
  patch(path: string, body?: unknown): Promise<unknown>;
  bookingWrite(method: string, path: string, bk: BkRef, body?: unknown): Promise<unknown>;
  queue<T>(fn: () => Promise<T>): Promise<T>;
  fail(title: string, e: unknown): void;
  toast(o: { kind: 'success' | 'error' | 'pending' | 'neutral'; title: string; status?: string; sub?: string; dur?: number }): void;
  wrote(kind: string): void;
  confirm(msg: string): boolean;
  alert(msg: string): void;
}
export function pageIO(): WxIO {
  return { get: (p, q) => api.get(p, q), post: (p, b) => api.post(p, b), patch: (p, b) => api.patch(p, b), bookingWrite: (m, p, bk, b) => api.bookingWrite(m, p, bk, b),
    queue: (fn) => api.queue(fn), fail: (t, e) => api.fail(t, e), toast: (o) => api.toast(o), wrote: (k) => api.wrote(k),
    confirm: (m) => window.confirm(m), alert: (m) => window.alert(m) };
}
const bkRef = (b: WxBk): BkRef => ({ opsId: b.id, opsVersion: b.version != null ? b.version : undefined });
type Err = { status?: number; code?: string; message?: string; declined?: boolean };
/** ops/27 seatsQ: the server's words without its "Send move_anyway…" tail, then legacy's question */
export const seatsQ = (e: Err): string => String((e && e.message) || '').replace(/\s*Send move_anyway[^.]*\.?\s*$/, '') + '\nMove anyway?';
/** laOps.anyway with ops/27's rule: 409 not_enough_seats → seatsQ → again with move_anyway (Cancel: the refusal goes on, declined) */
async function moveAnyway(io: WxIO, send: (extra: Record<string, boolean>) => Promise<unknown>): Promise<unknown> {
  const once = async (extra: Record<string, boolean>): Promise<unknown> => {
    try { return await send(extra); } catch (e) {
      const r = e as Err;
      if (!(r && r.status === 409 && r.code === 'not_enough_seats') || extra.move_anyway) throw e;
      if (!io.confirm(seatsQ(r))) { r.declined = true; throw e; }
      return once({ ...extra, move_anyway: true });
    }
  };
  return once({});
}
/** ops/27 moveOne (resolveAct 'move'): true = moved · false = refused or declined (nothing changed) */
export async function moveOne(io: WxIO, b: WxBk, rid: string, ds: string, toRoute: string, toDate: string): Promise<boolean> {
  const nds = toDate || ds;
  if (!toRoute || (toRoute === rid && nds === ds)) { io.alert('Pick the program to move this booking to.'); return false; }
  try {
    if (!b.tripId) throw new Error('This booking\'s trip has no operation-backend id · nothing was changed');
    const tid = b.tripId;
    await io.queue(() => moveAnyway(io, (extra) => io.bookingWrite('POST', '/v1/bookings/' + enc(b.id) + '/move-program', bkRef(b), { trip_id: tid, to_route_id: toRoute, to_date: nds, ...extra })));
    io.wrote('weather');
    return true;
  } catch (e) { if (!(e && (e as Err).declined)) io.fail('Move refused · nothing changed', e); return false; }
}
/** ops/27 bulkMove: every open booking of the closed trip to one programme · the skipped ones as legacy's toast */
export async function moveAll(io: WxIO, cid: string, toRoute: string, toDate: string): Promise<boolean> {
  try {
    const j = await io.queue(() => moveAnyway(io, (extra) => io.post('/v1/weather-closures/' + enc(cid) + '/move-program', { to_route_id: toRoute, to_date: toDate, ...extra }))) as { skipped?: { booking_id: string; code: string }[] } | null;
    const sk = (j && j.skipped) || [];
    if (sk.length) io.toast({ kind: 'neutral', title: sk.length + ' booking(s) not moved', status: 'INFO', sub: sk.map((s) => s.booking_id + ' · ' + s.code).join(' · '), dur: 9000 });
    io.wrote('weather');
    return true;
  } catch (e) { if (!(e && (e as Err).declined)) io.fail('Move refused · nothing changed', e); return false; }
}
/** ops/27 resolveAct: reschedule (to another day of the same programme) or a weather cancel (refund / credit / cancel) */
export async function resolveOne(io: WxIO, b: WxBk, ds: string, outcome: string, newDate: string): Promise<boolean> {
  try {
    if (outcome === 'reschedule') {
      if (!newDate || newDate === ds) { io.fail('Reschedule needs a different day', new Error('choose a day other than ' + ds)); return false; }
      // ops/27 §opsHandoff: the server's reschedule moves every trip on the day; legacy moved only the closed route's trip
      if (b.others) { io.fail('Reschedule refused · booking has other trips that day', new Error('move the other trip(s) on ' + ds + ' in Booking first, then reschedule this one')); return false; }
      await io.queue(() => io.bookingWrite('POST', '/v1/bookings/' + enc(b.id) + '/reschedule', bkRef(b), { from_date: ds, to_date: newDate, reason: 'weather' }));
    } else {
      const j = await io.queue(() => io.bookingWrite('POST', '/v1/bookings/' + enc(b.id) + '/cancel-weather', bkRef(b), { outcome })) as { refunds?: { kind: string; amount: number }[] } | null;
      const refunds = (j && j.refunds) || [];
      io.toast({ kind: 'neutral', title: 'Weather cancel saved · ' + outcome, status: 'OK', sub: refunds.length ? refunds.map((r) => r.kind + ' ฿' + fmt0(r.amount)).join(' · ') : 'no refund or credit row', dur: 6000 });
    }
    io.wrote('weather');
    return true;
  } catch (e) { io.fail('Resolve refused · nothing changed', e); return false; }
}
/** ops/27 sendPartner: the closure's answer (its email line toasted), or null */
export async function sendPartner(io: WxIO, cid: string, body: Record<string, unknown>): Promise<boolean> {
  try {
    const d = await io.queue(() => io.post('/v1/weather-closures/' + enc(cid) + '/send-to-partner', body)) as { email?: { sent?: boolean; to?: string; reason?: string } } | null;
    io.wrote('weather');
    emailNote(io, d);
    return true;
  } catch (e) { io.fail('Send to partner refused · nothing changed', e); return false; }
}
/** ops/27 emailNote */
export function emailNote(io: WxIO, d: { email?: { sent?: boolean; to?: string; reason?: string } } | null | undefined): void {
  const m = d && d.email; if (!m) return;
  if (m.sent) io.toast({ kind: 'success', title: 'Partner emailed', status: 'OPERATION-BACKEND', sub: 'Guest list sent to ' + m.to, dur: 3200 });
  else io.toast({ kind: 'error', title: 'Sent to partner, but NOT emailed', status: 'OPERATION-BACKEND', sub: m.reason || 'Email not sent', dur: 9000 });
}
/** ops/27 emailAgain (the panel's Email / Resend) */
export async function emailAgain(io: WxIO, cid: string, bid: string): Promise<boolean> {
  try {
    const d = await io.queue(() => io.post('/v1/weather-closures/' + enc(cid) + '/email-partner', { booking_ids: [bid] })) as { email?: { sent?: boolean; to?: string; reason?: string } } | null;
    emailNote(io, d);
    return true;
  } catch (e) { io.fail('Partner not emailed', e); return false; }
}
/** ops/27 savePartnerForm: the company saved, or null */
export async function saveCompany(io: WxIO, id: string, body: Record<string, unknown>): Promise<Company | null> {
  try {
    const j = await io.queue(() => (id ? io.patch('/v1/partner-companies/' + enc(id), body) : io.post('/v1/partner-companies', body))) as { partner_company?: Company } | null;
    const saved = (j && j.partner_company) || ({} as Company);
    io.toast({ kind: 'success', title: (id ? 'Partner saved' : 'Partner added') + ' · ' + (saved.name || ''), status: 'OPERATION-BACKEND', dur: 2400 });
    return saved;
  } catch (e) { io.fail('Partner not saved', e); return null; }
}
