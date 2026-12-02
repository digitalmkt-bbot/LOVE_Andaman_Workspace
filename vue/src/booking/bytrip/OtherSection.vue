<!-- §vue7m · the Transfer / City Tour page's "other programmes" section (legacy 08-app.js _btOtherSection, §btOther / §btOtherTbl /
     §btOtherTtl): the programmes that need no boat, one block per programme (earliest departure first) with the boat table's columns
     less Room / Send back / Add-on / Boat, plus "รถ · special request". Only the web's (B2C) bookings unless "แสดงทั้งหมด" is on.
     A row opens the Vue booking detail; an agent chip opens the agent colour popover, as on the trip tables. Classes are legacy's. -->
<script setup lang="ts">
import type { OtherRow, OtherVM } from './other';
import { t as tr } from '../../core/i18n';

defineProps<{ vm: OtherVM }>();
const emit = defineEmits<{ (e: 'open', key: string): void; (e: 'toggle'): void; (e: 'agcolor', row: OtherRow, ev: MouseEvent): void }>();
/** legacy's Love Andaman tab logo (08-app.js LA_LOGO_TAB, a data URL), as ByTripTrip */
const LOGO = (() => { try { return String(window.LA_LOGO_TAB || ''); } catch { return ''; } })();
const CARD = { margin: '2px 3px', padding: '8px 10px', borderRadius: '8px', maxWidth: '180px', boxShadow: '0 1px 2px rgba(0,0,0,.10)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontWeight: 600 } as const;
const PX = ['ad', 'chd', 'inf', 'foc'] as const;
</script>

<template>
  <div class="bto-wrap">
    <div class="bto-hd">
      <span class="bto-ttl">{{ vm.title }}</span>
      <span class="bto-sub">{{ vm.n }} โปรแกรม · <b>{{ vm.b2cPax }}</b> pax จากเว็บ<template v-if="vm.nOther"> · {{ vm.otherPax }} pax ทางอื่น</template></span>
      <button v-if="vm.nOther" class="bto-tg" data-bto="toggle" @click.stop="emit('toggle')">{{ vm.showAll ? 'แสดงเฉพาะ B2C' : `แสดงทั้งหมด (+${vm.nOther})` }}</button>
    </div>
    <div v-for="b in vm.blocks" :key="b.rid" class="bto-blk">
      <div class="bto-blkhd">
        <span class="bto-dot" :style="{ background: b.color }"></span>
        <span class="bto-rt">{{ b.name }}</span>
        <span class="bto-tm">{{ b.time }}</span>
        <span v-if="b.cap" class="bto-cap">{{ b.cap }}</span><span v-else class="bto-cap bto-cap-nolim">ไม่จำกัด</span>
        <span class="bto-px">{{ b.pax }} pax</span>
      </div>
      <div class="t2-tblscroll"><table class="t2-mtbl bto-tbl">
        <thead><tr>
          <th class="t2-vc">Voucher</th><th>Agency</th><th class="t2-cu">Customer (lead)</th>
          <th class="t2-c">AD</th><th class="t2-c">CHD</th><th class="t2-c">INF</th><th class="t2-c">FOC</th>
          <th>Time</th><th>Pickup</th><th>Zone</th><th>รถ &middot; special request</th>
          <th class="t2-c">Pay</th><th class="t2-c">Total</th>
        </tr></thead>
        <tbody>
          <tr v-for="r in b.rows" :key="r.bkKey" class="t2-row" :data-al="r.bkKey" @click="emit('open', r.bkKey)">
            <td><span class="t2-mono t2-vch">{{ r.voucher }}</span></td>
            <td class="t2-ag" style="padding:0">
              <div v-if="r.b2c" class="la-agtab" :title="'Love Andaman · ' + tr('ขายเอง (B2C)')" :style="'display:flex;max-width:190px;align-items:center;gap:8px;overflow:hidden;box-sizing:border-box;border:1px solid #E6E8EE;border-radius:8px;margin:2px 3px;padding:0 8px 0 0;box-shadow:0 1px 2px rgba(11,30,91,.08);' + (r.agentId ? 'cursor:pointer' : '')" @click="(e) => { if (r.agentId) { e.stopPropagation(); emit('agcolor', r, e); } }"><span aria-hidden="true" :style="'flex:none;width:35px;height:34px;background:url(' + LOGO + ') left center/cover no-repeat'"></span><span style="display:flex;flex-direction:column;justify-content:center;min-width:0;text-align:left;overflow:hidden"><b style="font:900 11px/1.1 'Arial Black','Helvetica Neue',Arial,sans-serif;letter-spacing:.06em;color:#03114E;white-space:nowrap">LOVE ANDAMAN</b><i style="font:italic 400 8px/1.25 'Segoe UI','Helvetica Neue',Arial,sans-serif;color:#555;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">Your experience, Our Passion</i></span></div>
              <div v-else-if="r.agent" :title="r.agent.name" :style="{ ...CARD, background: r.agent.color, color: r.agent.ink, cursor: 'pointer' }" @click.stop="emit('agcolor', r, $event)">{{ r.agent.name }}</div>
              <span v-else class="t2-agency">{{ r.agentText }}</span>
            </td>
            <td class="t2-cu">{{ r.lead }} <span v-if="r.pend" style="background:#FFF6E5;color:#A05A1A;font-size:9px;font-weight:700;padding:1px 5px;border-radius:3px">รออนุมัติ</span></td>
            <td v-for="k in PX" :key="k" class="t2-c t2-mono"><template v-if="r.pax[k]"><span v-if="k === 'foc'" style="color:#A32D2D">{{ r.pax[k] }}</span><template v-else>{{ r.pax[k] }}</template></template><span v-else class="t2-dim">0</span></td>
            <td class="t2-mono">{{ r.time }}</td>
            <td>{{ r.pickup }}</td>
            <td>{{ r.zone }}</td>
            <td><span v-if="r.veh" class="bto-veh">{{ r.veh }}</span><div v-if="r.sreq" class="bto-sreq">{{ r.sreq }}</div></td>
            <td class="t2-c">{{ r.pay }}</td>
            <td class="t2-c t2-mono">{{ r.total }}</td>
          </tr>
        </tbody>
      </table></div>
      <div v-if="b.hidden" class="bto-hid">+ {{ b.hidden.n }} ใบที่ไม่ได้มาจากเว็บ ({{ b.hidden.pax }} pax) · ซ่อนอยู่</div>
    </div>
  </div>
</template>
