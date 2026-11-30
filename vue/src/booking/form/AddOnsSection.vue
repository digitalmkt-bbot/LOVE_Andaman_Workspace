<!-- §vue6d · Add-ons (legacy bookingV2RenderAddOnsSection as ops/98 §w8 feeds it): the add-ons the server offers this draft (POST /v1/quote
     add_on_offers: the longtail join, locked when a bundle already includes it, the longtail charter, a private van per zone and vehicle the
     route prices), each with the server's price. What is ticked, the join's heads, the boats / vans and the longtail note are the form's.
     A private van puts that route's seats on No-Transfer (store toggleAddOn, legacy bookingV2ToggleAddOn). -->
<script setup lang="ts">
import { computed } from 'vue';
import { useBookingForm } from '../stores/useBookingForm';
import { ltJoinMax } from './body';
import type { AddOnOffer } from './types';

const f = useBookingForm();
const d = computed(() => f.draft!);
const q = computed(() => f.quote?.q ?? null);
const esc = (s: unknown) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const routeName = (id: string | undefined) => (id ? f.route(id)?.name || id : '');
const uniq = (l: string[]) => l.filter((v, i) => l.indexOf(v) === i);
/** ops/98 toOpt: one offer as the card shows it (the sub line is HTML: the server's figures and escaped names only) */
function toOpt(o: AddOnOffer): { type: string; label: string; sub: string; amount: number; locked: boolean } {
  const routes = o.routes ?? [];
  if (o.kind === 'join') {
    const prices = uniq(routes.map((r) => (r.adult || 0) + '/' + (r.child || 0)));
    const first = routes[0] || { adult: 0, child: 0 };
    const sub = o.locked ? 'Locked &middot; bundled in ' + (o.locked_by || []).map((id) => esc(routeName(id))).join(' &middot; ')
      : prices.length === 1 ? '฿' + (first.adult || 0) + '/A · ฿' + (first.child || 0) + '/C' : 'ราคาตามเส้นทาง';
    return { type: o.type, label: o.label, sub, amount: o.amount, locked: !!o.locked };
  }
  if (o.kind === 'charter') {
    const caps = uniq(routes.map((r) => r.price + '/' + (r.capacity || 6)));
    const c0 = routes[0] || { price: 0, capacity: 6 };
    return { type: o.type, label: o.label, sub: caps.length === 1 ? '฿' + c0.price + '/boat · max ' + (c0.capacity || 6) + ' pax' : 'ราคาตามเส้นทาง · per boat', amount: o.amount, locked: false };
  }
  const zone = o.zone === 'PK' ? 'Phuket' : o.zone === 'KL' ? 'Khao Lak' : o.zone;
  return { type: o.type, label: o.label, sub: 'เหมารถรับ ' + esc(zone) + ' · ' + esc(routeName(o.route_id)) + ' · ฿' + o.price + '/คัน · dedicated (ไม่แชร์)', amount: o.amount, locked: false };
}
const opts = computed(() => (q.value?.add_on_offers ?? []).map(toOpt));
const sel = (type: string) => d.value.addOns.find((a) => a.type === type);
const isQty = (type: string) => type === 'longtail-charter' || type.indexOf('transfer-') === 0;
const on = (o: { type: string; locked: boolean }) => !!sel(o.type) && !o.locked;
const qty = (type: string) => sel(type)?.qty || 1;
const amt = (o: { type: string; amount: number; locked: boolean }) => (o.amount || 0) * (isQty(o.type) && on(o) ? qty(o.type) : 1);
const jmax = computed(() => ltJoinMax(d.value, q.value));
const jv = (w: 'ad' | 'chd') => { const a = sel('longtail-join'); const v = w === 'ad' ? a?.jAd : a?.jChd; return v != null ? +v : w === 'ad' ? jmax.value.A : jmax.value.C; };
const BTN = 'width:28px;height:28px;border-radius:8px;border:1.5px solid #C9CCD6;background:#F7F7F5;color:#3E4658;font-size:15px;font-weight:700;cursor:pointer;line-height:1;font-family:inherit;padding:0';
</script>

<template>
  <div v-if="!f.rateType" style="font-size:12px;color:var(--ink-soft);font-style:italic;padding:12px 0">Pick an agent first to see available add-ons.</div>
  <div v-else-if="!opts.length" style="font-size:12px;color:var(--ink-soft);font-style:italic;padding:12px 0">No add-ons available for this rate type · or pick trips first to enable transfer options.</div>
  <div v-else class="bkv2-nb-addons bkvue-addons">
    <label v-for="o in opts" :key="o.type" :class="['bkv2-nb-addon', 'bkvue-addon', { on: !!sel(o.type) }]" :data-type="o.type" :style="o.locked ? 'opacity:.55;cursor:not-allowed;background:#fafafa' : ''">
      <input type="checkbox" :class="'bkvue-addon-cb'" :checked="!!sel(o.type) && !o.locked" :disabled="o.locked" @change="!o.locked && f.toggleAddOn(o.type)">
      <div style="flex:1;min-width:0">
        <div style="font-weight:600;font-size:13.5px;color:var(--ink)">{{ o.label }} <span v-if="o.locked" style="background:#0F6E56;color:#fff;font-size:8px;padding:1px 5px;border-radius:3px;font-weight:700;letter-spacing:.06em;margin-left:4px;vertical-align:middle">LOCKED</span></div>
        <div style="font-size:10px;color:var(--ink-soft);margin-top:1px;font-family:'DM Mono',monospace" v-html="o.sub"></div>
        <div v-if="isQty(o.type) && on(o)" style="display:inline-flex;align-items:center;gap:8px;margin-top:8px;background:#fff;border:1px solid #D5D7DE;border-radius:10px;padding:5px 9px" @click.prevent.stop>
          <span style="font-size:12px;font-weight:600;color:var(--bk-navy)">จำนวน{{ o.type === 'longtail-charter' ? 'ลำ' : 'คัน' }}</span>
          <button type="button" class="bkvue-addon-qdn" :style="BTN" @click.prevent.stop="f.setAddOnQty(o.type, qty(o.type) - 1)">&minus;</button>
          <span class="bkvue-addon-q" style="font-family:'DM Mono',monospace;font-size:14.5px;font-weight:500;min-width:20px;text-align:center;font-variant-numeric:tabular-nums">{{ qty(o.type) }}</span>
          <button type="button" class="bkvue-addon-qup" :style="BTN" @click.prevent.stop="f.setAddOnQty(o.type, qty(o.type) + 1)">+</button>
          <span style="font-size:10px;color:var(--ink-soft)">{{ o.type === 'longtail-charter' ? 'ลำ' : 'คัน' }}</span>
        </div>
        <div v-if="on(o) && o.type === 'longtail-join'" style="display:inline-flex;align-items:center;gap:12px;flex-wrap:wrap;margin-top:8px;background:#fff;border:1px solid #D5D7DE;border-radius:10px;padding:5px 9px" @click.prevent.stop>
          <template v-for="w in (['ad', 'chd'] as const)" :key="w">
            <span v-if="w === 'ad' || jmax.C > 0" style="display:inline-flex;align-items:center;gap:5px"><span style="font-size:10px;font-weight:600;color:var(--bk-navy)">{{ w === 'ad' ? 'ผู้ใหญ่' : 'เด็ก' }}</span>
              <button type="button" :class="'bkvue-join-dn-' + w" :style="BTN" @click.prevent.stop="f.setAddOnJoin(w, jv(w) - 1)">&minus;</button>
              <span :class="'bkvue-join-' + w" style="font-family:'DM Mono',monospace;font-size:14.5px;font-weight:500;min-width:20px;text-align:center;font-variant-numeric:tabular-nums">{{ jv(w) }}</span>
              <button type="button" :class="'bkvue-join-up-' + w" :style="BTN" @click.prevent.stop="f.setAddOnJoin(w, jv(w) + 1)">+</button>
              <span style="font-size:9.5px;color:var(--ink-soft)">/{{ w === 'ad' ? jmax.A : jmax.C }}</span></span>
          </template>
          <span style="font-size:9.5px;color:var(--ink-soft)">ลงหางยาวกี่คน · ตั้งต้นเท่าที่จอง</span>
        </div>
        <div v-if="on(o) && (o.type === 'longtail-join' || o.type === 'longtail-charter')" style="margin-top:7px" @click.prevent.stop>
          <input type="text" class="bkvue-addon-note" :value="sel(o.type)?.note || ''" placeholder="หมายเหตุหางยาว · เช่น จุดลงเรือ / เวลานัด / ผู้ติดต่อ" style="width:100%;box-sizing:border-box;height:36px;border:1.5px solid #C9CCD6;border-radius:9px;padding:0 10px;font-size:12.5px;font-family:inherit;background:#fff;color:var(--ink)" @input="f.setAddOnNote(o.type, ($event.target as HTMLInputElement).value)">
        </div>
      </div>
      <div class="bkvue-addon-amt" :style="{ fontFamily: `'DM Mono',monospace`, fontWeight: 500, color: o.locked ? '#A9ADB8' : on(o) ? '#0F1B3D' : '#8A8F9C', fontSize: '14px', fontVariantNumeric: 'tabular-nums' }">{{ o.locked ? '—' : '฿' + amt(o).toLocaleString() }}</div>
    </label>
  </div>
</template>
