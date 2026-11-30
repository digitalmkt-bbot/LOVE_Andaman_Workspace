<!-- §vue4a · Booking › รออนุมัติ in Vue (legacy bookingV2RenderApprovals): the waiting bookings as cards (why, the days over the
     allotment, registered seats left), Approve / Reject through the server's commands, and the newest decided ones. Same markup
     and words (laT) as legacy. "View detail" opens the booking's detail on this page. -->
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted } from 'vue';
import { api } from '../../core/api';
import { onDataChange } from '../../core/changes';
import { t, tp } from '../../core/i18n';
import { useApprovals } from '../stores/useApprovals';
import { useBookingUi } from '../stores/useBookingUi';
import { decidedRows, impactText, pendingCard, pendLabel, type PendingCard } from './approvals';

const A = useApprovals();
const ui = useBookingUi();
const land = computed(() => ui.kind === 'land');

const cards = computed<PendingCard[]>(() => (A.pending ?? []).map((b) => pendingCard(b, (id) => A.names?.agent.get(id) ?? '', (id) => A.names?.route.get(id) ?? id)));
const decided = computed(() => decidedRows(A.recent));
const note = computed(() => tp('{0} = เกินโควต้าบริษัท (ไม่เกินทะเบียนเรือ) → ผจก.อนุมัติ · {1} = มีส่วนลด → เซลล์ที่ดูแลยืนยันส่วนลดก่อน · ทั้งคู่จะยังไม่ confirm จนกว่าจะอนุมัติ',
  '<b>' + t('เกิน Capacity') + '</b>', '<b>' + t('ส่วนลด') + '</b>'));

function view(c: PendingCard) { ui.detailId = c.key; }
async function approve(c: PendingCard) {
  const label = /discount/.test(c.reason) ? (/over_cap/.test(c.reason) ? 'over cap + discount' : 'discount') : pendLabel(c.reason, t);
  const imp = await A.impact(c.serverId);
  const noSeat = imp.filter((o) => o.over_licence > 0);
  if (noSeat.length && !confirm('! This booking has no real seat behind it\n'
    + noSeat.map((o) => (o.route_name || o.route_id) + ' ' + o.service_date + ': over the registered seats by ' + o.over_licence).join('\n')
    + '\n\nYou can approve, but add a boat in Boat Operation before the trip.\nApprove anyway?')) return;
  if (!confirm('Approve booking ' + c.key + ' (' + label + ')?' + impactText(imp))) return;
  const j = await A.command('approve', c);
  if (!j) return;
  const over = (j.warnings ?? []).filter((w) => w.code === 'over_licence');
  api.toast(over.length
    ? { kind: 'pending', title: "Approved past the boats' registered seats · add a boat before the trip", id: c.key, status: 'CHECK', sub: over.map((w) => w.route_id + ' ' + w.service_date + ': ' + w.over_by + ' over').join(' · '), dur: 12000 }
    : { kind: 'success', title: 'Approved', id: c.key, status: 'CONFIRMED' });
}
async function reject(c: PendingCard) {
  const why = prompt('Reject booking ' + c.key + ' (' + pendLabel(c.reason, t) + ')\nReason (optional):', '');
  if (why === null) return;
  const j = await A.command('reject', c, why.trim() || undefined);
  if (j) api.toast({ kind: 'error', title: 'Rejected', id: c.key, status: 'REJECTED', sub: why.trim() });
}

let timer: ReturnType<typeof setTimeout> | null = null;
let stop: (() => void) | null = null;
onMounted(() => {
  void A.load(land.value);
  stop = onDataChange(() => { if (timer) clearTimeout(timer); timer = setTimeout(() => void A.load(land.value), 400); });
});
onBeforeUnmount(() => { if (timer) clearTimeout(timer); if (stop) stop(); });
</script>

<template>
  <div style="padding:16px 18px">
    <div style="display:flex;align-items:baseline;gap:10px;margin-bottom:14px">
      <span style="font-size:16px;font-weight:800;color:#A32D2D">{{ t('รออนุมัติ') }}</span>
      <span style="font-size:12px;color:#8a8a82">{{ tp('{0} รายการ · ต้องอนุมัติก่อนบุคกิ้งจะ confirm', cards.length) }}</span>
      <span v-if="A.loading" style="font-size:11px;color:var(--ink-soft,#888)">loading…</span>
    </div>
    <!-- laTp fills two bold words from legacy's own translation table (no user text) -->
    <div style="font-size:11px;color:#8a8a82;background:#FBF3E2;border:1px solid #EAD9B0;border-radius:8px;padding:8px 11px;margin-bottom:14px" v-html="note"></div>
    <div v-if="A.error && !A.pending" style="padding:12px;color:#A32D2D;font-size:12px">Could not read the approvals: {{ A.error }} <button type="button" class="bkv2-todaylink" @click="A.load(land)">Retry</button></div>

    <template v-if="cards.length">
      <div v-for="c in cards" :key="c.key" :data-bk="c.key" :style="`background:#fff;border:1px solid ${c.hasCap ? '#F0D9D2' : '#EAD9B0'};border-left:4px solid ${c.hasCap ? '#A32D2D' : '#A05A1A'};border-radius:10px;padding:13px 15px;margin-bottom:10px`">
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px">
          <span style="font-family:'DM Mono',monospace;font-weight:700;color:#1B2A55">{{ c.key }}</span>
          <span style="font-size:12px;color:#555">{{ c.lead }} · {{ c.agent }}</span>
          <span v-if="c.hasCap" style="font-size:11px;font-weight:700;color:#A32D2D;background:#FCEBEB;border-radius:6px;padding:2px 9px">{{ tp('เกิน cap +{0} ที่นั่ง', c.totOver || 0) }}</span>
          <span v-if="!c.hasCap && !c.discount" :style="`font-size:11px;font-weight:700;color:${c.reason === 'closed_day' ? '#A32D2D' : '#7A4A00'};background:${c.reason === 'closed_day' ? '#FCEBEB' : '#FBF0DD'};border-radius:6px;padding:2px 9px`"
            :title="c.reason === 'closed_day' ? t('ขายเข้ามาบนวันที่เส้นทางไม่ออก') : t('ระบบพักไว้อัตโนมัติตอน B2C sync')">{{ pendLabel(c.reason, t) }}</span>
          <span v-if="c.discount" style="font-size:11px;font-weight:700;color:#854F0B;background:#FAEEDA;border-radius:6px;padding:2px 9px">{{ t('ส่วนลด') }} ฿{{ c.discount.toLocaleString() }} · {{ t('รอเซลล์ยืนยัน') }}</span>
          <span style="margin-left:auto;font-size:10px;color:#999">{{ t('ขอโดย') }} {{ c.requestedBy }} · {{ c.requestedAt }}</span>
        </div>
        <table v-if="c.over.length" style="width:100%;border-collapse:collapse;font-size:11px;margin-bottom:10px">
          <thead><tr style="color:#999;font-size:9px;text-transform:uppercase"><th style="padding:3px 8px;text-align:left">Program</th><th style="padding:3px 8px;text-align:left">Date</th><th style="padding:3px 8px;text-align:center">Need</th><th style="padding:3px 8px;text-align:center">Over cap</th><th style="padding:3px 8px;text-align:center">Real seats left</th></tr></thead>
          <tbody><tr v-for="(o, i) in c.over" :key="i"><td style="padding:3px 8px">{{ o.name }}</td><td style="padding:3px 8px;font-family:'DM Mono',monospace">{{ o.date }}</td><td style="padding:3px 8px;text-align:center;font-family:'DM Mono',monospace">{{ o.need }}</td><td style="padding:3px 8px;text-align:center;font-family:'DM Mono',monospace;color:#A05A1A">+{{ o.overBy }}</td><td style="padding:3px 8px;text-align:center;font-family:'DM Mono',monospace;color:#0F6E56">{{ o.licFree }} license</td></tr></tbody>
        </table>
        <div v-else style="height:4px"></div>
        <div style="display:flex;gap:8px;justify-content:flex-end">
          <button type="button" style="background:#fff;border:1px solid #ddd;border-radius:7px;padding:6px 12px;font-size:11px;cursor:pointer;font-family:inherit;color:#185FA5" @click="view(c)">{{ t('ดูรายละเอียด') }}</button>
          <button type="button" :disabled="!!A.busy" style="background:#fff;border:1px solid #E6C9C3;color:#A32D2D;border-radius:7px;padding:6px 12px;font-size:11px;font-weight:600;cursor:pointer;font-family:inherit" @click="reject(c)">{{ t('ไม่อนุมัติ') }}</button>
          <button type="button" :disabled="!!A.busy" style="background:#0F6E56;border:none;color:#fff;border-radius:7px;padding:6px 14px;font-size:11px;font-weight:700;cursor:pointer;font-family:inherit" @click="approve(c)">✓ {{ A.busy === c.key ? '…' : t('อนุมัติ') }}</button>
        </div>
      </div>
    </template>
    <div v-else-if="A.pending" style="text-align:center;color:#c7c5bb;font-size:13px;padding:30px">{{ t('ไม่มีรายการรออนุมัติ') }}</div>

    <div v-if="decided.length" style="margin-top:18px">
      <div style="font-size:11px;font-weight:700;color:#8a8a82;text-transform:uppercase;letter-spacing:.05em;margin-bottom:4px">{{ t('ประวัติล่าสุด') }}</div>
      <div v-for="r in decided" :key="r.key" style="display:flex;align-items:center;gap:9px;padding:6px 10px;border-top:1px solid #f0eee7;font-size:11px">
        <span style="font-family:'DM Mono',monospace;color:#1B2A55">{{ r.key }}</span><span style="color:#666">{{ r.lead }}</span>
        <span :style="`margin-left:auto;font-weight:700;color:${r.ok ? '#0F6E56' : '#A32D2D'}`">{{ r.ok ? '✓ ' + t('อนุมัติ') : '✗ ' + t('ไม่อนุมัติ') }}</span>
        <span style="color:#999">{{ r.by }} · {{ r.at }}</span>
      </div>
    </div>
  </div>
</template>
