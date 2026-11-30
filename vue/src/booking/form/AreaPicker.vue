<!-- §vue6b · a pickup / drop-off area field (legacy #bkv2-area-input-<kind> + bookingV2AreaDD*): the server's areas in its order (most
     used first, GET /v1/pickup-areas?rank=usage), type to search by name or zone, arrows + Enter. On blur an exact label or name picks it,
     other text goes back to what was picked. Emits the area's id. -->
<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { areaLabel, zoneLabel } from './body';
import type { PickupArea } from './types';

const props = defineProps<{ kind: 'pickup' | 'dropoff'; areas: PickupArea[]; value: string | null; label: string }>();
const emit = defineEmits<{ (e: 'pick', id: string | null): void }>();
const text = ref(props.label);
const open = ref(false);
const active = ref(-1);
watch(() => props.label, (l) => { if (!open.value) text.value = l; });

const opts = computed(() => props.areas.map((a) => ({ a, zone: zoneLabel(a.zone), label: areaLabel(a) })));
const shown = computed(() => {
  const q = text.value.trim().toLowerCase();
  return (!q ? opts.value : opts.value.filter((o) => o.label.toLowerCase().includes(q) || o.a.name.toLowerCase().includes(q) || o.zone.toLowerCase().includes(q))).slice(0, 50);
});
function pick(a: PickupArea) { text.value = areaLabel(a); open.value = false; emit('pick', a.id); }
function onBlur() {
  setTimeout(() => {
    open.value = false;
    const t = text.value.trim().toLowerCase();
    if (!t) { if (props.value) emit('pick', null); return; }
    const m = opts.value.find((o) => o.label.toLowerCase() === t || o.a.name.toLowerCase() === t);
    if (m) { if (m.a.id !== props.value) pick(m.a); else text.value = props.label; }
    else text.value = props.label;
  }, 180);
}
function onKey(e: KeyboardEvent) {
  const n = shown.value.length;
  if (e.key === 'ArrowDown') { e.preventDefault(); open.value = true; active.value = Math.min(active.value + 1, n - 1); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); active.value = Math.max(active.value - 1, 0); }
  else if (e.key === 'Enter') { e.preventDefault(); const x = shown.value[active.value] || shown.value[0]; if (x) pick(x.a); }
  else if (e.key === 'Escape') open.value = false;
}
</script>

<template>
  <div class="bkv2-nb-ddwrap">
    <input :id="'bkv2-area-input-' + kind" v-model="text" class="bkv2-nb-input" type="text" placeholder="Type or pick an area..." autocomplete="off"
      @input="open = true; active = -1" @focus="open = true; active = -1" @keydown="onKey" @blur="onBlur">
    <div :id="'bkv2-area-dd-' + kind" class="bkv2-nb-dd" :class="{ open }">
      <div v-if="!shown.length" class="bkv2-nb-dd-empty">no area matches</div>
      <div v-for="(o, i) in shown" :key="o.a.id" class="bkv2-nb-dd-item" :class="{ active: i === active }" :data-label="o.label" :data-id="o.a.id" @mousedown.prevent="pick(o.a)">
        <span class="bkv2-nb-dd-mkt">{{ o.zone.split(' · ')[0] }}</span>
        <span class="bkv2-nb-dd-name">{{ o.a.name }}</span>
        <span v-if="o.a.uses" style="margin-left:auto;font-size:9.5px;color:#1683C7;background:#E1F0FA;border-radius:7px;padding:1px 7px;white-space:nowrap" :title="'เคยใช้ ' + o.a.uses + ' ครั้งในบุคกิ้งก่อนหน้า'">{{ o.a.uses }}×</span>
      </div>
    </div>
  </div>
</template>
