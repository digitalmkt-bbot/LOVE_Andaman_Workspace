<!-- §vue7n · the Seat Locks tab's windows for one lock, in one place, so that By trip opens the same ones (legacy draws them from
     bookingV2LockOverlays / bookingV2BoatLockModal on every tab: "rendered GLOBALLY by bookingV2Render so they work from any tab").
     What they send is the Seat Locks tab's (§vue4c lockActions.ts, §vue4d lockForms.ts), unchanged:
       + ที่นั่ง (the "ที่นั่งว่างไม่พอ" question on 409 seats_short), คืน, new lock / edit lock, + sub-group,
       the whole-boat hold (new / edit, the server's boat list, ปล่อยลำ, เหมาลำ → the Vue booking form),
       the lock window opened by ประวัติ / ⚙ / จัดการ (legacy bookingV2LockManageOpen: head, figures, history, its buttons).
     The parent opens them through the exposed open* functions; every write is runLock's (api.queue, wrote('seat_lock')). -->
<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { api } from '../../core/api';
import { useBookingForm } from '../stores/useBookingForm';
import { useBookingUi } from '../stores/useBookingUi';
import { useLocks } from '../stores/useLocks';
import { addDays, heldRemaining, holderName, rounds, routeName, spans, subRoom, unalloc, ymd, type Lock } from './locks';
import { addProblem, addReqs, autoAdjustedMsg, boatReleaseAsk, boatReleaseReq, lockToday, releaseMax, releaseReqs, releaseScope, runLock,
  type LockReq, type PendMode, type ShortDay } from './lockActions';
import { createReq, editBody, editHoldForm, editLockForm, editLocked, editReqs, historyRows, holdReq, HOLD_ANYWAY, newHoldForm, newLockForm, subDays, subReq,
  type BoatOption, type HistoryRow, type HoldForm, type LockForm, type SubForm } from './lockForms';
import LockFormDialog from './LockFormDialog.vue';
import SubGroupDialog from './SubGroupDialog.vue';
import BoatHoldDialog from './BoatHoldDialog.vue';
import LockHistoryDialog from './LockHistoryDialog.vue';
import AddSeatsDialog from './AddSeatsDialog.vue';
import ReleaseSeatsDialog from './ReleaseSeatsDialog.vue';
import PendAskDialog from './PendAskDialog.vue';

const S = useLocks();
const ui = useBookingUi();
const busy = ref(false);
const today = () => lockToday();

/* §vue4d · เหมาลำ (legacy bookingV2BoatLockToCharter): the Vue booking form, a charter of the hold's boat on its route and day for its
   agent; the save converts the hold (useBookingForm.openFromHold / save) */
const form = useBookingForm();
function convert(l: Lock) {
  if (l.status !== 'active' || !l.boatId) return;
  holdDlg.value = null;
  void form.openFromHold({ id: l.id, version: l.version, agentId: l.holderType === 'agent' ? l.holderId : null, routeId: l.routeId, date: l.date, boatId: l.boatId });
  ui.formOpen = true;
}

/* + ที่นั่ง: the dialog stays until the server says yes; 409 seats_short asks legacy's pending question and resends */
const addDlg = ref<{ lock: Lock; add: string; note: string } | null>(null);
function openAdd(l: Lock) { addDlg.value = { lock: l, add: '5', note: '' }; }
async function submitAdd(mode: PendMode | null) {
  const m = addDlg.value; if (!m || busy.value) return;
  const p = addProblem(m.add); if (p) { window.alert(p); return; }
  busy.value = true;
  const out = await runLock('Seats not added', addReqs(m.lock, m.add, m.note, mode, lockToday()), { onShort: true });
  busy.value = false;
  if (out.ok) {
    addDlg.value = null;
    const msg = autoAdjustedMsg(out.answer); if (msg) setTimeout(() => window.alert(msg), 0);
  } else if (out.short) pendAsk.value = { kind: 'add', routeId: m.lock.routeId, short: out.short, run: (md) => submitAdd(md) };
}
const pendAsk = ref<{ kind: 'create' | 'add' | 'edit'; routeId: string; short: ShortDay[]; run: (m: PendMode) => void } | null>(null);
function pendGo(mode: PendMode | 'cancel') { const a = pendAsk.value; pendAsk.value = null; if (a && mode !== 'cancel') a.run(mode); }
/* คืน: legacy's Release seats dialog, its ceiling the server's figure */
const relDlg = ref<{ lock: Lock; max: number; value: number; scope: { text: string; wide: boolean } } | null>(null);
function openRelease(l: Lock) { const max = releaseMax(l, lockToday()); relDlg.value = { lock: l, max, value: max, scope: releaseScope(l) }; }
async function submitRelease() {
  const m = relDlg.value; if (!m || busy.value) return;
  const n = Math.min(Math.max(0, m.value | 0), m.max);
  if (n <= 0) { relDlg.value = null; return; }
  busy.value = true;
  const out = await runLock('Seats not released', releaseReqs(m.lock, n, lockToday()));
  busy.value = false;
  if (out.ok) relDlg.value = null;
}

/* new lock / edit lock: the window stays until the server says yes; 409 seats_short asks the pending question and resends */
const lockDlg = ref<{ form: LockForm; lock: Lock | null } | null>(null);
function openNewLock() { lockDlg.value = { form: newLockForm(), lock: null }; }
function openEdit(l: Lock) { if (S.names) lockDlg.value = { form: editLockForm(l, S.names), lock: l }; }
async function submitLock(mode: PendMode | null = null) {
  const m = lockDlg.value; if (!m || busy.value || !S.names) return;
  let reqs: LockReq[]; let routeId = m.form.routeId;
  if (m.lock) {
    const b = editBody(m.lock, m.form, S.names); if ('alert' in b) { window.alert(b.alert); return; }
    if (!Object.keys(b.body).length) { lockDlg.value = null; return; }
    reqs = editReqs(m.lock, b.body, mode, today()); routeId = String(b.body.route_id || m.lock.routeId);
  } else {
    const c = createReq(m.form, S.names, mode); if ('alert' in c) { window.alert(c.alert); return; }
    reqs = [c.req];
  }
  busy.value = true;
  const out = await runLock('Seat lock not saved', reqs, { onShort: true });
  busy.value = false;
  if (out.ok) {
    lockDlg.value = null;
    const msg = autoAdjustedMsg(out.answer); if (msg) setTimeout(() => window.alert(msg), 0);
  } else if (out.short) pendAsk.value = { kind: m.lock ? 'edit' : 'create', routeId, short: out.short, run: (md) => submitLock(md) };
}
const lockLocked = computed(() => !!(lockDlg.value?.lock && editLocked(lockDlg.value.lock, S.locks)));
/* + sub-group */
const canSub = (l: Lock) => l.status === 'active' && (spans(l) ? subRoom(l, today()) : unalloc(l, today())) > 0;
const subDlg = ref<{ lock: Lock; form: SubForm } | null>(null);
function openSub(l: Lock) { subDlg.value = { lock: l, form: { name: '', qty: '', reason: '', date: '' } }; }
async function submitSub() {
  const m = subDlg.value; if (!m || busy.value) return;
  const r = subReq(m.lock, m.form); if ('alert' in r) { window.alert(r.alert); return; }
  busy.value = true;
  const out = await runLock('Sub-group not saved', [r.req]);
  busy.value = false;
  if (out.ok) { subDlg.value = null; const msg = autoAdjustedMsg(out.answer); if (msg) setTimeout(() => window.alert(msg), 0); }
}
/* whole-boat hold, new and edit: the server's boat list for the route and day (read again when either changes) */
const holdDlg = ref<{ form: HoldForm; lock: Lock | null; options: BoatOption[] | null } | null>(null);
function openHold(l?: Lock) {
  if (!S.names) return;
  holdDlg.value = { form: l ? editHoldForm(l, S.names) : newHoldForm(addDays(ymd(new Date()), 1)), lock: l ?? null, options: null };
}
let optAsk = 0;
watch(() => (holdDlg.value ? [holdDlg.value.form.routeId, holdDlg.value.form.date] : null), (now, was) => {
  const m = holdDlg.value; if (!m || !now) return;
  // legacy bookingV2BoatLockSet: a new hold's boat is picked again on another day; an edited hold keeps its boat
  if (was && now[1] !== was[1] && !m.form.editId) m.form.boatId = '';
  m.options = null;
  const [routeId, date] = now as string[]; if (!routeId || !date) { m.options = []; return; }
  const ask = ++optAsk;
  S.boatOptions(routeId, date, m.form.editId).then((o) => { if (ask === optAsk && holdDlg.value === m) m.options = o; },
    (e) => { if (ask === optAsk && holdDlg.value === m) m.options = []; console.warn('[laVue] boat options not read · ' + ((e as Error)?.message || e)); });
}, { immediate: true });
function pickBoat(id: string) {
  const m = holdDlg.value; if (!m) return;
  m.form.boatId = id;
  // legacy: the promised seats follow the boat picked until they were typed
  if (!m.form.capTouched) m.form.minCap = String(m.options?.find((b) => b.boat_id === id)?.capacity ?? 0);
}
async function submitHold() {
  const m = holdDlg.value; if (!m || busy.value || !S.names) return;
  const r = holdReq(m.form, S.names, m.lock); if ('alert' in r) { window.alert(r.alert); return; }
  busy.value = true;
  const out = await runLock('Whole-boat hold not saved', [r.req], m.lock ? { anyway: HOLD_ANYWAY } : {});
  busy.value = false;
  if (out.ok) holdDlg.value = null;
}
async function holdRelease() {
  const m = holdDlg.value; if (!m || !m.lock || !S.names) return;
  const l = m.lock, boat = (l.boatId && S.names.boat.get(l.boatId)) || l.boatId || '';
  if (!window.confirm(boatReleaseAsk(boat, l.srv.cap[l.date] ?? 0, l.date))) return;
  const out = await runLock('Hold not released', [boatReleaseReq(l)]);
  if (out.ok) holdDlg.value = null;
}
/* the lock window (ประวัติ · ⚙ · จัดการ): the server's lines of the lock and its sub-groups */
const histDlg = ref<{ lock: Lock; rows: HistoryRow[] | null } | null>(null);
let histAsk = 0;
async function openHist(l: Lock) {
  const ask = ++histAsk;
  histDlg.value = { lock: l, rows: null };
  const logs = await S.history(l);
  if (histDlg.value && ask === histAsk) histDlg.value.rows = historyRows(l, S.locks, logs);
}
function histGo(what: 'add' | 'sub' | 'release' | 'all') {
  const l = histDlg.value?.lock; histDlg.value = null; if (!l) return;
  if (what === 'add') openAdd(l); else if (what === 'sub') openSub(l); else if (what === 'release') openRelease(l);
  else { ui.tab = 'locks'; ui.detailId = null; }   // legacy "ดูทั้งหมด →": bookingV2SwitchTab('locks')
}

/* ── §vue7n · from another tab (By trip): the lock by id, the Seat Locks lists read first (legacy's are always in memory) ── */
async function byId(id: string): Promise<Lock | null> {
  try { await S.load(); } catch (e) { api.fail('Could not read the seat locks', e); return null; }
  if (S.error) { api.fail('Could not read the seat locks', new Error(S.error)); return null; }
  return S.locks.find((l) => l.id === id) || null;
}
/** legacy bookingV2LockManageOpen(id): the lock window of a top-level lock */
async function manage(id: string): Promise<void> {
  const l = await byId(id);
  if (l && !l.parentId) await openHist(l);
}
/** legacy bookingV2BoatLockEditOpen(id): an active hold's edit window, behind the operations edit guard */
async function editHold(id: string): Promise<void> {
  const l = await byId(id);
  if (!l || l.status !== 'active') return;
  try { if (typeof window.laGuardEdit === 'function' && !window.laGuardEdit('operations')) return; } catch { /* none */ }
  openHold(l);
}

defineExpose({ openNewLock, openEdit, openAdd, openRelease, openSub, openHold, openHist, convert, canSub, manage, editHold });
</script>

<template>
  <AddSeatsDialog v-if="addDlg && S.names" v-model:add="addDlg.add" v-model:note="addDlg.note" :lock="addDlg.lock" :busy="busy"
    :route="routeName(S.names, addDlg.lock.routeId)" :holder="holderName(S.names, addDlg.lock)" :held="heldRemaining(addDlg.lock, S.locks)" :rounds="rounds(addDlg.lock, S.locks)"
    @close="addDlg = null" @submit="submitAdd(null)" />
  <ReleaseSeatsDialog v-if="relDlg" v-model="relDlg.value" :max="relDlg.max" :scope-txt="relDlg.scope.text" :wide="relDlg.scope.wide" :busy="busy"
    @close="relDlg = null" @submit="submitRelease" />
  <LockFormDialog v-if="lockDlg && S.names" :form="lockDlg.form" :names="S.names" :editing="lockDlg.lock" :locked="lockLocked" :busy="busy"
    @close="lockDlg = null" @submit="submitLock(null)" />
  <SubGroupDialog v-if="subDlg && S.names" :parent="subDlg.lock" :holder="holderName(S.names, subDlg.lock)" :room="unalloc(subDlg.lock, today())" :days="subDays(subDlg.lock, today())"
    :form="subDlg.form" :busy="busy" @close="subDlg = null" @submit="submitSub" />
  <BoatHoldDialog v-if="holdDlg && S.names" :form="holdDlg.form" :names="S.names" :options="holdDlg.options" :busy="busy"
    @close="holdDlg = null" @submit="submitHold" @pick="pickBoat" @charter="holdDlg?.lock && convert(holdDlg.lock)" @release="holdRelease" />
  <LockHistoryDialog v-if="histDlg && S.names" :lock="histDlg.lock" :all="S.locks" :names="S.names" :holder="holderName(S.names, histDlg.lock)" :today="today()"
    :rows="histDlg.rows" :can-sub="canSub(histDlg.lock)" @close="histDlg = null" @add="histGo('add')" @sub="histGo('sub')" @release="histGo('release')" @all="histGo('all')" />
  <PendAskDialog v-if="pendAsk && S.names" :kind="pendAsk.kind" :route="routeName(S.names, pendAsk.routeId)" :short="pendAsk.short" @go="pendGo" />
</template>
