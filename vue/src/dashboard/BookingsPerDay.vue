<!-- §vueD2 · the Dashboard's "Bookings / day" card (legacy §dashV3 `ai`): pax booked per sale day over the last 7 or 30 days ending on the
     picked day, a line through the bar tops, the average against the 7 / 30 days before. Counts from GET /v1/bookings/daily-counts. -->
<script setup lang="ts">
import { computed } from 'vue';
import { t, tp } from '../core/i18n';
import { BD_H, BD_W, bdView } from './overview';

const props = defineProps<{ counts: Record<string, { bk: number; pax: number }>; date: string; today: string; range: 7 | 30; dayLbl: string }>();
const emit = defineEmits<{ (e: 'range', n: 7 | 30): void }>();
const v = computed(() => bdView(props.counts, props.date, props.today, props.range));
</script>

<template>
  <div class="dv-bd">
    <div class="dv-bdhd"><span class="dv-bdt">Bookings / day</span>
      <span class="dv-bdseg"><b :class="{ on: range === 7 }" @click="emit('range', 7)">{{ t('7 วัน') }}</b><b :class="{ on: range === 30 }" @click="emit('range', 30)">{{ t('30 วัน') }}</b></span>
      <span class="dv-bdup" :class="v.delta >= 0 ? 'up' : 'dn'">{{ v.delta >= 0 ? '↗' : '↘' }} {{ v.delta === 0 ? 'flat' : (v.delta > 0 ? '+' : '−') + v.pct + '%' }}</span></div>
    <div class="dv-bdchart">
      <svg :viewBox="'0 0 ' + BD_W + ' ' + BD_H" preserveAspectRatio="none">
        <path :d="v.path" fill="none" stroke="#fff" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round" />
        <path :d="v.path" fill="none" stroke="#0B4C3A" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" opacity=".95" />
      </svg>
      <div class="dv-bdcols">
        <div v-for="c in v.cols" :key="c.ds" class="dv-bdcol" :class="{ now: c.sel, tdy: c.today && !c.sel }">
          <span class="dv-bdv">{{ v.slim && !c.sel && !c.today ? '' : c.pax }}</span>
          <span class="dv-bdbar"><i :style="{ height: c.h.toFixed(1) + '%' }"></i></span>
          <span class="dv-bddw">{{ c.showLabel ? c.wd : ' ' }}</span>
          <span class="dv-bddd">{{ c.showLabel ? c.dd : ' ' }}</span>
          <span class="dv-bdbk">{{ v.slim ? ' ' : c.bk + ' bk' }}</span>
          <span v-if="c.today" class="dv-bdtd">TODAY</span>
          <span v-else-if="c.sel" class="dv-bdtd sel">{{ t('เลือกอยู่') }}</span>
        </div>
      </div>
    </div>
    <div class="dv-bdfoot">
      <div class="s"><b>{{ v.avg }}</b><i>{{ tp('เฉลี่ย {0} วัน', range) }}</i><u>{{ t('pax / วัน') }}</u></div><div class="sep"></div>
      <div class="s"><b>{{ v.sel.pax }}</b><i>{{ dayLbl }}</i><u>{{ v.sel.bk }} bk</u></div><div class="sep"></div>
      <div class="s"><b class="dim">{{ v.prevAvg }}</b><i>{{ tp('{0} วันก่อนหน้า', range) }}</i><u>vs prev</u></div>
    </div>
  </div>
</template>
