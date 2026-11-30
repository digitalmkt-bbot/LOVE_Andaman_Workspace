<!-- §vue6a · Booking Review (legacy bookingV2RenderReviewPanel): the agent, each trip with the server's subtotal (POST /v1/quote) and its
     seats chip (GET /v1/availability), the guests, the quote total. Add-ons, pickup, special meals, cash on tour and adjustments are 6b. -->
<script setup lang="ts">
import { computed } from 'vue';
import { useBookingForm } from '../stores/useBookingForm';
import { allotOf, dmy, moneyOf, paxAll, paxOf, reviewChip } from './body';

const f = useBookingForm();
const d = computed(() => f.draft!);
const money = computed(() => moneyOf(f.quote?.q ?? null, f.quote?.map ?? [], d.value.trips.length));
const trips = computed(() => d.value.trips.map((t, i) => ({ t, i })).filter((x) => x.t.routeId));
const totPax = computed(() => d.value.trips.reduce((s, t) => s + paxAll(t.pax), 0));
const totAd = computed(() => d.value.trips.reduce((s, t) => s + paxOf(t.pax, 'ad'), 0));
/** legacy q.totalFoc: the FOC heads on the draft (a count; what they are worth is the server's foc_discount) */
const totFoc = computed(() => d.value.trips.reduce((s, t) => s + paxOf(t.pax, 'foc'), 0));
const chip = (routeId: string, date: string, pax: number) => (date ? reviewChip(allotOf(f.availOf(routeId, date), f.route(routeId)?.kind === 'land'), pax) : null);
const fmt = (n: number | null | undefined) => '฿' + (n || 0).toLocaleString();
</script>

<template>
  <div v-if="!d.agentId" style="background:#fafafa;border:1px dashed var(--border);border-radius:var(--r-sm);padding:18px 14px;font-size:11px;color:var(--ink-soft);font-style:italic;text-align:center">Pick an agent to see live booking review</div>
  <div v-else class="rv-card">
    <div class="rv-section">
      <div class="rv-lab">Agent</div>
      <div class="rv-val">{{ f.agent?.name || '—' }}</div>
      <div v-if="d.voucherRef" class="rv-sub">Voucher: {{ d.voucherRef }}</div>
    </div>
    <div v-if="trips.length" class="rv-section">
      <div class="rv-lab">Trips · <span style="font-family:Manrope,sans-serif;font-weight:600;font-variant-numeric:tabular-nums">{{ trips.length }}</span></div>
      <div v-for="(x, n) in trips" :key="x.i" class="bkvue-rv-trip" :style="{ padding: '6px 0 6px 10px', borderLeft: '4px solid ' + (f.route(x.t.routeId)?.color || '#C9CCD6'), borderBottom: '1px solid #f5f3ef', fontSize: '11px', lineHeight: 1.4, marginTop: '4px' }">
        <div style="display:flex;align-items:baseline;justify-content:space-between;gap:6px">
          <div style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600;color:var(--ink)" :title="f.route(x.t.routeId)?.name || x.t.routeId">{{ n + 1 }}. {{ f.route(x.t.routeId)?.name || x.t.routeId }}</div>
          <div><span style="font-family:Manrope,sans-serif;font-weight:700;font-variant-numeric:tabular-nums">{{ fmt(money.perTrip[x.i]) }}</span></div>
        </div>
        <div style="font-family:Manrope,sans-serif;font-variant-numeric:tabular-nums;display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:3px">
          <span style="font-size:11.5px;font-weight:700;color:var(--ink)"><template v-if="x.t.date">{{ dmy(x.t.date) }}</template><span v-else style="color:#a32d2d">no date</span></span>
          <span style="color:var(--ink-soft)">&middot;</span>
          <span style="font-size:11.5px;font-weight:700;color:var(--ink)">{{ paxAll(x.t.pax) }} pax</span>
          <span style="font-size:9px;font-weight:600;color:var(--ink-soft);background:#efece6;padding:1px 6px;border-radius:4px;letter-spacing:.02em">{{ x.t.zone }}</span>
          <span v-if="chip(x.t.routeId, x.t.date, paxAll(x.t.pax))" class="bkvue-rv-chip" :style="chip(x.t.routeId, x.t.date, paxAll(x.t.pax))!.style">{{ chip(x.t.routeId, x.t.date, paxAll(x.t.pax))!.text }}</span>
        </div>
      </div>
    </div>
    <div v-if="totPax > 0" class="rv-section">
      <div class="rv-lab">Guests · <span style="font-family:Manrope,sans-serif;font-weight:600;font-variant-numeric:tabular-nums">{{ totPax }}</span> pax</div>
      <div class="rv-val"><template v-if="d.leadPax">{{ d.leadPax }}</template><span v-else style="color:#a32d2d;font-style:italic">no lead name</span></div>
      <div v-if="d.leadPhone" class="rv-sub">📞 {{ d.leadPhone }}</div>
      <div v-if="totAd > 1" class="rv-sub">+ <span style="font-family:Manrope,sans-serif;font-weight:600;font-variant-numeric:tabular-nums">{{ totAd - 1 }}</span> additional adult{{ totAd > 2 ? 's' : '' }}</div>
    </div>
    <div class="rv-section bkvue-rv-later">
      <div class="rv-lab">Adjustments</div>
      <div style="font-size:11px;color:var(--ink-soft);font-style:italic">Discount / extra charge · coming in 6b</div>
    </div>
    <div v-if="money.discount > 0 || money.extra > 0" style="display:grid;grid-template-columns:1fr auto;gap:3px 10px;font-size:11px;padding:8px 0 0">
      <span style="color:var(--ink-soft)">Subtotal</span><span style="text-align:right;font-family:Manrope,sans-serif;font-variant-numeric:tabular-nums">{{ fmt(money.base) }}</span>
      <template v-if="money.discount > 0"><span style="color:#A32D2D">Discount</span><span style="text-align:right;font-family:Manrope,sans-serif;color:#A32D2D;font-variant-numeric:tabular-nums">&minus;{{ fmt(money.discount) }}</span></template>
      <template v-if="money.extra > 0"><span style="color:#0F7A5A">Extra charge</span><span style="text-align:right;font-family:Manrope,sans-serif;color:#0F7A5A;font-variant-numeric:tabular-nums">+{{ fmt(money.extra) }}</span></template>
    </div>
    <div class="rv-total">
      <span class="rv-total-lab">QUOTE TOTAL</span>
      <span class="rv-total-amt">{{ fmt(money.total) }}</span>
    </div>
    <div v-if="totFoc > 0" style="font-size:12px;color:#5B6170;margin-top:2px;text-align:right">{{ totFoc }} FOC · {{ fmt(money.focDiscount) }} forgone</div>
    <div v-if="f.quoteError" style="font-size:11px;color:#A32D2D;margin-top:6px">Price not answered: {{ f.quoteError }}</div>
  </div>
</template>
