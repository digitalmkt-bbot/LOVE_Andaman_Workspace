<!-- §vue7g · ⤴ Upgrade a booking to another programme (legacy bookingV2BoatUpgrade → bookingV2UpgModal §upgUi2, bookingV2UpgPick / Chip /
     Ticket): ① the trip to go to, by pier (the server's upgrade targets: GET /v1/bookings/{id}/upgrade-targets, its free seats and `allowed`),
     the other piers folded; ② who asked (promise → the promised boat, from the server's day loads); ③ the reason; on the right the new ticket,
     the charge and the button that sends. Markup, inline styles and words are legacy's (#bkv2-upg-ov). The button emits to the tab, which
     sends it as ops/40 laOpsBookingAction does (upgWrites.ts routeUpgrade); the seats and the boat's room are the server's 409s. -->
<script setup lang="ts">
import { computed } from 'vue';
import { t as tr } from '../../core/i18n';
import type { DayInput } from './bytrip';
import { UPG_C, upgView, type UpgForm } from './upgrades';

const props = defineProps<{ form: UpgForm; inp: DayInput; busy: boolean }>();
const emit = defineEmits<{ (e: 'close'): void; (e: 'pick', k: 'to' | 'kind' | 'boat' | 'chg', v: string | boolean): void; (e: 'chip', t: string): void;
  (e: 'set', k: 'reason' | 'charge' | 'showOther', v: string | boolean): void; (e: 'apply'): void }>();
const v = computed(() => upgView(props.inp, props.form));
const INK = '#14233F', MUT = '#5B6472', LINE = '#E4E2DA';
const val = (e: Event): string => (e.target as HTMLInputElement).value;
const stepSt = (on: boolean): string => 'display:flex;align-items:baseline;gap:8px;opacity:' + (on ? '1' : '.4');
const whoBtn = (k: 'promise' | 'fill'): string => {
  const on = props.form.kind === k, c = UPG_C[k], dis = !props.form.to;
  return 'flex:1 1 200px;text-align:left;border:' + (on ? '2px solid ' + c[0] : '1px solid ' + LINE) + ';background:' + (on ? c[1] : '#fff') + ';border-radius:10px;padding:' + (on ? '8px 11px' : '9px 12px')
    + ';font-family:inherit;display:flex;flex-direction:column;gap:2px;cursor:' + (dis ? 'not-allowed' : 'pointer') + ';opacity:' + (dis ? '.45' : ((props.form.kind && !on) ? '.6' : '1'));
};
let down = false;
function onDown(ev: MouseEvent): void { down = ev.target === ev.currentTarget; }
function onClick(ev: MouseEvent): void { if (ev.target === ev.currentTarget && down) emit('close'); }
</script>

<template>
  <div id="bkvue-upg-ov" class="la-modal" style="position:fixed;inset:0;z-index:9000;background:rgba(20,24,22,.42);display:flex;align-items:center;justify-content:center;padding:16px" @mousedown="onDown" @click="onClick">
    <div role="dialog" aria-modal="true" style="background:#fff;border-radius:16px;width:min(960px,96vw);max-height:94vh;display:flex;flex-wrap:wrap;overflow:auto;overscroll-behavior:contain;box-shadow:0 18px 50px rgba(0,0,0,.28);font-family:'IBM Plex Sans Thai','DM Sans',sans-serif">
      <div data-upg-left="1" style="flex:1 1 520px;min-width:0;padding:16px 20px;display:flex;flex-direction:column;gap:10px;overflow:auto;overscroll-behavior:contain;max-height:92vh;box-sizing:border-box">
        <div style="display:flex;align-items:baseline;gap:10px;flex-wrap:wrap"><b :style="'font-size:17px;color:' + INK">&#10548; Upgrade</b><span :style="'font-size:12px;color:' + MUT">{{ form.who }} · {{ v.pax }} pax · {{ form.date }} · {{ tr('ตอนนี้') }} {{ v.fromName }}</span></div>
        <!-- ① -->
        <div :style="stepSt(true)"><span :style="'width:20px;height:20px;border-radius:50%;background:' + INK + ';color:#fff;font-size:11px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;flex:none'">1</span><b :style="'font-size:14.5px;color:' + INK">{{ tr('ไปทริปไหน') }}</b><span :style="'font-size:12px;color:' + MUT">{{ v.pax }} pax · {{ form.date }}</span></div>
        <div v-if="form.targets === null" style="padding:12px;text-align:center;color:#8a8a82;font-size:12.5px">กำลังโหลด…</div>
        <div v-else-if="v.groups.length" style="display:grid;grid-template-columns:64px minmax(0,1fr);gap:8px 10px;align-items:start">
          <div v-if="v.sameEmpty && v.sameNote" data-upg-samefull="1" style="grid-column:1 / -1;font-size:12px;font-weight:700;color:#B45309">{{ v.sameNote }}</div>
          <template v-for="g in v.groups" :key="g.pier">
            <div :data-upg-pier="g.pier" :style="'font-size:11.5px;font-weight:700;line-height:1.3;padding-top:7px;color:' + (g.same ? '#0F766E' : '#B45309')">{{ g.name }}<br><span :data-upg-piertag="g.same ? 'same' : 'other'" :style="'font-weight:500;color:' + MUT">{{ g.same ? tr('ท่าเดิม') : tr('ต่างท่า') }}</span></div>
            <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:6px">
              <template v-for="x in g.tiles" :key="x.rid">
                <div v-if="x.no" :data-upg-to="x.rid" data-upg-no="1" :title="x.name" style="display:flex;align-items:center;gap:8px;padding:7px 10px;border-radius:8px;background:#F4F3EF;color:#8A9099;font-size:12.5px">
                  <span style="font-family:'DM Mono',monospace;font-size:11px;flex:none">{{ x.dep }}</span><span style="flex:1;min-width:0;line-height:1.3">{{ x.name }}</span>
                  <span style="font-size:11.5px;font-weight:700;color:#B42318;flex:none">{{ (x.free || 0) <= 0 ? tr('เต็ม') : tr('ว่าง') + ' ' + x.free + ' · ' + tr('ไม่พอ') }}</span></div>
                <button v-else type="button" :data-upg-to="x.rid" :style="'display:flex;align-items:center;gap:8px;padding:' + (x.on ? '6px 9px' : '7px 10px') + ';border-radius:8px;border:' + (x.on ? '2px solid ' + v.C[0] : '1px solid ' + LINE) + ';background:' + (x.on ? v.C[1] : '#fff') + ';font-family:inherit;text-align:left;cursor:pointer;font-size:12.5px;color:' + INK" @click="emit('pick', 'to', x.rid)">
                  <span :style="'font-family:\'DM Mono\',monospace;font-size:11px;color:' + MUT + ';flex:none'">{{ x.dep }}</span><span :style="'flex:1;min-width:0;line-height:1.3;font-weight:' + (x.on ? 700 : 500)">{{ x.name }}</span>
                  <span :style="'font-size:11.5px;font-weight:700;flex:none;color:' + (x.free == null ? MUT : (x.free >= 5 ? '#15803D' : '#B45309'))">{{ x.free == null ? '-' : tr('ว่าง') + ' ' + x.free }}</span></button>
              </template>
            </div>
            <template v-if="g.same">
              <div v-if="v.sameNote" data-upg-samefull="1" style="grid-column:1 / -1;font-size:12px;font-weight:700;color:#B45309">{{ v.sameNote }}</div>
              <button v-if="v.fold === 'open'" type="button" data-upg-fold="open" :style="'grid-column:1 / -1;display:flex;align-items:center;gap:8px;border:1px dashed #E7C58F;background:#FFFBF3;border-radius:8px;padding:7px 10px;font-family:inherit;font-size:12.5px;color:#8A5B00;cursor:pointer;text-align:left'" @click="emit('set', 'showOther', true)">
                <span aria-hidden="true">&#9656;</span><b>{{ v.otherPiers }}</b><span>· {{ tr('ต่างท่า') }} · {{ v.otherN }} {{ tr('ทริปที่ว่าง') }}</span><span :style="'margin-left:auto;font-size:11.5px;color:' + MUT">{{ tr('กดเพื่อดู') }}</span></button>
              <button v-else-if="v.fold === 'close'" type="button" data-upg-fold="close" :style="'grid-column:1 / -1;justify-self:start;border:0;background:transparent;font-family:inherit;font-size:12px;color:' + MUT + ';cursor:pointer;padding:0 2px'" @click="emit('set', 'showOther', false)">&#9662; {{ tr('ซ่อนท่าอื่น') }}</button>
            </template>
          </template>
        </div>
        <div v-else style="padding:12px;text-align:center;color:#A32D2D;font-size:12.5px">{{ tr('วันนี้ไม่มีโปรแกรมอื่นที่มีเรือวิ่ง') }}</div>
        <!-- ② -->
        <div :style="stepSt(!!form.to)"><span :style="'width:20px;height:20px;border-radius:50%;background:' + INK + ';color:#fff;font-size:11px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;flex:none'">2</span><b :style="'font-size:14.5px;color:' + INK">{{ tr('ใครขอให้ย้าย') }}</b></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" data-upg-kind="promise" :disabled="!form.to" :style="whoBtn('promise')" @click="emit('pick', 'kind', 'promise')">
            <span style="display:flex;align-items:center;gap:8px"><b :style="'font-size:13.5px;color:' + INK">{{ tr('ลูกค้าขอ / เราสัญญาไว้') }}</b><span :style="'margin-left:auto;font-size:11px;font-weight:700;color:' + UPG_C.promise[0]"><span style="color:#EAB308">&#9733;</span> {{ tr('สัญญากับลูกค้า') }}</span></span>
            <span :style="'font-size:12px;color:' + MUT">{{ tr('ล็อกกับเรือลำที่สัญญา · ไม่ถูกย้ายอัตโนมัติ') }}</span></button>
          <button type="button" data-upg-kind="fill" :disabled="!form.to" :style="whoBtn('fill')" @click="emit('pick', 'kind', 'fill')">
            <span style="display:flex;align-items:center;gap:8px"><b :style="'font-size:13.5px;color:' + INK">{{ tr('เราย้ายเอง') }}</b><span :style="'margin-left:auto;font-size:11px;font-weight:700;color:' + UPG_C.fill[0]">&#10548; {{ tr('เติมที่นั่ง') }}</span></span>
            <span :style="'font-size:12px;color:' + MUT">{{ tr('ลูกค้าไม่ได้ขอ · ย้ายเรือ / ย้ายกลับได้ตามปกติ') }}</span></button>
        </div>
        <div v-if="form.kind === 'promise'" style="display:flex;align-items:center;gap:6px;flex-wrap:wrap"><span :style="'font-size:12px;color:' + MUT">{{ tr('ลำที่สัญญา') }} <span style="color:#B42318">*</span></span>
          <template v-if="v.boats.length"><button v-for="x in v.boats" :key="x.id" type="button" :data-upg-boat="x.id" :style="'border:' + (form.boat === x.id ? '2px solid #0F766E' : '1px solid ' + LINE) + ';background:' + (form.boat === x.id ? '#E6F6F2' : (x.full ? '#F4F3EF' : '#fff')) + ';border-radius:8px;padding:' + (form.boat === x.id ? '4px 9px' : '5px 10px') + ';font-family:inherit;font-size:12.5px;font-weight:700;color:' + (x.full ? '#8A9099' : (form.boat === x.id ? '#0F766E' : INK)) + ';cursor:pointer'" @click="emit('pick', 'boat', x.id)">
            {{ x.name }} <span :style="'font-weight:500;color:' + (x.full ? '#B42318' : MUT)">· {{ x.cap ? tr('ว่าง') + ' ' + Math.max(0, x.free) + '/' + x.cap : '-' }}</span></button></template>
          <span v-else style="font-size:12px;color:#A32D2D">{{ tr('โปรแกรมนี้ยังไม่มีเรือวิ่งวันนั้น · จัดเรือที่ Boat Operation ก่อน') }}</span></div>
        <!-- ③ -->
        <div :style="stepSt(!!form.kind)"><span :style="'width:20px;height:20px;border-radius:50%;background:' + INK + ';color:#fff;font-size:11px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;flex:none'">3</span><b :style="'font-size:14.5px;color:' + INK">{{ tr('เหตุผล') }}</b></div>
        <div :style="'display:flex;gap:6px;flex-wrap:wrap;opacity:' + (form.kind ? '1' : '.4')"><button v-for="c in v.chips" :key="c" type="button" data-upg-chip="1" :disabled="!form.kind" :style="'border:1px solid ' + LINE + ';background:#fff;color:' + MUT + ';border-radius:20px;padding:4px 10px;font-family:inherit;font-size:12px;cursor:pointer'" @click="emit('chip', c)">{{ c }}</button></div>
        <label :style="'display:flex;flex-direction:column;gap:4px;opacity:' + (form.kind ? '1' : '.4')"><span :style="'font-size:11.5px;color:' + MUT">{{ tr('พิมพ์เพิ่มได้ · กดปุ่มด้านบนเพื่อใส่คำให้เร็ว') }}</span>
          <input id="bkvue-upg-reason" type="text" :disabled="!form.kind" :value="form.reason" :placeholder="tr('พิมพ์เหตุผล')" :style="'border:1px solid #D0D5DD;border-radius:8px;padding:8px 10px;font-family:inherit;font-size:13px;color:' + INK + ';box-sizing:border-box;width:100%'" @input="(e) => emit('set', 'reason', val(e))"></label>
      </div>
      <div :style="'flex:0 1 300px;min-width:260px;background:#FAFAF7;border-left:1px solid ' + LINE + ';padding:12px 16px 14px;display:flex;flex-direction:column;gap:10px;box-sizing:border-box'">
        <div style="display:flex;justify-content:flex-end;margin-bottom:-6px"><button type="button" :aria-label="tr('ปิด')" :style="'border:0;background:transparent;font-size:20px;color:' + MUT + ';width:32px;height:32px;cursor:pointer'" @click="emit('close')">&times;</button></div>
        <div v-if="!v.dst" :style="'flex:1;border:2px dashed ' + LINE + ';border-radius:14px;display:flex;align-items:center;justify-content:center;text-align:center;padding:20px;color:' + MUT + ';font-size:12.5px;line-height:1.6'"><span><b :style="'display:block;font-size:14px;color:' + INK + ';margin-bottom:4px'">{{ tr('ตั๋วใหม่จะขึ้นตรงนี้') }}</b>{{ tr('เลือกทริปก่อน') }}</span></div>
        <div v-else style="display:flex;flex-direction:column;gap:10px">
          <span style="font-size:11.5px;color:#8A9099;text-decoration:line-through">{{ tr('เดิม') }} · {{ v.fromName }} · {{ v.fromPierName }}</span>
          <div data-upg-ticket="1" :style="'position:relative;background:#fff;border:1px solid ' + LINE + ';border-radius:14px;box-shadow:0 8px 22px -10px rgba(20,35,63,.3);overflow:hidden'">
            <div :style="'background:' + v.C[0] + ';height:6px'"></div>
            <div style="padding:12px 14px 10px;display:flex;flex-direction:column;gap:3px">
              <span v-if="v.K" :style="'position:absolute;top:14px;right:12px;transform:rotate(5deg);border:2px solid ' + v.C[0] + ';color:' + v.C[0] + ';border-radius:6px;padding:2px 8px;font-size:11px;font-weight:800;background:#fff;max-width:120px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis'"><template v-if="v.K === 'promise'"><span style="color:#EAB308">&#9733;</span> {{ tr('สัญญา') }}{{ form.boat ? ' ' + v.boatNm : '' }}</template><template v-else>&#10548; {{ tr('เติมที่นั่ง') }}</template></span>
              <span :style="'font-size:11.5px;color:' + MUT + ';padding-right:' + (v.K ? '118px' : '0') + ';white-space:nowrap;overflow:hidden;text-overflow:ellipsis'">{{ form.who }} · {{ v.pax }} pax</span>
              <b :style="'font-size:15.5px;color:' + INK + ';line-height:1.3;padding-right:' + (v.K ? '118px' : '0')">{{ v.dst.name }}</b>
              <span :style="'font-size:12.5px;color:' + INK">{{ form.date }}{{ v.dstDep ? ' · ' + v.dstDep : '' }} · <b :style="'color:' + (v.diff ? '#B45309' : '#0F766E')">{{ v.dstPierName }}</b></span></div>
            <div :style="'border-top:2px dashed ' + LINE + ';margin:0 12px'"></div>
            <div style="padding:10px 14px 12px;display:flex;flex-direction:column;gap:6px">
              <div v-for="l in v.lines" :key="l.k" :data-upg-line="l.k" :style="'display:flex;gap:8px;font-size:12.5px;line-height:1.45;color:' + l.c"><span style="width:14px;flex:none;text-align:center;font-weight:800">{{ l.ic }}</span><span>{{ l.t }}</span></div>
              <div :style="'display:flex;gap:8px;font-size:12.5px;line-height:1.45;color:' + INK"><span style="width:14px;flex:none;text-align:center;font-weight:800">&#3647;</span><span id="bkvue-upg-tkm">{{ v.money }}</span></div>
            </div></div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><span :style="'font-size:12px;color:' + MUT">{{ tr('ค่าอัพเกรด') }}</span>
            <div style="display:inline-flex;border:1px solid #CFD3DA;border-radius:8px;overflow:hidden">
              <button type="button" data-upg-chg="0" :style="'border:0;padding:6px 11px;font-family:inherit;font-size:12px;cursor:pointer;' + (!form.chargeOn ? 'background:' + INK + ';color:#fff;font-weight:700' : 'background:#fff;color:' + MUT)" @click="emit('pick', 'chg', false)">{{ tr('ไม่เก็บ') }}</button>
              <button type="button" data-upg-chg="1" :style="'border:0;border-left:1px solid #CFD3DA;padding:6px 11px;font-family:inherit;font-size:12px;cursor:pointer;' + (form.chargeOn ? 'background:' + INK + ';color:#fff;font-weight:700' : 'background:#fff;color:' + MUT)" @click="emit('pick', 'chg', true)">{{ tr('เก็บเพิ่ม') }}</button></div>
            <label v-if="form.chargeOn" :style="'display:flex;align-items:center;gap:4px;font-size:12.5px;color:' + MUT">&#3647; <input id="bkvue-upg-charge" type="number" min="0" :value="form.charge" placeholder="0" :aria-label="tr('ยอดเก็บเพิ่ม')" style="width:90px;border:1px solid #D0D5DD;border-radius:8px;padding:6px 8px;font-family:'DM Mono',monospace;font-size:13px;font-weight:700;box-sizing:border-box" @input="(e) => emit('set', 'charge', val(e))"></label>
          </div>
          <div :style="'font-size:11.5px;color:' + MUT">{{ tr('ทีมจะเห็นบนใบ') }} <span :style="'background:' + v.C[1] + ';color:' + v.C[2] + ';border-radius:6px;padding:1px 8px;font-weight:700'">&#10548; Upgrade{{ v.K === 'promise' ? ' ' : '' }}<span v-if="v.K === 'promise'" style="color:#EAB308">&#9733;</span></span></div>
        </div>
        <div style="flex:1"></div>
        <button type="button" data-upg-go="1" :disabled="!v.ready || busy" :style="'border:0;background:' + (v.ready ? v.C[0] : '#D5D8DE') + ';color:#fff;border-radius:10px;padding:12px;font-family:inherit;font-size:13.5px;font-weight:700;cursor:' + (v.ready ? 'pointer' : 'not-allowed')" @click="emit('apply')">{{ v.btn }}</button>
        <button type="button" :style="'border:0;background:transparent;color:' + MUT + ';font-family:inherit;font-size:12.5px;padding:4px;cursor:pointer'" @click="emit('close')">{{ tr('ยกเลิก') }}</button>
      </div>
    </div>
  </div>
</template>
