<!-- §vueD4 · the "รายละเอียดทั้งวัน" popup (legacy §dayDetail: dashOpenDayDetail / _ddPaint with ops/73's figures), over the whole page as
     legacy's sheet is (on body, class dv-ddov). One day: the Executive Summary, the two summary cards, the picked side's bars and its booking
     list; a range: the cards, bars and list. Figures from GET /v1/dashboard/day-detail, the list from GET /v1/bookings/recent (dayDetail.ts).
     A one-day range moves the Dashboard's day with it, as legacy's setDashDate does. A row opens the booking in the Booking (Vue) page. -->
<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, watch } from 'vue';
import { t, tp } from '../core/i18n';
import { api, todayTh } from '../core/api';
import { openBookingVue } from '../core/handoff';
import { agentInk } from '../booking/bytrip/agColor';
import { moneyShort } from './dashboard';
import { addDays, aggs, bars, createdBars, execHtml, execX, lineText, listRow, moLbl, presets, rgLabel, type DdSide } from './dayDetail';
import { useDashboard } from './useDashboard';

const dash = useDashboard();
const today = todayTh();
const CAP = 300;
const tc = (s: string, ctx: string): string => { try { return window.laT ? String(window.laT(s, ctx)) : s; } catch { return s; } };

const rg = computed(() => dash.ddRg);
const L = computed(() => rgLabel(rg.value, tp));
const j = computed(() => dash.ddAnswer);
const rows = computed(() => dash.ddRowsNow);
/* the header chips: the sums of both sides' route bars (company-free included, as legacy's rows were) · cancelled from totals (ops/73) */
const chips = computed(() => {
  let cnt = 0, pax = 0, val = 0;
  for (const s of ['b2c', 'b2b'] as DdSide[]) for (const x of j.value?.[s]?.by_route ?? []) { cnt += +x.n || 0; pax += +x.pax || 0; val += +x.value || 0; }
  return { cnt, pax, val, cxl: +(j.value?.totals?.cancelled ?? 0) || 0 };
});
const S = computed(() => {
  const sm = (s: DdSide) => { const x = j.value?.[s]?.summary; return { n: +(x?.bookings ?? 0) || 0, pax: +(x?.pax ?? 0) || 0, val: +(x?.value ?? 0) || 0, avg: +(x?.average ?? 0) || 0, free: +(x?.internal_free ?? 0) || 0, ag: +(x?.agents ?? 0) || 0, cxl: +(x?.cancelled ?? 0) || 0 }; };
  return { b2c: sm('b2c'), b2b: sm('b2b') };
});
const totVal = computed(() => S.value.b2c.val + S.value.b2b.val);
const CARD = { b2c: { ink: '#8C2D52', bg: '#FDE6EE', bar: '#C2557C' }, b2b: { ink: '#12518F', bg: '#E6F1FB', bar: '#3E7FBF' } } as const;
const share = (s: DdSide): number => (totVal.value ? Math.round(S.value[s].val / totVal.value * 100) : 0);

const side = computed(() => dash.ddSide);
const sj = computed(() => j.value?.[side.value]);
const byRoute = computed(() => bars(aggs(sj.value?.by_route), '#2E9B72', (k) => k, tp));
const byWho = computed(() => bars(aggs(sj.value?.by_who), side.value === 'b2c' ? '#C2557C' : '#3E7FBF', (k) => k, tp));
const byMonth = computed(() => bars(aggs(sj.value?.by_travel_month).sort((a, b) => (a.k < b.k ? -1 : 1)), '#2E9B72', moLbl, tp));
const byNat = computed(() => bars(aggs(sj.value?.by_nationality), '#7C6BA8', (k) => k, tp));
const nRoute = computed(() => (sj.value?.by_route ?? []).length);
const nWho = computed(() => (sj.value?.by_who ?? []).length);
const nMonth = computed(() => (sj.value?.by_travel_month ?? []).length);
const nNat = computed(() => (sj.value?.by_nationality ?? []).length);
const hbars = computed(() => createdBars(sj.value, rg.value, tp));
const all = computed(() => rows.value.filter((r) => r.side === side.value));
const nCx = computed(() => all.value.filter((r) => r.cxl).length);
const shown = computed(() => (dash.ddShowAll ? all.value : all.value.slice(0, CAP)).map((r) => listRow(r, agentInk)));

const routeName = (rid: string): string => (dash.routes ?? []).find((r) => r.id === rid)?.name || rid;
const X = computed(() => (j.value && rg.value.days === 1 && j.value.from === rg.value.from && j.value.to === rg.value.to ? execX(j.value, rg.value) : null));
const exec = computed(() => (X.value ? execHtml(X.value, rg.value, routeName) : ''));
const pres = computed(() => presets(today));

/** legacy _ddLineCode: the route's code on the van bills (legacy VB_CODE), else its name's initials */
function lineCode(rid: string): string {
  const c = window.VB_CODE?.[rid]?.c;
  if (c && c !== '—') return c;
  const nm = String(routeName(rid) || rid);
  return nm.split(/\s+/).slice(0, 2).map((w) => w.charAt(0)).join('').toUpperCase() || rid;
}
function copyLine() {
  if (!X.value) return;
  const txt = lineText(X.value, rg.value, lineCode);
  const done = (): void => { try { window.flShowToast?.('Summary copied · paste it in the LINE group'); } catch { /* no toast */ } };
  const fallback = (): void => { try { const ta = document.createElement('textarea'); ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); done(); } catch { /* nothing */ } };
  try { if (navigator.clipboard?.writeText) { navigator.clipboard.writeText(txt).then(done, fallback); return; } } catch { /* fall back */ }
  fallback();
}
/** test hook and the same text legacy's dashDayDetailLineText gives */
defineExpose({ lineTextNow: () => (X.value ? lineText(X.value, rg.value, lineCode) : '') });

function setRange(from: string, to: string) { dash.ddSet(from, to); }
function preset(k: string) { const p = pres.value.find((x) => x.k === k); if (p) setRange(p.from, p.to); }
function shift(by: number) { const step = by * rg.value.days; setRange(addDays(rg.value.from, step), addDays(rg.value.to, step)); }
function onDate(which: 'from' | 'to', v: string) { if (!v) return; if (which === 'from') setRange(v, rg.value.to); else setRange(rg.value.from, v); }
function go(id: string) { dash.ddClose(); openBookingVue({ id }); }

/* §ddFit · the summary block fills one screen: the travel list and the 7-day grid take what is left and scroll in their own cards */
function fit() {
  try {
    const bd = document.getElementById('dv-ddbd'), f = document.getElementById('dv-ddfit');
    if (!bd || !f) return;
    const r2 = f.querySelector('.dv-ddexr2') as HTMLElement | null; if (!r2) return;
    r2.style.height = '';
    if (window.innerWidth < 1101 || !bd.clientHeight) return;
    const top = r2.getBoundingClientRect().top - bd.getBoundingClientRect().top + bd.scrollTop;
    r2.style.height = Math.max(320, Math.floor(bd.clientHeight - 14 - top)) + 'px';
  } catch { /* layout only */ }
}
watch(exec, () => { void nextTick(fit); });
const onKey = (e: KeyboardEvent): void => { if (e.key === 'Escape') dash.ddClose(); };
onMounted(() => {
  document.addEventListener('keydown', onKey);
  window.addEventListener('resize', fit, { passive: true });
  document.body.classList.add('dd-open');
  void nextTick(fit);
});
onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKey);
  window.removeEventListener('resize', fit);
  document.body.classList.remove('dd-open');
});
const ready = computed(() => api.enabled());
</script>

<template>
  <Teleport to="body">
    <div v-if="ready" id="dvvue-ddov" class="dv-ddov" style="display:block" @click.self="dash.ddClose()">
      <div class="dv-ddsheet">
        <div id="dv-ddhd" class="dv-ddhd">
          <div class="dv-ddhr1"><span class="dv-ddl">
              <button class="dv-arw" :title="rg.days > 1 ? tp('ช่วงก่อนหน้า ({0} วัน)', rg.days) : t('วันก่อนหน้า')" @click="shift(-1)">&lsaquo;</button>
              <span class="dv-ddnum" :class="{ w: L.wide }">{{ L.num }}</span>
              <span class="dv-dddgrp"><b class="dv-dddwk">{{ L.wk }}</b><span class="dv-dddmo">{{ L.mo }}</span></span>
              <button class="dv-arw" :title="rg.days > 1 ? tp('ช่วงถัดไป ({0} วัน)', rg.days) : t('วันถัดไป')" @click="shift(1)">&rsaquo;</button></span>
            <span class="dv-ddttl" :title="rg.days > 1 ? t('ทุกใบที่เข้าระบบในช่วงนี้ · แยก B2C / B2B') : t('ทุกใบที่เข้าระบบวันนี้ · แยก B2C / B2B')"><i class="wm">LOVE ANDAMAN</i>{{ rg.days > 1 ? tp('รายละเอียดใบจอง {0} วัน', rg.days) : t('รายละเอียดใบจองทั้งวัน') }}</span>
            <span class="dv-ddkpi">
              <span class="dv-chip"><b>{{ chips.cnt }}</b> {{ t('ใบ') }}</span>
              <span class="dv-chip"><b>{{ chips.pax }}</b> pax</span>
              <span class="dv-chip money"><b>{{ moneyShort(chips.val) }}</b> {{ rg.days > 1 ? t('ยอดช่วงนี้') : t('ยอดวันนี้') }}</span>
              <span v-if="chips.cxl" class="dv-chip warn"><b>{{ chips.cxl }}</b> {{ t('ยกเลิก') }}</span>
              <button class="dv-ddx" :title="t('ปิด')" @click="dash.ddClose()">&times;</button>
            </span></div>
          <div class="dv-ddhr2">
            <span class="dv-ddpre"><span v-for="p in pres" :key="p.k" class="dv-ddpv" :class="{ on: p.from === rg.from && p.to === rg.to }" @click="preset(p.k)">{{ t(p.th) }}</span></span>
            <span class="dv-ddinp">
              <i>{{ tc('จาก', 'date') }}</i><input type="date" :value="rg.from" :max="rg.to" @change="onDate('from', ($event.target as HTMLInputElement).value)">
              <i>{{ tc('ถึง', 'date') }}</i><input type="date" :value="rg.to" :min="rg.from" @change="onDate('to', ($event.target as HTMLInputElement).value)">
              <button v-if="rg.days === 1" class="dv-ddbtn" @click="copyLine">Copy for LINE</button>
            </span>
          </div>
        </div>
        <div id="dv-ddbd" class="dv-ddbd">
          <div v-if="exec" style="display:contents" v-html="exec"></div>
          <div class="dv-ddsums">
            <div v-for="s in (['b2c', 'b2b'] as DdSide[])" :key="s" class="dv-c dv-ddsum" :class="{ on: side === s }" :data-side="s" @click="dash.ddSide = s">
              <div class="dv-ddsh"><span class="big" :style="{ color: CARD[s].ink }">{{ s === 'b2c' ? 'B2C · ' + t('ขายเอง') : 'B2B · ' + t('เอเย่นต์') }}</span>
                <span class="dv-cnt" :style="{ background: CARD[s].bg, color: CARD[s].ink }">{{ rg.days > 1 ? tp('{0}% ของยอดช่วงนี้', share(s)) : tp('{0}% ของยอดวันนี้', share(s)) }}</span></div>
              <div class="dv-ddsv">
                <span class="s"><b>{{ S[s].n }}</b><i>{{ t('ใบ') }}</i></span><span class="sep"></span>
                <span class="s"><b>{{ S[s].pax }}</b><i>pax</i></span><span class="sep"></span>
                <span class="s"><b>{{ moneyShort(S[s].val) }}</b><i>{{ t('ยอดขาย') }}</i></span><span class="sep"></span>
                <span class="s"><b>{{ moneyShort(S[s].avg) }}</b><i>{{ t('เฉลี่ย / ใบ') }}</i></span><span class="sep"></span>
                <span v-if="s === 'b2c'" class="s"><b :class="{ dim: !S[s].cxl }">{{ S[s].cxl }}</b><i>{{ t('ยกเลิก') }}</i></span>
                <span v-else class="s"><b>{{ S[s].ag }}</b><i>{{ t('เอเย่นต์') }}</i></span>
                <template v-if="S[s].free"><span class="sep"></span><span class="s" :title="t('ไม่นับเป็นยอดขาย · ที่นั่งกับต้นทุนยังนับ')"><b class="dim">{{ S[s].free }}</b><i>{{ t('ไม่นับยอด') }}</i></span></template>
              </div>
              <div class="dv-ddshb"><i :style="{ width: share(s) + '%', background: CARD[s].bar }"></i></div>
            </div>
          </div>
          <div class="dv-ddg4">
            <div class="dv-c dv-ddcard"><div class="dv-ddh">{{ t('เส้นทาง') }}<span>{{ tp('{0} เส้นทาง', nRoute) }}</span></div>
              <div v-if="!byRoute.length" class="dv-ddnone">{{ t('ไม่มีข้อมูล') }}</div>
              <div v-for="b in byRoute" :key="b.k" class="dv-ddbr" :title="b.title"><span class="l">{{ b.label }}</span><span class="tr"><i :style="{ width: b.w + '%', background: b.c }"></i></span><span class="v">{{ b.money }}<em>{{ tp('{0} ใบ', b.n) }} · {{ b.pax }} pax</em></span></div></div>
            <div class="dv-c dv-ddcard"><div class="dv-ddh">{{ side === 'b2c' ? t('ช่องทางที่ลูกค้าทักเข้ามา') : t('เอเย่นต์') }}<span>{{ side === 'b2c' ? tp('{0} ช่องทาง', nWho) : tp('{0} เจ้า', nWho) }}</span></div>
              <div v-if="!byWho.length" class="dv-ddnone">{{ t('ไม่มีข้อมูล') }}</div>
              <div v-for="b in byWho" :key="b.k" class="dv-ddbr" :title="b.title"><span class="l">{{ b.label }}</span><span class="tr"><i :style="{ width: b.w + '%', background: b.c }"></i></span><span class="v">{{ b.money }}<em>{{ tp('{0} ใบ', b.n) }} · {{ b.pax }} pax</em></span></div></div>
            <div class="dv-c dv-ddcard">
              <div class="dv-ddh">{{ t('เดือนที่จะเดินทาง') }}<span>{{ tp('{0} เดือน', nMonth) }}</span></div>
              <div v-if="!byMonth.length" class="dv-ddnone">{{ t('ไม่มีข้อมูล') }}</div>
              <div v-for="b in byMonth" :key="b.k" class="dv-ddbr" :title="b.title"><span class="l">{{ b.label }}</span><span class="tr"><i :style="{ width: b.w + '%', background: b.c }"></i></span><span class="v">{{ b.money }}<em>{{ tp('{0} ใบ', b.n) }} · {{ b.pax }} pax</em></span></div>
              <div class="dv-ddh2">{{ rg.days > 1 ? t('ใบที่เข้ามาแต่ละวัน') : t('เวลาที่ใบเข้ามา') }}</div>
              <div class="dv-ddhr"><span v-for="(h, i) in hbars" :key="i" class="dv-ddhb" :class="{ z: h.z }" :title="h.title"><i :style="{ height: h.h + '%' }"></i><u>{{ h.u }}</u></span></div>
            </div>
            <div class="dv-c dv-ddcard"><div class="dv-ddh">{{ t('สัญชาติผู้จอง') }}<span>{{ tp('{0} สัญชาติ', nNat) }}</span></div>
              <div v-if="!byNat.length" class="dv-ddnone">{{ t('ไม่มีข้อมูล') }}</div>
              <div v-for="b in byNat" :key="b.k" class="dv-ddbr" :title="b.title"><span class="l">{{ b.label }}</span><span class="tr"><i :style="{ width: b.w + '%', background: b.c }"></i></span><span class="v">{{ b.money }}<em>{{ tp('{0} ใบ', b.n) }} · {{ b.pax }} pax</em></span></div></div>
          </div>
          <div class="dv-c dv-ddlist"><div class="dv-ddh">{{ rg.days > 1 ? t('ใบจองทั้งหมดในช่วงนี้') : t('ใบจองทั้งหมดของวันนี้') }}<span>{{ tp('{0} ใบ', all.length) }}<template v-if="nCx"> · {{ t('ยกเลิก') }} {{ nCx }}</template></span></div>
            <div v-if="shown.length < all.length" class="dv-more" @click="dash.ddShowAll = true" v-html="tp('แสดง {0} จาก {1} ใบ · กดเพื่อดูทั้งหมด', '<b>' + shown.length + '</b>', '<b>' + all.length + '</b>')"></div>
            <div class="dv-ddrows">
              <div v-if="!shown.length" class="dv-ddnone" style="padding:22px 0">{{ t('ยังไม่มีใบจองเข้ามา') }}</div>
              <div v-for="r in shown" :key="r.id" class="dv-ddrow" :class="{ cx: r.cx }" @click="go(r.id)">
                <span class="tm">{{ r.tm }}</span><span class="mk"><span class="dv-ddmk" :style="{ background: r.chip.bg, color: r.chip.ink }" :title="r.chip.title ?? undefined">{{ r.chip.text }}</span></span>
                <span class="tx"><b :style="{ color: r.routeInk }">{{ r.route }}<template v-if="r.cx">{{ ' ' }}<em>· {{ t('ยกเลิก') }}</em></template><template v-if="r.charter">{{ ' ' }}<s>{{ t('เหมาลำ') }}</s></template><template v-if="r.intFree">{{ ' ' }}<s class="ddint" :title="t('ไม่นับเป็นยอดขาย · ที่นั่งกับต้นทุนยังนับ')">{{ r.intLbl || t('ของบริษัท') }}</s></template></b><i>{{ r.sub }}</i></span>
                <span class="dt">{{ r.dt }}</span><span class="px">{{ r.pax }}</span><span class="vc" :title="r.vcFull">{{ r.vc }}</span><span class="mn">{{ r.money }}</span>
              </div>
            </div></div>
        </div>
      </div>
    </div>
  </Teleport>
</template>
