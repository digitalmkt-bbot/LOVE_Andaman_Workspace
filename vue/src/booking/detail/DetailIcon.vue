<!-- legacy bookingV2DetailIcon: the detail page's line icons (same paths, same stroke) -->
<script setup lang="ts">
withDefaults(defineProps<{ name: 'back' | 'cancel' | 'check' | 'x' | 'foc' | 'edit' | 'clock'; size?: number }>(), { size: 14 });
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0">
    <path v-if="name === 'back'" d="M15 18l-6-6 6-6" />
    <template v-else-if="name === 'cancel'"><circle cx="12" cy="12" r="10" /><line x1="4.93" y1="4.93" x2="19.07" y2="19.07" /></template>
    <polyline v-else-if="name === 'check'" points="20 6 9 17 4 12" />
    <template v-else-if="name === 'x'"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></template>
    <template v-else-if="name === 'edit'"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" /></template>
    <template v-else-if="name === 'clock'"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></template>
    <template v-else><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /><path d="M16 8l-4 4" /></template>
  </svg>
</template>
