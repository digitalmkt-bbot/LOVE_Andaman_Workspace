<!-- §vue7o · the Ranong immigration (ตม.) grid under a booking row (legacy 08-app.js tmGridHtml, opened by the row's ตม. button): per
     traveller the Thai and English name, nationality, ID card number, laser code, date of birth (typed or from the calendar), QR issued and
     the remark. Markup, classes and inline styles are legacy's. A box saves when left (legacy onchange → tmSet): PUT /v1/bookings/{id}/tm-pax/{key}
     (useRanong.saveField), the nationality select PUT /v1/bookings/{id}/insurance. Server first: what was typed stays in the box until the
     server answers; a refusal keeps it there and the marks unchanged. While typing, the box is coloured as legacy's tmInputLive colours it. -->
<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, onUpdated, reactive, ref, watch } from 'vue';
import * as RN from './ranong';
import { useRanong } from '../stores/useRanong';

const props = defineProps<{ bkId: string }>();
const rn = useRanong();
const b = computed(() => rn.bks[props.bkId] || null);
const rows = computed(() => (b.value ? RN.gridRows(rn.ctx, b.value) : []));
const nats = computed(() => RN.allNats(rn.nats));
const ro = (() => { try { const c = window.laCanEditArea; return !(typeof c !== 'function' || c('operations') || c('pier')); } catch { return false; } })();
const FIELDS = RN.TM_FIELDS;
const COLS = RN.TM_COLS;
/** what is typed and not yet on the server (cell → text), and the boxes typed in (legacy tmInputLive's colours stay on them) */
const typed = reactive<Record<string, string>>({});
const live = reactive<Record<string, boolean>>({});
const ck = (key: string, f: string): string => key + '|' + f;
const shown = (r: RN.GridRow, c: RN.CellVM): string => typed[ck(r.p.key, c.f)] ?? c.value;
function styleOf(r: RN.GridRow, c: RN.CellVM): Record<string, string> {
  const base: Record<string, string> = { width: '100%', minWidth: '0', boxSizing: 'border-box', borderRadius: '6px', padding: '4px 7px', fontSize: '12px', color: '#14233F', fontFamily: c.mono ? "'DM Mono',monospace" : 'inherit' };
  const d = RN.drawnStyle(c), l = live[ck(r.p.key, c.f)] ? RN.liveStyle(c.f, shown(r, c)) : null;
  return { ...base, border: '1px solid ' + (l ? l.borderColor : d.borderColor), background: l ? l.background : d.background };
}
function titleOf(r: RN.GridRow, c: RN.CellVM): string | undefined {
  const l = live[ck(r.p.key, c.f)] ? RN.liveStyle(c.f, shown(r, c)) : null;
  return l && l.title != null ? l.title : undefined;
}
function onInput(r: RN.GridRow, c: RN.CellVM, ev: Event): void { const k = ck(r.p.key, c.f); typed[k] = (ev.target as HTMLInputElement).value; live[k] = true; }
/** the boxes saved since the day was last read: they show what was typed (legacy leaves the box as typed) until the next read redraws them */
const saved: Record<string, boolean> = {};
async function onChange(r: RN.GridRow, f: RN.TmField, value: string): Promise<void> {
  const k = ck(r.p.key, f);
  if (f === 'nat') { if (await rn.saveNat(props.bkId, r.p.key, value)) delete typed[k]; else typed[k] = value; return; }
  typed[k] = RN.shownAfter(f, value); live[k] = true;
  /* saved: the box keeps its text and is drawn as legacy draws it (its typing colours go); refused: text and typing colours stay */
  if (await rn.saveField(props.bkId, r.p.key, f as Exclude<RN.TmField, 'nat'>, value)) { saved[k] = true; delete live[k]; }
}
/* the day read again (after this save or anyone's): the saved boxes show the server's text, drawn as legacy draws them; a refused box keeps its text */
watch(() => rn.loads, () => { Object.keys(saved).forEach((k) => { delete saved[k]; delete typed[k]; delete live[k]; }); });
/** legacy tmInputKey: Enter / ↓ / ↑ go to the same box of the next / previous traveller */
const root = ref<HTMLElement | null>(null);
function onKey(ev: KeyboardEvent): void {
  if (ev.key !== 'Enter' && ev.key !== 'ArrowDown' && ev.key !== 'ArrowUp') return;
  const el = ev.target as HTMLInputElement;
  if (el.tagName === 'SELECT' && ev.key !== 'Enter') return;
  ev.preventDefault();
  const f = el.getAttribute('data-f'); if (!root.value || !f) return;
  const L = [...root.value.querySelectorAll<HTMLInputElement>('[data-f="' + f + '"]')], i = L.indexOf(el), n = L[i + (ev.key === 'ArrowUp' ? -1 : 1)];
  if (n) { n.focus(); if (n.select && n.tagName === 'INPUT') n.select(); }
}
/** legacy tmDobPick / tmDobPicked: the 📅 button opens the browser's calendar (a hidden date box); a pick fills the text box and saves */
function dobPick(ev: MouseEvent): void {
  const w = (ev.currentTarget as HTMLElement).parentNode as HTMLElement, dp = w.querySelector<HTMLInputElement>('input[type="date"]'), tx = w.querySelector<HTMLInputElement>('input[data-f="dob"]'); if (!dp || !tx) return;
  dp.value = RN.dobIso(tx.value) || '';
  try { if (dp.showPicker) dp.showPicker(); else dp.click(); } catch { try { dp.click(); } catch { /* none */ } }
}
function dobPicked(r: RN.GridRow, ev: Event): void {
  const dp = ev.target as HTMLInputElement, tx = (dp.parentNode as HTMLElement).querySelector<HTMLInputElement>('input[data-f="dob"]'); if (!tx || !dp.value) return;
  const v = RN.dobNorm(dp.value); typed[ck(r.p.key, 'dob')] = v; tx.value = v; void onChange(r, 'dob', v); tx.focus();
}
/** legacy tmGridAlign (§tmPax5): line the grid up under the row's Customer column (pushed right only) */
function align(): void {
  const g = root.value; if (!g) return;
  try {
    const tr = g.closest('tr'); let prev = tr && (tr.previousElementSibling as HTMLTableRowElement | null);
    while (prev && !prev.classList.contains('t2-row')) prev = prev.previousElementSibling as HTMLTableRowElement | null;
    const cu = prev && prev.querySelector<HTMLElement>('td.t2-cu'), first = prev && prev.cells && prev.cells[0]; if (!cu || !first) return;
    const pad = (cu.offsetLeft - first.offsetLeft) + (parseFloat(getComputedStyle(cu).paddingLeft) || 0) - (parseFloat(getComputedStyle(g.parentNode as Element).paddingLeft) || 0) - 30;
    g.style.marginLeft = (pad > 0 ? Math.round(pad) : 0) + 'px';
  } catch { /* none */ }
}
let raf = 0;
const alignQ = (): void => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; align(); }); };
onMounted(() => { void nextTick(align); window.addEventListener('resize', alignQ); });
onUpdated(alignQ);
onBeforeUnmount(() => { if (raf) cancelAnimationFrame(raf); window.removeEventListener('resize', alignQ); });
const natHas = (v: string): boolean => nats.value.some((x) => x.code === v);
const natOpts = computed(() => nats.value.filter((x) => x.code !== 'OTHER'));
</script>

<template>
  <div v-if="b" ref="root" class="tm-grid" :data-tmgrid="b.id" style="font-family:inherit;padding:8px 0 12px;margin:6px 0 14px">
    <div :style="'display:grid;grid-template-columns:' + COLS + ';gap:6px 8px;font-size:10.5px;font-weight:700;color:#5B6472;padding:2px 0 6px'"><span></span><template v-for="f in FIELDS" :key="f[0]"><span v-if="f[0] === 'remark'" style="display:flex;align-items:center;gap:5px;color:#14233F">ออก QR<template v-if="!ro">{{ ' ' }}<a href="javascript:void 0" title="ติ๊ก/ยกเลิก ทุกคนในใบนี้" style="font-size:9.5px;font-weight:700;color:#185FA5" @click.stop.prevent="rn.qrAll(bkId)">ทั้งใบ</a></template></span><span>{{ f[1] }}</span></template></div>
    <div v-for="r in rows" :key="r.p.key" :style="'display:grid;grid-template-columns:' + COLS + ';gap:6px 8px;align-items:center;padding:7px 0;border-top:1px solid #EEF0F3'">
      <span :title="r.title" :style="{ width: '18px', height: '18px', borderRadius: '50%', background: r.ok ? '#15803D' : '#B45309', color: '#fff', fontSize: '11px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }">{{ r.ok ? '✓' : '!' }}</span>
      <template v-for="c in r.cells" :key="c.f">
        <button v-if="c.f === 'remark'" type="button" class="tm-qrb" :class="{ on: r.qr }" :data-pk="r.p.key" :disabled="ro" @click.stop="rn.qrToggle(bkId, r.p.key)"><svg viewBox="0 0 12 12" width="11" height="11" style="display:block;flex:none"><path fill="none" stroke="currentColor" stroke-width="1.4" d="M1 1h3.6v3.6H1zM7.4 1H11v3.6H7.4zM1 7.4h3.6V11H1z" /><path fill="currentColor" d="M7 7h2v2H7zM9.4 9.4H11V11H9.4zM9.4 7H11v1.4H9.4zM7 9.6h1.4V11H7z" /></svg><span>{{ r.qr ? 'ออกแล้ว' : 'ยังไม่ออก' }}</span></button>
        <select v-if="c.f === 'nat'" data-f="nat" :disabled="ro" style="width:100%;min-width:0;box-sizing:border-box;border:1px solid #D9DDE4;background:#fff;border-radius:6px;padding:4px 4px;font-size:12px;color:#14233F;font-family:inherit;height:26px"
          @change="(e) => onChange(r, 'nat', (e.target as HTMLSelectElement).value)" @keydown="onKey" @click.stop>
          <option v-if="!natHas(shown(r, c))" :value="shown(r, c)" selected>{{ shown(r, c) }}</option>
          <option v-for="x in natOpts" :key="x.code" :value="x.code" :selected="x.code === shown(r, c)">{{ x.name }} · {{ x.code }}</option>
        </select>
        <span v-else-if="c.f === 'dob' && !ro" style="position:relative;display:flex;align-items:center;gap:3px;min-width:0"><input data-f="dob" :value="shown(r, c)" :placeholder="c.ph" maxlength="10" autocomplete="off" :title="titleOf(r, c)" :style="styleOf(r, c)"
          @input="(e) => onInput(r, c, e)" @change="(e) => onChange(r, 'dob', (e.target as HTMLInputElement).value)" @keydown="onKey" @click.stop><button type="button" title="เลือกจากปฏิทิน" style="flex:none;width:24px;height:24px;border:1px solid #D9DDE4;border-radius:6px;background:#fff;cursor:pointer;font-size:12px;line-height:1;padding:0" @click.stop="dobPick">&#128197;</button><input type="date" tabindex="-1" aria-hidden="true" style="position:absolute;right:0;bottom:0;width:1px;height:1px;opacity:0;border:0;padding:0;margin:0" @change="(e) => dobPicked(r, e)" @click.stop></span>
        <input v-else :data-f="c.f" :value="shown(r, c)" :placeholder="c.ph" :disabled="ro" :inputmode="c.f === 'idNo' ? 'numeric' : undefined" :maxlength="c.f === 'idNo' ? 17 : c.f === 'dob' ? 10 : undefined" :autocomplete="c.f === 'dob' ? 'off' : undefined"
          :title="titleOf(r, c)" :style="styleOf(r, c)" @input="(e) => onInput(r, c, e)" @change="(e) => onChange(r, c.f, (e.target as HTMLInputElement).value)" @keydown="onKey" @click.stop>
      </template>
    </div>
    <div v-if="!rows.length" style="font-size:12px;color:#8A9099;padding:6px 0">ยังไม่มีรายชื่อผู้เดินทางในใบนี้ · ใส่ชื่อในใบจองก่อน</div>
  </div>
</template>
