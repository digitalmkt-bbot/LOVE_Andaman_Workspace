<!-- §vue2a · Booking › Calendar in Vue (Phase 2a), beside legacy Booking › Calendar. Read-only: every figure comes from
     GET /v1/bookings/calendar (the same answer legacy's Calendar draws), drawn with legacy's CSS classes. Reads again after
     every save, own or another desk's (core/changes.ts). Double-click a day, or "Open day's bookings", opens By trip · date
     on that day: the Vue tab since §vue7a (bytrip/ByTripTab.vue). -->
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { api, todayTh } from '../../core/api';
import { onDataChange, touchesMonth } from '../../core/changes';
import { useBookingUi } from '../stores/useBookingUi';
import { useBookings } from '../stores/useBookings';
import MonthStats from './MonthStats.vue';
import RouteAvgs from './RouteAvgs.vue';
import MonthGrid from './MonthGrid.vue';
import SelectedDay from './SelectedDay.vue';
import MatrixView from './MatrixView.vue';
import AllBookings from '../list/AllBookings.vue';
import BookingDetail from '../detail/BookingDetail.vue';
import Approvals from '../approvals/Approvals.vue';
import SeatLocksTab from '../locks/SeatLocksTab.vue';
import CancelReport from '../cancellations/CancelReport.vue';
import ByTripTab from '../bytrip/ByTripTab.vue';
import CxwDialog from '../cancellations/CxwDialog.vue';
import NewBookingForm from '../form/NewBookingForm.vue';
import { useBookingForm } from '../stores/useBookingForm';
import { cxwBanner, cxwRowOf } from '../cancellations/cancellations';
import { useCancellations } from '../stores/useCancellations';
import { t as tr } from '../../core/i18n';
import { takeBookingOpen } from '../../core/handoff';

/* tabs not in Vue yet open legacy Booking at that tab (§vue7a: none left · By trip · date is the Vue tab) */
const LEGACY_TABS: { k: string; label: string }[] = [];
function openLegacyTab(tab: string) {
  try { window.laOpenBooking?.({ tab }); } catch (e) { console.warn('[laVue] open legacy tab failed', e); }
}
import type { CalendarDay } from './types';

const ui = useBookingUi();
/* §vueD3 · opened from the Dashboard (Vue): By trip on a day (and programme), or a booking's detail (core/handoff.ts) */
{
  const go = takeBookingOpen();
  if (go) {
    ui.formOpen = false;
    if (go.id) ui.detailId = go.id;
    else if (go.date) { ui.detailId = null; ui.routeId = go.route ?? null; ui.date = go.date; ui.tab = 'bytrip'; }
  }
}
/* §cxWhy · the count on the Cancellations tab (legacy cxwTabBadge, every tab) and the red bar on that tab (cxwBanner) */
const cx = useCancellations();
const cxBar = computed(() => cxwBanner(cx.cxw));
const cxRows = computed(() => (cx.cxw?.bookings ?? []).map(cxwRowOf));
const cxOpen = ref(false);
const data = useBookings();
/* §vue6a · + New booking (legacy bookingV2NewBooking): the form replaces the page, topbar included, as legacy's does */
const form = useBookingForm();
function newBooking() { form.open(); ui.formOpen = true; }
const today = todayTh();

const ready = ref(api.enabled());
const answer = computed(() => data.month(ui.kind, ui.month));
const loading = computed(() => data.isLoading(ui.kind, ui.month));
const error = computed(() => data.errorOf(ui.kind, ui.month));
const monthLabel = computed(() => {
  const [y, m] = ui.month.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
});

/* the picked day's week, Sun..Sat; a day of a month not loaded is null (and that month is asked for) */
const weekDates = computed(() => {
  if (!ui.selectedDate) return [] as string[];
  const d = new Date(ui.selectedDate + 'T00:00:00Z'), out: string[] = [];
  for (let i = 0; i < 7; i++) { const x = new Date(d); x.setUTCDate(d.getUTCDate() - d.getUTCDay() + i); out.push(x.toISOString().slice(0, 10)); }
  return out;
});
const week = computed<(CalendarDay | null)[]>(() => weekDates.value.map((date) => data.month(ui.kind, date.slice(0, 7)) ? (data.day(ui.kind, date) ?? zeroDay(date)) : null));
const selDay = computed(() => ui.selectedDate ? data.day(ui.kind, ui.selectedDate) : null);
function zeroDay(date: string): CalendarDay {
  return { date, total: 0, ad: 0, chd: 0, inf: 0, foc: 0, pk: 0, kl: 0, nt: 0, foc_pending: false, revenue: 0, bookings: 0, trips: 0, locked_exact: 0, badge_total: 0, has_orphan: false, families: [] };
}
/* months on screen: the month, plus the other month of a picked week that crosses a month end */
const monthsShown = computed(() => [...new Set([ui.month, ...weekDates.value.map((d) => d.slice(0, 7))])]);

function load(all = false) {
  ready.value = api.enabled();
  if (!ready.value) return;
  for (const ym of monthsShown.value) if (all || !data.month(ui.kind, ym)) void data.loadMonth(ui.kind, ym);
  const d = ui.selectedDate;
  if (d && (all || !data.avail[d])) void data.loadDay(d);
}
function openLocks() {
  try { window.laOpenBooking?.({ tab: 'locks' }); } catch (e) { console.warn('[laVue] open Seat Locks failed', e); }
}
/** §vue7a · the day's bookings: the Vue By trip tab on that day, every programme (legacy laOpenBooking({tab:'bytrip', date, route:null})) */
function openDay(date: string) {
  ui.date = date; ui.routeId = null; ui.detailId = null; ui.tab = 'bytrip';
}

let timer: ReturnType<typeof setTimeout> | null = null;
let stop: (() => void) | null = null;
let cxTimer: ReturnType<typeof setTimeout> | null = null;
let cxStop: (() => void) | null = null;
onMounted(() => {
  load(true);
  if (api.enabled()) void cx.loadCxw();
  // a cancel, restore or reason anywhere: the list is asked again (legacy: laOps.onWrite → the next draw reads it)
  cxStop = onDataChange(() => { if (cxTimer) clearTimeout(cxTimer); cxTimer = setTimeout(() => { if (api.enabled()) void cx.loadCxw(); }, 400); });
  // a burst of saves (a bulk edit, the feed catching up) becomes one read of each month on screen
  stop = onDataChange((c) => {
    if (!monthsShown.value.some((ym) => touchesMonth(c, ym)) && !(ui.selectedDate && (!c.days || c.days.includes(ui.selectedDate)))) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => load(true), 400);
  });
});
onBeforeUnmount(() => { if (timer) clearTimeout(timer); if (stop) stop(); if (cxTimer) clearTimeout(cxTimer); if (cxStop) cxStop(); });
watch(() => [ui.kind, ui.month], () => load(true));
watch(monthsShown, () => load(false));
watch(() => ui.selectedDate, () => load(false));
</script>

<template>
  <div v-if="ui.formOpen && ready && form.draft" class="bkv2"><NewBookingForm /></div>
  <template v-else>
  <div class="bkv2 bkv2-topcard">
    <div class="bkv2-topbar2" style="flex-wrap:wrap">
      <div class="bkv2-utabs">
        <button type="button" class="bkv2-utab" :class="{ on: ui.tab === 'cal' }" @click="ui.tab = 'cal'; ui.detailId = null">Calendar</button>
        <button type="button" class="bkv2-utab" :class="{ on: ui.tab === 'bytrip' }" @click="ui.tab = 'bytrip'; ui.detailId = null">By trip · date</button>
        <button type="button" class="bkv2-utab" :class="{ on: ui.tab === 'all' }" @click="ui.tab = 'all'; ui.detailId = null">All bookings</button>
        <button type="button" class="bkv2-utab" :class="{ on: ui.tab === 'approvals' }" @click="ui.tab = 'approvals'; ui.detailId = null">{{ tr('รออนุมัติ') }}</button>
        <button type="button" class="bkv2-utab" :class="{ on: ui.tab === 'locks' }" @click="ui.tab = 'locks'; ui.detailId = null">Seat Locks</button>
        <button type="button" class="bkv2-utab" :class="{ on: ui.tab === 'cancel' }" @click="ui.tab = 'cancel'; ui.detailId = null">Cancellations{{ cxRows.length ? ' ' : '' }}<span v-if="cxRows.length" :title="cxRows.length + ' ใบถูกยกเลิกแต่ยังไม่ระบุเหตุผล'" style="display:inline-block;background:#A32D2D;color:#fff;border-radius:99px;padding:0 6px;font-size:10.5px;font-weight:800;line-height:16px;margin-left:4px;vertical-align:1px">{{ cxRows.length }}</span></button>
        <button v-for="t in LEGACY_TABS" :key="t.k" type="button" class="bkv2-utab" :title="t.label + ' · opens legacy Booking'" @click="openLegacyTab(t.k)">{{ t.label }} ↗</button>
      </div>
      <template v-if="ui.tab === 'cal'">
        <span class="bkv2-topdiv"></span>
        <div class="bkv2-vseg">
          <button type="button" class="bkv2-vsegbtn" :class="{ on: ui.view === 'cal' }" title="Calendar view" @click="ui.view = 'cal'">▦</button>
          <button type="button" class="bkv2-vsegbtn" :class="{ on: ui.view === 'mx' }" title="Matrix view" @click="ui.view = 'mx'">▤</button>
        </div>
        <div class="bkv2-datechip">
          <button class="bkv2-dcbtn" type="button" aria-label="Previous month" @click="ui.stepMonth(-1)">‹</button>
          <span class="bkv2-dclbl">{{ monthLabel }}</span>
          <button class="bkv2-dcbtn" type="button" aria-label="Next month" @click="ui.stepMonth(1)">›</button>
        </div>
        <button class="bkv2-todaylink" type="button" @click="ui.goToday()">Today</button>
      </template>
      <span style="font-size:11px;color:var(--ink-soft,#888)">Vue preview<span v-if="loading && ui.tab === 'cal'"> · loading…</span></span>
      <div class="bkv2-topspacer"></div>
      <button v-if="ready" type="button" class="bkv2-newbtn2 bkvue-newbtn" @click="newBooking">+ New booking</button>
    </div>
  </div>

  <div v-if="ui.tab === 'cancel' && cxBar" class="bkv2 cxw-bar" style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;background:#FDEEEC;border:1px solid #E89A92;border-radius:12px;padding:10px 14px;margin:8px 0">
    <span style="font-size:13px;font-weight:800;color:#A32D2D">{{ cxBar.title }}</span>
    <span style="font-size:12px;color:#8a3a30">{{ cxBar.sub }}</span>
    <span style="flex:1"></span>
    <button type="button" style="background:#A32D2D;color:#fff;border:none;font-family:inherit;font-size:12px;font-weight:700;padding:7px 14px;border-radius:8px;cursor:pointer" @click="cxOpen = true">ระบุเหตุผล</button>
  </div>
  <CxwDialog v-if="cxOpen" :rows="cxRows" @close="cxOpen = false" />

  <!-- the booking detail covers the tab below it; the list stays mounted (hidden) so Back finds it where it was -->
  <div v-if="ui.detailId && ready" class="bkv2 bkv2-bodycard"><BookingDetail :id="ui.detailId" @close="ui.detailId = null" /></div>
  <div v-show="!(ui.detailId && ready)" class="bkv2 bkv2-bodycard">
    <AllBookings v-if="ui.tab === 'all' && ready" />
    <Approvals v-else-if="ui.tab === 'approvals' && ready" />
    <SeatLocksTab v-else-if="ui.tab === 'locks' && ready" />
    <CancelReport v-else-if="ui.tab === 'cancel' && ready" />
    <ByTripTab v-else-if="ui.tab === 'bytrip' && ready" />
    <div v-else-if="!ready" style="padding:16px;font-size:12px;color:var(--ink-soft,#888)">Log in to operation-backend to see this page.</div>
    <div v-else-if="error && !answer" style="padding:16px;font-size:12px;color:#A32D2D">
      Could not read {{ monthLabel }}: {{ error }} <button type="button" class="bkv2-todaylink" @click="load(true)">Retry</button>
    </div>
    <div v-else-if="!answer" style="padding:16px;font-size:12px;color:var(--ink-soft,#888)">Loading {{ monthLabel }}…</div>
    <template v-else>
      <MonthStats :stats="answer.stats" :month-label="monthLabel.toUpperCase()" />
      <RouteAvgs :list="answer.route_avgs" :mode="ui.avgMode" @mode="(m) => (ui.avgMode = m)" />
      <div class="bkv2-split" :class="{ nopanel: ui.panelHid }">
        <MatrixView v-if="ui.view === 'mx' && answer.matrix" :month="ui.month" :matrix="answer.matrix" :today="today" />
        <div v-else class="bkv2-cal">
          <div v-if="error" style="margin:0 0 8px;padding:8px 12px;border:1px solid #F1C9C9;background:#FDF3F3;border-radius:8px;color:#A32D2D;font-size:12px">
            Could not refresh: {{ error }} · showing the last answer
          </div>
          <div class="bkv2-cal-filter">
            <span class="bkv2-cal-filter-lab">Programs</span>
            <button type="button" class="bkv2-cal-fpill" :class="{ on: !ui.calFams.length }" @click="ui.allFamilies()">All</button>
            <button v-for="f in answer.route_avgs" :key="f.family_id" type="button" class="bkv2-cal-fpill"
              :class="{ on: ui.calFams.includes(f.family_id) }" :style="{ '--fc': f.color }" @click="ui.toggleFamily(f.family_id)">
              <span class="dot" :style="{ background: f.color }"></span>{{ f.name }}
            </button>
          </div>
          <MonthGrid :month="ui.month" :days="answer.days" :families="answer.route_avgs" :filter="ui.calFams"
            :selected="ui.selectedDate" :today="today" :loading="loading" @pick="ui.selectDay" @open="openDay" />
        </div>
        <div v-if="ui.panelHid" class="bkv2-selrail" title="กางแผงรายละเอียดวัน" @click="ui.panelHid = false"><span class="ar">‹</span><span class="tx">รายละเอียดวัน</span></div>
        <SelectedDay v-else :date="ui.selectedDate" :day="selDay" :week="week" :families="answer.route_avgs" :today="today"
          :matrix="answer.matrix?.families ?? []" :avail="ui.selectedDate ? (data.avail[ui.selectedDate] ?? null) : null"
          :closures="ui.selectedDate ? (data.closures[ui.selectedDate] ?? null) : null" @open="openDay" @locks="openLocks" @hide="ui.panelHid = true" />
      </div>
    </template>
  </div>
  </template>
</template>
