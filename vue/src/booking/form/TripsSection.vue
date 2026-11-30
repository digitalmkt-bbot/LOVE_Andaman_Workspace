<!-- §vue6a · Trips & Pax (legacy bookingV2RenderTripsSection), seat trips: route, date, pickup zone, the FR / TH pax grid, the trip's
     seats (GET /v1/availability), its subtotal and NO RATE (POST /v1/quote), add / remove a trip. Charter and OVN are not in Vue yet.
     §vue6d: the seat-lock banner and draw picker (POST /v1/quote/lock-draws: sources, proposal, warning).
     §vue6b: the zone moves the pickup area (store setTripZone), the really-Thai row (park tickets) and the server's nat_mix line. -->
<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useBookingForm } from '../stores/useBookingForm';
import { allotOf, bookableRouteIds, moneyOf, natHas, natSameAsPrice, natTH, netOf, noRateTrips, paxAll, paxOf, tripBadge, ZONES, zoneLabel, zoneOffered } from './body';
import type { FormRoute, FormTrip, PaxKey } from './types';
import RoutePicker from './RoutePicker.vue';

const props = defineProps<{ land: boolean }>();
const f = useBookingForm();
const d = computed(() => f.draft!);
const rt = computed(() => f.rateType);

/* the agent's bookable routes, this page's kind only (legacy §cityTourView), grouped by pier in the server's route order */
const routes = computed<FormRoute[]>(() => {
  const ids = new Set(bookableRouteIds(f.agent, rt.value).ids);
  const list = f.routes.filter((r) => ids.has(r.id) && (r.kind === 'land') === props.land);
  const piers: string[] = [];
  for (const r of list) { const p = r.kind === 'land' ? 'other' : r.pier || 'other'; if (!piers.includes(p)) piers.push(p); }
  return piers.flatMap((p) => list.filter((r) => (r.kind === 'land' ? 'other' : r.pier || 'other') === p));
});
const routeColor = (id: string) => (id && f.route(id)?.color) || '#C9CCD6';
const money = computed(() => moneyOf(f.quote?.q ?? null, f.quote?.map ?? [], d.value.trips.length));
const noRate = computed(() => noRateTrips(f.quote?.q ?? null, f.quote?.map ?? []));

/* the seats of each trip's day are read once per date */
watch(() => d.value.trips.map((t) => t.date).join('|'), () => { for (const t of d.value.trips) if (t.date) void f.loadAvail(t.date); }, { immediate: true });
function badge(t: FormTrip) {
  if (!t.routeId || !t.date) return null;
  return tripBadge(allotOf(f.availOf(t.routeId, t.date), f.route(t.routeId)?.kind === 'land'), paxAll(t.pax));
}
const closed = (t: FormTrip) => !!(t.routeId && t.date && f.availOf(t.routeId, t.date)?.open === false);
function bundle(t: FormTrip) {
  const b = t.routeId ? rt.value?.routes?.find((r) => r.route_id === t.routeId)?.longtail_bundle : null;
  if (!b || b.applies_to === 'charter') return null;
  return { free: b.mode === 'free', adult: b.adult || 0, child: b.child || 0 };
}
/** legacy §nbf6: the net price per head under FR / TH (display only) */
function perHead(t: FormTrip, res: 'fr' | 'th'): string {
  const n = t.routeId ? netOf(rt.value, t.routeId, t.zone || 'PK') : null;
  if (!n) return '';
  const a = Number(n['ad_' + res]) || 0, c = Number(n['chd_' + res]) || 0;
  return a || c ? a.toLocaleString() + '/' + c.toLocaleString() : '';
}
/** the park-ticket line: Thai = the TH row until a real-Thai count is typed (that count is 6b) */
const thaiOf = (t: FormTrip) => (['ad', 'chd', 'inf', 'foc'] as const).reduce((s, k) => s + natTH(t, k), 0);

const setRoute = (i: number, id: string) => f.setTripRoute(i, id);
const setDate = (i: number, v: string) => f.setTripDate(i, v);
const setZone = (i: number, z: string) => f.setTripZone(i, z);
/* §vue6b · the really-Thai heads (park tickets only): the row opens on the button or when it differs from the TH row (legacy bookingV2NatOpen) */
const natOpen = ref<Record<number, boolean>>({});
const natShown = (i: number, t: FormTrip) => !!natOpen.value[i] || (natHas(t) && !natSameAsPrice(t));
function bumpNat(i: number, k: 'ad' | 'chd' | 'inf' | 'foc', by: number) {
  const t = d.value.trips[i]; if (!t) return;
  natOpen.value[i] = true;
  if (!natHas(t)) t.nat = { ad: +t.pax.ad_th || 0, chd: +t.pax.chd_th || 0, inf: +t.pax.inf_th || 0, foc: +t.pax.foc_th || 0 };
  t.nat![k] = Math.max(0, Math.min(paxOf(t.pax, k), (+t.nat![k] || 0) + by));
  if (natSameAsPrice(t)) delete t.nat;
}
/** the park-fee line: the server's nat_mix for this trip (POST /v1/quote warnings[], ops/95) in red; a typed count that differs, legacy's green note */
function natWarn(i: number, t: FormTrip): { bad: boolean; message: string } | null {
  const ri = (f.quote?.map ?? []).indexOf(i);
  const w = ri >= 0 ? (f.quote?.q.warnings ?? []).find((x) => x.code === 'nat_mix' && x.trip === ri) : undefined;
  if (w) return { bad: true, message: String(w.message || '') };
  if (!natHas(t) || natSameAsPrice(t)) return null;
  return { bad: false, message: '' };
}
/** §vue6d · the trip's seat-lock picture from the server's sources (legacy bookingV2RenderTripsSection lockBannerHtml); null = no lock seats */
function lk(t: FormTrip) {
  if (!t.routeId || !t.date || !d.value.agentId) return null;
  const ans = f.lockOf(t.routeId, t.date); if (!ans) return null;
  const srcs = ans.sources || [];
  const rem = srcs.reduce((s, x) => s + (+x.remaining || 0), 0);
  if (rem <= 0) return null;
  const pax = paxAll(t.pax), sel = t.lockDrawSel || {};
  const drawn = srcs.reduce((s, x) => s + Math.min(Number(sel[x.lock_id]) || 0, x.remaining), 0);
  const undrawn = pax > 0 && drawn === 0;
  const rows = srcs.map((x) => {
    const v = Math.min(Number(sel[x.lock_id]) || 0, x.remaining);
    const canInc = drawn < pax && v < x.remaining;
    const why = canInc ? '' : pax <= 0 ? 'ใส่จำนวนคนในตาราง Pax ด้านล่างก่อน แล้วค่อยเลือกดึงจากล็อก' : v >= x.remaining ? 'ล็อกนี้เหลือ ' + x.remaining + ' ที่' : 'ดึงครบจำนวนคนแล้ว (' + pax + ')';
    return { id: x.lock_id, label: x.label, remaining: x.remaining, v, canInc, why };
  });
  return { rem, drawn, general: Math.max(0, pax - drawn), undrawn, warning: undrawn ? ans.warning : null, rows };
}
function lockBtn(undrawn: boolean, can: boolean) {
  return 'width:30px;height:30px;border:1.5px solid ' + (undrawn ? '#E3C48E' : '#C9D6EE') + ';background:#fff;border-radius:8px;cursor:pointer;color:' + (undrawn ? '#7A4300' : '#16265C') + ';font-weight:700;font-size:15px;font-family:inherit;padding:0' + (can ? '' : ';opacity:.45;cursor:not-allowed');
}
const COLS: [string, string][] = [['ad', 'ADULT'], ['chd', 'CHILD'], ['inf', 'INFANT'], ['foc', 'FOC']];
</script>

<template>
  <div v-if="!rt && !d.rateTypeRef" style="font-size:12px;color:var(--ink-soft);font-style:italic;padding:12px 0">Pick an agent first to enable trip selection.</div>
  <div v-else-if="!rt" style="font-size:12px;color:var(--ink-soft);font-style:italic;padding:12px 0">Reading the rate type…</div>
  <template v-else>
    <div v-for="(t, idx) in d.trips" :key="idx" class="bkv2-nb-trip bkvue-trip">
      <div class="bkv2-nb-trip-h" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
        <span :style="{ flex: 'none', width: '4px', height: '22px', borderRadius: '2px', background: routeColor(t.routeId) }"></span><span style="font-size:12px;font-weight:700;color:#3E4658;letter-spacing:.06em">TRIP {{ idx + 1 }}</span>
        <div style="display:inline-flex;gap:3px;background:#E4E3DD;border-radius:10px;padding:3px;margin-left:6px">
          <button type="button" style="padding:5px 11px;font-size:12px;font-weight:600;border:none;background:#16265C;color:#fff;border-radius:7px;cursor:pointer;font-family:inherit">Seat</button>
          <button type="button" disabled title="Charter · not in Vue yet" style="padding:5px 11px;font-size:12px;font-weight:600;border:none;background:transparent;color:#3E4658;border-radius:7px;cursor:not-allowed;font-family:inherit;opacity:.5">Charter</button>
        </div>
        <div style="margin-left:auto;display:inline-flex;background:#E4E3DD;border-radius:10px;padding:3px;gap:3px">
          <button type="button" title="ทริปไป-กลับวันเดียว" style="padding:5px 11px;font-size:12px;font-weight:600;border:none;background:#16265C;color:#fff;border-radius:7px;cursor:pointer;font-family:inherit;white-space:nowrap">Day Trip</button>
          <button v-for="o in ['OVN', 'OVN o/w']" :key="o" type="button" disabled title="Overnight · not in Vue yet" style="padding:5px 11px;font-size:12px;font-weight:600;border:none;background:transparent;color:#3E4658;border-radius:7px;cursor:not-allowed;font-family:inherit;white-space:nowrap;opacity:.5">{{ o }}</button>
        </div>
        <button v-if="d.trips.length > 1" type="button" class="bkvue-trip-remove" style="height:28px;padding:0 10px;background:#fff;border:1px solid #F0BDB7;border-radius:8px;color:#8E2019;font-size:12px;font-weight:600;cursor:pointer;font-family:inherit;margin-left:8px;white-space:nowrap" @click="f.removeTrip(idx)">&times; Remove</button>
      </div>
      <div class="bkv2-nb-row" style="grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:12px">
        <div class="bkv2-nb-field">
          <label class="bkv2-nb-label">Route <em style="font-weight:500;color:#b4b2a9;font-style:normal">· type to search</em></label>
          <RoutePicker :idx="idx" :routes="routes" :value="t.routeId" @pick="(id) => setRoute(idx, id)" />
        </div>
        <div class="bkv2-nb-field">
          <label class="bkv2-nb-label">Date</label>
          <input class="bkv2-nb-input bkvue-trip-date" type="date" :value="t.date" style="font-family:'DM Mono',monospace" @change="setDate(idx, ($event.target as HTMLInputElement).value)">
          <div v-if="closed(t)" style="margin-top:6px;padding:7px 10px;background:#FBE3E0;color:#8E2019;border-radius:8px;font-size:12px;font-weight:600">⚠ Selected date is in a closed period · pick another date</div>
        </div>
      </div>
      <!-- §vue6d · the seat-lock banner (legacy Step 3c / ops/71 Q43): the server's sources for this agent's trip, the draw picked per source -->
      <div v-if="lk(t)?.undrawn" class="bkvue-lock bkvue-lock-undrawn" style="margin-top:10px;padding:10px 12px;background:#FBF1DF;border:1.5px solid #E0A93B;border-radius:12px;box-shadow:0 0 0 3px rgba(224,169,59,.15)">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
          <span style="font-size:14px">⚠</span>
          <span style="font-size:13px;font-weight:700;color:#7A4300;flex:1;min-width:150px"><template v-if="lk(t)!.warning">{{ lk(t)!.warning!.message }}</template><template v-else>อย่าลืมใช้ seat lock · มี <b>{{ lk(t)!.rem }}</b> ที่ว่างของเอเจนต์นี้</template></span>
          <button type="button" class="bkvue-lock-auto" style="font-size:12.5px;font-weight:700;color:#fff;background:#7A4300;border:none;border-radius:8px;height:32px;padding:0 12px;cursor:pointer;font-family:inherit;white-space:nowrap" @click="f.autoDrawLocks(idx)">⚡ ใช้ lock ก่อน (ดึง {{ lk(t)!.warning && lk(t)!.warning!.would_draw != null ? lk(t)!.warning!.would_draw : Math.min(lk(t)!.rem, paxAll(t.pax)) }})</button>
        </div>
        <div style="margin-top:3px;font-size:12px;color:#7A4300">กด "ใช้ lock ก่อน" เพื่อดึงอัตโนมัติ หรือเลือกกรุ๊ปเองด้านล่าง</div>
        <div v-for="x in lk(t)!.rows" :key="x.id" class="bkvue-lock-src" :data-lock="x.id" style="display:flex;align-items:center;gap:8px;margin-top:6px;padding:5px 8px 5px 10px;background:#fff;border-radius:9px">
          <span style="font-size:12.5px;font-weight:600;color:#7A4300;flex:1;min-width:120px">{{ x.label }} <span style="opacity:.7;font-weight:400">· เหลือ {{ x.remaining }}</span></span>
          <button type="button" class="bkvue-lock-dn" :disabled="x.v <= 0" :style="lockBtn(true, true)" @click="f.setTripLockDraw(idx, x.id, Math.max(0, x.v - 1))">&minus;</button>
          <span class="bkvue-lock-v" style="font-family:'DM Mono',monospace;font-size:14.5px;font-weight:500;color:#7A4300;min-width:24px;text-align:center;font-variant-numeric:tabular-nums">{{ x.v }}</span>
          <button type="button" class="bkvue-lock-up" :disabled="!x.canInc" :title="x.why" :style="lockBtn(true, x.canInc)" @click="f.setTripLockDraw(idx, x.id, x.v + 1)">+</button>
        </div>
      </div>
      <div v-else-if="lk(t)" class="bkvue-lock" style="margin-top:10px;padding:10px 12px;background:#EEF3FC;border:1px solid #C9D6EE;border-radius:12px">
        <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap">
          <span style="font-size:13px">🔒</span>
          <span style="font-size:13px;font-weight:700;color:#16265C">{{ lk(t)!.rem }} locked seat{{ lk(t)!.rem === 1 ? '' : 's' }} · เลือกดึงจากกรุ๊ป</span>
        </div>
        <div v-for="x in lk(t)!.rows" :key="x.id" class="bkvue-lock-src" :data-lock="x.id" style="display:flex;align-items:center;gap:8px;margin-top:6px;padding:5px 8px 5px 10px;background:#fff;border-radius:9px">
          <span style="font-size:12.5px;font-weight:600;color:#16265C;flex:1;min-width:120px">{{ x.label }} <span style="opacity:.7;font-weight:400">· เหลือ {{ x.remaining }}</span></span>
          <button type="button" class="bkvue-lock-dn" :disabled="x.v <= 0" :style="lockBtn(false, true)" @click="f.setTripLockDraw(idx, x.id, Math.max(0, x.v - 1))">&minus;</button>
          <span class="bkvue-lock-v" style="font-family:'DM Mono',monospace;font-size:14.5px;font-weight:500;color:#16265C;min-width:24px;text-align:center;font-variant-numeric:tabular-nums">{{ x.v }}</span>
          <button type="button" class="bkvue-lock-up" :disabled="!x.canInc" :title="x.why" :style="lockBtn(false, x.canInc)" @click="f.setTripLockDraw(idx, x.id, x.v + 1)">+</button>
        </div>
        <div v-if="paxAll(t.pax) <= 0" style="margin-top:8px;font-size:12px;color:#7A4300;background:#FBF1DF;border:1px solid #E0A93B;border-radius:8px;padding:6px 10px">ใส่จำนวนคน (ผู้ใหญ่/เด็ก) ในตาราง Pax ด้านล่างก่อน · ดึงจากล็อกได้ไม่เกินจำนวนคนในใบ</div>
        <div v-else-if="lk(t)!.drawn >= paxAll(t.pax) && lk(t)!.drawn > 0" style="margin-top:8px;font-size:12px;color:#0F6E56">ดึงครบตามจำนวนคนแล้ว · เพิ่มคนในตาราง Pax ก่อนถ้าจะดึงเพิ่ม</div>
        <div class="bkvue-lock-sum" style="margin-top:8px;font-size:12px;color:#23335F">ดึงจากล็อค <b>{{ lk(t)!.drawn }}</b> ที่ (ไม่กระทบ pool) + <b>{{ lk(t)!.general }}</b> ที่นั่งใหม่ · ยืนยันตอนบันทึก</div>
      </div>
      <template v-if="badge(t)">
        <div class="bkvue-allot" :style="{ marginTop: '8px', padding: '8px 12px', background: badge(t)!.bg, border: (badge(t)!.dashed ? '1px dashed ' : '1px solid ') + badge(t)!.border, borderRadius: '10px', fontSize: '12.5px', color: badge(t)!.color, fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }">
          <span :style="{ background: badge(t)!.color, color: '#fff', padding: '1px 7px', borderRadius: '5px', fontSize: '10.5px', letterSpacing: '.06em', fontWeight: 700, flexShrink: 0 }">{{ badge(t)!.tag }}</span>
          <span style="flex:1;min-width:0" v-html="badge(t)!.html"></span>
        </div>
        <div v-if="badge(t)!.over" style="margin-top:6px;padding:8px 12px;background:#FBE3E0;color:#8E2019;border-radius:10px;font-size:12.5px;font-weight:600">{{ badge(t)!.over }}</div>
      </template>
      <div v-if="noRate.has(idx) && t.routeId && t.zone" class="bkvue-norate" style="margin-top:8px;padding:8px 12px;background:#FBE3E0;border:1.5px dashed #C4483C;border-radius:10px;font-size:12.5px;color:#8E2019;font-weight:600;display:flex;align-items:center;gap:8px">
        <span style="background:#8E2019;color:#fff;padding:1px 7px;border-radius:5px;font-size:10.5px;letter-spacing:.06em;font-weight:700">NO RATE</span>
        <span style="flex:1">Rate Type doesn't cover {{ t.zone === 'NoTransfer' ? 'No-Transfer' : t.zone }} on this route · cannot save until fixed or zone changed</span>
      </div>
      <div v-if="bundle(t)" :style="{ marginTop: '8px', padding: '8px 12px', background: bundle(t)!.free ? '#DDF1EA' : '#FBEBD3', borderRadius: '10px', fontSize: '12.5px', color: bundle(t)!.free ? '#0B5A43' : '#7A4300', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }">
        <span :style="{ background: bundle(t)!.free ? '#0B5A43' : '#7A4300', color: '#fff', padding: '1px 7px', borderRadius: '5px', fontSize: '10.5px', letterSpacing: '.06em' }">BUNDLED</span>
        <template v-if="bundle(t)!.free">Longtail Join included (free) · auto-applied</template><template v-else>Longtail Join · auto +฿{{ bundle(t)!.adult }}/A · +฿{{ bundle(t)!.child }}/C</template>
      </div>
      <div class="bkv2-nb-row" style="grid-template-columns:minmax(0,1fr);gap:10px;margin-top:10px">
        <div class="bkv2-nb-field">
          <label class="bkv2-nb-label">Pickup zone *</label>
          <div style="display:inline-flex;background:#ECEBE6;border-radius:12px;padding:4px;height:42px;align-items:stretch;width:100%;box-sizing:border-box;gap:3px">
            <template v-for="z in ZONES" :key="z">
              <button v-if="!zoneOffered(rt, t.routeId, z)" type="button" disabled :title="'No rate for ' + zoneLabel(z) + ' in this agent\'s Rate Type'" style="flex:1;padding:0 8px;font-size:12.5px;font-weight:600;border:none;background:transparent;color:#B4B6BD;border-radius:9px;cursor:not-allowed;font-family:inherit;text-decoration:line-through;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{{ zoneLabel(z) }}</button>
              <button v-else type="button" :class="'bkvue-zone bkvue-zone-' + z" :style="{ flex: 1, padding: '0 8px', fontSize: '12.5px', fontWeight: 600, border: 'none', background: (t.zone || 'PK') === z ? '#16265C' : 'transparent', color: (t.zone || 'PK') === z ? '#fff' : '#3E4658', borderRadius: '9px', cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }" @click="setZone(idx, z)">{{ zoneLabel(z) }}</button>
            </template>
          </div>
        </div>
      </div>
      <div style="margin-top:12px">
        <div style="font-size:11.5px;color:#3E4658;font-weight:600;margin-bottom:4px">Pax <span style="font-weight:400;color:#5B6170">&middot; FR + TH mixed</span></div>
        <table style="width:100%;border-collapse:separate;border-spacing:0;table-layout:fixed;font-size:12.5px;border:1px solid #ECEBE6;border-radius:12px;overflow:hidden">
          <thead><tr>
            <th style="background:#F7F7F5;padding:8px 12px;text-align:left;font-size:10px;color:#5B6170;font-weight:700;letter-spacing:.08em;width:96px">RATE</th>
            <th v-for="c in COLS" :key="c[0]" :style="{ background: '#F7F7F5', padding: '8px 0', textAlign: 'center', fontSize: '10px', color: c[0] === 'foc' ? '#7A4300' : '#5B6170', fontWeight: 700, letterSpacing: '.08em' }">{{ c[1] }}</th>
          </tr></thead>
          <tbody>
            <tr v-for="res in (['fr', 'th'] as const)" :key="res">
              <td style="background:#fff;padding:7px 8px 7px 12px;font-weight:600;font-size:13px;border-top:1px solid #ECEBE6;white-space:nowrap;line-height:1.2" :title="res === 'fr' ? 'Foreign rate' : 'Thai rate'">{{ res === 'fr' ? '🌐 FR' : '🇹🇭 TH' }}<span v-if="perHead(t, res)" style="display:block;font-family:'DM Mono',monospace;font-weight:400;font-size:11px;color:#5B6170;margin-top:1px" title="Adult / Child per head">{{ perHead(t, res) }}</span></td>
              <td v-for="c in COLS" :key="c[0]" style="background:#fff;padding:7px 0;text-align:center;border-top:1px solid #ECEBE6">
                <div style="display:flex;align-items:center;width:calc(100% - 6px);max-width:96px;margin:0 auto;box-sizing:border-box;background:#fff;border:1.5px solid #C9CCD6;border-radius:9px;overflow:hidden">
                  <button type="button" :class="'bkvue-pax-dn bkvue-pax-' + c[0] + '_' + res" style="flex:0 1 22px;min-width:15px;height:30px;border:none;background:#F7F7F5;color:#3E4658;font-weight:700;cursor:pointer;font-family:inherit;font-size:15px;line-height:1;padding:0" @click="f.bumpPax(idx, (c[0] + '_' + res) as PaxKey, -1)">&minus;</button>
                  <span :class="'bkvue-paxv-' + c[0] + '_' + res" :style="{ flex: 1, minWidth: '16px', textAlign: 'center', fontFamily: `'DM Mono',monospace`, fontWeight: 500, fontSize: '14.5px', fontVariantNumeric: 'tabular-nums', color: t.pax[(c[0] + '_' + res) as PaxKey] > 0 ? '#0F1B3D' : '#A9ADB8' }">{{ t.pax[(c[0] + '_' + res) as PaxKey] }}</span>
                  <button type="button" :class="'bkvue-pax-up bkvue-pax-' + c[0] + '_' + res" style="flex:0 1 22px;min-width:15px;height:30px;border:none;background:#F7F7F5;color:#3E4658;font-weight:700;cursor:pointer;font-family:inherit;font-size:15px;line-height:1;padding:0" @click="f.bumpPax(idx, (c[0] + '_' + res) as PaxKey, 1)">+</button>
                </div>
              </td>
            </tr>
            <tr style="background:#EEF1F8">
              <td style="padding:8px 12px;font-size:10px;color:#23335F;font-weight:700;letter-spacing:.08em;border-top:1px solid #ECEBE6;white-space:nowrap">TOTAL</td>
              <td v-for="c in COLS" :key="c[0]" :style="{ textAlign: 'center', fontFamily: `'DM Mono',monospace`, fontWeight: 500, fontVariantNumeric: 'tabular-nums', fontSize: '14.5px', borderTop: '1px solid #ECEBE6', color: paxOf(t.pax, c[0] as 'ad') > 0 ? (c[0] === 'foc' ? '#7A4300' : '#0F1B3D') : '#A9ADB8' }">{{ paxOf(t.pax, c[0] as 'ad') }}</td>
            </tr>
            <tr v-if="natShown(idx, t)" class="bkvue-natrow" style="background:#EAF5F0">
              <td style="padding:7px 4px 7px 12px;font-weight:600;font-size:12.5px;color:#0B5A43;border-top:1px solid #ECEBE6;line-height:1.25;white-space:nowrap" title="จำนวนคนไทยจริงบนทริปนี้ · ใช้คิดค่าอุทยานอย่างเดียว ไม่กระทบราคาที่นั่ง">ไทยจริง<span style="display:block;font-weight:400;font-size:10.5px">ค่าอุทยาน</span></td>
              <td v-for="c in COLS" :key="c[0]" style="padding:7px 0;text-align:center;border-top:1px solid #ECEBE6">
                <div style="display:flex;align-items:center;width:calc(100% - 6px);max-width:96px;margin:0 auto;box-sizing:border-box;background:#fff;border:1.5px solid #9CCDB9;border-radius:9px;overflow:hidden">
                  <button type="button" :class="'bkvue-nat-dn bkvue-nat-' + c[0]" style="flex:0 1 22px;min-width:15px;height:30px;border:none;background:#F7F7F5;color:#3E4658;font-weight:700;cursor:pointer;font-family:inherit;font-size:15px;line-height:1;padding:0" @click="bumpNat(idx, c[0] as 'ad', -1)">&minus;</button>
                  <span :style="{ flex: 1, minWidth: '16px', textAlign: 'center', fontFamily: `'DM Mono',monospace`, fontWeight: 500, fontSize: '14.5px', fontVariantNumeric: 'tabular-nums', color: '#0B5A43' }">{{ natTH(t, c[0] as 'ad') }}</span>
                  <button type="button" :class="'bkvue-nat-up bkvue-nat-' + c[0]" style="flex:0 1 22px;min-width:15px;height:30px;border:none;background:#F7F7F5;color:#3E4658;font-weight:700;cursor:pointer;font-family:inherit;font-size:15px;line-height:1;padding:0" @click="bumpNat(idx, c[0] as 'ad', 1)">+</button>
                </div>
              </td>
            </tr>
            <tr v-if="natWarn(idx, t)?.bad" class="bkvue-natmix"><td colspan="5" style="padding:7px 12px 8px;font-size:12.5px;font-weight:600;color:#A32D2D;background:#FBE7E5;line-height:1.4">&#9888; {{ natWarn(idx, t)!.message }}</td></tr>
            <tr v-else-if="natWarn(idx, t)"><td colspan="5" style="padding:6px 12px 8px;font-size:12px;color:#0B5A43;background:#EAF5F0;line-height:1.4">&#8226; ค่าอุทยานจะคิดตามแถวนี้ ไม่ใช่แถว TH &middot; ราคาที่นั่งยังคิดตามสัญญาเหมือนเดิม</td></tr>
          </tbody>
        </table>
        <div style="display:flex;align-items:flex-end;gap:12px;flex-wrap:wrap;margin-top:10px">
          <div style="flex:1;min-width:170px;font-size:12px;color:#5B6170;line-height:1.45"><template v-if="paxAll(t.pax) > 0">Park tickets by nationality: <b style="color:#0F1B3D">{{ Math.max(0, paxAll(t.pax) - thaiOf(t)) }}</b> foreign &middot; <b style="color:#0B5A43">{{ thaiOf(t) }}</b> Thai<span v-if="!natHas(t)" style="color:#8A8F9C"> (ตามแถว TH)</span> <button v-if="!natShown(idx, t)" type="button" class="bkvue-nat-open" style="margin-left:6px;background:#fff;border:1px solid #9CCDB9;border-radius:7px;padding:2px 9px;font-size:11px;font-weight:700;color:#0B5A43;cursor:pointer;font-family:inherit" title="เฉพาะเคสที่สัญชาติจริงไม่ตรงกับแถวราคา เช่น จ่ายเรท TH แต่ถือพาสปอร์ตต่างชาติ" @click="natOpen[idx] = true">แก้สัญชาติอุทยาน</button></template></div>
          <div style="margin-left:auto;text-align:right">
            <div style="font-size:11.5px;color:#5B6170">Subtotal</div>
            <div class="bkvue-trip-sub" style="font-family:'DM Mono',monospace;font-size:22px;font-weight:500;line-height:1.2;font-variant-numeric:tabular-nums;color:#0F1B3D">&#3647;{{ (money.perTrip[idx] ?? 0).toLocaleString() }}</div>
          </div>
        </div>
      </div>
    </div>
    <button type="button" class="bkvue-add-trip" style="margin-top:10px;width:100%;height:40px;background:#fff;border:1.5px dashed #C9CCD6;color:#0F6CA6;padding:0 12px;border-radius:10px;cursor:pointer;font-family:inherit;font-size:13px;font-weight:600" @click="f.addTrip()">+ Add another trip</button>
  </template>
</template>
