<!-- §vue7e · the Pay chip's window (legacy bookingV2RowPayAction in acctModal's frame): its markup, inline styles and words. Issue the
     invoice / record a payment emit to the tab, which sends them as ops/30 does (payDialog.ts). §vue7h: แนบสลิปการรับเงินนี้ is Vue's
     (the files go up and are linked to the booking as ops/38 does; the payment names them). The slip window (📎 สลิป) and the invoice
     document are legacy's windows (↗ opens legacy By trip on this day). -->
<script setup lang="ts">
import { ref, watch } from 'vue';
import { slipList, type PaySlip, type PayView } from './payDialog';

const props = defineProps<{ view: PayView; busy: boolean; slips: PaySlip[]; uploading: boolean }>();
const emit = defineEmits<{ (e: 'close'): void; (e: 'create'): void; (e: 'record', amount: string | number, method: string): void; (e: 'legacy', what: string): void; (e: 'slips', files: File[]): void }>();
function pick(ev: Event): void { const inp = ev.target as HTMLInputElement; const fs = Array.from(inp.files || []); inp.value = ''; if (fs.length) emit('slips', fs); }
const amt = ref<string | number>('');
const method = ref('transfer');
watch(() => (props.view.body.kind === 'inv' ? props.view.body.invId + '|' + props.view.body.bal : ''), () => {
  if (props.view.body.kind === 'inv') amt.value = String(Math.round(props.view.body.bal));
}, { immediate: true });
const SLIP = 'background:#F6FAFE;border:1px solid #CFE0EF;color:#185FA5;font-family:inherit;font-size:12px;font-weight:600;padding:9px 14px;border-radius:9px;cursor:pointer';
</script>

<template>
  <div id="bkvue-pay" data-vue-pay="1" style="position:fixed;inset:0;z-index:9999;background:rgba(15,20,25,.45);display:flex;align-items:center;justify-content:center;padding:24px" @click.self="emit('close')">
    <div style="background:#fff;border-radius:14px;max-width:560px;width:100%;max-height:88vh;overflow:auto;box-shadow:0 20px 60px rgba(0,0,0,.3)">
      <div style="padding:16px 20px;border-bottom:1px solid var(--fd-line);display:flex;align-items:center;justify-content:space-between"><div><div style="font-size:15px;font-weight:700">{{ view.title }}</div><div style="font-size:11px;color:var(--fd-ink-soft)">{{ view.sub }}</div></div><button style="background:transparent;border:none;font-size:20px;color:var(--fd-ink-soft);cursor:pointer" @click="emit('close')">✕</button></div>
      <div style="padding:16px 20px">
        <template v-if="view.body.kind === 'b2c'">
          <div style="font-size:12px;color:var(--fd-ink-soft);margin-bottom:12px">Booking นี้เป็น B2C (ไม่มี agent) — จัดการชำระเงินที่หน้า Accounting หรือ booking detail</div>
          <button data-pay="slips" title="ดู / แนบ / ลบสลิปการชำระของใบนี้ · opens legacy By trip" :style="SLIP" @click="emit('legacy', 'slips')">&#128206; สลิป ↗</button>
        </template>
        <template v-else-if="view.body.kind === 'none'">
          <div v-if="view.body.b2cLine" style="font-size:12px;margin-bottom:8px">{{ view.body.b2cLine }} <span style="color:var(--fd-ink-soft)">(ยอดระดับ order)</span></div>
          <div style="font-size:12px;color:var(--fd-ink-soft);margin-bottom:12px">{{ view.body.owed }}</div>
          <button data-pay="create" :disabled="busy" style="background:var(--fd-coral);color:#fff;border:none;font-family:inherit;font-size:12px;font-weight:600;padding:9px 16px;border-radius:9px;cursor:pointer" @click="emit('create')">{{ view.body.create }}</button>
        </template>
        <template v-else>
          <div style="font-size:12px;margin-bottom:10px"><span style="font-family:'DM Mono',monospace;font-weight:600">{{ view.body.number }}</span> · <span :style="{ background: view.body.chip[0], color: view.body.chip[1], fontSize: '10px', fontWeight: 600, padding: '2px 9px', borderRadius: '8px', whiteSpace: 'nowrap' }">{{ view.body.chip[2] }}</span></div>
          <div style="display:flex;gap:14px;font-size:12px;margin-bottom:12px;font-variant-numeric:tabular-nums"><span>Total {{ view.body.total }}</span><span style="color:#0F6E56">Paid {{ view.body.paid }}</span><span style="color:#A05A1A">Balance {{ view.body.balance }}</span></div>
          <template v-if="view.body.bal > 0">
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px">
              <div><label style="font-size:10.5px;color:var(--fd-ink-soft);display:block;margin-bottom:4px">จำนวนเงิน</label><input id="bkv2-pay-amt" v-model="amt" type="number" min="0" style="width:100%;height:34px;font-size:13px;text-align:right;border:1px solid var(--fd-line);border-radius:8px;padding:2px 9px"></div>
              <div><label style="font-size:10.5px;color:var(--fd-ink-soft);display:block;margin-bottom:4px">วิธี</label><select id="bkv2-pay-method" v-model="method" style="width:100%;height:34px;font-size:12px;font-family:inherit;border:1px solid var(--fd-line);border-radius:8px;padding:2px 6px;background:#fff"><option value="transfer">โอน</option><option value="cash">เงินสด</option><option value="card">บัตร</option></select></div>
            </div>
            <div style="margin:-2px 0 12px;font-size:11.5px;display:flex;align-items:center;gap:8px;flex-wrap:wrap">
              <label data-pay="slipadd" style="border:1px dashed #CFE0EF;background:#F6FAFE;color:#185FA5;border-radius:8px;padding:6px 11px;cursor:pointer;font-weight:600">&#128206; แนบสลิปการรับเงินนี้<input type="file" accept="image/*,application/pdf" multiple style="display:none" @change="pick"></label>
              <span id="bkv2-pay-slips" style="color:var(--fd-ink-soft)">{{ uploading ? 'กำลังอัปโหลด…' : slipList(slips) }}</span>
            </div>
          </template>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button v-if="view.body.bal > 0" data-pay="record" :disabled="busy" style="background:#0F7A5A;color:#fff;border:none;font-family:inherit;font-size:12px;font-weight:600;padding:9px 16px;border-radius:9px;cursor:pointer" @click="emit('record', amt, method)">บันทึกรับเงิน</button>
            <button data-pay="doc" title="opens legacy By trip" style="background:#fff;border:1px solid var(--fd-line);color:var(--fd-ink);font-family:inherit;font-size:12px;padding:9px 14px;border-radius:9px;cursor:pointer" @click="emit('legacy', 'invoice document')">ดูเอกสาร ↗</button>
            <button data-pay="slips" title="ดู / แนบ / ลบสลิปการชำระของใบนี้ · opens legacy By trip" :style="SLIP" @click="emit('legacy', 'slips')">&#128206; สลิป ↗</button>
          </div>
        </template>
      </div>
    </div>
  </div>
</template>
