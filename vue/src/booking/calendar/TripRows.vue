<!-- One programme's trips on the Selected Day (legacy bkV2RenderSelDay's sub-variant rows): each route that has pax that day,
     most pax first, with its seats bar, or its cancelled line when the trip is closed.
     · pax per route: the month answer's matrix (server)
     · seats: GET /v1/availability (server booked / locked / charter seats, boats and their capacity; legacy getAllotment's source)
     · closed trip: GET /v1/weather-closures (reason and what became of its pax)
     Legacy also prints A·C·I·F per route; no server answer carries that split per route-day, so the row shows the total. -->
<script setup lang="ts">
import { computed } from 'vue';
import type { AvailDay, ClosureSummary, MatrixVariant } from './types';
import { reasonLook } from './reasons';

const props = defineProps<{
  variants: MatrixVariant[];
  date: string;
  avail: Map<string, AvailDay>;
  closures: Map<string, ClosureSummary>;
  /** the day's seats have not arrived yet */
  loading: boolean;
}>();

interface Bar { kind: 'bar' | 'land' | 'noboat' | 'wait'; used: number; cap: number; charter: number; usedPct: number; charterPct: number; color: string }
interface Row { id: string; name: string; total: number; closed: ClosureSummary | null; bar: Bar }

function barOf(s: AvailDay | undefined): Bar {
  const b: Bar = { kind: 'wait', used: 0, cap: 0, charter: 0, usedPct: 0, charterPct: 0, color: '#0F6E56' };
  if (!s) return b;
  if (s.unlimited) return { ...b, kind: 'land' };
  const deps = s.deployments ?? [];
  if (!deps.length) return { ...b, kind: 'noboat' };
  const cap = deps.filter((d) => !d.chartered).reduce((t, d) => t + (+d.capacity || 0), 0);
  const charter = deps.filter((d) => d.chartered).reduce((t, d) => t + (+d.capacity || 0), 0);
  const total = cap + charter, used = +s.booked_pax || 0;
  const usedPct = cap > 0 ? Math.min(100, Math.round(used / cap * 100)) : 0;
  const full = (s.available_seats ?? 0) <= 0 || cap === 0;
  return { kind: 'bar', used, cap, charter, usedPct, charterPct: total > 0 ? Math.round(charter / total * 100) : 0,
    color: full ? '#a32d2d' : usedPct >= 70 ? '#A05A1A' : '#0F6E56' };
}

const rows = computed<Row[]>(() => props.variants
  .map((v) => ({ v, total: v.cells.find((c) => c.date === props.date)?.total ?? 0 }))
  .filter((x) => x.total > 0)
  .sort((a, b) => b.total - a.total)
  .map(({ v, total }) => ({ id: v.route_id, name: v.name, total, closed: props.closures.get(v.route_id) ?? null, bar: barOf(props.avail.get(v.route_id)) })));
</script>

<template>
  <template v-for="r in rows" :key="r.id">
    <div style="display:flex;align-items:baseline;justify-content:space-between;gap:8px;padding:5px 12px 1px 22px;font-size:11px;line-height:1.4">
      <span :style="{ fontFamily: `'DM Sans',sans-serif`, color: r.closed ? '#A32D2D' : 'var(--ink-soft)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1, minWidth: 0 }" :title="r.name">
        <template v-if="r.closed">{{ reasonLook(r.closed.reason).ic }} </template>{{ r.name }}
      </span>
      <span :style="{ fontFamily: `'DM Mono',monospace`, fontWeight: 700, fontSize: '12px', flexShrink: 0, color: r.closed ? '#A32D2D' : 'var(--ink)', textDecoration: r.closed ? 'line-through' : 'none' }">{{ r.total }}</span>
    </div>
    <div v-if="r.closed" style="padding:2px 12px 6px 22px;font-size:9px;font-weight:700;color:#A32D2D">
      {{ reasonLook(r.closed.reason).ic }} Cancelled ({{ reasonLook(r.closed.reason).en }}) · ↻ {{ r.closed.pax.rescheduled }} resched · ✕ {{ r.closed.pax.cancelled }} cxl<template v-if="r.closed.pax.pending"> · … {{ r.closed.pax.pending }} pending</template>
    </div>
    <div v-else-if="r.bar.kind === 'bar'" style="padding:2px 12px 5px 22px;font-size:9px;color:var(--ink-soft);font-variant-numeric:tabular-nums;display:flex;align-items:center;gap:6px">
      <div style="flex:1;height:5px;background:#f5f3ef;border-radius:3px;overflow:hidden;display:flex">
        <div v-if="r.bar.charter > 0" :style="{ width: r.bar.charterPct + '%', background: '#6B289A' }" :title="'Charter ' + r.bar.charter"></div>
        <div :style="{ width: (Math.max(0, 100 - r.bar.charterPct) * r.bar.usedPct / 100) + '%', background: r.bar.color }" :title="r.bar.used + ' booked'"></div>
      </div>
      <span style="white-space:nowrap">{{ r.bar.used }}/{{ r.bar.cap }}<template v-if="r.bar.charter > 0"> +{{ r.bar.charter }}⚓</template></span>
    </div>
    <div v-else-if="r.bar.kind === 'land'" style="padding:2px 12px 5px 22px;font-size:9px;color:#5B289A;font-style:italic">• no daily quota · not limited</div>
    <div v-else-if="r.bar.kind === 'noboat'" style="padding:2px 12px 5px 22px;font-size:9px;color:#A05A1A;font-style:italic">⚠ no boat assigned</div>
    <div v-else-if="loading" style="padding:2px 12px 5px 22px;font-size:9px;color:var(--ink-soft);font-style:italic">seats…</div>
    <div style="border-bottom:1px solid #f5f3ef"></div>
  </template>
</template>
