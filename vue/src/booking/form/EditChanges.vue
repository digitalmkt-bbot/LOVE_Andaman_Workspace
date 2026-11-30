<!-- §vue6c · "Changes" while editing a booking (legacy bookingV2EditDiffHead / EditDiffRows / EditDiffMoney): each line from → to, the
     self-arrive change in its blue box with what it does to the van job order, the quote total last. The lines are form/edit.ts editDiff
     (display only: what is sent is planEdit's). -->
<script setup lang="ts">
import { computed } from 'vue';
import type { DiffLine } from './edit';

const props = defineProps<{ lines: DiffLine[]; selfArrive: boolean; hotel: string }>();
const rows = computed(() => props.lines.filter((c) => c.tone !== 'money'));
const money = computed(() => props.lines.find((c) => c.tone === 'money') || null);
const NAVY = '#16265C';
const MONO = "font-family:'DM Mono',monospace;";
const LAB = 'font-size:10px;font-weight:700;letter-spacing:.09em;text-transform:uppercase;color:#5B6170';
</script>

<template>
  <div class="bkvue-changes">
    <div style="display:flex;align-items:center;gap:10px;margin:0 0 10px"><span :style="{ width: '22px', height: '22px', borderRadius: '50%', background: NAVY, color: '#fff', fontSize: '11px', fontWeight: 700, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flex: 'none', fontVariantNumeric: 'tabular-nums' }">{{ lines.length }}</span>
      <div style="font-size:11px;font-weight:700;letter-spacing:.10em;text-transform:uppercase;color:#3E4658">Changes <span style="color:#9A9FAB;letter-spacing:0;text-transform:none;font-weight:500">· {{ lines.length }} รายการที่จะถูกบันทึก</span></div></div>
    <div v-for="(c, i) in rows" :key="i" class="bkvue-change" style="padding:11px 0;border-top:1px solid #E6E7EB">
      <template v-if="c.tone === 'warn'">
        <div :style="LAB">{{ c.lab }}</div>
        <div style="display:flex;align-items:center;gap:9px;margin-top:6px"><span style="font-size:12.5px;color:#9A9FAB;text-decoration:line-through">{{ c.from }}</span><span :style="{ color: NAVY, fontWeight: 700 }">&rarr;</span></div>
        <div style="margin-top:7px;background:#EAF1FB;border:1.5px solid #2D5BA8;border-radius:10px;padding:10px 12px;display:flex;gap:10px;align-items:flex-start">
          <span :style="{ width: '17px', height: '17px', borderRadius: '4px', background: selfArrive ? NAVY : '#fff', border: '1.5px solid ' + NAVY, boxSizing: 'border-box', color: '#fff', fontSize: '12px', lineHeight: '14px', textAlign: 'center', flex: 'none', marginTop: '1px' }">{{ selfArrive ? '✓' : '' }}</span>
          <div><div style="font-size:13.5px;font-weight:700;color:#1E4A8C">{{ selfArrive ? '🚶 ขารับ: ลูกค้ามาเองที่ท่าเรือ (self-arrive)' : '🚐 ขารับ: รถไปรับที่จุดรับ (เอาติ๊กมาเองออก)' }}</div>
            <div style="font-size:11.5px;color:#5B6170;margin-top:2px">{{ selfArrive ? 'No van on the way out · the full rate still applies' : 'Van picks up at the hotel / pickup location' }}</div></div>
        </div>
        <div v-if="selfArrive" style="margin-top:7px;background:#FBE3E0;border-radius:10px;padding:8px 12px;font-size:12px;color:#8E2019;line-height:1.45">&#9888; ขาไป<b>ไม่ขึ้นในใบงานรถ</b><template v-if="hotel"> · ขากลับรถยังส่งที่ <b>{{ hotel }}</b></template></div>
        <div v-else style="margin-top:7px;background:#E6F5EE;border-radius:10px;padding:8px 12px;font-size:12px;color:#0B5A43;line-height:1.45">รถจะไปรับ<template v-if="hotel">ที่ <b>{{ hotel }}</b></template><template v-else>ที่จุดรับ</template> และ<b>ขึ้นในใบงานรถขาไป</b></div>
      </template>
      <template v-else>
        <div style="display:flex;align-items:center"><div :style="LAB">{{ c.lab }}</div><span v-if="c.chip" :style="'margin-left:auto;background:#EEF1F8;color:' + NAVY + ';font-size:10.5px;font-weight:700;border-radius:4px;padding:1px 7px;' + MONO">{{ c.chip }}</span></div>
        <div style="display:flex;align-items:baseline;gap:9px;flex-wrap:wrap;margin-top:4px">
          <span :style="(c.tone === 'mono' ? MONO : '') + 'font-size:12.5px;color:#9A9FAB;text-decoration:line-through;overflow-wrap:anywhere'"><template v-if="c.from">{{ c.from }}</template><span v-else style="color:#A9ADB8;font-style:italic;font-weight:400">ว่าง</span></span>
          <span :style="{ color: NAVY, fontWeight: 700, flex: 'none' }">&rarr;</span>
          <span :style="(c.tone === 'mono' ? MONO : '') + 'font-size:14px;font-weight:700;color:#0F1B3D;overflow-wrap:anywhere'"><template v-if="c.to">{{ c.to }}</template><span v-else style="color:#A9ADB8;font-style:italic;font-weight:400">ว่าง</span></span>
        </div>
      </template>
    </div>
    <div v-if="money" style="display:flex;align-items:baseline;justify-content:space-between;gap:10px;padding:12px 0 2px;border-top:1px solid #E6E7EB"><div :style="LAB">Quote total</div>
      <div style="white-space:nowrap"><span style="font-family:'DM Mono',monospace;font-size:12.5px;color:#9A9FAB;text-decoration:line-through;margin-right:8px">{{ money.from }}</span><span :style="{ fontFamily: '\'DM Mono\',monospace', fontStyle: 'italic', fontWeight: 500, fontSize: '22px', color: NAVY }">{{ money.to }}</span></div></div>
  </div>
</template>
