/* §vue7l · the Pay window's 📎 สลิป: legacy's Daily PFM slip manager (08-app.js pfmViewSlips → pfmSlipsRender) as ops/38-ops-attachments.js
   runs it on operation-backend, from the server's answers only:
     the list      ops/38 syncSlipView: every live payment of the booking's invoice with its slips (GET /v1/invoices/{id}: payments[].slips are
                   {id, name, mime, size}; amount / recorded_at / recorded_by of the payment), then the booking's own slips not already on a
                   payment (GET /v1/bookings/{id}: slips[] = {id, attachment_id, added_at, added_by} · amount 0, "แนบเพิ่มภายหลัง").
                   GAP: the server keeps no file name / type / size for a booking slip (its slips[] names the attachment only, GET
                   /v1/attachments/{id} answers the file itself). Legacy remembers the upload's own name for the session (ops/38 slipMeta);
                   Vue keeps nothing in the browser, so a booking slip shows as legacy shows one it does not know: "slip", the FILE box.
     แนบไฟล์ / แคปจอ / วาง (Ctrl+V)   ops/38 pfmSlipsAttach → attachSlip: the file up (POST /v1/attachments {filename, mime, data_b64}), then a slip of
                   the booking (POST /v1/bookings/{id}/slips {attachment_id}; refused: 'Slip was not attached' and DELETE /v1/attachments/{id})
                   · payDialog.ts attachSlip, the same steps as the Pay window's แนบสลิปการรับเงินนี้.
     ลบ            ops/38 pfmSlipDelete: 'Delete this slip permanently?', then
                   a booking slip: DELETE /v1/bookings/{id}/slips/{slip_id} (404 = already gone), then DELETE /v1/attachments/{id}
                     (refused: 'Slip was not deleted' / 'Slip file was not deleted');
                   a payment's slip: DELETE /v1/invoices/{inv}/payments/{pay}/slips/{att} in the queue (ops/30 removePaymentSlipServer,
                     wrote('invoice-payment'); refused: 'Payment slip was not removed'), then DELETE /v1/attachments/{id}.
   After each yes the window reads both again and the tab is told (wrote). Pure readings + writes: unit-tested in slips.test.ts. */
import { api } from '../../core/api';
import { attachSlip, type PayIO } from './payDialog';

/** a payment of the invoice as GET /v1/invoices/{id} answers it (operations.ts fullInvoice · invoices.ts invoiceView) */
export interface SrvPayment {
  id: string; amount?: number; method?: string | null; paid_on?: string | null; recorded_at?: string | null; recorded_by?: string | null;
  deleted_at?: string | null; slips?: { id: string; name?: string | null; mime?: string | null; size?: number | null }[];
}
/** a booking slip (money.ts POST /v1/bookings/{id}/slips): the attachment it names, no file name */
export interface SrvBkSlip { id: string; attachment_id: string; added_at?: string | null; added_by?: string | null }

/** one slip on screen (legacy b.paymentSlips as syncSlipView builds it) */
export interface SlipRow {
  id: string; name: string; mime: string; size: number; kind: 'payment' | 'booking'; amount: number; at: string; by: string;
  paymentId?: string; slipId?: string;
}

/** ops/38 syncSlipView over the server's two lists · the invoice's live payments first, then the booking's own slips */
export function slipRows(bkSlips: SrvBkSlip[] | null | undefined, payments: SrvPayment[] | null | undefined): SlipRow[] {
  const out: SlipRow[] = [];
  (payments || []).filter((p) => p && !p.deleted_at).forEach((p) => (p.slips || []).forEach((s) => {
    if (s && s.id) out.push({ id: s.id, name: String(s.name || ''), mime: String(s.mime || ''), size: +(s.size || 0), kind: 'payment', amount: +(p.amount || 0), at: String(p.recorded_at || ''), by: String(p.recorded_by || ''), paymentId: p.id });
  }));
  const onPay = new Set(out.map((x) => x.id));
  (bkSlips || []).forEach((s) => {
    if (!s || !s.attachment_id || onPay.has(s.attachment_id)) return;
    out.push({ id: s.attachment_id, slipId: s.id, name: '', mime: '', size: 0, kind: 'booking', amount: 0, at: String(s.added_at || ''), by: String(s.added_by || '') });
  });
  return out;
}

/** legacy bookingV2PaySlipBtn: the Pay window's button (its words and colours by the count) */
export function slipBtn(n: number): { text: string; style: string } {
  return { text: '📎 สลิป' + (n ? ' (' + n + ')' : ' · แนบ'),
    style: 'background:' + (n ? '#fff' : '#F6FAFE') + ';border:1px solid ' + (n ? 'var(--fd-line)' : '#CFE0EF') + ';color:' + (n ? 'var(--fd-ink)' : '#185FA5') + ';font-family:inherit;font-size:12px;font-weight:600;padding:9px 14px;border-radius:9px;cursor:pointer' };
}

const kB = (n: number): string => { n = +n || 0; return n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : (n >= 1024 ? Math.round(n / 1024) + ' KB' : n + ' B'); };
const ext = (nm: string): string => { const m = String(nm || '').match(/\.([A-Za-z0-9]{1,6})$/); return m ? m[1].toUpperCase() : 'FILE'; };
/** legacy _bkV2IsMac (the empty box's screenshot keys) */
export function isMac(): boolean {
  try { const n = navigator as Navigator & { userAgentData?: { platform?: string } }; const p = (n.userAgentData && n.userAgentData.platform) || n.platform || n.userAgent || ''; return /mac|iphone|ipad|ipod/i.test(p); } catch { return true; }
}

export interface SlipCard { id: string; name: string; prev: 'img' | 'pdf' | 'file'; ext: string; amount: string; meta: string[] }
export interface SlipsVM { title: string; sub: string; one: boolean; cards: SlipCard[]; shot: string; paste: string }
/** legacy pfmSlipsRender's words · b = the booking (lead, voucher / code) */
export function slipsVM(b: { lead_pax?: string | null; voucher_ref?: string | null; external_id?: string | null; code?: string | null; id: string }, rows: SlipRow[], mac = isMac()): SlipsVM {
  const tot = rows.reduce((s, x) => s + (+x.amount || 0), 0);
  const cards = rows.map((s): SlipCard => {
    const isImg = /^image\//.test(s.mime), isPdf = /pdf/i.test(s.mime) || /\.pdf$/i.test(s.name || '');
    let when = ''; try { if (s.at) when = new Date(s.at).toLocaleString('th-TH', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch { when = ''; }
    const amt = +s.amount || 0;
    return { id: s.id, name: s.name || 'slip', prev: isImg ? 'img' : isPdf ? 'pdf' : 'file', ext: ext(s.name), amount: amt > 0 ? '฿' + amt.toLocaleString() : '',
      meta: [when, s.by, s.size ? kB(s.size) : ''].filter(Boolean) };
  });
  return { title: 'สลิปการชำระเงิน' + (rows.length ? ' · ' + rows.length + ' ไฟล์' : ''),
    sub: (b.lead_pax || '') + ' · ' + (b.voucher_ref || b.external_id || b.id) + (tot > 0 ? ' · รวม ฿' + tot.toLocaleString() : ''),
    one: rows.length === 1, cards, shot: mac ? 'Cmd+Shift+4' : 'Win+Shift+S', paste: mac ? 'Cmd+V' : 'Ctrl+V' };
}
/** legacy laOpsAttachments.viewUrl: a placeholder ops/38 fills with the file (the token goes with laOpsFetch, never in a URL) */
export const viewUrl = (id: string): string => 'about:blank#la-attachment-' + encodeURIComponent(id);

/** the two server lists behind the window · invId = the booking's live invoice (none: only the booking's slips) */
export interface SlipsIO extends PayIO { get(path: string): Promise<unknown> }
export function slipsIO(base: PayIO): SlipsIO { return { ...base, get: (p) => api.get(p) }; }
export async function loadSlips(io: SlipsIO, bkId: string, invId: string | null): Promise<{ rows: SlipRow[]; bk: Record<string, unknown> | null; payments: SrvPayment[] }> {
  const [bk, inv] = await Promise.all([
    io.get('/v1/bookings/' + encodeURIComponent(bkId)).catch(() => null) as Promise<{ slips?: SrvBkSlip[] } | null>,
    invId ? io.get('/v1/invoices/' + encodeURIComponent(invId)).catch(() => null) as Promise<{ payments?: SrvPayment[] } | null> : Promise.resolve(null),
  ]);
  const payments = (inv && inv.payments) || [];
  return { rows: slipRows(bk && bk.slips, payments), bk: bk as Record<string, unknown> | null, payments };
}

/** ops/38 pfmSlipsAttach (each file as attachSlip sends it) · true when the slip is on the server */
export async function addSlip(io: PayIO, bkId: string, file: File): Promise<boolean> {
  const s = await attachSlip(io, bkId, file);
  if (s) io.wrote('booking-slip');
  return !!s;
}

/** ops/38 pfmSlipDelete · true when the slip came off (the window reads again) */
export async function removeSlip(io: PayIO, bkId: string, invId: string | null, row: SlipRow, bkSlips: SrvBkSlip[], payments: SrvPayment[]): Promise<boolean> {
  const file = (): Promise<unknown> => io.del('/v1/attachments/' + encodeURIComponent(row.id));
  const direct = (bkSlips || []).find((s) => s && s.attachment_id === row.id);
  if (direct) {
    if (!io.confirm('Delete this slip permanently?')) return false;
    try { await io.del('/v1/bookings/' + encodeURIComponent(bkId) + '/slips/' + encodeURIComponent(direct.id)); } catch (e) {
      if ((e as { status?: number })?.status === 404) { io.wrote('booking-slip'); await file().catch(() => null); return true; }   // the server no longer has it: show what it has
      io.fail('Slip was not deleted', e); return false;
    }
    io.wrote('booking-slip');
    await file().catch((e) => io.fail('Slip file was not deleted', e));
    return true;
  }
  const pay = (payments || []).filter((p) => p && !p.deleted_at).find((p) => (p.slips || []).some((s) => s && s.id === row.id));
  if (!pay || !invId) { io.alert('This slip is not on the booking or an invoice payment, so it cannot be removed here.'); return false; }
  if (!io.confirm('Delete this slip permanently?')) return false;
  try {
    await io.queue(() => io.del('/v1/invoices/' + encodeURIComponent(invId) + '/payments/' + encodeURIComponent(pay.id) + '/slips/' + encodeURIComponent(row.id)));
  } catch (e) { io.fail('Payment slip was not removed', e); return false; }
  io.wrote('invoice-payment');
  await file().catch((e) => io.fail('Slip file was not deleted', e));
  return true;
}
