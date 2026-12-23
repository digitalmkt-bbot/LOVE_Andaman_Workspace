<!-- §vueD1 · the Dashboard's "Boat Operating" card (legacy renderDash todoCard + boatListSlot + boatMoreSlot): boats out of the ready
     ones, fill, free seats, the piers and the boats out. Figures from GET /v1/dashboard (summary, routes[], boats[]); piers and colours
     from GET /v1/routes. A boat's heads are legacy's share of its route's sold seats, in Boat Operation's order (dashboard.ts boatRows). -->
<script setup lang="ts">
import { computed } from 'vue';
import { t, tp } from '../core/i18n';
import type { BoatRow, DayKpi, PierRow } from './dashboard';
import { vivid } from './deck';

const props = defineProps<{ kpi: DayKpi; piers: PierRow[]; boats: BoatRow[]; isToday: boolean; dayLbl: string }>();
const outLbl = computed(() => (props.isToday ? t('ออกวันนี้') : t('ออก') + ' ' + props.dayLbl));
function openBoatOp() { window.nav?.(document.querySelector('[data-view=op]')); }
</script>

<template>
  <div class="dv-c">
    <div class="dv-ct"><span class="big">Boat Operating</span>
      <span class="sp"></span>
      <span class="dv-cnt" :class="{ go: kpi.operating > 0 }">{{ kpi.operating }} / {{ kpi.ready }} {{ t('พร้อม') }}</span></div>
    <div class="dv-avrow">
      <div class="dv-av"><span class="v">{{ kpi.operating }}</span><span class="k">{{ outLbl }}</span><span class="u">{{ tp('จาก {0} ลำ', kpi.ready) }}</span></div>
      <div class="dv-avs"></div>
      <div class="dv-av"><span class="v" style="color:#0C6B47">{{ kpi.fill }}<span style="font-size:12px">%</span></span><span class="k">fill</span><span class="u">{{ kpi.pax }}/{{ kpi.cap }}</span></div>
      <div class="dv-avs"></div>
      <div class="dv-av"><span class="v" :style="{ color: kpi.free > 0 ? '#B4560A' : '#3a3a36' }">{{ kpi.free }}</span><span class="k">{{ t('ที่นั่งว่าง') }}</span><span class="u">{{ t('ทั้งวัน') }}</span></div>
    </div>
    <div v-if="piers.length" class="dv-blist">
      <div class="dv-sec">{{ t('ท่าเรือ') }}</div>
      <div v-for="p in piers" :key="p.id" class="dv-pr2">
        <span class="pm" :style="{ background: p.color }">{{ p.short }}</span>
        <span class="tx"><span class="n">{{ p.name }}</span><span class="s">{{ p.boats }} ลำ · {{ p.pct }}% fill</span></span>
        <span class="rt"><b>{{ p.free }}</b><i>ว่าง / {{ p.cap }}</i></span>
        <span class="dk-fb" aria-hidden="true"><i :style="{ width: Math.min(100, p.pct) + '%' }"></i></span>
      </div>
      <template v-if="boats.length">
        <div class="dv-sec">{{ isToday ? t('เรือที่ออกวันนี้') : t('เรือที่ออก') + ' ' + dayLbl }}</div>
        <div class="dk-bth" aria-hidden="true"><span></span><span><span>Boat</span><span>Programme</span></span><span>Free / seats</span><span>Fill</span></div>
        <div v-for="b in boats" :key="b.id" class="dv-pr2 bt" :class="{ full: b.free <= 0, low: b.free > 0 && b.free <= 5 }" @click="openBoatOp">
          <span class="pm" :style="{ background: b.color }">{{ b.badge }}</span>
          <span class="tx"><span class="n">{{ b.name }}</span><span class="s">{{ b.pier }} · {{ b.route }}</span></span>
          <span class="rt"><b :style="{ color: b.tone }">{{ b.free }}</b><i>{{ t('ว่าง') }} / {{ b.cap }}</i></span>
          <span class="dk-fb" aria-hidden="true"><i :style="{ width: Math.min(100, b.pct) + '%', background: vivid(b.color) }"></i></span>
        </div>
      </template>
    </div>
    <div v-else class="dv-empty">{{ isToday ? t('ไม่มีเรือออกวันนี้') : t('ไม่มีเรือออก') + ' ' + dayLbl }}</div>
    <div v-if="boats.length" class="dv-more" @click="openBoatOp"><b>{{ boats.length }}</b> {{ t('ลำ · เปิด Boat Operation') }} &rsaquo;</div>
  </div>
</template>
