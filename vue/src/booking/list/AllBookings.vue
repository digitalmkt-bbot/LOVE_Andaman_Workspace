<!-- §vue2d · Booking › All bookings in Vue (legacy bookingV2RenderTab3, as it runs on operation-backend): the KPI cards, status pills,
     search, sort, travel-month strip, the server's page of rows grouped by day, and the pager. Rows, counts and flags are the server's
     (useBookingList); this file only draws them, with legacy's classes. A row opens the booking's detail in Vue (Phase 3,
     detail/BookingDetail.vue) by its id, never by its place in the list. -->
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useBookingList } from '../stores/useBookingList';
import { useBookingUi } from '../stores/useBookingUi';
import { onDataChange } from '../../core/changes';
import type { ListFilter, ListRow, ListSort, PageSize } from './types';
import { CXL, actIcon, actKindLabel, dayLabel, dow, fmtClock, fmtDate, fmtTHB, localDayKey, localYMD, monthLabel, monthShift, relTime, rowView, statusLabel } from './format';

const L = useBookingList();
const logo = (window as unknown as { LA_LOGO_MARK?: string }).LA_LOGO_MARK || '';

/* ── the month on screen (legacy: picked, else this month if it has bookings, else the newest; a search reaches every month) ── */
const thisMonth = localYMD(new Date()).slice(0, 7);
const counts = computed(() => new Map((L.monthCounts?.months ?? []).map((m) => [m.month, m.count])));
const months = computed(() => [...counts.value.keys()].sort().reverse());
const span = computed(() => [...counts.value.keys()].filter(Boolean).sort());
const q = computed(() => L.search.trim().toLowerCase());
const month = computed(() => q.value ? 'all' : (L.month || (counts.value.has(thisMonth) ? thisMonth : (months.value[0] || thisMonth))));

/* ── cards and pills (GET /v1/bookings/stats) ── */
const S = computed(() => L.stats);
const st = (k: string) => S.value?.by_status?.[k] ?? 0;
const dots = (n: number | undefined) => (S.value ? String(n ?? 0) : '…');
const kTotal = computed(() => dots(S.value?.total));
const PILLS: { k: ListFilter; label: string; n: () => string }[] = [
  { k: 'all', label: 'All', n: () => dots(S.value?.total) },
  { k: 'b2c', label: 'B2C', n: () => dots(S.value?.b2c_count) },
  { k: 'quote', label: 'Quote', n: () => dots(st('quote')) },
  { k: 'pending_foc', label: 'Pending FOC', n: () => dots(S.value?.pending_foc_count ?? st('pending_foc')) },
  { k: 'confirmed', label: 'Confirmed', n: () => dots(st('confirmed')) },
  { k: 'completed', label: 'Completed', n: () => dots(st('completed')) },
  { k: 'rejected', label: 'Rejected', n: () => dots(st('rejected')) },
];
const SORTS: { k: ListSort; label: string }[] = [
  { k: 'activity', label: '⚡ ความเคลื่อนไหวล่าสุด' }, { k: 'travel', label: '📅 วันเดินทาง' }, { k: 'created', label: '🆕 วันที่สร้าง' },
];
const sortHint = computed(() => L.sort === 'activity' ? 'ใบที่เพิ่งสร้าง แก้ไข หรือยกเลิก ขึ้นบนสุด · จัดกลุ่มเป็นวัน'
  : L.sort === 'travel' ? 'ทริปใกล้สุดขึ้นก่อน · จัดกลุ่มเป็นวันเดินทาง' : 'ใบใหม่สุดขึ้นก่อน · จัดกลุ่มเป็นวันที่สร้าง');

/* ── rows ── */
const today = computed(() => localYMD(new Date()));
interface Line { day: [string, string] | null; dayKey: string; r: ListRow; v: ReturnType<typeof rowView>; fresh: boolean; cxl: boolean; edited: boolean; act: { at: string; kind: string; text: string; by: string }; soon: boolean; isToday: boolean; dups: string; dupTitle: string }
const lines = computed<Line[]>(() => {
  if (!L.rows || !L.names) return [];
  const out: Line[] = [];
  let prev: string | null = null;
  for (const r of L.rows) {
    const v = rowView(r, L.names);
    const la = r.last_activity || {};
    const act = { at: String(la.at || v.createdAt || ''), kind: String(la.kind || 'create'), text: String(la.text || ''), by: String(la.by || '') };
    const dayKey = L.sort === 'travel' ? String(v.travelDate || '').slice(0, 10) : localDayKey(L.sort === 'created' ? v.createdAt : act.at);
    const cxl = CXL.includes(r.status);
    const dd = cxl ? [] : (r.duplicates ?? []);
    out.push({
      day: dayKey !== prev ? (dayLabel(dayKey, L.sort !== 'travel') ?? ['', '']) : null, dayKey, r, v, cxl,
      fresh: !!r.is_new, edited: !!act.kind && act.kind !== 'create', act,
      soon: !!r.is_soon, isToday: !!r.is_today,
      dups: dd.length ? '⚠ อาจซ้ำ' : '',
      dupTitle: dd.length ? `อาจซ้ำกับ: ${dd.map((x) => x.voucher_ref || x.code || x.booking_id).slice(0, 3).join(', ')} (${[...new Set(dd.flatMap((x) => x.reasons ?? []))].join(' · ')})` : '',
    });
    prev = dayKey;
  }
  return out;
});
const actText = (l: Line) => l.act.kind === 'create' ? 'สร้างใบจอง' : (l.act.text || actKindLabel(l.act.kind));

/* ── pager ── */
const size = computed(() => L.pageSize === 'all' ? 5000 : L.pageSize);
const pageCount = computed(() => Math.max(1, Math.ceil(L.total / size.value)));
const from = computed(() => (L.page - 1) * size.value);
const pageNums = computed<(number | '…')[]>(() => {
  const n = pageCount.value, p = L.page, out: (number | '…')[] = [];
  if (n <= 7) { for (let i = 1; i <= n; i++) out.push(i); return out; }
  const W = 5; let s = Math.max(2, p - Math.floor(W / 2)); const e = Math.min(n - 1, s + W - 1); s = Math.max(2, e - W + 1);
  out.push(1); if (s > 2) out.push('…'); for (let i = s; i <= e; i++) out.push(i); if (e < n - 1) out.push('…'); out.push(n);
  return out;
});

/* ── month strip ── */
const mCount = computed(() => month.value === 'all' ? (S.value?.total ?? 0) : (counts.value.get(month.value) || 0));
const prevMonth = computed(() => month.value === 'all' ? (span.value[span.value.length - 1] || month.value) : monthShift(month.value, -1));
const nextMonth = computed(() => month.value === 'all' ? (span.value[span.value.length - 1] || month.value) : monthShift(month.value, 1));
const navy = 'var(--bk-navy,#185FA5)';
/* a pager button, legacy's inline look */
const pg = (on: boolean, dis: boolean) => ({ minWidth: '30px', height: '28px', padding: '0 8px', borderRadius: '7px', cursor: dis ? 'default' : 'pointer', fontFamily: 'inherit',
  fontSize: '11.5px', fontWeight: on ? 800 : 600, fontVariantNumeric: 'tabular-nums', border: '1px solid ' + (on ? navy : '#E2E0DA'), background: on ? navy : '#fff',
  color: on ? '#fff' : (dis ? '#C4C2BB' : 'var(--ink-soft,#6b6862)') });

/* ── reads ── */
let searchT: ReturnType<typeof setTimeout> | null = null, changeT: ReturnType<typeof setTimeout> | null = null, stop: (() => void) | null = null;
const typed = ref(L.search);
function loadPage() { void L.loadPage(month.value); }
onMounted(() => {
  void L.loadNames(); void L.loadSummary(); loadPage();
  stop = onDataChange(() => { if (changeT) clearTimeout(changeT); changeT = setTimeout(() => { void L.loadSummary(); loadPage(); }, 400); });
});
onBeforeUnmount(() => { if (searchT) clearTimeout(searchT); if (changeT) clearTimeout(changeT); if (stop) stop(); });
watch(() => [L.status, L.sort, L.page, L.pageSize, month.value], loadPage);
watch(typed, (v) => { if (searchT) clearTimeout(searchT); searchT = setTimeout(() => { L.setSearch(v); loadPage(); }, 300); });
watch(() => L.search, (v) => { if (v !== typed.value) typed.value = v; });
/* the server answered a page past the end (the list shrank under it): go to the last page */
watch(() => [L.total, L.page], () => { if (L.rows && L.page > pageCount.value) L.setPage(pageCount.value); });

const ui = useBookingUi();
function open(l: Line) { ui.detailId = l.v.key; }
function pick(m: string) { typed.value = ''; L.setMonth(m); }
function onSize(e: Event) { const v = (e.target as HTMLSelectElement).value; L.setPageSize((v === 'all' ? 'all' : (parseInt(v, 10) || 50)) as PageSize); }
</script>

<template>
  <div class="bkv2-kpis">
    <div class="bkv2-kpi"><div class="bkv2-kpi-lab">Total</div><div class="bkv2-kpi-val">{{ kTotal }}</div><div class="bkv2-kpi-foot">{{ S ? 'all time' : 'Loading…' }}</div></div>
    <div class="bkv2-kpi"><div class="bkv2-kpi-lab">Confirmed</div><div class="bkv2-kpi-val" style="color:#0f6e56">{{ dots(st('confirmed')) }}</div><div class="bkv2-kpi-foot">฿{{ fmtTHB(S?.confirmed_revenue) }} booked</div></div>
    <div class="bkv2-kpi warn"><div class="bkv2-kpi-lab">Pending FOC</div><div class="bkv2-kpi-val">{{ dots(S?.pending_foc_count ?? st('pending_foc')) }}</div><div class="bkv2-kpi-foot">awaiting approval</div></div>
    <div class="bkv2-kpi"><div class="bkv2-kpi-lab">Quote</div><div class="bkv2-kpi-val" style="color:var(--ink-soft)">{{ dots(st('quote')) }}</div><div class="bkv2-kpi-foot">not yet confirmed</div></div>
  </div>

  <div class="bkv2-filterbar">
    <span v-for="p in PILLS" :key="p.k" class="bkv2-pill" :class="{ on: L.status === p.k }" :data-st="p.k" @click="L.setStatus(p.k)"><span class="dot"></span>{{ p.label }} · {{ p.n() }}</span>
    <input v-model="typed" class="bkv2-search" placeholder="ค้นหา · VC · ชื่อลูกค้า · เบอร์ · BK · agent · trip">
  </div>

  <div class="bkv2-sortbar">
    <span class="lb">เรียงตาม</span>
    <div class="bkv2-seg">
      <button v-for="s in SORTS" :key="s.k" type="button" :class="{ on: L.sort === s.k }" @click="L.setSort(s.k)">{{ s.label }}</button>
    </div>
    <span class="hint">{{ sortHint }}</span>
  </div>

  <!-- travel-month navigator (legacy bookingV2MonthBarHtml) -->
  <div style="display:flex;flex-direction:column;gap:7px;margin:2px 0 10px">
    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
      <button type="button" aria-label="Previous month" style="width:30px;height:30px;border-radius:8px;border:1px solid #E2E0DA;background:#fff;cursor:pointer;font-family:inherit;font-size:14px;line-height:1;color:var(--ink-soft,#6b6862)" @click="pick(prevMonth)">‹</button>
      <div style="min-width:210px;text-align:center;font-size:13.5px;font-weight:800;color:var(--ink,#2c2a26);font-variant-numeric:tabular-nums">
        {{ q ? 'Search · all months' : monthLabel(month) }}
        <span style="font-size:11px;font-weight:600;color:var(--ink-soft,#6b6862)"> · {{ mCount }} booking{{ mCount === 1 ? '' : 's' }}</span>
      </div>
      <button type="button" aria-label="Next month" style="width:30px;height:30px;border-radius:8px;border:1px solid #E2E0DA;background:#fff;cursor:pointer;font-family:inherit;font-size:14px;line-height:1;color:var(--ink-soft,#6b6862)" @click="pick(nextMonth)">›</button>
      <span v-if="q" style="font-size:11px;color:#9A5B00;background:#FBE9D6;border-radius:6px;padding:3px 8px">⚑ search ignores the month — clear it to go back to {{ monthLabel(L.month || thisMonth) }}</span>
      <button type="button" title="Every travel date" @click="pick('all')"
        :style="{ marginLeft: 'auto', height: '28px', padding: '0 11px', borderRadius: '8px', cursor: 'pointer', fontFamily: 'inherit', fontSize: '11.5px',
          fontWeight: month === 'all' ? 800 : 600, border: '1px solid ' + (month === 'all' ? navy : '#E2E0DA'), background: month === 'all' ? navy : '#fff', color: month === 'all' ? '#fff' : 'var(--ink-soft,#6b6862)' }">All time · {{ S?.total ?? 0 }}</button>
    </div>
    <div v-if="months.length > 1" style="display:flex;gap:5px;overflow-x:auto;padding-bottom:3px;scrollbar-width:thin">
      <button v-for="k in months" :key="k" type="button" :data-mon="k" @click="pick(k)"
        :style="{ flex: 'none', height: '26px', padding: '0 9px', borderRadius: '7px', cursor: 'pointer', fontFamily: 'inherit', fontSize: '11px', fontWeight: k === month ? 800 : 600,
          whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums', border: '1px solid ' + (k === month ? navy : '#E2E0DA'), background: k === month ? navy : '#fff', color: k === month ? '#fff' : 'var(--ink-soft,#6b6862)' }">
        {{ monthLabel(k, true) }} <span style="opacity:.65;font-weight:600">{{ counts.get(k) || 0 }}</span>
      </button>
    </div>
  </div>

  <div v-if="L.error && !L.rows" class="bkv2-empty"><div class="ttl">Could not load bookings</div><div class="sub">{{ L.error }}</div></div>
  <div v-else-if="!L.rows || !L.names" class="bkv2-empty" role="status"><div class="ttl">Loading bookings…</div></div>
  <div v-else-if="L.total === 0" class="bkv2-empty">
    <div class="ttl">{{ q ? 'No bookings match' : `No trips in ${monthLabel(month)}` }}</div>
    <div class="sub">{{ L.search ? `Nothing for "${L.search}"` : 'Step to another month above, or pick All time' }}</div>
  </div>
  <table v-else class="bkv2-tbl">
    <thead><tr><th style="width:168px">BOOKING</th><th>AGENT</th><th>TRIP</th><th style="width:110px">TRAVEL</th><th class="num" style="width:60px">PAX</th><th class="num" style="width:100px">TOTAL</th><th style="width:150px">STATUS</th><th style="width:240px">ACTIVITY · ล่าสุด</th></tr></thead>
    <tbody>
      <template v-for="l in lines" :key="l.r.id">
        <tr v-if="l.day" class="bkv2-day"><td colspan="8"><template v-if="L.sort === 'travel'">เดินทาง </template><template v-if="l.dayKey">{{ l.day[0] }} <i>{{ l.day[1] }}</i></template><i v-else>ไม่ระบุวัน</i></td></tr>
        <tr class="bkr" :class="[l.r.status, { fresh: l.fresh }]" :data-id="l.v.key" @click="open(l)">
          <td>
            <div class="bk-id">{{ l.v.code }}</div>
            <div class="bk-sub">
              <span v-if="l.fresh" class="bkv2-tag new">ใหม่</span>
              <span v-if="l.cxl" class="bkv2-tag cxl">ยกเลิก {{ fmtDate(l.act.at) }}</span>
              <span v-else-if="l.edited" class="bkv2-tag upd">แก้ไข {{ fmtDate(l.act.at) }}</span>
              <span v-else>created {{ fmtDate(l.v.createdAt) }}</span>
              <span v-if="l.v.isB2C" class="bkv2-tag b2c"><img v-if="logo" :src="logo" alt="" style="height:10px;width:auto;display:inline-block;vertical-align:-2px;margin-right:4px">B2C</span>
              <span v-if="l.dups" class="bkv2-tag dup" :title="l.dupTitle">{{ l.dups }}</span>
            </div>
          </td>
          <td><div class="agent-name">{{ l.v.agentName }}</div><div class="agent-rt">{{ l.v.agentSub }}</div></td>
          <td><div class="trip-name">{{ l.v.tripSummary }}</div><div class="trip-pax">{{ l.v.paxBreak }}</div></td>
          <td>
            <div class="tv-date" :class="{ soon: l.soon }">{{ fmtDate(l.v.travelDate) }}<span class="dow">{{ dow(l.v.travelDate) }}</span></div>
            <div v-if="l.soon" class="tv-soon">{{ l.isToday ? 'วันนี้' : 'ใกล้ถึง' }}</div>
          </td>
          <td class="num"><div class="pax-total">{{ l.v.paxTotal }}</div></td>
          <td class="num"><div class="price" :class="{ zero: !l.v.total }">฿{{ fmtTHB(l.v.total) }}</div></td>
          <td><span class="bkv2-chip" :class="l.r.status"><span class="dot"></span>{{ statusLabel(l.r.status) }}</span><span v-if="l.v.focCount > 0" class="bkv2-foc-flag">FOC {{ l.v.focCount }}</span></td>
          <td><div class="act" :title="actText(l)"><b><span class="ic" :class="l.act.kind || 'note'">{{ actIcon(l.act.kind) }}</span>{{ actText(l) }}</b>{{ relTime(l.act.at) }}{{ l.act.at ? ' · ' + fmtClock(l.act.at) : '' }}<span v-if="l.act.by" class="by"> · {{ l.act.by }}</span></div></td>
        </tr>
      </template>
    </tbody>
  </table>

  <!-- pager (legacy bookingV2PagerHtml) -->
  <div v-if="L.rows && pageCount > 1" style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:12px 2px 4px">
    <span style="font-size:11px;color:var(--ink-soft,#6b6862);font-variant-numeric:tabular-nums">{{ L.total === 0 ? '0' : `${from + 1}–${from + L.rows.length}` }} of {{ L.total }}</span>
    <div style="margin-left:auto;display:flex;align-items:center;gap:5px;flex-wrap:wrap">
      <button type="button" :style="pg(false, L.page <= 1)" :disabled="L.page <= 1" @click="L.setPage(L.page - 1)">‹ Prev</button>
      <template v-for="(n, i) in pageNums" :key="i">
        <span v-if="n === '…'" style="color:#C4C2BB;font-size:11.5px;padding:0 2px">…</span>
        <button v-else type="button" :style="pg(n === L.page, false)" @click="L.setPage(n)">{{ n }}</button>
      </template>
      <button type="button" :style="pg(false, L.page >= pageCount)" :disabled="L.page >= pageCount" @click="L.setPage(L.page + 1)">Next ›</button>
      <select title="Rows per page" style="height:28px;margin-left:6px;border:1px solid #E2E0DA;border-radius:7px;background:#fff;font-family:inherit;font-size:11.5px;color:var(--ink-soft,#6b6862);cursor:pointer;padding:0 4px" @change="onSize">
        <option v-for="v in [50, 100, 200, 'all']" :key="v" :value="v" :selected="String(L.pageSize) === String(v)">{{ v === 'all' ? 'All' : v + ' / page' }}</option>
      </select>
    </div>
  </div>

  <div class="bkv2-foot-hints">
    <span style="margin-left:auto;font-style:italic">Showing {{ L.rows ? L.total : '…' }} of {{ kTotal }}{{ !S || month === 'all' || q ? '' : ' · ' + monthLabel(month) }}</span>
  </div>
</template>
