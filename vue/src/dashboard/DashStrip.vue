<!-- §dashDeck · the Dashboard's figure strip: the day's eight headline figures in one row, big enough to read from across the room.
     Every figure is one the cards below already show (the day answer's summary, the daily counts, the two feeds' summaries);
     nothing is worked out here beyond the 7-day comparison Bookings / day shows. -->
<script setup lang="ts">
import { computed } from 'vue';
import { t } from '../core/i18n';
import type { DayKpi } from './dashboard';
import type { FeedSummary } from './live';

const props = defineProps<{
  kpi: DayKpi; pending: boolean; isToday: boolean; dayLbl: string;
  made: { bk: number; pax: number } | null;
  b2b: FeedSummary | null; b2c: FeedSummary | null;
  trend: { delta: number; pct: number; avg: number } | null;
}>();
const num = (v: unknown): number => (Number.isFinite(+(v as number)) ? +(v as number) : 0);
/** 932,000 → ["932", "k"] · 1,250,000 → ["1.25", "M"] */
function money(v: number): [string, string] {
  v = num(v);
  if (v >= 1e6) return [(v / 1e6).toFixed(v >= 1e7 ? 1 : 2), 'M'];
  if (v >= 1e4) return [String(Math.round(v / 1e3)), 'k'];
  return [Math.round(v).toLocaleString(), ''];
}
const when = computed(() => (props.isToday ? t('วันนี้') : props.dayLbl));
const b2bM = computed(() => (props.b2b ? money(num(props.b2b.value)) : null));
const b2cM = computed(() => (props.b2c ? money(num(props.b2c.value)) : null));
const dash = '…';
</script>

<template>
  <div class="dk-strip" role="group" aria-label="Dashboard figures">
    <div class="dk-t hero"><b>{{ pending ? dash : kpi.pax.toLocaleString() }}</b><i>{{ t('ออกเรือ') }} {{ when }} &middot; pax</i></div>
    <div class="dk-t" style="--tb:var(--k-bar2)"><b>{{ pending ? dash : kpi.fill }}<s>%</s></b><i>fill &middot; {{ pending ? dash : kpi.pax + ' / ' + kpi.cap }}</i></div>
    <div class="dk-t good" style="--tb:var(--k-good)"><b>{{ pending ? dash : kpi.free.toLocaleString() }}</b><i>{{ t('ที่นั่งว่าง') }} &middot; {{ t('ทั้งวัน') }}</i></div>
    <div class="dk-t" style="--tb:var(--k-acc)"><b>{{ pending ? dash : kpi.operating }}<s>/ {{ pending ? dash : kpi.ready }}</s></b><i>{{ t('เรือออก') }} &middot; {{ t('พร้อม') }}</i></div>
    <div class="dk-t" style="--tb:var(--k-bar2)"><b>{{ made ? made.bk.toLocaleString() : dash }}</b><i>{{ t('จองเข้า') }} {{ when }} &middot; {{ t('ใบ') }}</i></div>
    <div class="dk-t" style="--tb:#2F7BFF"><b><template v-if="b2bM">&#3647;{{ b2bM[0] }}<s>{{ b2bM[1] }}</s></template><template v-else>{{ dash }}</template></b><i>B2B {{ when }} &middot; {{ b2b ? num(b2b.bookings) : dash }} {{ t('ใบ') }}</i></div>
    <div class="dk-t" style="--tb:#F08DBD"><b><template v-if="b2cM">&#3647;{{ b2cM[0] }}<s>{{ b2cM[1] }}</s></template><template v-else>{{ dash }}</template></b><i>B2C {{ when }} &middot; {{ b2c ? num(b2c.bookings) : dash }} {{ t('ใบ') }}</i></div>
    <div class="dk-t" :class="trend ? (trend.delta >= 0 ? 'good' : 'bad') : ''" :style="{ '--tb': trend && trend.delta < 0 ? 'var(--k-bad)' : 'var(--k-good)' }">
      <b><template v-if="trend">{{ trend.delta === 0 ? '0' : (trend.delta > 0 ? '+' : '−') + trend.pct }}<s>%</s></template><template v-else>{{ dash }}</template></b>
      <i>pax / {{ t('วัน') }} &middot; {{ t('เทียบ 7 วันก่อนหน้า') }}</i></div>
  </div>
</template>
