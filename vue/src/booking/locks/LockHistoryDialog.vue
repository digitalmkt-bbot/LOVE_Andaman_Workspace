<!-- §vue4d · legacy's lock window opened by "ประวัติ" (bookingV2LockManageOpen → bookingV2LockOverlays manageModal): its head, the
     four figures and its "ประวัติ" section (bookingV2LockHistoryHtml), with the lines the server keeps (GET …/log of the lock and
     of each sub-group), newest first. Read only, as legacy's. The window's other parts (who drew which seats, the counter check,
     the holder's bookings on the trip, the sub-group list) are not drawn here: the sub-groups are on the list row (▸), the
     counter check is the sweep bar. The buttons at the foot open the dialogs this tab already has;
     §vue7n · "ดูทั้งหมด →" (legacy bookingV2SwitchTab('locks')) opens the Seat Locks tab, as legacy's does from By trip. -->
<script setup lang="ts">
import { computed } from 'vue';
import { t, tp } from '../../core/i18n';
import { children, cutoffLabel, drawnOn, heldRemaining, routeName, spans, unalloc, type Lock, type Names } from './locks';
import type { HistoryRow } from './lockForms';

const props = defineProps<{ lock: Lock; all: Lock[]; names: Names; holder: string; today: string; rows: HistoryRow[] | null; canSub: boolean }>();
const emit = defineEmits<{ (e: 'close'): void; (e: 'add'): void; (e: 'sub'): void; (e: 'release'): void; (e: 'all'): void }>();
const l = props.lock;
const bulk = spans(l);
const when = bulk ? l.dateFrom + (l.dateTo && l.dateTo !== l.dateFrom ? ' → ' + l.dateTo : '') : l.date || '';
const cut = cutoffLabel(l, t, tp);
const held = computed(() => heldRemaining(l, props.all));
const used = computed(() => drawnOn(l, props.all));
const un = computed(() => unalloc(l, props.today));
const alloc = computed(() => Math.max(0, l.qty - un.value));
const kids = computed(() => children(props.all, l.id).length);
const NUM = 'font-size:9px;color:var(--ink-soft);text-transform:uppercase;letter-spacing:.04em';
const FBTN = 'font-size:12px;font-weight:700;border-radius:8px;padding:8px 14px;cursor:pointer;font-family:inherit';
</script>

<template>
  <Teleport to="body">
    <div class="bkvue-lk-hist" style="position:fixed;inset:0;background:rgba(15,23,42,.45);z-index:9998;display:flex;align-items:center;justify-content:center;padding:20px" @click.self="emit('close')">
      <div style="background:#fff;border-radius:14px;width:440px;max-width:94vw;max-height:88vh;overflow:auto;box-shadow:0 16px 50px rgba(0,0,0,.3)">
        <div style="padding:14px 18px;border-bottom:1px solid var(--border);display:flex;align-items:flex-start;gap:10px">
          <div style="flex:1">
            <div style="font-size:9px;font-weight:700;letter-spacing:.06em;color:#C0392B;text-transform:uppercase">Seat lock</div>
            <div style="font-size:16px;font-weight:700;color:var(--ink);margin-top:2px">{{ holder }}</div>
            <div style="font-size:11px;color:var(--ink-soft);margin-top:2px">{{ routeName(names, l.routeId) }} · {{ when }}{{ bulk ? ' · Bulk' : '' }}</div>
            <div v-if="cut" style="font-size:11px;color:#0F6E56;margin-top:3px">🕒 {{ cut }}</div>
          </div>
          <button type="button" style="border:none;background:transparent;font-size:20px;color:var(--ink-soft);cursor:pointer;line-height:1" @click="emit('close')">&times;</button>
        </div>
        <div style="padding:14px 18px">
          <div data-lkhist="nums" style="display:flex;gap:14px;font-family:Manrope,sans-serif;font-variant-numeric:tabular-nums">
            <div><div :style="NUM">{{ bulk ? 'กันไว้/รอบ' : 'Held' }}</div><div style="font-size:20px;font-weight:700;color:#C0392B">{{ held }}</div></div>
            <div><div :style="NUM">{{ bulk ? 'ดึงไปสะสม' : 'Used' }}</div><div style="font-size:20px;font-weight:700;color:var(--ink)">{{ used }}</div></div>
            <div><div :style="NUM">Total</div><div style="font-size:20px;font-weight:700;color:var(--ink)">{{ l.qty }}<span v-if="bulk" style="font-size:10px;color:var(--ink-soft);font-weight:600">/รอบ</span></div></div>
            <div style="margin-left:auto;text-align:right"><div :style="NUM">แบ่งย่อย / ยังไม่จัด</div><div style="font-size:14px;font-weight:700;color:var(--ink);margin-top:4px">{{ alloc }} / <span :style="`color:${un > 0 ? '#A05A1A' : 'var(--ink-soft)'}`">{{ un }}</span></div></div>
          </div>
          <div data-lkhist="log" style="margin-top:14px;border-top:1px solid var(--border-2);padding-top:11px">
            <div style="font-size:10px;font-weight:700;color:var(--ink);text-transform:uppercase;letter-spacing:.05em">ประวัติ</div>
            <div v-if="rows === null" style="font-size:11px;color:var(--ink-soft);margin-top:4px">loading…</div>
            <div v-else-if="!rows.length" style="font-size:11px;color:var(--ink-soft);margin-top:4px">ยังไม่มีการปล่อยหรือเพิ่มที่นั่ง</div>
            <div v-else style="margin-top:4px">
              <div v-for="(r, i) in rows" :key="i" style="padding:6px 0;border-top:1px solid var(--border-2)">
                <div :style="`font-size:11.5px;font-weight:700;color:${r.color}`">{{ r.what }}<span v-if="r.sub" style="font-weight:600;color:#534AB7"> · {{ r.sub }}</span></div>
                <div style="font-family:'DM Mono',monospace;font-size:9.5px;color:var(--ink-soft)">{{ r.when }}</div></div>
            </div>
          </div>
        </div>
        <div style="display:flex;gap:8px;padding:12px 18px;background:#fafafa;border-top:1px solid var(--border);flex-wrap:wrap">
          <button v-if="l.status === 'active'" type="button" data-lkhist="add" :style="FBTN + ';color:#fff;background:#0F6E56;border:none'" @click="emit('add')">+ เพิ่มที่นั่ง</button>
          <button v-if="l.status === 'active' && canSub" type="button" data-lkhist="sub" :style="FBTN + ';color:#fff;background:#534AB7;border:none'" @click="emit('sub')">+ กรุ๊ปย่อย</button>
          <button v-if="l.status === 'active'" type="button" data-lkhist="release" :style="FBTN + ';color:#A32D2D;background:#FDECEA;border:1px solid #F5C9C4'" @click="emit('release')">ปล่อย{{ kids ? ' (ยังไม่จัด)' : '' }}</button>
          <button type="button" data-lkhist="all" :style="FBTN + ';font-weight:600;color:var(--ink-soft);background:#fff;border:1px solid var(--border)'" @click="emit('all')">ดูทั้งหมด →</button>
          <button type="button" :style="FBTN + ';margin-left:auto;font-weight:600;color:var(--ink-soft);background:#fff;border:1px solid var(--border)'" @click="emit('close')">ปิด</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>
