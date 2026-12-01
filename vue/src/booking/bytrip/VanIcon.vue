<!-- §vue7c · the van bar's icons (legacy _vgbI, 08-app.js §vgBar): one stroke set, coloured by the text of its field -->
<script setup lang="ts">
const P: Record<string, string> = {
  van: '<path d="M3 7h11l4 4h3v6h-2"/><path d="M3 7v10h2"/><path d="M9 17h6"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/>',
  warn: '<path d="M12 3 2 20h20L12 3z"/><path d="M12 10v4M12 17.5v.1"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  ret: '<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  up: '<path d="M12 19V5"/><path d="m5 12 7-7 7 7"/>', sort: '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>', plus: '<path d="M12 5v14M5 12h14"/>', chk: '<path d="m5 12 5 5 9-10"/>',
};
const props = defineProps<{ k: string }>();
const z = props.k === 'plus' || props.k === 'chk' ? 12 : 14;
</script>

<template>
  <svg class="vgb-ic" :width="z" :height="z" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" v-html="P[k] || ''"></svg>
</template>
