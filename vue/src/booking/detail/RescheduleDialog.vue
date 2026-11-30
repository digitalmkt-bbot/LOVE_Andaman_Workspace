<!-- §vue5a · Reschedule booking (legacy bookingV2RescheduleModal / RescheduleToggleAmt / RescheduleConfirm): every trip on one day
     moves to a new day; an optional fee (None / Full = what the server says is owed / Partial) on the booking's invoice or paid
     separately; a reason. Confirm → POST /v1/bookings/{id}/reschedule (the server checks the new day's seats and calendar).
     A 409 naming an `x_anyway` flag is asked as legacy's "do it anyway" and sent again with it. Closes only on a yes;
     "edit pickup after" then opens the booking's edit in legacy Booking. -->
<script setup lang="ts">
import { computed, ref } from 'vue';
import ActionModal from './ActionModal.vue';
import type { DetailBooking } from './types';
import { codeOf, command, isHeld, owedOf, rescheduleBody, rescheduleProblem, rescheduleToastSub, tripDates, type ChargeType } from './actions';
import { money } from './voucher';
import { api } from '../../core/api';

const props = defineProps<{ bk: DetailBooking; agentName: string }>();
const emit = defineEmits<{ (e: 'close'): void; (e: 'done', editPickup: boolean): void }>();

const dates = computed(() => tripDates(props.bk));
const from = ref(dates.value[0] || '');
const to = ref('');
const charge = ref<ChargeType>('none');
const amount = ref<string | number>('');
const collect = ref<'invoice' | 'separate'>('invoice');
const reason = ref('');
const editPickup = ref(false);
const busy = ref(false);

async function confirmMove() {
  if (busy.value) return;
  const f = { from: from.value, to: to.value, charge: charge.value, amount: amount.value, collect: collect.value, reason: reason.value };
  const bad = rescheduleProblem(f);
  if (bad) { alert(bad); return; }
  busy.value = true;
  const r = await command(props.bk, 'reschedule', rescheduleBody(f), 'Reschedule', true);
  busy.value = false;
  if (!r.ok) return;
  if (!isHeld(r.answer)) {
    api.toast({ kind: 'neutral', title: 'เลื่อนวันเดินทางแล้ว', id: props.bk.external_id || props.bk.id, status: 'RESCHEDULED', sub: rescheduleToastSub(f) });
  }
  emit('done', editPickup.value);
}
const L = 'font-size:11px;font-weight:700;color:var(--fd-ink-soft);display:block;text-transform:uppercase;letter-spacing:.04em';
const R = 'display:flex;align-items:center;gap:8px;font-size:12.5px;cursor:pointer';
const R2 = 'display:flex;align-items:center;gap:8px;font-size:12px;cursor:pointer';
</script>

<template>
  <ActionModal title="Reschedule booking" color="#185FA5" :sub="codeOf(bk) + (agentName ? ' · ' + agentName : '')" @close="emit('close')">
    <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px;flex-wrap:wrap">
      <div><label :style="L + ';margin-bottom:5px'">Move from</label>
        <select v-if="dates.length > 1" v-model="from" class="bkr-from" style="font-size:13px;padding:6px 9px;border:1px solid var(--fd-line);border-radius:7px;font-family:inherit"><option v-for="x in dates" :key="x" :value="x">{{ x }}</option></select>
        <span v-else style="font-size:13px;font-weight:600;color:var(--fd-ink);font-variant-numeric:tabular-nums">{{ dates[0] || '—' }}</span></div>
      <div style="align-self:flex-end;color:var(--fd-ink-soft);font-size:16px;padding-bottom:4px">→</div>
      <div><label :style="L + ';color:#185FA5;margin-bottom:5px'">New date *</label><input v-model="to" class="bkr-newdate" type="date" style="font-size:13px;padding:6px 9px;border:1px solid #9DBCE0;border-radius:7px;font-family:inherit"></div>
    </div>
    <label :style="L + ';margin-bottom:7px'">Reschedule fee</label>
    <div style="display:flex;flex-direction:column;gap:7px;margin-bottom:12px">
      <label :style="R"><input v-model="charge" type="radio" name="bkr-charge" value="none" style="accent-color:#185FA5"> No charge</label>
      <label :style="R"><input v-model="charge" type="radio" name="bkr-charge" value="full" style="accent-color:#185FA5"> Full charge <span style="color:#185FA5;font-weight:700">{{ money(owedOf(bk)) }}</span></label>
      <label :style="R"><input v-model="charge" type="radio" name="bkr-charge" value="partial" style="accent-color:#185FA5"> Partial charge</label>
      <div v-if="charge === 'partial'" style="padding-left:26px"><span style="font-size:12px;color:var(--fd-ink-soft)">฿ </span><input v-model="amount" class="bkr-amt" type="number" min="0" placeholder="0" style="width:140px;font-size:13px;padding:5px 9px;border:1px solid var(--fd-line);border-radius:7px;font-family:inherit;text-align:right;font-variant-numeric:tabular-nums"></div>
    </div>
    <div v-if="charge !== 'none'" style="margin-bottom:12px;background:#F4F8FC;border:1px solid #DCEAF5;border-radius:9px;padding:9px 12px">
      <label style="font-size:10.5px;font-weight:700;color:#185FA5;display:block;margin-bottom:6px;text-transform:uppercase;letter-spacing:.04em">How is the fee collected?</label>
      <label :style="R2 + ';margin-bottom:4px'"><input v-model="collect" type="radio" name="bkr-collect" value="invoice" style="accent-color:#185FA5"> On the booking's invoice <span style="color:var(--fd-ink-soft);font-size:10.5px">(adds a "Reschedule fee" line to this booking's own invoice)</span></label>
      <label :style="R2"><input v-model="collect" type="radio" name="bkr-collect" value="separate" style="accent-color:#185FA5"> Paid separately / cash <span style="color:var(--fd-ink-soft);font-size:10.5px">(record only · not on invoice)</span></label>
    </div>
    <label :style="L + ';margin-bottom:5px'">Reason <span style="color:#A32D2D">*</span></label>
    <textarea v-model="reason" class="bkr-reason" placeholder="e.g. customer request · weather window · operational change" style="width:100%;min-height:60px;font-size:12px;font-family:inherit;border:1px solid var(--fd-line);border-radius:8px;padding:8px;box-sizing:border-box"></textarea>
    <div style="font-size:10.5px;color:var(--fd-ink-soft);margin-top:8px;line-height:1.5">The trip still runs — its original price stands. Any fee here is an extra reschedule charge.</div>
    <label style="display:flex;align-items:center;gap:8px;font-size:12px;cursor:pointer;margin-top:10px;background:#F4F8FC;border:1px solid #DCEAF5;border-radius:9px;padding:9px 12px"><input v-model="editPickup" class="bkr-editpickup" type="checkbox" style="accent-color:#185FA5"> เปิดหน้าแก้ไขต่อ เพื่อปรับ pickup / รับส่ง สำหรับวันใหม่ <span style="color:var(--fd-ink-soft);font-size:10.5px">(เช่น เดิมเดินทางเอง → วันใหม่ต้องรับส่ง)</span></label>
    <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px">
      <button type="button" style="background:#fff;border:1px solid var(--fd-line);color:var(--fd-ink);font-family:inherit;font-size:12px;padding:9px 15px;border-radius:9px;cursor:pointer" @click="emit('close')">Back</button>
      <button type="button" class="bkvue-confirm" :disabled="busy" style="background:#185FA5;color:#fff;border:none;font-family:inherit;font-size:12px;font-weight:600;padding:9px 18px;border-radius:9px;cursor:pointer" @click="confirmMove">{{ busy ? 'Sending…' : 'Confirm reschedule' }}</button>
    </div>
  </ActionModal>
</template>
