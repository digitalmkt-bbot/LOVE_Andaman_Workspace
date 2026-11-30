<!-- §vue5c · Booking › Cancellations in Vue (legacy bookingV2RenderCancelReport as ops/73-ops-cancel-report.js draws it on
     operation-backend): the four KPIs, By reason, Fault side, Top cancelling agents, By month. Every figure is the server's
     (GET /v1/reports/cancellations?all=true&land=): all time, as legacy's tab (no period control there either). Same markup,
     inline styles and words as legacy. Reads again after any save. -->
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, watch } from 'vue';
import { onDataChange } from '../../core/changes';
import { useBookingUi } from '../stores/useBookingUi';
import { useCancellations } from '../stores/useCancellations';
import { reportView } from './cancellations';

const S = useCancellations();
const ui = useBookingUi();
const j = computed(() => S.report[ui.kind]);
const V = computed(() => (j.value && !j.value.empty ? reportView(j.value) : null));
const error = computed(() => S.reportError[ui.kind]);

const CARD = 'background:#fff;border:1px solid rgba(0,0,0,.08);border-radius:12px;padding:14px 16px;';
const H = 'font-size:13px;font-weight:700;color:#1B2A55;margin-bottom:10px';
const MONO = "font-family:'DM Mono',monospace";

let timer: ReturnType<typeof setTimeout> | null = null;
let stop: (() => void) | null = null;
onMounted(() => {
  void S.loadReport(ui.kind);
  stop = onDataChange(() => { if (timer) clearTimeout(timer); timer = setTimeout(() => void S.loadReport(ui.kind), 400); });
});
watch(() => ui.kind, (k) => void S.loadReport(k));
onBeforeUnmount(() => { if (timer) clearTimeout(timer); if (stop) stop(); });
</script>

<template>
  <div v-if="!j && error" class="bkv2" style="padding:18px;color:#A32D2D;font-size:12px">
    Cancellation report could not load: {{ error }} <button type="button" class="bkv2-todaylink" @click="S.loadReport(ui.kind)">Retry</button>
  </div>
  <div v-else-if="!j" class="bkv2" style="padding:18px">Loading cancellation report…</div>
  <div v-else-if="j.empty" class="bkv2" style="padding:40px;text-align:center;color:var(--ink-soft,#888)">
    <div style="font-size:14px;font-weight:600;margin-bottom:4px">No cancellations yet</div>
    <div style="font-size:12px">Cancelled bookings will be analysed here by reason, fault side, agent and month.</div>
  </div>
  <div v-else-if="V" class="bkv2" style="padding:18px">
    <div v-if="error" style="margin:0 0 8px;padding:8px 12px;border:1px solid #F1C9C9;background:#FDF3F3;border-radius:8px;color:#A32D2D;font-size:12px">Could not refresh: {{ error }} · showing the last answer</div>
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:12px">
      <div v-for="k in V.kpis" :key="k.label" :style="CARD">
        <div style="font-size:10px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#8a8a82">{{ k.label }}</div>
        <div :style="`font-size:24px;font-weight:700;color:${k.color};${MONO};margin-top:4px`">{{ k.value }}</div>
        <div style="font-size:10.5px;color:#8a8a82;margin-top:1px">{{ k.sub }}</div>
      </div>
    </div>
    <div style="display:grid;grid-template-columns:1.3fr 1fr;gap:12px;align-items:start;margin-bottom:12px">
      <div :style="CARD">
        <div :style="H">By reason</div>
        <div v-for="r in V.reasons" :key="r.code" style="margin-bottom:9px">
          <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:3px">
            <span>{{ r.label }} <span :style="`font-size:9px;color:#fff;background:${r.color};padding:1px 6px;border-radius:8px;text-transform:uppercase;letter-spacing:.03em`">{{ r.group }}</span></span>
            <span :style="`${MONO};color:#5A5A52`">{{ r.figures }}</span>
          </div>
          <div style="height:7px;border-radius:4px;background:#f0eee8"><div :style="`width:${r.width}%;height:100%;border-radius:4px;background:${r.color}`"></div></div>
        </div>
      </div>
      <div style="display:flex;flex-direction:column;gap:12px">
        <div :style="CARD">
          <div :style="H">Fault side</div>
          <div style="display:flex;height:14px;border-radius:7px;overflow:hidden;margin-bottom:8px">
            <div :style="`width:${V.fault.customer_pct}%;background:#A32D2D`"></div><div :style="`width:${V.fault.operator_pct}%;background:#185FA5`"></div><div :style="`width:${V.fault.other_pct}%;background:#8a8a82`"></div>
          </div>
          <div style="display:flex;gap:14px;font-size:11.5px;color:#5A5A52">
            <span><span style="color:#A32D2D">&#9632;</span> Customer {{ V.fault.customer }} ({{ V.fault.customer_pct }}%)</span>
            <span><span style="color:#185FA5">&#9632;</span> Operator {{ V.fault.operator }} ({{ V.fault.operator_pct }}%)</span>
            <span><span style="color:#8a8a82">&#9632;</span> Other {{ V.fault.other }}</span>
          </div>
        </div>
        <div :style="CARD">
          <div :style="H">Top cancelling agents</div>
          <div v-for="(a, i) in V.agents" :key="i" style="display:flex;justify-content:space-between;font-size:12px;padding:5px 0;border-bottom:0.5px solid rgba(0,0,0,.05)">
            <span>{{ a.name }}</span><span :style="`${MONO};font-weight:700;color:#A32D2D`">{{ a.count }}</span>
          </div>
        </div>
      </div>
    </div>
    <div :style="CARD">
      <div :style="H">By month</div>
      <div v-for="m in V.months" :key="m.month" style="display:flex;align-items:center;gap:8px;margin-bottom:6px">
        <span :style="`width:62px;font-size:11px;${MONO};color:#5A5A52`">{{ m.month }}</span>
        <div style="flex:1;height:7px;border-radius:4px;background:#f0eee8"><div :style="`width:${m.width}%;height:100%;border-radius:4px;background:#185FA5`"></div></div>
        <span :style="`width:22px;text-align:right;font-size:11px;${MONO}`">{{ m.count }}</span>
      </div>
    </div>
  </div>
</template>
