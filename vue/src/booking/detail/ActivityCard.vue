<!-- §vue3b · Activity (legacy bkVcActivityCard): the server's history lines plus the created / FOC / cancelled events the log does
     not carry, newest first. Values from side.ts activityOf. -->
<script setup lang="ts">
import type { ActivityEvent } from './side';

defineProps<{ events: ActivityEvent[] }>();
const MUT = '#6B7693', NAVY = '#0B1E5B';
</script>

<template>
  <div class="bkv2-nb-card bkvc2-act">
    <div :style="`font-size:17px;font-weight:700;color:${NAVY}`">Activity</div>
    <div :style="`font-size:12.5px;color:${MUT}`">Newest first{{ events.length ? ' · ' + events.length + ' event' + (events.length === 1 ? '' : 's') : '' }}</div>
    <template v-if="events.length">
      <div v-for="(e, i) in events" :key="i" style="display:grid;grid-template-columns:14px minmax(0,1fr);gap:10px;margin-top:12px">
        <div style="display:flex;flex-direction:column;align-items:center">
          <span :style="`flex:none;width:10px;height:10px;border-radius:5px;background:${e.color};margin-top:4px`"></span>
          <span :style="`flex:1;width:2px;background:${i === events.length - 1 ? 'transparent' : '#E6EAF0'};margin-top:4px`"></span>
        </div>
        <div style="min-width:0">
          <div style="display:flex;align-items:baseline;gap:8px;flex-wrap:wrap">
            <span :style="`font-size:13.5px;font-weight:700;color:${NAVY}`">{{ e.title }}</span>
            <span :style="`margin-left:auto;font-family:'DM Mono',monospace;font-size:11px;color:${MUT};white-space:nowrap`">{{ e.when }}</span>
          </div>
          <div v-if="e.detail || e.by" :style="`font-size:12.5px;color:${MUT};line-height:1.45;overflow-wrap:anywhere`">{{ e.detail }}{{ e.detail && e.by ? ' · ' : '' }}{{ e.by ? 'by ' + e.by : '' }}</div>
        </div>
      </div>
    </template>
    <div v-else :style="`margin-top:10px;font-size:12.5px;color:${MUT}`">Nothing recorded yet</div>
  </div>
</template>
