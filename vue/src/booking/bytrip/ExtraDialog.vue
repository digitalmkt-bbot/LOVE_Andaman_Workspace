<!-- §vue7h · "Extra วันเดินทาง" (legacy bookingV2ExtraRender in acctModal's frame): its markup, inline styles and words. The list is the
     server's (GET /v1/bookings/{id}/tour-sales); + เพิ่มรายการ / บันทึกการแก้ไข / ✕ / ✓ emit to the tab, which sends them as ops/36 does (sales.ts). -->
<script setup lang="ts">
import { computed } from 'vue';
import * as S from './sales';
import PayBlock from './PayBlock.vue';

const props = defineProps<{ code: string; list: S.SaleRow[] | null; form: S.ExtraForm; pay: S.PayState; busy: boolean; sellers: string[]; upload: (f: File) => Promise<S.Slip | null> }>();
const emit = defineEmits<{
  (e: 'close'): void; (e: 'form', f: S.ExtraForm): void; (e: 'pay', p: S.PayState): void; (e: 'slip', s: S.Slip): void; (e: 'rmslip', i: number): void;
  (e: 'save'): void; (e: 'edit', s: S.SaleRow): void; (e: 'cancel'): void; (e: 'del', s: S.SaleRow): void; (e: 'collect', s: S.SaleRow): void;
}>();
const fmt = (n: unknown): string => '฿' + S.pckNum(n);
const L = computed(() => props.list || []);
const total = computed(() => S.pckN(L.value.reduce((s, e) => s + (+(e.total || 0) || 0), 0)));
const set = (k: keyof S.ExtraForm, v: string): void => emit('form', { ...props.form, [k]: v });
const meth = (e: S.SaleRow): string => S.saleMethod(e);
const INP = 'width:100%;height:32px;font-size:12px;border:1px solid var(--fd-line);border-radius:7px;padding:2px 8px';
</script>

<template>
  <div id="bkvue-extra" data-vue-extra="1" style="position:fixed;inset:0;z-index:9999;background:rgba(15,20,25,.45);display:flex;align-items:center;justify-content:center;padding:24px" @click.self="emit('close')">
    <div style="background:#fff;border-radius:14px;max-width:560px;width:100%;max-height:88vh;overflow:auto;box-shadow:0 20px 60px rgba(0,0,0,.3)">
      <datalist id="bkvue-sellers"><option v-for="s in sellers" :key="s" :value="s"></option></datalist>
      <div style="padding:16px 20px;border-bottom:1px solid var(--fd-line);display:flex;align-items:center;justify-content:space-between"><div><div style="font-size:15px;font-weight:700">Extra วันเดินทาง · {{ code }}</div><div style="font-size:11px;color:var(--fd-ink-soft)">ขายหน้างาน หรือขายล่วงหน้าแล้วเก็บเงินวันเดินทาง · ไม่เกี่ยวกับเครดิต/บิล agent</div></div><button style="background:transparent;border:none;font-size:20px;color:var(--fd-ink-soft);cursor:pointer" @click="emit('close')">✕</button></div>
      <div style="padding:16px 20px">
        <div v-if="list === null" style="font-size:11.5px;color:var(--fd-ink-soft);font-style:italic;padding:6px 0">กำลังโหลด…</div>
        <template v-else>
          <div v-for="e in L" :key="e.id" data-sale-row="1" :data-sale="e.id" :style="'display:flex;align-items:center;gap:8px;padding:7px 0;border-bottom:0.5px solid var(--fd-line-soft);' + (e.id === form.editId ? 'background:#F0F7FF;border-radius:7px;padding:7px 8px' : (S.saleGot(e) ? '' : 'background:#FDF9F0;border-radius:7px;padding:7px 8px'))">
            <div style="flex:1;min-width:0">
              <div style="font-size:12px">{{ e.service }}{{ (e.qty || 1) > 1 ? ' ×' + e.qty + ' @ ' + fmt(e.unit_price) : '' }}<template v-if="!S.saleGot(e)"> <span style="font-size:9.5px;font-weight:700;color:#8A5300;background:#FBEFD6;border-radius:5px;padding:1px 6px">&#9203; รอเก็บวันเดินทาง</span></template></div>
              <div v-if="(+(e.commission || 0) || 0) || e.seller" style="font-size:10px;color:var(--fd-ink-soft)"><template v-if="+(e.commission || 0) || 0">บริษัท {{ fmt(e.to_company) }} · คอม {{ fmt(e.commission) }}</template><template v-if="e.seller">{{ (+(e.commission || 0) || 0) ? ' · ' : '' }}<b style="color:#854F0B">{{ e.seller }}</b></template><template v-if="meth(e) && meth(e) !== 'cash' && meth(e) !== 'cot'"> · <b style="color:#0C447C">{{ meth(e) === 'card' ? 'บัตร' : 'โอน' }}</b>{{ (+(e.fee || 0) || 0) ? ' (ค่าธรรมเนียม ฿' + S.pckNum(e.fee) + ')' : '' }}<template v-if="!(e.slips || []).length"> <span style="color:#A32D2D">⚠ ยังไม่มีสลิป</span></template></template></div>
            </div>
            <span style="font-size:12px;font-variant-numeric:tabular-nums;font-weight:600">{{ fmt(e.total) }}</span>
            <button v-if="!S.saleGot(e)" data-sale-act="collect" title="เก็บเงินสดแล้ว" style="background:#E8F5EF;border:1px solid #9FCFBB;color:#0F6E56;cursor:pointer;font-size:12px;font-weight:700;border-radius:7px;padding:3px 8px" @click="emit('collect', e)">&#10003;</button>
            <button data-sale-act="edit" title="แก้ไข" style="background:transparent;border:none;color:#185FA5;cursor:pointer;font-size:13px" @click="emit('edit', e)">&#9998;</button>
            <button data-sale-act="del" title="ลบ" style="background:transparent;border:none;color:#A32D2D;cursor:pointer;font-size:13px" @click="emit('del', e)">✕</button>
          </div>
          <div v-if="!L.length" style="font-size:11.5px;color:var(--fd-ink-soft);font-style:italic;padding:6px 0">ยังไม่มีรายการ</div>
        </template>
        <div style="display:flex;align-items:center;justify-content:space-between;margin:8px 0 14px;padding-top:8px;border-top:1px solid var(--fd-line)"><span style="font-size:11px;color:var(--fd-ink-soft)">รวมขายหน้างาน</span><span style="font-size:15px;font-weight:700;font-variant-numeric:tabular-nums;color:#0F6E56">{{ fmt(total) }}</span></div>
        <div style="display:grid;grid-template-columns:2fr 1fr;gap:8px;margin-bottom:8px">
          <div><label style="font-size:10px;color:var(--fd-ink-soft)">เลือกบริการ</label><select id="bkx-preset" :value="form.preset" style="width:100%;height:32px;font-size:12px;font-family:inherit;border:1px solid var(--fd-line);border-radius:7px;padding:2px 6px;background:#fff" @change="emit('form', S.extraPreset(form, +($event.target as HTMLSelectElement).value || 0))"><option v-for="(p, i) in S.EXTRA_PRESETS" :key="i" :value="i">{{ p.name }}</option></select></div>
          <div><label style="font-size:10px;color:var(--fd-ink-soft)">จำนวน</label><input id="bkx-qty" type="number" min="1" :value="form.qty" :style="INP + ';text-align:right'" @input="set('qty', ($event.target as HTMLInputElement).value)"></div>
        </div>
        <div style="display:grid;grid-template-columns:2fr 1fr;gap:8px;margin-bottom:8px">
          <div><label style="font-size:10px;color:var(--fd-ink-soft)">ชื่อรายการ (แก้ได้)</label><input id="bkx-name" type="text" :value="form.name" :style="INP" @input="set('name', ($event.target as HTMLInputElement).value)"></div>
          <div><label style="font-size:10px;color:var(--fd-ink-soft)">ราคา/หน่วย ฿ (ขาย)</label><input id="bkx-price" type="number" min="0" step="0.01" :value="form.price" :style="INP + ';text-align:right'" @input="set('price', ($event.target as HTMLInputElement).value)"></div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px">
          <div><label style="font-size:10px;color:var(--fd-ink-soft)">จ่ายบริษัท ฿ (รวม)</label><input id="bkx-company" type="number" min="0" step="0.01" :value="form.company" title="ยอดที่ต้องส่งคืนบริษัท · ที่เหลือ = คอมมิชชั่นคนขาย" :style="INP + ';text-align:right'" @input="set('company', ($event.target as HTMLInputElement).value)"></div>
          <div><label style="font-size:10px;color:#854F0B">คอมมิชชั่น (= ขาย − บริษัท)</label><div style="height:32px;display:flex;align-items:center;justify-content:flex-end;padding:0 8px;font-size:13px;font-weight:700;font-variant-numeric:tabular-nums;color:#854F0B;background:#FCF8F0;border:1px solid #854F0B33;border-radius:7px"><span id="bkx-comm">{{ fmt(S.extraComm(form)) }}</span></div></div>
        </div>
        <div style="margin:2px 0 12px;padding-top:10px;border-top:1px solid var(--fd-line)">
          <PayBlock host="bkx-pay" :pay="pay" :base="S.extraBase(form)" :upload="upload" @update="(p) => emit('pay', p)" @slip="(s) => emit('slip', s)" @rmslip="(i) => emit('rmslip', i)" />
        </div>
        <div style="margin-bottom:12px"><label style="font-size:10px;color:#854F0B">คนขาย (คอมมิชชั่นของใคร)</label><input id="bkx-seller" list="bkvue-sellers" type="text" :value="form.seller" placeholder="เลือก/พิมพ์ชื่อคนขาย" :style="INP" @input="set('seller', ($event.target as HTMLInputElement).value)"></div>
        <div style="display:flex;justify-content:flex-end;gap:8px">
          <button v-if="form.editId" data-extra="cancel" style="background:#fff;border:1px solid var(--fd-line);color:var(--fd-ink);font-family:inherit;font-size:12px;padding:9px 15px;border-radius:9px;cursor:pointer" @click="emit('cancel')">ยกเลิกแก้ไข</button>
          <button data-extra="save" :disabled="busy" :style="{ background: form.editId ? '#185FA5' : '#0F7A5A', color: '#fff', border: 'none', fontFamily: 'inherit', fontSize: '12px', fontWeight: 600, padding: '9px 18px', borderRadius: '9px', cursor: 'pointer' }" @click="emit('save')">{{ form.editId ? 'บันทึกการแก้ไข' : '+ เพิ่มรายการ' }}</button>
        </div>
      </div>
    </div>
  </div>
</template>
