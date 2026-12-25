<!-- §dashChipLine · the Seats card's programme filter on one line (owner 2026-12-25: it ran over two or three lines). Each chip carries the
     programme's three-letter code (famCodes) with the full name in its title; what does not fit the card goes behind "+N", which opens a list with the full names.
     The chosen programme is always on the line. Every chip stays in the page, the ones behind "+N" are only not displayed. -->
<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { chipsThatFit, famCodes } from './seats';

const props = defineProps<{ chips: { id: string; name: string }[]; modelValue: string }>();
const emit = defineEmits<{ 'update:modelValue': [id: string] }>();
const row = ref<HTMLElement | null>(null);
const open = ref(false);
const hidden = ref<string[]>([]);
const items = computed(() => { const s = famCodes(props.chips); return props.chips.map((c, i) => ({ ...c, short: s[i] })); });
const more = computed(() => items.value.filter((c) => hidden.value.includes(c.id)));
const GAP = 3, MORE = 42;

/** measured with every chip on the line, then the rest is taken off, all before the browser paints */
function fit() {
  const el = row.value;
  if (!el || !el.clientWidth) return;
  const spans = [...el.children].filter((x): x is HTMLElement => x.tagName === 'SPAN');
  spans.forEach((s) => { s.style.display = ''; });
  const on = props.modelValue ? items.value.findIndex((c) => c.id === props.modelValue) + 1 : 0;
  const keep = chipsThatFit(spans.map((s) => s.getBoundingClientRect().width), el.getBoundingClientRect().width, GAP, MORE, on);
  spans.forEach((s, i) => { s.style.display = keep[i] ? '' : 'none'; });
  const out = items.value.filter((_, i) => !keep[i + 1]).map((c) => c.id);
  if (out.join() !== hidden.value.join()) hidden.value = out;
  if (!out.length) open.value = false;
}
function pick(id: string) { open.value = false; emit('update:modelValue', id); }
const away = (e: Event) => { if (open.value && !row.value?.contains(e.target as Node)) open.value = false; };
const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') open.value = false; };

let ro: ResizeObserver | null = null;
onMounted(() => {
  fit();
  if (typeof ResizeObserver !== 'undefined' && row.value) { ro = new ResizeObserver(() => fit()); ro.observe(row.value); }
  void document.fonts?.ready.then(() => fit());
  document.addEventListener('click', away);
  document.addEventListener('keydown', esc);
});
onBeforeUnmount(() => { ro?.disconnect(); document.removeEventListener('click', away); document.removeEventListener('keydown', esc); });
watch([items, () => props.modelValue], () => { void nextTick(fit); });
</script>

<template>
  <div ref="row" class="dv-chips dk-fams">
    <span :class="{ on: !modelValue }" @click="pick('')">All</span>
    <span v-for="c in items" :key="c.id" :class="{ on: modelValue === c.id }" :title="c.name" @click="pick(c.id)">{{ c.short }}</span>
    <button v-if="more.length" type="button" class="dk-more" :aria-expanded="open" :title="more.map((c) => c.name).join(' · ')" @click="open = !open">+{{ more.length }} ▾</button>
    <div v-if="open && more.length" class="dk-moremenu"><button v-for="c in more" :key="c.id" type="button" @click="pick(c.id)">{{ c.name }}</button></div>
  </div>
</template>
