/* §vue7h · the add-on cell's money windows on By trip, from the server's answers, and their writes as legacy's adapters send them:
     + / an on-tour sale chip   legacy bookingV2ExtraAdd → bookingV2ExtraRender ("Extra วันเดินทาง"), ops/36:
                                  GET    /v1/bookings/{id}/tour-sales                         the window's list (read on open, as ops/36 does)
                                  POST   /v1/bookings/{id}/tour-sales            If-Match     + เพิ่มรายการ   (toTourSaleBody)
                                  PATCH  /v1/bookings/{id}/tour-sales/{sale}     If-Match     บันทึกการแก้ไข  (the whole body again)
                                  DELETE /v1/bookings/{id}/tour-sales/{sale}     If-Match     ✕ (no question, as legacy)
                                  POST   /v1/bookings/{id}/tour-sales/{sale}/collect If-Match {method:'cash'}  ✓ (legacy's question first)
                                  wrote booking-tour-sale / -delete / -collect · refused: 'Could not save on-tour sale' / 'Could not delete
                                  on-tour sale' / 'Could not collect on-tour sale'
     ⤴ / an upgrade sale chip   legacy bookingV2UpgradeOpen → bookingV2UpgradeRender ("อัพเกรดหน้างาน"), saved with the booking
                                (ops/40 save → planEdit: one list item through its endpoint, booking_closed → edit_anyway):
                                  POST   /v1/bookings/{id}/upgrades               If-Match    the new sale (legacy's toServer item, id up_<ms>)
                                  PATCH  /v1/bookings/{id}/upgrades/{up}          If-Match    only the fields that changed (fieldDiff)
                                  DELETE /v1/bookings/{id}/upgrades/{up}          If-Match    {} (no question, as legacy)
                                  wrote booking · refused: 'Upgrade not saved' / 'Upgrade not deleted'
     the pay block of both      legacy bookingV2ExtraPayRender (_bkExtraPay): cash / transfer / card (/ เก็บวันเดินทาง and "more than one way"
                                on the Extra window only), the card fee, the slips: each file goes up first (POST /v1/attachments
                                {filename, mime, data_b64}, legacy pckSlipUpload → laOpsAttachments.upload) and the sale names it (slip_ids /
                                slips[{id}]); ✕ only takes it off the form, as legacy.
   Server first: the window shows what the server answered; a refusal keeps the form as typed. Pure readings + body builders are
   unit-tested in sales.test.ts. */
import { api } from '../../core/api';
import { readB64, slipFile } from '../../core/files';

export interface Slip { id: string; name: string; mime: string; size?: number }
/** GET /v1/bookings/{id}/tour-sales row (operation-backend tourSaleView) · what the window reads */
export interface SaleRow {
  id: string; booking_id?: string; trip_date?: string | null; service?: string | null; qty?: number; unit_price?: number; total?: number;
  to_company?: number; commission?: number; seller?: string | null; method?: string | null; split?: { method: string; amount: number }[] | null;
  fee_pct?: number; fee?: number; customer_paid?: number; settle?: string | null; covered_by_pier?: boolean; slips?: Slip[];
}
/** an upgrade sale on the booking (SrvBooking.upgrades[], operation-backend Upgrade) */
export interface UpRow {
  id?: string; label?: string | null; sell_price?: number; to_company?: number; commission?: number; seller?: string | null; note?: string | null;
  collected?: boolean; settle?: string | null; method?: string | null; fee_pct?: number; fee?: number; customer_paid?: number; at?: string | null; slips?: Slip[];
}

/* ── legacy's numbers (08-app.js pckN / pckNum / pckNumStr / ops num) ── */
export const pckN = (n: unknown): number => { const v = (+(n as number) || 0) * 100; return Math.round(v + (v < 0 ? -1e-9 : 1e-9)) / 100; };
export const pckNum = (n: unknown): string => { const v = pckN(n); return v.toLocaleString('en-US', { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 }); };
export function numStr(v: unknown): string {
  let s = String(v == null ? '' : v).replace(/[^0-9.]/g, '');
  const i = s.indexOf('.');
  if (i >= 0) s = s.slice(0, i + 1) + s.slice(i + 1).replace(/\./g, '').slice(0, 2);
  return s;
}
const num = (v: unknown): number => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
const text = (v: unknown): string => (v == null ? '' : String(v).trim());
const nullable = (v: unknown): string | null => text(v) || null;

/** legacy BKV2_EXTRA_PRESETS / BKV2_UPGRADE_PRESETS (08-app.js) */
export const EXTRA_PRESETS: { name: string; price: number }[] = [
  { name: 'Longtail Join', price: 650 }, { name: 'Longtail (Private)', price: 4500 }, { name: 'Private Transfer (sedan)', price: 1800 },
  { name: 'Private Transfer (van)', price: 2400 }, { name: 'Snorkel gear', price: 150 }, { name: 'Photos / video', price: 300 },
  { name: 'National Park fee (extra)', price: 0 }, { name: 'Lunch upgrade', price: 250 }, { name: 'Other', price: 0 },
];
export const UPGRADE_PRESETS = ['Longtail · Join → เหมา (Charter)', 'Longtail · Private upgrade', 'Boat upgrade (speedboat)', 'Seat / cabin upgrade', 'Other upgrade'];
/** legacy BKX_PAY_WAYS */
export const PAY_WAYS: [string, string, string][] = [['cash', 'เงินสด', 'ไม่ต้องแนบสลิป'], ['transfer', 'โอนเงิน', 'ต้องแนบสลิป'], ['card', 'บัตรเครดิต', 'ต้องแนบสลิป'], ['cot', 'เก็บวันเดินทาง', 'ยังไม่ได้รับเงิน']];
const SPLIT_KEYS = ['cash', 'transfer', 'card'] as const;
type SplitKey = typeof SPLIT_KEYS[number];

/* ── the pay block (legacy _bkExtraPay; cot = the Extra window: เก็บวันเดินทาง and the split exist there only) ── */
export interface PayState { m: string; feePct: string; slips: Slip[]; split: boolean; amts: Record<SplitKey, string>; cot: boolean }
/** legacy's method text of a server sale (ops/36 fromServerTourSale: a split reads back as "split:cash=400|card=250") */
export function saleMethod(s: SaleRow): string {
  return s.method === 'split' && Array.isArray(s.split) && s.split.length ? 'split:' + s.split.map((p) => p.method + '=' + num(p.amount)).join('|') : (s.method || 'cash');
}
/** legacy bkxExPays: the parts of a sale's money */
export function salePays(method: string, total: number): { method: string; amount: number }[] {
  let m = String(method || 'cash');
  if (/^split:/.test(m)) {
    const parts: { method: string; amount: number }[] = [];
    m.slice(6).split('|').forEach((seg) => { const kv = seg.split('='); const mm = kv[0] || '', a = pckN(+(kv[1] || 0) || 0); if (!mm || !(a > 0)) return; parts.push({ method: mm, amount: a }); });
    if (parts.length) return parts;
    m = 'cash';
  }
  return [{ method: m, amount: +total || 0 }];
}
/** legacy _bkxPayReset(e, {host}) · e = the sale / upgrade being edited (legacy's mapped fields), null = a new one */
export function payReset(e: { method?: string | null; feePct?: number | null; slips?: Slip[]; total?: number } | null, cot: boolean): PayState {
  const P: PayState = e
    ? { m: e.method || 'cash', feePct: String(e.feePct != null ? +e.feePct : 3), slips: Array.isArray(e.slips) ? e.slips.map((s) => ({ id: s.id, name: s.name, mime: s.mime, size: s.size })) : [], split: false, amts: { cash: '', transfer: '', card: '' }, cot }
    : { m: 'cash', feePct: '3', slips: [], split: false, amts: { cash: '', transfer: '', card: '' }, cot };
  if (e && cot && /^split:/.test(String(e.method || ''))) {
    const pp = salePays(String(e.method), +(e.total || 0));
    if (pp.length >= 2) { P.m = pp[0]!.method; P.split = true; pp.forEach((q) => { if ((SPLIT_KEYS as readonly string[]).includes(q.method)) P.amts[q.method as SplitKey] = String(q.amount); }); }
  }
  if (!cot && P.m === 'cot') P.m = 'cash';
  return P;
}
export const splitOn = (P: PayState): boolean => !!(P.cot && P.split && P.m !== 'cot');
export function payParts(P: PayState): { method: string; amount: number }[] {
  const out: { method: string; amount: number }[] = [];
  SPLIT_KEYS.forEach((m) => { const a = pckN(+P.amts[m] || 0); if (a > 0) out.push({ method: m, amount: a }); });
  return out;
}
export const splitSum = (P: PayState): number => pckN(payParts(P).reduce((t, q) => t + q.amount, 0));
/** legacy bookingV2ExtraFee: the card fee on the sale (the card part of a split) */
export function payFee(P: PayState, base: number): number {
  const pct = +P.feePct || 0;
  if (splitOn(P)) { let f = 0; payParts(P).forEach((q) => { if (q.method === 'card') f += pckN(q.amount * pct / 100); }); return pckN(f); }
  if (P.m !== 'card') return 0;
  return pckN(base * pct / 100);
}
export const payWays = (P: PayState): [string, string, string][] => (splitOn(P) ? [] : PAY_WAYS.filter((x) => x[0] !== 'cot' || P.cot));
export const anyCard = (P: PayState): boolean => P.m === 'card' || (splitOn(P) && payParts(P).some((q) => q.method === 'card' && q.amount > 0));
export const anyNonCash = (P: PayState): boolean => (P.m !== 'cash' && P.m !== 'cot') || (splitOn(P) && payParts(P).some((q) => q.method !== 'cash' && q.amount > 0));
/** legacy bookingV2ExtraSetM / SetPct (over 5 % is cut to 5) / SetSplit / SetAmt / FillRest */
export const setWay = (P: PayState, m: string): PayState => ({ ...P, m });
export function setPct(P: PayState, v: unknown): PayState { const t = numStr(v); return { ...P, feePct: (+t || 0) > 5 ? '5' : t }; }
export function setSplit(P: PayState, on: boolean, base: number): PayState {
  const n: PayState = { ...P, split: !!on, amts: { ...P.amts } };
  if (on) { const m = (P.m === 'cot' ? 'cash' : (P.m || 'cash')) as SplitKey; n.amts = { cash: '', transfer: '', card: '' }; if ((SPLIT_KEYS as readonly string[]).includes(m)) n.amts[m] = base ? String(base) : ''; }
  return n;
}
export const setAmt = (P: PayState, m: SplitKey, v: unknown): PayState => ({ ...P, amts: { ...P.amts, [m]: numStr(v) } });
export function fillRest(P: PayState, m: SplitKey, base: number): PayState {
  let other = 0; SPLIT_KEYS.forEach((k) => { if (k !== m) other += pckN(+P.amts[k] || 0); });
  return { ...P, amts: { ...P.amts, [m]: String(Math.max(0, pckN(base - other))) } };
}

/* ── the Extra window (legacy bookingV2ExtraRender's form: bkx-preset / qty / name / price / company / seller) ── */
export interface ExtraForm { editId: string | null; preset: number; qty: string; name: string; price: string; company: string; seller: string }
export function newExtraForm(): ExtraForm { const p = EXTRA_PRESETS[0]!; return { editId: null, preset: 0, qty: '1', name: p.name, price: String(p.price), company: '0', seller: '' }; }
export function editExtraForm(s: SaleRow): ExtraForm {
  const i = Math.max(0, EXTRA_PRESETS.findIndex((p) => p.name === (s.service || 'Extra')));
  return { editId: s.id, preset: i, qty: String(num(s.qty || 1)), name: String(s.service || 'Extra'), price: String(num(s.unit_price)), company: String(num(s.to_company) || 0), seller: String(s.seller || '') };
}
/** legacy bookingV2ExtraPreset: the preset's name and price into the form */
export function extraPreset(f: ExtraForm, i: number): ExtraForm { const p = EXTRA_PRESETS[i] || { name: '', price: 0 }; return { ...f, preset: i, name: p.name || '', price: String(p.price || 0) }; }
/** legacy _bkxPayBase of the Extra window: qty × price */
export const extraBase = (f: ExtraForm): number => pckN(Math.max(1, +f.qty || 1) * Math.max(0, pckN(f.price)));
/** legacy bookingV2ExtraRecalc's commission */
export const extraComm = (f: ExtraForm): number => Math.max(0, pckN(Math.max(1, +f.qty || 1) * Math.max(0, pckN(f.price)) - Math.max(0, pckN(f.company))));
/** the window's pay state of a server sale (legacy bookingV2ExtraEditLoad → _bkxPayReset(e)) */
export const salePay = (s: SaleRow): PayState => payReset({ method: saleMethod(s), feePct: num(s.fee_pct), slips: s.slips || [], total: num(s.total) }, true);
/** legacy bkxExGot over the server's covered_by_pier: cash on tour not collected yet = not got */
export const saleGot = (s: SaleRow): boolean => !(s.method === 'cot' && s.settle !== 'done') || !!s.covered_by_pier;

export interface TourSaleBody { service: string; qty: number; unit_price: number; to_company: number; seller: string | null; method: string; fee_pct: number; slip_ids: string[]; split?: { method: string; amount: number }[]; trip_date?: string }
/** ops/36 bookingV2ExtraSave + toTourSaleBody: the alert legacy gives, else the body (ask = the no-slip question to ask first) */
export function extraSaveBody(f: ExtraForm, P: PayState, tripDate: string): { alert: string } | { body: TourSaleBody; ask: string | null } {
  const name = (f.name || 'Extra').trim();
  const qty = Math.max(1, +f.qty || 1);
  const price = Math.max(0, num(f.price));
  if (price <= 0) return { alert: 'ใส่ราคา' };
  const total = Math.round(qty * price * 100) / 100;
  const toCompany = Math.min(total, Math.max(0, num(f.company)));
  const seller = (f.seller || '').trim();
  let pm = P.m || 'cash';
  if (splitOn(P)) {
    const parts = payParts(P), sumP = splitSum(P);
    if (Math.abs(sumP - total) > 0.005) {
      return { alert: 'ยอดที่ใส่รวม ฿' + pckNum(sumP) + ' ไม่เท่ายอดขาย ฿' + pckNum(total) + (sumP < total ? ('\n\nยังขาด ฿' + pckNum(total - sumP) + ' · กด "ใส่ที่เหลือ" ที่บรรทัดวิธีที่ต้องการ') : ('\n\nเกิน ฿' + pckNum(sumP - total))) };
    }
    pm = parts.length === 1 ? parts[0]!.method : 'split:' + parts.map((q) => q.method + '=' + q.amount).join('|');
  }
  const slips = P.slips.slice();
  const ask = pm !== 'cash' && pm !== 'cot' && !slips.length ? 'ยังไม่ได้แนบสลิป\n\nบันทึกก่อนแล้วแนบทีหลังได้ · กด OK เพื่อบันทึกเลย' : null;
  // toTourSaleBody
  let method = text(pm) || 'cash';
  let split: { method: string; amount: number }[] | null = null;
  if (method === 'split' || /^split:/.test(method)) {
    const parts = method.slice(6).split('|').map((seg) => { const kv = seg.split('='); return { method: kv[0] || '', amount: num(kv[1]) }; })
      .filter((p) => p && p.method && num(p.amount) > 0).map((p) => ({ method: String(p.method), amount: Math.round(num(p.amount) * 100) / 100 }));
    if (parts.length > 1) { method = 'split'; split = parts; } else method = parts.length ? parts[0]!.method : 'cash';
  }
  const byCard = method === 'card' || !!(split && split.some((p) => p.method === 'card'));
  const feePct = /card/.test(pm) ? num(P.feePct) : 0;
  const body: TourSaleBody = { service: text(name) || 'Extra', qty: Math.max(1, Math.round(num(qty || 1))), unit_price: num(price), to_company: Math.max(0, num(toCompany)),
    seller: nullable(seller), method, fee_pct: byCard ? num(feePct) : 0, slip_ids: method === 'cot' ? [] : slips.map((s) => s.id).filter(Boolean) };
  if (split) body.split = split;
  if (nullable(tripDate)) body.trip_date = tripDate;
  return { body, ask };
}
/** legacy bookingV2ExtraDayOf: the day on screen when the booking travels that day, else its first trip day */
export function extraDay(tripDates: string[], onScreen: string): string {
  const days = tripDates.filter(Boolean);
  if (!days.length) return '';
  return days.includes(onScreen) ? onScreen : days[0]!;
}

/* ── the upgrade-sale window (legacy bookingV2UpgradeRender's form: bku-preset / label / sell / company / seller / note / coll) ── */
export interface UpForm { editId: string | null; preset: number; label: string; sell: string; company: string; seller: string; note: string; coll: boolean }
export function newUpForm(): UpForm { return { editId: null, preset: 0, label: UPGRADE_PRESETS[0]!, sell: '0', company: '0', seller: '', note: '', coll: false }; }
export function editUpForm(u: UpRow): UpForm {
  const label = String(u.label || 'Upgrade');
  return { editId: u.id || null, preset: Math.max(0, UPGRADE_PRESETS.indexOf(label)), label, sell: String(+(u.sell_price || 0) || 0), company: String(+(u.to_company || 0) || 0),
    seller: String(u.seller || ''), note: String(u.note || ''), coll: !!u.collected };
}
export const upPreset = (f: UpForm, i: number): UpForm => ({ ...f, preset: i, label: UPGRADE_PRESETS[i] || '' });
export const upBase = (f: UpForm): number => Math.max(0, pckN(f.sell));
export const upComm = (f: UpForm): number => Math.max(0, pckN(pckN(f.sell) - pckN(f.company)));
/** the window's pay state of an upgrade sale (legacy _bkUpgPayInit(u) over ops/40 fromServer's upgrade) */
export const upPay = (u: UpRow): PayState => payReset({ method: u.method || null, feePct: +(u.fee_pct || 0) || 0, slips: u.slips || [] }, false);

/** the upgrade item as ops/40 toServer writes it (key order kept: the side-by-side test compares the JSON) */
export interface UpItem { id: string; label: string; sell_price: number; to_company: number | null; seller: string | null; note: string | null; collected: boolean | null; settle: string | null; method: string | null; fee_pct: number | null; slips: { id: string }[] }
/** ops/40 toServer(fromServer(the server's upgrade)): the base a changed sale is compared with */
export function upItemOf(u: UpRow): UpItem {
  const settle = u.settle || 'pending';
  return { id: String(u.id || ''), label: u.label || 'Upgrade', sell_price: Number(+(u.sell_price || 0) || 0) || 0, to_company: Number(+(u.to_company || 0) || 0) || 0,
    seller: u.seller || null, note: u.note || null, collected: !!u.collected, settle: settle !== 'pending' ? settle : null, method: u.method || null,
    fee_pct: Number(+(u.fee_pct || 0) || 0) || 0, slips: (u.slips || []).filter((s) => s && s.id).map((s) => ({ id: s.id })) };
}
/** legacy bookingV2UpgradeSave over ops/40 toServer: the alert legacy gives, else the item (prev = the sale being edited, id = a new sale's id) */
export function upSaveItem(f: UpForm, P: PayState, prev: UpRow | null, id: string): { alert: string } | { item: UpItem } {
  const label = (f.label || 'Upgrade').trim();
  const sellPrice = Math.max(0, pckN(f.sell));
  const toCompany = Math.max(0, pckN(f.company));
  const note = (f.note || '').trim(), seller = (f.seller || '').trim();
  if (sellPrice <= 0) return { alert: 'ใส่ราคาขาย' };
  const m = P.m || 'cash';
  const feePct = m === 'card' ? (+P.feePct || 0) : 0;
  const settle = prev ? (prev.settle || 'pending') : 'pending';
  return { item: { id: prev ? String(prev.id || '') : id, label: label || 'Upgrade', sell_price: Number(sellPrice) || 0, to_company: Number(toCompany) || 0,
    seller: seller || null, note: note || null, collected: !!f.coll, settle: settle !== 'pending' ? settle : null, method: m || null,
    fee_pct: Number(feePct) || 0, slips: P.slips.filter((s) => s && s.id).map((s) => ({ id: s.id })) } };
}
/** ops/40 fieldDiff: the fields of `now` that differ from `was` (null = nothing changed) */
export function upDiff(was: UpItem, now: UpItem): Partial<UpItem> | null {
  const J = (v: unknown): string => JSON.stringify(v === undefined ? null : v);
  const d: Record<string, unknown> = {}; let any = false;
  (Object.keys(now) as (keyof UpItem)[]).forEach((k) => { if (J(now[k]) !== J(was[k])) { d[k] = now[k]; any = true; } });
  return any ? d as Partial<UpItem> : null;
}
/** the rows of the window's list, as legacy draws them */
export const upTotals = (L: UpRow[]): { sell: number; comm: number } => ({ sell: pckN(L.reduce((s, u) => s + (+(u.sell_price || 0) || 0), 0)), comm: pckN(L.reduce((s, u) => s + (+(u.commission || 0) || 0), 0)) });

/* ── the writes ── */
type BkRef = { opsId?: string; opsVersion?: number };
export interface SaleIO {
  get(path: string, q?: Record<string, unknown>): Promise<unknown>;
  post(path: string, body?: unknown): Promise<unknown>;
  bookingWrite(method: string, path: string, bk: BkRef, body?: unknown): Promise<unknown>;
  queue<T>(fn: () => Promise<T>): Promise<T>;
  fail(title: string, e: unknown): void;
  wrote(kind: string): void;
  confirm(msg: string): boolean;
  alert(msg: string): void;
}
export function pageIO(): SaleIO {
  return { get: (p, q) => api.get(p, q), post: (p, b) => api.post(p, b), bookingWrite: (m, p, bk, b) => api.bookingWrite(m, p, bk, b), queue: (fn) => api.queue(fn),
    fail: (t, e) => api.fail(t, e), wrote: (k) => api.wrote(k), confirm: (m) => window.confirm(m), alert: (m) => window.alert(m) };
}
const enc = encodeURIComponent;
export const bkRef = (b: { id: string; version?: number | null }): BkRef => ({ opsId: b.id, opsVersion: b.version != null ? +b.version : undefined });

/** ops/36 loadTourSalesForBooking */
export async function loadSales(io: SaleIO, bkId: string): Promise<SaleRow[] | null> {
  try { const j = await io.get('/v1/bookings/' + enc(bkId) + '/tour-sales') as { tour_sales?: SaleRow[] }; return (j && j.tour_sales) || []; } catch { return null; }
}
/** ops/36 saveTourSaleServer: the sale the server answered, or null (refused · the form stays as typed) */
export async function saveSale(io: SaleIO, b: { id: string; version?: number | null }, editId: string | null, body: TourSaleBody): Promise<SaleRow | null> {
  const path = '/v1/bookings/' + enc(b.id) + '/tour-sales' + (editId ? '/' + enc(editId) : '');
  try {
    const sale = await io.queue(() => io.bookingWrite(editId ? 'PATCH' : 'POST', path, bkRef(b), body)) as SaleRow;
    io.wrote('booking-tour-sale');
    return sale || ({ id: editId || '' } as SaleRow);
  } catch (e) { io.fail('Could not save on-tour sale', e); return null; }
}
/** ops/36 deleteTourSaleServer */
export async function deleteSale(io: SaleIO, b: { id: string; version?: number | null }, saleId: string): Promise<boolean> {
  try {
    await io.queue(() => io.bookingWrite('DELETE', '/v1/bookings/' + enc(b.id) + '/tour-sales/' + enc(saleId), bkRef(b)));
    io.wrote('booking-tour-sale-delete');
    return true;
  } catch (e) { io.fail('Could not delete on-tour sale', e); return false; }
}
/** ops/36 bookingV2ExtraCollect: legacy's question, then POST …/collect {method:'cash'} */
export async function collectSale(io: SaleIO, b: { id: string; version?: number | null }, s: SaleRow): Promise<SaleRow | null> {
  if (!io.confirm('ยืนยันว่าเก็บเงิน "' + (s.service || '') + '" ฿' + Math.round(num(s.total)).toLocaleString() + ' เป็นเงินสดแล้ว')) return null;
  try {
    const sale = await io.queue(() => io.bookingWrite('POST', '/v1/bookings/' + enc(b.id) + '/tour-sales/' + enc(s.id) + '/collect', bkRef(b), { method: 'cash' })) as SaleRow;
    io.wrote('booking-tour-sale-collect');
    return sale || s;
  } catch (e) { io.fail('Could not collect on-tour sale', e); return null; }
}

/** ops/40 SAVE_RULES' booking_closed: the server's message, then again with edit_anyway (O.anyway) */
async function anyway(io: SaleIO, send: (f: Record<string, boolean>) => Promise<unknown>): Promise<unknown> {
  const once = async (f: Record<string, boolean>): Promise<unknown> => {
    try { return await send(f); } catch (e) {
      const r = e as { status?: number; code?: string; message?: string };
      if (r && r.status === 409 && r.code === 'booking_closed' && !f.edit_anyway) {
        if (!io.confirm(String(r.message || ''))) throw Object.assign(e as object, { declined: true });
        return once({ ...f, edit_anyway: true });
      }
      throw e;
    }
  };
  return once({});
}
/** the booking the server answered after an upgrade-sale write, or null (refused / declined · nothing changed) */
async function upWrite(io: SaleIO, b: { id: string; version?: number | null }, method: string, tail: string, body: Record<string, unknown>, title: string): Promise<unknown | null> {
  try {
    const j = await io.queue(() => anyway(io, (f) => io.bookingWrite(method, '/v1/bookings/' + enc(b.id) + '/upgrades' + tail, bkRef(b), { ...body, ...f })));
    io.wrote('booking');
    return j || {};
  } catch (e) {
    if (!(e as { declined?: boolean })?.declined) io.fail(title, e);
    return null;
  }
}
/** a new upgrade sale (POST …/upgrades, the whole item) or a changed one (PATCH …/upgrades/{id}, the changed fields); 'same' = nothing changed */
export async function saveUp(io: SaleIO, b: { id: string; version?: number | null }, item: UpItem, prev: UpRow | null): Promise<unknown | null | 'same'> {
  if (!prev) return upWrite(io, b, 'POST', '', item as unknown as Record<string, unknown>, 'Upgrade not saved');
  const d = upDiff(upItemOf(prev), item);
  if (!d) return 'same';
  return upWrite(io, b, 'PATCH', '/' + enc(String(prev.id || '')), d as Record<string, unknown>, 'Upgrade not saved');
}
export async function deleteUp(io: SaleIO, b: { id: string; version?: number | null }, upId: string): Promise<unknown | null> {
  return upWrite(io, b, 'DELETE', '/' + enc(upId), {}, 'Upgrade not deleted');
}

/** legacy pckSlipUpload (ops: laOpsAttachments.upload → POST /v1/attachments {filename, mime, data_b64}): the slip the sale will name,
    or null (legacy's alert said why) */
export async function uploadSlip(io: SaleIO, file: File): Promise<Slip | null> {
  const f = await slipFile(file);
  if ('big' in f) { io.alert('ไฟล์ "' + f.big + '" ใหญ่เกิน 6MB · ย่อ/บีบอัดก่อน'); return null; }
  try {
    const j = await io.post('/v1/attachments', { filename: f.name, mime: f.mime, data_b64: await readB64(f.blob) }) as { id: string; name?: string; filename?: string; mime?: string; size?: number };
    return { id: j.id, name: j.filename || j.name || f.name, mime: j.mime || f.mime, size: j.size || 0 };
  } catch (e) { io.alert('อัปโหลดไม่สำเร็จ: ' + ((e as Error)?.message || e)); return null; }
}
