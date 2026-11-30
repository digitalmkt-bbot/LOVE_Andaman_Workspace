<!-- Selected Day panel (legacy bkV2RenderSelDay): title, the week's total, each programme's card (head from the server's calendar
     day; trip rows from TripRows), the day's seat locks (SeatLocks) and "Open day's bookings" (legacy By Trip). -->
<script setup lang="ts">
import { computed } from 'vue';
import type { AvailDay, CalendarDay, ClosureSummary, DayFamily, MatrixFamily, PaxSplit, RouteAvg } from './types';
import { reasonLook } from './reasons';
import TripRows from './TripRows.vue';
import SeatLocks from './SeatLocks.vue';

const props = defineProps<{
  date: string | null;
  day: CalendarDay | null;
  /** the 7 days Sun..Sat of the picked day's week, null where that month is not loaded yet */
  week: (CalendarDay | null)[];
  families: RouteAvg[];
  today: string;
  /** the month answer's matrix: each programme's routes with their pax per day */
  matrix: MatrixFamily[];
  /** the day's seats per route and closed trips (null while they load) */
  avail: AvailDay[] | null;
  closures: ClosureSummary[] | null;
}>();
const emit = defineEmits<{ (e: 'open', date: string): void; (e: 'locks'): void; (e: 'hide'): void }>();

const variantsOf = computed(() => new Map(props.matrix.map((m) => [m.family_id, m.variants])));
const availBy = computed(() => new Map((props.avail ?? []).map((a) => [a.route_id, a])));
const closureBy = computed(() => new Map((props.closures ?? []).map((c) => [c.route_id, c])));
const routeNames = computed(() => {
  const m = new Map<string, { name: string; color: string }>();
  for (const f of props.matrix) for (const v of f.variants) m.set(v.route_id, { name: v.name, color: f.color });
  return m;
});
/* a struck programme's chips: what became of the pax of its closed trips (GET /v1/weather-closures) */
function closedSplit(f: DayFamily) {
  const out = { rescheduled: 0, cancelled: 0, pending: 0, total: 0, any: false };
  for (const rid of f.closed_routes ?? []) {
    const c = closureBy.value.get(rid); if (!c) continue;
    out.any = true; out.rescheduled += c.pax.rescheduled; out.cancelled += c.pax.cancelled; out.pending += c.pax.pending; out.total += c.pax.total;
  }
  return out;
}

const utc = (d: string) => new Date(d + 'T00:00:00Z');
const label = computed(() => props.date ? utc(props.date).toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }) : '');
const weekRange = computed(() => {
  if (!props.date) return '';
  const d = utc(props.date), s = new Date(d), e = new Date(d);
  s.setUTCDate(d.getUTCDate() - d.getUTCDay()); e.setUTCDate(s.getUTCDate() + 6);
  const f = (x: Date) => x.toLocaleDateString('en-US', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  return f(s) + '–' + f(e);
});
const weekPax = computed(() => props.week.reduce((s, d) => s + (d?.total ?? 0), 0));
const weekTrips = computed(() => props.week.reduce((s, d) => s + (d?.trips ?? 0), 0));
const weekPartial = computed(() => props.week.some((d) => d === null));

const famById = computed(() => new Map(props.families.map((f) => [f.family_id, f])));
const cards = computed(() => (props.day?.families ?? [])
  .filter((f) => f.total > 0 || (f.closed_routes?.length ?? 0) > 0 || (f.cut?.total ?? 0) > 0)
  .map((f) => ({ f, fam: famById.value.get(f.family_id), R: reasonLook(f.reason) }))
  .sort((a, b) => b.f.total - a.f.total));

function compact(r: PaxSplit): { t: string; c: string; w: number }[] {
  const out: { t: string; c: string; w: number }[] = [];
  if (r.ad) out.push({ t: r.ad + 'A', c: 'var(--ink)', w: 600 });
  if (r.chd) out.push({ t: r.chd + 'C', c: 'var(--ink)', w: 600 });
  if (r.inf) out.push({ t: r.inf + 'I', c: 'var(--ink)', w: 600 });
  if (r.foc) out.push({ t: r.foc + 'F', c: '#ba7517', w: 700 });
  return out;
}
const zones = (r: PaxSplit) => [r.pk ? 'PK ' + r.pk : '', r.kl ? 'KL ' + r.kl : '', r.nt ? 'NT ' + r.nt : ''].filter(Boolean).join(' · ');
const gross = (f: DayFamily) => f.total + (f.cut?.total ?? 0);
</script>

<template>
  <div class="bkv2-selday">
    <div class="bkv2-selday-lab">Selected Day<button type="button" class="bkv2-selhide" title="พับแผงนี้" @click="emit('hide')">››</button></div>
    <template v-if="!date">
      <div class="bkv2-selday-ttl">No day selected</div>
      <div class="bkv2-selday-empty">Click a day in the calendar to see breakdown<br>AD · CHD · INF · FOC + PK · KL · NT</div>
    </template>
    <template v-else>
      <div class="bkv2-selday-ttl">{{ label }}<span v-if="date === today" class="bkv2-selday-today">Today</span></div>
      <div v-if="!day || day.total === 0 && !cards.length" class="bkv2-selday-empty">No bookings on this day</div>
      <template v-else>
        <div class="bkv2-week-summary">
          <div>
            <div class="ws-lab">This week ({{ weekRange }})</div>
            <div class="ws-meta">Avg {{ Math.round(weekPax / 7) }} pax/day · {{ weekTrips }} trips<span v-if="weekPartial"> · loading…</span></div>
          </div>
          <div style="text-align:right">
            <div class="ws-total">{{ weekPax }}</div>
            <div class="ws-totlab">Week total</div>
          </div>
        </div>
        <div v-for="{ f, fam, R } in cards" :key="f.family_id"
          :style="f.all_closed
            ? { border: '1px solid #E89A92', borderLeft: '3px solid #A32D2D', borderRadius: 'var(--r-sm)', marginBottom: '8px', overflow: 'hidden' }
            : { border: '1px solid var(--border)', borderLeft: '3px solid ' + (fam?.color ?? '#9C9C95'), borderRadius: 'var(--r-sm)', marginBottom: '8px', overflow: 'hidden' }">
          <div :style="{ background: f.all_closed ? '#FDEEEC' : '#f5f3ef', padding: '7px 12px', display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: '8px' }">
            <div style="flex:1;min-width:0">
              <div :style="{ fontFamily: `'DM Sans',sans-serif`, fontSize: '13px', fontWeight: 700, color: f.all_closed ? '#A32D2D' : 'var(--ink)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }" :title="fam?.name">
                <template v-if="f.all_closed">{{ R.ic }} </template>{{ fam?.name ?? f.family_id }}<template v-if="f.orphan"> ⚠</template>
                <span v-if="f.foc_pending && !f.all_closed" class="bkv2-rd-foc"> FOC {{ f.foc }}</span>
              </div>
              <div v-if="f.all_closed" style="font-size:9.5px;color:#9a3b30;margin-top:1px">{{ f.reason_label || 'Cancelled' }}</div>
              <div v-else style="font-family:'DM Mono',monospace;font-size:10px;color:var(--ink-soft);margin-top:2px;line-height:1.5">
                <template v-for="(p, i) in compact(f)" :key="i"><span v-if="i" style="color:var(--ink-soft)"> · </span><span :style="{ color: p.c, fontWeight: p.w }">{{ p.t }}</span></template>
                <span v-if="!compact(f).length" style="font-style:italic">no pax</span>
                <span v-if="zones(f)"> · {{ zones(f) }}</span>
              </div>
              <div v-if="!f.all_closed && f.closed_routes?.length" :style="{ fontSize: '9.5px', fontWeight: 700, color: R.fg, marginTop: '2px' }">
                {{ R.ic }} {{ f.closed_routes.length }} trip{{ f.closed_routes.length > 1 ? 's' : '' }} {{ (f.reason_label || 'cancelled').toLowerCase() }} · −{{ f.cut.total }} pax
              </div>
              <div v-if="f.orphan" style="font-size:9.5px;font-weight:700;color:#B4560A;margin-top:2px">Closed this day · move or cancel these bookings</div>
            </div>
            <div style="text-align:right;flex-shrink:0">
              <div :style="{ fontFamily: `'DM Mono',monospace`, fontWeight: 700, fontSize: '18px', color: f.all_closed ? '#A32D2D' : 'var(--ink)', letterSpacing: '-.02em' }">{{ f.all_closed ? (closedSplit(f).any ? closedSplit(f).total : gross(f)) : f.total }}</div>
              <div v-if="f.all_closed" style="font-size:8px;color:#9a3b30;text-transform:uppercase;letter-spacing:.04em">original</div>
            </div>
          </div>
          <div v-if="f.all_closed && closedSplit(f).any" style="display:flex;gap:5px;flex-wrap:wrap;padding:7px 12px;background:#fff">
            <span style="font-size:10px;font-weight:600;background:#E6F1FB;color:#185FA5;padding:2px 8px;border-radius:6px">↻ Rescheduled {{ closedSplit(f).rescheduled }}</span>
            <span style="font-size:10px;font-weight:600;background:#FCEBEB;color:#A32D2D;padding:2px 8px;border-radius:6px">✕ Cancelled {{ closedSplit(f).cancelled }}</span>
            <span v-if="closedSplit(f).pending > 0" style="font-size:10px;font-weight:600;background:#FBF0DD;color:#7A4A00;padding:2px 8px;border-radius:6px">… Pending {{ closedSplit(f).pending }}</span>
          </div>
          <TripRows :variants="variantsOf.get(f.family_id) ?? []" :date="date" :avail="availBy" :closures="closureBy" :loading="avail === null" />
        </div>
        <div v-if="!cards.length" class="bkv2-rd-empty-msg">No routes ran on this day</div>
      </template>
      <SeatLocks :avail="avail ?? []" :names="routeNames" :loading="avail === null" @manage="emit('locks')" />
      <div v-if="day && (day.total > 0 || cards.length)" class="bkv2-rd-actions">
        <button type="button" class="pri" @click="emit('open', date)">Open day's bookings →</button>
      </div>
    </template>
  </div>
</template>
