<!-- The Selected Day's seat locks (legacy bkV2RenderSelDay's "🔒 Seat locks" block): every route with locked seats that day, from
     GET /v1/availability locked_pax. Locks are managed on legacy Booking › Seat Locks until Phase 4: both the rows and the
     button open it (laOpenBooking). Legacy's button opens its lock dialog prefilled with the day; the Vue page cannot show
     that dialog, so it opens the tab. -->
<script setup lang="ts">
import { computed } from 'vue';
import type { AvailDay } from './types';

const props = defineProps<{ avail: AvailDay[]; names: Map<string, { name: string; color: string }>; loading: boolean }>();
const emit = defineEmits<{ (e: 'manage'): void }>();

const locked = computed(() => props.avail.filter((a) => (a.locked_pax ?? 0) > 0)
  .map((a) => ({ id: a.route_id, n: a.locked_pax, name: props.names.get(a.route_id)?.name ?? a.route_id, color: props.names.get(a.route_id)?.color ?? '#ccc' })));
</script>

<template>
  <div style="margin-top:14px">
    <div class="bkv2-selday-lab" style="margin-bottom:6px">🔒 Seat locks</div>
    <div v-for="r in locked" :key="r.id" title="Manage in Seat Locks tab" style="display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid #f5f3ef;cursor:pointer" @click="emit('manage')">
      <span :style="{ width: '3px', height: '18px', borderRadius: '3px', background: r.color, flex: 'none' }"></span>
      <span style="flex:1;min-width:0;font-size:12px;color:var(--ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap" :title="r.name">{{ r.name }}</span>
      <span style="font-size:11px;color:#C0392B;font-weight:700;font-family:'DM Mono',monospace">🔒 {{ r.n }}</span>
    </div>
    <div v-if="!locked.length" style="font-size:11px;color:var(--ink-soft);font-style:italic;margin-bottom:4px">{{ loading ? 'Loading seat locks…' : 'No seat locks on this day' }}</div>
    <button type="button" style="margin-top:10px;width:100%;border:1px solid #EAC6BF;background:#FBEAE6;color:#C0392B;border-radius:8px;font-size:12px;font-weight:700;padding:8px;cursor:pointer;font-family:inherit" @click="emit('manage')">🔒 Lock seats</button>
  </div>
</template>
