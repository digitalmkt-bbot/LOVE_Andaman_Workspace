<!-- §vue3a/3b · Booking detail in Vue (legacy bookingV2RenderBookingDetail): the top bar, the FOC and cancellation cards, the
     booking sheet (agent / guest copy), "Use this voucher" (copy switch, Copy as image, Save PNG / PDF, Print), "For staff only"
     and Activity. §vue5a: Cancel, Restore, Reduce pax and Reschedule run here through the server's commands (actions.ts, one dialog
     each, as legacy's); the FOC decision opens the same booking in legacy Booking (laOpenBooking). §vue6c: Edit opens the Vue form
     filled from this server copy (form/edit.ts); a booking the form cannot carry yet (editLegacyReasons) keeps Edit ↗ (legacy). Reads the booking
     again after any save that can touch it, this window's or another desk's. -->
<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { onDataChange } from '../../core/changes';
import { useBookingDetail } from '../stores/useBookingDetail';
import { fmtDateTime, focCount, focOf, money, voucherOf } from './voucher';
import { statusLabel } from '../list/format';
import VoucherDoc from './VoucherDoc.vue';
import DetailIcon from './DetailIcon.vue';
import StaffCard from './StaffCard.vue';
import ActivityCard from './ActivityCard.vue';
import { activityOf, staffOf } from './side';
import { copySheet, printSheet, savePdf, savePng, sheetFileName } from './exportSheet';
import { blockedReason, command, isHeld, restoreToasts, topActions, type ActionKey, type RestoreWarning } from './actions';
import { api } from '../../core/api';
import CancelDialog from './CancelDialog.vue';
import PartialDialog from './PartialDialog.vue';
import RescheduleDialog from './RescheduleDialog.vue';
import CxwDialog from '../cancellations/CxwDialog.vue';
import { cxwIsB2cKey, cxwNeed, cxwRowOfDetail, swapNotices } from '../cancellations/cancellations';
import { useCancellations } from '../stores/useCancellations';
import { useBookingForm } from '../stores/useBookingForm';
import { useBookingUi } from '../stores/useBookingUi';
import { editLegacyReasons, type EditBooking } from '../form/edit';

const props = defineProps<{ id: string }>();
const emit = defineEmits<{ (e: 'close'): void }>();
const d = useBookingDetail();

const tr = (th: string) => { try { return window.laT ? window.laT(th) : th; } catch { return th; } };
const bk = computed(() => (d.id === props.id ? d.booking : null));
const v = computed(() => (bk.value && d.names ? voucherOf(bk.value, d.names, d.mode, d.pierTimes, tr) : null));
const foc = computed(() => (bk.value ? focOf(bk.value) : null));
const nFoc = computed(() => (bk.value ? focCount(bk.value) : 0));
const status = computed(() => String(bk.value?.status || ''));
const cx = computed(() => bk.value?.cancellation || null);
const cxReason = computed(() => String(bk.value?.cancellation_reason || cx.value?.note || '').trim());
const nameCount = computed(() => v.value?.guests.length ?? 0);
const allNames = computed(() => !!bk.value && d.allNamesFor === props.id);
const staff = computed(() => (bk.value && d.names ? staffOf(bk.value, d.names) : null));
const events = computed(() => (bk.value ? activityOf(bk.value, d.history) : []));

/* Copy / Save / Print · the button says what happened for a moment (legacy bkVcFlash) */
const busy = ref('');
const flash = ref<Record<string, string>>({});
function say(k: string, txt: string) { flash.value = { ...flash.value, [k]: txt }; setTimeout(() => { const f = { ...flash.value }; delete f[k]; flash.value = f; }, 1600); }
const docEl = () => hold.value?.querySelector('.bkvc2-doc') as HTMLElement | null;
const fileName = (ext: string) => sheetFileName(bk.value?.voucher_ref || v.value?.code || 'booking', d.mode, ext);
async function run(k: string, fn: (el: HTMLElement) => Promise<string | void>) {
  const el = docEl(); if (!el || busy.value) return;
  busy.value = k;
  try { const r = await fn(el); say(k, r || 'Saved'); }
  catch (e) { say(k, 'Failed'); alert('Could not make the voucher image: ' + ((e as Error)?.message || e)); }
  finally { busy.value = ''; }
}
const doCopy = () => run('copy', async (el) => {
  const r = await copySheet(el, fileName('png'));
  if (r === 'saved') { alert('This browser did not allow copying an image. The voucher was saved as a PNG file instead.'); return 'Saved as file'; }
  return 'Copied';
});
const doPng = () => run('png', (el) => savePng(el, fileName('png')));
const doPdf = () => run('pdf', (el) => savePdf(el, fileName('pdf')));
function doPrint() { const el = docEl(); if (el && !printSheet(el, fileName('').replace(/.$/, ''))) alert('The browser blocked the print window. Allow pop-ups for this site and try again.'); }
const label = (k: string, base: string) => (busy.value === k ? 'Working...' : flash.value[k] || base);
const B2 = 'height:40px;border-radius:10px;border:1px solid #D5DBE6;background:#fff;color:#0B1E5B;font-family:inherit;font-size:13px;font-weight:600;cursor:pointer';

function legacy() {
  try { window.laOpenBooking?.({ tab: 'all', detail: props.id }); } catch (e) { console.warn('[laVue] open booking in legacy failed', e); }
}
/* §vue5a · the top bar's commands (legacy's buttons, same order and colours) */
const actions = computed(() => topActions(status.value));
const dialog = ref<'' | 'cancel' | 'partial' | 'reschedule'>('');
const restoring = ref(false);
const agentName = computed(() => (bk.value?.agent_id && d.names?.agent.get(bk.value.agent_id)) || '');
const routeName = (id: string) => d.names?.route.get(id)?.name || id;
/* §vue6c · Edit: in Vue unless the booking has something the form does not carry yet (then legacy's, as before) */
const form = useBookingForm();
const ui = useBookingUi();
const editWhy = computed(() => {
  const b = bk.value; if (!b) return [];
  return editLegacyReasons(b as unknown as EditBooking, !!(b.agent_id && d.names?.agentInfo?.get(b.agent_id)?.house));
});
function edit() {
  const b = bk.value; if (!b) return;
  if (editWhy.value.length) { legacy(); return; }
  if (form.openEdit(b as unknown as EditBooking)) ui.formOpen = true;
}
function act(k: ActionKey) {
  const b = bk.value; if (!b) return;
  if (k === 'edit') { edit(); return; }
  const why = blockedReason(k, b);
  if (why) { alert(why); return; }
  if (k === 'restore') void restore();
  else dialog.value = k;
}
async function restore() {
  const b = bk.value; if (!b || restoring.value) return;
  if (!confirm('Restore (un-cancel) booking ' + (b.voucher_ref || b.code || b.external_id || b.id) + ' back to Confirmed?')) return;
  restoring.value = true;
  const r = await command<{ warnings?: RestoreWarning[] }>(b, 'restore', {}, 'Restore');
  restoring.value = false;
  if (r.ok && !isHeld(r.answer)) for (const x of restoreToasts(b.external_id || b.id, r.answer?.warnings)) api.toast(x);
}
function closed() { dialog.value = ''; }

/* §vue5c · §cxWhy: a booking cancelled without a reason gets the red card and its dialog (legacy cxwDetailCard / cxwOpen(id)).
   The edit controls are always shown, as legacy's (cxwCanEdit only stops the save): the server refuses one who may not (403). */
const cxs = useCancellations();
const needWhy = computed(() => cxwNeed(bk.value));
const whyB2c = computed(() => (bk.value ? cxwIsB2cKey(bk.value) : false));
const whyOpen = ref(false);
const whyRows = computed(() => {
  const b = bk.value; if (!b || !needWhy.value) return [];
  return [cxwRowOfDetail(b, cxs.cxw?.bookings.find((x) => x.id === b.id), routeName)];
});
function openWhy() { whyOpen.value = true; if (!cxs.cxw) void cxs.loadCxw(); }
/* legacy bkSwBanner: a mid-trip boat swap record on one of the trip days that names this booking */
const tripDays = computed(() => [...new Set((bk.value?.trips ?? []).map((t) => t.service_date || '').filter(Boolean))].sort());
const swaps = computed(() => {
  const b = bk.value; if (!b) return [];
  const nm = (id: string) => d.boats?.get(id) || id || '-';
  return swapNotices(tripDays.value, d.swapRows, [b.external_id || b.id, b.id], nm);
});
watch(() => [bk.value?.id, tripDays.value.join(',')] as const, ([id]) => { if (id) void d.loadSwaps(props.id, tripDays.value); }, { immediate: true });
function moved(editPickup: boolean) { closed(); if (editPickup) legacy(); }
function toggleNames() { d.allNamesFor = d.allNamesFor === props.id ? null : props.id; }

/* the sheet is laid out at 900px and scaled down whole on a narrow screen (legacy bkVcFit) */
const hold = ref<HTMLElement | null>(null);
const zoom = ref('');
function fit() { const w = hold.value?.clientWidth || 0; zoom.value = w > 0 && w < 900 ? String(w / 900) : ''; }
let ro: ResizeObserver | null = null;

/* be-at-pier times the booking does not carry: asked once each */
watch(v, (x) => { for (const t of x?.trips ?? []) if (t.askTime) void d.loadPierTime(t.askTime); });

let timer: ReturnType<typeof setTimeout> | null = null;
let stop: (() => void) | null = null;
onMounted(() => {
  void d.load(props.id);
  stop = onDataChange((c) => {
    if (!/booking|approval|foc|cancel|resched|pickup|route|agent/i.test(c.kind) && !c.kind.startsWith('remote:')) return;
    const dates = (bk.value?.trips ?? []).map((t) => t.service_date || '');
    if (c.days && !c.days.some((x) => dates.includes(x)) && !c.own) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => void d.load(props.id), 400);
  });
  if (typeof ResizeObserver !== 'undefined') { ro = new ResizeObserver(fit); }
});
watch(hold, (el, old) => { if (old && ro) ro.unobserve(old); if (el) { ro?.observe(el); void nextTick(fit); } });
watch(() => props.id, (id) => void d.load(id));
onBeforeUnmount(() => { if (timer) clearTimeout(timer); if (stop) stop(); ro?.disconnect(); });
</script>

<template>
  <div class="bkv2-nb bkv2-vc" style="padding:24px;background:var(--sand-mid)">
    <div class="bkv2-nb-topbar" style="margin-right:0">
      <button class="bkv2-nb-back" type="button" @click="emit('close')"><DetailIcon name="back" :size="13" /> Back to list</button>
      <template v-if="bk">
        <div class="bkv2-nb-title">{{ v?.code || id }}</div>
        <span class="bkv2-chip" :class="status" style="font-size:11px"><span class="dot"></span>{{ statusLabel(status) }}</span>
        <span v-if="nFoc > 0" class="bkv2-foc-flag">FOC {{ nFoc }}{{ foc?.status ? ' · ' + foc.status : '' }}</span>
        <div style="margin-left:auto;display:flex;gap:8px;align-items:center">
          <span v-if="d.loading" style="font-size:11px;color:var(--ink-soft,#888)">refreshing…</span>
          <template v-for="k in actions" :key="k">
            <button v-if="k === 'edit'" class="bkv2-nb-btn bkvue-edit" type="button" :title="editWhy.length ? 'Edit opens this booking in legacy Booking · ' + editWhy.join(' · ') : 'Edit this booking'" style="display:inline-flex;align-items:center;gap:6px" @click="act(k)"><DetailIcon name="edit" :size="13" /> Edit{{ editWhy.length ? ' ↗' : '' }}</button>
            <button v-else-if="k === 'reschedule'" class="bkv2-nb-btn" type="button" style="display:inline-flex;align-items:center;gap:6px;color:#185FA5;border-color:rgba(24,95,165,0.3)" @click="act(k)"><DetailIcon name="clock" :size="13" /> Reschedule</button>
            <button v-else-if="k === 'partial'" class="bkv2-nb-btn" type="button" style="display:inline-flex;align-items:center;gap:6px;color:#A05A1A;border-color:rgba(160,90,26,0.3)" @click="act(k)">− Reduce pax</button>
            <button v-else-if="k === 'cancel'" class="bkv2-nb-btn" type="button" style="display:inline-flex;align-items:center;gap:6px;color:#c43a2e;border-color:rgba(196,58,46,0.3)" @click="act(k)"><DetailIcon name="cancel" :size="13" /> Cancel</button>
            <button v-else class="bkv2-nb-btn" type="button" :disabled="restoring" style="display:inline-flex;align-items:center;gap:6px;color:#0F6E56;border-color:rgba(15,110,86,0.35)" @click="act(k)">&#8634; กู้คืน (Restore)</button>
          </template>
        </div>
      </template>
      <div v-else class="bkv2-nb-title">{{ d.error === 'not_found' ? 'Booking not found' : 'Loading…' }}</div>
    </div>

    <div v-if="d.error === 'not_found' && !bk" style="padding:40px;text-align:center;color:var(--ink-soft)">The booking <code>{{ id }}</code> was not found.</div>
    <div v-else-if="d.error && !bk" style="padding:24px;text-align:center;color:#A32D2D;font-size:12px">
      Could not read booking {{ id }}: {{ d.error }} <button type="button" class="bkv2-todaylink" @click="d.load(id)">Retry</button>
    </div>

    <div v-else-if="bk && v" class="bkvc2-grid">
      <div class="bkvc2-main">
        <div v-if="d.error" style="padding:8px 12px;border:1px solid #F1C9C9;background:#FDF3F3;border-radius:8px;color:#A32D2D;font-size:12px">Could not refresh: {{ d.error }} · showing the last answer</div>

        <div v-for="s in swaps" :key="s.date + s.from" class="bkvue-swap" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;font-size:12.5px;background:#EFF0FC;border:1px solid #BEC2EE;border-radius:10px;padding:9px 13px;color:#3730A3;margin-bottom:12px">
          <b>&#128257; มีเหตุเปลี่ยนเรือ {{ s.date }}</b><span>{{ s.text }}</span>
        </div>

        <div v-if="foc && foc.status === 'pending'" class="bkv2-nb-card" style="border-color:#F59E0B;background:#FFF7E6">
          <div style="display:flex;align-items:flex-start;gap:12px">
            <div style="width:36px;height:36px;border-radius:50%;background:#F59E0B;color:white;display:flex;align-items:center;justify-content:center;flex-shrink:0"><DetailIcon name="foc" :size="18" /></div>
            <div style="flex:1;min-width:0">
              <div style="font-size:13px;font-weight:800;color:#92400E;margin-bottom:4px">FOC Approval Pending · {{ foc.count }} pax</div>
              <div style="font-size:12px;color:#7C5C0A;line-height:1.5">{{ foc.reason || '(no reason given)' }}</div>
              <div style="font-size:11px;color:#8B6914;margin-top:6px">Requested by {{ foc.requestedBy || '—' }} · {{ fmtDateTime(foc.requestedAt) }}</div>
            </div>
            <button type="button" class="bkv2-nb-btn" style="flex-shrink:0" title="Approve or reject in legacy Booking" @click="legacy">Approve / Reject ↗</button>
          </div>
        </div>
        <div v-else-if="foc && foc.status !== 'replaced'" class="bkv2-nb-card" :style="`border-color:${foc.status === 'approved' ? '#10B981' : '#c43a2e'};background:${foc.status === 'approved' ? '#ECFDF5' : '#FEF2F2'}`">
          <div style="display:flex;align-items:center;gap:10px">
            <div :style="`width:28px;height:28px;border-radius:50%;background:${foc.status === 'approved' ? '#10B981' : '#c43a2e'};color:white;display:flex;align-items:center;justify-content:center;flex-shrink:0`"><DetailIcon :name="foc.status === 'approved' ? 'check' : 'x'" /></div>
            <div style="flex:1;min-width:0">
              <div :style="`font-size:12px;font-weight:800;color:${foc.status === 'approved' ? '#065F46' : '#7F1D1D'}`">FOC {{ foc.status }} · {{ foc.count }} pax</div>
              <div :style="`font-size:11px;color:${foc.status === 'approved' ? '#047857' : '#991B1B'}`">{{ foc.status === 'rejected' && foc.rejectReason ? foc.rejectReason + ' · ' : '' }}by {{ foc.decidedBy || '—' }} · {{ fmtDateTime(foc.decidedAt) }}</div>
            </div>
          </div>
        </div>

        <div v-if="needWhy" class="bkv2-nb-card cxw-card" style="border-color:#E89A92;background:#FDEEEC">
          <div style="display:flex;align-items:center;gap:11px">
            <div style="flex:1;min-width:0"><div style="font-size:12.5px;font-weight:800;color:#A32D2D">ยกเลิกแล้ว · ยังไม่ระบุเหตุผล</div>
              <div style="font-size:11.5px;color:#8a3a30;line-height:1.5;margin-top:1px">{{ whyB2c ? 'ยกเลิกจาก B2C (ลูกค้ายกเลิก หรือลบรายการที่ B2C)' : 'ยกเลิกโดยไม่มีเหตุผลในระบบ' }} · ต้องระบุเหตุผล</div></div>
            <button type="button" style="background:#A32D2D;color:#fff;border:none;font-family:inherit;font-size:12px;font-weight:700;padding:7px 14px;border-radius:8px;cursor:pointer;flex-shrink:0" @click="openWhy">ระบุเหตุผล</button>
          </div>
        </div>
        <div v-if="cx" class="bkv2-nb-card" style="border-color:#E89A92;background:#FDEEEC">
          <div style="display:flex;align-items:center;gap:11px">
            <div style="width:30px;height:30px;border-radius:50%;background:#A32D2D;color:#fff;display:flex;align-items:center;justify-content:center;flex-shrink:0"><DetailIcon name="cancel" :size="15" /></div>
            <div style="flex:1;min-width:0">
              <div style="font-size:12.5px;font-weight:800;color:#A32D2D">Cancelled · {{ cx.charge_type === 'full' ? 'Full charge ' + money(cx.charge_amount) : cx.charge_type === 'partial' ? 'Charge ' + money(cx.charge_amount) : 'No charge' }}</div>
              <div style="font-size:11.5px;color:#8a3a30;line-height:1.5;margin-top:1px">{{ cxReason || '(no reason)' }}</div>
              <div style="font-size:10px;color:#9a6a62;margin-top:3px">{{ fmtDateTime(cx.at) }}{{ cx.by ? ' · by ' + cx.by : '' }}{{ (cx.charge_amount ?? 0) > 0 ? ' · billed as a cancellation-fee invoice' : '' }}</div>
            </div>
          </div>
        </div>

        <div ref="hold" class="bkvc2-hold"><VoucherDoc :v="v" :all-names="allNames" :style="zoom ? { zoom } : undefined" /></div>
      </div>

      <div class="bkvc2-side">
        <div class="bkv2-nb-card bkvc2-use">
          <div style="font-size:17px;font-weight:700;color:#0B1E5B">Use this voucher</div>
          <div style="font-size:12.5px;color:#6B7693">Confirm back to the agent, or save a copy</div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-top:12px;padding:4px;border-radius:12px;background:#EEF2F8">
            <button v-for="m in ([['agent', 'Agent copy', 'with Billing total'], ['guest', 'Guest copy', 'no Billing box']] as const)" :key="m[0]" type="button" @click="d.mode = m[0]"
              :style="`height:54px;border-radius:9px;border:none;cursor:pointer;font-family:inherit;display:flex;flex-direction:column;align-items:center;justify-content:center;${d.mode === m[0] ? 'background:#fff;box-shadow:0 1px 2px rgba(11,30,91,.14);color:#0B1E5B' : 'background:transparent;color:#3E4A6B'}`">
              <span :style="`font-size:13.5px;font-weight:${d.mode === m[0] ? 700 : 600}`">{{ m[1] }}</span><span style="font-size:11.5px;color:#6B7693">{{ m[2] }}</span></button>
          </div>
          <button type="button" :disabled="!!busy" style="display:flex;align-items:center;justify-content:center;width:100%;height:44px;margin-top:12px;border-radius:12px;border:none;background:#0B1E5B;color:#fff;font-family:inherit;font-size:14px;font-weight:700;cursor:pointer" @click="doCopy">{{ label('copy', 'Copy as image') }}</button>
          <div style="margin-top:4px;font-size:12px;color:#6B7693;text-align:center">then paste into LINE, WhatsApp or email</div>
          <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-top:10px">
            <button type="button" :disabled="!!busy" :style="B2" @click="doPng">{{ label('png', 'Save PNG') }}</button>
            <button type="button" :disabled="!!busy" :style="B2" @click="doPdf">{{ label('pdf', 'Save PDF') }}</button>
            <button type="button" :style="B2" @click="doPrint">Print</button>
          </div>
          <div v-if="nameCount > 10" style="display:flex;align-items:center;gap:10px;margin-top:12px;padding:9px 12px;border-radius:10px;background:#EEF2F8">
            <span style="flex:1;min-width:0;font-size:12.5px;color:#3E4A6B;line-height:1.35"><b style="color:#0B1E5B">{{ nameCount }} guest names</b><br>{{ allNames ? 'all names are on the sheet' : 'sheet shows the first 10 + ' + (nameCount - 10) + ' more' }}</span>
            <button type="button" :style="`flex:none;height:34px;padding:0 14px;border-radius:9px;border:1px solid #0B1E5B;background:${allNames ? '#0B1E5B' : '#fff'};color:${allNames ? '#fff' : '#0B1E5B'};font-family:inherit;font-size:13px;font-weight:700;cursor:pointer`" @click="toggleNames">{{ allNames ? 'Show 10' : 'More' }}</button>
          </div>
          <div style="margin-top:12px;padding-top:10px;border-top:1px solid #ECEFF4;font-size:12px;color:#6B7693;line-height:1.5">
            {{ d.mode === 'guest' ? 'Guest copy has no Billing box. Agent name, trip date, pickup time and cash on tour stay.' : 'Agent copy shows the Billing total only. No price per trip or per add-on.' }} Agent code and rate type are on neither copy.
          </div>
        </div>
        <StaffCard v-if="staff" :c="staff" />
        <ActivityCard :events="events" />
      </div>
    </div>
    <template v-if="bk">
      <CancelDialog v-if="dialog === 'cancel'" :bk="bk" :agent-name="agentName" @close="closed()" @done="closed()" />
      <PartialDialog v-else-if="dialog === 'partial'" :bk="bk" :route-name="routeName" @close="closed()" @done="closed()" />
      <RescheduleDialog v-else-if="dialog === 'reschedule'" :bk="bk" :agent-name="agentName" @close="closed()" @done="moved" />
      <CxwDialog v-if="whyOpen" :rows="whyRows" @close="whyOpen = false" />
    </template>
  </div>
</template>
