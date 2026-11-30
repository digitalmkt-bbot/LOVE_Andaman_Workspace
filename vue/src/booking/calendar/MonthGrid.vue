<!-- The month grid (legacy bkV2RenderCalendar's cells). Every number is the server's (GET /v1/bookings/calendar days[]);
     what stays here is drawing and the Programs filter, as legacy:
     · a programme closed that day with pax still booked (orphan) always shows, first, red, and is not in the day badge;
     · a programme whose every trip that day is cancelled is struck, coloured by the reason;
     · cancelled trips of a programme that still runs show as "☁−12" beside it;
     · at most 5 chips, then "+N more"; the day badge adds the visible open programmes. -->
<script setup lang="ts">
import { computed } from 'vue';
import type { CalendarDay, DayFamily, RouteAvg } from './types';
import { reasonLook } from './reasons';

const props = defineProps<{
  month: string;                 // YYYY-MM
  days: CalendarDay[];
  families: RouteAvg[];          // the page's programmes (name, colour, order)
  filter: string[];              // Programs filter · empty = all
  selected: string | null;
  today: string;
  loading: boolean;
}>();
const emit = defineEmits<{ (e: 'pick', date: string): void; (e: 'open', date: string): void }>();

const famById = computed(() => new Map(props.families.map((f) => [f.family_id, f])));
const byDate = computed(() => new Map(props.days.map((d) => [d.date, d])));
const sel = computed(() => (props.filter.length ? new Set(props.filter) : null));

interface Chip { key: string; cls: string; border: string; name: string; nameColor: string; pax: number; paxStyle: Record<string, string>; tag: string; tagColor: string; title: string }
interface Cell { date: string; num: string; cls: string[]; chips: Chip[]; more: number; badge: number; foc: boolean; locked: number }

function chipOf(f: DayFamily): Chip {
  const fam = famById.value.get(f.family_id);
  const name = fam?.name ?? f.family_id, col = fam?.color ?? '#9C9C95';
  if (f.orphan) {
    return { key: f.family_id, cls: 'orphan', border: '#B4560A', name: '⚠ ' + name, nameColor: '', pax: f.total, paxStyle: {}, tag: '', tagColor: '',
      title: `${name} · วันนี้ปิดไปแล้ว แต่ยังมี booking ค้างอยู่ ${f.total} คน · ต้องย้ายวัน ย้ายโปรแกรม หรือยกเลิกก่อน` };
  }
  if (f.all_closed) {
    const R = reasonLook(f.reason), gross = f.total + (f.cut?.total ?? 0);
    return { key: f.family_id, cls: gross === 0 ? 'empty' : '', border: R.fg, name: R.ic + ' ' + name, nameColor: R.fg, pax: gross,
      paxStyle: { color: R.fg, textDecoration: 'line-through' }, tag: '', tagColor: '', title: `${name} · ${f.reason_label || 'Cancelled'}` };
  }
  const R = reasonLook(f.reason), cutN = f.cut?.total ?? 0;
  const tag = f.closed_routes?.length ? R.ic + '−' + cutN : '';
  return { key: f.family_id, cls: [f.foc_pending ? 'foc' : '', f.total === 0 ? 'empty' : ''].filter(Boolean).join(' '), border: col, name, nameColor: col,
    pax: f.total, paxStyle: { color: col }, tag, tagColor: R.fg,
    title: tag ? `${name} · ${f.closed_routes.length} trip${f.closed_routes.length > 1 ? 's' : ''} ${(f.reason_label || 'cancelled').toLowerCase()} · ${cutN} pax not counted` : name };
}

const lead = computed(() => {
  const [y, m] = props.month.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).getUTCDay();          // Sun-first grid
});
const cells = computed<Cell[]>(() => {
  const [y, m] = props.month.split('-').map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const out: Cell[] = [];
  for (let d = 1; d <= last; d++) {
    const date = `${props.month}-${String(d).padStart(2, '0')}`;
    const day = byDate.value.get(date);
    const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    // legacy order: orphans first, then by pax BEFORE cancelled trips come off (a struck programme keeps its place)
    const shown = (day?.families ?? []).filter((f) => f.orphan || ((f.open || f.all_closed) && (!sel.value || sel.value.has(f.family_id))))
      .slice().sort((a, b) => Number(b.orphan) - Number(a.orphan) || (b.total + (b.cut?.total ?? 0)) - (a.total + (a.cut?.total ?? 0)));
    const visible = shown.slice(0, 5);
    out.push({
      date, num: String(d).padStart(2, '0'),
      cls: ['bkv2-cal-cell', props.selected === date ? 'sel' : '', dow === 0 || dow === 6 ? 'weekend' : '', date === props.today ? 'today' : '', date < props.today ? 'past' : ''].filter(Boolean),
      chips: visible.map(chipOf),
      more: shown.length - visible.length,
      badge: shown.reduce((s, f) => s + (f.orphan ? 0 : Math.max(0, f.total)), 0),
      foc: !!day?.foc_pending || visible.some((f) => f.foc_pending),
      locked: day?.locked_exact ?? 0,
    });
  }
  return out;
});
</script>

<template>
  <div class="bkv2-cal-wdrow">
    <div class="bkv2-cal-wd" style="opacity:.7">Sun</div>
    <div class="bkv2-cal-wd">Mon</div><div class="bkv2-cal-wd">Tue</div><div class="bkv2-cal-wd">Wed</div>
    <div class="bkv2-cal-wd">Thu</div><div class="bkv2-cal-wd">Fri</div>
    <div class="bkv2-cal-wd" style="opacity:.7">Sat</div>
  </div>
  <div class="bkv2-cal-grid" :aria-busy="loading">
    <div v-for="i in lead" :key="'e' + i" class="bkv2-cal-cell empty"></div>
    <div v-for="c in cells" :key="c.date" :class="c.cls" :data-date="c.date" title="Click to preview · double-click to open By trip date"
      @click="emit('pick', c.date)" @dblclick="emit('open', c.date)">
      <div class="bkv2-cal-daynum">
        <span>{{ c.num }}</span>
        <span v-if="c.foc" class="bkv2-cal-foc"></span>
        <span v-if="c.badge > 0" class="bkv2-cal-daytot" :title="c.badge + ' pax total this day'">{{ c.badge }}</span>
      </div>
      <div v-for="ch in c.chips" :key="ch.key" class="bkv2-cal-chip" :class="ch.cls" :style="{ borderLeftColor: ch.border }" :title="ch.title">
        <span class="bkv2-cal-chip-name" :style="ch.nameColor ? { color: ch.nameColor } : {}">{{ ch.name }}</span>
        <span v-if="ch.tag" :style="{ color: ch.tagColor, fontSize: '10px', fontWeight: 700, marginLeft: 'auto', marginRight: '5px', whiteSpace: 'nowrap' }">{{ ch.tag }}</span>
        <span v-if="ch.pax > 0" class="bkv2-cal-chip-pax" :style="ch.paxStyle">{{ ch.pax }}</span>
      </div>
      <div v-if="c.more > 0" class="bkv2-cal-more">+{{ c.more }} more</div>
      <div v-if="c.locked > 0" class="bkv2-cal-lock" :title="c.locked + ' seat(s) locked this day'">🔒 {{ c.locked }}</div>
    </div>
  </div>
</template>
