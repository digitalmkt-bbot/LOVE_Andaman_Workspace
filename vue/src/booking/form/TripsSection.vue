<!-- §vue6a · Trips & Pax (legacy bookingV2RenderTripsSection), seat trips: route, date, pickup zone, the FR / TH pax grid, the trip's
     seats (GET /v1/availability), its subtotal and NO RATE (POST /v1/quote), add / remove a trip. §vue6e: charter trips, overnight trips kept as saved.
     §vue6d: the seat-lock banner and draw picker (POST /v1/quote/lock-draws: sources, proposal, warning).
     §vue6b: the zone moves the pickup area (store setTripZone), the really-Thai row (park tickets) and the server's nat_mix line.
     §vue6e: Seat / Charter. A charter picks a boat Boat Operation put on the route that day (GET /operations/deployments, GET /v1/boats);
     its price is the server's (POST /v1/quote: RATE, or FLEXIBLE = the agreed price and a note); the server's no_charter_price asks for
     the agreed price in the red box, its charter_displaces_seats asks legacy's charter confirmation; the cap line reads the boat's seats
     and licence that day (GET /v1/availability deployments). A manual price (house account) strikes no zone and shows no NO RATE.
     An overnight trip (outbound or return leg) read from the server is shown as legacy shows it and kept: its route, day, mode and OVN
     fields are not changed here (Vue does not make an OVN trip; legacy Booking does). -->
<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useBookingForm } from '../stores/useBookingForm';
import { allotOf, bookableRouteIds, charterCap, dmy, isOvn, charterOpts, displacementOf, houseKind, isCharter, moneyOf, natHas, natSameAsPrice, natTH, netOf, noCharterPrice, noRateTrips, paxAll, paxOf, tripBadge, ZONES, zoneLabel, zoneOffered } from './body';
import type { FormRoute, FormTrip, PaxKey } from './types';
import RoutePicker from './RoutePicker.vue';

const props = defineProps<{ land: boolean }>();
const f = useBookingForm();
const d = computed(() => f.draft!);
const rt = computed(() => f.rateType);
/* §vue6e · a company booking prices by hand with no rate type: every route, every zone (legacy laManualRT) */
const company = computed(() => houseKind(f.agent) === 'company');
const manual = computed(() => d.value.priceMode === 'manual');
const open = computed(() => !!rt.value || (company.value && !!d.value.agentId));

/* the agent's bookable routes, this page's kind only (legacy §cityTourView), grouped by pier in the server's route order */
const routes = computed<FormRoute[]>(() => {
  const ids = new Set(bookableRouteIds(f.agent, rt.value).ids);
  const list = f.routes.filter((r) => (company.value ? r.active !== false : ids.has(r.id)) && (r.kind === 'land') === props.land);
  const piers: string[] = [];
  for (const r of list) { const p = r.kind === 'land' ? 'other' : r.pier || 'other'; if (!piers.includes(p)) piers.push(p); }
  return piers.flatMap((p) => list.filter((r) => (r.kind === 'land' ? 'other' : r.pier || 'other') === p));
});
const routeColor = (id: string) => (id && f.route(id)?.color) || '#C9CCD6';
const money = computed(() => moneyOf(f.quote?.q ?? null, f.quote?.map ?? [], d.value.trips.length));
const noRate = computed(() => noRateTrips(f.quote?.q ?? null, f.quote?.map ?? []));
/* §vue6e · charter trips: the boats and the day's deployments are read for each charter trip's route and day */
watch(() => d.value.trips.filter((t) => isCharter(t) && t.routeId && t.date).map((t) => t.routeId + '|' + t.date).join(','), (v) => {
  if (!v) return;
  void f.loadBoats();
  for (const t of d.value.trips) if (isCharter(t) && t.routeId && t.date) void f.loadDeployments(t.routeId, t.date);
}, { immediate: true });
const ownBooking = computed(() => f.editing?.id ?? null);
function picker(t: FormTrip) {
  if (!isCharter(t) || !t.routeId || !t.date) return null;
  const deps = f.depsOf(t.routeId, t.date); if (!deps) return null;
  const sold = (+(f.availOf(t.routeId, t.date)?.booked_pax || 0)) > 0;
  return charterOpts(t, deps, (id) => f.boatOf(id), rt.value, ownBooking.value, sold);
}
const ccap = (t: FormTrip) => (t.date ? charterCap(t, f.availOf(t.routeId, t.date), f.boatOf(t.charterBoatId)) : null);
/** the CHARTER PRICE card (legacy charterBreakdownHtml): RATE | FLEXIBLE; the total is the server's subtotal for the trip */
function chPrice(idx: number, t: FormTrip) {
  if (!isCharter(t) || !t.charterBoatId) return null;
  const q = f.quote?.q ?? null, map = f.quote?.map ?? [];
  const noRateCard = !rt.value?.routes?.find((r) => r.route_id === t.routeId)?.charter?.[String(f.boatOf(t.charterBoatId)?.type || '').toLowerCase()];
  return { manual: t.charterPriceMode === 'manual', noPrice: noCharterPrice(q, map, idx), noRateCard, total: money.value.perTrip[idx] ?? 0, pax: paxAll(t.pax), boat: f.boatOf(t.charterBoatId)?.name || t.charterBoatId };
}
/** legacy's charter confirmation (bookingV2RenderCharterConfirmModal) with the server's figures (POST /v1/quote charter_displaces_seats) */
function disp(idx: number, t: FormTrip) {
  if (!isCharter(t) || !t.charterBoatId || t.charterDisplacementAck) return null;
  const w = displacementOf(f.quote?.q ?? null, f.quote?.map ?? [], idx); if (!w) return null;
  const b = f.boatOf(t.charterBoatId), cap = +(b?.capacity || 0) || 0, after = +(w.available_after || 0) || 0;
  return { boat: b?.name || t.charterBoatId, cap, date: t.date, route: f.route(t.routeId)?.name || t.routeId, sold: +(w.seats_sold || 0) || 0, after, over: +(w.oversold_by || 0) || 0, before: after + cap };
}
const zoneOk = (t: FormTrip, z: string) => zoneOffered(rt.value, t.routeId, z, { manual: manual.value || (company.value && !rt.value) || !!t.ovnLeg, ...(isCharter(t) ? { charterPier: f.route(t.routeId)?.pier ?? null } : {}) });

/* the seats of each trip's day are read once per date */
watch(() => d.value.trips.map((t) => t.date).join('|'), () => { for (const t of d.value.trips) if (t.date) void f.loadAvail(t.date); }, { immediate: true });
function badge(t: FormTrip) {
  if (!t.routeId || !t.date || isCharter(t)) return null;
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
  if (isCharter(t) || manual.value) return '';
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
  if (!t.routeId || !t.date || !d.value.agentId || isCharter(t)) return null;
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
  <div v-if="!open && !d.rateTypeRef" style="font-size:12px;color:var(--ink-soft);font-style:italic;padding:12px 0">Pick an agent first to enable trip selection.</div>
  <div v-else-if="!open" style="font-size:12px;color:var(--ink-soft);font-style:italic;padding:12px 0">Reading the rate type…</div>
  <template v-else>
    <div v-for="(t, idx) in d.trips" :key="idx" class="bkv2-nb-trip bkvue-trip">
      <div class="bkv2-nb-trip-h" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
        <span :style="{ flex: 'none', width: '4px', height: '22px', borderRadius: '2px', background: routeColor(t.routeId) }"></span><span style="font-size:12px;font-weight:700;color:#3E4658;letter-spacing:.06em">TRIP {{ idx + 1 }}</span>
        <div style="display:inline-flex;gap:3px;background:#E4E3DD;border-radius:10px;padding:3px;margin-left:6px" :style="isOvn(t) ? 'pointer-events:none;opacity:.75' : ''" :title="isOvn(t) ? 'Overnight trip · kept as saved · change it in legacy Booking' : undefined">
          <button type="button" class="bkvue-mode-seat" :style="{ padding: '5px 11px', fontSize: '12px', fontWeight: 600, border: 'none', background: !isCharter(t) ? '#16265C' : 'transparent', color: !isCharter(t) ? '#fff' : '#3E4658', borderRadius: '7px', cursor: 'pointer', fontFamily: 'inherit' }" @click="f.setTripMode(idx, 'seat')">Seat</button>
          <button type="button" class="bkvue-mode-charter" :style="{ padding: '5px 11px', fontSize: '12px', fontWeight: 600, border: 'none', background: isCharter(t) ? '#6B289A' : 'transparent', color: isCharter(t) ? '#fff' : '#3E4658', borderRadius: '7px', cursor: 'pointer', fontFamily: 'inherit' }" @click="f.setTripMode(idx, 'charter')">Charter</button>
        </div>
        <span v-if="t.ovnLeg" class="bkvue-ovnleg" style="margin-left:auto;font-size:12px;font-weight:700;color:#5B289A;background:#EDE7FB;border-radius:8px;padding:5px 11px;white-space:nowrap">&#127769; OVN ขากลับ · กันที่นั่ง</span>
        <div v-else style="margin-left:auto;display:inline-flex;background:#E4E3DD;border-radius:10px;padding:3px;gap:3px">
          <button v-for="o in ([['', 'Day Trip', '#16265C', 'ทริปไป-กลับวันเดียว'], ['return', 'OVN', '#5B289A', 'ค้างคืน · เรารับกลับวันอื่น (กันที่นั่ง+จัดรถกลับ)'], ['self', 'OVN o/w', '#9A5B00', 'ค้างคืน · ลูกค้ากลับเอง (one-way)']] as const)" :key="o[0]" type="button" disabled
            :title="o[3] + (o[0] || isOvn(t) ? ' · overnight trips are made in legacy Booking; Vue keeps them as saved' : '')"
            :style="{ padding: '5px 11px', fontSize: '12px', fontWeight: 600, border: 'none', background: (t.ovn || '') === o[0] ? o[2] : 'transparent', color: (t.ovn || '') === o[0] ? '#fff' : '#3E4658', borderRadius: '7px', cursor: 'default', fontFamily: 'inherit', whiteSpace: 'nowrap', opacity: (t.ovn || '') === o[0] ? 1 : 0.5 }">{{ o[1] }}</button>
        </div>
        <button v-if="d.trips.length > 1 && !isOvn(t)" type="button" class="bkvue-trip-remove" style="height:28px;padding:0 10px;background:#fff;border:1px solid #F0BDB7;border-radius:8px;color:#8E2019;font-size:12px;font-weight:600;cursor:pointer;font-family:inherit;margin-left:8px;white-space:nowrap" @click="f.removeTrip(idx)">&times; Remove</button>
      </div>
      <div class="bkv2-nb-row" style="grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:12px">
        <div class="bkv2-nb-field">
          <label class="bkv2-nb-label">Route <em style="font-weight:500;color:#b4b2a9;font-style:normal">· type to search</em></label>
          <div v-if="isOvn(t)" class="bkv2-nb-input" style="display:flex;align-items:center;background:#f3f1ec;color:var(--ink)">{{ f.route(t.routeId)?.name || t.routeId }}</div>
          <RoutePicker v-else :idx="idx" :routes="routes" :value="t.routeId" @pick="(id) => setRoute(idx, id)" />
        </div>
        <div class="bkv2-nb-field">
          <label class="bkv2-nb-label">Date</label>
          <input class="bkv2-nb-input bkvue-trip-date" type="date" :value="t.date" :disabled="isOvn(t)" style="font-family:'DM Mono',monospace" @change="setDate(idx, ($event.target as HTMLInputElement).value)">
          <div v-if="closed(t)" style="margin-top:6px;padding:7px 10px;background:#FBE3E0;color:#8E2019;border-radius:8px;font-size:12px;font-weight:600">⚠ Selected date is in a closed period · pick another date</div>
        </div>
      </div>
      <!-- §vue6e · an overnight outbound as saved (legacy's OVN box, read only here) -->
      <div v-if="t.ovn && !t.ovnLeg" class="bkvue-ovn" :style="{ marginTop: '8px', background: t.ovn === 'return' ? '#F6F2FE' : '#FCF6EC', border: '1px solid ' + (t.ovn === 'return' ? '#E4D7FB' : '#F0E0C4'), borderRadius: '8px', padding: '9px 11px', fontSize: '12px', color: t.ovn === 'return' ? '#5B289A' : '#9A5B00' }">
        <div>{{ t.ovn === 'return' ? '🌙 OVN · ขากลับค้างคืน · กันที่นั่งวันกลับ + จัดรถกลับ · ขึ้นเรือท่าเกาะ' : '🌙 OVN o/w · ค้างคืน · ลูกค้ากลับเอง (one-way) · ไม่กันที่นั่งกลับ ไม่จัดรถ' }}</div>
        <div style="margin-top:6px;display:flex;gap:14px;flex-wrap:wrap;color:#3E4658"><span v-if="t.ovn === 'return'">วันกลับ (OVN): <b style="font-family:'DM Mono',monospace">{{ t.ovnReturnDate ? dmy(t.ovnReturnDate) : '—' }}</b></span><span v-if="t.ovn === 'return' && isCharter(t) && t.ovnOf === 'boatback'"><b>เรือกลับท่าวันเดียวกัน</b></span><span>ค่าค้างคืน (Extra) ฿<b style="font-family:'DM Mono',monospace">{{ (Number(t.ovnCharge) || 0).toLocaleString() }}</b></span></div>
        <div style="margin-top:4px;font-size:11px;color:#8a8a82">Kept as saved · to change the overnight, use legacy Booking</div>
      </div>
      <!-- §vue6e · the charter boat picker (legacy charterPickerHtml) -->
      <div v-if="picker(t)" class="bkv2-nb-row bkvue-charter" style="margin-top:8px">
        <div class="bkv2-nb-field" style="grid-column:1/-1">
          <label class="bkv2-nb-label">Charter boat <em style="font-weight:500;color:#b4b2a9;font-style:normal">· pick from boats assigned in Boat Operation</em></label>
          <div v-if="picker(t)!.none" style="padding:8px 11px;background:#FFF6E5;border:1px dashed #EAD9B0;color:#633806;font-size:11px;border-radius:var(--r-sm)">No boat assigned for this route+date yet · go to Boat Operation to assign first</div>
          <div v-else-if="picker(t)!.allTaken" style="padding:8px 11px;background:#FDE7E7;border:1px solid #F5B7B7;color:#a32d2d;font-size:11px;border-radius:var(--r-sm)">All assigned boats are already chartered by other bookings · assign another boat in Boat Operation first</div>
          <select v-else class="bkv2-nb-input bkvue-charter-boat" :value="t.charterBoatId || ''" @change="f.pickCharterBoat(idx, ($event.target as HTMLSelectElement).value || null)">
            <option value="">&mdash; pick a boat &mdash;</option>
            <option v-for="o in picker(t)!.opts" :key="o.id" :value="o.id" :disabled="o.disabled">{{ o.label }}</option>
          </select>
        </div>
      </div>
      <!-- §vue6e · the charter price (legacy charterBreakdownHtml): the server's subtotal; FLEXIBLE = the agreed price and its note -->
      <div v-if="chPrice(idx, t) && !chPrice(idx, t)!.noPrice" class="bkvue-chprice" style="margin-top:8px;padding:10px 12px;background:#F4E8FB;border:1px solid #D7B5F0;border-radius:12px;font-size:12.5px;color:#6B289A;line-height:1.5">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:2px"><span style="font-weight:700;letter-spacing:.08em;font-size:10.5px">CHARTER PRICE</span>
          <span style="margin-left:auto"><span style="display:inline-flex;background:#fff;border:1px solid #D7B5F0;border-radius:5px;overflow:hidden">
            <button type="button" class="bkvue-chpm-rate" :style="{ border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontSize: '11.5px', fontWeight: 700, padding: '5px 10px', background: !chPrice(idx, t)!.manual ? '#6B289A' : '#fff', color: !chPrice(idx, t)!.manual ? '#fff' : '#6B289A' }" @click="f.setCharterPriceMode(idx, 'rate', null)">RATE</button>
            <button type="button" class="bkvue-chpm-manual" :style="{ border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontSize: '11.5px', fontWeight: 700, padding: '5px 10px', background: chPrice(idx, t)!.manual ? '#6B289A' : '#fff', color: chPrice(idx, t)!.manual ? '#fff' : '#6B289A' }" @click="f.setCharterPriceMode(idx, 'manual', chPrice(idx, t)!.total)">FLEXIBLE</button>
          </span></span></div>
        <template v-if="chPrice(idx, t)!.manual">
          <div style="display:flex;align-items:center;gap:7px;margin-top:6px">
            <span style="font-size:11px;color:#6B289A;font-weight:600">Charter price ฿</span>
            <input type="number" min="0" class="bkvue-chmanual" :value="(Number(t.charterPriceManual) || 0) || ''" placeholder="0" style="width:110px;font-size:13px;font-weight:700;padding:5px 8px;text-align:right;font-family:Manrope,sans-serif;font-variant-numeric:tabular-nums;border:1px solid #D7B5F0;border-radius:5px" @change="f.setCharterManual(idx, Number(($event.target as HTMLInputElement).value))">
            <span v-if="chPrice(idx, t)!.noRateCard" data-chnorate="ok" style="font-size:10px;color:#A05A1A">no rate card for this boat type &middot; agreed price</span>
          </div>
          <input class="bkvue-chnote" :value="t.charterPriceNote || ''" placeholder="Reason / note · e.g. repeat charter discount" style="margin-top:6px;width:100%;box-sizing:border-box;font-size:11px;padding:5px 8px;border:1px solid #D7B5F0;border-radius:5px;color:#6B289A" @input="f.setCharterNote(idx, ($event.target as HTMLInputElement).value)">
        </template>
        <div v-else style="display:flex;justify-content:space-between;gap:6px;border-top:1px solid #D7B5F0;padding-top:3px;margin-top:3px;font-weight:700"><span>Total · {{ chPrice(idx, t)!.pax }} pax</span><span style="font-family:Manrope,sans-serif;font-variant-numeric:tabular-nums">฿{{ chPrice(idx, t)!.total.toLocaleString() }}</span></div>
      </div>
      <div v-else-if="chPrice(idx, t)" data-chnorate="ask" class="bkvue-chnorate" style="margin-top:6px;padding:8px 10px;background:#FDE7E7;color:#a32d2d;font-size:11px;border:1px solid #F5B7B7;border-radius:var(--r-sm);line-height:1.5">
        <b>&#9888; no charter rate for this boat type ({{ chPrice(idx, t)!.boat }})</b> &middot; this trip is priced <b>฿0</b>
        <div style="display:flex;align-items:center;gap:7px;margin-top:6px;flex-wrap:wrap">
          <span style="font-weight:700">Agreed charter price ฿</span>
          <input type="number" min="0" data-chnorate-in="1" class="bkvue-chforce" :value="(Number(t.charterPriceManual) || 0) || ''" placeholder="0" style="width:120px;font-size:13px;font-weight:700;padding:5px 8px;text-align:right;font-family:Manrope,sans-serif;font-variant-numeric:tabular-nums;border:1px solid #E0A0A0;border-radius:5px" @change="f.setCharterManualForce(idx, Number(($event.target as HTMLInputElement).value))">
          <span style="font-size:10px">or pick another boat &middot; or add the rate in Rate Type</span>
        </div>
      </div>
      <!-- §vue6e · legacy's charter confirmation, on the trip: the figures are the server's (charter_displaces_seats) -->
      <div v-if="disp(idx, t)" class="bkvue-chconfirm" style="margin-top:8px;background:#fff;border:1px solid #D7B5F0;border-radius:12px;overflow:hidden">
        <div style="padding:10px 14px;background:#F4E8FB;border-bottom:1px solid #D7B5F0"><div style="font-size:9px;color:#6B289A;font-weight:700;letter-spacing:.08em">CHARTER CONFIRMATION REQUIRED</div><div style="font-size:14px;font-weight:700;color:#1a1a1a;margin-top:2px">Existing seat bookings will be affected</div></div>
        <div style="padding:12px 14px">
          <div style="font-size:12px;color:#5A5A52;line-height:1.6;margin-bottom:10px">You're chartering <strong style="color:#1a1a1a">{{ disp(idx, t)!.boat }}</strong> ({{ disp(idx, t)!.cap }} cap) on <strong style="font-family:Manrope,sans-serif;font-variant-numeric:tabular-nums">{{ disp(idx, t)!.date }}</strong> for <strong style="color:#1a1a1a">{{ disp(idx, t)!.route }}</strong>. This will <strong style="color:#6B289A">reduce seat capacity</strong> for existing bookings on this route+date.</div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:10px">
            <div style="background:#fafafa;border:1px solid var(--border);border-radius:5px;padding:9px 11px"><div style="font-size:8px;color:var(--ink-soft);font-weight:700;letter-spacing:.08em;text-transform:uppercase">Pool before</div><div style="font-family:Manrope,sans-serif;font-size:17px;font-weight:700;color:#1a1a1a;font-variant-numeric:tabular-nums;margin-top:3px">{{ disp(idx, t)!.before }}</div><div style="font-size:10px;color:var(--ink-soft);font-family:Manrope,sans-serif;font-variant-numeric:tabular-nums">{{ disp(idx, t)!.sold }} booked</div></div>
            <div style="background:#F4E8FB;border:1px solid #D7B5F0;border-radius:5px;padding:9px 11px"><div style="font-size:8px;color:#6B289A;font-weight:700;letter-spacing:.08em;text-transform:uppercase">Charter removes</div><div style="font-family:Manrope,sans-serif;font-size:17px;font-weight:700;color:#6B289A;font-variant-numeric:tabular-nums;margin-top:3px">−{{ disp(idx, t)!.cap }}</div><div style="font-size:10px;color:#6B289A">{{ disp(idx, t)!.boat }}</div></div>
            <div :style="{ background: disp(idx, t)!.over ? '#FDE7E7' : '#E1F5EE', border: '1px solid ' + (disp(idx, t)!.over ? '#F5B7B7' : '#B8E5D2'), borderRadius: '5px', padding: '9px 11px' }"><div :style="{ fontSize: '8px', color: disp(idx, t)!.over ? '#a32d2d' : '#0F6E56', fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase' }">Pool after</div><div :style="{ fontFamily: 'Manrope,sans-serif', fontSize: '17px', fontWeight: 700, color: disp(idx, t)!.over ? '#a32d2d' : '#0F6E56', fontVariantNumeric: 'tabular-nums', marginTop: '3px' }">{{ disp(idx, t)!.after }}</div><div :style="{ fontSize: '10px', color: disp(idx, t)!.over ? '#a32d2d' : '#0F6E56' }">{{ disp(idx, t)!.over ? 'OVERSOLD by ' + disp(idx, t)!.over : 'still ok' }}</div></div>
          </div>
          <div v-if="disp(idx, t)!.over" style="background:#FDE7E7;border:1px solid #F5B7B7;border-radius:5px;padding:10px 13px;font-size:11px;color:#a32d2d;line-height:1.5"><strong>⚠ Capacity oversold by {{ disp(idx, t)!.over }} seat{{ disp(idx, t)!.over === 1 ? '' : 's' }}.</strong> After this charter, existing seat bookings ({{ disp(idx, t)!.sold }} pax) exceed remaining pool ({{ disp(idx, t)!.after }} seats). Dispatcher must <strong>move some bookings to another boat</strong> or <strong>add a rental boat</strong> in Boat Operation before this date.</div>
          <div v-else style="background:#E1F5EE;border:1px solid #B8E5D2;border-radius:5px;padding:10px 13px;font-size:11px;color:#0F6E56;line-height:1.5">✓ Remaining pool ({{ disp(idx, t)!.after }} seats) still covers existing bookings ({{ disp(idx, t)!.sold }} pax). Safe to charter.</div>
        </div>
        <div style="padding:10px 14px;background:#fafafa;border-top:1px solid var(--border);display:flex;justify-content:flex-end;gap:8px">
          <button type="button" class="bkvue-chconfirm-no" style="padding:8px 16px;font-size:12px;font-weight:600;background:transparent;border:1px solid rgba(0,0,0,.15);border-radius:5px;cursor:pointer;font-family:inherit;color:#5A5A52" @click="f.cancelCharter(idx)">Cancel</button>
          <button type="button" class="bkvue-chconfirm-yes" style="padding:8px 16px;font-size:12px;font-weight:700;background:#6B289A;border:1px solid #6B289A;border-radius:5px;cursor:pointer;font-family:inherit;color:#fff" @click="f.confirmCharter(idx)">{{ disp(idx, t)!.over ? 'Confirm anyway · Notify dispatcher' : 'Confirm charter' }}</button>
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
      <!-- §vue6e · legacy §bkChCap: the charter against the boat it takes (its seats that day, its licence) -->
      <template v-if="ccap(t)">
        <div v-if="ccap(t)!.overLic" class="bkvue-chcap" style="margin-top:8px;padding:8px 12px;background:#FBE3E0;color:#8E2019;border-radius:10px;font-size:12.5px;font-weight:600">⚠ Over the boat licence · {{ ccap(t)!.pax }} pax · {{ ccap(t)!.name }} is licensed for {{ ccap(t)!.lic }}</div>
        <div v-else-if="ccap(t)!.overCap" class="bkvue-chcap" style="margin-top:8px;padding:8px 12px;background:#FBEBD3;color:#7A4300;border-radius:10px;font-size:12.5px;font-weight:600">⚠ {{ ccap(t)!.pax }} pax on {{ ccap(t)!.name }} · above its {{ ccap(t)!.cap }} seats (licence {{ ccap(t)!.lic }})</div>
        <div v-else class="bkvue-chcap" style="margin-top:8px;padding:8px 12px;background:#F4E8FB;border:1px solid #D7B5F0;color:#6B289A;border-radius:10px;font-size:12.5px;font-weight:600">CHARTER · {{ ccap(t)!.name }} · {{ ccap(t)!.pax }} / {{ ccap(t)!.cap }} seats</div>
      </template>
      <template v-if="badge(t)">
        <div class="bkvue-allot" :style="{ marginTop: '8px', padding: '8px 12px', background: badge(t)!.bg, border: (badge(t)!.dashed ? '1px dashed ' : '1px solid ') + badge(t)!.border, borderRadius: '10px', fontSize: '12.5px', color: badge(t)!.color, fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }">
          <span :style="{ background: badge(t)!.color, color: '#fff', padding: '1px 7px', borderRadius: '5px', fontSize: '10.5px', letterSpacing: '.06em', fontWeight: 700, flexShrink: 0 }">{{ badge(t)!.tag }}</span>
          <span style="flex:1;min-width:0" v-html="badge(t)!.html"></span>
        </div>
        <div v-if="badge(t)!.over" style="margin-top:6px;padding:8px 12px;background:#FBE3E0;color:#8E2019;border-radius:10px;font-size:12.5px;font-weight:600">{{ badge(t)!.over }}</div>
      </template>
      <div v-if="noRate.has(idx) && !isCharter(t) && !manual && t.routeId && t.zone" class="bkvue-norate" style="margin-top:8px;padding:8px 12px;background:#FBE3E0;border:1.5px dashed #C4483C;border-radius:10px;font-size:12.5px;color:#8E2019;font-weight:600;display:flex;align-items:center;gap:8px">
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
              <button v-if="!zoneOk(t, z)" type="button" disabled :title="'No rate for ' + zoneLabel(z) + ' in this agent\'s Rate Type'" style="flex:1;padding:0 8px;font-size:12.5px;font-weight:600;border:none;background:transparent;color:#B4B6BD;border-radius:9px;cursor:not-allowed;font-family:inherit;text-decoration:line-through;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{{ zoneLabel(z) }}</button>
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
