<!-- §vue7h · "⬆ อัพเกรดหน้างาน" (legacy bookingV2UpgradeRender in acctModal's frame): its markup, inline styles and words. The list is the
     booking's upgrades[] as the server answered; + เพิ่มอัพเกรด / บันทึกการแก้ไข / ✕ emit to the tab, which sends them as ops/40 does (sales.ts). -->
<script setup lang="ts">
import { computed } from 'vue';
import * as S from './sales';
import PayBlock from './PayBlock.vue';

const props = defineProps<{ code: string; list: S.UpRow[]; form: S.UpForm; pay: S.PayState; busy: boolean; sellers: string[]; upload: (f: File) => Promise<S.Slip | null> }>();
const emit = defineEmits<{
  (e: 'close'): void; (e: 'form', f: S.UpForm): void; (e: 'pay', p: S.PayState): void; (e: 'slip', s: S.Slip): void; (e: 'rmslip', i: number): void;
  (e: 'save'): void; (e: 'edit', u: S.UpRow): void; (e: 'cancel'): void; (e: 'del', u: S.UpRow): void;
}>();
const fmt = (n: unknown): string => '฿' + S.pckNum(n);
const tot = computed(() => S.upTotals(props.list));
const set = (k: keyof S.UpForm, v: string | boolean): void => emit('form', { ...props.form, [k]: v });
const INP = 'width:100%;height:32px;font-size:12px;border:1px solid var(--fd-line);border-radius:7px;padding:2px 8px';
</script>

<template>
  <div id="bkvue-upsale" data-vue-upsale="1" style="position:fixed;inset:0;z-index:9999;background:rgba(15,20,25,.45);display:flex;align-items:center;justify-content:center;padding:24px" @click.self="emit('close')">
    <div style="background:#fff;border-radius:14px;max-width:560px;width:100%;max-height:88vh;overflow:auto;box-shadow:0 20px 60px rgba(0,0,0,.3)">
      <datalist id="bkvue-sellers-up"><option v-for="s in sellers" :key="s" :value="s"></option></datalist>
      <div style="padding:16px 20px;border-bottom:1px solid var(--fd-line);display:flex;align-items:center;justify-content:space-between"><div><div style="font-size:15px;font-weight:700">&#11014; อัพเกรดหน้างาน · {{ code }}</div><div style="font-size:11px;color:var(--fd-ink-soft)">กำหนดราคาขาย − จ่ายบริษัท = คอมมิชชั่น · สรุปที่ Travel Summary</div></div><button style="background:transparent;border:none;font-size:20px;color:var(--fd-ink-soft);cursor:pointer" @click="emit('close')">✕</button></div>
      <div style="padding:16px 20px">
        <div v-for="u in list" :key="u.id" data-up-row="1" :data-up="u.id" :style="'display:flex;align-items:center;gap:8px;padding:8px 0;border-bottom:0.5px solid var(--fd-line-soft);' + (u.id === form.editId ? 'background:#F0F7FF;border-radius:7px;padding:8px' : '')">
          <div style="flex:1;min-width:0"><div style="font-size:12px;font-weight:600">{{ u.label }} <span v-if="u.collected" style="color:#0F6E56;font-size:10px">&#10003; เก็บแล้ว</span><span v-else style="color:#9A5B00;font-size:10px">รอเก็บ</span></div><div style="font-size:10px;color:var(--fd-ink-soft)">ขาย {{ fmt(u.sell_price) }} · บริษัท {{ fmt(u.to_company) }} · คอม {{ fmt(u.commission) }}<template v-if="u.seller"> · <b style="color:#854F0B">{{ u.seller }}</b></template><template v-if="u.method && u.method !== 'cash'"> · <b style="color:#0C447C">{{ u.method === 'card' ? 'บัตร' : 'โอน' }}</b>{{ (+(u.fee || 0) || 0) ? ' (ค่าธรรมเนียม ฿' + S.pckNum(u.fee) + ')' : '' }}<template v-if="!(u.slips || []).length"> <span style="color:#A32D2D">⚠ ยังไม่มีสลิป</span></template></template></div></div>
          <button data-up-act="edit" title="แก้ไข" style="background:transparent;border:none;color:#185FA5;cursor:pointer;font-size:13px" @click="emit('edit', u)">&#9998;</button>
          <button data-up-act="del" title="ลบ" style="background:transparent;border:none;color:#A32D2D;cursor:pointer;font-size:13px" @click="emit('del', u)">✕</button>
        </div>
        <div v-if="!list.length" style="font-size:11.5px;color:var(--fd-ink-soft);font-style:italic;padding:6px 0">ยังไม่มีรายการอัพเกรด</div>
        <div style="display:flex;align-items:center;justify-content:space-between;margin:8px 0 14px;padding-top:8px;border-top:1px solid var(--fd-line)"><span style="font-size:11px;color:var(--fd-ink-soft)">รวมขาย / คอมมิชชั่น</span><span style="font-size:13px;font-weight:700;font-variant-numeric:tabular-nums"><span style="color:#185FA5">{{ fmt(tot.sell) }}</span> <span style="color:var(--fd-ink-soft);font-weight:400">·</span> <span style="color:#854F0B">คอม {{ fmt(tot.comm) }}</span></span></div>
        <div style="margin-bottom:8px"><label style="font-size:10px;color:var(--fd-ink-soft)">ประเภทอัพเกรด</label><select id="bku-preset" :value="form.preset" style="width:100%;height:32px;font-size:12px;font-family:inherit;border:1px solid var(--fd-line);border-radius:7px;padding:2px 6px;background:#fff" @change="emit('form', S.upPreset(form, +($event.target as HTMLSelectElement).value || 0))"><option v-for="(p, i) in S.UPGRADE_PRESETS" :key="i" :value="i">{{ p }}</option></select></div>
        <div style="margin-bottom:8px"><label style="font-size:10px;color:var(--fd-ink-soft)">ชื่อรายการ (แก้ได้)</label><input id="bku-label" type="text" :value="form.label" :style="INP" @input="set('label', ($event.target as HTMLInputElement).value)"></div>
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-bottom:10px">
          <div><label style="font-size:10px;color:var(--fd-ink-soft)">ราคาขาย ฿ (เก็บลูกค้า)</label><input id="bku-sell" type="number" min="0" step="0.01" :value="form.sell" :style="INP + ';text-align:right;font-weight:700'" @input="set('sell', ($event.target as HTMLInputElement).value)"></div>
          <div><label style="font-size:10px;color:var(--fd-ink-soft)">จ่ายบริษัท ฿</label><input id="bku-company" type="number" min="0" step="0.01" :value="form.company" :style="INP + ';text-align:right'" @input="set('company', ($event.target as HTMLInputElement).value)"></div>
          <div><label style="font-size:10px;color:#854F0B">คอมมิชชั่น (= ส่วนต่าง)</label><div style="height:32px;display:flex;align-items:center;justify-content:flex-end;padding:0 8px;font-size:13px;font-weight:700;font-variant-numeric:tabular-nums;color:#854F0B;background:#FCF8F0;border:1px solid #854F0B33;border-radius:7px"><span id="bku-comm">{{ fmt(S.upComm(form)) }}</span></div></div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px">
          <div><label style="font-size:10px;color:#854F0B">คนขาย (คอมมิชชั่นของใคร)</label><input id="bku-seller" list="bkvue-sellers-up" type="text" :value="form.seller" placeholder="เลือก/พิมพ์ชื่อคนขาย" :style="INP" @input="set('seller', ($event.target as HTMLInputElement).value)"></div>
          <div><label style="font-size:10px;color:var(--fd-ink-soft)">โน้ต</label><input id="bku-note" type="text" :value="form.note" placeholder="โน้ต (ถ้ามี)" :style="INP" @input="set('note', ($event.target as HTMLInputElement).value)"></div>
        </div>
        <div style="margin-bottom:10px"><label style="font-size:12px;display:flex;align-items:center;gap:6px;cursor:pointer"><input id="bku-coll" type="checkbox" :checked="form.coll" style="width:16px;height:16px" @change="set('coll', ($event.target as HTMLInputElement).checked)">เก็บเงินแล้ว</label></div>
        <div style="margin-bottom:12px"><PayBlock host="bku-pay" :pay="pay" :base="S.upBase(form)" :upload="upload" @update="(p) => emit('pay', p)" @slip="(s) => emit('slip', s)" @rmslip="(i) => emit('rmslip', i)" /></div>
        <div style="display:flex;justify-content:flex-end;gap:8px">
          <button v-if="form.editId" data-upsale="cancel" style="background:#fff;border:1px solid var(--fd-line);color:var(--fd-ink);font-family:inherit;font-size:12px;padding:9px 15px;border-radius:9px;cursor:pointer" @click="emit('cancel')">ยกเลิกแก้ไข</button>
          <button data-upsale="save" :disabled="busy" :style="{ background: form.editId ? '#185FA5' : '#0F7A5A', color: '#fff', border: 'none', fontFamily: 'inherit', fontSize: '12px', fontWeight: 600, padding: '9px 18px', borderRadius: '9px', cursor: 'pointer' }" @click="emit('save')">{{ form.editId ? 'บันทึกการแก้ไข' : '+ เพิ่มอัพเกรด' }}</button>
        </div>
      </div>
    </div>
  </div>
</template>
