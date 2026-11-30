<!-- §vue2c · the Calendar tab's Matrix (legacy bkV2RenderMatrix as ops/73-ops-bk-calendar.js draws it from the server): a row per
     programme, a column per day, shaded against the row's own lowest and highest day (heat.ts). A programme opens to its routes;
     routes with no pax all month fold into one "อีก N variants" line. Every figure is the month answer's `matrix`. -->
<script setup lang="ts">
import { computed } from 'vue';
import type { CalendarMatrix, MatrixCell, MatrixFamily, MatrixRowFigures, MatrixVariant } from './types';
import { heat } from './heat';
import { useBookingUi } from '../stores/useBookingUi';

const props = defineProps<{ month: string; matrix: CalendarMatrix; today: string }>();
const ui = useBookingUi();

const days = computed(() => {
  const [y, m] = props.month.split('-').map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return Array.from({ length: last }, (_, i) => {
    const d = i + 1, date = `${props.month}-${String(d).padStart(2, '0')}`, dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    return { d, date, dow, letter: 'SMTWTFS'[dow], weekend: dow === 0 || dow === 6 };
  });
});
const nVariants = computed(() => props.matrix.families.reduce((a, f) => a + f.variants.length, 0));
const isOpen = (f: MatrixFamily) => ui.expanded.includes(f.family_id);
const maxDay = computed(() => Math.max(1, ...props.matrix.day_totals.map((t) => t.total || 0)));
const grand = computed(() => props.matrix.day_totals.reduce((g, t) => ({
  total: g.total + (t.total || 0), ad: g.ad + (t.ad || 0), chd: g.chd + (t.chd || 0), inf: g.inf + (t.inf || 0), foc: g.foc + (t.foc || 0),
}), { total: 0, ad: 0, chd: 0, inf: 0, foc: 0 }));
const PX = ['ad', 'chd', 'inf', 'foc'] as const;
const px = (o: MatrixRowFigures | Record<string, number | undefined>, k: (typeof PX)[number]) => +((o as Record<string, number | undefined>)[k] ?? 0) || 0;
const brkTitle = (t: { ad?: number; chd?: number; inf?: number; foc?: number }) => `AD ${t.ad || 0} · CHD ${t.chd || 0} · INF ${t.inf || 0} · FOC ${t.foc || 0}`;

/* a programme row's cell or a route row's cell: what legacy draws for it */
interface CellView { cls: string; style: Record<string, string> | undefined; text: string; title: string; pick: boolean }
function famCell(f: MatrixFamily, c: MatrixCell, i: number): CellView {
  const wk = days.value[i].weekend ? ' wk' : '';
  if (!c.open && c.total === 0) return { cls: 'cell closed' + wk, style: undefined, text: '×', title: 'All routes in this family closed', pick: false };
  const sel = ui.selectedDate === c.date && ui.selectedFamily === f.family_id;
  if (c.total === 0) return { cls: 'cell empty' + wk + (sel ? ' sel' : ''), style: undefined, text: '—', title: '', pick: true };
  const cls = ['cell', c.foc_pending ? 'foc' : '', sel ? 'sel' : '', c.foc_pending ? 'focdot' : '', wk.trim()].filter(Boolean).join(' ');
  return { cls, style: c.foc_pending || sel ? undefined : heat(c.total, f.min ?? 0, f.max ?? 0, f.color), text: String(c.total), title: '', pick: true };
}
function varCell(f: MatrixFamily, v: MatrixVariant, c: MatrixCell, i: number): CellView {
  const wk = days.value[i].weekend ? ' wk' : '', has = c.total > 0;
  if (!c.open && !has) return { cls: 'cell closed' + wk, style: undefined, text: '×', title: 'Route closed', pick: false };
  const sel = ui.selectedDate === c.date && ui.selectedRoute === v.route_id;
  if (!has) return { cls: 'cell empty' + wk + (sel ? ' sel' : ''), style: undefined, text: '—', title: '', pick: true };
  if (!c.open) return { cls: 'cell closed-with-data' + wk + (sel ? ' sel' : ''), style: undefined, text: String(c.total), title: 'Bookings on closed route', pick: true };
  const cls = ['cell', c.foc_pending ? 'foc' : '', sel ? 'sel' : '', c.foc_pending ? 'focdot' : '', wk.trim()].filter(Boolean).join(' ');
  return { cls, style: c.foc_pending || sel ? undefined : heat(c.total, v.min ?? 0, v.max ?? 0, f.color), text: String(c.total), title: '', pick: true };
}
/* an open programme: its routes with pax, or all of them when none has pax or "show empty" is on */
function shownVariants(f: MatrixFamily) {
  const withData = f.variants.filter((v) => v.live_days), noData = f.variants.filter((v) => !v.live_days);
  const showEmpty = ui.mxEmpty.includes(f.family_id);
  return { list: showEmpty ? f.variants : (withData.length ? withData : f.variants), noData, withData, showEmpty };
}
function expandAll() { ui.expanded = props.matrix.families.map((f) => f.family_id); }
function collapseAll() { ui.expanded = []; }
</script>

<template>
  <div class="bkv2-mx">
    <div class="bkv2-mx-toolbar">
      <span>{{ matrix.families.length }} programs · {{ nVariants }} variants</span>
      <span style="margin-left:auto"></span>
      <button type="button" @click="expandAll">Expand all</button>
      <button v-if="ui.expanded.length" type="button" @click="collapseAll">Collapse all</button>
      <button type="button" :title="ui.panelHid ? 'กางแผงรายละเอียดวัน' : 'พับแผงขวา · ตารางกว้างขึ้น 360px'" @click="ui.panelHid = !ui.panelHid">{{ ui.panelHid ? '›› แผงขวา' : '‹‹ พับแผงขวา' }}</button>
    </div>
    <table>
      <colgroup>
        <col class="label"><col v-for="x in days" :key="'c' + x.d" class="day"><col class="sumcol"><col class="pxcol"><col class="pxcol"><col class="pxcol"><col class="pxcol">
      </colgroup>
      <thead>
        <tr>
          <th class="rowh">Route</th>
          <th v-for="x in days" :key="'h' + x.d" class="dh" :class="{ weekend: x.weekend, today: x.date === today, sel: ui.selectedDate === x.date }" :title="'View ' + x.date" @click="ui.selectDay(x.date)">{{ x.letter }}<span class="dnum">{{ x.d }}</span></th>
          <th class="rowh sumh">รวมเดือน</th>
          <th class="pxh" title="ผู้ใหญ่">AD</th><th class="pxh" title="เด็ก">CHD</th><th class="pxh" title="ทารก">INF</th><th class="pxh" title="ฟรี / FOC">FOC</th>
        </tr>
      </thead>
      <tbody>
        <template v-for="f in matrix.families" :key="f.family_id">
          <tr class="fam" :class="{ expanded: isOpen(f) }" :data-fam="f.family_id">
            <td class="rowh" :style="{ borderLeftColor: f.color }" @click="ui.toggleExpanded(f.family_id)">
              <span class="caret">{{ isOpen(f) ? '▾' : '▸' }}</span>{{ f.name }}<span class="subc">{{ f.variants.length }} variant{{ f.variants.length === 1 ? '' : 's' }}</span>
            </td>
            <template v-for="(c, i) in f.cells" :key="c.date">
              <td v-if="isOpen(f)" class="cell blank" :class="{ wk: days[i]?.weekend }"></td>
              <td v-else v-bind="{ class: famCell(f, c, i).cls, style: famCell(f, c, i).style, title: famCell(f, c, i).title || undefined }"
                @click="famCell(f, c, i).pick && ui.selectCell(c.date, f.family_id, null)">{{ famCell(f, c, i).text }}</td>
            </template>
            <td class="sum"><b :style="{ color: isOpen(f) ? '#5B6670' : f.color }">{{ (f.sum || 0).toLocaleString() }}</b><i>{{ isOpen(f) ? 'รวมทุก variant' : (f.live_days ? Math.round(f.sum / f.live_days) + '/วันที่ออก' : 'ไม่ได้ออกเลย') }}</i></td>
            <td v-for="k in PX" :key="k" class="px" :class="{ z: !px(f, k) }">{{ px(f, k) ? px(f, k).toLocaleString() : '·' }}</td>
          </tr>
          <template v-if="isOpen(f)">
            <tr v-for="v in shownVariants(f).list" :key="v.route_id" class="sub" :data-route="v.route_id">
              <td class="rowh" :title="v.name">{{ v.name }}</td>
              <td v-for="(c, i) in v.cells" :key="c.date" v-bind="{ class: varCell(f, v, c, i).cls, style: varCell(f, v, c, i).style, title: varCell(f, v, c, i).title || undefined }"
                @click="varCell(f, v, c, i).pick && ui.selectCell(c.date, null, v.route_id)">{{ varCell(f, v, c, i).text }}</td>
              <td class="sum"><b :style="{ color: v.live_days ? f.color : '#B6BCC3' }">{{ (v.sum || 0).toLocaleString() }}</b><i>{{ v.live_days || 0 }} วัน</i></td>
              <td v-for="k in PX" :key="k" class="px" :class="{ z: !px(v, k) }">{{ px(v, k) ? px(v, k).toLocaleString() : '·' }}</td>
            </tr>
            <tr v-if="shownVariants(f).noData.length && shownVariants(f).withData.length" class="sub emptyvars">
              <td class="rowh mxmore" :colspan="days.length + 6" @click="ui.toggleMxEmpty(f.family_id)">
                {{ shownVariants(f).showEmpty ? '▾' : '▸' }} <u>อีก {{ shownVariants(f).noData.length }} variant{{ shownVariants(f).noData.length === 1 ? '' : 's' }} ไม่มีคนทั้งเดือน</u>{{ ' ' }}<span class="mxmore-n">{{ shownVariants(f).noData.map((v) => v.name).join(' · ') }}</span>
              </td>
            </tr>
          </template>
        </template>
        <tr class="tot">
          <td class="rowh">รวมทั้งวัน</td>
          <td v-for="(t, i) in matrix.day_totals" :key="t.date" :class="{ today: days[i]?.date === today }" :title="t.total ? (days[i]?.date + ' · ' + brkTitle(t)) : undefined">
            <div class="tn">{{ t.total || '·' }}</div>
            <div class="ttrack"><div class="tbar" :style="{ width: (t.total ? Math.max(8, Math.round(t.total / maxDay * 100)) : 0) + '%' }"></div></div>
          </td>
          <td class="sum"><b>{{ grand.total.toLocaleString() }}</b><i>เฉลี่ย {{ Math.round(grand.total / days.length) }}/วัน</i></td>
          <td v-for="k in PX" :key="k" class="px" :class="{ z: !grand[k] }">{{ grand[k] ? grand[k].toLocaleString() : '·' }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
