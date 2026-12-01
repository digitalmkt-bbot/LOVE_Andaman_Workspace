<!-- §vue7a · one trip's table on By trip · date (legacy bookingV2RenderTab2 `trips`, Classic view, read mode): the programme band,
     the waiting-for-approval rows, the zone bands with legacy's van-group headers, the booking rows, then the rescheduled-away
     and the cancelled bookings. Markup, classes and inline styles are legacy's (bkv2-t2-style). A write control is shown and
     opens legacy By trip on this day (`legacy`), until 7b–7d; a row click opens the Vue booking detail. -->
<script setup lang="ts">
import { ref } from 'vue';
import type { BodyItem, RowVM, TripVM } from './bytrip';
import { fmtTHB } from './bytrip';
import { t as tr, tp } from '../../core/i18n';

const props = defineProps<{ trip: TripVM; date: string }>();
const emit = defineEmits<{ (e: 'open', key: string): void; (e: 'legacy', what: string): void; (e: 'tab', tab: string): void }>();
const COLN = 18;
const cxlOpen = ref(false);
const openPax = ref<Record<string, boolean>>({});
const rowOf = (x: BodyItem): RowVM | null => (x.kind === 'row' ? x.row : null);
/** legacy pnwhy · the B2C hold keeps its 'B2C · ' prefix untranslated, as legacy */
const whyText = (w: { th: string; n?: number; amt?: number }): string => w.n != null ? tp(w.th, w.n)
  : w.amt != null ? tr('ส่วนลด') + ' ฿' + w.amt.toLocaleString('en-US') + ' · ' + tr('รอเซลล์ยืนยัน')
  : w.th.startsWith('B2C · ') ? 'B2C · ' + tr('ระบบพักไว้') : tr(w.th);
</script>

<template>
  <div class="t2-trip t2-trip-variant" :class="{ 't2-trip-wx': trip.wx, 't2-trip-closed': trip.notRun }" :style="{ '--fam': trip.color }" :data-rid="trip.rid">
    <div v-if="trip.notRun" class="t2-notrun"><span class="t2-notrun-ic">&#9888;</span><div style="flex:1;min-width:0"><div class="t2-notrun-t"><span class="t2-notrun-nm" data-notrun-nm="1">{{ trip.name }}</span><span class="t2-notrun-tag">{{ tr('ไม่ออกวันนี้') }}</span></div></div></div>
    <div class="t2-tripcard"></div>
    <div class="t2-listcard">
      <div v-if="trip.empty" class="t2-nobk t2-dep" :data-dep="trip.rid" :style="{ '--c': trip.color }">
        <span class="t2-depnm">{{ trip.name }}</span>
        <span class="t2-depmt">{{ trip.dep }}{{ trip.pier ? ' · ' + trip.pier : '' }}</span>
        <span v-for="b in trip.empty.boats" :key="b.name" class="t2-depb">{{ b.name }}<template v-if="b.cap"> <b>0/{{ b.cap }}</b></template></span>
        <span class="t2-depno">{{ trip.empty.boats.length ? 'วางเรือไว้แล้ว · ' : '' }}ยังไม่มี booking</span>
      </div>
      <div v-else class="t2-tblscroll">
        <table class="t2-mtbl t2-fixed">
          <colgroup>
            <col style="width:104px"><col style="width:196px"><col style="width:210px">
            <col style="width:40px"><col style="width:46px"><col style="width:42px"><col style="width:46px">
            <col style="width:104px">
            <col style="width:172px"><col style="width:50px"><col style="width:96px"><col style="width:148px">
            <col style="width:74px"><col style="width:128px"><col style="width:86px"><col style="width:94px"><col style="width:48px">
            <col style="width:96px">
          </colgroup>
          <thead><tr>
            <th class="t2-vc">Voucher</th><th class="t2-ag" style="user-select:none">Agency</th><th class="t2-cu">Customer (lead)</th>
            <th class="t2-c">AD</th><th class="t2-c">CHD</th><th class="t2-c">INF</th><th class="t2-c">FOC</th>
            <th>Time</th><th class="t2-pk">Pickup</th><th class="t2-c">Room</th><th class="t2-zn" style="user-select:none">Zone</th><th>Send back</th><th>Add-on</th><th>Special request</th><th>Pay</th><th class="t2-r">Total</th><th class="t2-c"></th>
            <th class="t2-c">&#128676; Boat</th>
          </tr></thead>
          <tbody>
            <tr class="t2-pband" :class="{ off: trip.notRun }" :style="{ '--pc': trip.notRun ? '#A32D2D' : trip.color }">
              <td colspan="3" class="pl"><div class="pw"><span class="pd"></span><span class="pn" :title="trip.name">{{ trip.name }}</span><span class="pt">{{ trip.dep }}{{ trip.pier ? ' · ' + trip.pier : '' }}</span></div></td>
              <td class="pp" :class="{ z: !trip.band.ad }" data-px="ad">{{ trip.band.ad }}</td>
              <td class="pp" :class="{ z: !trip.band.chd }" data-px="chd">{{ trip.band.chd }}</td>
              <td class="pp" :class="{ z: !trip.band.inf }" data-px="inf">{{ trip.band.inf }}</td>
              <td class="pp" :class="{ z: !trip.band.foc }" data-px="foc">{{ trip.band.foc }}</td>
              <td :colspan="COLN - 7" class="pr"><div class="pw">
                <span v-if="trip.notRun" class="poff" data-pboff="1">&#8856; {{ tr('ไม่ออกวันนี้') }}</span>
                <span class="ps" :title="tr('ที่นั่งที่ใช้ไป / ความจุเรือที่เปิดขาย')"><b>{{ trip.band.booked }}</b><span v-if="trip.band.locked > 0" class="pslk" :data-lk="trip.band.locked"><i>+</i>&#128274;<u>{{ trip.band.locked }}</u></span>/{{ trip.band.cap }}<em :class="trip.notRun ? 'off' : trip.band.cls">{{ trip.notRun ? 'closed' : (trip.band.free <= 0 ? 'full' : trip.band.free + ' free') }}</em></span>
                <span v-if="trip.band.seatPax !== trip.band.booked" class="pb ptot">{{ tr('รวม') }} {{ trip.band.seatPax }} pax</span>
                <span v-if="trip.band.nBoats" class="pb">{{ trip.band.nBoats }} boat{{ trip.band.nBoats === 1 ? '' : 's' }}</span>
                <span v-if="trip.band.cap > 0 && trip.band.booked + trip.band.locked - trip.band.cap > 0" class="pover">&#9888; {{ tp('ล็อกเกิน {0} ที่', trip.band.booked + trip.band.locked - trip.band.cap) }}</span>
              </div></td>
            </tr>
            <template v-if="trip.pend.rows.length">
              <tr class="t2-pnband"><td :colspan="COLN"><div class="zw"><span class="zkind">&#9203; {{ tr('รออนุมัติ') }}</span><span class="zsub"><b>{{ trip.pend.rows.length }}</b> booking &middot; <b>{{ trip.pend.pax }}</b> pax &middot; {{ tr('ยังไม่นับในยอดของทริป') }} &middot; {{ tr('ยังไม่เข้าใบงานรถ/เรือ') }}</span></div></td></tr>
              <tr v-for="p in trip.pend.rows" :key="'p' + p.key" class="t2-row t2-pnrow" :data-rid="trip.rid" style="cursor:pointer" @click="emit('open', p.bkKey)">
                <td class="t2-vc"><span class="pnvc">{{ p.voucher }}</span></td>
                <td><span class="pnag">{{ p.agent }}</span></td>
                <td class="t2-cu"><span class="pncu">{{ p.lead }}</span><span class="pnwhy" :title="whyText(p.why)">{{ whyText(p.why) }}</span></td>
                <td v-for="k in (['ad', 'chd', 'inf', 'foc'] as const)" :key="k" class="t2-c t2-mono"><template v-if="p.pax[k]">{{ p.pax[k] }}</template><span v-else class="t2-dim">0</span></td>
                <td class="t2-mono"><template v-if="p.time">{{ p.time }}</template><span v-else class="t2-dim">&mdash;</span></td>
                <td class="t2-pk"><span v-if="p.pickup" class="pnclip" :title="p.pickup">{{ p.pickup }}</span><span v-else class="t2-dim">&mdash;</span></td>
                <td class="t2-c"><span class="t2-dim">&mdash;</span></td>
                <td><span v-if="p.zone" class="t2-zonetag" :title="p.zone">{{ p.zone }}</span><span v-else class="t2-dim">&mdash;</span></td>
                <td><span class="t2-dim">&mdash;</span></td>
                <td class="t2-req"><span class="t2-dim">&mdash;</span></td>
                <td class="t2-req"><span class="t2-dim">&mdash;</span></td>
                <td></td><td></td><td></td><td></td>
              </tr>
            </template>
            <template v-for="(x, i) in trip.body" :key="i">
              <tr v-if="x.kind === 'zband' && x.charter" class="t2-zband t2-zband-ch"><td :colspan="COLN"><div class="zw">
                <span class="zkind">{{ tr('เหมาลำ') }}</span><span class="znm">&#128676; CHARTER</span>
                <span class="zsub">{{ x.bookings }} booking &middot; {{ x.pax }} pax<template v-if="x.cbd">{{ ' ' }}<span class="zpx">({{ x.cbd }})</span></template> &middot; {{ tr('ทั้งลำ') }}</span>
                <span v-if="x.boats.length" class="zboats"><span v-for="(b, j) in x.boats" :key="j" class="zb"><b>&#128676; {{ b.name }}</b><s>{{ b.text }}</s></span></span>
              </div></td></tr>
              <tr v-else-if="x.kind === 'zband'" class="t2-zband"><td :colspan="COLN" :style="{ '--zc': x.color }"><div class="zw">
                <span class="zkind">{{ tr('โซน') }}</span><span class="znm">{{ x.label }}</span><span class="zsub">{{ x.bookings }} booking &middot; {{ x.pax }} pax</span>
              </div></td></tr>
              <tr v-else-if="x.kind === 'grp'" :data-grp="x.g"><td :colspan="COLN" style="padding:7px 12px" :style="{ background: x.color + '14' }">
                <div style="display:flex;align-items:center;gap:11px;flex-wrap:wrap">
                  <span v-if="x.retName" style="font-size:10px;font-weight:700;color:#0F6E56;letter-spacing:.02em">รับ</span>
                  <span v-if="x.vanName" style="display:inline-flex;align-items:center;gap:7px;color:#fff;border-radius:999px;padding:4px 13px 4px 5px;font-size:12px;font-weight:700;white-space:nowrap" :style="{ background: x.color }"><span style="width:19px;height:19px;border-radius:50%;background:rgba(255,255,255,.28);display:flex;align-items:center;justify-content:center;font-size:10px;font-family:'DM Mono',monospace">{{ x.g }}</span>{{ x.vanName }}</span>
                  <span v-else style="display:inline-flex;align-items:center;gap:7px;background:#fff;color:#9a8f88;border:1px dashed #cfc8c0;border-radius:999px;padding:4px 13px 4px 5px;font-size:12px;font-weight:700;white-space:nowrap"><span style="width:19px;height:19px;border-radius:50%;background:#EEEDE8;color:#7a7870;display:flex;align-items:center;justify-content:center;font-size:10px;font-family:'DM Mono',monospace">{{ x.g }}</span>ยังไม่เลือกรถ</span>
                  <span v-if="x.retName" style="display:inline-flex;align-items:center;gap:6px;background:#FBF0E0;color:#9A5B00;border-radius:999px;padding:4px 12px;font-size:12px;font-weight:700;white-space:nowrap">↩ กลับ {{ x.retName }}</span>
                  <span v-if="x.plate || x.driver || x.phone" style="display:inline-flex;align-items:center;gap:13px;flex-wrap:wrap">
                    <span v-if="x.plate" style="display:inline-flex;align-items:center;gap:4px"><span style="font-size:9px;color:#a3a39b;text-transform:uppercase;letter-spacing:.03em">ทะเบียน</span><b style="font-weight:700;color:#3a3a36;font-family:'DM Mono',monospace">{{ x.plate }}</b></span>
                    <span v-if="x.driver" style="display:inline-flex;align-items:center;gap:4px"><span style="font-size:9px;color:#a3a39b;text-transform:uppercase;letter-spacing:.03em">คนขับ</span><b style="font-weight:700;color:#3a3a36">{{ x.driver }}</b></span>
                    <a v-if="x.phone" :href="'tel:' + x.phone" style="display:inline-flex;align-items:center;gap:4px;text-decoration:none;color:#185FA5" @click.stop><span style="font-size:11px">&#128222;</span><b style="font-weight:700;font-family:'DM Mono',monospace">{{ x.phone }}</b></a>
                  </span>
                  <span style="margin-left:auto;font-size:11px;color:#8a8a82;font-family:'DM Mono',monospace;white-space:nowrap">{{ x.count }}</span>
                  <button type="button" class="t2-addbtn" style="font-size:10.5px;padding:3px 8px;width:auto" :title="'Van stops / group order · opens legacy By trip'" @click.stop="emit('legacy', 'van group')">{{ tr('+ จุดแวะ') }} ↗</button>
                </div></td></tr>
              <template v-else-if="x.kind === 'unhd'">
                <tr class="t2-unhd"><td :colspan="COLN"><span class="t">&#9888; {{ tr('ยังไม่จัดรถ') }}</span><span class="n">{{ x.n }} booking · {{ x.pax }} pax</span><span class="m">{{ tr('ลูกค้าจะไม่มีรถไปรับ — จับเข้ากลุ่มหรือเลือกรถก่อนปิดวัน') }}</span><button type="button" class="b" @click.stop="emit('legacy', 'van mode')">{{ tr('จัดรถให้ใบนี้') }} &rarr;</button></td></tr>
              </template>
              <tr v-else-if="x.kind === 'ownhd'" class="t2-ownhd"><td :colspan="COLN" style="background:#F5F2FB;box-shadow:inset 4px 0 0 #5B289A;padding:6px 12px;font-size:12px;color:#5B289A"><b>&#128694; {{ tr('เดินทางเองที่ท่า') }}</b> <span style="font-size:11px;opacity:.85">{{ x.n }} booking · {{ x.pax }} pax · {{ tr('ไม่ต้องจัดรถ') }}</span></td></tr>
              <tr v-else-if="x.kind === 'ovnhd'" class="t2-ownhd"><td :colspan="COLN" style="background:#F5F2FB;box-shadow:inset 4px 0 0 #5B289A;padding:6px 12px;font-size:12px;color:#5B289A"><b>&#8617; {{ tr('รับกลับจากเกาะ (OVN)') }}</b> <span style="font-size:11px;opacity:.85">{{ x.n }} booking · {{ x.pax }} pax · {{ tr('ไม่มีรถไปรับ · ต้องจัดรถไปส่ง') }}</span></td></tr>
              <tr v-else-if="x.kind === 'sp'" class="t2-unsp"><td :colspan="COLN"></td></tr>
              <tr v-else-if="x.kind === 'chgap'" class="t2-chgap"><td :colspan="COLN"></td></tr>
              <tr v-else-if="x.kind === 'zgap'" class="t2-zgap"><td :colspan="COLN"></td></tr>
              <template v-else-if="rowOf(x)">
                <tr :class="rowOf(x)!.cls" :style="rowOf(x)!.style" :data-al="rowOf(x)!.key" :data-bk="rowOf(x)!.bkKey" style="cursor:pointer" @click="emit('open', rowOf(x)!.bkKey)">
                  <td>
                    <template v-if="rowOf(x)!.voucher">
                      <span v-if="rowOf(x)!.voucher!.split" class="t2-mono t2-vch" :title="rowOf(x)!.voucher!.text + ' · แยกรับหลายจุด (บุคกิ้งเดียวกัน)'" :style="{ color: rowOf(x)!.voucher!.color, fontWeight: 800, border: '1px solid ' + rowOf(x)!.voucher!.color + '55', background: rowOf(x)!.voucher!.color + '12', borderRadius: '5px', padding: '1px 5px' }">&#128279; {{ rowOf(x)!.voucher!.text }}</span>
                      <span v-else class="t2-mono t2-vch" :title="rowOf(x)!.voucher!.text">{{ rowOf(x)!.voucher!.text }}</span>
                    </template>
                    <span v-else class="t2-dim">—</span>
                    <div v-if="rowOf(x)!.b2c" style="margin-top:3px"><span style="background:#E6F7F9;color:#0E7D8A;font-size:9px;font-weight:700;padding:1px 6px;border-radius:4px;letter-spacing:.03em">Love Andaman</span></div>
                  </td>
                  <td class="t2-ag" :style="rowOf(x)!.agent ? 'padding:0' : ''">
                    <div v-if="rowOf(x)!.agent" :title="rowOf(x)!.agent!.name" :style="{ background: rowOf(x)!.agent!.color, color: '#fff', margin: '2px 3px', padding: '11px 11px', borderRadius: '8px', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '180px', boxShadow: '0 1px 2px rgba(0,0,0,.10)' }">{{ rowOf(x)!.agent!.name }}</div>
                    <span v-else class="t2-agency">{{ rowOf(x)!.agentText }}</span>
                  </td>
                  <td class="t2-cu" :class="{ 't2-tgcell': !!rowOf(x)!.tog }">
                    <template v-if="rowOf(x)!.tog"><span class="t2-tog fl" :style="{ '--tgc': rowOf(x)!.tog }" :data-tog="rowOf(x)!.bkKey">&#128101; Together</span>{{ ' ' }}</template>
                    <span class="t2-lead" :title="rowOf(x)!.lead">{{ rowOf(x)!.lead }}</span>{{ ' ' }}
                    <div v-if="rowOf(x)!.nxt" class="t2-cul2">
                      <button v-if="rowOf(x)!.more" class="t2-more" @click.stop="openPax[rowOf(x)!.key] = !openPax[rowOf(x)!.key]"><span style="display:inline-block">▾</span> +{{ rowOf(x)!.more }}</button>
                      <span v-else-if="rowOf(x)!.leadOnly" class="t2-dim t2-leadonly">lead only</span>
                      <span class="t2-nxt" :data-nxt="rowOf(x)!.nxt!.text"><i>{{ rowOf(x)!.nxt!.arr }}</i><span>{{ rowOf(x)!.nxt!.text }}</span><b v-if="rowOf(x)!.nxt!.more">+{{ rowOf(x)!.nxt!.more }}</b></span>
                    </div>
                    <template v-else>
                      <button v-if="rowOf(x)!.more" class="t2-more" @click.stop="openPax[rowOf(x)!.key] = !openPax[rowOf(x)!.key]"><span style="display:inline-block">▾</span> +{{ rowOf(x)!.more }}</button>
                      <span v-else-if="rowOf(x)!.leadOnly" class="t2-dim t2-leadonly">lead only</span>
                    </template>
                  </td>
                  <td v-for="k in (['ad', 'chd', 'inf', 'foc'] as const)" :key="k" class="t2-c t2-mono" :class="{ 't2-dim': rowOf(x)!.splitPax && !rowOf(x)!.pax[k] }"
                    :style="rowOf(x)!.splitPax && rowOf(x)!.pax[k] ? (k === 'foc' ? 'color:#A32D2D;font-weight:700' : 'color:#5B289A;font-weight:700') : ''">
                    <template v-if="rowOf(x)!.splitPax">{{ rowOf(x)!.pax[k] || 0 }}</template>
                    <template v-else-if="rowOf(x)!.pax[k]"><span v-if="k === 'foc'" style="color:#A32D2D">{{ rowOf(x)!.pax[k] }}</span><template v-else>{{ rowOf(x)!.pax[k] }}</template></template>
                    <span v-else class="t2-dim">0</span>
                  </td>
                  <td class="t2-mono t2-tm">
                    <template v-if="rowOf(x)!.time.kind === 'ovnh'"><span class="t2-ovnh">{{ rowOf(x)!.time.text }}</span><span class="t2-ovnh2">{{ rowOf(x)!.time.sub }}</span></template>
                    <span v-else-if="rowOf(x)!.time.kind === 'ovnleg'" style="color:#8a5500;font-weight:600">{{ rowOf(x)!.time.text }}</span>
                    <span v-else-if="rowOf(x)!.time.kind === 'self'" style="color:#5B289A;font-weight:700" title="ขาไปลูกค้ามาเองที่ท่าเรือ · ไม่มีรถไปรับ">{{ rowOf(x)!.time.text }}</span>
                    <template v-else-if="rowOf(x)!.time.kind === 'final'"><div style="font-weight:700;color:#0F6E56;line-height:1.25">{{ rowOf(x)!.time.text }}</div><div v-if="rowOf(x)!.time.orig" style="font-size:9px;color:#b0b0a8;line-height:1.25;text-decoration:line-through" title="เวลารับเดิมก่อนแก้">{{ rowOf(x)!.time.orig }}</div></template>
                    <template v-else>{{ rowOf(x)!.time.text }}</template>
                  </td>
                  <td class="t2-pk">
                    <span v-if="rowOf(x)!.pickup.kind === 'split'" class="t2-pickcell" style="color:#5B289A;font-weight:600">{{ rowOf(x)!.pickup.text }}</span>
                    <span v-else-if="rowOf(x)!.pickup.kind === 'ovnleg'" class="t2-pickcell" style="color:#8a5500;font-weight:600">{{ rowOf(x)!.pickup.text }}</span>
                    <template v-else-if="rowOf(x)!.pickup.kind === 'self'"><span class="t2-pickcell" style="color:#5B289A;font-weight:700" title="ขาไปลูกค้ามาเองที่ท่าเรือ · ไม่มีรถไปรับ">{{ rowOf(x)!.pickup.text }}</span><div v-if="rowOf(x)!.pickup.back" style="font-size:10px;color:#8a8a82;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" :title="'ขากลับรถส่งที่ ' + rowOf(x)!.pickup.back">&#8617; ส่งกลับ: {{ rowOf(x)!.pickup.back }}</div></template>
                    <span v-else-if="rowOf(x)!.pickup.kind === 'hotel'" class="t2-pickcell" :title="rowOf(x)!.pickup.text">{{ rowOf(x)!.pickup.text }}</span>
                    <span v-else class="t2-needpickup" :title="tr('ยังไม่ได้ระบุจุดรับ · กดแก้ไขเพื่อเพิ่ม')">{{ rowOf(x)!.pickup.text }}</span>
                    <div v-if="rowOf(x)!.unvan" class="t2-unvan"><span class="nv">&#128652; {{ tr('ยังไม่มีรถ') }}</span><button type="button" class="pk" @click.stop="emit('legacy', 'van')">+ {{ tr('เลือกรถ') }} ↗</button></div>
                  </td>
                  <td class="t2-c"><span v-if="rowOf(x)!.room" class="t2-mono t2-room" :title="'ห้อง ' + rowOf(x)!.room">{{ rowOf(x)!.room }}</span><span v-else class="t2-dim">—</span></td>
                  <td>
                    <span v-if="rowOf(x)!.zone" class="t2-zonetag" :data-lend="rowOf(x)!.zone!.lend ? '1' : undefined"
                      :style="(rowOf(x)!.zone!.raw ? 'background:#F4F3EF;color:#8A887F;font-style:italic' : '') + (rowOf(x)!.zone!.lend ? (rowOf(x)!.zone!.raw ? ';opacity:.8' : 'opacity:.62;font-style:italic') : '')" :title="rowOf(x)!.zone!.text">{{ rowOf(x)!.zone!.text }}</span>
                    <span v-else class="t2-dim">&mdash;</span>
                  </td>
                  <td class="t2-sbk">
                    <template v-if="rowOf(x)!.sendBack">
                      <span v-if="rowOf(x)!.sendBack!.ovn" style="display:inline-block;font-size:10px;font-weight:700;color:#5B289A;background:#EDE7FB;border-radius:8px;padding:3px 10px;white-space:nowrap">{{ rowOf(x)!.sendBack!.ovn }}</span>
                      <template v-if="rowOf(x)!.sendBack!.place"><span class="t2-sb" :title="rowOf(x)!.sendBack!.place">{{ rowOf(x)!.sendBack!.place }}</span>
                        <span v-if="rowOf(x)!.sendBack!.chip" class="t2-rtft" :style="{ background: rowOf(x)!.sendBack!.chip!.bg }">{{ rowOf(x)!.sendBack!.chip!.text }}</span>
                        <template v-else-if="rowOf(x)!.sendBack!.warn"><br><span class="t2-rb" style="background:#FBE3E1;color:#C0392B;font-weight:700;white-space:nowrap" title="ส่งกลับคนละที่กับตอนรับ · ยังไม่จัดรถกลับ">⚠ ยังไม่จัดรถกลับ</span> <span class="t2-rb" style="background:#F5F4EE;color:#5F5E5A;cursor:pointer" @click.stop="emit('legacy', 'return van')">↩ กลับคันเดิม ↗</span></template>
                      </template>
                    </template>
                    <span v-else class="t2-dim">—</span>
                  </td>
                  <td v-if="rowOf(x)!.second" class="t2-req"></td>
                  <td v-else class="t2-req"><div class="t2-addoncell"><div class="t2-addoncell-badges"><span v-for="(b, j) in rowOf(x)!.addons" :key="j" class="t2-rb" :title="b.title" :style="{ background: b.bg, color: b.fg }">{{ b.text }}</span></div><div class="t2-addoncell-acts"><button class="t2-addbtn" style="color:var(--ink-soft);font-weight:700" :title="tr('เพิ่ม extra วันเดินทาง (ขายหน้างาน)') + ' · opens legacy By trip'" @click.stop="emit('legacy', 'extra')">+</button><button class="t2-addbtn t2-addbtn-up" :title="tr('อัพเกรด/ขายเพิ่มหน้างาน') + ' · opens legacy By trip'" @click.stop="emit('legacy', 'upgrade')">⤴</button></div></div></td>
                  <td class="t2-req">
                    <div v-if="rowOf(x)!.req.moved" class="t2-movedin">{{ rowOf(x)!.req.moved }}</div>
                    <div v-if="rowOf(x)!.req.split" class="t2-altpick">{{ rowOf(x)!.req.split }}</div>
                    <div v-if="rowOf(x)!.req.badges.length" class="t2-rbwrap"><span v-for="(b, j) in rowOf(x)!.req.badges" :key="j" class="t2-rb" :style="{ background: b.bg, color: b.fg }">{{ b.text }}</span></div>
                    <div v-if="rowOf(x)!.req.allergy" class="t2-allerg" :title="'Allergy: ' + rowOf(x)!.req.allergy">Allergy: {{ rowOf(x)!.req.allergy }}</div>
                    <div v-if="rowOf(x)!.req.note" class="t2-note" :title="rowOf(x)!.req.note">{{ rowOf(x)!.req.note }}</div>
                    <span v-if="!rowOf(x)!.req.moved && !rowOf(x)!.req.split && !rowOf(x)!.req.badges.length && !rowOf(x)!.req.allergy && !rowOf(x)!.req.note" class="t2-dim">—</span>
                  </td>
                  <td v-if="rowOf(x)!.second"></td>
                  <td v-else><div class="t2-paywrap"><span v-if="rowOf(x)!.pay" class="t2-pay" :style="{ background: rowOf(x)!.pay!.bg, color: rowOf(x)!.pay!.fg, border: '1px solid ' + rowOf(x)!.pay!.title, cursor: 'pointer', fontWeight: 600 }" :title="tr('จัดการการชำระเงิน') + ' · opens legacy By trip'" @click.stop="emit('legacy', 'pay')">{{ rowOf(x)!.pay!.text }}</span></div></td>
                  <td v-if="rowOf(x)!.second" class="t2-r t2-mono t2-dim" title="รวมอยู่ในแถวจุดหลัก">&#8629;</td>
                  <td v-else class="t2-r t2-mono">&#3647;{{ fmtTHB(rowOf(x)!.total) }}</td>
                  <td v-if="rowOf(x)!.second" class="t2-c"></td>
                  <td v-else class="t2-c"><button class="t2-vcbtn" :title="'Voucher · ' + tr('ดูรายละเอียด booking')" aria-label="Voucher" @click.stop="emit('open', rowOf(x)!.bkKey)">VC</button></td>
                  <td class="t2-c">
                    <span v-if="rowOf(x)!.boat" style="display:inline-flex;align-items:center;gap:6px;white-space:nowrap;max-width:100%" :title="rowOf(x)!.boat!.name">
                      <span style="width:22px;height:22px;border-radius:50%;color:#fff;font-size:9px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;font-family:'DM Mono',monospace;flex:none" :style="{ background: rowOf(x)!.boat!.pulled ? '#C0392B' : rowOf(x)!.boat!.color }">{{ rowOf(x)!.boat!.pulled ? '⚠' : rowOf(x)!.boat!.initials }}</span>
                      <span class="t2-bnm" style="font-size:12px;font-weight:600;min-width:0;overflow:hidden;text-overflow:ellipsis" :style="{ color: rowOf(x)!.boat!.pulled ? '#A32D2D' : 'var(--ink)' }">{{ rowOf(x)!.boat!.name }}</span>
                    </span>
                    <button v-else-if="!rowOf(x)!.charterRow" type="button" class="t2-bpk add" :title="tr('กดเพื่อเลือกเรือ') + ' · opens legacy By trip'" @click.stop="emit('legacy', 'boat')">+</button>
                    <span v-else class="t2-dim">—</span>
                  </td>
                </tr>
                <!-- legacy's passenger list under the row (+N), opened in place -->
                <tr v-if="rowOf(x)!.first && rowOf(x)!.people.length && openPax[rowOf(x)!.key]" class="t2-paxrow" style="display:table-row"><td :colspan="COLN">
                  <div class="t2-paxttl">Passengers · {{ rowOf(x)!.people.length + 1 }}</div>
                  <div class="t2-paxlist"><span><b>{{ rowOf(x)!.lead }}</b> <span class="t2-natl">lead</span></span><span v-for="(p, j) in rowOf(x)!.people" :key="j">{{ p.name }}<template v-if="p.nat"> <span class="t2-natl">{{ p.nat }}</span></template></span></div>
                </td></tr>
              </template>
            </template>
          </tbody>
        </table>
      </div>
      <div v-if="trip.ghosts.length" class="t2-ghost-sec">
        <div class="t2-ghost-hd">&#10515; Rescheduled away · {{ trip.ghosts.length }} booking(s) <span style="font-weight:500;text-transform:none;color:#9a6">(original details kept for reference)</span></div>
        <div v-for="g in trip.ghosts" :key="g.key" class="t2-ghost-row">
          <span class="t2-ghost-vc">{{ g.voucher }}</span><span class="t2-ghost-ag">{{ g.agent }}</span><span class="t2-ghost-cu">{{ g.lead }}</span>
          <span class="t2-ghost-px">{{ g.pax }} pax</span><span class="t2-ghost-mv">{{ g.moved }}</span>
          <button class="t2-ghost-go" title="View booking" @click.stop="emit('open', g.bkKey)">View &rarr;</button>
        </div>
      </div>
      <div v-if="trip.cancelled.length" class="t2-cxl-sec" :class="{ open: cxlOpen }">
        <div class="t2-cxl-hd" role="button" tabindex="0" :title="tr('กดเพื่อดู / ซ่อนรายการที่ยกเลิก')" @click="cxlOpen = !cxlOpen">&#10005; Cancelled &middot; {{ trip.cancelled.length }} booking{{ trip.cancelled.length > 1 ? 's' : '' }} <span style="font-weight:500;text-transform:none;color:#b08">(record kept &middot; not counted)</span><span class="t2-cxl-tg"><span class="sh">{{ tr('ดูรายการ') }}</span><span class="hd">{{ tr('ซ่อน') }}</span> <i>&#9662;</i></span></div>
        <div class="t2-cxl-list">
          <div v-for="c in trip.cancelled" :key="c.key" class="t2-cxl-row">
            <span class="t2-cxl-vc">{{ c.voucher }}</span><span class="t2-cxl-ag">{{ c.agent }}</span><span class="t2-cxl-cu">{{ c.lead }}</span>
            <span class="t2-cxl-px">{{ c.pax }} pax</span><span class="t2-cxl-ch">{{ c.charge }}</span><span class="t2-cxl-rs">{{ c.reason }}</span>
            <button class="t2-ghost-go" title="View booking" @click.stop="emit('open', c.bkKey)">View</button>
            <button class="t2-ghost-go" style="color:#0F6E56;border-color:#9FE1CB" :title="tr('กู้คืน booking (ยกเลิกการยกเลิก)') + ' · opens legacy By trip'" @click.stop="emit('legacy', 'restore')">&#8634; {{ tr('กู้คืน') }} ↗</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
