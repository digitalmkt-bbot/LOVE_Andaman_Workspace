<!-- §vue7e · "⛵ ออกเรือแล้วกลับเข้าท่า" (legacy tbOpen / tbPick / tbSave / tbRemove, 08-app.js §turnBack): the reason, a note, the money
     agreement with its % / ฿ / note. Markup, ids and words are legacy's; its stylesheet is the check-in sheet's (#ck-bk-style, 08-app.js §ckBack),
     which legacy puts in the page for every screen. Save / ถอนรายการ emit to the tab, which sends them as ops/36 does (dayActs.ts);
     the dialog stays open on a refusal, as legacy's. -->
<script setup lang="ts">
import type { TbForm } from './dayActs';
import { TB_REASON } from './dayActs';

defineProps<{ form: TbForm; head: string; has: boolean; busy: boolean }>();
const emit = defineEmits<{ (e: 'close'): void; (e: 'save'): void; (e: 'remove'): void }>();
const MONEY: [string, string, string][] = [
  ['pending', 'รอตกลง', 'ยังไม่ได้คุย · ป้ายจะเตือนจนกว่าจะเลือก'], ['full', 'เก็บเต็ม 100%', 'ออกเรือแล้ว · ลูกค้าเลือกกลับเอง'],
  ['refund', 'คืนเงินบางส่วน', 'ระบุ % หรือจำนวนเงินด้านล่าง'], ['resched', 'ไปใหม่วันอื่น', 'จองใบใหม่อ้างใบนี้ · ราคาตามตกลง'], ['other', 'อื่นๆ ตามตกลง', 'ระบุในหมายเหตุ'],
];
const REASONS = ['weather', 'boat', 'guest', 'other'];
</script>

<template>
  <div id="ck-reason-ov" class="ck-ovl" data-vue-tb="1" @click.self="emit('close')"><div class="ck-dlg">
    <div class="ck-dh"><div><div class="t1">&#9973; ออกเรือแล้วกลับเข้าท่า</div>
      <div class="t2">{{ head }}</div></div>
      <button class="x" @click="emit('close')">&times;</button></div>
    <div class="ck-db">
      <div class="ck-fn" style="margin-bottom:8px">คนยัง<b>นับว่าขึ้นเรือ</b> (น้ำมัน · ลูกเรือ · ใบงาน เกิดแล้ว) · ไม่ใช่ No-show · ใบจะติดป้ายส้มให้เซลล์/บัญชีตามเรื่องเงิน</div>
      <div class="lb">สาเหตุ</div><div id="tb-reason" class="ck-bkopt"><button v-for="k in REASONS" :key="k" type="button" :class="{ on: form.reason === k }" @click="form.reason = k"><div class="o1">{{ TB_REASON[k] }}</div></button></div>
      <input id="tb-note" v-model="form.note" class="ck-inp" type="text" placeholder="เช่น ออก 08:30 กลับเข้าท่า 09:15 · คลื่น 2 ม. · ลูกค้าตัดสินใจเอง">
      <div class="lb" style="margin-top:10px">เรื่องเงิน (ตามที่ตกลงกับเอเจนต์/ลูกค้า)</div><div id="tb-money" class="ck-bkopt"><button v-for="m in MONEY" :key="m[0]" type="button" :class="{ on: form.money === m[0] }" @click="form.money = m[0]"><div class="o1">{{ m[1] }}</div><div class="o2">{{ m[2] }}</div></button></div>
      <div style="display:flex;gap:8px;margin-top:6px"><input id="tb-pct" v-model="form.pct" class="ck-inp" type="number" min="0" max="100" step="1" placeholder="คืน %" style="width:90px">
        <input id="tb-amt" v-model="form.amt" class="ck-inp" type="number" min="0" step="1" placeholder="หรือ ฿" style="width:120px">
        <input id="tb-mnote" v-model="form.mnote" class="ck-inp" type="text" placeholder="หมายเหตุเรื่องเงิน · ใครตกลง" style="flex:1"></div>
    </div>
    <div class="ck-df"><button v-if="has" class="c" style="color:#A32D2D" :disabled="busy" @click="emit('remove')">ถอนรายการ</button><button class="c" @click="emit('close')">ยกเลิก</button>
      <button class="k" :disabled="busy" @click="emit('save')">บันทึก</button></div>
  </div></div>
</template>
