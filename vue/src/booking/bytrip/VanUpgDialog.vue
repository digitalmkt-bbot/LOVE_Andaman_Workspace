<!-- §vue7g · ⤴ Upgrade ทั้งคัน (legacy bookingV2VanUpgrade → bookingV2UpgVanModal, then bookingV2UpgVanConfirmView): the destination
     programme by pier (the server's upgrade targets and free seats), the programme's seats now and after (GET /v1/availability), the
     whole van's new pickup time, the charge per booking and the reason; then legacy's confirm view. Markup, inline styles and words are
     legacy's (#bkv2-upgvan-ov). ยืนยัน emits to the tab, which sends it as ops/34 does (upgWrites.ts vanUpgrade). GAP: legacy's red box of
     the bookings that cannot move (bkUpgVanMembers' why) is the browser's rule; here the server's 409 van_blocked names them. -->
<script setup lang="ts">
import { computed } from 'vue';
import { t as tr } from '../../core/i18n';
import type { DayInput } from './bytrip';
import { vanUpgView, type VanUpgForm } from './upgrades';

const props = defineProps<{ form: VanUpgForm; inp: DayInput; busy: boolean }>();
const emit = defineEmits<{ (e: 'close'): void; (e: 'set', k: 'to' | 'reason' | 'charge' | 'pick', v: string): void; (e: 'next'): void; (e: 'back'): void; (e: 'apply'): void }>();
const v = computed(() => vanUpgView(props.inp, props.form));
const fx = (n: number | null): string => (n == null ? '-' : (n < 0 ? tr('เรือไม่พอ') : n + ' ' + tr('ลำ')));
const val = (e: Event): string => (e.target as HTMLInputElement).value;
const lbl = 'font-size:10px;font-weight:700;color:#8a8a82;text-transform:uppercase;letter-spacing:.05em;margin-bottom:6px';
const warn = 'display:flex;gap:9px;align-items:flex-start;background:#FFF6E5;border:1px solid #F0D9A8;border-radius:10px;padding:9px 12px;color:#6B4500;line-height:1.45';
const card = (on: boolean): string => 'flex:1;min-width:0;border:1px solid ' + (on ? '#CDB4E6' : '#E4E1D9') + ';background:' + (on ? '#F7F1FC' : '#FAFAF8') + ';border-radius:12px;padding:10px 12px';
const row = 'display:flex;gap:12px;padding:7px 0;border-top:1px solid #F1EFE9;font-size:13px';
</script>

<template>
  <div id="bkvue-upgvan-ov" class="la-modal" style="position:fixed;inset:0;z-index:9000;background:rgba(20,24,22,.42);display:flex;align-items:center;justify-content:center;padding:20px">
    <div v-if="form.view === 'form'" style="background:#fff;border-radius:16px;width:min(540px,96vw);max-height:92vh;overflow:auto;box-shadow:0 18px 50px rgba(0,0,0,.28);font-family:'DM Sans',sans-serif">
      <div style="padding:16px 20px;border-bottom:1px solid #EFECE4"><div style="font-size:15px;font-weight:800;color:#4A1D6E">&#10548; {{ tr('Upgrade ทั้งคัน') }} &middot; {{ tr('กรุ๊ป') }} {{ form.g }}</div>
        <div style="font-size:11.5px;color:#8a8a82;margin-top:3px">&#128656; <b>{{ form.vanName || tr('ยังไม่เลือกรถ') }}</b> &middot; {{ v.m.length }} {{ tr('ใบ') }} &middot; <b>{{ v.pax }} pax</b> &middot; {{ form.date }} &middot; {{ tr('จาก') }} <b>{{ v.fromName }}</b>{{ v.dFrom ? ' ' + v.dFrom : '' }} &middot; &#9875; {{ v.fromPierName }}</div></div>
      <div style="padding:16px 20px;display:flex;flex-direction:column;gap:12px">
        <div><div :style="lbl">{{ tr('ไปโปรแกรม') }}</div><div style="display:flex;flex-direction:column;gap:6px">
          <div v-if="form.targets === null" style="padding:14px;text-align:center;color:#8a8a82;font-size:12.5px">กำลังโหลด…</div>
          <template v-else-if="v.piers.length">
            <div v-for="p in v.piers" :key="p.pier" :data-upgvan-pier="p.pier" style="display:flex;flex-direction:column;gap:6px">
              <div style="display:flex;align-items:center;gap:7px;margin-top:4px"><span :style="'font-size:11.5px;font-weight:800;color:' + (p.same ? '#0F6E56' : '#8A5B00')">&#9875; {{ p.name }}</span>
                <span :style="'font-size:9.5px;font-weight:800;border-radius:6px;padding:1px 7px;background:' + (p.same ? '#DCF4E8' : '#FBF0DD') + ';color:' + (p.same ? '#0C6B47' : '#7A4A00')">{{ p.same ? tr('ท่าเดียวกัน · รถคันเดิมไปได้') : tr('ต่างท่า · รถต้องวิ่งอีกท่า เช็คเวลาก่อน') }}</span></div>
              <label v-for="x in p.rows" :key="x.rid" :data-upgvan-to="x.rid" :style="'display:flex;align-items:center;gap:10px;padding:9px 11px;border:1px solid ' + (x.on ? '#6B289A' : '#E4E1D9') + ';background:' + (x.on ? '#F7F1FC' : (x.full ? '#FAFAF8' : '#fff')) + ';border-radius:10px;cursor:' + (x.full ? 'not-allowed' : 'pointer') + ';opacity:' + (x.full ? '.6' : '1')">
                <input type="radio" name="bkvue-upgvan-to" :value="x.rid" :checked="x.on" :disabled="x.full" style="accent-color:#6B289A" @change="emit('set', 'to', x.rid)">
                <span style="flex:1;min-width:0"><span style="font-weight:700;font-size:13px">{{ x.name }}</span><span v-if="x.dep" style="margin-left:6px;font-size:10.5px;color:#8a8a82;font-family:'DM Mono',monospace">{{ tr('ออก') }} {{ x.dep }}</span></span>
                <span :style="'font-size:11px;font-family:\'DM Mono\',monospace;color:' + (x.full ? '#A32D2D' : '#0F6E56') + ';white-space:nowrap'">{{ x.free == null ? '-' : x.free + ' ' + tr('ว่าง') + (x.on ? ' → ' + (x.free - v.pax) : '') }}</span></label>
            </div>
          </template>
          <div v-else style="padding:14px;text-align:center;color:#A32D2D;font-size:12.5px">{{ tr('วันนี้ไม่มีโปรแกรมอื่นที่มีเรือวิ่ง') }}</div>
        </div></div>
        <div v-if="v.math" data-upgvan-math="1" style="display:flex;gap:8px;flex-wrap:wrap">
          <div style="flex:1;min-width:140px;border:1px solid #E4E1D9;border-radius:10px;padding:8px 11px;background:#FAFAF8"><div style="font-size:9.5px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:#8a8a82">{{ v.math.from }} &middot; {{ tr('ตอนนี้') }}</div><div style="font-size:13px;font-weight:800;margin-top:2px">{{ v.math.now }} {{ tr('คน') }} <span style="font-weight:600;color:#8a8a82">&middot; {{ tr('วางเรือ') }} {{ v.math.nBoats }} {{ tr('ลำ') }} &middot; {{ tr('ใช้อย่างน้อย') }} {{ fx(v.math.needNow) }}</span></div></div>
          <div style="flex:1;min-width:140px;border:1px solid #CDB4E6;border-radius:10px;padding:8px 11px;background:#F7F1FC"><div style="font-size:9.5px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:#6B289A">{{ tr('หลังย้ายคันนี้') }}</div><div style="font-size:13px;font-weight:800;margin-top:2px;color:#3E1563">{{ v.math.left }} {{ tr('คน') }} <span style="font-weight:600;color:#6B289A">&middot; {{ tr('ใช้อย่างน้อย') }} <b :data-upgvan-need="v.math.needAfter">{{ fx(v.math.needAfter) }}</b></span></div></div>
        </div>
        <div v-if="v.timeWarn" data-upgvan-timewarn="1" :style="warn + ';font-size:12px'"><span aria-hidden="true" style="font-size:15px">&#9888;</span><span><b>{{ tr('เวลาออกเรือไม่เท่ากัน') }}</b> &middot; {{ v.fromName }} {{ v.dFrom }} &rarr; {{ v.toName }} {{ v.dTo }}<br>{{ tr('ตั้งเวลารับใหม่ให้ทั้งคันด้านล่าง แล้วแจ้งลูกค้า/คนขับ') }}</span></div>
        <div style="display:flex;gap:10px;flex-wrap:wrap">
          <div style="flex:1;min-width:150px"><div :style="lbl">{{ tr('เวลารับทั้งคัน') }}</div>
            <input id="bkvue-upgvan-pick" type="text" :value="form.pick" :placeholder="tr('เหมือนเดิม')" :style="'width:100%;border:1px solid ' + ((form.pick || '') !== (form.pick0 || '') ? '#6B289A' : '#E4E1D9') + ';border-radius:9px;padding:9px 11px;font-size:14px;font-weight:700;font-family:\'DM Mono\',monospace;box-sizing:border-box'" @input="(e) => emit('set', 'pick', val(e))">
            <div style="font-size:10.5px;color:#8a8a82;margin-top:4px">{{ tr('ตอนนี้') }} {{ form.pick0 || '-' }} &middot; {{ tr('เปลี่ยนแล้วใช้กับทุกใบในคัน') }}</div></div>
          <div style="width:150px"><div :style="lbl">{{ tr('เก็บเพิ่ม/ใบ (บาท)') }}</div>
            <input id="bkvue-upgvan-charge" type="number" min="0" :value="form.charge" placeholder="0" style="width:100%;border:1px solid #E4E1D9;border-radius:9px;padding:9px 11px;font-size:15px;font-weight:700;font-family:'DM Mono',monospace;box-sizing:border-box" @input="(e) => emit('set', 'charge', val(e))">
            <div style="font-size:10.5px;color:#8a8a82;margin-top:4px">{{ tr('บริษัทย้ายเอง = 0') }}</div></div>
        </div>
        <div><div :style="lbl">{{ tr('เหตุผล') }}</div>
          <input id="bkvue-upgvan-reason" type="text" :value="form.reason" :placeholder="tr('เช่น ลดเรือ Speed เหลือ 3 ลำ')" style="width:100%;border:1px solid #E4E1D9;border-radius:9px;padding:9px 11px;font-size:13px;box-sizing:border-box;font-family:inherit" @input="(e) => emit('set', 'reason', val(e))"></div>
        <div style="font-size:11px;color:#8a8a82;line-height:1.5">{{ tr('ราคาใบจองไม่เปลี่ยน ยึดราคาที่จองไว้ · รถคันเดิม ลำดับรับเดิม ไปเปิดเป็นกรุ๊ปใหม่ใต้โปรแกรมปลายทาง · เรือที่จัดไว้ถูกล้าง ต้องจัดเรือใหม่ในโปรแกรมปลายทาง · ย้อนกลับได้ทั้งคันที่หัวกรุ๊ปฝั่งปลายทาง') }}</div>
      </div>
      <div style="padding:12px 20px 18px;display:flex;gap:9px;justify-content:flex-end">
        <button type="button" style="border:1px solid #E4E1D9;background:#fff;color:#5F5E5A;border-radius:9px;padding:9px 16px;font-size:12.5px;font-weight:700;cursor:pointer;font-family:inherit" @click="emit('close')">{{ tr('ยกเลิก') }}</button>
        <button type="button" data-upgvan-go="1" style="border:none;background:#6B289A;color:#fff;border-radius:9px;padding:9px 20px;font-size:12.5px;font-weight:700;cursor:pointer;font-family:inherit" @click="emit('next')">{{ tr('Upgrade ทั้งคัน') }}</button>
      </div>
    </div>
    <div v-else data-upg-confirm="1" role="dialog" aria-modal="true" style="background:#fff;border-radius:16px;width:min(540px,96vw);max-height:92vh;overflow:auto;box-shadow:0 18px 50px rgba(0,0,0,.28);font-family:'DM Sans',sans-serif">
      <div style="padding:16px 20px;border-bottom:1px solid #EFECE4"><div style="font-size:15px;font-weight:800;color:#4A1D6E">&#10548; {{ tr('ยืนยัน Upgrade ทั้งคัน') }}</div>
        <div style="font-size:11.5px;color:#8a8a82;margin-top:3px">{{ tr('ตรวจอีกครั้งก่อนย้าย') }}</div></div>
      <div style="padding:16px 20px;display:flex;flex-direction:column;gap:12px">
        <div style="display:flex;align-items:stretch;gap:8px">
          <template v-for="(c, j) in ([[tr('จากโปรแกรม'), v.fromName, v.fromPierName, v.dFrom, false], [tr('ไปโปรแกรม'), v.toName, v.toPierName, v.dTo, true]] as [string, string, string, string, boolean][])" :key="c[0]">
          <div v-if="j === 1" aria-hidden="true" style="align-self:center;font-size:18px;color:#6B289A;font-weight:800">&rarr;</div>
          <div :style="card(c[4])">
            <div :style="'font-size:10px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:' + (c[4] ? '#6B289A' : '#8a8a82')">{{ c[0] }}</div>
            <div :style="'font-size:14px;font-weight:800;line-height:1.3;margin-top:3px;color:' + (c[4] ? '#3E1563' : '#5F5E5A')">{{ c[1] }}{{ c[3] ? ' ' : '' }}<span v-if="c[3]" style="font-size:11px;font-weight:600;color:#8a8a82;font-family:'DM Mono',monospace">{{ c[3] }}</span></div>
            <div style="margin-top:6px"><span :style="'font-size:10.5px;font-weight:800;border-radius:6px;padding:2px 8px;background:' + (c[4] && v.fromPier !== v.toPier ? '#FBF0DD' : '#EEF2F1') + ';color:' + (c[4] && v.fromPier !== v.toPier ? '#7A4A00' : '#3F5B52')">&#9875; {{ c[2] }}</span></div>
          </div>
          </template>
        </div>
        <div v-if="v.fromPier !== v.toPier" data-upg-diffpier="1" :style="warn + ';font-size:12.5px'"><span aria-hidden="true" style="font-size:15px">&#9888;</span><span><b>{{ tr('ต่างท่า · รถต้องวิ่งอีกท่า') }}</b><br>{{ tr('เช็คเวลารับกับคนขับก่อนยืนยัน') }}</span></div>
        <div v-if="v.dFrom && v.dTo && v.dFrom !== v.dTo && !v.pickChanged" data-upgvan-timewarn="1" :style="warn + ';font-size:12.5px'"><span aria-hidden="true" style="font-size:15px">&#9888;</span><span><b>{{ tr('เวลาออกเรือไม่เท่ากัน แต่ยังใช้เวลารับเดิม') }}</b><br>{{ tr('ถ้าต้องเลื่อน กดกลับไปแก้แล้วตั้งเวลารับใหม่') }}</span></div>
        <div>
          <div :style="row"><span style="width:96px;flex-shrink:0;color:#8a8a82">{{ tr('รถ') }}</span><span style="flex:1;min-width:0;font-weight:700;color:#2C2C2A">&#128656; {{ v.vanName }} <span style="font-weight:600;color:#8a8a82">&middot; {{ tr('กรุ๊ป') }} {{ form.g }} &rarr; {{ tr('กรุ๊ปใหม่ใต้') }} {{ v.toName }}</span></span></div>
          <div :style="row"><span style="width:96px;flex-shrink:0;color:#8a8a82">{{ tr('ลูกค้า') }}</span><span style="flex:1;min-width:0;font-weight:700;color:#2C2C2A">{{ v.m.length }} {{ tr('ใบ') }} <span style="font-weight:600;color:#8a8a82">&middot; {{ v.pax }} pax</span><div style="margin-top:4px"><span v-for="x in v.m" :key="x.bkId" style="display:inline-block;background:#F3F1EB;border-radius:6px;padding:2px 7px;margin:2px 3px 0 0;font-size:11.5px;font-weight:600">{{ x.lead }} <span style="color:#8a8a82">{{ x.pax }}</span></span></div></span></div>
          <div :style="row"><span style="width:96px;flex-shrink:0;color:#8a8a82">{{ tr('วันที่เดินทาง') }}</span><span style="flex:1;min-width:0;font-weight:700;color:#2C2C2A">{{ form.date }}</span></div>
          <div :style="row"><span style="width:96px;flex-shrink:0;color:#8a8a82">{{ tr('เวลารับ') }}</span><span style="flex:1;min-width:0;font-weight:700;color:#2C2C2A"><template v-if="v.pickChanged"><span style="color:#6B289A">{{ form.pick.trim() || '-' }}</span> <span style="font-weight:600;color:#8a8a82">({{ tr('เดิม') }} {{ form.pick0 || '-' }})</span></template><span v-else style="font-weight:600;color:#8a8a82">{{ tr('เหมือนเดิม') }} {{ form.pick0 || '-' }}</span></span></div>
          <div :style="row"><span style="width:96px;flex-shrink:0;color:#8a8a82">{{ tr('เก็บเพิ่ม') }}</span><span style="flex:1;min-width:0;font-weight:700;color:#2C2C2A"><span v-if="v.charge > 0" style="color:#7A4A00">&#3647;{{ v.charge.toLocaleString() }} / {{ tr('ใบ') }}</span><span v-else style="font-weight:600;color:#8a8a82">{{ tr('ไม่เก็บ') }}</span></span></div>
          <div :style="row"><span style="width:96px;flex-shrink:0;color:#8a8a82">{{ tr('เหตุผล') }}</span><span style="flex:1;min-width:0;font-weight:700;color:#2C2C2A">{{ form.reason.trim() }}</span></div>
        </div>
        <div style="font-size:11.5px;color:#8a8a82;line-height:1.5">{{ tr('กดยืนยันแล้ว ที่นั่งทุกใบย้ายไปโปรแกรมใหม่ทันที · รถคันเดิม ลำดับรับเดิม · เรือเดิมถูกล้าง ต้องจัดเรือใหม่ในโปรแกรมปลายทาง') }}</div>
      </div>
      <div style="padding:12px 20px 18px;display:flex;gap:9px;justify-content:flex-end">
        <button type="button" data-upg-back="1" style="border:1px solid #E4E1D9;background:#fff;color:#5F5E5A;border-radius:9px;padding:10px 16px;min-height:40px;font-size:12.5px;font-weight:700;cursor:pointer;font-family:inherit" @click="emit('back')">&larr; {{ tr('กลับไปแก้') }}</button>
        <button type="button" data-upgvan-do="1" :disabled="busy" style="border:none;background:#6B289A;color:#fff;border-radius:9px;padding:10px 20px;min-height:40px;font-size:12.5px;font-weight:800;cursor:pointer;font-family:inherit" @click="emit('apply')">{{ tr('ยืนยัน Upgrade ทั้งคัน') }}</button>
      </div>
    </div>
  </div>
</template>
