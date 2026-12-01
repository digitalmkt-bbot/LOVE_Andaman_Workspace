<!-- §vue7f · ✂ "แยกคนไปอีกคัน" (legacy bookingV2VanSplit → bookingV2SplitRender / SplitSet / SplitAll / SplitClose, booking/*.js):
     how many of each type move off the main part to a new van part. Markup, inline styles and words are legacy's (#bk-split-modal).
     แยก N คน emits to the tab, which sends it as ops/34 bookingV2SplitApply does (editWrites.ts vanSplit); the dialog stays open on a refusal. -->
<script setup lang="ts">
import { computed } from 'vue';
import { PAX_LBL, SPLIT_KEYS, splitView, type Heads4, type SplitForm, type SplitKey } from './editors';

const props = defineProps<{ form: SplitForm; busy: boolean }>();
const emit = defineEmits<{ (e: 'close'): void; (e: 'set', k: SplitKey, v: string | number): void; (e: 'apply'): void }>();
const sv = computed(() => splitView(props.form));
const sides = computed((): [string, Heads4, string][] => [['คันเดิม', sv.value.keep, '#0F6E56'], ['คันใหม่', props.form.mv, '#5B289A']]);
const tot = (o: Heads4): number => o.ad + o.chd + o.inf + o.foc;
const inStyle = (k: SplitKey): string => {
  const cap = +props.form.pool[k] || 0, v = +props.form.mv[k] || 0;
  return 'width:100%;box-sizing:border-box;min-width:0;text-align:center;font-size:17px;font-weight:800;font-family:inherit;'
    + 'color:' + (v ? '#5B289A' : '#c4c1b8') + ';border:1.5px solid ' + (v ? '#C7B8E8' : '#e5e5e5') + ';border-radius:9px;padding:8px 2px;'
    + 'background:' + (v ? '#F6F2FE' : (cap ? '#fff' : '#faf9f7'));
};
</script>

<template>
  <div id="bkvue-split-modal" style="position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:900;display:flex;align-items:center;justify-content:center;padding:20px" @click.self="emit('close')">
    <div style="background:#fff;border-radius:16px;width:430px;max-width:100%;box-shadow:0 24px 70px rgba(0,0,0,.3);overflow:hidden;font-family:inherit">
      <div style="padding:15px 18px;border-bottom:1px solid #eee;display:flex;align-items:center;justify-content:space-between;gap:10px">
        <div style="min-width:0">
          <div style="font-size:15px;font-weight:800;color:#1B2A55">&#9986; {{ form.again ? 'แยกคนเพิ่ม' : 'แยกคนไปอีกคัน' }}</div>
          <div style="font-size:11.5px;color:#8a8a82;margin-top:1px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">{{ form.lead }} · {{ form.again ? 'ส่วนแรกเหลือ ' : 'ทั้งหมด ' }}{{ sv.tot }} คน</div>
        </div>
        <button style="background:transparent;border:none;font-size:20px;color:#999;cursor:pointer;line-height:1;flex:none" @click="emit('close')">&times;</button>
      </div>
      <div style="padding:16px 18px">
        <div style="font-size:11px;font-weight:700;color:#8a7db0;letter-spacing:.04em;margin-bottom:8px">ย้ายไปคันใหม่กี่คน · แยกตามประเภท</div>
        <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px">
          <div v-for="k in SPLIT_KEYS" :key="k" style="text-align:center">
            <div style="font-size:10px;font-weight:800;letter-spacing:.06em;color:#8a7db0">{{ PAX_LBL[k] }}</div>
            <div style="font-size:9.5px;color:#b4b2a9;margin-bottom:4px">มี {{ form.pool[k] }}</div>
            <input type="number" min="0" :max="form.pool[k]" :value="form.mv[k]" :disabled="!form.pool[k]" :data-split="k" :style="inStyle(k)" @input="(e) => emit('set', k, (e.target as HTMLInputElement).value)">
            <button v-if="form.pool[k]" style="margin-top:3px;width:100%;border:none;background:transparent;font-size:9.5px;color:#8a7db0;cursor:pointer;font-family:inherit" @click="emit('set', k, form.pool[k])">ทั้งหมด</button>
            <div v-else style="height:17px"></div>
          </div>
        </div>
        <div style="display:flex;gap:9px;margin-top:14px">
          <div v-for="s in sides" :key="s[0]" :style="'flex:1;background:' + s[2] + '0D;border:1px solid ' + s[2] + '33;border-radius:10px;padding:9px 11px'">
            <div :style="'font-size:10px;font-weight:700;color:' + s[2] + ';letter-spacing:.04em'">{{ s[0] }}</div>
            <div style="font-size:20px;font-weight:800;color:#1B2A55;line-height:1.2;margin-top:1px">{{ tot(s[1]) }} <span style="font-size:12px;font-weight:600;color:#8a8a82">คน</span></div>
            <div style="font-size:10.5px;color:#6b7280;margin-top:2px">{{ sv.line(s[1]) }}</div>
          </div>
        </div>
        <div v-if="sv.warn" style="margin-top:10px;padding:8px 10px;border-radius:8px;background:#FDF3E4;border:1px solid #F0D8A8;font-size:11px;color:#8a5500;line-height:1.5">&#9888; {{ sv.warn }}จะมีเด็ก/ทารก แต่ไม่มีผู้ใหญ่ไปด้วยเลย</div>
        <div v-if="!sv.can && sv.n > 0" style="margin-top:10px;padding:8px 10px;border-radius:8px;background:#FDECEA;border:1px solid #F5C9C4;font-size:11px;color:#A32D2D">แยกได้ 1 ถึง {{ sv.tot - 1 }} คน · ต้องเหลือคนไว้คันเดิมอย่างน้อย 1</div>
      </div>
      <div style="padding:12px 18px;border-top:1px solid #eee;display:flex;gap:9px;justify-content:flex-end;background:#FAFBF9">
        <button style="background:#fff;border:1px solid #ddd;border-radius:9px;padding:8px 16px;font-size:12.5px;font-weight:600;color:#555;cursor:pointer;font-family:inherit" @click="emit('close')">ยกเลิก</button>
        <button data-split="apply" :disabled="!sv.can || busy" :style="'background:' + (sv.can ? '#5B289A' : '#d8d5cf') + ';border:none;border-radius:9px;padding:8px 18px;font-size:12.5px;font-weight:700;color:#fff;cursor:' + (sv.can ? 'pointer' : 'not-allowed') + ';font-family:inherit'" @click="emit('apply')">แยก {{ sv.n }} คน &rarr;</button>
      </div>
    </div>
  </div>
</template>
