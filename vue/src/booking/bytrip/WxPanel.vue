<!-- §vue7i · Resolve by booking (legacy bookingV2WeatherPanel → ops/27 renderPanel in acctModal's frame): the closure's follow-up list as the
     server answers it, its markup, inline styles and words. Notify agent, Resolve (the result select, the new date, the programme to move to)
     and Email / Resend emit to the tab, which sends what ops/27 sends (weather.ts); the panel stays open and is drawn again from the answer. -->
<script setup lang="ts">
import { computed, reactive } from 'vue';
import { mapTargets, type PanelRow, type Reason, type TargetsAns } from './weather';

const props = defineProps<{ rows: PanelRow[]; r: Reason; routeName: string; date: string; next: string; targets: Record<string, TargetsAns | null>; busy: boolean }>();
const emit = defineEmits<{ (e: 'close'): void; (e: 'notify', bid: string): void; (e: 'resolve', bid: string, out: string, newDate: string, toRoute: string): void; (e: 'email', bid: string): void }>();
const counts = computed(() => {
  let a = 0, n = 0, d = 0; props.rows.forEach((b) => { if (b.st === 'awaiting') a++; else if (b.st === 'notified') n++; else d++; });
  return { a, n, d };
});
/** each notified row's select, date and programme, as typed (legacy keeps them in the panel's own boxes) */
const form = reactive<Record<string, { out: string; date: string; mv: string }>>({});
const fo = (bid: string) => (form[bid] ||= { out: 'reschedule', date: props.next, mv: '' });
/** ops/27 mvSelHtml: the server's suggestion is selected until one is picked */
function mvOpts(bid: string): { id: string; text: string; red: boolean }[] | null {
  const a = props.targets[bid]; if (!a) return null;
  return mapTargets(a).map((t) => ({ id: t.id, text: (t.time ? t.time + ' · ' : '') + t.name + ' · free ' + (t.free == null ? '—' : t.free), red: !t.fits }));
}
function mvVal(bid: string): string {
  const f = fo(bid); if (f.mv) return f.mv;
  const a = props.targets[bid], T = mapTargets(a);
  return a && T.length ? ((T.find((t) => t.id === a.suggested_route_id) || T[0]).id) : '';
}
const val = (e: Event): string => (e.target as HTMLInputElement).value;
const CLOSE = 'background:#fff;border:1px solid var(--fd-line);color:var(--fd-ink);font-family:inherit;font-size:12px;padding:9px 16px;border-radius:9px;cursor:pointer';
</script>

<template>
  <div id="bkvue-wxpanel" style="position:fixed;inset:0;z-index:9999;background:rgba(15,20,25,.45);display:flex;align-items:center;justify-content:center;padding:24px" @click.self="emit('close')">
    <div style="background:#fff;border-radius:14px;max-width:560px;width:100%;max-height:88vh;overflow:auto;box-shadow:0 20px 60px rgba(0,0,0,.3)">
      <div style="padding:16px 20px;border-bottom:1px solid var(--fd-line);display:flex;align-items:center;justify-content:space-between"><div><div style="font-size:15px;font-weight:700;color:#A32D2D">Manage bookings · trip cancelled ({{ r.en }})</div><div style="font-size:11px;color:var(--fd-ink-soft)">{{ routeName }} · {{ date }} · Steps: notify agent → agent contacts customer → resolve</div></div><button style="background:transparent;border:none;font-size:20px;color:var(--fd-ink-soft);cursor:pointer" @click="emit('close')">✕</button></div>
      <div style="padding:10px 20px;background:#fafaf8;border-bottom:1px solid var(--fd-line-soft);font-size:11px;color:var(--fd-ink-soft)">To notify <b style="color:#5F5E5A">{{ counts.a }}</b> · Notified <b style="color:#7A4A00">{{ counts.n }}</b> · Resolved <b style="color:#0F6E56">{{ counts.d }}</b></div>
      <div style="padding:6px 20px 16px">
        <div v-for="b in rows" :key="b.bid" :data-wxrow="b.bid" style="display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:0.5px solid var(--fd-line-soft)">
          <div style="flex:1;min-width:0"><div style="font-size:12px;font-weight:600;display:flex;align-items:center;gap:7px;flex-wrap:wrap">{{ b.head }}<span :style="'background:' + b.badge.bg + ';color:' + b.badge.fg + ';font-size:9px;font-weight:700;padding:2px 7px;border-radius:6px'">{{ b.badge.text }}</span></div>
            <div style="font-size:10.5px;color:var(--fd-ink-soft);margin-top:1px">{{ b.pax }} pax · {{ b.money }}{{ b.payment ? ' · ' + b.payment : '' }}</div></div>
          <div style="flex-shrink:0">
            <button v-if="b.st === 'awaiting'" data-wxp="notify" :disabled="busy" style="background:#185FA5;color:#fff;border:none;font-family:inherit;font-size:11px;font-weight:600;padding:7px 13px;border-radius:8px;cursor:pointer;white-space:nowrap" @click="emit('notify', b.bid)">Notify agent</button>
            <div v-else-if="b.st === 'notified'" style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;justify-content:flex-end">
              <select data-wxp="out" :value="fo(b.bid).out" style="height:30px;font-size:11px;font-family:inherit;border:1px solid var(--fd-line);border-radius:7px;padding:2px 6px;background:#fff" @change="(e) => { fo(b.bid).out = val(e); }">
                <option value="reschedule">Reschedule</option><option value="move">Move program (same day)</option><option value="refund">Refund</option><option value="credit" :disabled="!(b.refundable > 0)">Credit</option><option value="cancel">Cancel</option></select>
              <select data-wxp="mv" :value="mvVal(b.bid)" :style="(fo(b.bid).out === 'move' ? '' : 'display:none;') + 'height:30px;font-size:11px;font-family:inherit;border:1px solid #CFC6F2;border-radius:6px;padding:1px 4px;background:#F4F1FD;max-width:260px'" @change="(e) => { fo(b.bid).mv = val(e); }">
                <option v-if="!mvOpts(b.bid)" value="">Loading programs…</option>
                <template v-else-if="mvOpts(b.bid)!.length"><option v-for="o in mvOpts(b.bid)!" :key="o.id" :value="o.id" :style="o.red ? 'color:#A32D2D' : ''">{{ o.text }}</option></template>
                <option v-else value="">No other program running this day</option></select>
              <input data-wxp="date" type="date" :value="fo(b.bid).date" :style="(fo(b.bid).out === 'reschedule' ? '' : 'display:none;') + 'height:30px;font-size:11px;border:1px solid var(--fd-line);border-radius:7px;padding:2px 6px'" @change="(e) => { fo(b.bid).date = val(e); }">
              <button data-wxp="resolve" :disabled="busy" style="background:#A32D2D;color:#fff;border:none;font-family:inherit;font-size:11px;font-weight:600;padding:7px 13px;border-radius:8px;cursor:pointer" @click="emit('resolve', b.bid, fo(b.bid).out, fo(b.bid).date, mvVal(b.bid))">Resolve</button></div>
            <template v-else>
              <span style="font-size:11.5px;color:#0F6E56;font-weight:600">{{ b.done }}</span>
              <div v-if="b.mail" :style="'font-size:10.5px;color:' + b.mail.color + ';text-align:right'" :title="b.mail.err || undefined">{{ b.mail.line }} <button data-wxp="email" :disabled="busy" style="border:1px solid var(--fd-line);background:#fff;font-family:inherit;font-size:10.5px;font-weight:600;padding:4px 9px;border-radius:7px;cursor:pointer" @click="emit('email', b.bid)">{{ b.mail.label }}</button></div>
            </template>
          </div></div>
        <div v-if="!rows.length" style="font-size:13px;padding:10px 0">No bookings on this trip</div>
        <div style="margin-top:14px;text-align:right"><button :style="CLOSE" @click="emit('close')">Close</button></div>
      </div>
    </div>
  </div>
</template>
