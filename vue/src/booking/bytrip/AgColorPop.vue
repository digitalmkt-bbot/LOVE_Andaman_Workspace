<!-- §vue7h · an agent's colour from the Agency cell (legacy bookingV2AgentColorEdit's popover: its markup, inline styles and words): the colours
     agents use now, legacy's standard palette, a custom colour and สีอัตโนมัติ. A pick emits to the tab, which sends PATCH /v1/agents/{id}
     {color} as ops/16 does (agColor.ts); the popover closes once the server has saved it. A click outside closes it. -->
<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { AGENT_PALETTE } from './agColor';

const props = defineProps<{ name: string; cur: string; shown: string; used: string[]; at: { left: number; top: number; bottom: number } }>();
const emit = defineEmits<{ (e: 'set', c: string): void; (e: 'close'): void }>();
const el = ref<HTMLElement | null>(null);
const top = ref(props.at.bottom + 4);
const left = Math.max(8, Math.min(props.at.left, (window.innerWidth || 1200) - 252));
const lab = 'font-size:10px;font-weight:700;color:#8a8a82;text-transform:uppercase;letter-spacing:.04em;margin:0 0 6px';
const grid = 'display:flex;flex-wrap:wrap;gap:6px;margin-bottom:11px';
const sw = (c: string) => ({ width: '24px', height: '24px', borderRadius: '6px', background: c, border: '2px solid ' + (props.cur === c.toLowerCase() ? '#1a1a1a' : '#fff'), boxShadow: '0 0 0 1px #d8d8d2', cursor: 'pointer', padding: 0 });
const out = (e: MouseEvent): void => { if (el.value && !el.value.contains(e.target as Node)) emit('close'); };
onMounted(() => {
  // legacy: below the cell, else above it, else as high as fits
  const vh = window.innerHeight || 800, h = el.value?.offsetHeight || 0, gap = 8;
  let t = props.at.bottom + 4; if (t + h + gap > vh) { const up = props.at.top - h - 4; t = up >= gap ? up : Math.max(gap, vh - h - gap); }
  top.value = t;
  setTimeout(() => document.addEventListener('mousedown', out), 0);
});
onBeforeUnmount(() => document.removeEventListener('mousedown', out));
</script>

<template>
  <div id="bkvue-agcol-pop" ref="el" :style="{ position: 'fixed', zIndex: 10010, left: left + 'px', top: top + 'px', background: '#fff', border: '1px solid #e3e5e9', borderRadius: '12px', boxShadow: '0 12px 32px rgba(0,0,0,.18)', padding: '12px 14px', width: '236px', fontFamily: 'inherit', maxHeight: '82vh', overflowY: 'auto' }">
    <div style="font-size:12px;font-weight:700;color:#1a1a1a;margin-bottom:9px">สี · {{ String(name || '').slice(0, 22) }}</div>
    <template v-if="used.length"><div :style="lab">สีที่เคยใช้</div><div :style="grid"><button v-for="c in used" :key="'u' + c" :title="c" :style="sw(c)" @click="emit('set', c)"></button></div></template>
    <div :style="lab">สีมาตรฐาน</div><div :style="grid"><button v-for="c in AGENT_PALETTE" :key="'p' + c" :title="c" :style="sw(c)" @click="emit('set', c)"></button></div>
    <div style="display:flex;align-items:center;gap:8px;border-top:1px solid #eee;padding-top:9px"><label style="display:inline-flex;align-items:center;gap:6px;font-size:11px;color:#5A5A52;cursor:pointer">กำหนดเอง <input type="color" :value="shown" style="width:30px;height:24px;border:1px solid #ddd;border-radius:5px;padding:1px;cursor:pointer" @change="emit('set', ($event.target as HTMLInputElement).value)"></label><button data-agcol="auto" style="margin-left:auto;font-size:11px;border:1px solid #ddd;background:#fff;border-radius:7px;padding:4px 9px;cursor:pointer;font-family:inherit" @click="emit('set', '')">สีอัตโนมัติ</button></div>
  </div>
</template>
