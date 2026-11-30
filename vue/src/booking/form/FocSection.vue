<!-- §vue6b · FOC Approval Required (legacy bookingV2RenderFocSection): shown while the trips have FOC heads; the fixed FOC type (the server's
     foc_type list) and the note. What the FOC heads are worth is the server's (quote foc_discount); the status (pending FOC) is the server's. -->
<script setup lang="ts">
import { computed } from 'vue';
import { useBookingForm } from '../stores/useBookingForm';
import { FOC_TYPES, focNeedNote, focTotal, moneyOf } from './body';

const f = useBookingForm();
const d = computed(() => f.draft!);
const tot = computed(() => focTotal(d.value));
const forgone = computed(() => moneyOf(f.quote?.q ?? null, [], 0).focDiscount);
const need = computed(() => focNeedNote(d.value.focType));
</script>

<template>
  <div v-if="tot > 0" class="bkv2-nb-sec bkvue-foc" style="background:#FFF6E5;border-top:1px solid #EAD9B0">
    <div class="bkv2-nb-sec-h" style="color:#633806">&#9888; FOC Approval Required</div>
    <div style="font-size:12px;color:#633806;line-height:1.55;margin-bottom:10px">
      <strong>{{ tot }} FOC pax</strong> across trips &middot; ฿{{ forgone.toLocaleString() }} forgone revenue &middot; booking will start as <strong>Pending FOC Approval</strong> until reviewed.
    </div>
    <div style="display:flex;flex-direction:column;gap:8px">
      <select class="bkv2-nb-input bkvue-foctype" style="border-color:#BA7517;font-weight:600" :value="d.focType" @change="d.focType = ($event.target as HTMLSelectElement).value">
        <option value="">— เลือกประเภท FOC (บังคับ) —</option>
        <option v-for="t in FOC_TYPES" :key="t.id" :value="t.id">{{ t.l }}{{ t.h ? ' — ' + t.h : '' }}</option>
      </select>
      <textarea class="bkv2-nb-input bkvue-focreason" rows="2" :placeholder="need ? 'ระบุเหตุผล (บังคับสำหรับประเภทนี้)' : 'หมายเหตุ · ชื่อไกด์ / กรุ๊ป / เลขสัญญา (ไม่บังคับ)'" :value="d.focReason"
        :style="{ borderColor: need && !d.focReason.trim() ? '#BA7517' : '#EAD9B0' }" @input="d.focReason = ($event.target as HTMLTextAreaElement).value"></textarea>
    </div>
  </div>
</template>
