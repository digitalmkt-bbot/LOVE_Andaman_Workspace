<!-- §vue7g · legacy's undo / blocked sheet (08-app.js bkUpgSheet, bkUpgUndoBlocked §upgUndoUi3): the day, the sentence, who moves, the two
     programmes side by side with their seats (GET /v1/availability; a blocked sheet's old programme is the server's 409 numbers), the rows,
     the tip and the capsule buttons. Markup, inline styles and words are legacy's (#upg-sheet). Yes emits to the tab, which sends the undo. -->
<script setup lang="ts">
import { t as tr } from '../../core/i18n';
import { dots, type SheetVM } from './upgrades';

const props = defineProps<{ vm: SheetVM }>();
const emit = defineEmits<{ (e: 'close'): void; (e: 'yes'): void; (e: 'go', rid: string): void }>();
const MONO = "font-family:'DM Mono',monospace;", INK = '#0F1B3D', SOFT = '#6B7489', NAVY = '#0B1E5B', RED = '#B42318';
const CH: Record<string, [string, string]> = { ok: ['#E3F5EC', '#0B6142'], low: ['#FFF0D6', '#9A4A06'], full: ['#FCEBEB', '#A32D2D'], pur: ['#F3EEFE', '#5B289A'] };
const chip = (k: string): string => 'font-size:11px;font-weight:800;border-radius:999px;padding:3px 10px;white-space:nowrap;background:' + CH[k][0] + ';color:' + CH[k][1];
const lab = (c: string): string => 'font-size:10px;letter-spacing:.1em;text-transform:uppercase;font-weight:700;color:' + c;
const pill = (pri: boolean): string => 'border:0;border-radius:999px;padding:11px 22px;min-height:42px;font-family:inherit;font-size:13.5px;font-weight:700;cursor:pointer;' + (pri ? 'background:' + NAVY + ';color:#fff' : 'background:#EEF1F6;color:' + INK);
const boxSt = (b: SheetVM['to']): string => 'min-width:0;border:1.5px solid ' + (b.bad ? '#F0CFCB' : (b.hot ? '#C9D4F0' : '#E4E8F0')) + ';background:' + (b.bad ? '#FFF7F6' : (b.hot ? '#F6F8FC' : '#fff')) + ';border-radius:16px;padding:13px 14px';
let down = false;
function onDown(ev: MouseEvent): void { down = ev.target === ev.currentTarget; }
function onClick(ev: MouseEvent): void { if (ev.target === ev.currentTarget && down) emit('close'); }
void props;
</script>

<template>
  <div id="bkvue-upg-sheet" class="la-modal" style="position:fixed;inset:0;z-index:100050;background:rgba(11,20,50,.38);display:flex;align-items:center;justify-content:center;padding:16px" @mousedown="onDown" @click="onClick">
    <div role="dialog" aria-modal="true" :style="'background:#fff;border-radius:22px;width:min(520px,96vw);max-height:92vh;overflow:auto;box-shadow:0 24px 60px rgba(11,20,50,.22);font-family:\'DM Sans\',sans-serif;text-align:left;color:' + INK + ';padding:22px 22px 18px;box-sizing:border-box'">
      <div style="display:flex;align-items:center;gap:12px">
        <template v-if="vm.dd"><div :style="MONO + 'font-size:40px;font-weight:500;line-height:1'">{{ vm.dd }}</div><div><div style="font-size:15px;font-weight:700;line-height:1.2">{{ vm.wd }}</div><div :style="'font-size:10px;letter-spacing:.14em;font-weight:700;color:' + SOFT">{{ vm.my }}</div></div></template>
        <div style="margin-left:auto"><span :style="chip(vm.blk ? 'full' : 'pur')">{{ vm.chip }}</span></div></div>
      <div style="font-size:19px;font-weight:700;line-height:1.35;margin-top:16px">{{ vm.head.a }}<template v-if="vm.head.red"><br><span style="color:#B42318">{{ vm.head.red }}</span></template>{{ vm.head.tail ? ' ' + vm.head.tail : '' }}</div>
      <div style="display:flex;align-items:center;gap:10px;margin-top:14px">
        <div v-if="vm.who" :style="'width:34px;height:34px;border-radius:50%;background:#EEF1F6;display:flex;align-items:center;justify-content:center;font-weight:700;color:' + NAVY + ';font-size:12.5px;flex:none'">{{ vm.ini }}</div>
        <div v-else style="width:34px;height:34px;border-radius:50%;background:#EEF1F6;display:flex;align-items:center;justify-content:center;font-size:15px;flex:none">&#128656;</div>
        <div style="min-width:0"><div style="font-size:14px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{{ vm.who || tr('ทั้งคัน') }}</div><div :style="MONO + 'font-size:11.5px;color:' + SOFT + ';white-space:nowrap;overflow:hidden;text-overflow:ellipsis'">{{ vm.whoSub }}</div></div></div>
      <div style="display:grid;grid-template-columns:minmax(0,1fr) 58px minmax(0,1fr);align-items:center;margin-top:14px">
        <template v-for="(b, j) in [vm.to, vm.from]" :key="j">
          <div v-if="j === 1" style="text-align:center"><div style="display:inline-flex;flex-direction:column;align-items:center;gap:4px"><span :style="MONO + 'font-size:11px;font-weight:500;background:' + NAVY + ';color:#fff;border-radius:999px;padding:3px 9px;white-space:nowrap'">{{ vm.pax }} pax</span><span :style="'font-size:22px;line-height:1;color:' + (vm.blk ? RED : NAVY)">&rarr;</span><span v-if="vm.blk" :style="'font-size:17px;line-height:.7;color:' + RED">&#10005;</span></div></div>
          <div :style="boxSt(b)">
            <div :style="lab(b.bad ? RED : SOFT)">{{ b.lbl }}</div>
            <b :style="'display:block;font-size:13.5px;line-height:1.3;color:' + b.color + ';margin-top:3px;overflow-wrap:anywhere'">{{ b.name }}</b>
            <template v-if="b.S.has"><div :style="MONO + 'font-size:22px;font-weight:500;margin-top:7px;color:' + (b.bad && b.S.free <= 0 ? RED : INK)">{{ b.S.used }}<span :style="'font-size:13px;color:' + SOFT">/{{ b.S.cap }}</span></div>
              <div v-if="dots(b.S, vm.unit).length" style="display:flex;flex-wrap:wrap;gap:3px;margin-top:9px"><span v-for="(on, i) in dots(b.S, vm.unit)" :key="i" :style="'width:9px;height:9px;border-radius:3px;background:' + (on ? (b.bad ? '#E58A80' : b.color) : '#E4E8F0')"></span></div></template>
            <div v-if="b.chip" style="margin-top:10px"><span :style="chip(b.chip.k)">{{ b.chip.t }}</span></div>
          </div>
        </template>
      </div>
      <div v-if="(vm.from.S.has || vm.to.S.has) && vm.unit > 1" style="font-size:10.5px;color:#9AA0AC;margin-top:6px;text-align:right">1 {{ tr('ช่อง') }} = {{ vm.unit }} {{ tr('ที่นั่ง') }}</div>
      <div v-if="vm.rows.length" style="margin-top:12px"><div v-for="(r, i) in vm.rows" :key="i" style="display:flex;gap:10px;align-items:baseline;padding:7px 0;border-top:1px solid #EEF0F3;font-size:12.5px"><span :style="'width:92px;flex:none;color:' + SOFT">{{ r.k }}</span><span style="flex:1;min-width:0;font-weight:600"><span v-if="r.amt" style="color:#7A4A00">{{ r.amt }}</span>{{ r.text }}</span></div></div>
      <div v-if="vm.tip.length" :style="'font-size:12.5px;color:' + SOFT + ';line-height:1.55;margin-top:12px'"><template v-for="(s, i) in vm.tip" :key="i"><b v-if="s.b" style="color:#0F1B3D">{{ s.t }}</b><template v-else>{{ s.t }}</template></template></div>
      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:18px;flex-wrap:wrap">
        <template v-if="vm.blk"><button v-if="vm.canGo" type="button" data-go="1" :style="pill(false)" @click="emit('go', vm.from.rid)">{{ vm.goLabel }}</button><button type="button" data-x="1" :style="pill(true)" @click="emit('close')">{{ tr('เข้าใจแล้ว') }}</button></template>
        <template v-else><button type="button" data-x="1" :style="pill(false)" @click="emit('close')">{{ tr('ไม่ยกเลิก') }}</button><button type="button" data-y="1" :style="pill(true)" @click="emit('yes')">{{ vm.okLabel }}</button></template>
      </div>
    </div>
  </div>
</template>
