<!-- §vue7l · the Pay window's ดูเอกสาร: legacy's invoice document window (08-app.js acctOpenDoc: acctInvoiceDocHtml / acctReceiptDocHtml in read
     mode, their markup, inline styles and words) over the server's answers (invDoc.ts). พิมพ์ / PDF prints the sheet as acctPrintDoc does
     (legacy's print rules, read out of _acctInjectPrintCSS and renamed to this window: core/legacyCss.ts docPrintCss). ✎ แก้ไขใบ (the
     header fields, discounts and invoice head saved as typed) is legacy's (↗ opens legacy By trip on this day). -->
<script setup lang="ts">
import { onBeforeUnmount } from 'vue';
import { docPrintCss } from '../../core/legacyCss';
import type { InvoiceDoc, ReceiptDoc } from './invDoc';

const props = defineProps<{ mode: 'invoice' | 'receipt'; doc: InvoiceDoc | null; rec: ReceiptDoc | null; hasPay: boolean }>();
const emit = defineEmits<{ (e: 'close'): void; (e: 'mode', m: 'invoice' | 'receipt'): void; (e: 'legacy', what: string): void }>();
const css = docPrintCss();
const logo = (() => { try { return typeof window.LA_LOGO_FULL === 'string' ? window.LA_LOGO_FULL : ''; } catch { return ''; } })();
/** legacy acctPrintDoc: the page prints only this sheet while body carries the class */
let done: (() => void) | null = null;
function print(): void {
  document.body.classList.add('bkvue-printing');
  done = () => { document.body.classList.remove('bkvue-printing'); window.removeEventListener('afterprint', done!); done = null; };
  window.addEventListener('afterprint', done);
  setTimeout(() => window.print(), 50);
}
onBeforeUnmount(() => { if (done) done(); });
function onClick(ev: MouseEvent): void { if (ev.target === ev.currentTarget) emit('close'); }
const IPH = '<path d="M5 4h4l2 5-3 2a14 14 0 0 0 6 6l2-3 5 2v4a2 2 0 0 1-2 2A18 18 0 0 1 3 6a2 2 0 0 1 2-2"/>';
const IML = '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>';
const ISUM = '<path d="M9 5h6M9 9h6M9 13h4"/><rect x="4" y="3" width="16" height="18" rx="2"/>';
const ICARD = '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>';
const ICHAT = '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>';
const ISHIELD = '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>';
const LAB = 'font-size:11px;color:#1a1a1a;font-weight:700;white-space:nowrap;vertical-align:top;padding:1px 12px 1px 0';
const VAL = 'font-size:11px;color:#333';
const SHADE = '#EEF0FB';
const THR = 'padding:9px 8px;text-align:right;font-size:10.5px;font-weight:700;color:#1a1a1a';
const TD = 'padding:10px 8px;text-align:right;font-variant-numeric:tabular-nums;font-size:11.5px;vertical-align:top';
const RTH = 'padding:7px 6px;text-align:left;font-size:9.5px;color:#999;text-transform:uppercase';
const BTN = 'background:#fff;border:1px solid #d9d9d9;color:#333;font-family:inherit;font-size:12px;padding:8px 14px;border-radius:9px;cursor:pointer';
void props;
</script>

<template>
  <Teleport to="body">
    <div id="bkvue-doc" data-vue-doc="1" style="position:fixed;inset:0;z-index:10000;background:rgba(15,20,25,.5);overflow:auto;padding:24px" @click="onClick">
      <component :is="'style'">{{ css }}</component>
      <div style="max-width:210mm;margin:0 auto">
        <div class="acct-doc-actions" style="display:flex;justify-content:flex-end;gap:8px;margin-bottom:10px">
          <button :style="BTN" @click="emit('close')">ปิด</button>
          <button v-if="mode !== 'receipt'" data-doc="edit" title="opens legacy By trip" :style="BTN" @click="emit('legacy', 'invoice edit')">&#9998; แก้ไขใบ ↗</button>
          <button v-if="mode === 'receipt'" data-doc="invoice" :style="BTN" @click="emit('mode', 'invoice')">ดูใบแจ้งหนี้</button>
          <button v-else-if="hasPay" data-doc="receipt" :style="BTN" @click="emit('mode', 'receipt')">ดูใบเสร็จ</button>
          <button data-doc="print" style="background:#1683C7;color:#fff;border:none;font-family:inherit;font-size:12px;font-weight:600;padding:8px 16px;border-radius:9px;cursor:pointer" @click="print">พิมพ์ / PDF</button>
        </div>
        <div id="bkvue-doc-sheet" style="width:210mm;min-height:297mm;box-sizing:border-box;margin:0 auto;background:#fff;border-radius:6px;padding:14mm;box-shadow:0 10px 40px rgba(0,0,0,.25)">
          <div v-if="mode === 'invoice' && doc" style="font-family:'DM Sans',sans-serif;color:#1a1a1a;font-size:12px;line-height:1.5">
            <div style="text-align:right;font-size:10px;color:#555">(Original)</div>
            <div style="display:flex;justify-content:space-between;align-items:flex-start;margin:2px 0 14px">
              <div><img v-if="logo" :src="logo" alt="LOVE andaman" style="height:48px;width:auto;display:block"><div v-else style="font-size:15px;font-weight:800;color:#0E6AA8">LOVE andaman</div></div>
              <div style="font-size:30px;font-weight:800;color:#6C6FE0;letter-spacing:-.01em">{{ doc.title }}</div>
            </div>

            <div style="display:flex;gap:24px;align-items:flex-start;margin-bottom:12px">
              <div style="flex:1">
                <table style="font-size:11px;border-collapse:collapse;width:100%"><tbody>
                  <tr><td :style="LAB">Seller :</td><td :style="VAL + ';font-weight:600'">{{ doc.head.seller.name }}</td></tr>
                  <tr><td :style="LAB">Address :</td><td :style="VAL">{{ doc.head.seller.addr }}</td></tr>
                  <tr><td :style="LAB">Tax No. :</td><td :style="VAL">{{ doc.head.seller.tax }}</td></tr>
                </tbody></table>
                <div style="display:flex;gap:20px;font-size:11px;color:#333;margin-top:8px;flex-wrap:wrap">
                  <span><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#666" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-1px;margin-right:6px" v-html="IPH"></svg>{{ doc.head.seller.tel }}</span>
                  <span><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#666" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-1px;margin-right:6px" v-html="IML"></svg>{{ doc.head.seller.email }}</span>
                </div>
              </div>
              <div :style="{ width: '236px', flex: 'none', background: SHADE, borderRadius: '6px', padding: '12px 14px' }">
                <table style="font-size:11px;border-collapse:collapse;width:100%"><tbody>
                  <tr><td style="font-weight:700;padding:2px 8px 2px 0;white-space:nowrap">Doc. No. :</td><td style="text-align:right;font-family:'DM Mono',monospace">{{ doc.number }}</td></tr>
                  <tr><td style="font-weight:700;padding:2px 8px 2px 0">Issue Date :</td><td style="text-align:right">{{ doc.issued }}</td></tr>
                  <tr><td style="font-weight:700;padding:2px 8px 2px 0">Accept Date :</td><td style="text-align:right">{{ doc.accept }}</td></tr>
                  <tr><td style="font-weight:700;padding:2px 8px 2px 0">Due Date :</td><td style="text-align:right">{{ doc.due }}</td></tr>
                  <tr><td style="font-weight:700;padding:2px 8px 2px 0">Ref. :</td><td style="text-align:right">{{ doc.ref }}</td></tr>
                </tbody></table>
              </div>
            </div>

            <div style="display:flex;gap:24px;align-items:flex-start;margin:0 0 14px">
              <table style="flex:1;font-size:11px;border-collapse:collapse"><tbody>
                <tr><td :style="LAB">Customer :</td><td :style="VAL + ';font-weight:600'">{{ doc.customer }}</td></tr>
                <tr><td :style="LAB">Address :</td><td :style="VAL">{{ doc.addr }}</td></tr>
                <tr><td :style="LAB">Tax No. :</td><td :style="VAL">{{ doc.tax }}</td></tr>
                <tr><td :style="LAB">Dear :</td><td :style="VAL">{{ doc.dear }}</td></tr>
              </tbody></table>
              <div style="width:236px;flex:none;font-size:11px;color:#333">
                <div style="font-weight:700;margin-bottom:5px">Contact Person :</div>
                <div style="margin-bottom:3px"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#666" stroke-width="2" style="vertical-align:-1px;margin-right:6px"><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg>{{ doc.head.contact.name }}</div>
                <div style="margin-bottom:3px"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#666" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-1px;margin-right:6px" v-html="IPH"></svg>{{ doc.head.contact.tel }}</div>
                <div><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#666" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-1px;margin-right:6px" v-html="IML"></svg>{{ doc.head.contact.email }}</div>
              </div>
            </div>

            <div style="min-height:104px">
              <table style="width:100%;border-collapse:collapse;margin-bottom:4px">
                <thead><tr :style="{ background: SHADE }">
                  <th style="padding:9px 8px;text-align:left;font-size:10.5px;font-weight:700;border-radius:4px 0 0 4px">Description</th>
                  <th :style="THR">Quantity</th><th :style="THR">Price</th><th :style="THR">Discount</th><th :style="THR">VAT</th><th :style="THR + ';border-radius:0 4px 4px 0'">Pre-VAT</th>
                </tr></thead>
                <tbody>
                  <tr v-for="r in doc.rows" :key="r.n" style="border-bottom:1px solid #eef0f3">
                    <td style="padding:10px 8px;vertical-align:top;font-size:11.5px"><div style="font-weight:600">{{ r.n }}.&nbsp; {{ r.desc }}</div><div v-if="r.vc" style="font-size:10px;color:#8a8a8a;margin-top:1px">{{ r.vc }}</div></td>
                    <td :style="TD">{{ r.qty }}</td>
                    <td :style="TD">{{ r.price }}</td>
                    <td :style="TD">{{ r.disc }}</td>
                    <td style="padding:10px 8px;text-align:right;font-size:11.5px;vertical-align:top">{{ r.vat }}</td>
                    <td :style="TD">{{ r.pre }}</td>
                  </tr>
                  <tr v-if="!doc.rows.length"><td colspan="6" style="padding:18px;text-align:center;color:#999">No items</td></tr>
                </tbody>
              </table>
            </div>

            <div style="display:flex;justify-content:space-between;gap:20px;align-items:flex-start;border-top:1px solid #d7d9de;margin-top:13px;padding-top:12px">
              <div style="font-weight:700;font-size:12px;white-space:nowrap"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#1a1a1a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-1px;margin-right:6px" v-html="ISUM"></svg>Summary</div>
              <div style="flex:1;font-size:11.5px;max-width:430px">
                <div style="display:flex;justify-content:space-between;padding:3px 0"><span style="font-weight:700">VAT {{ doc.vatPct }}% Amount</span><span style="font-variant-numeric:tabular-nums">{{ doc.net }} Baht</span></div>
                <div style="display:flex;justify-content:space-between;padding:3px 0"><span style="font-weight:700">VAT Amount</span><span style="font-variant-numeric:tabular-nums">{{ doc.vatAmt }} Baht</span></div>
                <div style="display:flex;justify-content:space-between;padding:3px 0;gap:20px"><span style="font-weight:700">Total Amount</span><span style="text-align:right;color:#333">{{ doc.words }}</span></div>
              </div>
              <div :style="{ width: '235px', background: SHADE, borderRadius: '7px', padding: '13px 15px', display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }"><span style="font-size:12px;font-weight:600;color:#444">Total Amount</span><span style="font-size:20px;font-weight:800">{{ doc.total }} <span style="font-size:11px;font-weight:500">Baht</span></span></div>
            </div>
            <div style="display:flex;justify-content:flex-end;margin-top:8px"><table style="font-size:11.5px"><tbody>
              <tr><td style="padding:2px 14px 2px 0;font-weight:700;text-align:right">WHT Amount</td><td style="text-align:right;font-variant-numeric:tabular-nums;min-width:90px">{{ doc.wht }} Baht</td></tr>
              <tr><td style="padding:2px 14px 2px 0;font-weight:700;text-align:right">Payment Amount</td><td style="text-align:right;font-variant-numeric:tabular-nums">{{ doc.pay }} Baht</td></tr>
            </tbody></table></div>

            <div style="border-top:1px solid #d7d9de;margin-top:11px;padding-top:11px;display:flex;align-items:center;gap:16px">
              <div style="font-weight:700;font-size:12px;white-space:nowrap"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#1a1a1a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-1px;margin-right:6px" v-html="ICARD"></svg>Payment</div>
              <div style="display:flex;align-items:center;gap:11px">
                <span :style="{ width: '30px', height: '30px', borderRadius: '50%', background: doc.head.bank.color || '#13a538', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 800, fontSize: '14px' }">{{ (doc.head.bank.mark || 'K').slice(0, 2) }}</span>
                <div style="font-size:11px;color:#333"><div>{{ doc.head.bank.bank }}</div>
                  <div style="font-weight:700">{{ doc.head.bank.acc }}</div>
                  <div>{{ doc.head.bank.name }}</div></div>
              </div>
            </div>

            <div style="border-top:1px solid #d7d9de;margin-top:11px;padding-top:11px"><div style="font-weight:700;font-size:12px"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#1a1a1a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-1px;margin-right:6px" v-html="ICHAT"></svg>Remark</div><div style="min-height:16px;font-size:11px;color:#666">{{ doc.remark }}</div></div>

            <div style="border-top:1px solid #d7d9de;margin-top:11px;padding-top:11px;display:flex;gap:16px;align-items:flex-start">
              <div style="font-weight:700;font-size:12px;white-space:nowrap"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#1a1a1a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-1px;margin-right:6px" v-html="ISHIELD"></svg>Certified</div>
              <div style="flex:1;display:grid;grid-template-columns:repeat(3,1fr);gap:14px;text-align:center;font-size:10.5px;color:#444">
                <div><div style="margin-bottom:30px">Created by (Seller)</div><div style="font-weight:600;color:#1a1a1a">{{ doc.head.contact.name }}</div><div>{{ doc.issued }}</div></div>
                <div><div style="margin-bottom:8px">Stamp (Seller)</div><div style="display:flex;justify-content:center;opacity:.9"><img v-if="logo" :src="logo" alt="LOVE andaman" style="height:48px;width:auto;display:block"><div v-else style="font-size:15px;font-weight:800;color:#0E6AA8">LOVE andaman</div></div></div>
                <div><div style="margin-bottom:30px">Received by (Customer)</div><div style="border-top:1px dashed #aaa;padding-top:5px">{{ doc.receivedBy }}</div></div>
              </div>
            </div>
          </div>

          <div v-else-if="mode === 'receipt' && rec" style="font-family:'DM Sans',sans-serif;color:#1a1a1a;font-size:13px;line-height:1.5">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #1683C7;padding-bottom:16px;margin-bottom:22px">
              <div><div style="font-size:20px;font-weight:700;color:#0E6AA8;letter-spacing:-.01em">OPERATION LOVE ANDAMAN</div>
                <div style="font-size:11px;color:#666;margin-top:2px">Marine Tourism · Phuket, Thailand · loveandaman.com</div></div>
              <div style="text-align:right"><div style="font-size:22px;font-weight:700;letter-spacing:.02em;color:#1a1a1a">RECEIPT</div></div>
            </div>
            <div style="display:flex;justify-content:space-between;gap:30px;margin-bottom:24px">
              <div style="flex:1"><div style="font-size:10px;color:#999;text-transform:uppercase;letter-spacing:.06em;font-weight:600;margin-bottom:4px">Received from</div>
                <div style="font-size:14px;font-weight:600">{{ rec.from }}</div><div v-if="rec.code" style="font-size:11px;color:#777">Agent {{ rec.code }}</div></div>
              <div style="text-align:right;font-size:11.5px;color:#444">
                <div><span style="color:#999">Against Invoice</span> <strong style="font-family:'DM Mono',monospace">{{ rec.number }}</strong></div>
                <div style="margin-top:3px"><span style="color:#999">Date</span> {{ rec.date }}</div></div>
            </div>
            <table style="width:100%;border-collapse:collapse;margin-bottom:6px">
              <thead><tr style="border-bottom:2px solid #1a1a1a"><th :style="RTH + ';width:30px'">#</th><th :style="RTH">Date</th><th :style="RTH">Method</th><th style="padding:7px 6px;text-align:right;font-size:9.5px;color:#999;text-transform:uppercase">Amount</th></tr></thead>
              <tbody>
                <tr v-for="p in rec.rows" :key="p.n" style="border-bottom:1px solid #eee"><td style="padding:9px 6px;font-size:11px;color:#888">{{ p.n }}</td><td style="padding:9px 6px">{{ p.date }}</td><td style="padding:9px 6px">{{ p.method }}</td><td style="padding:9px 6px;text-align:right;font-variant-numeric:tabular-nums">{{ p.amount }}</td></tr>
                <tr v-if="!rec.rows.length"><td colspan="4" style="padding:14px;color:#999;font-style:italic">No payments recorded</td></tr>
              </tbody></table>
            <div style="display:flex;justify-content:flex-end;margin-top:14px"><table style="font-size:13px;min-width:240px"><tbody>
              <tr style="border-top:1.5px solid #1a1a1a"><td style="padding:7px 0;font-weight:700;color:#0F6E56">Total received</td><td style="padding:7px 0;text-align:right;font-weight:700;color:#0F6E56;font-variant-numeric:tabular-nums">{{ rec.received }}</td></tr>
              <tr v-if="rec.balance"><td style="padding:4px 0;color:#A05A1A">Balance remaining</td><td style="padding:4px 0;text-align:right;color:#A05A1A;font-variant-numeric:tabular-nums">{{ rec.balance }}</td></tr>
            </tbody></table></div>
            <div style="margin-top:30px;padding-top:14px;border-top:1px solid #e5e5e5;font-size:10.5px;color:#888;text-align:center">Operation LOVE Andaman · Thank you for your business</div>
          </div>
          <div v-else data-doc-loading="1" style="padding:40px;text-align:center;color:#999;font-size:12px">กำลังโหลด…</div>
        </div>
      </div>
    </div>
  </Teleport>
</template>
