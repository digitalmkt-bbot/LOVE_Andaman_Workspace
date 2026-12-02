<!-- §vue7o · a Ranong row's second line in the Customer cell (legacy bookingV2RenderTab2 §tmBtn / §btFull3 / §tmQr): the ตม. button
     (tmChip bare, its colour from tmBtnState) that opens the grid, the six marks (tmMissHtml) and the QR chip (tmQrHtml). -->
<script setup lang="ts">
import { computed } from 'vue';
import * as RN from './ranong';
import { useRanong } from '../stores/useRanong';

const props = defineProps<{ bkId: string; open: boolean; more: number }>();
const emit = defineEmits<{ (e: 'toggle'): void }>();
const rn = useRanong();
const b = computed(() => rn.bks[props.bkId] || null);
const st = computed(() => (b.value ? RN.bkStatus(rn.ctx, b.value) : { n: 0, ok: 0, miss: 0 }));
const chip = computed(() => RN.chipBare(st.value));
const marks = computed(() => (b.value ? RN.missMarks(rn.ctx, b.value) : []));
const qr = computed(() => (b.value ? RN.qrChip(RN.qrStatus(rn.ctx, b.value)) : null));
const qst = computed(() => (b.value ? RN.qrStatus(rn.ctx, b.value) : { n: 0, on: 0 }));
</script>

<template>
  <div class="t2-cul2 t2-tmline"><button class="t2-more t2-tmgo" :data-tm="RN.btnState(st) || 'zero'" :title="RN.btnTitle(st)" @click.stop="emit('toggle')"><span :style="'display:inline-block' + (open ? ';transform:rotate(180deg)' : '')">▾</span>{{ ' ' }}<span :data-tmchip="bkId" data-tmbare="1"><template v-if="chip"><span class="tmi">{{ chip.icon }}</span>{{ chip.text }}<span class="tmc">{{ chip.count }}</span></template><template v-else>ตม. · {{ more + 1 }} คน</template></span></button><span class="t2-tmmiss" :data-tmmiss="bkId"><i v-for="(m, i) in marks" :key="i" :class="m.cls" :title="m.title"></i></span><span v-if="qr" class="t2-qr" :class="qr.cls" :data-tmqr="bkId" :data-on="qst.on" :data-n="qst.n" :title="qr.title"><svg viewBox="0 0 12 12" width="11" height="11" style="display:block;flex:none"><path fill="none" stroke="currentColor" stroke-width="1.4" d="M1 1h3.6v3.6H1zM7.4 1H11v3.6H7.4zM1 7.4h3.6V11H1z" /><path fill="currentColor" d="M7 7h2v2H7zM9.4 9.4H11V11H9.4zM9.4 7H11v1.4H9.4zM7 9.6h1.4V11H7z" /></svg>{{ qr.text }}</span></div>
</template>
