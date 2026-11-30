<!-- §vue5a · Cancel booking (legacy bookingV2CancelModal / CancelPickReason / CancelToggleAmt / CancelConfirm): the reasons are the
     server's (GET /v1/cancel-categories), a reason pre-selects its charge, "Full charge" is what the server says is owed.
     Confirm → POST /v1/bookings/{id}/cancel. The dialog closes only once the server said yes; a refusal keeps what was typed. -->
<script setup lang="ts">
import { onMounted, ref } from 'vue';
import ActionModal from './ActionModal.vue';
import type { DetailBooking } from './types';
import { cancelBody, cancelProblem, cancelToastSub, codeOf, command, isHeld, loadCategories, loadPolicy, owedOf, type CancelCategory, type ChargeType } from './actions';
import { money } from './voucher';
import { api } from '../../core/api';

const props = defineProps<{ bk: DetailBooking; agentName: string }>();
const emit = defineEmits<{ (e: 'close'): void; (e: 'done'): void }>();

const cats = ref<CancelCategory[]>([]);
const policy = ref('');
const category = ref('');
const charge = ref<ChargeType>('none');
const amount = ref<string | number>('');
const note = ref('');
const busy = ref(false);

onMounted(async () => {
  const [c, p] = await Promise.all([loadCategories(), loadPolicy(props.bk.agent_id)]);
  cats.value = c; policy.value = p;
});
function pick() {
  const r = cats.value.find((x) => x.code === category.value);
  if (r && ['none', 'full', 'partial'].includes(String(r.default_charge))) charge.value = r.default_charge as ChargeType;
}
async function confirmCancel() {
  if (busy.value) return;
  const f = { category: category.value, charge: charge.value, amount: amount.value, note: note.value };
  const bad = cancelProblem(f);
  if (bad) { alert(bad); return; }
  busy.value = true;
  const r = await command(props.bk, 'cancel', cancelBody(f), 'Cancel');
  busy.value = false;
  if (!r.ok) return;
  if (!isHeld(r.answer)) {
    api.toast({ kind: 'error', title: 'ยกเลิก booking แล้ว', id: props.bk.external_id || props.bk.id, status: 'CANCELLED', sub: cancelToastSub(f) });
  }
  emit('done');
}
const L = 'font-size:11px;font-weight:700;color:var(--fd-ink-soft);display:block;text-transform:uppercase;letter-spacing:.04em';
const R = 'display:flex;align-items:center;gap:8px;font-size:12.5px;cursor:pointer';
</script>

<template>
  <ActionModal title="Cancel booking" color="#A32D2D" :sub="codeOf(bk) + (agentName ? ' · ' + agentName : '')" @close="emit('close')">
    <div v-if="policy" style="font-size:10.5px;color:#7A4A00;background:#FBF0DD;border:1px solid #EAD9B0;border-radius:8px;padding:7px 10px;margin-bottom:12px"><b>Contract policy:</b> {{ policy }}</div>
    <label :style="L + ';margin-bottom:5px'">Reason <span style="color:#A32D2D">*</span></label>
    <select v-model="category" class="bkc-cat" style="width:100%;font-size:12.5px;font-family:inherit;border:1px solid var(--fd-line);border-radius:8px;padding:8px 9px;margin-bottom:14px;box-sizing:border-box" @change="pick">
      <option value="">— Select reason (เลือกประเภท) —</option>
      <option v-for="r in cats" :key="r.code" :value="r.code">{{ r.en + ' (' + r.th + ')' }}</option>
    </select>
    <label :style="L + ';margin-bottom:7px'">Cancellation charge</label>
    <div style="display:flex;flex-direction:column;gap:7px;margin-bottom:14px">
      <label :style="R"><input v-model="charge" type="radio" name="bkc-charge" value="none" style="accent-color:#A32D2D"> No charge</label>
      <label :style="R"><input v-model="charge" type="radio" name="bkc-charge" value="full" style="accent-color:#A32D2D"> Full charge <span style="color:#A32D2D;font-weight:700">{{ money(owedOf(bk)) }}</span></label>
      <label :style="R"><input v-model="charge" type="radio" name="bkc-charge" value="partial" style="accent-color:#A32D2D"> Partial charge</label>
      <div v-if="charge === 'partial'" style="padding-left:26px"><span style="font-size:12px;color:var(--fd-ink-soft)">฿ </span><input v-model="amount" class="bkc-amt" type="number" min="0" placeholder="0" style="width:140px;font-size:13px;padding:5px 9px;border:1px solid var(--fd-line);border-radius:7px;font-family:inherit;text-align:right;font-variant-numeric:tabular-nums"></div>
    </div>
    <label :style="L + ';margin-bottom:5px'">Note / รายละเอียด <span style="font-weight:400;text-transform:none;color:var(--fd-ink-soft)">· optional (บังคับเมื่อเลือก "อื่นๆ")</span></label>
    <textarea v-model="note" class="bkc-reason" placeholder="รายละเอียดเพิ่มเติม เช่น ชื่อลูกค้า / เลขที่อ้างอิง / สาเหตุ" style="width:100%;min-height:60px;font-size:12px;font-family:inherit;border:1px solid var(--fd-line);border-radius:8px;padding:8px;box-sizing:border-box"></textarea>
    <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px">
      <button type="button" style="background:#fff;border:1px solid var(--fd-line);color:var(--fd-ink);font-family:inherit;font-size:12px;padding:9px 15px;border-radius:9px;cursor:pointer" @click="emit('close')">Back</button>
      <button type="button" class="bkvue-confirm" :disabled="busy" style="background:#A32D2D;color:#fff;border:none;font-family:inherit;font-size:12px;font-weight:600;padding:9px 18px;border-radius:9px;cursor:pointer" @click="confirmCancel">{{ busy ? 'Sending…' : 'Confirm cancellation' }}</button>
    </div>
  </ActionModal>
</template>
