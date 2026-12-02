import { describe, expect, it } from 'vitest';
import * as SL from './slips';
import type { PayIO } from './payDialog';

const PAYS: SL.SrvPayment[] = [
  { id: 'p1', amount: 400, recorded_at: '2026-12-01T03:00:00Z', recorded_by: 'Nok', slips: [{ id: 'att-1', name: 'slip.png', mime: 'image/png', size: 2048 }] },
  { id: 'p0', amount: 50, deleted_at: '2026-12-01T04:00:00Z', slips: [{ id: 'att-9', name: 'gone.png', mime: 'image/png', size: 1 }] },
];
const BKS: SL.SrvBkSlip[] = [{ id: 'bs-1', attachment_id: 'att-2', added_at: '2026-12-01T05:00:00Z', added_by: 'Ann' }, { id: 'bs-2', attachment_id: 'att-1' }];

describe('the slip list (ops/38 syncSlipView)', () => {
  it('the live payments\' slips first, then the booking\'s own not already on a payment', () => {
    const r = SL.slipRows(BKS, PAYS);
    expect(r.map((x) => [x.id, x.kind, x.amount, x.name, x.slipId || x.paymentId])).toEqual([['att-1', 'payment', 400, 'slip.png', 'p1'], ['att-2', 'booking', 0, '', 'bs-1']]);
    expect(SL.slipRows(null, null)).toEqual([]);
  });
  it('the Pay window\'s button (bookingV2PaySlipBtn)', () => {
    expect(SL.slipBtn(0).text).toBe('📎 สลิป · แนบ');
    expect(SL.slipBtn(2).text).toBe('📎 สลิป (2)');
    expect(SL.slipBtn(0).style).toContain('background:#F6FAFE');
    expect(SL.slipBtn(1).style).toContain('background:#fff');
  });
  it('the window\'s words (pfmSlipsRender): an unnamed booking slip is "slip" in the FILE box', () => {
    const vm = SL.slipsVM({ id: 'srv-1', lead_pax: 'Eve', voucher_ref: 'VC1' }, SL.slipRows(BKS, PAYS), false);
    expect(vm.title).toBe('สลิปการชำระเงิน · 2 ไฟล์');
    expect(vm.sub).toBe('Eve · VC1 · รวม ฿400');
    expect(vm.cards.map((c) => [c.name, c.prev, c.ext, c.amount])).toEqual([['slip.png', 'img', 'PNG', '฿400'], ['slip', 'file', 'FILE', '']]);
    expect(vm.cards[0].meta.slice(1)).toEqual(['Nok', '2 KB']);
    expect([vm.shot, vm.paste, vm.one]).toEqual(['Win+Shift+S', 'Ctrl+V', false]);
    const e = SL.slipsVM({ id: 'srv-1', external_id: 'BK-1' }, [], true);
    expect([e.title, e.sub, e.shot, e.paste]).toEqual(['สลิปการชำระเงิน', ' · BK-1', 'Cmd+Shift+4', 'Cmd+V']);
  });
});

describe('the slip window\'s writes (ops/38 pfmSlipsAttach / pfmSlipDelete)', () => {
  const io = (answer: (m: string, p: string) => unknown = () => ({})) => {
    const log: string[] = [], toasts: string[] = []; let yes = true;
    const o: PayIO & { log: string[]; toasts: string[]; no: () => void } = {
      log, toasts, no: () => { yes = false; },
      post: async (p, b) => { log.push('POST ' + p + ' ' + JSON.stringify(b)); const r = answer('POST', p); if (r instanceof Error) throw r; return r; },
      del: async (p) => { log.push('DELETE ' + p); const r = answer('DELETE', p); if (r instanceof Error) throw r; return r; },
      queue: (fn) => fn(), fail: (t) => { toasts.push('fail ' + t); }, wrote: (k) => { log.push('wrote ' + k); },
      confirm: (m) => { log.push('ask ' + m); return yes; }, alert: (m) => { log.push('alert ' + m); },
    };
    return o;
  };
  const rows = SL.slipRows(BKS, PAYS);
  it('a booking slip: the question, its link off, then the file', async () => {
    const o = io();
    expect(await SL.removeSlip(o, 'srv-1', 'inv-1', rows[1], BKS, PAYS)).toBe(true);
    expect(o.log).toEqual(['ask Delete this slip permanently?', 'DELETE /v1/bookings/srv-1/slips/bs-1', 'wrote booking-slip', 'DELETE /v1/attachments/att-2']);
  });
  it('a payment\'s slip: the question, DELETE …/payments/{p}/slips/{att} (wrote invoice-payment), then the file', async () => {
    const o = io();
    expect(await SL.removeSlip(o, 'srv-1', 'inv-1', rows[0], [BKS[0]], PAYS)).toBe(true);
    expect(o.log).toEqual(['ask Delete this slip permanently?', 'DELETE /v1/invoices/inv-1/payments/p1/slips/att-1', 'wrote invoice-payment', 'DELETE /v1/attachments/att-1']);
  });
  it('No on the question sends nothing; a refusal is the red toast and nothing else', async () => {
    const o = io(); o.no();
    expect(await SL.removeSlip(o, 'srv-1', 'inv-1', rows[1], BKS, PAYS)).toBe(false);
    expect(o.log).toEqual(['ask Delete this slip permanently?']);
    const r = io((m, p) => (/slips/.test(p) ? Object.assign(new Error('no'), { status: 409 }) : {}));
    expect(await SL.removeSlip(r, 'srv-1', 'inv-1', rows[1], BKS, PAYS)).toBe(false);
    expect(r.toasts).toEqual(['fail Slip was not deleted']);
    expect(r.log.filter((x) => /attachments/.test(x))).toEqual([]);
    const g = io((m, p) => (/slips/.test(p) ? Object.assign(new Error('gone'), { status: 404 }) : {}));
    expect(await SL.removeSlip(g, 'srv-1', 'inv-1', rows[1], BKS, PAYS)).toBe(true);
    expect(g.toasts).toEqual([]);
    const pr = io((m, p) => (/payments/.test(p) ? new Error('no') : {}));
    expect(await SL.removeSlip(pr, 'srv-1', 'inv-1', rows[0], [], PAYS)).toBe(false);
    expect(pr.toasts).toEqual(['fail Payment slip was not removed']);
  });
  it('a slip on neither list: legacy\'s alert', async () => {
    const o = io();
    expect(await SL.removeSlip(o, 'srv-1', 'inv-1', { ...rows[0], id: 'att-x' }, [], PAYS)).toBe(false);
    expect(o.log).toEqual(['alert This slip is not on the booking or an invoice payment, so it cannot be removed here.']);
  });
});
