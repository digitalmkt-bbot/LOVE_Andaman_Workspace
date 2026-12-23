<!-- §vueD1 · the Dashboard's header bar (legacy _dvHead, 04-data-core.js): day stepper and picker, the day's chips, and the
     "⚠ ต้องจัดการ N" chip with its popover. Same markup and classes as legacy, so DV_CSS draws both alike. -->
<script setup lang="ts">
import { computed, ref } from 'vue';
import { t } from '../core/i18n';
import { dateParts, moneyShort, type DayKpi, type Todo } from './dashboard';

const props = defineProps<{ date: string; today: string; kpi: DayKpi; made: number | null; todo: Todo; pending?: boolean; monitor?: boolean }>();
const emit = defineEmits<{ (e: 'date', ds: string): void; (e: 'shift', n: number): void; (e: 'monitor'): void }>();

const parts = computed(() => dateParts(props.date));
const isToday = computed(() => props.date === props.today);
const monAbbr = (): string[] => { try { const m = window.laMonAbbr?.(); if (m && m.length === 12) return m; } catch { /* fall back */ } return ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']; };
const outLbl = computed(() => (isToday.value ? t('ออกวันนี้') : t('ออก') + ' ' + parts.value.day + ' ' + monAbbr()[parts.value.monthIdx]));
const popOpen = ref(false);
/* §dashDeck · the chips sit folded behind one small button (the strip below already shows the figures) */
const chipsOpen = ref(false);
const crSub = computed(() => props.todo.crNames.slice(0, 2).join(' · ') || 'ไม่มี');

function navTo(view: string) { window.nav?.(document.querySelector('[data-view=' + view + ']')); }
const go = {
  approvals: () => window.laOpenBooking?.({ tab: 'approvals' }),
  bytrip: () => window.laOpenBooking?.({ tab: 'bytrip', date: props.todo.wxDate || props.today }),
  cancels: () => window.laOpenBooking?.({ tab: 'all' }),
  accounting: () => navTo('accounting'),
  agents: () => navTo('agents'),
};
</script>

<template>
  <div class="dv-hd"><div class="dv-hdtop">
    <button class="dv-arw" :title="t('วันก่อนหน้า')" @click="emit('shift', -1)">&lsaquo;</button>
    <span class="dv-dnum">{{ parts.day }}</span>
    <span class="dv-dgrp"><span class="dv-dwk">{{ parts.weekday }}</span>
      <span class="dv-dmo">{{ parts.month }}
        <input type="date" :value="date" @change="emit('date', ($event.target as HTMLInputElement).value)"></span></span>
    <button class="dv-arw" :title="t('วันถัดไป')" @click="emit('shift', 1)">&rsaquo;</button>
    <button v-if="!isToday" class="dv-today" @click="emit('date', today)">TODAY</button>
    <span class="dv-brand"><i class="dk-brs">LOVE ANDAMAN</i><i class="dk-brb">DASHBOARD</i></span>
    <span class="dv-kpi" :class="{ 'dk-open': chipsOpen }">
      <button type="button" class="dk-sumbt" :class="{ warn: !pending && todo.total > 0 }" :aria-expanded="chipsOpen" :title="t('ดูตัวเลขของวันและเรื่องที่ต้องจัดการ')"
        @click="chipsOpen = !chipsOpen; if (!chipsOpen) popOpen = false"><template v-if="!pending && todo.total > 0">&#9888; <em>{{ todo.total }}</em></template><template v-else>&#9432;</template> {{ chipsOpen ? '›' : '‹' }}</button>
      <span class="dv-chip">{{ outLbl }} <b>{{ pending ? '…' : kpi.pax }}</b> pax</span>
      <span class="dv-chip ok">fill <b>{{ pending ? '…' : kpi.fill + '%' }}</b></span>
      <span class="dv-chip">{{ t('ว่าง') }} <b>{{ pending ? '…' : kpi.free }}</b></span>
      <span class="dv-chip">{{ t('จองเข้า') }} <b>{{ made ?? '…' }}</b> {{ t('ใบ') }}</span>
      <span v-if="pending" class="dv-chip" role="status">Loading…</span>
      <span v-else-if="todo.total > 0" class="dv-chip warn" @click="popOpen = !popOpen">&#9888; {{ t('ต้องจัดการ') }} <b>{{ todo.total }}</b> &rsaquo;</span>
      <span v-else class="dv-chip ok">&#10003; {{ isToday ? t('วันนี้เคลียร์') : t('เคลียร์แล้ว') }}</span>
      <button type="button" class="dk-monbt" :title="monitor ? t('ออกจากโหมดจอมอนิเตอร์') : t('ฉายขึ้นจอ · เต็มจอ ตัวใหญ่ ซ่อนปุ่ม')" @click="emit('monitor')">
        <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>{{ monitor ? 'Exit monitor' : 'Monitor mode' }}</button>
    </span>
    <div v-if="todo.total > 0" id="dvvue-pop" class="dv-pop" :style="{ display: popOpen ? 'block' : 'none' }">
      <div class="ph">&#9888; ต้องจัดการ · {{ todo.total }} เรื่อง</div>
      <div class="dv-pr" @click="go.approvals()"><span class="t">รออนุมัติ<i>over-cap · discount · FOC</i></span><span><span class="n">{{ todo.pend }}</span></span></div>
      <div class="dv-pr" @click="go.bytrip()"><span class="t">ทริป cancel (weather)<i>รอ resolve</i></span><span><span class="n">{{ todo.wx }}</span></span></div>
      <div class="dv-pr" @click="go.cancels()"><span class="t">ยกเลิกวันนี้<i>booking ที่ถูกยกเลิก</i></span><span><span class="n">{{ todo.cxl }}</span></span></div>
      <div class="ph" style="margin:10px 0 8px;color:#A8BAD8">ค้างสะสม · ไม่ใช่งานวันนี้</div>
      <div class="dv-pr" @click="go.accounting()"><span class="t">ยังไม่ได้วางบิล<i>เลย cutoff · {{ todo.unAg }} เจ้า</i></span><span><span class="n">{{ todo.unN.toLocaleString() }}</span><span class="mn">{{ moneyShort(todo.unB) }}</span></span></div>
      <div class="dv-pr" @click="go.agents()"><span class="t">เอเย่นต์เครดิตเกิน<i>{{ crSub }}</i></span><span><span class="n">{{ todo.crN }}</span><span class="mn">{{ moneyShort(todo.crB) }}</span></span></div>
    </div>
  </div></div>
</template>
