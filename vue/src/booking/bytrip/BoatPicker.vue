<!-- §vue7b · the boat picker of a By trip row (legacy bookingV2BoatPicker §bpk2): who the booking is, the route's boats of the day
     with the server's load → load with this booking / the day's seats, then ⤴ Upgrade · ⇆ แยกลำ (legacy's for now: they open legacy
     By trip ↗) · × ถอด. Markup and classes are legacy's; its stylesheet is read out of bookingV2BoatPickCSS (core/legacyCss.ts).
     Floats next to the clicked button, as legacy's; a click outside or Esc closes it. Picking a boat is the tab's (boatWrites.ts). -->
<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import { t as tr, tp } from '../../core/i18n';
import { BPK_ID, boatPickCss } from '../../core/legacyCss';
import type { PickerVM } from './boats';

const props = defineProps<{ vm: PickerVM; at: { left: number; right: number; top: number } }>();
const emit = defineEmits<{ (e: 'pick', boatId: string): void; (e: 'close'): void; (e: 'legacy', what: string): void }>();
const css = boatPickCss();
const panel = ref<HTMLElement | null>(null);
const pos = ref<{ left: string; top: string }>({ left: '-9999px', top: '0px' });
let down = false;

function place(): void {
  const p = panel.value; if (!p) return;
  const r = props.at, pw = p.offsetWidth || 260, ph = p.offsetHeight || 240;
  let left = r.right + 8; if (left + pw > window.innerWidth - 8) left = Math.max(8, r.left - pw - 8);
  let top = r.top - 6; if (top + ph > window.innerHeight - 8) top = Math.max(8, window.innerHeight - ph - 8);
  pos.value = { left: left + 'px', top: Math.max(8, top) + 'px' };
}
const esc = (ev: KeyboardEvent): void => { if (ev.key === 'Escape') emit('close'); };
onMounted(() => { void nextTick(place); document.addEventListener('keydown', esc); });
onBeforeUnmount(() => document.removeEventListener('keydown', esc));
function onDown(ev: MouseEvent): void { down = ev.target === ev.currentTarget; }
function onClick(ev: MouseEvent): void { if (ev.target === ev.currentTarget && down) emit('close'); }
const rowTitle = (x: PickerVM['rows'][number]): string => x.name + ' · ' + (x.on ? tr('เรือปัจจุบันของใบนี้') : (tr('ใส่ใบนี้') + ' ' + x.myPax + ' ' + tr('คน') + ' → ' + x.next + '/' + x.cap));
</script>

<template>
  <Teleport to="body">
    <div :id="BPK_ID" style="position:fixed;inset:0;z-index:600;background:transparent" @mousedown="onDown" @click="onClick">
      <component :is="'style'">{{ css }}</component>
      <div :id="BPK_ID + '-panel'" ref="panel" class="bpk" :style="pos">
        <div class="bpk-h">
          <div class="bpk-who"><b>{{ vm.who }}</b><span>&#128676; {{ vm.myPax }} {{ tr('คน') }}{{ vm.code ? ' · ' + vm.code : '' }} · {{ vm.route }}{{ vm.up ? ' · ⤴' : '' }}{{ vm.splitN ? ' · ⇆ ' + vm.splitN + ' ' + tr('ลำ') : '' }}<template v-if="vm.wide"> · <em>{{ vm.ovnFallback ? tr('ขากลับ · ทุกลำของวัน') : 'all routes' }}</em></template></span></div>
          <button type="button" class="x" :title="tr('ปิด')" @click="emit('close')">&times;</button>
        </div>
        <div class="bpk-l">
          <template v-if="vm.rows.length">
            <div v-for="x in vm.rows" :key="x.id" class="bpk-b" :class="{ on: x.on }" :data-boat="x.id" :title="rowTitle(x)" @click="emit('pick', x.id)">
              <span class="av" :style="{ background: x.color }">{{ x.initials }}</span>
              <span class="nm"><b>{{ x.name }}</b><i>{{ x.pier }}{{ x.routeLabel ? ' · ' + x.routeLabel : '' }}</i></span>
              <em :class="{ ov: x.over }"><template v-if="x.on">{{ x.load }}/{{ x.cap }}</template><template v-else>{{ x.load }}&rarr;<b>{{ x.next }}</b>/{{ x.cap }}</template></em>
              <span class="bar"><s :style="{ width: x.pct2 + '%', background: (x.over ? '#E5484D' : x.color) + '40' }"></s><s :style="{ width: x.pct + '%', background: x.color }"></s></span>
              <span class="ck">{{ x.on ? '✓' : '' }}</span>
            </div>
          </template>
          <div v-else class="bpk-none">
            <template v-if="vm.wide">ยังไม่มีเรือลำไหนวิ่งในวันนี้เลย<br><span>ไปผูกเรือกับวันนี้ที่ Boat Operation ก่อน</span></template>
            <template v-else>เส้นทางนี้ยังไม่มีเรือในวันนี้<br><span>ไปผูกเรือกับเส้นทางที่ Boat Operation ก่อน</span></template>
          </div>
        </div>
        <div class="bpk-act">
          <button type="button" data-bpk="up" :class="{ on: !!vm.up }" :title="(vm.up ? 'Upgrade · ' + vm.up.fromName + ' · ' + tr('กดเพื่อยกเลิก') : tr('ย้ายใบนี้ไปโปรแกรมอื่น (Upgrade)')) + ' · opens legacy By trip'" @click.stop="emit('legacy', 'upgrade')">&#10548; {{ vm.up ? tr('ยกเลิก') : 'Upgrade' }} ↗</button>
          <button v-if="vm.canSplit" type="button" data-bpk="split" :class="{ on: vm.splitN > 0 }" :title="tr('แยกคนลงหลายลำ (กรุ๊ปใหญ่ที่ลำเดียวไม่พอ)') + ' · opens legacy By trip'" @click.stop="emit('legacy', 'boat split')">&#8646; {{ vm.splitN ? tp('แยก {0} ลำ', vm.splitN) : tr('แยกลำ') }} ↗</button>
          <button v-if="vm.cur" type="button" data-bpk="un" class="un" :title="tr('ถอดเรือออกจากใบนี้')" @click.stop="emit('pick', '')">&times; {{ tr('ถอด') }}</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>
