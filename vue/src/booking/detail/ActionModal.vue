<!-- §vue5a · legacy acctModal (08-app.js) with the header the booking dialogs share: a fixed dim overlay, a white card
     (radius 14, max 560px), the title in the action's colour, the booking code under it, ✕. A click on the overlay closes it. -->
<script setup lang="ts">
defineProps<{ title: string; color: string; sub: string }>();
const emit = defineEmits<{ (e: 'close'): void }>();
</script>

<template>
  <Teleport to="body">
    <div class="bkvue-action-modal" style="position:fixed;inset:0;z-index:9999;background:rgba(15,20,25,.45);display:flex;align-items:center;justify-content:center;padding:24px" @click.self="emit('close')">
      <div style="background:#fff;border-radius:14px;max-width:560px;width:100%;max-height:88vh;overflow:auto;box-shadow:0 20px 60px rgba(0,0,0,.3)">
        <div style="padding:16px 20px;border-bottom:1px solid var(--fd-line);display:flex;align-items:center;justify-content:space-between">
          <div><div :style="`font-size:15px;font-weight:700;color:${color}`">{{ title }}</div><div style="font-size:11px;color:var(--fd-ink-soft)">{{ sub }}</div></div>
          <button type="button" style="background:transparent;border:none;font-size:20px;color:var(--fd-ink-soft);cursor:pointer" @click="emit('close')">✕</button>
        </div>
        <div style="padding:16px 20px"><slot /></div>
      </div>
    </div>
  </Teleport>
</template>
