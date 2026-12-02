<!-- §vue7i · the partner list editor over the Send to partner dialog (ops/27 partnerEditor, its markup and words): the companies on the left,
     the form on the right. Save emits to the tab (weather.ts saveCompany: POST /v1/partner-companies · PATCH /v1/partner-companies/{id}). -->
<script setup lang="ts">
import { reactive, watch } from 'vue';
import { PT_FIELDS, type Company } from './weather';

const props = defineProps<{ arg: string; companies: Company[]; busy: boolean }>();
const emit = defineEmits<{ (e: 'close'): void; (e: 'open', arg: string): void; (e: 'save', id: string, vals: Record<string, string>, active: boolean): void }>();
const f = reactive<{ id: string; vals: Record<string, string>; active: boolean; has: boolean }>({ id: '', vals: {}, active: true, has: false });
watch(() => props.arg + '|' + props.companies.length, () => {
  const a = props.arg, id = a && a.charAt(0) !== '+' ? a : '';
  const c = id ? (props.companies.find((x) => x.id === id) || null) : null;
  const v: Record<string, unknown> = c ? { ...c } : { name: a && a.charAt(0) === '+' ? a.slice(1) : '', active: true };
  f.id = id; f.has = !!c;
  f.vals = Object.fromEntries(PT_FIELDS.map(([k]) => [k, v[k as string] == null ? '' : String(v[k as string])]));
  f.active = v.active !== false;
}, { immediate: true });
const INP = 'height:32px;border:1.5px solid #D5DAE5;border-radius:9px;padding:0 10px;font-family:inherit;font-size:13px;width:100%;box-sizing:border-box;background:#fff;color:#0F1B3D';
</script>

<template>
  <div id="bkvue-ptn-ed" style="position:fixed;inset:0;z-index:100000;background:rgba(15,27,61,.35);display:flex;align-items:center;justify-content:center;padding:16px">
    <div style="background:#fff;border-radius:14px;width:min(720px,100%);max-height:90vh;display:flex;flex-direction:column;box-shadow:0 12px 40px rgba(0,0,0,.25)">
      <div style="display:flex;align-items:center;padding:12px 16px;border-bottom:1px solid #E6E8EE"><b style="font-size:14px">Partner companies</b>
        <button style="margin-left:auto;height:28px;border:1px solid #D5DAE5;border-radius:8px;background:#fff;font-family:inherit;font-size:12px;font-weight:700;padding:0 10px;cursor:pointer" @click="emit('open', '+')">+ New</button>
        <button style="margin-left:6px;height:28px;border:0;background:transparent;font-size:18px;cursor:pointer" @click="emit('close')">×</button></div>
      <div style="display:grid;grid-template-columns:240px 1fr;min-height:0;overflow:hidden"><div style="overflow-y:auto;border-right:1px solid #E6E8EE">
        <div v-for="x in companies" :key="x.id" :style="'padding:7px 10px;border-bottom:1px solid #F0F1F4;cursor:pointer;font-size:12px;' + (x.id === f.id ? 'background:#EEF5FB;' : '') + (x.active ? '' : 'opacity:.5;')" @click="emit('open', x.id)">
          <b>{{ x.name }}</b><div style="color:#6B7489;font-size:11px">{{ x.email || 'no email' }}{{ x.price_per_head != null ? ' · ฿' + (+x.price_per_head).toLocaleString('en-US') + '/head' : '' }}</div></div>
        <div v-if="!companies.length" style="padding:10px;font-size:12px;color:#8A8F9C">No partners yet</div></div>
        <div style="padding:14px 16px;overflow-y:auto">
          <div v-for="[k, label] in PT_FIELDS" :key="k" style="margin-bottom:8px"><div style="font-size:11px;font-weight:700;color:#6B7489;margin-bottom:3px">{{ label }}</div>
            <input :id="'la-ptn-' + k" :type="k === 'price_per_head' ? 'number' : k === 'email' ? 'email' : 'text'" :min="k === 'price_per_head' ? 0 : undefined" :step="k === 'price_per_head' ? 1 : undefined" v-model="f.vals[k as string]" :style="INP"></div>
          <label style="display:flex;align-items:center;gap:7px;font-size:12px"><input id="la-ptn-active" v-model="f.active" type="checkbox"> Active (shown in the list)</label>
          <div style="display:flex;gap:8px;margin-top:12px"><button :disabled="busy" style="height:34px;border:0;border-radius:9px;background:#1683C7;color:#fff;font-family:inherit;font-size:13px;font-weight:700;padding:0 16px;cursor:pointer" @click="emit('save', f.id, { ...f.vals }, f.active)">{{ f.has ? 'Save changes' : 'Add partner' }}</button></div>
        </div></div>
    </div>
  </div>
</template>
