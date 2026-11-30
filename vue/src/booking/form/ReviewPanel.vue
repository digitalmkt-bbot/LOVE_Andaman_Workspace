<!-- §vue6a · Booking Review (legacy bookingV2RenderReviewPanel): the agent, each trip with the server's subtotal (POST /v1/quote) and its
     seats chip (GET /v1/availability), the guests, the quote total. §vue6b: the pickup, special meals, cash on tour and the discount /
     extra-charge lines (the money is the server's quote; a % line shows its share of the server's base). §vue6d: the split pickups and the
     add-on lines (legacy's label, the quote's add_ons[] money). §vue6e: a charter's CHARTER · boat chip and its cap chip (the boat's seats
     and licence that day); a manual price strikes the trips' rate figures (the server's total is the typed one) -->
<script setup lang="ts">
import { computed } from 'vue';
import { useBookingForm } from '../stores/useBookingForm';
import { addOnInfo, adjustmentAmount, allotOf, charterCap, dmy, isCharter, moneyOf, paxAll, paxOf, reviewChip } from './body';
import type { FormTrip } from './types';
import type { Adjustment } from './types';

const f = useBookingForm();
const d = computed(() => f.draft!);
const money = computed(() => moneyOf(f.quote?.q ?? null, f.quote?.map ?? [], d.value.trips.length));
const trips = computed(() => d.value.trips.map((t, i) => ({ t, i })).filter((x) => x.t.routeId));
const totPax = computed(() => d.value.trips.reduce((s, t) => s + paxAll(t.pax), 0));
const totAd = computed(() => d.value.trips.reduce((s, t) => s + paxOf(t.pax, 'ad'), 0));
/** legacy q.totalFoc: the FOC heads on the draft (a count; what they are worth is the server's foc_discount) */
const totFoc = computed(() => d.value.trips.reduce((s, t) => s + paxOf(t.pax, 'foc'), 0));
const chip = (routeId: string, date: string, pax: number) => (date ? reviewChip(allotOf(f.availOf(routeId, date), f.route(routeId)?.kind === 'land'), pax) : null);
/** §vue6e · a charter trip's chips (legacy modeChip and §bkChCap allotChip) */
function chChips(t: FormTrip) {
  const cc = t.date ? charterCap(t, f.availOf(t.routeId, t.date), f.boatOf(t.charterBoatId)) : null;
  const boat = t.charterBoatId ? f.boatOf(t.charterBoatId)?.name || '' : '';
  const tp = paxAll(t.pax);
  const cap = !cc ? null : (cc.overLic || cc.overCap)
    ? { text: 'OVER ' + tp + '/' + (cc.overLic ? cc.lic : cc.cap), title: cc.name + ' · ' + cc.cap + ' seats · licence ' + cc.lic, style: 'background:#FDE7E7;color:#a32d2d;font-size:9px;padding:1px 5px;border-radius:3px;font-weight:700' }
    : { text: tp + '/' + cc.cap + ' seats', title: cc.name + ' · licence ' + cc.lic, style: 'background:#E1F5EE;color:#0F6E56;font-size:9px;padding:1px 5px;border-radius:3px;font-weight:600' };
  return { mode: 'CHARTER' + (boat ? ' · ' + boat : ''), cap };
}
const manual = computed(() => d.value.priceMode === 'manual');
const fmt = (n: number | null | undefined) => '฿' + (n || 0).toLocaleString();
const area = computed(() => f.areaOf(d.value.pickupAreaId));
const dropArea = computed(() => (d.value.dropoffSame ? null : f.areaOf(d.value.dropoffAreaId)));
const m = computed(() => d.value.specialMeals);
/** legacy bookingV2AllergyText: the chips "name ×n", then the kitchen note */
const allergyText = computed(() => [...m.value.allergyList.filter((a) => a && a.name).map((a) => a.name + (+a.qty > 1 ? ' ×' + Math.floor(+a.qty) : '')), (m.value.allergies || '').trim()].filter(Boolean).join(' · '));
const special = computed(() => (m.value.veg || 0) + (m.value.vegan || 0) + (m.value.halal || 0) > 0 || !!allergyText.value || d.value.largeLuggage > 0);
function addAdj(kind: 'discount' | 'extra') { d.value.adjustments.push({ kind, mode: 'amount', value: 0, label: kind === 'discount' ? 'Discount' : 'Extra charge', note: '' }); }
function setAdj<K extends keyof Adjustment>(a: Adjustment, k: K, v: Adjustment[K]) { a[k] = v; if (k === 'value' || k === 'mode') f.askQuote(); }
function rmAdj(i: number) { d.value.adjustments.splice(i, 1); f.askQuote(); }
/* §vue6d · the split pickups with a name or a place (legacy's 🚌 รับหลายจุด lines) */
const alts = computed(() => {
  const list = d.value.altPickups;
  if (!list.some((a) => (a.who || '').trim() || (a.place || '').trim())) return [];
  return list.filter((a) => (a.who || '').trim() || (a.place || '').trim() || a.areaId).map((a) => {
    const ar = a.areaId ? f.areaOf(a.areaId) : null;
    const z = a.zone || (ar ? ar.zone : '');
    return { q: Math.max(1, parseInt(String(a.qty)) || 1), who: (a.who || '').trim() || '—', zl: z === 'PK' ? 'PK' : z === 'KL' ? 'KL' : z === 'NoTransfer' ? 'NT' : '', loc: (a.place || '').trim() || (ar ? ar.name : '') || '—' };
  });
});
/* §vue6d · each add-on: legacy's label, the server's money (POST /v1/quote add_ons[]) */
const addOnLines = computed(() => d.value.addOns.map((a) => {
  const info = addOnInfo(d.value, a, f.quote?.q ?? null);
  const n = a.qty || 1;
  return { label: info.label || a.type, ql: a.type === 'longtail-charter' && n > 1 ? n : 0, note: (a.note || '').trim(), amt: info.total * n };
}));
const NUM = 'font-family:Manrope,sans-serif;font-weight:600;font-variant-numeric:tabular-nums';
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
          <div :style="manual ? 'text-decoration:line-through;opacity:.5' : ''" :title="manual ? 'Rate-type reference — Manual total used' : undefined"><span style="font-family:Manrope,sans-serif;font-weight:700;font-variant-numeric:tabular-nums">{{ fmt(money.perTrip[x.i]) }}</span></div>
        </div>
        <div style="font-family:Manrope,sans-serif;font-variant-numeric:tabular-nums;display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:3px">
          <span style="font-size:11.5px;font-weight:700;color:var(--ink)"><template v-if="x.t.date">{{ dmy(x.t.date) }}</template><span v-else style="color:#a32d2d">no date</span></span>
          <span style="color:var(--ink-soft)">&middot;</span>
          <span style="font-size:11.5px;font-weight:700;color:var(--ink)">{{ paxAll(x.t.pax) }} pax</span>
          <span style="font-size:9px;font-weight:600;color:var(--ink-soft);background:#efece6;padding:1px 6px;border-radius:4px;letter-spacing:.02em">{{ x.t.zone }}</span>
          <template v-if="isCharter(x.t)">
            <span class="bkvue-rv-mode" style="background:#F4E8FB;color:#6B289A;font-size:9px;padding:1px 5px;border-radius:3px;font-weight:700;letter-spacing:.04em">{{ chChips(x.t).mode }}</span>
            <span v-if="chChips(x.t).cap" class="bkvue-rv-chip" :style="chChips(x.t).cap!.style" :title="chChips(x.t).cap!.title">{{ chChips(x.t).cap!.text }}</span>
          </template>
          <span v-else-if="chip(x.t.routeId, x.t.date, paxAll(x.t.pax))" class="bkvue-rv-chip" :style="chip(x.t.routeId, x.t.date, paxAll(x.t.pax))!.style">{{ chip(x.t.routeId, x.t.date, paxAll(x.t.pax))!.text }}</span>
        </div>
      </div>
    </div>
    <div v-if="totPax > 0" class="rv-section">
      <div class="rv-lab">Guests · <span style="font-family:Manrope,sans-serif;font-weight:600;font-variant-numeric:tabular-nums">{{ totPax }}</span> pax</div>
      <div class="rv-val"><template v-if="d.leadPax">{{ d.leadPax }}</template><span v-else style="color:#a32d2d;font-style:italic">no lead name</span></div>
      <div v-if="d.leadPhone" class="rv-sub">📞 {{ d.leadPhone }}</div>
      <div v-if="totAd > 1" class="rv-sub">+ <span style="font-family:Manrope,sans-serif;font-weight:600;font-variant-numeric:tabular-nums">{{ totAd - 1 }}</span> additional adult{{ totAd > 2 ? 's' : '' }}</div>
    </div>
    <div v-if="area" class="rv-section bkvue-rv-pickup">
      <div class="rv-lab">Pickup</div>
      <template v-if="d.pickupSelf">
        <div class="rv-val" style="font-size:13.5px;line-height:1.3;color:#5B289A">&#128694; ลูกค้ามาเองที่ท่าเรือ</div>
        <div class="rv-sub" style="text-transform:none">ขาไปไม่มีรถไปรับ</div>
        <div v-if="d.dropoffSame && d.hotelName.trim()" class="rv-sub" style="text-transform:none">&#8617; ส่งกลับ: <b>{{ d.hotelName }}</b> · {{ area.name }}<template v-if="d.roomNumber"> · Room {{ d.roomNumber }}</template></div>
      </template>
      <template v-else-if="d.hotelName">
        <div class="rv-val" style="font-size:13.5px;line-height:1.3">{{ d.hotelName }}</div>
        <div class="rv-sub" style="text-transform:none">{{ area.name }}<template v-if="d.roomNumber"> · Room {{ d.roomNumber }}</template></div>
      </template>
      <template v-else>
        <div class="rv-val" style="font-size:13.5px;line-height:1.3">{{ area.name }}</div>
        <div v-if="d.roomNumber" class="rv-sub">Room {{ d.roomNumber }}</div>
      </template>
      <div v-if="dropArea" class="rv-sub">↪ Drop: {{ dropArea.name }}</div>
    </div>
    <div v-if="alts.length" class="rv-section bkvue-rv-alt">
      <div class="rv-lab">🚌 รับหลายจุด</div>
      <div v-for="(a, i) in alts" :key="i" class="rv-sub" style="text-transform:none;color:#5B289A"><b>{{ a.q }} คน</b> · {{ a.who }}<template v-if="a.zl">{{ ' ' }}<span style="font-size:8px;font-weight:700;background:#EDE7FB;padding:0 4px;border-radius:3px">{{ a.zl }}</span></template> · {{ a.loc }}</div>
    </div>
    <div v-if="d.addOns.length" class="rv-section bkvue-rv-addons">
      <div class="rv-lab">Add-ons (<span :style="NUM">{{ d.addOns.length }}</span>)</div>
      <div v-for="(a, i) in addOnLines" :key="i" style="display:flex;justify-content:space-between;gap:6px;font-size:11px;color:var(--ink-soft);margin-top:2px">
        <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1">{{ a.label }}<template v-if="a.ql">{{ ' ' }}<span style="color:var(--bk-navy);font-weight:700">× {{ a.ql }} ลำ</span></template><template v-if="a.note">{{ ' ' }}<span style="color:#9A5B00" :title="a.note">&#128221; {{ a.note }}</span></template></span>
        <span><span style="font-family:Manrope,sans-serif;font-weight:700;font-variant-numeric:tabular-nums">{{ fmt(a.amt) }}</span></span>
      </div>
    </div>
    <div v-if="special" class="rv-section">
      <div class="rv-lab">Special</div>
      <div v-if="m.veg" style="font-size:11px;color:var(--ink-soft);margin-top:2px">🥬 <span :style="NUM">{{ m.veg }}</span> vegetarian</div>
      <div v-if="m.vegan" style="font-size:11px;color:var(--ink-soft);margin-top:2px">🌱 <span :style="NUM">{{ m.vegan }}</span> vegan</div>
      <div v-if="m.halal" style="font-size:11px;color:var(--ink-soft);margin-top:2px">🕌 <span :style="NUM">{{ m.halal }}</span> halal</div>
      <div v-if="allergyText" style="font-size:10px;color:var(--ink-soft);margin-top:2px;font-style:italic;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" :title="allergyText">⚠ {{ allergyText }}</div>
      <div v-if="d.largeLuggage" style="font-size:11px;color:var(--ink-soft);margin-top:2px">🧳 <span :style="NUM">{{ d.largeLuggage }}</span> large bag{{ d.largeLuggage === 1 ? '' : 's' }}</div>
    </div>
    <div v-if="d.cashOnTour" class="rv-section">
      <div class="rv-lab">Cash on tour</div>
      <div style="font-size:14px;color:#0F1B3D;font-weight:500;font-family:'DM Mono',monospace;font-variant-numeric:tabular-nums">{{ d.cashOnTour.currency || 'THB' }} {{ (d.cashOnTour.amount || 0).toLocaleString() }}</div>
      <div class="rv-sub">{{ d.cashOnTour.handling === 'deduct' ? 'Deduct from invoice' : 'Keep separate' }}</div>
      <div v-if="(d.cashOnTour.note || '').trim()" style="font-size:12px;color:#5B6170;margin-top:2px;line-height:1.35">📝 {{ d.cashOnTour.note }}</div>
    </div>
    <div class="rv-section bkvue-rv-adj">
      <div class="rv-lab">Adjustments</div>
      <div v-for="(a, i) in d.adjustments" :key="i" :class="'bkvue-adj bkvue-adj-' + i" style="background:#fff;border:1px solid var(--border);border-radius:6px;padding:6px 8px;margin-top:6px;display:flex;align-items:center;gap:5px;flex-wrap:wrap">
        <span :style="{ fontSize: '8px', fontWeight: 700, letterSpacing: '.05em', textTransform: 'uppercase', color: a.kind === 'discount' ? '#A32D2D' : '#0F7A5A', background: a.kind === 'discount' ? '#FDECEA' : '#E1F5EE', padding: '2px 5px', borderRadius: '4px' }">{{ a.kind === 'discount' ? 'Disc' : 'Extra' }}</span>
        <input :value="a.label" placeholder="Label" style="flex:1;min-width:70px;font-size:11px;padding:3px 6px" @input="setAdj(a, 'label', ($event.target as HTMLInputElement).value)">
        <span v-if="a.kind === 'discount'" style="display:inline-flex;border:1px solid var(--border);border-radius:5px;overflow:hidden">
          <button v-for="md in (['amount', 'percent'] as const)" :key="md" type="button" :class="'bkvue-adj-mode-' + md" :style="{ border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontSize: '11px', padding: '3px 7px', background: (a.mode === 'percent') === (md === 'percent') ? 'var(--bk-navy)' : '#fff', color: (a.mode === 'percent') === (md === 'percent') ? '#fff' : 'var(--ink-soft)' }" @click="setAdj(a, 'mode', md)">{{ md === 'percent' ? '%' : '฿' }}</button>
        </span>
        <input type="number" min="0" class="bkvue-adj-value" :value="a.value || ''" placeholder="0" style="width:64px;font-size:12px;padding:3px 6px;text-align:right;font-family:Manrope,sans-serif;font-variant-numeric:tabular-nums" @change="setAdj(a, 'value', Number(($event.target as HTMLInputElement).value) || 0)">
        <span :style="{ minWidth: '62px', textAlign: 'right', fontFamily: 'Manrope,sans-serif', fontWeight: 700, fontVariantNumeric: 'tabular-nums', color: a.kind === 'discount' ? '#A32D2D' : '#0F7A5A' }">{{ a.kind === 'discount' ? '−' : '+' }}฿{{ adjustmentAmount(a, money.base).toLocaleString() }}</span>
        <button type="button" title="Remove" style="border:none;background:transparent;cursor:pointer;color:var(--ink-soft);font-size:15px;line-height:1" @click="rmAdj(i)">&times;</button>
        <input :value="a.note" placeholder="Note (optional)" style="flex:1 1 100%;font-size:11px;padding:3px 6px;color:var(--ink-soft)" @input="setAdj(a, 'note', ($event.target as HTMLInputElement).value)">
      </div>
      <div style="display:flex;gap:7px;margin-top:7px">
        <button type="button" class="bkvue-adj-disc" style="font-size:12px;font-weight:600;color:#0F1B3D;background:#fff;border:1px solid #CFCFC8;border-radius:8px;height:30px;padding:0 10px;cursor:pointer;font-family:inherit" @click="addAdj('discount')">+ Discount</button>
        <button type="button" class="bkvue-adj-extra" style="font-size:12px;font-weight:600;color:#0F1B3D;background:#fff;border:1px solid #CFCFC8;border-radius:8px;height:30px;padding:0 10px;cursor:pointer;font-family:inherit" @click="addAdj('extra')">+ Extra charge</button>
      </div>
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
