<!-- §vue0 · Phase 0 proof page: the month's four booking cards, drawn by Vue from the same server answer
     (GET /v1/bookings/calendar) the legacy Calendar tab draws them from. Same CSS classes as legacy
     (bkv2-stats / bkv2-stat in css/01-base.css), so the two tabs should look and count the same.
     Refreshes on every save, own or remote (core/changes.ts). Phase 2 replaces this with the real Calendar. -->
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { api } from '../../core/api';
import { onDataChange, touchesMonth } from '../../core/changes';
import { useBookingUi } from '../stores/useBookingUi';
import { useBookings } from '../stores/useBookings';

const ui = useBookingUi();
const data = useBookings();

const ready = ref(api.enabled());
const stats = computed(() => data.monthStats(ui.kind, ui.month));
const loading = computed(() => data.isLoading(ui.kind, ui.month));
const error = computed(() => data.errorOf(ui.kind, ui.month));

const monthLabel = computed(() => {
  const [y, m] = ui.month.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }).toUpperCase();
});
const dayOf = (d: string) => Number(d.slice(8, 10));
const fmt = (n: number) => Number(n || 0).toLocaleString();

function load() { ready.value = api.enabled(); if (ready.value) void data.loadMonth(ui.kind, ui.month); }

let timer: ReturnType<typeof setTimeout> | null = null;
let stop: (() => void) | null = null;
onMounted(() => {
  load();
  // a burst of saves (a bulk edit, the feed catching up) becomes one read
  stop = onDataChange((c) => {
    if (!touchesMonth(c, ui.month)) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(load, 400);
  });
});
onBeforeUnmount(() => { if (timer) clearTimeout(timer); if (stop) stop(); });
watch(() => [ui.kind, ui.month], load);
</script>

<template>
  <div class="bkv2 bkv2-topcard">
    <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:4px 2px 12px">
      <button class="bkv2-dcbtn" type="button" @click="ui.stepMonth(-1)" aria-label="Previous month">‹</button>
      <div style="font-weight:600;min-width:150px;text-align:center">{{ monthLabel }}</div>
      <button class="bkv2-dcbtn" type="button" @click="ui.stepMonth(1)" aria-label="Next month">›</button>
      <span style="font-size:11px;color:var(--ink-soft,#888)">
        Vue preview · same server data as Booking › Calendar<span v-if="loading"> · loading…</span>
      </span>
    </div>

    <div v-if="!ready" style="padding:16px;font-size:12px;color:var(--ink-soft,#888)">
      Log in to operation-backend to see this page.
    </div>
    <div v-else-if="error && !stats" style="padding:16px;font-size:12px;color:#A32D2D">
      Could not read the month: {{ error }}
    </div>
    <div v-else-if="!stats" style="padding:16px;font-size:12px;color:var(--ink-soft,#888)">Loading…</div>

    <div v-else class="bkv2-stats">
      <div class="bkv2-stat hero">
        <div class="s-lab">{{ monthLabel }}</div>
        <div class="s-val">{{ fmt(stats.pax) }} <span class="s-unit">pax</span></div>
        <div class="s-foot">{{ stats.bookings }} ใบจอง · เฉลี่ย {{ stats.avg_per_day }} pax/วัน</div>
      </div>
      <div class="bkv2-stat" :class="stats.unconfirmed > 0 ? 'alert' : 'success'">
        <div class="s-lab">{{ stats.unconfirmed > 0 ? 'ยังไม่ยืนยัน' : 'ยืนยันครบแล้ว' }}</div>
        <div class="s-val">{{ stats.unconfirmed > 0 ? stats.unconfirmed : stats.confirmed }} <span class="s-unit">ใบ</span></div>
        <div class="s-foot">
          <template v-if="stats.unconfirmed > 0"><b>{{ stats.unconfirmed_pax }} pax</b> · จาก {{ stats.bookings }} ใบ</template>
          <template v-else>{{ fmt(stats.confirmed_pax) }} pax</template>
        </div>
      </div>
      <div v-if="stats.foc_waiting_bookings > 0" class="bkv2-stat warn">
        <div class="s-lab">รอ FOC</div>
        <div class="s-val">{{ stats.foc_waiting_bookings }} <span class="s-unit">ใบ</span></div>
        <div class="s-foot">ต้องตรวจก่อนออกเรือ</div>
      </div>
      <div v-else class="bkv2-stat">
        <div class="s-lab">วันแน่นสุด / เบาสุด</div>
        <div class="s-val">{{ stats.busiest ? stats.busiest.pax : '—' }} <span class="s-unit">{{ stats.quietest ? '/ ' + stats.quietest.pax : '' }}</span></div>
        <div class="s-foot">{{ stats.busiest && stats.quietest ? dayOf(stats.busiest.date) + ' · ' + dayOf(stats.quietest.date) + ' ของเดือน' : 'ยังไม่มีข้อมูล' }}</div>
      </div>
      <div class="bkv2-stat">
        <div class="s-lab">{{ stats.today ? 'วันนี้' : 'Today' }}</div>
        <div class="s-val">{{ stats.today ? stats.today.pax : '—' }} <span class="s-unit">{{ stats.today ? 'pax' : '' }}</span></div>
        <div class="s-foot">{{ stats.today ? stats.today.bookings + ' ใบจอง · ' + stats.today.trips + ' ทริป' : 'ไม่ได้อยู่ในเดือนที่ดู' }}</div>
      </div>
    </div>
  </div>
</template>
