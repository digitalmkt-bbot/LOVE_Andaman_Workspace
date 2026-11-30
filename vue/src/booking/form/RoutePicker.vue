<!-- §vue6a · a trip's Route field (legacy #bkv2-route-input-N + bookingV2RouteDD*): the routes this agent may book, under their pier,
     type to search, arrows + Enter, × clears the text. Emits the route's id. -->
<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import type { FormRoute } from './types';

const props = defineProps<{ idx: number; routes: FormRoute[]; value: string }>();
const emit = defineEmits<{ (e: 'pick', id: string): void }>();
const PIER: Record<string, string> = { tublamu: 'Tub Lamu', panwa: 'Visit Panwa', ranong: 'Ranong', other: 'Other' };

const nameOf = (id: string) => props.routes.find((r) => r.id === id)?.name || '';
const text = ref(nameOf(props.value));
const open = ref(false);
const active = ref(-1);
const input = ref<HTMLInputElement | null>(null);
watch(() => [props.value, props.routes.length], () => { if (!open.value) text.value = nameOf(props.value); });

const shown = computed(() => {
  const q = text.value.trim().toLowerCase();
  return props.routes.filter((r) => !q || String(r.name || '').toLowerCase().includes(q) || r.id.toLowerCase().includes(q)).slice(0, 30);
});
const pierOf = (r: FormRoute) => (r.kind === 'land' ? 'other' : r.pier || 'other');
const color = (r: FormRoute) => r.color || '#8b909c';

function pick(r: FormRoute) { text.value = r.name || r.id; open.value = false; emit('pick', r.id); }
function onBlur() {
  setTimeout(() => {
    open.value = false;
    const t = text.value.trim().toLowerCase();
    if (!t) { if (props.value) emit('pick', ''); return; }
    const r = props.routes.find((x) => String(x.name || '').toLowerCase() === t || x.id === text.value.trim());
    if (r && r.id !== props.value) emit('pick', r.id); else if (!r) text.value = nameOf(props.value);
  }, 150);
}
function onKey(e: KeyboardEvent) {
  const n = shown.value.length;
  if (e.key === 'ArrowDown') { e.preventDefault(); open.value = true; active.value = Math.min(active.value + 1, n - 1); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); active.value = Math.max(active.value - 1, 0); }
  else if (e.key === 'Enter') { e.preventDefault(); const r = shown.value[active.value] || shown.value[0]; if (r) pick(r); }
  else if (e.key === 'Escape') open.value = false;
}
function clear() { text.value = ''; input.value?.focus(); open.value = true; active.value = -1; }
</script>

<template>
  <div class="bkv2-nb-ddwrap" :class="{ 'nbf-hasrc': !!value }" :style="value ? '--rc:' + color(routes.find((r) => r.id === value) || { id: '' }) : ''">
    <span class="nbf-rc"></span>
    <input :id="'bkv2-route-input-' + idx" ref="input" v-model="text" class="bkv2-nb-input" type="text" placeholder="Type or pick route..." autocomplete="off"
      @input="open = true; active = -1" @focus="open = true; active = -1" @keydown="onKey" @blur="onBlur">
    <div :id="'bkv2-route-dd-' + idx" class="bkv2-nb-dd" :class="{ open }">
      <div v-if="!shown.length" class="bkv2-nb-dd-empty">no route matches · agent rate type may not cover this</div>
      <template v-for="(r, i) in shown" :key="r.id">
        <div v-if="i === 0 || pierOf(shown[i - 1]!) !== pierOf(r)" style="display:flex;align-items:baseline;gap:8px;padding:9px 14px 5px;background:#F7F7F5;border-top:1px solid #ECEBE6;pointer-events:none;user-select:none">
          <span style="font-size:10px;font-weight:700;letter-spacing:.10em;text-transform:uppercase;color:#3E4658">{{ PIER[pierOf(r)] || pierOf(r) }}</span>
          <span style="margin-left:auto;font-family:'DM Mono',monospace;font-size:11.5px;color:#5B6170">{{ shown.filter((x) => pierOf(x) === pierOf(r)).length }}</span>
        </div>
        <div class="bkv2-nb-dd-item" :class="{ active: i === active }" :data-label="r.name" style="display:flex;align-items:center;gap:10px;min-height:38px;padding:0 14px;border-radius:0;border-top:1px solid #F1F0EC"
          @mousedown.prevent="pick(r)">
          <span :style="{ flex: 'none', width: '12px', height: '12px', borderRadius: '4px', background: color(r) }"></span>
          <span class="bkv2-nb-dd-name" style="font-size:13.5px;font-weight:600;color:#0F1B3D">{{ r.name }}</span>
        </div>
      </template>
    </div>
    <button type="button" class="nbf-clr" title="Clear and pick another route" aria-label="Clear route" @mousedown.prevent @click="clear">&times;</button>
  </div>
</template>
