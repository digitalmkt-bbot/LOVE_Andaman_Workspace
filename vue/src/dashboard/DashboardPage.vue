<!-- §vueD1 · Dashboard in Vue (Phase D1), beside the legacy Dashboard. Read-only: the header bar and the Boat Operating card, from
     GET /v1/dashboard (the answer the legacy Dashboard draws), drawn with legacy's own stylesheet (DV_CSS, core/legacyCss.ts dashCss).
     §vueD2 adds Bookings overview and Bookings / day, §vueD3 Seats available (calendar / programmes), §vueD4 the two Live bookings cards
     and the day-detail popup. Reads again after every save, own or another desk's (core/changes.ts). -->
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { api, todayTh } from '../core/api';
import { onDataChange } from '../core/changes';
import { dashCss } from '../core/legacyCss';
import { deckCss } from './deckCss';
import { bdView } from './overview';
import DashStrip from './DashStrip.vue';
import { t } from '../core/i18n';
import { boatRows, dateParts, dayKpi, pierRows, shiftDay, todo } from './dashboard';
import { useDashboard } from './useDashboard';
import DashHead from './DashHead.vue';
import BoatOperating from './BoatOperating.vue';
import BookingsOverview from './BookingsOverview.vue';
import BookingsPerDay from './BookingsPerDay.vue';
import SeatsCard from './SeatsCard.vue';
import LiveCard from './LiveCard.vue';
import DayDetail from './DayDetail.vue';

const css = dashCss() + deckCss();
const dash = useDashboard();
const today = todayTh();
const ready = computed(() => api.enabled());

const answer = computed(() => dash.answer);
const kpi = computed(() => (answer.value ? dayKpi(answer.value.summary) : { pax: 0, cap: 0, fill: 0, free: 0, operating: 0, ready: 0 }));
const td = computed(() => todo(answer.value, today));
const cat = computed(() => dash.routes ?? []);
const boats = computed(() => (answer.value ? boatRows(answer.value, cat.value, dash.dayDeps, dash.boats ?? {}) : []));
const piers = computed(() => pierRows(boats.value));
const isToday = computed(() => dash.date === today);
const mon = (() => {
  try { const m = window.laMonAbbr?.(); if (m && m.length === 12) return m; } catch { /* fall back */ }
  return ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
})();
const dayLbl = computed(() => { const p = dateParts(dash.date); return p.day + ' ' + mon[p.monthIdx]; });
/* legacy _dsLbl: "วันนี้" on today, else the day */
const dsLbl = computed(() => (isToday.value ? t('วันนี้') : dayLbl.value));
/* legacy deltaSeats: the day's booked seats against yesterday's (both the server's day answers) */
const deltaSeats = computed(() => (dash.yesterday == null ? null : kpi.value.pax - dash.yesterday));

/* §dashDeck · the figure strip's own reads of what the cards below already hold */
const madeDay = computed(() => (dash.counts[dash.date] ? { bk: dash.dayCounts[dash.date]?.bk ?? 0, pax: dash.dayCounts[dash.date]?.pax ?? 0 } : null));
const trend = computed(() => { if (!dash.counts[dash.date]) return null; const v = bdView(dash.dayCounts, dash.date, today, 7); return { delta: v.delta, pct: v.pct, avg: v.avg }; });
const sumOf = (side: 'b2b' | 'b2c') => dash.feedDays[dash.date]?.[side]?.summary ?? null;
/* Monitor mode: the page alone, full screen, bigger type, no buttons — for a wall screen. Esc (leaving full screen) ends it. */
const monitor = ref(false);
const frame = ref<HTMLElement | null>(null);
function setMonitor(on: boolean) {
  monitor.value = on;
  document.documentElement.classList.toggle('dk-monitor', on);
  try {
    if (on && !document.fullscreenElement) void frame.value?.requestFullscreen?.().catch(() => { /* stays as a full-window layer */ });
    else if (!on && document.fullscreenElement) void document.exitFullscreen?.().catch(() => { /* already out */ });
  } catch { /* full screen refused: the full-window layer still shows */ }
}
const onFs = () => { if (!document.fullscreenElement && monitor.value) setMonitor(false); };
const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && monitor.value) setMonitor(false); };

let timer: ReturnType<typeof setTimeout> | null = null;
let off: (() => void) | null = null;
onMounted(() => {
  void dash.load();
  document.addEventListener('fullscreenchange', onFs);
  document.addEventListener('keydown', onKey);
  // any save can move the day's figures or the company-wide "ต้องจัดการ" counts: read again, once per burst
  off = onDataChange(() => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => { timer = null; void dash.load(true); }, 400);
  });
});
onBeforeUnmount(() => {
  if (timer) clearTimeout(timer); off?.();
  document.removeEventListener('fullscreenchange', onFs); document.removeEventListener('keydown', onKey);
  if (monitor.value) setMonitor(false);
});
</script>

<template>
  <div>
    <component :is="'style'" id="dashvue-css">{{ css }}</component>
    <div v-if="!ready" style="padding:24px;font-size:12px;color:#fff">Log in to operation-backend to see the Dashboard.</div>
    <div v-else ref="frame" class="dv-fr dk" :class="{ 'dk-mon': monitor }">
      <DashHead :date="dash.date" :today="today" :kpi="kpi" :pending="!answer" :made="dash.counts[dash.date] ? dash.madeToday : null" :todo="td" :monitor="monitor"
        @monitor="setMonitor(!monitor)" @date="dash.setDate($event)" @shift="dash.setDate(shiftDay(dash.date, $event))" />
      <div v-if="dash.state === 'failed'" role="status" style="padding:6px 16px;background:#FCEBEB;color:#A32D2D;font-size:11px;font-weight:700">Dashboard server data unavailable <button @click="dash.load(true)">Retry</button></div>
      <div v-else-if="!answer" style="padding:6px 16px;background:#FFF4D6;color:#8A5A00;font-size:11px;font-weight:700">Loading current Dashboard data from server…</div>
      <DashStrip :kpi="kpi" :pending="!answer" :is-today="isToday" :day-lbl="dayLbl" :made="madeDay" :b2b="sumOf('b2b')" :b2c="sumOf('b2c')" :trend="trend" />
      <div class="dv-grid">
        <div class="dv-col">
          <BoatOperating v-if="answer && dash.routes && dash.boats && dash.deps[dash.date]" :kpi="kpi" :piers="piers" :boats="boats" :is-today="isToday" :day-lbl="dayLbl" />
          <div v-else class="dv-c" role="status" style="padding:24px">
            {{ dash.boatFailed || dash.state === 'failed' ? 'Boat details could not load.' : 'Loading boat details…' }}
            <button v-if="dash.boatFailed || dash.state === 'failed'" @click="dash.load(true)">Retry</button>
          </div>
          <LiveCard side="b2c" @detail="dash.ddOpenFor($event)" />
        </div>
        <div class="dv-col">
          <SeatsCard :today="today" />
          <BookingsOverview v-if="dash.overviewAnswer" :answer="dash.overviewAnswer" :mode="dash.ovMode" :state="dash.chartState" :cat="cat" :boats="dash.boatNames" :today="today"
            :day-lbl="dsLbl" :is-today="isToday" :mon="mon" :delta-seats="deltaSeats" @mode="dash.setOverview($event)" @retry="dash.loadWindow(dash.ovMode, true)" />
        </div>
        <div class="dv-col">
          <BookingsPerDay v-if="dash.counts[dash.date]" :counts="dash.dayCounts" :date="dash.date" :today="today" :range="dash.bdRange" :day-lbl="dsLbl" @range="dash.bdRange = $event" />
          <div v-else class="dv-bd" role="status" style="padding:24px">
            {{ dash.countsStatus[dash.date] === 'failed' ? 'Bookings / day could not load.' : 'Loading bookings / day…' }}
            <button v-if="dash.countsStatus[dash.date] === 'failed'" @click="dash.load(true)">Retry</button>
          </div>
          <LiveCard side="b2b" @detail="dash.ddOpenFor($event)" />
        </div>
      </div>
      <DayDetail v-if="dash.ddOpen" />
    </div>
  </div>
</template>
