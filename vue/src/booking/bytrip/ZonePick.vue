<!-- §vue7g · a row's pickup zone (legacy bookingV2ZonePickOpen / Sel / Zone / Filter, §zonePick): the active pickup areas by zone, the
     booking's zone chip first, a search box; picking an area shows the server's plan (GET /v1/bookings/{id}/pickup-area-plan: the trips whose
     pickup time follows the new area, and whether its price zone differs) with legacy's two boxes. Markup, inline styles and words are
     legacy's (#bkv2-zonepick). ยืนยัน emits to the tab, which sends it as ops/74 does (upgWrites.ts zoneSave). Floats by the clicked cell. -->
<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue';
import { t as tr } from '../../core/i18n';
import type { DayInput } from './bytrip';
import { zoneLabel } from './bytrip';
import { zoneChips, zoneGroups, type ZonePickForm } from './upgrades';

const props = defineProps<{ form: ZonePickForm; inp: DayInput; at: { left: number; top: number; bottom: number }; busy: boolean }>();
const emit = defineEmits<{ (e: 'close'): void; (e: 'set', k: 'sel' | 'zone' | 'q' | 'time' | 'follow', v: string | boolean): void; (e: 'ok'): void }>();
const groups = computed(() => zoneGroups(props.inp));
const chips = computed(() => zoneChips(props.inp));
const shown = computed(() => {
  const q = props.form.q.trim().toLowerCase();
  return groups.value.map((g) => ({ ...g, rows: (props.form.zone && g.z !== props.form.zone) ? [] : g.areas.filter((a) => !q || (a.name.toLowerCase() + ' ' + a.region.toLowerCase()).includes(q)) }))
    .filter((g) => g.rows.length);
});
const same = computed(() => !props.form.sel || props.form.sel === props.form.cur);
const panel = ref<HTMLElement | null>(null);
const pos = ref<{ left: string; top: string; maxHeight?: string }>({ left: '-9999px', top: '0px' });
const qEl = ref<HTMLInputElement | null>(null);
onMounted(() => {
  void nextTick(() => {
    const p = panel.value; if (!p) return;
    const r = props.at, pw = p.offsetWidth || 320, ph = p.offsetHeight || 400;
    let left = r.left; if (left + pw > window.innerWidth - 8) left = Math.max(8, window.innerWidth - pw - 8);
    let top = r.bottom + 6; if (top + ph > window.innerHeight - 8) top = Math.max(8, r.top - ph - 6);
    if (top + ph > window.innerHeight - 8) top = Math.max(8, window.innerHeight - ph - 8);
    pos.value = { left: left + 'px', top: top + 'px', maxHeight: Math.max(220, window.innerHeight - top - 8) + 'px' };
    try { p.querySelector('.zpk-row[data-id="' + CSS.escape(props.form.cur) + '"]')?.scrollIntoView({ block: 'center' }); qEl.value?.focus({ preventScroll: true }); } catch { /* none */ }
  });
});
let down = false;
function onDown(ev: MouseEvent): void { down = ev.target === ev.currentTarget; }
function onClick(ev: MouseEvent): void { if (ev.target === ev.currentTarget && down) emit('close'); }
const val = (e: Event): string => (e.target as HTMLInputElement).value;
</script>

<template>
  <div id="bkvue-zonepick" style="position:fixed;inset:0;z-index:600;background:transparent" @mousedown="onDown" @click="onClick">
    <div id="bkvue-zonepick-panel" ref="panel" :style="{ position: 'fixed', width: '320px', maxWidth: '92vw', background: '#fff', border: '1px solid #e0ddd4', borderRadius: '12px', boxShadow: '0 12px 40px rgba(0,0,0,.22)', overflow: 'hidden', fontFamily: '\'DM Sans\',sans-serif', display: 'flex', flexDirection: 'column', maxHeight: pos.maxHeight || '80vh', left: pos.left, top: pos.top }">
      <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 13px;border-bottom:1px solid #eee">
        <div style="min-width:0"><div style="font-size:12px;font-weight:800;color:#185FA5">&#128205; {{ tr('เปลี่ยนโซนรับ') }}</div>
          <div style="font-size:11px;color:#8a8a82;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{{ form.who }} · {{ form.ref }} · {{ tr('ตอนนี้') }}: <b style="color:#2F4E77">{{ form.curName }}</b></div></div>
        <button style="background:transparent;border:none;font-size:18px;color:#999;cursor:pointer;line-height:1" @click="emit('close')">&times;</button>
      </div>
      <div style="padding:8px 13px;border-bottom:1px solid #f0eee7"><input id="bkvue-zonepick-q" ref="qEl" :value="form.q" :placeholder="tr('ค้นหาพื้นที่…')" style="width:100%;box-sizing:border-box;border:1px solid #e0ddd4;border-radius:8px;padding:6px 9px;font-size:12px;font-family:inherit" @input="(e) => emit('set', 'q', val(e))">
        <div id="bkvue-zonepick-chips" style="display:flex;flex-wrap:wrap;gap:5px;margin-top:7px">
          <button v-for="c in chips" :key="c.z" class="zpk-chip" :data-z="c.z" :style="{ border: '1px solid ' + c.color + '55', borderRadius: '999px', padding: '3px 10px', fontSize: '11px', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', background: form.zone === c.z ? c.color : '#fff', color: form.zone === c.z ? '#fff' : c.color }" @click="emit('set', 'zone', c.z)">{{ c.label }}</button></div></div>
      <div id="bkvue-zonepick-list" style="flex:1;min-height:0;overflow-y:auto">
        <div v-for="g in shown" :key="g.z + g.label" class="zpk-grp" :data-z="g.z"><div :style="'position:sticky;top:0;background:#FAFAF7;padding:6px 13px;font-size:10px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:' + g.color + ';border-top:1px solid #f0eee7'">{{ g.label }}</div>
          <div v-for="a in g.rows" :key="a.id" class="zpk-row" :data-id="a.id" :style="'display:flex;align-items:center;gap:9px;padding:8px 13px;cursor:pointer;border-top:1px solid #f4f2ec;background:' + (a.id === form.sel ? '#EAF4FB' : '')" @click="emit('set', 'sel', a.id)">
            <span class="zpk-dot" :style="'width:14px;height:14px;border-radius:50%;border:2px solid ' + g.color + ';flex:none;box-sizing:border-box;background:' + (a.id === form.sel ? g.color : 'transparent')"></span>
            <span style="flex:1;font-size:12.5px;font-weight:600;color:#2a2a26">{{ a.name }}{{ a.region ? ' ' : '' }}<span v-if="a.region" style="font-weight:500;color:#9a988f;font-size:11px">· {{ a.region }}</span></span>
            <span v-if="a.id === form.cur" style="font-size:10px;color:#0F6E56;font-weight:700">{{ tr('ปัจจุบัน') }}</span>
          </div></div>
        <div v-if="!groups.length" style="padding:16px 13px;text-align:center;color:#8a8a82;font-size:12px">{{ tr('ยังไม่มีพื้นที่รับ · ไปเพิ่มที่ Pickup time setup') }}</div>
      </div>
      <div id="bkvue-zonepick-info" style="padding:0 13px">
        <template v-if="!same && form.plan">
          <label v-if="form.plan.changes.length" style="display:flex;gap:7px;align-items:flex-start;margin-top:9px;font-size:11.5px;color:#3a3a35;cursor:pointer"><input id="bkvue-zonepick-time" type="checkbox" :checked="form.time" style="margin-top:2px" @change="(e) => emit('set', 'time', (e.target as HTMLInputElement).checked)"><span>{{ tr('อัปเดตเวลารับตามพื้นที่ใหม่') }}<br><span style="font-family:'DM Mono',monospace;font-size:11px"><template v-for="(c, i) in form.plan.changes" :key="i"><br v-if="i">{{ c.date }} <s style="color:#9a988f">{{ c.from || '—' }}</s> &rarr; <b>{{ c.to }}</b></template></span></span></label>
          <label v-if="form.plan.zoneDiff" style="display:flex;gap:7px;align-items:flex-start;margin-top:9px;font-size:11.5px;color:#3a3a35;cursor:pointer"><input id="bkvue-zonepick-zone" type="checkbox" :checked="form.follow" style="margin-top:2px" @change="(e) => emit('set', 'follow', (e.target as HTMLInputElement).checked)"><span><b>{{ tr('ย้ายโซนของทริปตามพื้นที่ใหม่') }}</b> ({{ form.plan.priceZones.map(zoneLabel).join(', ') }} &rarr; <b>{{ zoneLabel(inp.names.areas[form.sel]?.zone || form.plan.areaZone || '') }}</b>)<br><span style="color:#7A4A00">{{ tr('แถวจะย้ายไปอยู่โซนนั้นในตาราง · ราคาไม่เปลี่ยน · ถ้าต้องคิดราคาใหม่ให้แก้ไขใบจอง') }}</span></span></label>
        </template>
      </div>
      <div style="display:flex;gap:8px;justify-content:flex-end;padding:10px 13px;border-top:1px solid #eee">
        <button style="border:1px solid #e0ddd4;background:#fff;color:#6b6b64;border-radius:8px;padding:6px 14px;font-size:12px;font-weight:700;cursor:pointer;font-family:inherit" @click="emit('close')">{{ tr('ยกเลิก') }}</button>
        <button id="bkvue-zonepick-ok" :disabled="same || busy" :style="'border:none;background:#1683C7;color:#fff;border-radius:8px;padding:6px 16px;font-size:12px;font-weight:700;font-family:inherit;opacity:' + (same ? '.45' : '1') + ';cursor:' + (same ? 'default' : 'pointer')" @click="emit('ok')">{{ tr('ยืนยัน') }}</button>
      </div>
    </div>
  </div>
</template>
