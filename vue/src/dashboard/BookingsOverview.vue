<!-- §vueD2 · the Dashboard's "Bookings overview" card (legacy renderDash `proj`): the picked day's seats per route and charter boat, or
     the last 30 days / 12 months stacked by the top 3 routes over a capacity outline. Every count from GET /v1/dashboard (the day answer
     and its rolling_month / rolling_year windows); the bars and labels are legacy's, same markup and inline styles. -->
<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { api } from '../core/api';
import { t } from '../core/i18n';
import type { CatRoute } from './dashboard';
import { CHARTER_COLOR, SEG_PAL, dayView, windowView, type DayBar, type DayWithSeries, type OvMode } from './overview';
import { CHARTER_VIVID, VIVID_PAL, vivid } from './deck';
import { useDashboard } from './useDashboard';

const props = defineProps<{ answer: DayWithSeries; mode: OvMode; state?: string; cat: CatRoute[]; boats: Record<string, string>; today: string; dayLbl: string; isToday: boolean; mon: string[]; deltaSeats: number | null }>();
const emit = defineEmits<{ (e: 'mode', m: OvMode): void; (e: 'retry'): void }>();

const day = computed(() => dayView(props.answer, props.cat, (id) => props.boats[id] || '',
  { seats: props.isToday ? t('ที่นั่งวันนี้') : t('ที่นั่ง') + ' ' + props.dayLbl, topRoute: t('เส้นทางเด่น'), routes: t('เส้นทาง'), charter: t('เหมา'), noBoat: t('ยังไม่จัดเรือ'), seatsWord: t('ที่นั่ง') }));
const win = computed(() => {
  if (props.mode === 'day') return null;
  const w = props.mode === 'month' ? props.answer.rolling_month : props.answer.rolling_year;
  return w && Array.isArray(w.series) ? windowView(w, props.mode, props.cat, props.today, props.mon, props.mode === 'year'
    ? { peak: t('เดือนพีค'), quiet: t('เดือนเงียบ'), topRoute: t('เส้นทางเด่น'), avgPer: t('เฉลี่ย') + ' / ' + t('เดือน'), seatsWord: t('ที่นั่ง') }
    : { peak: t('วันพีค'), quiet: t('วันเงียบ'), topRoute: t('เส้นทางเด่น'), avgPer: t('เฉลี่ย') + ' / ' + t('วัน'), seatsWord: t('ที่นั่ง') }) : null;
});
const period = computed(() => (props.mode === 'day' ? props.dayLbl : props.mode === 'month' ? t('30 วัน') : t('12 เดือน')));
const total = computed(() => (win.value ? win.value.total : day.value.total));
const cap = computed(() => (win.value ? win.value.cap : day.value.cap));
const fill = computed(() => (win.value ? win.value.fill : day.value.fill));
const stats = computed(() => (win.value ? win.value.stats : day.value.stats));
const delta = computed(() => props.deltaSeats ?? 0);
const seg = (m: OvMode, l: string) => ({ m, l });
const segs = [seg('day', 'วัน'), seg('month', 'เดือน'), seg('year', 'ปี')];
const glass = 'box-shadow:inset 0 1px 0 rgba(255,255,255,.42)';
/* §dashDeck · the day's bars as the deck draws them: each programme in its own colour made vivid (its family's, else its own, else the
   palette in turn), and two or more charter boats as one "Charter · n" bar so the small bars do not crowd the programmes. */
const dash = useDashboard();
interface DeckBar extends DayBar { boats?: number }
const dayBars = computed<DeckBar[]>(() => {
  const fams = dash.families ?? [];
  const col = (b: DayBar, i: number): string => {
    const r = b.rid ? props.cat.find((x) => x.id === b.rid) : null;
    const f = r?.family_id ? fams.find((x) => x.id === r.family_id) : null;
    const c = f?.color || r?.color;
    return c ? vivid(c) : VIVID_PAL[i % VIVID_PAL.length];
  };
  const routes: DeckBar[] = day.value.bars.filter((b) => b.charter === undefined).map((b, i) => ({ ...b, color: col(b, i) }));
  const ch = day.value.bars.filter((b) => b.charter !== undefined);
  if (ch.length < 2) return routes.concat(ch.map((b) => ({ ...b, color: CHARTER_VIVID })));
  const val = ch.reduce((a, b) => a + b.val, 0);
  const all: DeckBar[] = routes.concat([{ label: t('เหมา') + ' · ' + ch.length + ' ' + t('ลำ'), val, color: CHARTER_VIVID, h: 0, charter: '*', boats: ch.length }]);
  const max = Math.max(1, ...all.map((b) => b.val));
  return all.map((b) => ({ ...b, h: Math.max(b.val / max * 100, 3) }));
});
/* §dashCxlWhy · the day's red chip counts every closed trip (the day answer's weather_routes), whatever the reason; legacy wrote
   "ยกเลิกจากอากาศ" on all of them. Read the day's closures (GET /v1/weather-closures) and say the real reason: weather keeps the old
   words, anything else reads "ทริปยกเลิก · <reason>". Until the read answers, or if it fails, the old words stay. */
interface Closure { route_id: string; service_date: string; reason?: string | null; reopened_at?: string | null }
const closures = ref<Record<string, Closure[]>>({});
watch(() => [props.answer.date, day.value.weather] as const, ([ds, n]) => {
  if (!ds || !(n > 0) || !api.enabled()) return;
  api.get<{ weather_closures?: Closure[] }>('/v1/weather-closures', { from: ds, to: ds })
    .then((j) => { closures.value = { ...closures.value, [ds]: (j?.weather_closures ?? []).filter((c) => c && c.service_date === ds && !c.reopened_at) }; })
    .catch(() => { /* the chip keeps its old words */ });
}, { immediate: true });
const REASON: Record<string, [string, string]> = { weather: ['อากาศ', 'Weather'], minpax: ['ไม่ถึงคุ้มทุน', 'Below break-even'], boat: ['เรือเสีย / ไม่มีเรือ', 'No boat'], other: ['อื่นๆ', 'Other'] };
const cxlChip = computed(() => {
  const old = { icon: '\u26C8', text: t('ยกเลิกจากอากาศ'), title: '' };
  const list = closures.value[props.answer.date];
  if (!list || !list.length) return old;
  const en = t('วันนี้') !== 'วันนี้';
  const why = (c: Closure): string => { const r = REASON[c.reason || 'weather'] ?? REASON.other; return en ? r[1] : r[0]; };
  const title = list.map((c) => (props.cat.find((r) => r.id === c.route_id)?.name || c.route_id) + ' · ' + why(c)).join('\n');
  if (list.every((c) => (c.reason || 'weather') === 'weather')) return { ...old, title };
  const kinds = [...new Set(list.map(why))];
  return { icon: '\u2298', text: (en ? 'Trip cancelled' : 'ทริปยกเลิก') + (kinds.length === 1 ? ' · ' + kinds[0] : ''), title };
});
const chTitle = computed(() => day.value.bars.filter((b) => b.charter !== undefined).map((b) => b.label + ' ' + b.val).join('\n'));
</script>

<template>
  <div class="dv-ov">
    <div class="dv-ct"><span class="big">{{ 'Bookings overview · ' + period }}</span>
      <span v-if="mode === 'day' && day.weather > 0" class="dv-cnt" style="background:#FCEBEB;color:#A32D2D" :title="cxlChip.title || undefined">{{ cxlChip.icon }} {{ cxlChip.text }} {{ day.weather }}</span>
      <span class="sp"></span>
      <span class="dv-ovseg"><button v-for="s in segs" :key="s.m" :class="{ on: mode === s.m }" @click="emit('mode', s.m)">{{ t(s.l) }}</button></span></div>
    <div v-if="state === 'failed'" role="status" style="padding:12px">Booking chart could not load. <span v-if="win">Showing the previous result.</span> <button @click="emit('retry')">Retry</button></div>
    <div v-else-if="state === 'loading' && win" role="status" style="padding:12px">Updating booking chart…</div>
    <div v-if="mode !== 'day' && !win" role="status" data-dashboard-widget="overview" style="padding:64px 16px;text-align:center">
      {{ state === 'failed' ? 'Chart data unavailable.' : 'Loading booking chart…' }}
    </div>
    <template v-else>
    <div class="dv-ovsub">{{ t('รวม') }} <b>{{ total.toLocaleString() }}</b> {{ t('ที่นั่ง') }}<template v-if="cap > 0"> / <b>{{ cap.toLocaleString() }}</b> {{ t('ความจุ') }} · <b style="color:#0C6B47">{{ fill }}%</b> fill</template> · {{ period }} · <span class="dvvue-delta">{{ delta >= 0 ? '+' : '' }}{{ delta }} {{ t('เทียบเมื่อวาน') }}</span></div>
    <div class="dv-plot">
      <!-- day: one bar per route, then the charter boats -->
      <div v-if="!win" class="dk-day" :style="{ display: 'grid', gridTemplateColumns: 'repeat(' + Math.max(dayBars.length, 1) + ',1fr)', gap: '12px', alignItems: 'end' }">
        <template v-if="dayBars.length">
          <div v-for="(b, i) in dayBars" :key="i" class="dk-bcol" :data-tip="b.boats ? chTitle : undefined" :data-chbar="b.charter !== undefined ? b.charter : undefined" :data-chval="b.charter !== undefined ? b.val : undefined"
            style="display:flex;flex-direction:column;align-items:center;min-width:0">
            <div class="dv-barbox">
              <div class="dk-cap" :style="'position:relative;width:62%;max-width:48px;height:' + b.h + '%;background:' + b.color + ';border-radius:7px 7px 3px 3px;' + glass">
                <div style="position:absolute;left:50%;transform:translateX(-50%);top:-19px;font-family:'DM Mono',ui-monospace,monospace;font-size:13px;font-weight:800;color:#2c2c2a">{{ b.val }}</div>
              </div>
            </div>
            <div style="text-align:center;margin-top:9px;font-size:10px;color:#6b675f;font-weight:700;line-height:1.25;word-break:break-word">{{ b.label }}</div>
          </div>
        </template>
        <div v-else style="grid-column:1/-1;text-align:center;color:#9b9088;font-size:12px;padding:54px 0">{{ t('ยังไม่มี booking วันที่เลือก') }}</div>
      </div>
      <!-- 30 days / 12 months: stacked bars over the capacity outline -->
      <div v-else :style="{ display: 'grid', gridTemplateColumns: 'repeat(' + win.bars.length + ',1fr)', gap: mode === 'month' ? '3px' : '6px', alignItems: 'end' }">
        <div v-for="d in win.bars" :key="d.key"
          :style="'position:relative;display:flex;flex-direction:column;align-items:center;min-width:0;' + (d.weather > 0 ? 'background:#FCEBEB;box-shadow:inset 0 0 0 1px #F0CFCF;border-radius:7px;padding-top:16px' : '')">
          <div v-if="d.weather > 0" :title="d.weather + ' เส้นทางถูกยกเลิกเพราะสภาพอากาศ'" style="position:absolute;left:50%;transform:translateX(-50%);top:-1px;font-size:13px;line-height:1;text-shadow:0 0 6px rgba(232,74,63,.9);z-index:2">⛈</div>
          <div class="dv-barbox">
            <div :style="'position:relative;width:' + (mode === 'month' ? '86%' : '70%') + ';max-width:' + (mode === 'month' ? '13px' : '34px') + ';height:100%'">
              <div :style="'position:absolute;left:0;right:0;bottom:0;height:' + (d.noBoat ? d.totH : d.capH) + '%;border:1.5px dashed ' + (d.noBoat ? '#9DC7E6' : d.weather > 0 ? '#D98A84' : d.sel ? '#8a857d' : '#DAD5CC') + ';border-radius:4px;pointer-events:none'"></div>
              <div :style="'position:absolute;left:0;right:0;bottom:0;height:' + d.totH + '%;display:flex;flex-direction:column-reverse;border-radius:3px;overflow:hidden;box-shadow:inset 0 1px 0 rgba(255,255,255,.34)'">
                <div v-if="d.noBoat" style="flex:1;background:#9DC7E6" :title="d.total + ' จอง · ยังไม่จัดเรือ'"></div>
                <template v-else><div v-for="(s, k) in d.segs" :key="k" :style="'flex:0 0 ' + s.pct + '%;background:' + s.color" :title="s.label + ': ' + s.v"></div></template>
              </div>
              <div v-if="d.sel" style="position:absolute;left:50%;transform:translateX(-50%);top:-20px;background:#15382B;color:#fff;font-size:8.5px;font-weight:800;padding:2px 5px;border-radius:6px;font-family:'DM Mono',ui-monospace,monospace;white-space:nowrap">{{ d.total }}</div>
              <div v-if="d.today && !d.sel" title="วันนี้" style="position:absolute;left:50%;transform:translateX(-50%);top:-18px;width:5px;height:5px;border-radius:50%;background:#15382B"></div>
            </div>
          </div>
          <div :style="'text-align:center;margin-top:7px;font-family:\'DM Mono\',ui-monospace,monospace;font-size:' + (mode === 'month' ? '8px' : '9.5px') + ';color:' + (d.weather > 0 ? '#A32D2D' : d.sel ? '#15382B' : '#a8a29a') + ';font-weight:' + (d.sel || d.weather > 0 ? '800' : '600') + ';height:12px;white-space:nowrap'">{{ d.showLabel ? d.label : '' }}</div>
        </div>
      </div>
    </div>
    <div v-if="win" class="dv-ovlg">
      <span v-for="l in win.legend" :key="l.label"><i :style="{ background: l.color }"></i>{{ l.label }} <b>{{ l.val }}</b></span>
      <span v-if="win.other > 0"><i :style="{ background: SEG_PAL[3] }"></i>{{ t('อื่น ๆ') }} <b>{{ win.other }}</b></span>
      <span v-if="win.charter > 0"><i :style="{ background: CHARTER_COLOR }"></i>{{ t('เหมาลำ') }} <b>{{ win.charter }}</b></span>
      <span v-if="win.weather > 0">&#9928; {{ t('ยกเลิกจากอากาศ') }} <b>{{ win.weather }}</b></span>
      <span><span style="display:inline-block;width:14px;height:8px;border:1.2px dashed #DAD5CC;border-radius:2px;margin-right:4px;vertical-align:-1px"></span>{{ t('ความจุ') }}</span>
    </div>
    <div class="dv-avrow" style="padding:12px 0 0">
      <template v-for="(s, i) in stats" :key="i">
        <div v-if="i > 0" class="dv-avs"></div>
        <div class="dv-av"><span class="v" :style="{ fontSize: String(s.val).length > 7 ? '13px' : '20px', color: s.color }">{{ s.val }}</span><span class="k">{{ s.key }}</span><span class="u">{{ s.sub }}</span></div>
      </template>
    </div>
    </template>
  </div>
</template>
