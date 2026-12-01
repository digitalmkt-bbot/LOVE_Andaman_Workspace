<!-- §vue4d · legacy's "Seat lock sweep" window (bookingV2RenderLocks _swModal), from the server's sweep (GET /v1/seat-locks/sweep):
     markup, inline styles and words copied. "คืนที่นั่งทั้งหมด" is the parent's (legacy bookingV2LockSweepFixAll → POST
     /v1/seat-locks/sweep/fix). -->
<script setup lang="ts">
import { computed } from 'vue';
import { routeName, type Lock, type Names } from './locks';
import { sweepName, type SweepFull } from './lockForms';

const props = defineProps<{ sweep: SweepFull; all: Lock[]; names: Names; busy?: boolean }>();
const emit = defineEmits<{ (e: 'close'): void; (e: 'fix'): void }>();
const S = computed(() => props.sweep);
const rows = computed(() => (S.value.rows ?? []).map((r) => ({ r, name: sweepName(r, props.all, props.names), vcs: r.vcs ?? [] })));
const over = computed(() => (S.value.over ?? []).map((r) => ({ r, name: sweepName(r, props.all, props.names) })));
const n = (v: unknown) => +(v ?? 0) || 0;
const th = 'position:sticky;top:0;background:#fff;border-bottom:1px solid var(--border-2);font-size:9.5px;font-weight:700;color:var(--ink-faint);text-transform:uppercase;letter-spacing:.06em;text-align:left;padding:6px 10px;white-space:nowrap;z-index:2';
const td = 'border-bottom:1px solid var(--border-2);padding:7px 10px;font-size:11.5px;vertical-align:top';
const MONO = `;text-align:center;font-family:'DM Mono',monospace`;
</script>

<template>
  <Teleport to="body">
    <div class="bkvue-lk-sweep" style="position:fixed;inset:0;background:rgba(15,23,42,.45);z-index:9998;display:flex;align-items:center;justify-content:center;padding:20px" @click.self="emit('close')">
      <div style="background:#fff;border-radius:14px;width:760px;max-width:95vw;max-height:88vh;overflow:auto;box-shadow:0 16px 50px rgba(0,0,0,.3)">
        <div style="padding:14px 18px;border-bottom:1px solid var(--border);display:flex;align-items:flex-start;gap:10px">
          <div style="flex:1">
            <div style="font-size:9px;font-weight:700;letter-spacing:.06em;color:#B45309;text-transform:uppercase">Seat lock sweep</div>
            <div style="font-size:16px;font-weight:700;color:var(--ink);margin-top:2px">ที่นั่งที่กันไว้เปล่า</div>
            <div style="font-size:11px;color:var(--ink-soft);margin-top:2px">ไล่ครบ {{ n(S.locks) }} ล็อคทั้งระบบ</div>
          </div>
          <button type="button" style="border:none;background:transparent;font-size:20px;color:var(--ink-soft);cursor:pointer;line-height:1" @click="emit('close')">&times;</button>
        </div>
        <div style="padding:14px 18px">
          <div style="font-size:11px;font-weight:700;color:#A32D2D;text-transform:uppercase;letter-spacing:.05em">1 · ตัวนับไม่ตรงกับใบจอง · {{ n(S.n_bad) }} ล็อค · {{ n(S.seats) }} ที่</div>
          <div style="font-size:10.5px;color:var(--ink-soft);line-height:1.7;margin:3px 0 8px">
            ใบย้ายวันไปแล้ว <b>{{ n(S.seats_moved) }}</b> ที่ · ใบยกเลิกไปแล้ว <b>{{ n(S.seats_dead) }}</b> ที่ ·
            แก้ได้อัตโนมัติทั้งหมด (ตั้งตัวนับใหม่ให้ตรงใบจอง · จำนวนที่กันไว้ไม่เปลี่ยน)
          </div>
          <div style="border:1px solid var(--border-2);border-radius:10px;overflow:auto;max-height:34vh">
            <table data-lksw="rows" style="width:100%;border-collapse:collapse">
              <thead><tr><th :style="th">ล็อค</th><th :style="th + ';text-align:center'">นับว่าใช้</th><th :style="th + ';text-align:center'">ใบจองจริง</th><th :style="th + ';text-align:center'">ส่วนต่าง</th><th :style="th">ใบที่ไม่นับแล้ว</th></tr></thead>
              <tbody>
                <tr v-for="(x, i) in rows" :key="i">
                  <td :style="td"><b>{{ x.name }}</b><div style="font-size:10px;color:var(--ink-soft)">{{ x.r.service_date || '—' }} · {{ routeName(names, x.r.route_id || '') }}</div></td>
                  <td :style="td + MONO">{{ x.r.used }}</td>
                  <td :style="td + MONO">{{ x.r.live }}</td>
                  <td :style="td + MONO + ';font-weight:700;color:#A32D2D'">{{ x.r.diff }}</td>
                  <td :style="td + ';font-size:10px;color:var(--ink-soft);line-height:1.6'">{{ x.vcs.slice(0, 4).join(' · ') }}{{ x.vcs.length > 4 ? ' … +' + (x.vcs.length - 4) : '' }}</td>
                </tr>
                <tr v-if="!rows.length"><td colspan="5" style="padding:16px;text-align:center;color:var(--ink-faint);font-size:11.5px">ไม่มี</td></tr>
              </tbody></table></div>
          <button v-if="n(S.n_bad)" type="button" data-lksw="fix" :disabled="busy" style="margin-top:10px;font-family:inherit;font-size:12px;font-weight:700;color:#fff;background:#B45309;border:none;border-radius:8px;padding:8px 14px;cursor:pointer" @click="emit('fix')">คืนที่นั่งทั้งหมด {{ n(S.seats) }} ที่</button>

          <div style="font-size:11px;font-weight:700;color:#A32D2D;text-transform:uppercase;letter-spacing:.05em;margin-top:18px">2 · แบ่งกรุ๊ปย่อยเกินจำนวนที่มี · {{ n(S.n_over) }} ล็อค · {{ n(S.seats_over) }} ที่</div>
          <div style="font-size:10.5px;color:var(--ink-soft);line-height:1.7;margin:3px 0 8px">
            ล็อคแม่ขายที่นั่งไปเอง แล้วที่นั่งก้อนเดิมถูกแบ่งลงกรุ๊ปย่อยซ้ำอีก · ยอด Held จึงต่ำกว่าความจริง
            <b>แก้อัตโนมัติไม่ได้</b> ต้องเลือกเองว่าจะย้ายใบจองไปผูกกรุ๊ปย่อย ลดจำนวนกรุ๊ปย่อยลง หรือเพิ่มที่นั่งให้ล็อค
          </div>
          <div style="border:1px solid var(--border-2);border-radius:10px;overflow:auto;max-height:28vh">
            <table data-lksw="over" style="width:100%;border-collapse:collapse">
              <thead><tr><th :style="th">ล็อค</th><th :style="th + ';text-align:center'">มีทั้งหมด</th><th :style="th + ';text-align:center'">แบ่งย่อย</th><th :style="th + ';text-align:center'">แม่ขายเอง</th><th :style="th + ';text-align:center'">เกิน</th></tr></thead>
              <tbody>
                <tr v-for="(x, i) in over" :key="i">
                  <td :style="td"><b>{{ x.name }}</b><div style="font-size:10px;color:var(--ink-soft)">{{ x.r.service_date || '—' }} · {{ routeName(names, x.r.route_id || '') }}</div></td>
                  <td :style="td + MONO">{{ x.r.qty }}</td>
                  <td :style="td + MONO">{{ x.r.alloc }}</td>
                  <td :style="td + MONO">{{ x.r.used }}</td>
                  <td :style="td + MONO + ';font-weight:700;color:#A32D2D'">{{ x.r.over }}</td>
                </tr>
                <tr v-if="!over.length"><td colspan="5" style="padding:16px;text-align:center;color:var(--ink-faint);font-size:11.5px">ไม่มี</td></tr>
              </tbody></table></div>
        </div>
        <div style="display:flex;gap:8px;padding:12px 18px;background:#fafafa;border-top:1px solid var(--border)">
          <button type="button" style="margin-left:auto;font-family:inherit;font-size:12px;font-weight:600;color:var(--ink-soft);background:#fff;border:1px solid var(--border);border-radius:8px;padding:8px 14px;cursor:pointer" @click="emit('close')">ปิด</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>
