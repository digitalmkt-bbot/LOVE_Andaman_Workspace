<!-- "Avg pax · per program" (legacy bkV2RenderRouteAvgs, server figures as ops/73-ops-bk-calendar.js draws them). -->
<script setup lang="ts">
import { computed } from 'vue';
import type { RouteAvg } from './types';
import type { AvgMode } from '../stores/useBookingUi';

const props = defineProps<{ list: RouteAvg[]; mode: AvgMode }>();
const emit = defineEmits<{ (e: 'mode', m: AvgMode): void }>();

const modeLab = computed(() => ({ week: 'pax /week', day: 'pax /day', total: 'pax total' })[props.mode]);
const sub = computed(() => ({ week: '÷ weeks in month', day: '÷ days route ran', total: 'sum of all pax' })[props.mode]);
const valueOf = (f: RouteAvg) => (props.mode === 'week' ? f.per_week : props.mode === 'day' ? f.per_day : f.pax);
const plural = (n: number, w: string) => n + ' ' + w + (n === 1 ? '' : 's');
const MODES: { m: AvgMode; label: string }[] = [{ m: 'week', label: 'Weekly' }, { m: 'day', label: 'Daily' }, { m: 'total', label: 'Total' }];
</script>

<template>
  <div class="bkv2-routes">
    <div class="bkv2-routes-hd">
      <span class="bkv2-routes-ttl">Avg pax · per program</span>
      <span class="bkv2-routes-sub">{{ sub }}</span>
      <div class="bkv2-mode">
        <button v-for="x in MODES" :key="x.m" type="button" class="bkv2-mode-btn" :class="{ on: mode === x.m }" @click="emit('mode', x.m)">{{ x.label }}</button>
      </div>
    </div>
    <div class="bkv2-routes-grid">
      <div v-for="f in list" :key="f.family_id" class="bkv2-route-card" :style="{ borderLeftColor: f.color }">
        <div class="rc-name">{{ f.name }}</div>
        <div class="rc-meta">{{ f.bookings }} bookings · {{ plural(f.days_ran, 'day') }} ran · {{ plural(f.variants, 'variant') }}</div>
        <div class="rc-row">
          <div class="rc-unit">{{ modeLab }}</div>
          <div class="rc-val">{{ valueOf(f) }}</div>
        </div>
      </div>
    </div>
  </div>
</template>
