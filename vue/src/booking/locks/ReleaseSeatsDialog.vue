<!-- §vue4c · legacy's "Release seats" modal (bookingV2LockOverlays releaseModal, opened by คืน): markup, inline styles and
     words copied. The number is kept within 0..max (legacy bookingV2ReleaseModalSet); the parent sends it. -->
<script setup lang="ts">
const props = defineProps<{ max: number; scopeTxt: string; wide: boolean; busy?: boolean }>();
const value = defineModel<number>({ required: true });
const emit = defineEmits<{ (e: 'close'): void; (e: 'submit'): void }>();
const set = (v: unknown) => { value.value = Math.min(Math.max(0, Number(v) || 0), props.max); };
const stepBtn = 'width:30px;height:30px;border:1px solid var(--border);background:#fff;border-radius:8px;cursor:pointer;color:#C0392B;font-weight:700;font-size:15px';
</script>

<template>
  <Teleport to="body">
    <div class="bkvue-lk-release" style="position:fixed;inset:0;background:rgba(15,23,42,.45);z-index:9999;display:flex;align-items:center;justify-content:center" @click.self="emit('close')">
      <div style="background:#fff;border-radius:14px;width:344px;max-width:92vw;box-shadow:0 14px 44px rgba(0,0,0,.28);overflow:hidden">
        <div style="padding:14px 18px;border-bottom:1px solid var(--border)">
          <div style="font-size:9px;font-weight:700;letter-spacing:.06em;color:#C0392B;text-transform:uppercase">Release seats</div>
          <div style="font-size:15px;font-weight:700;color:var(--ink);margin-top:2px">Return held seats to pool</div>
        </div>
        <div style="padding:16px 18px">
          <div style="font-size:12px;color:var(--ink-soft);margin-bottom:11px">This lock holds <b style="color:var(--ink)">{{ max }}</b> seat(s) · choose how many to release.</div>
          <div v-if="scopeTxt" :style="`font-size:11.5px;line-height:1.5;font-weight:600;margin:-3px 0 11px;padding:7px 10px;border-radius:8px;${wide ? 'background:#FEF3C7;color:#92400E;border:1px solid #F5D98B' : 'background:#ECFDF5;color:#0F6E56;border:1px solid #B7E2D2'}`">{{ wide ? '⚠ ' : '' }}{{ scopeTxt }}</div>
          <div style="display:flex;align-items:center;gap:8px">
            <button type="button" :style="stepBtn" @click="set(value - 1)">&minus;</button>
            <input type="number" data-lk-rel="n" min="0" :max="max" :value="value" style="width:84px;height:34px;text-align:center;font-family:Manrope,sans-serif;font-weight:700;font-size:15px;border:1px solid var(--border);border-radius:8px;font-variant-numeric:tabular-nums" @change="set(($event.target as HTMLInputElement).value)">
            <button type="button" :style="stepBtn" @click="set(value + 1)">+</button>
            <button type="button" style="margin-left:auto;font-size:11px;font-weight:600;color:#9a3b21;background:#FBEAE6;border:1px solid #EAC6BF;border-radius:8px;padding:6px 11px;cursor:pointer;font-family:inherit" @click="set(max)">All {{ max }}</button>
          </div>
        </div>
        <div style="display:flex;gap:8px;justify-content:flex-end;padding:12px 18px;background:#fafafa;border-top:1px solid var(--border)">
          <button type="button" style="font-size:12px;font-weight:600;color:var(--ink-soft);background:#fff;border:1px solid var(--border);border-radius:8px;padding:8px 14px;cursor:pointer;font-family:inherit" @click="emit('close')">Cancel</button>
          <button type="button" data-lk-rel="go" :disabled="value <= 0 || busy" :style="`font-size:12px;font-weight:700;color:#fff;background:${value <= 0 ? '#d6a9a2' : '#C0392B'};border:none;border-radius:8px;padding:8px 16px;cursor:${value <= 0 ? 'default' : 'pointer'};font-family:inherit`" @click="emit('submit')">Release {{ value }}</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>
