import { describe, expect, it } from 'vitest';
import * as ID from './invDoc';
import { docPrintCss } from '../../core/legacyCss';

const HEAD: ID.InvHead = { seller: { name: 'S' }, contact: { name: 'C' }, bank: { bank: 'B' } };
const INV: ID.SrvInvoiceFull = { id: 'inv-1', number: 'INV-1', agent_id: 'a1', issued_at: '2026-12-01T03:00:00', due_at: '2026-12-15T03:00:00', vat_mode: 'include', vat_rate: 0.07, vat_amount: 65.42,
  net_amount: 934.58, subtotal: 1000, total: 1000, wht_amount: 30, paid: 600, refunded: 100, credited: 0, balance: 500,
  lines: [{ seq: 0, booking_id: 'srv-1', label: 'Similan', amount: 1000, discount: 0 }, { seq: 1, booking_id: 'srv-2', label: 'gone', amount: 5, removed_at: '2026-12-01' }],
  payments: [{ id: 'p1', amount: 400, method: 'transfer', paid_on: '2026-12-02' }, { id: 'p2', amount: 200, method: 'cash', recorded_at: '2026-12-03T01:00:00Z' }, { id: 'p3', amount: 9, method: 'card', deleted_at: 'x' }] };

describe('the invoice document (acctInvoiceDocHtml over ops/30 fromServerInvoice)', () => {
  it('words', () => {
    expect(ID.bahtText(3400)).toBe('Three Thousand Four Hundred Baht');
    expect(ID.bahtText(1021.5)).toBe('One Thousand Twenty-One Baht and Fifty Satang');
    expect(ID.bahtText(0)).toBe('Zero Baht');
  });
  it('the sheet: lines from the live lines and their bookings, VAT included, WHT and payment amount', () => {
    const d = ID.invoiceDoc(INV, { name: 'Sea', pay_type: 'invoice', company: { legal_name: 'Sea Co', tax_id: '123', address: 'Rd' } }, HEAD,
      { 'srv-1': ID.docBk({ id: 'srv-1', voucher_ref: 'VC1', lead_pax: 'Eve', trips: [{ service_date: '2026-12-05', pax_total: 2, route_id: 'r1' }] }) });
    expect([d.title, d.number, d.issued, d.due, d.accept, d.ref, d.customer, d.addr, d.tax, d.dear, d.receivedBy]).toEqual(['Invoice', 'INV-1', '01/12/2026', '15/12/2026', '-', '-', 'Sea Co', 'Rd', '123 (Head Office)', '-', 'Sea Co']);
    expect(d.rows).toEqual([{ n: 1, desc: 'Similan', vc: 'VC: VC1 · 05/12/2026', qty: '2.00', price: '500.00', disc: '0.00', vat: '7%', pre: '934.58' }]);
    expect([d.vatPct, d.net, d.vatAmt, d.total, d.wht, d.pay, d.words]).toEqual(['7', '934.58', '65.42', '1,000.00', '30.00', '970.00', 'One Thousand Baht']);
    const pf = ID.invoiceDoc({ ...INV, vat_amount: 0, lines: [{ booking_id: 'srv-9', amount: 300 }] }, { name: 'PF', pay_type: 'proforma' }, HEAD, { 'srv-9': null });
    expect([pf.title, pf.customer, pf.tax, pf.rows[0].desc, pf.rows[0].vc, pf.rows[0].vat, pf.rows[0].pre]).toEqual(['Pro Forma-Invoice', 'PF', '-', 'Item', 'VC: srv-9', '-', '300.00']);
  });
  it('the receipt: the live payments, what it received less returns, the balance', () => {
    const r = ID.receiptDoc(INV, { name: 'Sea', code: 'SEA' }, new Date('2026-12-02T05:00:00Z'));
    expect(r.rows.map((x) => [x.n, x.method, x.amount])).toEqual([[1, 'Bank transfer', '฿400'], [2, 'Cash', '฿200']]);
    expect([r.from, r.code, r.number, r.received, r.balance]).toEqual(['Sea', 'SEA', 'INV-1', '฿500', '฿500']);
    expect(ID.livePays(INV).length).toBe(2);
    expect(ID.receiptDoc({ ...INV, balance: 0 }, null).balance).toBe('');
  });
  it('the print rules, read out of legacy\'s _acctInjectPrintCSS and renamed', () => {
    const src = "function _acctInjectPrintCSS(){ const st=document.createElement('style'); st.textContent='@media print{body.acct-printing #acct-doc-modal{position:absolute !important}body.acct-printing #acct-doc-sheet{padding:14mm !important}}'; }";
    expect(docPrintCss(src)).toBe('@media print{body.bkvue-printing #bkvue-doc{position:absolute !important}body.bkvue-printing #bkvue-doc-sheet{padding:14mm !important}}');
    expect(docPrintCss('function x(){}')).toBe('');
  });
});
