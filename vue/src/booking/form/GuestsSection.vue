<!-- §vue6b · Guests (legacy's Guests table + bookingV2RenderPassengerRows): the lead (#1, its seat type, ☆ FOC when the trips have FOC
     heads) with phone and email, then one row per other head of the largest trip (syncPassengers: AD → CHD → INF → FOC), each with a
     name and a nationality (the server's list; "+ Add" asks POST /v1/nationalities). A row starred FOC keeps a FOC seat. Vue guesses no
     nationality from a name (no server answer for it): a named guest without one is asked for at save. -->
<script setup lang="ts">
import { computed } from 'vue';
import { useBookingForm } from '../stores/useBookingForm';
import { focTotal } from './body';
import type { FormDraft } from './types';
import NatPicker from './NatPicker.vue';

const f = useBookingForm();
const d = computed(() => f.draft!);
const totFoc = computed(() => focTotal(d.value));
const TS: Record<string, { bg: string; color: string }> = { AD: { bg: '#EEF1F8', color: '#23335F' }, CHD: { bg: '#FBEBD3', color: '#7A4300' }, INF: { bg: '#F3E3EC', color: '#6B2550' }, FOC: { bg: '#DDF1EA', color: '#0B5A43' } };
const ts = (t: string) => TS[t] || TS.AD!;
const ph = (t: string) => (t === 'INF' ? 'Infant' : t === 'CHD' ? 'Child' : t === 'FOC' ? 'FOC' : 'Pax');
function set<K extends keyof FormDraft>(k: K, v: FormDraft[K]) { d.value[k] = v; }
function setNat(code: string) { set('leadNationality', code); f.askQuote(); }
function setPaxName(i: number, v: string) { const p = d.value.passengers[i]; if (p) { p.name = v; f.askQuote(); } }
function setPaxNat(i: number, code: string) { const p = d.value.passengers[i]; if (p) { p.nationality = code; f.askQuote(); } }
const TH = 'padding:8px 6px;text-align:left;font-size:9px;color:var(--ink-soft);font-weight:700;letter-spacing:.08em;text-transform:uppercase';
</script>

<template>
  <div style="background:#fff;border:1px solid #ECEBE6;border-radius:12px;overflow:visible">
    <table class="nbf-gt" style="width:100%;border-collapse:collapse">
      <thead><tr style="background:#F7F7F5;border-radius:12px 12px 0 0">
        <th :style="TH + ';padding-left:14px'">No.</th>
        <th :style="TH">Full name</th>
        <th :style="TH">Nationality</th>
        <th class="nbf-gp" :style="TH">Phone</th>
        <th class="nbf-ge" :style="TH">Email</th>
        <th class="nbf-gg" :style="TH"></th>
      </tr></thead>
      <tbody>
        <tr class="nbf-lead" style="background:var(--bk-navy-50)">
          <td class="nbf-gn" style="padding:8px 6px 8px 14px;vertical-align:middle">
            <div style="font-family:'DM Mono',monospace;font-size:12.5px;color:var(--bk-navy);font-weight:500;line-height:1.1">1</div>
            <div style="background:var(--bk-navy);color:#fff;font-size:9px;font-weight:700;padding:1px 6px;border-radius:4px;letter-spacing:.06em;display:inline-block;margin-top:3px">LEAD</div>
            <div v-if="d.leadType && d.leadType !== 'AD'" class="bkvue-leadtype" :style="{ background: d.leadType === 'FOC' ? '#FCE9B5' : '#E6F1FB', color: d.leadType === 'FOC' ? '#7A5A12' : '#185FA5', fontSize: '9px', fontWeight: 700, padding: '1px 6px', borderRadius: '4px', letterSpacing: '.06em', display: 'inline-block', marginTop: '3px' }">{{ d.leadType }}</div>
            <div v-if="totFoc > 0" class="bkvue-leadfoc" :title="d.leadFoc ? 'Lead เป็น FOC · คลิกเพื่อยกเลิก' : 'ตั้ง Lead เป็น FOC (ฟรี · ไม่ต้องมี Adult)'" :style="{ cursor: 'pointer', fontSize: '13px', lineHeight: 1, marginTop: '3px', color: d.leadFoc ? '#D9A400' : '#cfcabd' }" @click.stop="f.toggleLeadFoc()">{{ d.leadFoc ? '★' : '☆' }} <span style="font-size:9px;color:#8A8F9C;vertical-align:1px;letter-spacing:.04em">FOC</span></div>
          </td>
          <td style="padding:5px 6px"><input class="bkv2-nb-input bkvue-lead" type="text" placeholder="Lead pax name *" :value="d.leadPax" style="padding:8px 10px;font-size:13.5px;width:100%;box-sizing:border-box" @input="set('leadPax', ($event.target as HTMLInputElement).value)"></td>
          <td style="padding:5px 6px"><NatPicker :list="f.nationalities" :value="d.leadNationality" :label="f.natLabel(d.leadNationality)" :add="f.addNationality" @pick="setNat" /></td>
          <td class="nbf-gp" style="padding:5px 6px"><input class="bkv2-nb-input bkvue-phone" type="text" placeholder="📞 Phone · +66 ..." :value="d.leadPhone" style="padding:7px 10px;font-size:12.5px;font-family:'DM Mono',monospace;box-sizing:border-box;width:100%" @input="set('leadPhone', ($event.target as HTMLInputElement).value)"></td>
          <td class="nbf-ge" style="padding:5px 6px"><input class="bkv2-nb-input bkvue-email" type="email" placeholder="✉️ Email · lead@example.com" :value="d.leadEmail" style="padding:7px 10px;font-size:12.5px;box-sizing:border-box;width:100%" @input="set('leadEmail', ($event.target as HTMLInputElement).value)"></td>
          <td class="nbf-gg" style="padding:5px 6px;text-align:center"></td>
        </tr>
        <tr v-if="!d.passengers.length"><td colspan="4" style="padding:10px 14px;font-size:12px;color:var(--ink-soft);border-top:1px solid #ECEBE6">Only lead · bump AD/CHD/INF/FOC in Trips to add more guests.</td></tr>
        <tr v-for="(p, i) in d.passengers" :key="i" class="bkvue-paxrow" style="border-top:1px solid #ECEBE6">
          <td class="nbf-gn" style="padding:7px 6px 7px 14px;vertical-align:middle">
            <div style="font-family:'DM Mono',monospace;font-size:12.5px;color:var(--ink);font-weight:500;line-height:1.1">{{ i + 2 }}</div>
            <div :class="'bkvue-paxtype-' + i" :style="{ background: ts(p.type).bg, color: ts(p.type).color, fontSize: '9px', fontWeight: 700, padding: '1px 6px', borderRadius: '4px', letterSpacing: '.06em', display: 'inline-block', marginTop: '3px' }">{{ p.type || 'AD' }}</div>
            <div v-if="totFoc > 0" :class="'bkvue-paxfoc-' + i" :title="p.type === 'FOC' ? 'FOC · คลิกเพื่อเอาออก' : 'เลือกเป็น FOC (ฟรี)'" :style="{ cursor: 'pointer', fontSize: '13px', lineHeight: 1, marginTop: '3px', color: p.type === 'FOC' ? '#D9A400' : '#cfcabd' }" @click.stop="f.togglePassengerFoc(i)">{{ p.type === 'FOC' ? '★' : '☆' }}</div>
          </td>
          <td style="padding:5px 6px"><input :class="'bkv2-nb-input bkvue-paxname-' + i" type="text" :placeholder="ph(p.type) + ' ' + (i + 2) + ' name'" :value="p.name" style="padding:8px 10px;font-size:13.5px;width:100%;box-sizing:border-box" @input="setPaxName(i, ($event.target as HTMLInputElement).value)"></td>
          <td style="padding:5px 6px"><NatPicker :cls="'bkvue-nat-p' + i" :list="f.nationalities" :value="p.nationality" :label="f.natLabel(p.nationality)" :add="f.addNationality" @pick="(c) => setPaxNat(i, c)" /></td>
          <td class="nbf-gp nbf-na" style="padding:5px 6px"><div class="nbf-nn">not needed</div></td>
          <td class="nbf-ge nbf-na" style="padding:5px 6px"><div class="nbf-nn">not needed</div></td>
          <td class="nbf-gg" style="padding:5px 6px;text-align:center"></td>
        </tr>
      </tbody>
    </table>
    <div style="padding:9px 14px 11px;font-size:12px;color:#5B6170;border-top:1px solid #ECEBE6">Only the lead needs a phone and email. Pasting a whole group list · not in Vue yet.</div>
  </div>
</template>
