/* §vue7e · the Pay chip's window on By trip (legacy bookingV2RowPayAction), from the server's answers, and its writes as
   ops/30-ops-money.js sends them:
     ออกใบแจ้งหนี้ / ออก Pro Forma   bookingV2PayDoCreate → POST /v1/invoices {agent_id, booking_ids:[id], kind:'booking'}
                                    (laOps.post in the queue; wrote('invoice-create'); refused: 'Could not issue invoice')
     บันทึกรับเงิน                   bookingV2PayDoRecord → POST /v1/invoices/{invoice_id}/payments {amount, method}
                                    (409 overpayment = legacy's question with the server's words, then again with overpay_anyway: true;
                                    wrote('invoice-payment'); refused: 'Could not record payment')
   The window shows the booking's live invoice (number, the server's state, total / paid / balance), else what is owed. After a yes the
   window draws the invoice the server answered and the tab reads the day again, as legacy draws the window again from its answer.
   §vue7h · แนบสลิปการรับเงินนี้ (ops/38 bookingV2PaySlipPick → attachSlip): each file goes up (POST /v1/attachments {filename, mime, data_b64})
   and becomes a slip of the booking (POST /v1/bookings/{id}/slips {attachment_id}; refused: 'Slip was not attached' and the file is deleted again,
   DELETE /v1/attachments/{id}); บันทึกรับเงิน then names them (slip_ids) and takes the booking-level links off again (DELETE
   /v1/bookings/{id}/slips/{slip}), as ops/30 bookingV2PayDoRecord does.
   Still legacy's (↗): the slip window (📎 สลิป, the Daily PFM slip manager pfmViewSlips) and the invoice document (acctOpenDoc).
   Pure readings + request builders: unit-tested in payDialog.test.ts. */
import { api } from '../../core/api';
import { readB64, slipFile } from '../../core/files';
import { owedOf, payLabel } from './money';
import type { SrvBooking, SrvInvoice } from './types';

const fmt = (n: number | null | undefined): string => '฿' + Math.round(+(n || 0)).toLocaleString('en-US');
/** legacy ACCT_STATE_CHIP over the server's invoice status (its invoiceState is legacy's acctInvoiceState) */
const CHIP: Record<string, [string, string, string]> = { issued: ['#FBF0DD', '#7A4A00', 'Awaiting payment'], partial: ['#E6F1FB', '#185FA5', 'Partly paid'], paid: ['#E1F5EE', '#0F6E56', 'Paid'], void: ['#F1EFE8', '#5F5E5A', 'Void'] };

export type PayBody =
  | { kind: 'b2c' }
  | { kind: 'none'; b2cLine: string; owed: string; create: string }
  | { kind: 'inv'; invId: string; number: string; chip: [string, string, string]; total: string; paid: string; balance: string; bal: number };
export interface PayView { title: string; sub: string; body: PayBody }

/** legacy bookingV2RowPayAction's window · inv = the invoice the server last answered for it, else the booking's own */
export function payView(b: SrvBooking, agent: { name: string; payType?: string | null } | null, inv?: SrvInvoice | null): PayView {
  const title = 'การชำระเงิน · ' + (b.code || b.external_id || b.id);
  const sub = agent ? agent.name + ' · ' + payLabel(agent.payType) : '—';
  if (!b.agent_id) return { title, sub, body: { kind: 'b2c' } };
  const iv = inv !== undefined ? inv : (b.invoice && b.invoice.id && b.invoice.status !== 'void' ? b.invoice : null);
  if (!iv) {
    const ps = b.agent_id === 'a_b2c' ? String(b.payment_paid_status || '') : '';
    const lbl = ({ paid: 'ชำระครบแล้ว', deposit: 'มัดจำ/ชำระบางส่วน', unpaid: 'ยังไม่ชำระ' } as Record<string, string>)[ps] || ps;
    return { title, sub, body: { kind: 'none', b2cLine: ps ? 'B2C · ' + lbl + ' · รับแล้ว ' + fmt(b.payment_paid) : '',
      owed: 'ยังไม่ได้ออกใบแจ้งหนี้ · ยอด ' + fmt(owedOf(b)), create: 'ออก' + (agent?.payType === 'proforma' ? ' Pro Forma' : 'ใบแจ้งหนี้') } };
  }
  const bal = +(iv.balance || 0);
  return { title, sub, body: { kind: 'inv', invId: iv.id, number: String(iv.number || ''), chip: CHIP[String(iv.status || '')] || CHIP.issued,
    total: fmt(iv.total), paid: fmt(iv.paid), balance: fmt(bal), bal } };
}

/** ops/30 toCreateInvoiceBody(agentId, [bkId], {kind:'booking'}) */
export const createBody = (b: SrvBooking): { agent_id: string; booking_ids: string[]; kind: 'booking' } => ({ agent_id: String(b.agent_id || ''), booking_ids: [b.id], kind: 'booking' });
/** ops/30 toPaymentBody (the window's amount and method; ops/30 normalizes the method, these three pass as they are) */
export function paymentBody(amount: unknown, method: string, slipIds: string[] = []): { amount: number; method: string; slip_ids?: string[] } | { alert: string } {
  const a = +String(amount ?? '').trim() || 0;
  if (a <= 0) return { alert: 'ใส่จำนวนเงิน' };
  const b: { amount: number; method: string; slip_ids?: string[] } = { amount: Math.round(a * 100) / 100, method: method || 'transfer' };
  if (slipIds.length) b.slip_ids = slipIds.filter(Boolean);
  return b;
}
export const paymentsPath = (invId: string): string => '/v1/invoices/' + encodeURIComponent(invId) + '/payments';

/** what the writes need from the page · swapped in unit tests */
export interface PayIO {
  post(path: string, body?: unknown): Promise<unknown>;
  del(path: string): Promise<unknown>;
  queue<T>(fn: () => Promise<T>): Promise<T>;
  fail(title: string, e: unknown): void;
  wrote(kind: string): void;
  confirm(msg: string): boolean;
  alert(msg: string): void;
}
export function pageIO(): PayIO {
  return { post: (p, b) => api.post(p, b), del: (p) => api.del(p), queue: (fn) => api.queue(fn), fail: (t, e) => api.fail(t, e), wrote: (k) => api.wrote(k),
    confirm: (m) => window.confirm(m), alert: (m) => window.alert(m) };
}
/** ops/30 bookingV2PayDoCreate: the invoice the server issued, or null (refused) */
export async function createInvoice(io: PayIO, b: SrvBooking): Promise<SrvInvoice | null> {
  if (!b.agent_id) return null;
  try {
    const inv = await io.queue(() => io.post('/v1/invoices', createBody(b))) as SrvInvoice;
    io.wrote('invoice-create');
    return inv || null;
  } catch (e) { io.fail('Could not issue invoice', e); return null; }
}
/** ops/30 bookingV2PayDoRecord (recordPaymentServer with O.anyway {overpayment: overpay_anyway}): the invoice answered, or null */
export async function recordPayment(io: PayIO, invId: string, amount: unknown, method: string, slips: PaySlip[] = [], bkId = ''): Promise<SrvInvoice | null> {
  const b = paymentBody(amount, method, slips.map((s) => s.id));
  if ('alert' in b) { io.alert(b.alert); return null; }
  const send = async (extra: Record<string, boolean>): Promise<unknown> => {
    try { return await io.post(paymentsPath(invId), { ...b, ...extra }); } catch (e) {
      const r = e as { status?: number; code?: string; message?: string };
      if (r && r.status === 409 && r.code === 'overpayment' && !extra.overpay_anyway) {
        if (!io.confirm(String(r.message || ''))) throw Object.assign(e as object, { declined: true });
        return send({ ...extra, overpay_anyway: true });
      }
      throw e;
    }
  };
  try {
    const inv = await io.queue(() => send({})) as SrvInvoice;
    io.wrote('invoice-payment');
    // the slips are the payment's now: their booking-level links come off (a failure only warns, as ops/30)
    if (bkId) await Promise.all(slips.filter((s) => s.slipId).map((s) => io.del('/v1/bookings/' + encodeURIComponent(bkId) + '/slips/' + encodeURIComponent(s.slipId!)).catch((e) => { console.warn('[laVue] booking slip link not removed · ' + ((e as Error)?.message || e)); })));
    return inv || null;
  } catch (e) {
    if (!(e as { declined?: boolean })?.declined) io.fail('Could not record payment', e);
    return null;
  }
}

/** a slip attached in the window: the file (id) and its booking-level link (slipId) */
export interface PaySlip { id: string; name: string; mime: string; size: number; slipId?: string }
/** legacy bookingV2PaySlipList */
export const slipList = (L: PaySlip[]): string => (L.length ? L.map((x) => '✓ ' + String(x.name || 'slip').replace(/[<>&"]/g, '')).join(' · ') : 'ยังไม่ได้แนบ');
/** ops/38 attachSlip: the file up, then linked to the booking · null when refused (legacy's toast / alert said why) */
export async function attachSlip(io: PayIO, bkId: string, file: File): Promise<PaySlip | null> {
  const f = await slipFile(file);
  if ('big' in f) { io.alert('File "' + f.big + '" is over 6MB'); return null; }
  let meta: { id: string; name?: string; filename?: string; mime?: string; size?: number };
  try { meta = await io.post('/v1/attachments', { filename: f.name, mime: f.mime, data_b64: await readB64(f.blob) }) as typeof meta; } catch (e) { io.fail('Slip upload failed', e); return null; }
  try {
    const row = await io.post('/v1/bookings/' + encodeURIComponent(bkId) + '/slips', { attachment_id: meta.id }) as { id?: string } | null;
    return { id: meta.id, name: meta.filename || meta.name || f.name, mime: meta.mime || f.mime, size: meta.size || 0, slipId: (row && row.id) || undefined };
  } catch (e) {
    io.fail('Slip was not attached', e);
    await io.del('/v1/attachments/' + encodeURIComponent(meta.id)).catch(() => null);
    return null;
  }
}
