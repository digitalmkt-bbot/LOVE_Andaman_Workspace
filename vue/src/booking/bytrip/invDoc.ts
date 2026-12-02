/* §vue7l · the Pay window's ดูเอกสาร: legacy's invoice document (08-app.js acctOpenDoc → acctInvoiceDocHtml / acctReceiptDocHtml, A4, browser
   print → PDF), read only, from the server's answers:
     the invoice       GET /v1/invoices/{id}  (number, issued / due / accept dates, ref, dear, remark, the live lines with their label, amount and
                       discount, VAT mode / rate / amount, net, WHT, total; paid / refunded / credited / balance and the payments for the receipt)
     the customer      GET /v1/agents/{id}    (name, code, pay type: Pro Forma-Invoice; company: legal name, address, tax id)
     the head          GET /v1/config/inv_cfg (seller, contact person, bank · the server fills legacy's INV_HEAD_DEF defaults)
     a line's booking  the day's booking, else GET /v1/bookings/{id} (VC code, first trip date, heads, lead) as ops/30 acctDocLineItems reads it
   Legacy's ✎ แก้ไขใบ (acctDocEdit: the header fields, line discounts and the invoice head, saved as you type) stays legacy's (↗).
   Pure: unit-tested in invDoc.test.ts. */

/** GET /v1/invoices/{id} · only what the document reads (invoices.ts invoiceView) */
export interface SrvInvoiceFull {
  id: string; number?: string | null; agent_id?: string | null; kind?: string | null; fee_type?: string | null;
  lines?: { seq?: number; booking_id?: string | null; label?: string | null; amount?: number; discount?: number | null; cot_date?: string | null; removed_at?: string | null }[];
  subtotal?: number; net_amount?: number | null; vat_mode?: string | null; vat_rate?: number | null; vat_amount?: number | null; wht_amount?: number | null; total?: number;
  issued_at?: string | null; due_at?: string | null; accept_at?: string | null; ref?: string | null; dear?: string | null; remark?: string | null;
  paid?: number; refunded?: number; credited?: number; balance?: number;
  payments?: { id: string; amount?: number; method?: string | null; paid_on?: string | null; recorded_at?: string | null; deleted_at?: string | null }[];
}
export interface DocAgent { name?: string | null; code?: string | null; pay_type?: string | null; company?: { legal_name?: string | null; tax_id?: string | null; address?: string | null } | null }
export interface InvHead { seller: Record<string, string>; contact: Record<string, string>; bank: Record<string, string> }
/** a line's booking as the document names it */
export interface DocBk { code: string; date: string; pax: number | ''; lead: string; route: string }
export const docBk = (b: { voucher_ref?: string | null; code?: string | null; external_id?: string | null; id: string; lead_pax?: string | null; trips?: { service_date?: string; pax_total?: number; route_id?: string }[] } | null): DocBk | null => {
  if (!b) return null;
  const t = (b.trips && b.trips[0]) || {};
  return { code: String(b.voucher_ref || b.code || b.external_id || b.id), date: String(t.service_date || ''), pax: t.pax_total != null ? +t.pax_total : '', lead: String(b.lead_pax || ''), route: String(t.route_id || '') };
};

/** legacy _acctBahtText: an amount in English words */
export function bahtText(n: number): string {
  n = Math.round((+n || 0) * 100) / 100; const baht = Math.floor(n), sat = Math.round((n - baht) * 100);
  const o = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const t = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const b3 = (x: number): string => { let s = ''; if (x >= 100) { s += o[Math.floor(x / 100)] + ' Hundred'; x %= 100; if (x) s += ' '; } if (x >= 20) { s += t[Math.floor(x / 10)]; x %= 10; if (x) s += '-' + o[x]; } else if (x > 0) s += o[x]; return s; };
  const w = (x: number): string => { if (x === 0) return 'Zero'; const u = ['', 'Thousand', 'Million', 'Billion']; let i = 0; const p: string[] = []; while (x > 0) { const c = x % 1000; if (c) p.unshift(b3(c) + (u[i] ? ' ' + u[i] : '')); x = Math.floor(x / 1000); i++; } return p.join(' '); };
  let s = w(baht) + ' Baht'; if (sat > 0) s += ' and ' + b3(sat) + ' Satang'; return s;
}
const f2 = (n: unknown): string => Number(Math.round((+(n as number) || 0) * 100) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const dmy = (s: string | null | undefined): string => { if (!s) return '-'; try { const d = new Date(s); const p = (x: number) => String(x).padStart(2, '0'); return p(d.getDate()) + '/' + p(d.getMonth() + 1) + '/' + d.getFullYear(); } catch { return String(s); } };

export interface DocRow { n: number; desc: string; vc: string; qty: string; price: string; disc: string; vat: string; pre: string }
export interface InvoiceDoc {
  title: string; number: string; issued: string; accept: string; due: string; ref: string;
  head: InvHead; customer: string; addr: string; tax: string; dear: string; receivedBy: string;
  rows: DocRow[]; vatPct: string; net: string; vatAmt: string; words: string; total: string; wht: string; pay: string; remark: string;
}
/** legacy acctInvoiceDocHtml (read mode) over ops/30 fromServerInvoice + acctDocLineItems · bks = the lines' bookings by server id */
export function invoiceDoc(inv: SrvInvoiceFull, agent: DocAgent | null, head: InvHead, bks: Record<string, DocBk | null>): InvoiceDoc {
  const ci = (agent && agent.company) || {};
  const rate = inv.vat_rate != null ? +inv.vat_rate || 0.07 : 0.07, vatAmount = +(inv.vat_amount || 0), hasVat = vatAmount > 0;
  const linePre = (amt: number): number => (!hasVat ? amt : (inv.vat_mode === 'include' ? amt / (1 + rate) : amt));
  const live = (inv.lines || []).filter((l) => l && !l.removed_at);
  const rows = live.map((l, i): DocRow => {
    const b = l.booking_id ? bks[l.booking_id] || null : null;
    const code = (b && b.code) || l.booking_id || (inv.fee_type ? 'FEE' : '');
    const date = (b && b.date) || l.cot_date || '';
    const qty = (b && b.pax && +b.pax) || 1, gross = +(l.amount || 0), price = qty ? gross / qty : gross;
    const dcut = +(l.discount || 0) || 0;
    return { n: i + 1, desc: String(l.label || (b ? b.route || 'Booking' : 'Item')), vc: code ? 'VC: ' + code + (date ? ' · ' + dmy(date) : '') : '', qty: f2(qty), price: f2(price), disc: f2(dcut),
      vat: hasVat ? Math.round(rate * 100) + '%' : '-', pre: f2(linePre(Math.max(0, gross - dcut))) };
  });
  const wht = +(inv.wht_amount || 0) || 0, total = +(inv.total || 0);
  const net = inv.net_amount != null ? +inv.net_amount : +(inv.subtotal || 0);
  return {
    title: agent && agent.pay_type === 'proforma' ? 'Pro Forma-Invoice' : 'Invoice', number: String(inv.number || ''), issued: dmy(inv.issued_at), accept: inv.accept_at || '-', due: dmy(inv.due_at), ref: inv.ref || '-',
    head, customer: String(ci.legal_name || (agent ? agent.name || '' : inv.agent_id || '')), addr: ci.address || '-', tax: ci.tax_id ? ci.tax_id + ' (Head Office)' : '-', dear: inv.dear || '-',
    receivedBy: String(ci.legal_name || (agent ? agent.name || '' : '')),
    rows, vatPct: String(Math.round(rate * 100)), net: f2(net || inv.subtotal), vatAmt: f2(vatAmount), words: bahtText(total), total: f2(total), wht: f2(wht), pay: f2(total - wht), remark: inv.remark || '',
  };
}

export interface ReceiptDoc { from: string; code: string; number: string; date: string; rows: { n: number; date: string; method: string; amount: string }[]; received: string; balance: string }
/** legacy acctReceiptDocHtml: the invoice's live payments (ops/30 SB_PAYMENTS, refunds left out), what it received, the balance */
export function receiptDoc(inv: SrvInvoiceFull, agent: DocAgent | null, now: Date = new Date()): ReceiptDoc {
  const fmt = (n: number): string => '฿' + Math.round(n || 0).toLocaleString();
  const dt = (s: string | null | undefined): string => { if (!s) return '—'; try { return new Date(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); } catch { return String(s); } };
  const ML: Record<string, string> = { transfer: 'Bank transfer', cash: 'Cash', card: 'Card' };
  const pays = livePays(inv);
  // ops/30 acctInvoicePaid: what the invoice received, payments less what was returned (the server's InvoiceBrief.received)
  const got = Math.max(0, Math.round(((+(inv.paid || 0)) - (+(inv.refunded || 0)) - (+(inv.credited || 0))) * 100) / 100), bal = +(inv.balance || 0);
  return { from: String(agent ? agent.name || '' : inv.agent_id || ''), code: String((agent && agent.code) || ''), number: String(inv.number || ''), date: dt(now.toISOString()),
    rows: pays.map((p, i) => ({ n: i + 1, date: dt(p.paid_on || p.recorded_at || ''), method: ML[String(p.method || 'transfer')] || String(p.method || 'transfer'), amount: fmt(+(p.amount || 0)) })),
    received: fmt(got), balance: bal > 0 ? fmt(bal) : '' };
}
export const livePays = (inv: SrvInvoiceFull | null): NonNullable<SrvInvoiceFull['payments']> => ((inv && inv.payments) || []).filter((p) => p && !p.deleted_at);
