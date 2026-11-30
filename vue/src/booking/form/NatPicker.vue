<!-- §vue6a · a nationality field (legacy #bkv2-nat-input-lead + bookingV2NatDD*): the server's list (GET /v1/nationalities), type to
     search by name or code, arrows + Enter; on blur an exact name / code / "Name · CODE" picks it, other text goes back to what was
     picked (legacy bookingV2NatDDBlur). §vue6b: a typed name with no match offers "+ Add … as new nationality" (POST /v1/nationalities
     decides: the store's addNationality); cls names the input (bkvue-nat-lead, bkvue-nat-p0, …). -->
<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import type { Nationality } from './types';

const props = withDefaults(defineProps<{ list: Nationality[]; value: string; label: string; cls?: string; add?: (name: string) => Promise<Nationality | null> }>(), { cls: 'bkvue-nat-lead', add: undefined });
const emit = defineEmits<{ (e: 'pick', code: string): void }>();
const text = ref(props.label);
const open = ref(false);
const active = ref(-1);
watch(() => props.label, (l) => { if (!open.value) text.value = l; });

const shown = computed(() => {
  const q = text.value.trim().toLowerCase();
  return (!q ? props.list : props.list.filter((n) => n.name.toLowerCase().includes(q) || n.code.toLowerCase().includes(q))).slice(0, 30);
});
/** legacy: '+ Add' when the typed text matches no name or code and has 2 letters or more */
const addable = computed(() => {
  const raw = text.value.trim();
  if (!raw || !props.add || raw.replace(/[^A-Za-z฀-๿]/g, '').length < 2) return '';
  return props.list.some((n) => n.name.toLowerCase() === raw.toLowerCase() || n.code.toLowerCase() === raw.toLowerCase()) ? '' : raw;
});
async function addNew() { const name = addable.value; if (!name || !props.add) return; open.value = false; const row = await props.add(name); if (row) pick(row); }
function pick(n: Nationality) { text.value = n.name + ' · ' + n.code; open.value = false; emit('pick', n.code); }
function onBlur() {
  setTimeout(() => {
    open.value = false;
    const t = text.value.trim().toLowerCase();
    if (!t) { if (props.value) emit('pick', ''); return; }
    const m = props.list.find((n) => (n.name + ' · ' + n.code).toLowerCase() === t || n.name.toLowerCase() === t || n.code.toLowerCase() === t);
    if (m) { if (m.code !== props.value) pick(m); else text.value = props.label; }
    else text.value = props.label;
  }, 180);
}
function onKey(e: KeyboardEvent) {
  const n = shown.value.length;
  if (e.key === 'ArrowDown') { e.preventDefault(); open.value = true; active.value = Math.min(active.value + 1, n - 1); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); active.value = Math.max(active.value - 1, 0); }
  else if (e.key === 'Enter') { e.preventDefault(); const x = shown.value[active.value] || shown.value[0]; if (x) pick(x); }
  else if (e.key === 'Escape') open.value = false;
}
</script>

<template>
  <div class="bkv2-nb-ddwrap">
    <input v-model="text" :class="'bkv2-nb-input ' + cls" type="text" placeholder="Type or pick…" autocomplete="off"
      style="padding:8px 10px;font-size:13.5px;width:100%;box-sizing:border-box"
      @input="open = true; active = -1" @focus="open = true; active = -1" @keydown="onKey" @blur="onBlur">
    <div class="bkv2-nb-dd" :class="{ open }">
      <div v-if="!shown.length && !addable" class="bkv2-nb-dd-empty">no match — type at least 2 letters to add</div>
      <div v-for="(n, i) in shown" :key="n.code" class="bkv2-nb-dd-item" :class="{ active: i === active }" :data-code="n.code" @mousedown.prevent="pick(n)">
        <span class="bkv2-nb-dd-mkt">{{ n.code }}</span>
        <span class="bkv2-nb-dd-name">{{ n.name }}</span>
      </div>
      <div v-if="addable" class="bkv2-nb-dd-item bkv2-nat-addnew" @mousedown.prevent="addNew">
        <span class="bkv2-nb-dd-mkt" style="color:#1683C7;font-weight:700">+</span>
        <span class="bkv2-nb-dd-name">Add &quot;{{ addable }}&quot; as new nationality</span>
      </div>
    </div>
  </div>
</template>
