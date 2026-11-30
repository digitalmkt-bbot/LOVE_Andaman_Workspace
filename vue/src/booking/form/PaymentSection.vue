<!-- §vue6b · Payment & Cash on Tour (legacy bookingV2RenderPaymentSection + bookingV2RenderCashOnTourSection): the agent's contract terms as
     the server lists them (pay type, credit days, contract version, credit limit), and cash the guide collects on the tour day. -->
<script setup lang="ts">
import { computed } from 'vue';
import { useBookingForm } from '../stores/useBookingForm';
import { moneyOf } from './body';
import type { CashOnTour } from './types';

const f = useBookingForm();
const d = computed(() => f.draft!);
const a = computed(() => f.agent);
const method = computed(() => (a.value?.pay_type === 'invoice' ? 'Credit · Invoice' : 'Prepaid'));
const netDays = computed(() => a.value?.credit_days || 0);
const limit = computed(() => a.value?.credit_limit || 0);
/** legacy creditBalance (ops/16: credit_balance.available) */
const balance = computed(() => a.value?.credit_balance?.available || 0);
const total = computed(() => moneyOf(f.quote?.q ?? null, [], 0).total);
const after = computed(() => limit.value - balance.value - total.value);
const cot = computed(() => d.value.cashOnTour);
function toggle(on: boolean) { d.value.cashOnTour = on ? d.value.cashOnTour || { amount: 0, currency: 'THB', handling: 'deduct', note: '' } : null; }
function setCot<K extends keyof CashOnTour>(k: K, v: CashOnTour[K]) { if (d.value.cashOnTour) d.value.cashOnTour[k] = v; }
const CUR = ['THB', 'USD', 'EUR', 'RUB', 'CNY', 'GBP', 'AUD'];
const box = (on: boolean) => ({ display: 'flex', alignItems: 'flex-start', gap: '10px', padding: '10px 12px', background: on ? '#E8F3FB' : '#fff', border: '1.5px solid ' + (on ? '#1272B3' : '#C9CCD6'), borderRadius: '10px', cursor: 'pointer' });
const fmt = (n: number) => n.toLocaleString();
</script>

<template>
  <div v-if="a" class="bkv2-nb-sec bkvue-payment">
    <div class="bkv2-nb-sec-h">Payment &amp; Cash on Tour <span style="background:var(--sand-mid);color:var(--ink-soft);font-size:9px;padding:1px 7px;border-radius:3px;letter-spacing:.06em;margin-left:6px">FROM CONTRACT</span></div>
    <div style="background:var(--bk-navy-50);border:1px solid var(--bk-navy-light);border-radius:var(--r-sm);padding:11px 14px;margin-bottom:12px">
      <div style="display:flex;justify-content:space-between;font-size:13px;font-weight:600;color:var(--ink);margin-bottom:3px">
        <span>{{ method }}<template v-if="netDays"> &middot; Net {{ netDays }}</template></span>
        <span style="font-family:'DM Mono',monospace;color:var(--bk-navy)">{{ a.contract_version || 'no contract' }}</span>
      </div>
      <div style="font-size:10px;color:var(--ink-soft);font-family:'DM Mono',monospace">
        <template v-if="limit">Credit limit ฿{{ fmt(limit) }} · used ฿{{ fmt(balance) }} · available ฿{{ fmt(Math.max(0, limit - balance)) }}<template v-if="a.pay_type === 'invoice' && total > 0 && !f.editing"> · after this booking <b :style="{ color: after < 0 ? '#8E2019' : '#0B5A43' }">{{ after < 0 ? '−' : '' }}฿{{ fmt(Math.abs(after)) }}</b><template v-if="after < 0"> (over the limit)</template></template></template>
        <template v-else>No credit limit set</template>
      </div>
    </div>
    <div style="height:1px;background:var(--border);margin:0 0 12px"></div>
    <div style="font-size:10px;color:var(--ink-soft);font-weight:700;letter-spacing:.06em;text-transform:uppercase;margin-bottom:6px">Cash on Tour <em style="font-weight:500;color:#b4b2a9;font-style:normal;font-size:10px;text-transform:none;letter-spacing:0">&middot; optional</em></div>
    <label :style="{ ...box(!!cot), alignItems: 'center' }">
      <input type="checkbox" class="bkvue-cot" :checked="!!cot" style="accent-color:#16265C;width:16px;height:16px;margin:0;flex:none" @change="toggle(($event.target as HTMLInputElement).checked)">
      <span :style="{ fontSize: '13px', color: cot ? '#0B4F7A' : 'var(--ink)', fontWeight: 600 }">💰 Collect cash on tour</span>
      <span style="font-size:10px;color:var(--ink-soft);margin-left:auto">guide collects from guest on tour day</span>
    </label>
    <template v-if="cot">
      <div class="bkv2-nb-row" style="margin-top:10px">
        <div class="bkv2-nb-field">
          <label class="bkv2-nb-label">Amount to collect</label>
          <input class="bkv2-nb-input bkvue-cot-amt" type="number" min="0" step="100" placeholder="0" :value="cot.amount || ''" @input="setCot('amount', Number(($event.target as HTMLInputElement).value) || 0)">
        </div>
        <div class="bkv2-nb-field">
          <label class="bkv2-nb-label">Currency</label>
          <select class="bkv2-nb-input bkvue-cot-cur" :value="cot.currency" @change="setCot('currency', ($event.target as HTMLSelectElement).value)"><option v-for="c in CUR" :key="c" :value="c">{{ c }}</option></select>
        </div>
      </div>
      <div style="margin-top:8px">
        <div style="font-size:10px;color:var(--ink-soft);font-weight:700;letter-spacing:.06em;margin-bottom:5px">HANDLING</div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px">
          <label v-for="h in ([['deduct', 'Deduct from invoice', 'Reduces total owed by agent'], ['separate', 'Keep separate', 'Full invoice still owed']] as const)" :key="h[0]" :style="box(cot.handling === h[0])">
            <input type="radio" name="cot-handling" :class="'bkvue-cot-' + h[0]" :checked="cot.handling === h[0]" style="accent-color:var(--bk-navy);margin-top:2px" @change="setCot('handling', h[0])">
            <div><div :style="{ fontSize: '13px', fontWeight: 600, color: cot.handling === h[0] ? '#0B4F7A' : 'var(--ink)' }">{{ h[1] }}</div><div style="font-size:9px;color:var(--ink-soft);margin-top:1px">{{ h[2] }}</div></div>
          </label>
        </div>
      </div>
      <div style="margin-top:10px">
        <div style="font-size:10px;color:var(--ink-soft);font-weight:700;letter-spacing:.06em;margin-bottom:5px">NOTE <span style="font-weight:400;text-transform:none">· แสดงในตัวสรุป</span></div>
        <input class="bkv2-nb-input bkvue-cot-note" style="width:100%;box-sizing:border-box" placeholder="เช่น เก็บค่า Longtail / สปีดโบ๊ทเพิ่ม · รายละเอียดเก็บเงิน" :value="cot.note" @input="setCot('note', ($event.target as HTMLInputElement).value)">
      </div>
    </template>
  </div>
</template>
