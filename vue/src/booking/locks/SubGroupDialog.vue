<!-- §vue4d · legacy's "Sub-group · กรุ๊ปย่อย" window (bookingV2LockOverlays subModal, with ops/30's words: a sub-group short of
     seats grows the parent, so there is no ceiling on the number). A bulk lock picks its travel day: the server's departures from
     today on, each with the server's sub_group_room for that day. The form only collects; the parent sends (lockForms.ts subReq).
     Legacy's "หมดอายุ" box is left out: the server keeps no expiry of a sub-group's own (it follows its lock), so the box saved nothing. -->
<script setup lang="ts">
import { computed } from 'vue';
import type { Lock } from './locks';
import { sdTh, type SubForm } from './lockForms';

const props = defineProps<{ parent: Lock; holder: string; room: number; days: { date: string; room: number }[]; form: SubForm; busy?: boolean }>();
const emit = defineEmits<{ (e: 'close'): void; (e: 'submit'): void }>();
const f = props.form;
const bulk = computed(() => props.parent.scope === 'bulk');
const dayRoom = computed(() => (bulk.value ? (props.days.find((d) => d.date === f.date)?.room ?? 0) : props.room));
const LAB = 'font-size:10px;color:var(--ink-soft);margin-bottom:3px;text-transform:uppercase;letter-spacing:.04em';
const INP = 'width:100%;box-sizing:border-box;height:34px;border:1px solid var(--border);border-radius:8px;padding:0 11px;font-family:inherit;font-size:13px';
</script>

<template>
  <Teleport to="body">
    <div class="bkvue-lk-sub" style="position:fixed;inset:0;background:rgba(15,23,42,.45);z-index:9999;display:flex;align-items:center;justify-content:center" @click.self="emit('close')">
      <div style="background:#fff;border-radius:14px;width:360px;max-width:92vw;box-shadow:0 14px 44px rgba(0,0,0,.28);overflow:hidden">
        <div style="padding:14px 18px;border-bottom:1px solid var(--border)">
          <div style="font-size:9px;font-weight:700;letter-spacing:.06em;color:#534AB7;text-transform:uppercase">Sub-group · กรุ๊ปย่อย</div>
          <div style="font-size:15px;font-weight:700;color:var(--ink);margin-top:2px">แบ่งที่นั่งใต้ {{ holder }}</div>
          <div style="font-size:11px;color:var(--ink-soft);margin-top:2px"><template v-if="bulk && !f.date">เลือกวันเดินทางก่อน · กรุ๊ปย่อยกันที่เฉพาะวันนั้น</template><template v-else>ยังไม่จัด{{ bulk ? ' (' + sdTh(f.date) + ')' : '' }} <b style="color:#A05A1A">{{ dayRoom }}</b> ที่ · ใส่เกินได้ · ล็อกแม่จะเพิ่มที่นั่งให้อัตโนมัติ</template></div>
        </div>
        <div style="padding:16px 18px;display:flex;flex-direction:column;gap:10px">
          <div v-if="bulk"><div :style="LAB">วันเดินทาง *</div><select v-model="f.date" data-lks="date" :style="`width:100%;box-sizing:border-box;height:34px;border:1px solid ${f.date ? 'var(--border)' : '#534AB7'};border-radius:8px;padding:0 9px;font-family:inherit;font-size:13px;background:#fff`"><option value="">— เลือกวัน —</option><option v-for="d in days" :key="d.date" :value="d.date" :disabled="d.room <= 0">{{ sdTh(d.date) }} · {{ d.room > 0 ? 'ว่าง ' + d.room + ' ที่' : 'เต็ม' }}</option></select><div style="font-size:10.5px;color:var(--ink-soft);margin-top:3px">กันที่เฉพาะวันนี้ · คืนก็คืนเฉพาะวันนี้ · วันอื่นไม่กระทบ</div></div>
          <div><div :style="LAB">ชื่อกรุ๊ป *</div><input v-model="f.name" data-lks="name" placeholder="เช่น A" :style="INP"></div>
          <div style="display:flex;gap:10px">
            <div style="flex:1"><div :style="LAB">จำนวนที่นั่ง *</div><input v-model="f.qty" data-lks="qty" type="number" min="1" :style="INP + ';font-family:Manrope,sans-serif;font-size:14px;font-variant-numeric:tabular-nums'"></div>
          </div>
          <div><div :style="LAB">หมายเหตุ</div><input v-model="f.reason" data-lks="reason" placeholder="เช่น sub-agent A" :style="INP"></div>
        </div>
        <div style="display:flex;gap:8px;justify-content:flex-end;padding:12px 18px;background:#fafafa;border-top:1px solid var(--border)">
          <button type="button" style="font-size:12px;font-weight:600;color:var(--ink-soft);background:#fff;border:1px solid var(--border);border-radius:8px;padding:8px 14px;cursor:pointer;font-family:inherit" @click="emit('close')">ยกเลิก</button>
          <button type="button" data-lks="go" :disabled="busy" style="font-size:12px;font-weight:700;color:#fff;background:#534AB7;border:none;border-radius:8px;padding:8px 16px;cursor:pointer;font-family:inherit" @click="emit('submit')">+ เพิ่มกรุ๊ปย่อย</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>
