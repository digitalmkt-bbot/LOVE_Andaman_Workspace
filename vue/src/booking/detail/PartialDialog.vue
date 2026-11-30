<!-- §vue5a · Reduce pax · partial cancel (legacy bookingV2PartialModal / PartialRecalc / PartialConfirm): one trip, the heads to take
     off it by pax kind, a reason, and who of them is charged / waived. The ฿ figures are the server's proposal
     (POST /partial-cancel/preview, asked again whenever the heads or the charged count change) and stay editable, as legacy's.
     Confirm → POST /v1/bookings/{id}/partial-cancel. Closes only once the server said yes. -->
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import ActionModal from './ActionModal.vue';
import type { DetailBooking } from './types';
import { PAX_KEYS, codeOf, command, loadCategories, partialBody, partialProblem, partialSplit, paxAll, previewBody, previewPartial, shortRoute, type CancelCategory, type PartialForm } from './actions';

const props = defineProps<{ bk: DetailBooking; routeName: (id: string) => string }>();
const emit = defineEmits<{ (e: 'close'): void; (e: 'done'): void }>();

const cats = ref<CancelCategory[]>([]);
const tripIdx = ref(0);
const remove = ref<Record<string, string | number>>({});
const category = ref('');
const note = ref('');
const chargedCount = ref<string | number>(0);
const chargedAmount = ref<string | number>(0);
const waivedAmount = ref<string | number>(0);
const previewNote = ref('');
const busy = ref(false);

const trips = computed(() => props.bk.trips ?? []);
const trip = computed(() => trips.value[tripIdx.value] || { route_id: '', pax: {} as Record<string, number> });
const tripLabel = (t: { route_id: string; service_date?: string | null; pax?: Record<string, number> }) =>
  (shortRoute(props.routeName(t.route_id)) || t.route_id || 'trip') + ' · ' + (t.service_date || '') + ' · ' + paxAll(t.pax) + ' pax';
const rows = computed(() => PAX_KEYS.filter(([k]) => (trip.value.pax?.[k] ?? 0) > 0).map(([k, lab]) => ({ k, lab, n: trip.value.pax![k]! })));
const form = (): PartialForm => ({ tripId: (trip.value as { id?: string }).id || '', tripPax: trip.value.pax || {}, remove: remove.value, category: category.value, note: note.value,
  chargedCount: chargedCount.value, chargedAmount: chargedAmount.value, waivedAmount: waivedAmount.value });
const split = computed(() => partialSplit({ tripPax: trip.value.pax || {}, remove: remove.value, chargedCount: chargedCount.value }));

function resetTrip() { const r: Record<string, number> = {}; for (const x of rows.value) r[x.k] = 0; remove.value = r; chargedCount.value = 0; chargedAmount.value = 0; waivedAmount.value = 0; previewNote.value = ''; }
watch(tripIdx, resetTrip);

/* legacy bookingV2PartialRecalc: the charged count is clamped to the heads removed, the ฿ boxes are refilled (here: the server's figures) */
let seq = 0, timer: ReturnType<typeof setTimeout> | null = null;
function recalc() {
  const s = split.value;
  if (String(chargedCount.value) !== String(s.charged)) chargedCount.value = s.charged;
  if (timer) clearTimeout(timer);
  const my = ++seq;
  if (!s.total || !form().tripId) { chargedAmount.value = 0; waivedAmount.value = 0; previewNote.value = ''; return; }
  timer = setTimeout(async () => {
    try {
      const p = await previewPartial(props.bk, previewBody(form(), cats.value));
      if (my !== seq) return;
      chargedAmount.value = Math.round(p?.charged?.amount ?? 0); waivedAmount.value = Math.round(p?.waived?.amount ?? 0); previewNote.value = '';
    } catch (e) {
      if (my !== seq) return;
      chargedAmount.value = 0; waivedAmount.value = 0; previewNote.value = (e as Error)?.message || String(e);
    }
  }, 200);
}

watch(() => [JSON.stringify(remove.value), String(chargedCount.value), tripIdx.value], recalc);
onMounted(async () => { resetTrip(); cats.value = await loadCategories(); });
onBeforeUnmount(() => { if (timer) clearTimeout(timer); seq++; });

async function confirmReduce() {
  if (busy.value) return;
  const f = form();
  const bad = partialProblem(f);
  if (bad) { alert(bad); return; }
  busy.value = true;
  const r = await command(props.bk, 'partial-cancel', partialBody(f), 'Reduce pax');
  busy.value = false;
  if (r.ok) emit('done');
}
const L = 'font-size:11px;font-weight:700;color:var(--fd-ink-soft);display:block;text-transform:uppercase;letter-spacing:.04em';
const SEL = 'width:100%;font-size:12.5px;font-family:inherit;border:1px solid var(--fd-line);border-radius:8px;padding:8px 9px;margin-bottom:12px;box-sizing:border-box';
const NUM = 'font-size:13px;border:1px solid var(--fd-line);border-radius:7px;font-family:inherit;text-align:right';
</script>

<template>
  <ActionModal title="Reduce pax · partial cancel" color="#A05A1A" :sub="codeOf(bk)" @close="emit('close')">
    <label :style="L + ';margin-bottom:6px'">Trip</label>
    <select v-if="trips.length > 1" v-model.number="tripIdx" class="bkp-trip" :style="SEL">
      <option v-for="(x, i) in trips" :key="i" :value="i">{{ tripLabel(x) }}</option>
    </select>
    <div v-else style="font-size:11.5px;color:var(--fd-ink-soft);margin-bottom:10px">{{ tripLabel(trip) }}</div>
    <label :style="L + ';margin-bottom:4px'">Pax to remove</label>
    <div style="margin-bottom:14px">
      <div v-for="x in rows" :key="x.k" style="display:flex;align-items:center;justify-content:space-between;padding:5px 0;border-bottom:0.5px solid rgba(0,0,0,.05)">
        <span style="font-size:12.5px">{{ x.lab }} <span style="color:var(--fd-ink-soft);font-family:'DM Mono',monospace">({{ x.n }})</span></span>
        <span style="font-size:11px;color:var(--fd-ink-soft)">remove <input v-model="remove[x.k]" :class="'bkp-rm-' + x.k" type="number" min="0" :max="x.n" :style="NUM + ';width:60px;padding:4px 8px;margin-left:6px'"></span>
      </div>
      <div v-if="!rows.length" style="font-size:11.5px;color:var(--fd-ink-soft)">No pax on this trip</div>
    </div>
    <label :style="L + ';margin-bottom:5px'">Reason <span style="color:#A32D2D">*</span></label>
    <select v-model="category" class="bkp-cat" :style="SEL">
      <option value="">— Select reason (เลือกประเภท) —</option>
      <option v-for="r in cats" :key="r.code" :value="r.code">{{ r.en + ' (' + r.th + ')' }}</option>
    </select>
    <label :style="L + ';margin-bottom:6px'">การเงิน <span style="font-weight:400;text-transform:none">· แยกคนที่ชาร์จ / ไม่ชาร์จ</span></label>
    <div style="background:#FAF7F2;border:1px solid var(--fd-line);border-radius:10px;padding:11px 12px;margin-bottom:12px">
      <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:10px"><span style="color:var(--fd-ink-soft)">ลดทั้งหมด</span><span style="font-weight:700;font-family:'DM Mono',monospace"><span class="bkp-totrem">{{ split.total }}</span> คน</span></div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:9px">
        <span style="font-size:12.5px;color:#A05A1A;font-weight:600">เก็บเงิน (ชาร์จ)</span>
        <span style="display:flex;align-items:center;gap:6px"><input v-model="chargedCount" class="bkp-chg-cnt" type="number" min="0" :style="NUM + ';width:46px;padding:4px 7px'"><span style="font-size:11.5px;color:var(--fd-ink-soft)">คน ·</span><span style="font-size:11px;color:var(--fd-ink-soft)">฿</span><input v-model="chargedAmount" class="bkp-chg-amt" type="number" min="0" :style="NUM + ';width:88px;padding:4px 8px'"></span>
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
        <span style="font-size:12.5px;color:#0F6E56;font-weight:600">ไม่เก็บ / คืนเงิน</span>
        <span style="display:flex;align-items:center;gap:6px"><span class="bkp-waive-cnt" style="display:inline-block;width:46px;text-align:right;font-size:13px;font-family:'DM Mono',monospace;font-weight:700">{{ split.waived }}</span><span style="font-size:11.5px;color:var(--fd-ink-soft)">คน ·</span><span style="font-size:11px;color:var(--fd-ink-soft)">฿</span><input v-model="waivedAmount" class="bkp-waive-amt" type="number" min="0" :style="NUM + ';width:88px;padding:4px 8px'"></span>
      </div>
      <div style="font-size:10.5px;color:var(--fd-ink-soft);margin-top:9px;line-height:1.45">ยอดคืนเงิน = เฉพาะช่อง "ไม่เก็บ" · "ชาร์จ" = เก็บเป็นค่าธรรมเนียมยกเลิก (เป็นรายได้) · ตัวเลข ฿ auto จากราคาต่อหัว แก้ได้</div>
      <div v-if="previewNote" class="bkp-preview-note" style="font-size:10.5px;color:#A32D2D;margin-top:6px;line-height:1.45">{{ previewNote }}</div>
    </div>
    <label :style="L + ';margin-bottom:4px'">Note <span style="font-weight:400;text-transform:none">· optional</span></label>
    <textarea v-model="note" class="bkp-note" placeholder="เช่น ชื่อคนที่ยกเลิก / เหตุผล" style="width:100%;min-height:50px;font-size:12px;font-family:inherit;border:1px solid var(--fd-line);border-radius:8px;padding:8px;box-sizing:border-box"></textarea>
    <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px">
      <button type="button" style="background:#fff;border:1px solid var(--fd-line);color:var(--fd-ink);font-family:inherit;font-size:12px;padding:9px 15px;border-radius:9px;cursor:pointer" @click="emit('close')">Back</button>
      <button type="button" class="bkvue-confirm" :disabled="busy" style="background:#A05A1A;color:#fff;border:none;font-family:inherit;font-size:12px;font-weight:600;padding:9px 18px;border-radius:9px;cursor:pointer" @click="confirmReduce">{{ busy ? 'Sending…' : 'Confirm reduce' }}</button>
    </div>
  </ActionModal>
</template>
