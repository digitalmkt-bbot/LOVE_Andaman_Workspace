<!-- §vue7h · the pay block of the Extra and upgrade-sale windows (legacy bookingV2ExtraPayRender, its markup, inline styles and words):
     the ways (cash / transfer / card, เก็บวันเดินทาง on the Extra window), "ลูกค้าจ่ายมากกว่า 1 วิธี" with an amount per way, the cash-on-tour
     note, the card fee, the slips (each file goes up first through `upload`, sales.ts uploadSlip; ✕ only takes it off the form). -->
<script setup lang="ts">
import { computed, ref } from 'vue';
import * as S from './sales';

const props = defineProps<{ pay: S.PayState; base: number; host: string; upload: (f: File) => Promise<S.Slip | null> }>();
const emit = defineEmits<{ (e: 'update', p: S.PayState): void; (e: 'slip', s: S.Slip): void; (e: 'rmslip', i: number): void }>();
const P = computed(() => props.pay);
const ways = computed(() => S.payWays(P.value));
const split = computed(() => S.splitOn(P.value));
const sum = computed(() => S.splitSum(P.value));
const diff = computed(() => S.pckN(props.base - sum.value));
const fee = computed(() => S.payFee(P.value, props.base));
const ROW = [['cash', 'เงินสด'], ['transfer', 'โอนเงิน'], ['card', 'บัตรเครดิต']] as const;
const busy = ref(0);
const up = (p: S.PayState): void => emit('update', p);
async function pick(ev: Event): Promise<void> {
  const inp = ev.target as HTMLInputElement; const f = inp.files && inp.files[0]; inp.value = '';
  if (!f) return;
  busy.value++;
  try { const s = await props.upload(f); if (s) emit('slip', s); } finally { busy.value--; }
}
function view(i: number): void {
  try { window.laSlipView?.(P.value.slips.map((s) => ({ id: s.id, name: s.name, mime: s.mime })), 'สลิปของรายการขายเพิ่ม', i); } catch (e) { console.warn('[laVue] slip view failed', e); }
}
</script>

<template>
  <div :id="host" :data-vue-pay-block="host">
    <label style="font-size:10px;color:var(--fd-ink-soft)">วิธีรับเงิน</label>
    <div :style="{ display: ways.length ? 'grid' : 'none', gridTemplateColumns: 'repeat(' + (ways.length > 3 ? 2 : 3) + ',1fr)', gap: '7px', margin: '4px 0 10px' }">
      <button v-for="x in ways" :key="x[0]" type="button" :data-way="x[0]" :style="{ border: '1.5px solid ' + (P.m === x[0] ? '#0F7A5A' : 'var(--fd-line)'), background: P.m === x[0] ? '#E8F5EF' : '#fff', color: P.m === x[0] ? '#0F6E56' : 'var(--fd-ink)', borderRadius: '9px', padding: '7px 4px', cursor: 'pointer', fontFamily: 'inherit', lineHeight: 1.25 }" @click="up(S.setWay(P, x[0]))"><span :style="{ display: 'block', fontSize: '12px', fontWeight: P.m === x[0] ? 700 : 600 }">{{ x[1] }}</span><span :style="{ display: 'block', fontSize: '9.5px', color: P.m === x[0] ? '#0F6E56' : 'var(--fd-ink-soft)', opacity: 0.85 }">{{ x[2] }}</span></button>
    </div>
    <template v-if="P.cot && P.m !== 'cot'">
      <label style="display:flex;align-items:center;gap:7px;font-size:11.5px;color:var(--fd-ink);margin:-4px 0 8px;cursor:pointer"><input type="checkbox" :checked="split" style="accent-color:#0F7A5A" @change="up(S.setSplit(P, ($event.target as HTMLInputElement).checked, base))"> ลูกค้าจ่ายมากกว่า 1 วิธี <span style="color:var(--fd-ink-soft);font-size:10.5px">(เช่น สดส่วนหนึ่ง บัตรส่วนหนึ่ง)</span></label>
      <div v-if="split" style="border:1px solid #BFD3EA;background:#F3F7FC;border-radius:9px;padding:6px 11px 9px;margin-bottom:10px">
        <div v-for="r in ROW" :key="r[0]" style="display:grid;grid-template-columns:1fr 120px 86px;gap:8px;align-items:center;padding:5px 0;border-bottom:0.5px solid #D9E3EF">
          <span :style="{ fontSize: '12.5px', fontWeight: S.pckN(+P.amts[r[0]] || 0) > 0 ? 700 : 500, color: S.pckN(+P.amts[r[0]] || 0) > 0 ? '#0F6E56' : 'var(--fd-ink)' }">{{ r[1] }}<span v-if="r[0] !== 'cash'" style="font-size:9.5px;color:var(--fd-ink-soft);font-weight:500"> · แนบสลิป</span></span>
          <input type="text" inputmode="decimal" :data-bkx="'amt-' + r[0]" :value="P.amts[r[0]]" placeholder="0" :style="{ width: '100%', height: '32px', fontSize: '13px', textAlign: 'right', border: '1px solid ' + (S.pckN(+P.amts[r[0]] || 0) > 0 ? '#0F7A5A' : 'var(--fd-line)'), background: S.pckN(+P.amts[r[0]] || 0) > 0 ? '#F2FBF7' : '#fff', borderRadius: '7px', padding: '2px 8px', fontVariantNumeric: 'tabular-nums' }" @input="up(S.setAmt(P, r[0], ($event.target as HTMLInputElement).value))">
          <button v-if="diff > 0.005 && !(S.pckN(+P.amts[r[0]] || 0) > 0)" type="button" :data-fill="r[0]" style="height:28px;border:1px solid #BFD3EA;background:#fff;color:#15396B;border-radius:7px;font-size:10.5px;cursor:pointer;font-family:inherit;white-space:nowrap" @click="up(S.fillRest(P, r[0], base))">ใส่ที่เหลือ {{ S.pckNum(diff) }}</button><span v-else></span>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:7px;font-size:11.5px">
          <span style="color:var(--fd-ink-soft)">ยอดขาย &#3647;{{ S.pckNum(base) }}</span>
          <b v-if="Math.abs(diff) <= 0.005" style="color:#0F6E56">&#10003; รวม &#3647;{{ S.pckNum(sum) }} ครบ</b>
          <b v-else-if="diff > 0" style="color:#A32D2D">รวม &#3647;{{ S.pckNum(sum) }} · ยังขาด &#3647;{{ S.pckNum(diff) }}</b>
          <b v-else style="color:#A32D2D">รวม &#3647;{{ S.pckNum(sum) }} · เกิน &#3647;{{ S.pckNum(-diff) }}</b>
        </div>
      </div>
    </template>
    <div v-if="P.m === 'cot'" style="display:flex;gap:9px;align-items:flex-start;background:#FDF6E7;border:1px solid #E7CE93;border-radius:9px;padding:9px 11px;margin-bottom:10px"><span style="font-size:13px;line-height:1.2">&#9203;</span><div style="font-size:10.5px;color:#7A4A00;line-height:1.6"><b>ยังไม่ได้รับเงิน</b> · รายการนี้จะไปขึ้นเป็น <b>ยอดที่ต้องเก็บ</b> ที่หน้า เช็คอินหน้าท่า ของวันเดินทาง<br>พอเก็บเงินจริงแล้วให้กด &#10003; ที่รายการ หรือแก้วิธีรับเงินเป็น เงินสด / โอน / บัตร</div></div>
    <div v-if="S.anyCard(P)" style="display:grid;grid-template-columns:1fr 1.6fr;gap:8px;margin-bottom:10px">
      <div><label style="font-size:10px;color:var(--fd-ink-soft)">ค่าธรรมเนียมบัตร %</label><input type="text" inputmode="decimal" data-bkx="pct" :value="String(P.feePct == null ? 0 : P.feePct)" style="width:100%;height:32px;font-size:12px;text-align:right;border:1px solid var(--fd-line);border-radius:7px;padding:2px 8px" @input="up(S.setPct(P, ($event.target as HTMLInputElement).value))"></div>
      <div><label style="font-size:10px;color:#7A4A00">ลูกค้าจ่ายจริง</label><div style="height:32px;display:flex;align-items:center;justify-content:flex-end;gap:8px;padding:0 9px;background:#FCF8F0;border:1px solid #854F0B33;border-radius:7px"><span style="font-size:10px;color:#7A4A00">ค่าธรรมเนียม &#3647;{{ S.pckNum(fee) }}</span><b style="font-size:13.5px;font-variant-numeric:tabular-nums;color:#7A4A00">&#3647;{{ S.pckNum(base + fee) }}</b></div></div>
    </div>
    <template v-if="S.anyNonCash(P)">
      <label style="font-size:10px;color:var(--fd-ink-soft)">สลิป — แนบทีหลังได้</label>
      <div style="margin:4px 0 4px">
        <div v-for="(sp, i) in P.slips" :key="sp.id + '|' + i" data-slip-row="1" style="display:flex;align-items:center;gap:8px;font-size:11.5px;padding:4px 0;border-bottom:0.5px solid var(--fd-line-soft)">
          <span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;cursor:pointer;text-decoration:underline" title="กดเพื่อเปิดดูสลิป" @click.stop="view(i)">&#128206; {{ sp.name || 'slip' }}</span>
          <button type="button" data-slip-rm="1" style="background:transparent;border:none;color:#A32D2D;cursor:pointer;font-size:12px" @click="emit('rmslip', i)">&#10005;</button>
        </div>
        <label style="display:block;border:1.5px dashed var(--fd-line);border-radius:9px;padding:10px;text-align:center;font-size:11.5px;color:var(--fd-ink-soft);cursor:pointer;margin-top:4px">&#128247; ถ่ายรูป / เลือกไฟล์สลิป<input type="file" data-slip-pick="1" accept="image/*,application/pdf" style="display:none" @change="pick"></label>
      </div>
    </template>
  </div>
</template>
