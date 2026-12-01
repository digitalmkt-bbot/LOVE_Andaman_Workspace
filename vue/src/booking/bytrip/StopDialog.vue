<!-- §vue7f · the van stop form (legacy #vanstop-modal in allotment_v2.html, vsOpen / vsEditOpen / vsSubmit / vsDelGo in 08-app.js §vanStop):
     a guide riding along or something to pick up, on a group's van. Markup, classes and words are legacy's (its ids are left out, so
     legacy's own form keeps its ids to itself). บันทึก / ลบจุดแวะ emit to the tab, which sends them as ops/35 does (editWrites.ts);
     the form stays open on a refusal, with what was typed. -->
<script setup lang="ts">
import { computed } from 'vue';
import type { StopForm } from './editors';

const props = defineProps<{ form: StopForm; areas: { label: string; areas: { id: string; name: string }[] }[]; busy: boolean }>();
const emit = defineEmits<{ (e: 'close'): void; (e: 'save'): void; (e: 'remove'): void }>();
const f = computed(() => props.form);
const v = (e: Event): string => (e.target as HTMLInputElement | HTMLSelectElement).value;
/** legacy vsPaySet('paywho', 'office'): a transfer to the office is paid by transfer */
function payWho(w: 'pier' | 'driver' | 'office'): void { f.value.payWho = w; if (w === 'office') f.value.payMethod = 'transfer'; }
</script>

<template>
  <div class="modal-overlay open" data-vue-vs="1" @click.self="emit('close')">
    <div class="modal" style="max-width:430px">
      <div class="modal-hd">
        <div class="modal-icon" style="background:#0E7490">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2"><circle cx="12" cy="10" r="3" /><path d="M12 2a8 8 0 00-8 8c0 5.4 8 12 8 12s8-6.6 8-12a8 8 0 00-8-8z" /></svg>
        </div>
        <div><div class="modal-title" data-vs="title">{{ f.id ? 'แก้ไขจุดแวะ' : 'เพิ่มจุดแวะ' }}</div><div class="modal-sub" data-vs="sub">{{ f.date }}{{ f.routeName ? ' · ' + f.routeName : '' }}</div></div>
        <button class="modal-close" @click="emit('close')">×</button>
      </div>
      <div class="modal-body">
        <div class="form-row"><label class="form-label">ชนิด</label>
          <div style="display:flex;gap:6px;flex-wrap:wrap" data-vs="kind">
            <div class="loc-pill" :class="{ on: f.kind === 'staff' }" @click="f.kind = 'staff'">&#128100; คนติดรถ</div>
            <div class="loc-pill" :class="{ on: f.kind === 'cargo' }" @click="f.kind = 'cargo'">&#128230; ของ</div>
          </div>
        </div>
        <div class="form-row"><label class="form-label">ขาที่รถต้องแวะ</label>
          <div style="display:flex;gap:6px;flex-wrap:wrap" data-vs="leg">
            <div class="loc-pill" :class="{ on: f.leg === 'out' }" @click="f.leg = 'out'">&#8594; ขาไป</div>
            <div class="loc-pill" :class="{ on: f.leg === 'ret' }" @click="f.leg = 'ret'">&#8617; ขากลับ</div>
            <div class="loc-pill" :class="{ on: f.leg === 'both' }" @click="f.leg = 'both'">&#8646; ไป-กลับ</div>
          </div>
        </div>
        <div class="form-row"><label class="form-label">รายละเอียด <span style="color:var(--red)">*</span></label>
          <input type="text" data-vs="label" :value="f.label" placeholder="เช่น ไกด์ สมชาย / รับเสื้อชูชีพ 20 ตัว" @input="(e) => (f.label = v(e))"></div>
        <div class="form-2">
          <div v-show="f.kind !== 'cargo'" class="form-row"><label class="form-label">จำนวนคน <span style="color:var(--red)">*</span></label>
            <input type="number" data-vs="pax" :value="f.pax" min="1" @input="(e) => (f.pax = v(e))"></div>
          <div class="form-row"><label class="form-label">เวลาแวะ</label><input type="text" data-vs="time" :value="f.time" placeholder="07:15" @input="(e) => (f.time = v(e))"></div>
        </div>
        <div class="form-row"><label class="form-label">จุดแวะ <span style="color:var(--red)">*</span></label>
          <input type="text" data-vs="place" :value="f.place" placeholder="เช่น ออฟฟิศ ถลาง" @input="(e) => (f.place = v(e))"></div>
        <div class="form-2">
          <div class="form-row"><label class="form-label">พื้นที่รับ</label>
            <select data-vs="area" :value="f.areaId" @change="(e) => (f.areaId = v(e))"><option value="">— ไม่ระบุ —</option>
              <optgroup v-for="g in areas" :key="g.label" :label="g.label"><option v-for="a in g.areas" :key="a.id" :value="a.id">{{ a.name }}</option></optgroup>
            </select></div>
          <div class="form-row"><label class="form-label">เบอร์ติดต่อ</label><input type="text" data-vs="phone" :value="f.phone" placeholder="089-xxx-xxxx" @input="(e) => (f.phone = v(e))"></div>
        </div>
        <div class="form-row"><label class="form-label">หมายเหตุให้คนขับ</label>
          <input type="text" data-vs="note" :value="f.note" placeholder="เช่น ไปประจำเรือที่ท่า ไม่ลงเรือ" @input="(e) => (f.note = v(e))"></div>
        <div class="form-row"><label class="form-label">เก็บเงิน</label>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center" data-vs="payon">
            <div class="loc-pill" :class="{ on: !f.payOn }" data-v="0" @click="f.payOn = false">ไม่เก็บ</div>
            <div class="loc-pill" :class="{ on: f.payOn }" data-v="1" @click="f.payOn = true">&#3647; เก็บเงิน</div>
          </div>
        </div>
        <div v-show="f.payOn">
          <div class="form-2">
            <div class="form-row"><label class="form-label">ยอด (บาท) <span style="color:var(--red)">*</span></label><input type="number" data-vs="payamt" :value="f.payAmt" min="0" placeholder="เช่น 300" @input="(e) => (f.payAmt = v(e))"></div>
            <div class="form-row"><label class="form-label">ใครเก็บ</label>
              <div style="display:flex;gap:6px;flex-wrap:wrap" data-vs="paywho">
                <div class="loc-pill" :class="{ on: f.payWho === 'pier' }" data-v="pier" @click="payWho('pier')">หน้าท่า</div>
                <div class="loc-pill" :class="{ on: f.payWho === 'driver' }" data-v="driver" @click="payWho('driver')">คนขับ</div>
                <div class="loc-pill" :class="{ on: f.payWho === 'office' }" data-v="office" @click="payWho('office')">โอนเข้าบริษัท</div>
              </div></div>
          </div>
          <div v-show="f.payWho !== 'office'" class="form-row"><label class="form-label">วิธีรับเงิน</label>
            <div style="display:flex;gap:6px;flex-wrap:wrap" data-vs="paymeth">
              <div class="loc-pill" :class="{ on: f.payMethod === 'cash' }" data-v="cash" @click="f.payMethod = 'cash'">เงินสด</div>
              <div class="loc-pill" :class="{ on: f.payMethod === 'transfer' }" data-v="transfer" @click="f.payMethod = 'transfer'">โอนเงิน</div>
            </div></div>
          <div style="font-size:11.5px;color:#6B7280;margin-top:-4px">ขึ้นใน Travel Summary ของวันนี้ · "หน้าท่า" นับรวมในยอดเงินหน้าท่า · คนขับ/โอน แสดงให้ตามเก็บแต่ไม่นับในลิ้นชัก</div>
        </div>
      </div>
      <div class="modal-footer">
        <button v-if="f.id" class="btn btn-ghost" data-vs="del" style="margin-right:auto;color:#A32D2D" :disabled="busy" @click="emit('remove')">ลบจุดแวะ</button>
        <button class="btn btn-ghost" @click="emit('close')">ยกเลิก</button>
        <button class="btn btn-primary" data-vs="save" :disabled="busy" @click="emit('save')">บันทึก</button>
      </div>
    </div>
  </div>
</template>
