<!-- §vue4c · legacy bookingV2LockAddModal ("+ ที่นั่ง"), markup, inline styles and words copied (the sub-group line as
     ops/30-ops-locks.js rewrites it: the server grows the parent). The parent sends; this only collects the number and the note. -->
<script setup lang="ts">
import { computed } from 'vue';
import type { Lock } from './locks';

const props = defineProps<{ lock: Lock; route: string; holder: string; held: number; rounds: { total: number; past: number }; busy?: boolean }>();
const add = defineModel<string>('add', { required: true });
const note = defineModel<string>('note', { required: true });
const emit = defineEmits<{ (e: 'close'): void; (e: 'submit'): void }>();
const isBulk = computed(() => props.lock.scope === 'bulk');
const n = computed(() => parseInt(add.value, 10) || 0);
const inp = 'width:100%;font-family:inherit;font-size:12.5px;border:1px solid var(--border);border-radius:9px;padding:7px 9px;background:#FBFAF7;color:var(--ink)';
const lab = 'display:block;font-size:9.5px;font-weight:700;color:var(--ink-faint);text-transform:uppercase;letter-spacing:.05em;margin-bottom:4px';
</script>

<template>
  <Teleport to="body">
    <div class="bkvue-lk-add" style="position:fixed;inset:0;background:rgba(20,20,16,.42);z-index:9998;display:flex;align-items:center;justify-content:center;padding:22px" @click.self="emit('close')">
      <div style="background:#fff;border-radius:15px;width:430px;max-width:96vw;box-shadow:0 18px 54px rgba(0,0,0,.28);overflow:hidden">
        <div style="padding:14px 18px;border-bottom:1px solid var(--border);display:flex;align-items:center;gap:10px">
          <div><div style="font-size:9.5px;font-weight:700;letter-spacing:.07em;color:#0F6E56;text-transform:uppercase">Add seats</div>
            <div style="font-size:15.5px;font-weight:700;margin-top:2px">เพิ่มที่นั่งในล็อกนี้</div></div>
          <button type="button" style="margin-left:auto;border:none;background:transparent;font-size:21px;color:var(--ink-soft);cursor:pointer;line-height:1" @click="emit('close')">&times;</button>
        </div>
        <div style="padding:16px 18px">
          <div style="background:#F7F6F1;border-radius:10px;padding:10px 12px;margin-bottom:14px">
            <div style="font-size:12.5px;font-weight:700">{{ route }}{{ lock.parentId ? ' · ' + (lock.subName || 'ย่อย') : '' }}</div>
            <div style="font-size:11.5px;color:var(--ink-soft);margin-top:2px">{{ holder }} · {{ isBulk ? lock.dateFrom + ' → ' + (lock.dateTo || lock.dateFrom) : (lock.date || '') }}</div>
            <div style="font-size:11.5px;color:var(--ink-soft);margin-top:4px">ตอนนี้ <b style="color:var(--ink);font-family:'DM Mono',monospace">{{ lock.qty || 0 }}</b> ที่{{ isBulk ? 'ต่อรอบ · เหลืออีก ' + Math.max(0, rounds.total - rounds.past) + ' รอบในช่วง' : ' · เหลือ ' + held + ' ที่' }}</div>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:12px;align-items:flex-end">
            <div style="flex:0 1 130px"><label :style="lab">เพิ่มอีก</label><input v-model="add" data-lk-add="add" type="number" min="1" :style="inp"></div>
            <div style="flex:1 1 150px"><label :style="lab">รวมเป็น</label>
              <div :style="inp + `;background:#EFFAF5;border-color:#B7E2D2;color:#0F6E56;font-weight:700;font-family:'DM Mono',monospace`">{{ (lock.qty || 0) + n }} ที่{{ isBulk ? 'ต่อรอบ' : '' }}</div></div>
            <div style="flex:1 1 100%"><label :style="lab">เหตุผล <em style="font-weight:500;color:#c2bfb6;font-style:normal;text-transform:none;letter-spacing:0">· เก็บลงประวัติ</em></label>
              <input v-model="note" data-lk-add="note" placeholder="เช่น เอเจ้นขอเพิ่มโควตา" :style="inp"></div>
          </div>
          <div style="font-size:11px;color:var(--ink-soft);background:#F7F6F1;border-radius:9px;padding:9px 11px;margin-top:13px;line-height:1.5">
            เพิ่มแล้วที่นั่งจะถูกกันออกจาก pool ที่ขายได้ทันที{{ lock.parentId ? ' · กรุ๊ปย่อยที่ที่นั่งไม่พอ ล็อกแม่จะเพิ่มที่นั่งให้อัตโนมัติ' : '' }}</div>
        </div>
        <div style="display:flex;gap:8px;justify-content:flex-end;padding:12px 18px;background:#FAF9F5;border-top:1px solid var(--border)">
          <button type="button" style="font-family:inherit;font-size:12px;font-weight:600;color:var(--ink-soft);background:#fff;border:1px solid var(--border);border-radius:9px;padding:8px 14px;cursor:pointer" @click="emit('close')">ยกเลิก</button>
          <button type="button" data-lk-add="go" :disabled="busy" style="font-family:inherit;font-size:12px;font-weight:700;color:#fff;background:#0F6E56;border:none;border-radius:9px;padding:8px 16px;cursor:pointer" @click="emit('submit')">เพิ่มที่นั่ง</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>
