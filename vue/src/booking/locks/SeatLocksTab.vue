<!-- §vue4b · Booking › Seat Locks in Vue (legacy bookingV2RenderLocks): the cards, the day box (with its day
     navigation), the whole-boat holds, the filter bar and the list of locks. Same markup, inline styles and words as legacy.
     Every figure is the server's (GET /v1/seat-locks, locks.ts).
     §vue4c · these writes are made here, each the server command legacy's ops adapter sends (lockActions.ts): release a round,
     release the overdue locks of a day, confirm pending seats, + seats (with the "ที่นั่งว่างไม่พอ" question), release seats (คืน),
     release a whole-boat hold.
     §vue4d · and these (lockForms.ts): new lock / edit lock (day and bulk, with the "ที่นั่งว่างไม่พอ" question), history,
     new whole-boat hold / edit hold / swap boat (the server's boat list, fixed_boat → change_boat_anyway), + sub-group, the
     sweep list and its fix, and เหมาลำ: the Vue booking form filled from the hold, its save converting the hold
     (POST /v1/seat-locks/{id}/convert). No button opens legacy any more. -->
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';
import { api } from '../../core/api';
import { onDataChange } from '../../core/changes';
import { t, tp } from '../../core/i18n';
import { useBookingForm } from '../stores/useBookingForm';
import { useBookingUi } from '../stores/useBookingUi';
import { useLocks } from '../stores/useLocks';
import { addDays, boatBox, dayBox, heldRemaining, holderName, kpis, listView, rounds, routeName, spans, subRoom, unalloc, ymd, type Ctx, type ListFilter, type Lock } from './locks';
import { addProblem, addReqs, autoAdjustedMsg, boatReleaseAsk, boatReleaseReq, confirmPendingReq, lockToday, NO_FREE_SEATS, overdueOn,
  releaseMax, releaseOverdueAsk, releaseOverdueReq, releaseReqs, releaseRoundAsk, releaseRoundReq, releaseScope, runLock, type LockReq, type PendMode, type ShortDay } from './lockActions';
import { createReq, editBody, editHoldForm, editLockForm, editLocked, editReqs, historyRows, holdReq, HOLD_ANYWAY, newHoldForm, newLockForm, subDays, subReq,
  swapFree, swapPrompt, swapReq, sweepFixAsk, sweepFixDone, sweepFixReq, type BoatOption, type HistoryRow, type HoldForm, type LockForm, type SubForm } from './lockForms';
import LockFormDialog from './LockFormDialog.vue';
import SubGroupDialog from './SubGroupDialog.vue';
import BoatHoldDialog from './BoatHoldDialog.vue';
import LockHistoryDialog from './LockHistoryDialog.vue';
import SweepDialog from './SweepDialog.vue';
import AddSeatsDialog from './AddSeatsDialog.vue';
import ReleaseSeatsDialog from './ReleaseSeatsDialog.vue';
import PendAskDialog from './PendAskDialog.vue';

const S = useLocks();
const ui = useBookingUi();
const land = computed(() => ui.kind === 'land');
/* the clock: today and "now" move on each read, as legacy's redraw */
const now = ref(Date.now());
const dayOff = ref(1);
const f = reactive<ListFilter>({ q: '', route: '', holder: '', scope: '', st: 'active', grp: 'holder' });
const open = reactive<Record<string, boolean>>({});

const ctx = computed<Ctx | null>(() => (S.names && S.rows ? { all: S.locks, names: S.names, land: land.value, today: ymd(new Date(now.value)), now: now.value } : null));
const avail = (r: string, d: string) => S.avail[r + '|' + d];
const K = computed(() => (ctx.value ? kpis(ctx.value) : null));
const D = computed(() => (ctx.value ? dayBox(ctx.value, dayOff.value, avail) : null));
const B = computed(() => (ctx.value ? boatBox(ctx.value) : null));
const L = computed(() => (ctx.value ? listView(ctx.value, f, avail, t, tp) : null));
const sparkMax = computed(() => Math.max(1, ...(K.value?.spark ?? [0])));
const sweepTot = computed(() => (+(S.sweep?.seats ?? 0) || 0) + (+(S.sweep?.seats_over ?? 0) || 0));
const nCol = computed(() => (L.value?.showHolder ? 9 : 8));
const DOWL = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];

/* the days whose free seats a pending lock's confirm button needs */
watch(() => [D.value?.day, D.value?.rows.filter((r) => r.pend).length, L.value?.groups.flatMap((g) => g.rows.filter((r) => !r.bulk && r.pendDates.length).map((r) => r.pendDates[0].date)).join(',')], () => {
  const days = new Set<string>();
  if (D.value && D.value.rows.some((r) => r.pend)) days.add(D.value.day);
  L.value?.groups.forEach((g) => g.rows.forEach((r) => { if (!r.bulk && r.pendDates.length) days.add(r.pendDates[0].date); }));
  if (days.size) void S.loadAvail([...days]);
}, { immediate: true });

/* §vue4d · เหมาลำ (legacy bookingV2BoatLockToCharter): the Vue booking form, a charter of the hold's boat on its route and day for its
   agent; the save converts the hold (useBookingForm.openFromHold / save) */
const form = useBookingForm();
function convert(l: Lock) {
  if (l.status !== 'active' || !l.boatId) return;
  holdDlg.value = null;
  void form.openFromHold({ id: l.id, version: l.version, agentId: l.holderType === 'agent' ? l.holderId : null, routeId: l.routeId, date: l.date, boatId: l.boatId });
  ui.formOpen = true;
}
function load() { now.value = Date.now(); void S.load(); }

/* ── §vue4c · the writes made here (lockActions.ts): legacy's question, the server's command, every screen reads again ── */
const busy = ref(false);
async function releaseRound(l: Lock, day: string, holder: string, seats: number) {
  if (!window.confirm(releaseRoundAsk(holder, day, seats, l.scope === 'bulk'))) return;
  const r = releaseRoundReq(l, day); if (!r) return;
  await runLock('Round not released', [r]);
}
async function releaseOverdue(day: string) {
  const o = overdueOn(S.locks, day, Date.now()); if (!o.locks) return;
  if (!window.confirm(releaseOverdueAsk(day, o.locks, o.seats))) return;
  await runLock('Overdue locks not released', [releaseOverdueReq(day)]);
}
async function confirmPend(l: Lock, date: string) {
  const r = confirmPendingReq(l, date); if (!r) return;
  const out = await runLock('Pending seats not confirmed', [r], { quiet: ['no_free_seats'] });
  if (!out.ok && (out.error as { code?: string })?.code === 'no_free_seats') window.alert(NO_FREE_SEATS);
}
async function releaseBoat(l: Lock, boat: string, cap: number) {
  if (!window.confirm(boatReleaseAsk(boat, cap, l.date))) return;
  await runLock('Hold not released', [boatReleaseReq(l)]);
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

/* ── §vue4d · the forms (lockForms.ts): legacy's alert before sending, the server's command, every screen reads again ── */
const today = () => lockToday();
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
/* swap boat (legacy bookingV2BoatLockSwapGo): the server's free boats that day, legacy's numbered prompt */
async function swapBoat(l: Lock, boat: string) {
  let opts: BoatOption[];
  try { opts = await S.boatOptions(l.routeId, l.date); } catch (e) { api.fail('Boat not swapped', e); return; }
  const free = swapFree(opts, l);
  if (!free.length) { window.alert('No other boat is free on this date'); return; }
  const n = parseInt(window.prompt(swapPrompt(boat, free, Math.max(0, Math.trunc(l.qty || 0)))) || '', 10);
  if (!n || n < 1 || n > free.length) return;
  await runLock('Boat not swapped', [swapReq(l, free[n - 1].boat_id)], { anyway: HOLD_ANYWAY });
}
/* history (ประวัติ): the server's lines of the lock and its sub-groups */
const histDlg = ref<{ lock: Lock; rows: HistoryRow[] | null } | null>(null);
let histAsk = 0;
async function openHist(l: Lock) {
  const ask = ++histAsk;
  histDlg.value = { lock: l, rows: null };
  const logs = await S.history(l);
  if (histDlg.value && ask === histAsk) histDlg.value.rows = historyRows(l, S.locks, logs);
}
function histGo(what: 'add' | 'sub' | 'release') {
  const l = histDlg.value?.lock; histDlg.value = null; if (!l) return;
  if (what === 'add') openAdd(l); else if (what === 'sub') openSub(l); else openRelease(l);
}
/* the sweep list and "คืนที่นั่งทั้งหมด" (legacy bookingV2LockSweepFixAll) */
const sweepOpen = ref(false);
async function fixSweep() {
  const sw = S.sweep; if (!sw || busy.value) return;
  if (!(+(sw.n_bad ?? 0) > 0)) { window.alert('ไม่มีล็อคไหนที่ตัวนับไม่ตรงกับใบจอง'); return; }
  if (!window.confirm(sweepFixAsk(sw))) return;
  busy.value = true;
  const out = await runLock('Seat locks not reconciled', [sweepFixReq()]);
  busy.value = false;
  if (out.ok) window.alert(sweepFixDone(out.answer));
}

const navBtn = 'width:22px;height:22px;border-radius:6px;border:1px solid var(--border);background:#fff;cursor:pointer;color:var(--ink-soft);font-size:12px;line-height:1;font-family:inherit';
const th2 = 'position:sticky;top:0;background:#fff;border-bottom:1px solid var(--border-2);font-size:9.5px;font-weight:700;color:var(--ink-faint);text-transform:uppercase;letter-spacing:.06em;text-align:left;padding:6px 12px;white-space:nowrap;z-index:2';
const td2 = 'border-bottom:1px solid var(--border-2);padding:6px 12px;font-size:12px;vertical-align:middle';
const th3 = 'background:#F7F4FB;border-bottom:1px solid #E4D8EF;font-size:9.5px;font-weight:700;color:#7A6A89;text-transform:uppercase;letter-spacing:.06em;text-align:left;padding:6px 12px;white-space:nowrap';
const td3 = 'border-bottom:1px solid var(--border-2);padding:7px 12px;font-size:12px;vertical-align:middle';
const inp = 'font-family:inherit;font-size:12px;border:1px solid var(--border);border-radius:8px;padding:5px 9px;background:#FBFAF7;color:var(--ink)';
const th = 'position:sticky;top:0;z-index:4;background:#FAF9F5;border-bottom:1px solid var(--border);font-size:9.5px;font-weight:700;color:var(--ink-faint);text-transform:uppercase;letter-spacing:.06em;text-align:left;padding:0 10px;height:31px;line-height:31px;white-space:nowrap';
const td = 'border-bottom:1px solid var(--border-2);padding:8px 10px;vertical-align:middle';
const pill = (bg?: string, fg?: string) => `background:${bg || '#F3F1EC'};color:${fg || '#5c5c55'};border-radius:7px;padding:1px 8px;font-weight:600;font-size:10.5px`;
const btn = (col: string, bg: string, bd: string) => `font-family:inherit;font-size:11px;font-weight:600;color:${col};background:${bg};border:1px solid ${bd};border-radius:7px;padding:4px 9px;cursor:pointer`;
const segBtn = (on: boolean) => `border:none;background:${on ? '#fff' : 'transparent'};box-shadow:${on ? '0 1px 2px rgba(0,0,0,.08)' : 'none'};border-radius:7px;padding:4px 11px;font-family:inherit;font-size:11.5px;font-weight:600;color:${on ? 'var(--ink)' : 'var(--ink-soft)'};cursor:pointer`;
const stChip = (st: string) => {
  const m: Record<string, string[]> = { active: ['#0F6E56', '#E1F5EE'], depleted: ['#64748B', '#F1F5F9'], released: ['#A05A1A', '#FBEFD9'], expired: ['#A32D2D', '#FDECEA'] };
  const c = m[st] || ['#64748B', '#F1F5F9'];
  return `font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:${c[0]};background:${c[1]};padding:2px 6px;border-radius:5px`;
};
const card = (bg: string, bd: string) => `background:${bg};border:1px solid ${bd};border-radius:12px;padding:11px 14px;overflow:hidden`;
const cardVal = (fg: string) => `font-size:26px;font-weight:700;letter-spacing:-.03em;line-height:1;font-family:'DM Mono',monospace;color:${fg}`;
const LAB = 'font-size:10px;font-weight:700;color:var(--ink-faint);text-transform:uppercase;letter-spacing:.06em';
const UNIT = 'font-size:11.5px;color:var(--ink-soft)';
const FOOT = 'font-size:10.5px;color:var(--ink-soft);margin-top:7px;display:flex;align-items:center;gap:6px;flex-wrap:wrap';
const BAR6 = 'height:5px;border-radius:3px;background:#EFEDE6;margin-top:4px;overflow:hidden';
const bar6In = (pct: number) => `width:${Math.max(0, Math.min(100, pct))}%;height:100%;background:#0F7A5A`;
const KIND_DAY = 'font-size:9px;font-weight:700;letter-spacing:.03em;text-transform:uppercase;color:#2A5EA8;background:#EAF1FB;padding:2px 7px;border-radius:5px';
const KIND_BULK = 'font-size:9px;font-weight:700;letter-spacing:.03em;text-transform:uppercase;color:#5B3FA5;background:#F3EEFB;padding:2px 7px;border-radius:5px';
const DOT = (c: string) => `display:inline-block;width:8px;height:8px;border-radius:50%;background:${c};margin-right:7px;vertical-align:0`;
const WARN = 'font-size:9.5px;font-weight:700;color:#A32D2D;background:#FDECEA;border:1px solid #F5C9C4;border-radius:5px;padding:1px 7px';

let timer: ReturnType<typeof setTimeout> | null = null;
let stop: (() => void) | null = null;
onMounted(() => {
  load();
  stop = onDataChange(() => { if (timer) clearTimeout(timer); timer = setTimeout(load, 400); });
});
onBeforeUnmount(() => { if (timer) clearTimeout(timer); if (stop) stop(); });
</script>

<template>
  <div class="bkv2-locks">
    <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;padding:12px 12px 10px">
      <div><div style="font-size:16px;font-weight:700;letter-spacing:-.01em">Seat Locks</div>
        <div style="font-size:11.5px;color:var(--ink-soft)">ที่นั่งที่กันไว้ก่อนขายเข้า pool รวม</div></div>
      <span v-if="S.loading" style="font-size:11px;color:var(--ink-soft,#888)">loading…</span>
      <button type="button" data-lk-act="new-hold" title="กันเรือทั้งลำไว้ให้เอเยนต์ · เรือจะหายจากพูลขายที่นั่งทันที" style="font-family:inherit;font-size:12.5px;font-weight:700;color:#fff;background:#6B289A;border:1px solid #6B289A;border-radius:9px;padding:7px 14px;cursor:pointer;margin-left:auto" @click="openHold()">+ ล็อกเรือทั้งลำ</button>
      <button type="button" data-lk-act="new-lock" class="bkv2-newbtn2" style="font-size:12.5px" @click="openNewLock">+ ล็อกที่นั่ง</button>
    </div>
    <div v-if="S.error && !S.rows" style="padding:12px;color:#A32D2D;font-size:12px">Could not read the seat locks: {{ S.error }} <button type="button" class="bkv2-todaylink" @click="load">Retry</button></div>
    <div v-else-if="!ctx" style="padding:16px;font-size:12px;color:var(--ink-soft,#888)">Loading seat locks…</div>

    <template v-if="ctx && K && D && L">
      <!-- §lkSweep: the seats held for nothing (the server's sweep) -->
      <div v-if="sweepTot" data-lk="sweep" style="margin:0 12px 10px;background:#FFF7ED;border:1px solid #FED7AA;border-radius:12px;padding:11px 14px;display:flex;align-items:center;gap:12px;flex-wrap:wrap">
        <div style="min-width:0;flex:1">
          <div style="font-size:12.5px;font-weight:700;color:#9A3412">มีที่นั่งกันไว้เปล่า {{ sweepTot }} ที่ · ขายไม่ได้</div>
          <div style="font-size:10.5px;color:#B45309;line-height:1.65;margin-top:2px">{{ S.sweep?.seats ? `${S.sweep.seats} ที่ไม่มีใบจองรออยู่ใน ${S.sweep.n_bad ?? 0} ล็อค` : '' }}{{ (S.sweep?.seats && S.sweep?.seats_over) ? ' · ' : '' }}{{ S.sweep?.seats_over ? `${S.sweep.seats_over} ที่มาจาก ${S.sweep.n_over ?? 0} ล็อคที่แบ่งกรุ๊ปย่อยเกินจำนวนที่มี` : '' }}</div>
        </div>
        <button type="button" data-lk-act="sweep" style="font-family:inherit;font-size:12px;font-weight:700;color:#fff;background:#B45309;border:none;border-radius:8px;padding:8px 14px;cursor:pointer" @click="sweepOpen = true">ดูรายการ</button>
      </div>

      <!-- §lkOverview · the cards -->
      <div data-lk="cards" :style="`display:grid;grid-template-columns:repeat(${K.boatActive ? 5 : 4},1fr);gap:9px;margin:0 12px 10px`">
        <div :style="card('linear-gradient(180deg,#FCF3F1,#fff)', 'var(--border)')">
          <div :style="LAB">ล็อกที่ใช้งานอยู่</div>
          <div style="display:flex;align-items:baseline;gap:6px;margin-top:5px"><b :style="cardVal('#C0392B')">{{ K.active }}</b><span :style="UNIT">รายการ</span></div>
          <div :style="FOOT"><span :style="pill()">รายวัน {{ K.nDay }}</span><span :style="pill()">Bulk {{ K.nBulk }}</span></div>
        </div>
        <div :style="card('#fff', 'var(--border)')">
          <div :style="LAB">ที่นั่งกันไว้พรุ่งนี้</div>
          <div style="display:flex;align-items:baseline;gap:6px;margin-top:5px"><b :style="cardVal('var(--ink)')">{{ K.tomorrowHeld }}</b><span :style="UNIT">ที่</span></div>
          <div :style="FOOT"><span>{{ K.tomorrowLocks }} ล็อก · {{ K.tomorrowRoutes }} เส้นทาง</span>
            <div data-lk="spark" style="display:flex;gap:2px;align-items:flex-end;height:20px;width:100%;margin-top:4px"><i v-for="(v, i) in K.spark" :key="i" :data-v="v" :style="`flex:1;min-height:2px;height:${Math.round(v / sparkMax * 100)}%;background:${v ? '#E2B7B0' : '#EFEDE6'};border-radius:2px 2px 0 0`"></i></div></div>
        </div>
        <div :style="card('#fff', 'var(--border)')">
          <div :style="LAB">ดึงไปขายแล้ว</div>
          <div style="display:flex;align-items:baseline;gap:6px;margin-top:5px"><b :style="cardVal('#0F6E56')">{{ K.used }}</b><span :style="UNIT">ที่</span></div>
          <div :style="FOOT"><span>อัตราการใช้ <b style="color:#0F6E56">{{ K.conv }}%</b> ของที่เสนอไปแล้ว</span></div>
        </div>
        <div v-if="K.boatActive" :style="card('linear-gradient(180deg,#F3EBFA,#fff)', '#DCC7EE')">
          <div :style="LAB">เรือกันไว้ทั้งลำ</div>
          <div style="display:flex;align-items:baseline;gap:6px;margin-top:5px"><b :style="cardVal('#6B289A')">{{ K.boatActive }}</b><span :style="UNIT">ลำ</span></div>
          <div :style="FOOT"><span :style="pill('#fff', '#6B289A')">{{ K.boatSeats }} ที่</span><span v-if="K.boatOd" :style="pill('#FDECEA', '#A32D2D')">เลยกำหนด {{ K.boatOd }}</span></div>
        </div>
        <div v-if="K.odRounds" :style="card('linear-gradient(180deg,#FDECEA,#fff)', '#F5C9C4')">
          <div :style="LAB">เลยกำหนดปล่อย · ยังกันอยู่</div>
          <div style="display:flex;align-items:baseline;gap:6px;margin-top:5px"><b :style="cardVal('#A32D2D')">{{ K.odRounds }}</b><span :style="UNIT">รอบ</span></div>
          <div :style="FOOT"><span :style="pill('#FDECEA', '#A32D2D')">{{ K.odSeats }} ที่ยังขายไม่ได้ · กดปล่อยที่ตารางล่าง</span></div>
        </div>
        <div v-else :style="card('linear-gradient(180deg,#FDF4E7,#fff)', '#F0DDBE')">
          <div :style="LAB">ใกล้ถึงกำหนดปล่อย · 48 ชม.</div>
          <div style="display:flex;align-items:baseline;gap:6px;margin-top:5px"><b :style="cardVal('#A05A1A')">{{ K.soonRounds }}</b><span :style="UNIT">รอบ</span></div>
          <div :style="FOOT"><span :style="pill('#FBEFD9', '#A05A1A')">{{ K.soonSeats }} ที่ถึงกำหนดเร็ว ๆ นี้</span></div>
        </div>
      </div>

      <!-- §lkOverview · the locks of one day -->
      <div data-lk="day" style="background:#fff;border:1px solid var(--border);border-radius:12px;overflow:hidden;margin:0 12px 10px">
        <div style="display:flex;align-items:center;gap:11px;padding:11px 14px;border-bottom:1px solid var(--border-2);background:#FAF9F5;flex-wrap:wrap">
          <div style="min-width:0">
            <div :style="LAB">ล็อกของวัน</div>
            <div style="display:flex;align-items:baseline;gap:8px;margin-top:2px">
              <span style="font-size:19px;font-weight:700;letter-spacing:-.01em;color:var(--ink);font-family:'DM Mono',monospace">{{ D.label }}</span>
              <span v-if="D.tag" style="font-size:11px;font-weight:700;color:#C0392B;background:#FBEAE6;border-radius:8px;padding:2px 9px">{{ D.tag }}</span>
            </div>
          </div>
          <button type="button" data-lk-nav="prev" :style="navBtn" title="วันก่อนหน้า" @click="dayOff -= 1">&lsaquo;</button>
          <button type="button" data-lk-nav="next" :style="navBtn" title="วันถัดไป" @click="dayOff += 1">&rsaquo;</button>
          <button type="button" data-lk-nav="today" :style="`border:1px solid var(--border);background:${dayOff === 0 ? '#F1EFE8' : '#fff'};border-radius:7px;padding:4px 11px;font-family:inherit;font-size:11.5px;font-weight:600;color:var(--ink-soft);cursor:pointer`" @click="dayOff = 0">วันนี้</button>
          <button type="button" data-lk-nav="tomorrow" :style="`border:1px solid var(--border);background:${dayOff === 1 ? '#F1EFE8' : '#fff'};border-radius:7px;padding:4px 11px;font-family:inherit;font-size:11.5px;font-weight:600;color:var(--ink-soft);cursor:pointer`" @click="dayOff = 1">พรุ่งนี้</button>
          <span style="margin-left:auto;font-size:12px;color:var(--ink-soft)"><template v-if="D.locks">{{ D.locks }} ล็อก · กันไว้ {{ D.qty }} ที่ · ใช้ไป {{ D.used }} · เหลือ <b style="color:var(--ink)">{{ D.held }}</b><template v-if="D.pend"> · <b style="color:#64748B">Pending {{ D.pend }}</b></template></template><template v-if="D.boats.length">{{ D.locks ? ' · ' : '' }}<b style="color:#6B289A">เรือ {{ D.boats.length }} ลำ</b></template></span>
          <button v-if="D.overdueLocks" type="button" data-lk-act="overdue" title="คืนที่นั่งของทุกล็อกที่เลยกำหนดในวันนี้เข้า pool" style="font-family:inherit;font-size:11.5px;font-weight:700;color:#fff;background:#A32D2D;border:1px solid #A32D2D;border-radius:8px;padding:5px 12px;cursor:pointer" @click="releaseOverdue(D.day)">ปล่อยที่เลยกำหนด · {{ D.overdueLocks }} ล็อก {{ D.overdueSeats }} ที่</button>
        </div>
        <div style="max-height:212px;overflow:auto">
          <table style="width:100%;border-collapse:separate;border-spacing:0">
            <thead><tr>
              <th :style="th2">เอเจ้น / ผู้ถือ</th><th :style="th2">เส้นทาง</th><th :style="th2">แบบ</th>
              <th :style="th2 + ';text-align:center'">กันไว้</th><th :style="th2 + ';text-align:center'">ใช้วันนี้</th>
              <th :style="th2 + ';text-align:center'">เหลือ</th><th :style="th2">ปล่อยคืน</th><th :style="th2"></th>
            </tr></thead>
            <tbody>
              <tr v-for="r in D.rows" :key="r.lock.id" :data-lk-row="r.lock.id">
                <td :style="td2 + ';font-weight:700'"><span :style="DOT(r.holderColor)"></span>{{ r.holder }}</td>
                <td :style="td2"><span :style="`display:inline-block;width:3px;height:14px;border-radius:2px;background:${r.routeColor};vertical-align:-2px;margin-right:7px`"></span>{{ r.route }}</td>
                <td :style="td2"><span v-if="r.bulk" :style="KIND_BULK">Bulk</span><span v-else :style="KIND_DAY">รายวัน</span></td>
                <td :style="td2 + `;text-align:center;font-family:'DM Mono',monospace;font-weight:700;color:#C0392B`">{{ r.qty - r.pend }}<div v-if="r.pend" class="lkpend-tag" :title="`ขอไว้ ${r.qty} ที่ · ยังไม่ได้ที่ ${r.pend} · ไม่กันที่นั่ง ดึงไปจองไม่ได้`" style="font-family:inherit;font-size:10px;font-weight:700;color:#64748B;background:#F4F5F7;border:1px dashed #C3CAD5;border-radius:6px;padding:1px 6px;margin-top:3px;white-space:nowrap">&#9203; Pending {{ r.pend }}</div></td>
                <td :style="td2 + `;text-align:center;font-family:'DM Mono',monospace;font-weight:700`">{{ r.used }}</td>
                <td :style="td2 + `;text-align:center;font-family:'DM Mono',monospace;font-weight:700;color:${r.released ? 'var(--ink-faint)' : (r.held ? '#0F6E56' : 'var(--ink-faint)')}`">{{ r.released ? '—' : r.held }}</td>
                <td :style="td2">
                  <span v-if="r.rel.kind === 'released'" style="font-size:10.5px;font-weight:700;color:#64748B;background:#F1F5F9;border-radius:6px;padding:2px 8px">ปล่อยแล้ว</span>
                  <span v-else-if="r.rel.kind === 'overdue'" style="font-size:10.5px;font-weight:700;color:#A32D2D;background:#FDECEA;border-radius:6px;padding:2px 8px" title="เลยเวลาที่ตั้งไว้แล้ว แต่ที่นั่งยังถูกกันอยู่ · กดปล่อยเพื่อคืนเข้า pool">เลยกำหนด · ยังกันอยู่</span>
                  <span v-else-if="r.rel.kind === 'soon'" style="font-size:10.5px;font-weight:700;color:#A05A1A;background:#FBEFD9;border-radius:6px;padding:2px 8px">อีก {{ r.rel.hours }} ชม.</span>
                  <span v-else style="font-size:10.5px;color:var(--ink-soft)">{{ r.rel.text }}</span>
                </td>
                <td :style="td2 + ';text-align:right;padding-right:14px;white-space:nowrap'"><button v-if="!r.released && r.held > 0" type="button" data-lk-act="round" :title="`คืน ${r.held} ที่ของรอบนี้เข้า pool · รอบอื่นของล็อกนี้ไม่กระทบ`" style="font-family:inherit;font-size:11px;font-weight:600;color:#A32D2D;background:#FDECEA;border:1px solid #F5C9C4;border-radius:7px;padding:4px 9px;cursor:pointer;margin-right:5px" @click="releaseRound(r.lock, D.day, r.holder, r.held)">ปล่อย {{ r.held }} ที่</button><template v-if="r.pend"><button v-if="r.pendCan > 0" type="button" data-lk-act="pend" :title="`มีที่ว่างแล้ว ${r.pendCan} ที่ · กดเพื่อดันเข้าเป็นล็อกจริง`" style="font-family:inherit;font-size:11px;font-weight:700;color:#fff;background:#0F6E56;border:1px solid #0F6E56;border-radius:7px;padding:4px 9px;cursor:pointer;margin-right:5px" @click="confirmPend(r.lock, D.day)">ยืนยัน {{ r.pendCan }} ที่</button><span v-else :title="`ยังไม่มีที่ว่าง · รออยู่ ${r.pend} ที่`" style="font-size:10.5px;font-weight:700;color:#9A8B73;background:#F6F1E7;border-radius:7px;padding:4px 9px;margin-right:5px;white-space:nowrap">ยังไม่ว่าง</span></template><button type="button" data-lk-act="add" style="font-family:inherit;font-size:11px;font-weight:600;color:#0F6E56;background:#E1F5EE;border:1px solid #B7E2D2;border-radius:7px;padding:4px 9px;cursor:pointer" @click="openAdd(r.lock)">+ ที่นั่ง</button></td>
              </tr>
              <tr v-for="b in D.boats" :key="b.lock.id" :data-lk-row="b.lock.id" style="background:#FAF6FD">
                <td :style="td2 + ';font-weight:700'"><span :style="DOT(b.holderColor)"></span>{{ b.holder }}<div v-if="b.reason" class="bklk-note" style="font-weight:500;font-size:11px;color:#6B5A80;margin:2px 0 0 15px;white-space:normal;line-height:1.45">{{ b.reason }}</div></td>
                <td :style="td2"><span style="display:inline-block;width:3px;height:14px;border-radius:2px;background:#6B289A;vertical-align:-2px;margin-right:7px"></span>{{ b.route }}</td>
                <td :style="td2"><span style="font-size:9px;font-weight:700;letter-spacing:.03em;color:#fff;background:#6B289A;padding:2px 7px;border-radius:5px">เรือทั้งลำ</span></td>
                <td :style="td2 + ';text-align:center;font-weight:700;color:#6B289A'">{{ b.boat }}</td>
                <td :style="td2 + ';text-align:center;color:var(--ink-faint)'">—</td>
                <td :style="td2 + `;text-align:center;font-family:'DM Mono',monospace;font-weight:700;color:#6B289A`">{{ b.cap }} ที่</td>
                <td :style="td2"><span v-if="b.overdue" style="font-size:10.5px;font-weight:700;color:#A32D2D;background:#FDECEA;border-radius:6px;padding:2px 8px" title="เลยวันที่ตั้งไว้แล้ว แต่เรือยังถูกกันทั้งลำ">เลยกำหนด · ยังกันอยู่</span><span v-else style="font-size:10.5px;color:var(--ink-soft)">หมดอายุ {{ b.expiry }}</span></td>
                <td :style="td2 + ';text-align:right;padding-right:14px;white-space:nowrap'">
                  <button type="button" data-lk-act="convert" title="เปิดฟอร์มจองเหมาลำ กรอกให้ล่วงหน้าจากใบล็อกนี้" style="font-family:inherit;font-size:11px;font-weight:700;color:#fff;background:#6B289A;border:1px solid #6B289A;border-radius:7px;padding:4px 9px;cursor:pointer;margin-right:5px" @click="convert(b.lock)">เหมาลำ</button>
                  <button type="button" data-lk-act="edit-hold" title="แก้ผู้ถือ วันหมดอายุ หมายเหตุ หรือย้ายวัน/ลำ" style="font-family:inherit;font-size:11px;font-weight:600;color:#2A5EA8;background:#EAF1FB;border:1px solid #C3D8F2;border-radius:7px;padding:4px 9px;cursor:pointer;margin-right:5px" @click="openHold(b.lock)">แก้ไข</button>
                  <button type="button" data-lk-act="boat" title="คืนเรือลำนี้เข้าพูลขายที่นั่งทันที" style="font-family:inherit;font-size:11px;font-weight:600;color:#A32D2D;background:#FDECEA;border:1px solid #F5C9C4;border-radius:7px;padding:4px 9px;cursor:pointer" @click="releaseBoat(b.lock, b.boat, b.cap)">ปล่อยลำ</button></td>
              </tr>
              <tr v-if="!D.rows.length && !D.boats.length"><td colspan="8" style="padding:22px;text-align:center;color:var(--ink-faint)">วันนี้ไม่มีล็อก</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- §bkLock · whole-boat holds -->
      <div v-if="B" data-lk="boats" style="background:#fff;border:1px solid #DCC7EE;border-radius:12px;overflow:hidden;margin:0 12px 10px">
        <div style="display:flex;align-items:center;gap:11px;padding:11px 14px;border-bottom:1px solid #E4D8EF;background:#F7F4FB;flex-wrap:wrap">
          <div><div style="font-size:10px;font-weight:700;color:#8A79A0;text-transform:uppercase;letter-spacing:.06em">เรือกันไว้ทั้งลำ</div>
            <div style="font-size:12px;color:var(--ink-soft);margin-top:2px">เอเยนต์จองลำไว้ ยังไม่ยืนยัน · เรือไม่อยู่ในพูลขายที่นั่งแล้ว</div></div>
          <span style="margin-left:auto;font-size:12px;color:var(--ink-soft)">{{ B.rows.length }} ลำ · <b style="color:#6B289A">{{ B.seats }} ที่</b></span>
        </div>
        <div v-if="B.odCount" style="padding:9px 14px;background:#FDECEA;border-bottom:1px solid #F5C9C4;font-size:12px;color:#A32D2D;font-weight:600">
          เลยกำหนดปล่อยแล้ว {{ B.odCount }} ลำ · {{ B.odSeats }} ที่ที่ขายไม่ได้ · ยังไม่มีใครกดปล่อย</div>
        <div style="max-height:260px;overflow:auto">
          <table style="width:100%;border-collapse:separate;border-spacing:0"><thead><tr>
            <th :style="th3">ลำ</th><th :style="th3 + ';text-align:center'">ที่</th><th :style="th3">ผู้ถือ</th>
            <th :style="th3">เส้นทาง</th><th :style="th3">วันเดินทาง</th><th :style="th3">แบบการตกลง</th>
            <th :style="th3">หมายเหตุ</th>
            <th :style="th3">หมดอายุ</th><th :style="th3"></th></tr></thead><tbody>
            <tr v-for="r in B.rows" :key="r.lock.id" :data-lk-row="r.lock.id" :style="r.overdue ? 'background:#FFF8F7' : ''">
              <td :style="td3 + ';font-weight:700;color:#6B289A'">{{ r.boat }}</td>
              <td :style="td3 + `;text-align:center;font-family:'DM Mono',monospace;font-weight:700`">{{ r.cap }}</td>
              <td :style="td3"><span :style="DOT(r.holderColor)"></span>{{ r.holder }}</td>
              <td :style="td3">{{ r.route }}</td>
              <td :style="td3 + `;font-family:'DM Mono',monospace`">{{ r.date }}</td>
              <td :style="td3 + ';font-size:11px;color:var(--ink-soft)'"><template v-if="r.fixed">สัญญาลำนี้เลย<br><span style="color:#A05A1A">สลับต้องแจ้งก่อน</span></template><template v-else>ไม่น้อยกว่า {{ r.minCap }} ที่<br><span style="color:#0C6B47">สลับลำได้เอง</span></template></td>
              <td class="bklk-note" :style="td3 + `;font-size:11.5px;color:${r.reason ? 'var(--ink)' : 'var(--ink-faint)'};white-space:normal;line-height:1.5;min-width:150px;max-width:300px;overflow-wrap:anywhere`">{{ r.reason || '—' }}</td>
              <td :style="td3"><span v-if="r.overdue" style="font-size:10.5px;font-weight:700;color:#A32D2D;background:#FDECEA;border-radius:6px;padding:2px 8px">{{ r.expiry }} · เลยแล้ว</span><span v-else style="font-size:11px;color:var(--ink-soft);font-family:'DM Mono',monospace">{{ r.expiry || '—' }}</span></td>
              <td :style="td3 + ';text-align:right;white-space:nowrap'">
                <button type="button" data-lk-act="convert" style="font-family:inherit;font-size:11px;font-weight:700;color:#fff;background:#6B289A;border:1px solid #6B289A;border-radius:7px;padding:4px 9px;cursor:pointer;margin-right:4px" @click="convert(r.lock)">เหมาลำ</button>
                <button type="button" data-lk-act="edit-hold" title="แก้ผู้ถือ วันหมดอายุ หมายเหตุ หรือย้ายวัน/ลำ" style="font-family:inherit;font-size:11px;font-weight:600;color:#2A5EA8;background:#EAF1FB;border:1px solid #C3D8F2;border-radius:7px;padding:4px 9px;cursor:pointer;margin-right:4px" @click="openHold(r.lock)">แก้ไข</button>
                <button type="button" data-lk-act="swap" style="font-family:inherit;font-size:11px;font-weight:600;color:#5B3A8C;background:#F8F5FD;border:1px solid #D9CCEC;border-radius:7px;padding:4px 9px;cursor:pointer;margin-right:4px" @click="swapBoat(r.lock, r.boat)">เปลี่ยนลำ</button>
                <button type="button" data-lk-act="boat" style="font-family:inherit;font-size:11px;font-weight:600;color:#A32D2D;background:#FDECEA;border:1px solid #F5C9C4;border-radius:7px;padding:4px 9px;cursor:pointer" @click="releaseBoat(r.lock, r.boat, r.cap)">ปล่อยลำ</button></td>
            </tr>
          </tbody></table></div>
      </div>

      <!-- the filter bar -->
      <div data-lk="bar" style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;background:#fff;border:1px solid var(--border);border-radius:12px;padding:8px 10px;margin:0 12px 10px">
        <input v-model="f.q" type="search" placeholder="ค้นหา เส้นทาง / เอเจ้น / โน้ต…" :style="inp + ';width:210px'">
        <select v-model="f.route" data-lk-f="route" :style="inp"><option value="">ทุกเส้นทาง</option><option v-for="r in L.routes" :key="r.id" :value="r.id">{{ r.name }}</option></select>
        <select v-model="f.holder" data-lk-f="holder" :style="inp"><option value="">ทุกผู้ถือ</option><option v-for="h in L.holders" :key="h" :value="h">{{ h }}</option></select>
        <select v-model="f.scope" data-lk-f="scope" :style="inp"><option value="">ทุกแบบ</option><option value="day">รายวัน</option><option value="bulk">Bulk ช่วงวันที่</option></select>
        <span style="font-size:10.5px;color:var(--ink-faint);font-weight:600;text-transform:uppercase;letter-spacing:.05em;margin-left:6px">สถานะ</span>
        <span style="display:inline-flex;background:#F3F1EC;border-radius:9px;padding:2px;gap:2px"><button v-for="o in [['active', 'ใช้งานอยู่'], ['all', 'ทั้งหมด']]" :key="o[0]" type="button" :data-lk-seg="'st:' + o[0]" :style="segBtn(f.st === o[0])" @click="f.st = o[0] as ListFilter['st']">{{ o[1] }}</button></span>
        <span style="font-size:10.5px;color:var(--ink-faint);font-weight:600;text-transform:uppercase;letter-spacing:.05em;margin-left:6px">จัดกลุ่ม</span>
        <span style="display:inline-flex;background:#F3F1EC;border-radius:9px;padding:2px;gap:2px"><button v-for="o in [['holder', 'เอเจ้น'], ['route', 'เส้นทาง'], ['none', 'ไม่จัด']]" :key="o[0]" type="button" :data-lk-seg="'grp:' + o[0]" :style="segBtn(f.grp === o[0])" @click="f.grp = o[0] as ListFilter['grp']">{{ o[1] }}</button></span>
        <span style="margin-left:auto;font-size:11.5px;color:var(--ink-soft)">{{ L.count }} รายการ</span>
      </div>

      <!-- the list -->
      <div data-lk="list" style="margin:0 12px 40px;background:#fff;border:1px solid var(--border);border-radius:12px;overflow:hidden">
        <div style="max-height:calc(100vh - 300px);overflow:auto">
          <table style="width:100%;border-collapse:separate;border-spacing:0">
            <thead><tr>
              <th :style="th + ';width:26px'"></th>
              <th v-if="L.showHolder" :style="th">เอเจ้น / ผู้ถือ</th>
              <th :style="th">เส้นทาง</th><th :style="th">วันที่</th>
              <th :style="th + ';text-align:center'">ที่นั่ง</th>
              <th :style="th">ใช้ไปแล้ว</th>
              <th :style="th + ';text-align:center'">คงเหลือ</th>
              <th :style="th">ปล่อยคืน</th><th :style="th + ';width:258px'"></th>
            </tr></thead>
            <tbody v-for="g in L.groups" :key="g.key">
              <tr v-if="f.grp !== 'none'" data-lk-group><td :colspan="nCol" :style="`background:${g.bg};border-top:1px solid ${g.bd};border-bottom:1px solid ${g.bd};padding:7px 10px`">
                <div style="display:flex;align-items:center;gap:9px">
                  <span :style="`width:4px;height:16px;border-radius:2px;background:${g.color}`"></span>
                  <span :style="`font-size:12.5px;font-weight:700;color:${g.fg}`">{{ g.key }}</span>
                  <span :style="`font-size:10.5px;color:${g.fg};opacity:.72`">{{ g.meta }}</span>
                  <span :style="`margin-left:auto;font-size:10.5px;color:${g.fg};opacity:.72`">รายวันกันอยู่ {{ g.daySeats }} ที่ · Bulk {{ g.bulkSeats }} ที่/รอบ</span>
                </div></td></tr>
              <template v-for="r in g.rows" :key="r.lock.id">
                <tr :data-lk-row="r.lock.id">
                  <td :style="td + ';width:26px'"><button v-if="r.kids.length" type="button" style="border:none;background:transparent;cursor:pointer;color:var(--ink-faint);font-size:11px;width:18px" @click="open[r.lock.id] = !open[r.lock.id]">{{ open[r.lock.id] ? '▾' : '▸' }}</button></td>
                  <td v-if="L.showHolder" :style="td"><div style="font-size:12.5px;font-weight:700;color:var(--ink)"><span :style="DOT(r.holderColor)"></span>{{ r.holder }}</div><div style="font-size:10px;margin-top:2px"><span :style="stChip(r.status)">{{ r.status }}</span> <span v-if="r.kids.length" style="font-size:9px;font-weight:700;color:#534AB7;background:#EEEDFE;padding:1px 6px;border-radius:5px">{{ r.kids.length }} ย่อย</span></div></td>
                  <td :style="td"><div style="display:flex;align-items:center;gap:8px;min-width:0">
                    <span :style="`width:3px;height:26px;border-radius:2px;flex:none;background:${r.routeColor}`"></span>
                    <div style="min-width:0"><div style="font-size:12.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{{ r.route }}</div>
                      <div style="font-size:10px;color:var(--ink-soft);white-space:nowrap;overflow:hidden;text-overflow:ellipsis"><template v-if="!L.showHolder"><span :style="stChip(r.status)">{{ r.status }}</span> <span v-if="r.kids.length" style="font-size:9px;font-weight:700;color:#534AB7;background:#EEEDFE;padding:1px 6px;border-radius:5px">{{ r.kids.length }} ย่อย</span> </template>{{ r.lock.reason }}</div></div></div></td>
                  <td :style="td + ';white-space:nowrap'">
                    <template v-if="!r.bulk"><span :style="KIND_DAY">รายวัน</span> <span style="font-family:'DM Mono',monospace;font-size:11.5px">{{ r.lock.date }}</span></template>
                    <template v-else-if="r.healMissing"><span :style="KIND_BULK">Bulk</span><div style="margin-top:3px"><span class="lkheal" :style="WARN" title="ช่วงวันของล็อกใบนี้หายไปตอนบันทึกขึ้นระบบ (ตารางยังไม่มีคอลัมน์วันเริ่ม-วันจบ) และไม่มีร่องรอยเดิมให้กู้คืน · ล็อกนี้ยังไม่ขึ้น manifest วันไหนเลย · กดแก้ไขเพื่อกรอกช่วงวันใหม่">&#9888; ช่วงวันหาย · กรอกใหม่</span></div></template>
                    <template v-else><span :style="KIND_BULK">Bulk</span> <span style="font-family:'DM Mono',monospace;font-size:11.5px">{{ r.from }} <span style="color:var(--ink-faint)">&rarr;</span> {{ r.to }}</span><span style="display:inline-flex;gap:2px;margin-left:6px;vertical-align:middle"><i v-for="(d, i) in DOWL" :key="i" :style="`font-style:normal;width:14px;height:14px;border-radius:3px;font-size:8px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;background:${r.dow && r.dow[i] ? '#5B3FA5' : '#EEECE5'};color:${r.dow && r.dow[i] ? '#fff' : '#b3b0a7'}`">{{ d }}</i></span><div v-if="r.zeroRounds" style="margin-top:3px"><span :style="WARN" :title="`ช่วงวันที่กับวันในสัปดาห์ที่ติ๊กไว้ไม่ตรงกันเลย · ล็อกนี้จึงไม่ขึ้นใน manifest วันไหนเลย${r.noEnd ? ' — ยังไม่ได้ใส่วันจบ ช่วงจึงเหลือวันเดียว' : ''} · กดแก้ไขเพื่อตั้งใหม่`">&#9888; ไม่ครอบรอบไหนเลย{{ r.noEnd ? ' · ยังไม่ได้ใส่วันจบ' : '' }}</span></div></template>
                  </td>
                  <td :style="td + ';width:92px'"><div style="font-family:'DM Mono',monospace;font-size:15px;font-weight:700;text-align:center;color:#C0392B;line-height:1.1">{{ r.qty }}</div><div v-if="r.bulk" style="font-size:9px;color:var(--ink-faint);text-align:center">/รอบ</div><div v-if="r.pendDates.length" class="lkpend-tag" :title="r.pendTitle" style="font-size:10px;font-weight:700;color:#64748B;background:#F4F5F7;border:1px dashed #C3CAD5;border-radius:6px;padding:1px 6px;margin-top:3px;text-align:center;white-space:nowrap">&#9203; Pending {{ r.bulk ? r.pendDates.length + ' รอบ' : r.pendDates[0].n }}</div></td>
                  <td :style="td + ';width:170px'">
                    <div v-if="r.bulk" style="font-family:'DM Mono',monospace;font-size:11.5px"><b style="font-size:13px">{{ r.usedTot }}</b> ที่ <span style="color:var(--ink-faint)">· ผ่านมา {{ r.rounds.past }}/{{ r.rounds.total }} รอบ</span></div>
                    <div v-else style="font-family:'DM Mono',monospace;font-size:11.5px"><b style="font-size:13px">{{ r.usedTot }}</b>/{{ r.qty }}</div>
                    <div :style="BAR6"><div :style="bar6In(r.pct)"></div></div></td>
                  <td :style="td + ';width:76px'"><template v-if="r.bulk"><div style="font-family:'DM Mono',monospace;font-size:15px;font-weight:700;text-align:center;line-height:1.1">{{ r.left }}</div><div style="font-size:9px;color:var(--ink-faint);text-align:center">/รอบ</div></template><div v-else :style="`font-family:'DM Mono',monospace;font-size:15px;font-weight:700;text-align:center;color:${r.left ? 'var(--ink)' : 'var(--ink-faint)'}`">{{ r.left }}</div></td>
                  <td :style="td + ';font-size:11px;color:var(--ink-soft);white-space:nowrap'">{{ r.rel }}</td>
                  <td :style="td + ';width:258px'"><div style="display:flex;gap:5px;justify-content:flex-end;white-space:nowrap">
                    <button v-if="r.confirm" type="button" data-lk-act="pend" :style="btn('#fff', '#0F6E56', '#0F6E56')" @click="confirmPend(r.lock, r.confirm.date)">ยืนยัน {{ r.confirm.n }} ที่</button>
                    <button v-if="r.active" type="button" data-lk-act="add" :style="btn('#0F6E56', '#E1F5EE', '#B7E2D2')" @click="openAdd(r.lock)">+ ที่นั่ง</button>
                    <button v-if="r.canSub" type="button" data-lk-act="sub" :style="btn('#534AB7', '#EEEDFE', '#CECBF6')" @click="openSub(r.lock)">+ ย่อย</button>
                    <button v-if="r.active" type="button" data-lk-act="release" :style="btn('#A32D2D', '#FDECEA', '#F5C9C4')" @click="openRelease(r.lock)">คืน</button>
                    <button v-if="r.active" type="button" data-lk-act="edit" :style="btn('#2A5EA8', '#EAF1FB', '#C3D8F2')" @click="openEdit(r.lock)">แก้ไข</button>
                    <button type="button" data-lk-act="hist" :style="btn('var(--ink-soft)', '#fff', 'var(--border)')" @click="openHist(r.lock)">ประวัติ</button>
                  </div></td>
                </tr>
                <template v-if="open[r.lock.id]">
                  <tr v-for="k in r.kids" :key="k.lock.id" :data-lk-kid="k.lock.id" style="background:#FCFBF8">
                    <td :style="td"></td>
                    <td v-if="L.showHolder" :style="td + ';padding-left:26px;font-size:12px;font-weight:600'">&#8627; {{ k.name }}</td>
                    <td :style="td + `;${L.showHolder ? '' : 'padding-left:32px'};font-size:11.5px;color:var(--ink-soft)`"><template v-if="!L.showHolder"><b style="color:var(--ink);font-size:12px">&#8627; {{ k.name }}</b> · </template>แบ่งจาก {{ r.holder }}</td>
                    <td :style="td + `;font-size:11px;color:${k.dated ? '#534AB7' : 'var(--ink-faint)'};${k.dated ? `font-weight:700;font-family:'DM Mono',monospace` : ''}`">{{ k.dated ? k.date : 'ตามล็อกหลัก' }}</td>
                    <td :style="td"><div style="font-family:'DM Mono',monospace;font-size:15px;font-weight:700;text-align:center;color:#534AB7">{{ k.qty }}</div></td>
                    <td :style="td"><div style="font-family:'DM Mono',monospace;font-size:11.5px"><b style="font-size:13px">{{ k.used }}</b>/{{ k.qty }}</div><div :style="BAR6"><div :style="bar6In(k.pct)"></div></div></td>
                    <td :style="td"><div style="font-family:'DM Mono',monospace;font-size:15px;font-weight:700;text-align:center">{{ k.left }}</div></td>
                    <td :style="td"></td>
                    <td :style="td"><div style="display:flex;gap:5px;justify-content:flex-end">
                      <button v-if="k.live" type="button" data-lk-act="add" :style="btn('#0F6E56', '#E1F5EE', '#B7E2D2')" @click="openAdd(k.lock)">+ ที่นั่ง</button>
                      <button v-if="k.live" type="button" data-lk-act="release" :style="btn('#A32D2D', '#FDECEA', '#F5C9C4')" @click="openRelease(k.lock)">คืน</button>
                    </div></td>
                  </tr>
                </template>
              </template>
            </tbody>
            <tbody v-if="!L.groups.length"><tr><td :colspan="nCol" style="padding:34px;text-align:center;color:var(--ink-faint)">ไม่มีล็อกที่ตรงกับตัวกรอง</td></tr></tbody>
          </table>
        </div>
      </div>
    </template>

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
      :rows="histDlg.rows" :can-sub="canSub(histDlg.lock)" @close="histDlg = null" @add="histGo('add')" @sub="histGo('sub')" @release="histGo('release')" />
    <SweepDialog v-if="sweepOpen && S.sweep && S.names" :sweep="S.sweep" :all="S.locks" :names="S.names" :busy="busy" @close="sweepOpen = false" @fix="fixSweep" />
    <PendAskDialog v-if="pendAsk && S.names" :kind="pendAsk.kind" :route="routeName(S.names, pendAsk.routeId)" :short="pendAsk.short" @go="pendGo" />
  </div>
</template>
