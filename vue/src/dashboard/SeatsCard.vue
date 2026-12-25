<!-- §vueD3 · the Dashboard's "Seats available" card (legacy _dashSeatCalHtml / _dashProgHtml as ops mode draws them: ops/60 §opsDashSeatCal,
     ops/99 §opsDashProg): 📅 the month's seats per day from GET /v1/dashboard?mode=month, or ☰ one day's programmes. The view is legacy's
     per-browser choice (localStorage la_dash_calview). A day, a programme row or the footer button opens the Booking (Vue) page's By trip
     where legacy opens its own (core/handoff.ts). Figures in seats.ts. -->
<script setup lang="ts">
import { computed } from 'vue';
import { t } from '../core/i18n';
import { openBookingVue } from '../core/handoff';
import { bdChips, calGrid, famChips, frChip, progLabel, progView, shiftMonth, todayFoot } from './seats';
import { shiftDay } from './dashboard';
import FamChips from './FamChips.vue';
import { vivid } from './deck';
import { useDashboard } from './useDashboard';

const F = 'font-family:Manrope,-apple-system,system-ui,sans-serif;';
const props = defineProps<{ today: string }>();
const dash = useDashboard();

/* the chips: the catalogue's families in route order (GET /v1/routes, which the Dashboard already holds) */
const chips = computed(() => famChips(dash.routes ?? [], dash.families ?? []));
const famKey = (m: string): string => m + '|' + dash.calFam;
const grid = computed(() => calGrid(dash.month, dash.months[famKey(dash.month)] ?? null, props.today));
const foot = computed(() => todayFoot(dash.months[famKey(props.today.slice(0, 7))] ?? null, props.today));
const WK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
/** the chip's words and number in one text node (a template's leading space is dropped when it is compiled) */
const frText = (f: { text: string; n?: number | null }): string => t(f.text) + (f.n != null ? ' ' + f.n : '');
const LEGEND: [string, string][] = [['#CFE9AC', 'เต็ม'], ['#E8F5D8', 'ขายดี'], ['#FAF0C8', 'กลาง ๆ'], ['#FBE1C6', 'ขายได้น้อย'], ['#FBE9E9', 'ว่างเยอะ']];

const pd = computed(() => dash.progDays[dash.pDate] ?? null);
const monthData = computed(() => dash.months[famKey(dash.month)] ?? null);
const seatState = computed(() => dash.calView === 'prog' ? dash.progStatus[dash.pDate] : dash.monthStatus[famKey(dash.month)]);
const prog = computed(() => {
  const d = pd.value;
  return progView({ date: dash.pDate, routes: d?.routes ?? [], families: dash.families ?? [], avail: d?.avail ?? [], wx: new Set(d?.wx ?? []),
    trips: d?.trips ?? [], fam: dash.calFam, pier: dash.progPier, open: dash.progOpen });
});
const pLbl = computed(() => progLabel(dash.pDate));
const pIsToday = computed(() => dash.pDate === props.today);
/** id, full name (the title), code as the rows below write it */
const PIERS: [string, string, string][] = [['all', 'All', 'ทุกท่า'], ['panwa', 'Panwa', 'VP'], ['tublamu', 'Tub Lamu', 'TL'], ['ranong', 'Ranong', 'RN']];

function setFam(id: string) { dash.calFam = id; void dash.loadSeats(); }
function monthShift(by: number) { dash.calMonth = shiftMonth(dash.month, by); void dash.loadSeats(); }
function progShift(by: number) { dash.progDate = shiftDay(dash.pDate, by); void dash.loadSeats(); }
function progToday() { dash.progDate = props.today; void dash.loadSeats(); }
/** legacy dashProgOpen(TODAY_STR): the programmes of today */
function progOpenToday() { dash.progDate = props.today; dash.setCalView('prog'); }
function setPier(p: string) { dash.progPier = p; }
/** legacy dashProgTog: flip what is on screen now */
function tog(id: string, open: boolean) { dash.progOpen = { ...dash.progOpen, [id]: !open }; }
function openDay(ds: string, route: string | null = null) { openBookingVue({ date: ds, route }); }
</script>

<template>
  <!-- ☰ the day's programmes -->
  <div v-if="dash.calView === 'prog'" class="dv-cal dv-prog" :style="F">
    <div class="dv-ct"><span class="big">Seats available</span>
      <span class="dv-calnav"><span class="dv-calarw" @click="progShift(-1)">&#8249;</span>
        <b>{{ pLbl }}<template v-if="pIsToday"> &middot; <span style="color:#0B6B47">{{ t('วันนี้') }}</span></template></b>
        <span class="dv-calarw" @click="progShift(1)">&#8250;</span></span>
      <span class="dv-vseg"><span class="" @click="dash.setCalView('cal')">&#128197; {{ t('ปฏิทิน') }}</span><span class="on" @click="dash.setCalView('prog')">&#9776; {{ t('โปรแกรมรายวัน') }}</span></span>
      <span class="sp"></span>
      <span class="dv-cnt">{{ t('ที่ว่าง / ความจุ') }}</span>
    </div>
    <!-- §dashChipLine · piers, programmes and the day's total on one line; on a narrow card the total goes under them -->
    <div class="dk-frow"><div class="dp-top"><span class="dp-pier"><span v-for="p in PIERS" :key="p[0]" :class="{ on: dash.progPier === p[0] }" :title="p[1]" @click="setPier(p[0])">{{ t(p[2]) }}</span></span>
      <FamChips :chips="chips" :model-value="dash.calFam" @update:model-value="setFam" />
      <span v-if="!pIsToday" class="dp-today" @click="progToday">{{ t('วันนี้') }}</span>
      <span v-if="pd" class="dp-sum"><b>{{ prog.bookings }}</b> booking &middot; <b>{{ prog.pax }}</b> pax{{ ' ' }}<i>{{ prog.bd.ad }}A &middot; {{ prog.bd.chd }}C &middot; {{ prog.bd.inf }}I &middot; {{ prog.bd.foc }}F</i></span></div></div>
    <div v-if="seatState === 'failed'" role="status" style="padding:12px">Programme data could not load. <button @click="dash.loadSeats(true)">Retry</button></div>
    <div v-if="!pd" role="status" style="padding:32px;text-align:center">{{ seatState === 'failed' ? 'Programme data unavailable.' : 'Loading programmes…' }}</div>
    <div v-else class="dp-body">
      <div v-for="g in prog.fams" :key="g.id" class="dp-fm" :style="{ '--c': g.color, '--cv': vivid(g.color, g.color) }">
        <div class="dp-r dp-h" :title="g.open ? t('พับ') : t('กางดูรอบ')" @click="tog(g.id, g.open)">
          <span class="ar">{{ g.open ? '▾' : '▸' }}</span>
          <span class="nm"><i></i>{{ g.id === '_' ? t(g.name) : g.name }}</span>
          <span class="px"><b>{{ g.pax }}</b> pax</span>
          <span class="bd"><span v-for="q in bdChips(g.bd)" :key="q.k" class="q" :class="{ f: q.foc }">{{ q.n }}<s>{{ q.k }}</s></span></span>
          <span class="lkc"><span v-if="g.lk > 0" class="dp-lk" :title="t('ล็อก') + ' ' + g.lk"><svg width="11" height="12" viewBox="0 0 12 13" aria-hidden="true"><rect x="1.5" y="5.5" width="9" height="6.5" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M3.5 5.5V3.8a2.5 2.5 0 0 1 5 0v1.7" fill="none" stroke="currentColor" stroke-width="1.6"/></svg><b>{{ g.lk }}</b></span></span>
          <span class="tt"><i v-if="g.capN" class="dk-fill" aria-hidden="true" :style="{ '--f': Math.min(100, Math.round((g.bk + g.lk) / Math.max(1, g.cap) * 100)) + '%' }"></i><template v-if="g.capN">Total <b>{{ g.bk + g.lk }}</b>/{{ g.cap }}</template><template v-else-if="g.bk + g.lk"><b>{{ g.bk + g.lk }}</b> booked</template></span>
          <span class="frc"><span v-if="g.capN" class="dp-fr" :class="frChip(g.cap, g.av, g.bk + g.lk).cls">{{ frText(frChip(g.cap, g.av, g.bk + g.lk)) }}</span></span>
          <span class="rn">{{ g.run }} running<template v-if="g.off > 0"> &middot; {{ g.off }} off</template></span>
        </div>
        <template v-if="g.open">
          <template v-for="x in g.rows" :key="x.id">
            <div v-if="!x.run" class="dp-r dp-v off"><span class="ar"></span><span class="nm">{{ x.name }}</span><span class="tm">{{ x.time }}</span>
              <span class="bd"><span v-for="q in bdChips(x.bd)" :key="q.k" class="q" :class="{ f: q.foc }">{{ q.n }}<s>{{ q.k }}</s></span></span><span class="lkc"></span><span class="tt">{{ x.pax }} pax</span>
              <span class="frc"><span class="dp-fr off">{{ x.wx ? t('ยกเลิก (อากาศ)') : t('ไม่วิ่ง') }}</span></span><span class="rn"></span></div>
            <div v-else class="dp-r dp-v" :title="t('เปิดหน้า By trip ของรอบนี้')" @click="openDay(dash.pDate, x.id)">
              <span class="ar"></span><span class="nm">{{ x.name }}</span><span class="tm">{{ x.time }}</span>
              <span class="bd"><span v-for="q in bdChips(x.bd)" :key="q.k" class="q" :class="{ f: q.foc }">{{ q.n }}<s>{{ q.k }}</s></span></span>
              <span class="lkc"><span v-if="x.lk > 0" class="dp-lk" :title="t('ล็อก') + ' ' + x.lk"><svg width="11" height="12" viewBox="0 0 12 13" aria-hidden="true"><rect x="1.5" y="5.5" width="9" height="6.5" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M3.5 5.5V3.8a2.5 2.5 0 0 1 5 0v1.7" fill="none" stroke="currentColor" stroke-width="1.6"/></svg><b>{{ x.lk }}</b></span></span>
              <span class="tt"><i v-if="x.has" class="dk-fill" aria-hidden="true" :style="{ '--f': Math.min(100, Math.round(x.bk / Math.max(1, x.cap) * 100)) + '%' }"></i><template v-if="x.has"><b>{{ x.bk }}</b>/{{ x.cap }}</template><template v-else><b>{{ x.bk }}</b> booked</template></span>
              <span class="frc"><span class="dp-fr" :class="frChip(x.has ? x.cap : 0, x.av, x.bk).cls">{{ frText(frChip(x.has ? x.cap : 0, x.av, x.bk)) }}</span></span><span class="rn"></span></div>
          </template>
        </template>
      </div>
      <div v-if="!prog.fams.length" class="dp-none">{{ t('ไม่มีโปรแกรมในวันนี้') }}</div>
    </div>
    <div v-if="pd" class="dv-calft">
      <span class="t">{{ pLbl }} &middot; <span style="color:#1B6AA6;background:#E4EFFA;border-radius:5px;padding:1px 7px;font-family:'DM Mono',ui-monospace,monospace" :title="t('ที่นั่งที่ใช้ไป · ตัวเดียวกับปฏิทิน')">{{ prog.tBkd }} pax</span></span>
      <span class="r"><b>{{ prog.tFree }}</b> / {{ prog.tCap }} {{ t('ที่นั่งว่าง') }}</span>
      <button @click="openDay(dash.pDate)">{{ pIsToday ? t('เปิดวันนี้') : t('เปิด') + ' ' + pLbl }}</button>
    </div>
  </div>

  <!-- 📅 the month -->
  <div v-else class="dv-cal" :style="F">
    <div class="dv-ct"><span class="big">Seats available</span>
      <span class="dv-calnav"><span class="dv-calarw" @click="monthShift(-1)">&#8249;</span><b>{{ grid.label }}</b><span class="dv-calarw" @click="monthShift(1)">&#8250;</span></span>
      <span class="dv-vseg"><span class="on" @click="dash.setCalView('cal')">&#128197; {{ t('ปฏิทิน') }}</span><span class="" @click="dash.setCalView('prog')">&#9776; {{ t('โปรแกรมรายวัน') }}</span></span>
      <span class="sp"></span>
      <span class="dv-cnt">{{ t('ที่ว่าง / ความจุ') }}</span>
    </div>
    <FamChips :chips="chips" :model-value="dash.calFam" @update:model-value="setFam" />
    <div class="dv-lg"><span v-for="l in LEGEND" :key="l[0]"><i :style="{ background: l[0] }"></i>{{ t(l[1]) }}</span></div>
    <div v-if="seatState === 'failed'" role="status" style="padding:12px">Seat calendar could not load. <button @click="dash.loadSeats(true)">Retry</button></div>
    <div v-if="!monthData" role="status" data-dashboard-widget="calendar" style="padding:48px;text-align:center">{{ seatState === 'failed' ? 'Seat data unavailable.' : 'Loading seat calendar…' }}</div>
    <div v-else class="dv-calsc"><div class="dv-calg">
      <div v-for="w in WK" :key="w" class="dw">{{ w }}</div>
      <div v-for="i in grid.lead" :key="'l' + i"></div>
      <div v-for="c in grid.cells" :key="c.date" class="dv-cell"
        :style="(c.today ? 'box-shadow:inset 0 0 0 2px #15382B;' : '') + 'background:' + c.bg + ';' + (c.closed ? '' : 'cursor:pointer')"
        @click="!c.closed && openDay(c.date)">
        <span class="d" :style="{ color: c.ink }">{{ c.day }}<template v-if="c.today"> &middot; {{ t('วันนี้') }}</template></span>
        <span class="big"><span class="n" :style="{ color: c.ink }">{{ c.num }}</span><span class="s" :style="{ color: c.ink }">{{ c.sub }}</span></span>
        <span v-if="c.extra" class="p">{{ c.extra }}</span>
      </div>
    </div></div>
    <div class="dv-calft">
      <span class="t">{{ t('วันนี้') }}<template v-if="foot && foot.has"> &middot; <span style="color:#1B6AA6;background:#E4EFFA;border-radius:5px;padding:1px 7px;font-family:'DM Mono',ui-monospace,monospace">{{ foot.booked }} pax</span></template></span>
      <span v-if="foot" class="r"><b>{{ foot.free }}</b> / {{ foot.cap }} {{ t('ที่นั่งว่าง') }}</span>
      <span v-else class="r">Today's seats pending…</span>
      <button @click="progOpenToday">{{ t('ดูโปรแกรมวันนี้') }} &rsaquo;</button>
    </div>
  </div>
</template>
