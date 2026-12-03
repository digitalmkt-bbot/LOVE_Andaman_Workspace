<!-- §vueD1 · Dashboard in Vue (Phase D1), beside the legacy Dashboard. Read-only: the header bar and the Boat Operating card, from
     GET /v1/dashboard (the answer the legacy Dashboard draws), drawn with legacy's own stylesheet (DV_CSS, core/legacyCss.ts dashCss).
     The other cards (seat calendar, bookings overview, bookings/day, live bookings) come in D2-D4; until then their places say so and
     open the legacy Dashboard. Reads again after every save, own or another desk's (core/changes.ts). -->
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted } from 'vue';
import { api, todayTh } from '../core/api';
import { onDataChange } from '../core/changes';
import { dashCss } from '../core/legacyCss';
import { t } from '../core/i18n';
import { boatRows, dateParts, dayKpi, pierRows, shiftDay, todo } from './dashboard';
import { useDashboard } from './useDashboard';
import DashHead from './DashHead.vue';
import BoatOperating from './BoatOperating.vue';

const css = dashCss();
const dash = useDashboard();
const today = todayTh();
const ready = computed(() => api.enabled());

const answer = computed(() => dash.answer);
const kpi = computed(() => (answer.value ? dayKpi(answer.value.summary) : { pax: 0, cap: 0, fill: 0, free: 0, operating: 0, ready: 0 }));
const td = computed(() => todo(answer.value, today));
const cat = computed(() => dash.routes ?? []);
const piers = computed(() => (answer.value ? pierRows(answer.value, cat.value) : []));
const boats = computed(() => (answer.value ? boatRows(answer.value, cat.value) : []));
const isToday = computed(() => dash.date === today);
const dayLbl = computed(() => {
  const p = dateParts(dash.date);
  let m: string[] = [];
  try { m = window.laMonAbbr?.() ?? []; } catch { m = []; }
  return p.day + ' ' + (m[p.monthIdx] || ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][p.monthIdx]);
});

function openLegacy() { window.nav?.(document.querySelector('.nav-item[data-view=dashboard]')); }

let timer: ReturnType<typeof setTimeout> | null = null;
let off: (() => void) | null = null;
onMounted(() => {
  void dash.load();
  // any save can move the day's figures or the company-wide "ต้องจัดการ" counts: read again, once per burst
  off = onDataChange(() => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => { timer = null; void dash.load(true); }, 400);
  });
});
onBeforeUnmount(() => { if (timer) clearTimeout(timer); off?.(); });
</script>

<template>
  <div>
    <component :is="'style'" id="dashvue-css">{{ css }}</component>
    <div v-if="!ready" style="padding:24px;font-size:12px;color:#fff">Log in to operation-backend to see the Dashboard.</div>
    <div v-else class="dv-fr">
      <DashHead :date="dash.date" :today="today" :kpi="kpi" :made="dash.madeToday" :todo="td"
        @date="dash.setDate($event)" @shift="dash.setDate(shiftDay(dash.date, $event))" />
      <div v-if="dash.state === 'failed'" style="padding:6px 16px;background:#FCEBEB;color:#A32D2D;font-size:11px;font-weight:700">Dashboard server data unavailable</div>
      <div v-else-if="!answer" style="padding:6px 16px;background:#FFF4D6;color:#8A5A00;font-size:11px;font-weight:700">Loading current Dashboard data from server…</div>
      <div class="dv-grid">
        <div class="dv-col">
          <BoatOperating :kpi="kpi" :piers="piers" :boats="boats" :is-today="isToday" :day-lbl="dayLbl" />
          <div class="dv-c dvvue-soon"><div class="dv-ct"><span class="big">Live bookings · B2C</span></div>
            <div class="dv-empty">Phase D4 · <a href="#" @click.prevent="openLegacy">{{ t('เปิด') }} Dashboard</a></div></div>
        </div>
        <div class="dv-col">
          <div class="dv-c dvvue-soon"><div class="dv-ct"><span class="big">Seats available</span></div>
            <div class="dv-empty">Phase D3 · <a href="#" @click.prevent="openLegacy">{{ t('เปิด') }} Dashboard</a></div></div>
          <div class="dv-c dvvue-soon"><div class="dv-ct"><span class="big">Bookings overview</span></div>
            <div class="dv-empty">Phase D2 · <a href="#" @click.prevent="openLegacy">{{ t('เปิด') }} Dashboard</a></div></div>
        </div>
        <div class="dv-col">
          <div class="dv-c dvvue-soon"><div class="dv-ct"><span class="big">Bookings / day</span></div>
            <div class="dv-empty">Phase D2 · <a href="#" @click.prevent="openLegacy">{{ t('เปิด') }} Dashboard</a></div></div>
          <div class="dv-c dvvue-soon"><div class="dv-ct"><span class="big">Live bookings · B2B</span></div>
            <div class="dv-empty">Phase D4 · <a href="#" @click.prevent="openLegacy">{{ t('เปิด') }} Dashboard</a></div></div>
        </div>
      </div>
    </div>
  </div>
</template>
