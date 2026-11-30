<!-- The month's four cards (legacy bkV2RenderStats, server figures as ops/73-ops-bk-calendar.js draws them). -->
<script setup lang="ts">
import type { MonthStats } from './types';

const props = defineProps<{ stats: MonthStats; monthLabel: string }>();
const dayOf = (d: string) => Number(d.slice(8, 10));
const fmt = (n: number) => Number(n || 0).toLocaleString();
void props;
</script>

<template>
  <div class="bkv2-stats">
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
</template>
