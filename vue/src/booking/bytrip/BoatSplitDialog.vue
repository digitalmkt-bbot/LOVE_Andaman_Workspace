<!-- §vue7g · ⇆ "แยกคนลงเรือ" (legacy bookingV2BoatSplit → bookingV2BoatSplitRender / Set / SetBoat / AddPart / DelPart / Auto / Close): the parts,
     each with its boat (the route's boats of the day, their seats and the other bookings already on them: the server's loads), its heads by
     type and its load bar; the tally; + เพิ่มอีกลำ, ⚡ เกลี่ยอัตโนมัติ (the server's spread: POST …/boat-split/fill). Markup, inline styles and words
     are legacy's (#bk-boatsplit-modal). บันทึก emits to the tab, which sends it as ops/37 does (upgWrites.ts boatSplitSave). -->
<script setup lang="ts">
import { computed } from 'vue';
import type { DayInput } from './bytrip';
import { BS_KEYS, BS_LBL, bsView, type BsForm, type BsKey } from './upgrades';

const props = defineProps<{ form: BsForm; inp: DayInput; busy: boolean }>();
const emit = defineEmits<{ (e: 'close'): void; (e: 'set', i: number, k: BsKey, v: string): void; (e: 'boat', i: number, id: string): void; (e: 'add'): void; (e: 'del', i: number): void; (e: 'auto'): void; (e: 'apply'): void }>();
const v = computed(() => bsView(props.inp, props.form));
const val = (e: Event): string => (e.target as HTMLInputElement).value;
const inSt = (val2: number, room: number): string => 'width:100%;box-sizing:border-box;min-width:0;text-align:center;font-size:15px;font-weight:800;font-family:inherit;'
  + 'color:' + (val2 ? '#5B289A' : '#c4c1b8') + ';border:1.5px solid ' + (val2 ? '#C7B8E8' : '#e5e5e5') + ';border-radius:8px;padding:6px 2px;background:' + (val2 ? '#F6F2FE' : (room ? '#fff' : '#faf9f7'));
let down = false;
function onDown(ev: MouseEvent): void { down = ev.target === ev.currentTarget; }
function onClick(ev: MouseEvent): void { if (ev.target === ev.currentTarget && down) emit('close'); }
void BS_KEYS;
</script>

<template>
  <div id="bkvue-boatsplit-modal" style="position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:900;display:flex;align-items:center;justify-content:center;padding:20px" @mousedown="onDown" @click="onClick">
    <div style="background:#fff;border-radius:16px;width:640px;max-width:100%;max-height:92vh;display:flex;flex-direction:column;box-shadow:0 24px 70px rgba(0,0,0,.3);overflow:hidden;font-family:inherit">
      <div style="padding:15px 18px;border-bottom:1px solid #eee;display:flex;align-items:center;justify-content:space-between;gap:10px;flex:none">
        <div style="min-width:0"><div style="font-size:15px;font-weight:800;color:#1B2A55">&#128676; แยกคนลงเรือ</div>
          <div style="font-size:11.5px;color:#8a8a82;margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">{{ form.lead }} · ทั้งหมด <b>{{ v.tot }} คน</b> · {{ form.date }}</div></div>
        <button style="background:transparent;border:none;font-size:20px;color:#999;cursor:pointer;line-height:1;flex:none" @click="emit('close')">&times;</button>
      </div>
      <div style="padding:14px 18px;overflow:auto;flex:1;min-height:0">
        <div v-if="v.noPool" style="padding:10px 12px;border-radius:9px;background:#FFF6E5;border:1px dashed #EAD9B0;color:#633806;font-size:11.5px;margin-bottom:10px">ยังไม่มีเรือผูกกับเส้นทางนี้ในวันนั้น — ไปผูกเรือที่ Boat Operation ก่อน</div>
        <div style="font-size:11px;font-weight:700;color:#8a7db0;letter-spacing:.04em;margin-bottom:8px">จัดคนลงลำ · รวมต้องได้ {{ v.tot }} พอดี</div>
        <div v-for="p in v.parts" :key="p.i" :data-bspart="p.i" :style="'border:1.5px solid ' + (p.bad ? '#F5C9C4' : (p.boatId ? '#C7B8E8' : '#E4E1D9')) + ';border-radius:12px;padding:10px 11px 9px;margin-bottom:8px;background:' + (p.bad ? '#FEF7F6' : (p.boatId ? '#FBF9FE' : '#FCFCFA'))">
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px">
            <span :style="'width:21px;height:21px;border-radius:6px;background:' + p.color + ';color:#fff;font-family:DM Mono,monospace;font-size:10.5px;font-weight:700;display:flex;align-items:center;justify-content:center;flex:none'">{{ p.i + 1 }}</span>
            <select data-bs="boat" :style="'flex:1;min-width:0;font-family:inherit;font-size:12.5px;font-weight:700;color:' + (p.boatId ? p.color : '#8a8a82') + ';border:1.5px solid ' + (p.boatId ? '#D9CFF2' : '#E4E1D9') + ';background:#fff;border-radius:9px;padding:6px 9px'" @change="(e) => emit('boat', p.i, val(e))">
              <option value="" :selected="!p.boatId">— เลือกลำ —</option>
              <option v-for="o in p.opts" :key="o.id" :value="o.id" :selected="p.boatId === o.id" :disabled="o.taken">{{ o.text }}</option>
            </select>
            <button v-if="form.parts.length > 1" title="ลบก้อนนี้" style="background:transparent;border:none;color:#A32D2D;font-size:15px;cursor:pointer;flex:none;padding:0 3px" @click="emit('del', p.i)">&times;</button>
          </div>
          <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr)) 1.1fr;gap:7px;align-items:end">
            <div v-for="b in p.boxes" :key="b.k" style="text-align:center">
              <div style="font-size:9.5px;font-weight:800;letter-spacing:.06em;color:#8a7db0">{{ BS_LBL[b.k] }}</div>
              <input type="number" min="0" :max="b.room" :value="b.v" :disabled="!b.room" :data-bs="b.k" :style="inSt(b.v, b.room)" @input="(e) => emit('set', p.i, b.k, val(e))"></div>
            <div style="background:#fff;border:1.5px solid #E4E1D9;border-radius:8px;padding:4px 8px;text-align:right">
              <div style="font-size:8.5px;color:#8a8a82;font-weight:700">ลำนี้</div>
              <div style="font-size:16px;font-weight:800;color:#1B2A55;line-height:1.15;font-family:DM Mono,monospace">{{ p.n }}</div></div>
          </div>
          <template v-if="p.boatId">
            <div style="margin-top:7px;height:6px;border-radius:999px;background:#EFEDE6;overflow:hidden"><i :style="'display:block;height:100%;border-radius:999px;width:' + p.pct.toFixed(1) + '%;background:' + (p.bad ? '#A32D2D' : p.color)"></i></div>
            <div :style="'font-size:10px;color:' + (p.bad ? '#A32D2D' : '#8a8a82') + ';margin-top:4px;display:flex;justify-content:space-between'">
              <span>{{ p.bad ? 'เกินความจุ ' + (p.load - p.cap) + ' คน' : (p.cap > p.load ? 'ยังว่าง ' + (p.cap - p.load) + ' ที่' : 'เต็มพอดี') }}{{ p.other ? ' · มีบุคกิ้งอื่น ' + p.other : '' }}</span>
              <span style="font-family:DM Mono,monospace;font-weight:700">{{ p.load }}/{{ p.cap }}</span></div>
          </template>
        </div>
        <div style="display:flex;gap:8px">
          <button data-bs="add" style="flex:1;border:1.5px dashed #D9CFF2;background:transparent;color:#5B289A;border-radius:11px;padding:9px;font-size:12px;font-weight:700;cursor:pointer;font-family:inherit" @click="emit('add')">+ เพิ่มอีกลำ</button>
          <button v-if="v.leftN > 0" data-bs="auto" title="เกลี่ยคนที่เหลือลงลำที่เลือกไว้ ตามที่ว่างจริง" style="flex:none;border:1.5px solid #9FE1CB;background:#EFFAF5;color:#0F6E56;border-radius:11px;padding:9px 15px;font-size:12px;font-weight:700;cursor:pointer;font-family:inherit" @click="emit('auto')">&#9889; เกลี่ยอัตโนมัติ</button>
        </div>
        <div :style="'display:flex;align-items:center;gap:11px;margin-top:12px;padding:10px 13px;border-radius:11px;background:' + (v.tallyOk ? '#E9F7F0' : '#FDECEA') + ';border:1px solid ' + (v.tallyOk ? '#9FE1CB' : '#F5C9C4')">
          <span :style="'font-size:19px;font-weight:800;font-family:DM Mono,monospace;color:' + (v.tallyOk ? '#0F6E56' : '#A32D2D')">{{ v.used }} / {{ v.tot }}</span>
          <span :style="'font-size:11.5px;font-weight:600;line-height:1.5;color:' + (v.tallyOk ? '#0F6E56' : '#A32D2D')">{{ v.tallyMsg }}</span></div>
        <div v-if="v.over.length" style="margin-top:9px;padding:8px 11px;border-radius:9px;background:#FDF3E4;border:1px solid #F0D8A8;font-size:11px;color:#8a5500;line-height:1.55">&#9888; {{ v.over.join(' · ') }} — บันทึกได้ แต่ต้องแจ้งฝ่ายเรือ</div>
      </div>
      <div style="padding:12px 18px;border-top:1px solid #eee;display:flex;gap:9px;justify-content:flex-end;background:#FAFBF9;flex:none">
        <button style="background:#fff;border:1px solid #ddd;border-radius:9px;padding:8px 16px;font-size:12.5px;font-weight:600;color:#555;cursor:pointer;font-family:inherit" @click="emit('close')">ยกเลิก</button>
        <button data-bs="apply" :disabled="!v.can || busy" :style="'background:' + (v.can ? '#5B289A' : '#d8d5cf') + ';border:none;border-radius:9px;padding:8px 18px;font-size:12.5px;font-weight:700;color:#fff;cursor:' + (v.can ? 'pointer' : 'not-allowed') + ';font-family:inherit'" @click="emit('apply')">บันทึก · {{ v.nSave }} ลำ &rarr;</button>
      </div>
    </div>
  </div>
</template>
