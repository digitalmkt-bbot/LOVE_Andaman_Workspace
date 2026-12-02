import { describe, expect, it } from 'vitest';
import * as PD from './payDialog';
import type { SrvBooking } from './types';

const bk = (o: Partial<SrvBooking> = {}): SrvBooking => ({ id: 'srv-1', external_id: 'BK-1', code: 'BK-1', status: 'confirmed', agent_id: 'a1', total: 3000, owed: 3250, trips: [], ...o });
const inv = (o: object = {}) => ({ id: 'inv1', number: 'INV-1', status: 'partial', total: 3250, paid: 1000, balance: 2250, ...o });
const AG = { name: 'Sea Tours', payType: 'invoice' };

describe('the pay window (legacy bookingV2RowPayAction)', () => {
  it('a booking with no agent, no invoice yet, an invoice', () => {
    expect(PD.payView(bk({ agent_id: null }), null)).toEqual({ title: 'การชำระเงิน · BK-1', sub: '—', body: { kind: 'b2c' } });
    expect(PD.payView(bk(), AG)).toEqual({ title: 'การชำระเงิน · BK-1', sub: 'Sea Tours · Invoice',
      body: { kind: 'none', b2cLine: '', owed: 'ยังไม่ได้ออกใบแจ้งหนี้ · ยอด ฿3,250', create: 'ออกใบแจ้งหนี้' } });
    expect((PD.payView(bk(), { name: 'PF', payType: 'proforma' }).body as { create: string }).create).toBe('ออก Pro Forma');
    expect(PD.payView(bk({ invoice: inv() }), AG).body).toEqual({ kind: 'inv', invId: 'inv1', number: 'INV-1', chip: ['#E6F1FB', '#185FA5', 'Partly paid'], total: '฿3,250', paid: '฿1,000', balance: '฿2,250', bal: 2250 });
    expect((PD.payView(bk({ invoice: inv({ status: 'void' }) }), AG).body).kind).toBe('none');   // a void invoice is none
    // the invoice the server last answered wins over the booking's own until the day is read again
    expect((PD.payView(bk(), AG, inv({ status: 'paid', paid: 3250, balance: 0 })).body as { chip: string[] }).chip[2]).toBe('Paid');
  });
  it('a Love Kingdom booking with no invoice shows what the order received', () => {
    const v = PD.payView(bk({ agent_id: 'a_b2c', payment_paid_status: 'deposit', payment_paid: 500 }), { name: 'Love Kingdom', payType: 'cot' });
    expect(v.body).toMatchObject({ kind: 'none', b2cLine: 'B2C · มัดจำ/ชำระบางส่วน · รับแล้ว ฿500' });
  });
  it('the bodies', () => {
    expect(PD.createBody(bk())).toEqual({ agent_id: 'a1', booking_ids: ['srv-1'], kind: 'booking' });
    expect(PD.paymentBody('0', 'cash')).toEqual({ alert: 'ใส่จำนวนเงิน' });
    expect(PD.paymentBody(600.456, 'card')).toEqual({ amount: 600.46, method: 'card' });
    expect(PD.paymentsPath('inv 1')).toBe('/v1/invoices/inv%201/payments');
  });
});

describe('the pay window\'s writes (ops/30 bookingV2PayDoCreate / bookingV2PayDoRecord)', () => {
  const io = (answer: (p: string, b: Record<string, unknown>) => unknown) => {
    const log: string[] = [], toasts: string[] = []; let yes = true;
    const o: PD.PayIO & { log: string[]; toasts: string[]; no: () => void } = {
      log, toasts, no: () => { yes = false; },
      post: async (p, b) => { log.push('POST ' + p + ' ' + JSON.stringify(b)); const r = answer(p, b as Record<string, unknown>); if (r instanceof Error) throw r; return r; },
      del: async (p) => { log.push('DELETE ' + p); return null; },
      queue: (fn) => fn(), fail: (t) => { toasts.push('fail ' + t); }, wrote: (k) => { log.push('wrote ' + k); },
      confirm: (m) => { log.push('ask ' + m); return yes; }, alert: (m) => { log.push('alert ' + m); },
    };
    return o;
  };
  const err = (status: number, code: string, message: string) => Object.assign(new Error(message), { status, code });
  it('issue the invoice · a refusal', async () => {
    const a = io(() => inv({ status: 'issued' }));
    expect((await PD.createInvoice(a, bk()))?.number).toBe('INV-1');
    expect(a.log).toEqual(['POST /v1/invoices {"agent_id":"a1","booking_ids":["srv-1"],"kind":"booking"}', 'wrote invoice-create']);
    const r = io(() => err(403, 'forbidden', 'No'));
    expect(await PD.createInvoice(r, bk())).toBeNull();
    expect([r.log.length, r.toasts]).toEqual([1, ['fail Could not issue invoice']]);
  });
  it('record a payment · overpaid asks and resends · Cancel · no amount', async () => {
    const a = io(() => inv({ status: 'paid' }));
    expect((await PD.recordPayment(a, 'inv1', '2250', 'cash'))?.status).toBe('paid');
    expect(a.log).toEqual(['POST /v1/invoices/inv1/payments {"amount":2250,"method":"cash"}', 'wrote invoice-payment']);
    const over = (b: Record<string, unknown>) => (b.overpay_anyway ? inv({ status: 'paid' }) : err(409, 'overpayment', 'Paid more. Save anyway?'));
    const o = io((p, b) => over(b));
    expect((await PD.recordPayment(o, 'inv1', 3000, 'transfer'))?.status).toBe('paid');
    expect(o.log).toEqual(['POST /v1/invoices/inv1/payments {"amount":3000,"method":"transfer"}', 'ask Paid more. Save anyway?',
      'POST /v1/invoices/inv1/payments {"amount":3000,"method":"transfer","overpay_anyway":true}', 'wrote invoice-payment']);
    const c = io((p, b) => over(b)); c.no();
    expect(await PD.recordPayment(c, 'inv1', 3000, 'transfer')).toBeNull();
    expect([c.log.length, c.toasts]).toEqual([2, []]);
    const z = io(() => ({}));
    expect(await PD.recordPayment(z, 'inv1', '', 'cash')).toBeNull();
    expect(z.log).toEqual(['alert ใส่จำนวนเงิน']);
  });
});
