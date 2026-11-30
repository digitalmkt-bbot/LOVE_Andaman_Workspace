<!-- §vue3b · "For staff only" (legacy bkVcStaffCard): agent, rate type, voucher ref, booked, who submitted / confirmed, payment,
     cash on tour, then the price lines to the total. Never on either copy of the sheet. Values from side.ts staffOf. -->
<script setup lang="ts">
import type { StaffCard } from './side';

defineProps<{ c: StaffCard }>();
const MUT = '#6B7693', NAVY = '#0B1E5B', MONO = "font-family:'DM Mono',monospace;";
</script>

<template>
  <div class="bkv2-nb-card bkvc2-staff">
    <div :style="`font-size:17px;font-weight:700;color:${NAVY}`">For staff only</div>
    <div :style="`font-size:12.5px;color:${MUT};margin-bottom:8px`">Never on either copy</div>
    <div v-for="r in c.rows" :key="r.label" style="display:flex;justify-content:space-between;gap:12px;padding:7px 0;border-top:1px solid #ECEFF4;font-size:13px;line-height:1.4">
      <span :style="`flex:none;color:${MUT}`">{{ r.label }}</span>
      <span :style="`min-width:0;text-align:right;font-weight:600;color:${r.color};overflow-wrap:anywhere`">{{ r.value }}<span v-if="r.sub" :style="`display:block;font-weight:400;font-size:11.5px;color:${MUT}`">{{ r.sub }}</span></span>
    </div>
    <div :style="`margin-top:12px;padding-top:2px;font-size:10.5px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:${MUT}`">Price</div>
    <div style="margin-top:4px">
      <div v-for="(p, i) in c.price" :key="i"
        :style="`display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding:${p.big ? '10px 0 2px' : '6px 0'};border-top:${p.big ? '2px solid #0B1E5B' : '1px solid #ECEFF4'};font-size:${p.big ? '16px' : '13px'};font-weight:${p.big ? 800 : 400};color:${p.color}`">
        <span style="min-width:0">{{ p.label }}<span v-if="p.sub" :style="`display:block;font-size:11.5px;color:${MUT};font-weight:400`">{{ p.sub }}</span></span>
        <span :style="`flex:none;${MONO}font-weight:500`">{{ p.value }}</span>
      </div>
    </div>
    <div :style="`margin-top:4px;font-size:11.5px;color:${MUT}`">{{ c.pax }}</div>
  </div>
</template>
