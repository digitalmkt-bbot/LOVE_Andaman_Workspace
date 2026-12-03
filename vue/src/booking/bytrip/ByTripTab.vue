<!-- §vue7a · Booking › By trip · date in Vue (Phase 7a, read only), beside legacy's By trip (bookingV2RenderTab2, Classic view).
     Draws from the server's views only: GET /operations/by-trip (counts, prep, boats, warnings, per-row amounts), /v1/bookings
     of the day, /operations/van-board, /v1/availability, /v1/manifest (rescheduled away) and the catalogue names (useByTrip).
     The stylesheet is legacy's own, read out of bookingV2RenderTab2 (core/legacyCss.ts), put in this host as legacy puts it in its.
     §vue7b · the boat writes are real here: a row's boat picker (assign / change / ×), Boat mode (auto, ✕ ถอดทั้งลำ, รวมกลับ, the ticks and
     their bulk bar), sent as legacy's adapter sends them (boatWrites.ts). Every other write control is shown with ↗ and opens legacy
     By trip on this day (laOpenBooking) until 7c–7d make it real here (Upgrade ⤴ and the boat-split editor ⇆ among them).
     §vue7c · Van mode is Vue's: the VANS card, the group bars, the ✓ กลุ่ม column and the time boxes, with the day's van groups read from
     GET /operations/van-groups/day and the pools from /operations/van-board; its writes are sent as ops/34 / ops/36 send them (vanWrites.ts).
     Still legacy's (↗): ⤴ whole-van upgrade, a row's zone. (§vue7f: ✂ split, + จุดแวะ / the stop rows and the driver are Vue's.)
     §vue7d · the row money cells (money.ts), Re-confirm mode and Restore (dayWrites.ts) are Vue's.
     §vue7e · the day actions: the check-in badges, red rows and the Notice's check-in bar (dayActs.ts, from trips[].aboard), the turn-back
     badge and its dialog (PUT / DELETE /operations/trip-ops/{trip}/turn-back), a closed trip's Manage column (GET /v1/weather-closures/{id};
     Notify agent is real, Choose result… opens legacy), and + Lock seats (the Seat Locks tab's own lock form, lockForms.ts createReq).
     §vue7e · the Pay chip's window (payDialog.ts: issue the invoice, record a payment; its slips and document stay legacy's ↗) and the
     Agency / Zone header sort.
     §vue7f · the van editors (editors.ts / editWrites.ts): the stop rows under their groups with + จุดแวะ (N) and แก้ (the stop form:
     POST / PATCH / DELETE /operations/van-stops, van_over_capacity → "Add anyway?"), the driver / phone / plate boxes of the day (PUT
     /operations/van-days/{date}/{van}) and ✂ split onto vans (POST /operations/trip-ops/{trip}/van-split), read from GET /operations/van-stops
     and /operations/van-days.
     §vue7g · the last editors (upgrades.ts / upgWrites.ts): ⤴ Upgrade ทั้งคัน and its ↩ undo on a group bar (POST /operations/van-groups/{id}/upgrade
     · …/upgrade/undo), a row's pickup zone (GET …/pickup-area-plan, PATCH /v1/bookings/{id} with If-Match), ⇆ the boat split (PATCH
     /operations/trip-ops/{trip} {boat_splits}; ⚡ the server's spread POST …/boat-split/fill) and ⤴ a row's route Upgrade and its undo
     (POST /v1/bookings/{id}/upgrade · …/upgrade/undo with If-Match), the undo / blocked sheet as legacy's bkUpgSheet.
     §vue7h · the add-on cell's windows (sales.ts): + / an on-tour sale chip → "Extra วันเดินทาง" (GET /v1/bookings/{id}/tour-sales; POST / PATCH /
     DELETE …/tour-sales, …/collect, If-Match), ⬆ / an upgrade-sale chip → "อัพเกรดหน้างาน" (POST / PATCH / DELETE /v1/bookings/{id}/upgrades[/{up}],
     If-Match), their pay block and slips (POST /v1/attachments); the Pay window's แนบสลิปการรับเงินนี้ (POST /v1/attachments, POST
     /v1/bookings/{id}/slips; the payment's slip_ids, then DELETE …/slips/{slip}); a partner booking's undo on a closed trip (POST
     /v1/weather-closures/{id}/bookings/{bid}/undo-partner); an agent's colour from the Agency cell (PATCH /v1/agents/{id} {color}).
     §vue7i · a closed trip's results (weather.ts, WxDialog / WxPanel / PartnerEditor): the trip's banner (legacy tcxByTripBanner) with Move all n…
     (POST /v1/weather-closures/{id}/move-program · …/send-to-partner) and Resolve by booking (the follow-up panel: notify, resolve, email again),
     Choose result… on a notified booking (Move program: POST /v1/bookings/{id}/move-program, Reschedule: …/reschedule, Refund / Credit / Cancel:
     …/cancel-weather, all with If-Match; → Partner: POST /v1/weather-closures/{id}/send-to-partner), the partner list editor (POST / PATCH
     /v1/partner-companies); a Love Andaman (b2c_) booking's agency tab opens the agent colour popover.
     Still legacy's (↗): the Pay window's 📎 สลิป (the slip manager) and ดูเอกสาร, Compact / Layer.
     §vue7m · the Seat Lock card's holder lines (GET /v1/seat-locks?include=log, /v1/seat-lock-groups; lockCard.ts) and a holder's highlight,
     the lock / hold rows and bands on each trip with ยืนยัน N (POST /v1/seat-locks/{id}/confirm-pending) and ปล่อย N (…/release-departure),
     the 🔒 drawn-from tags (legacy's lock log draw lines), the ⛵ held boats; the "ไม่ออกวันนี้" why text (/v1/routes days); the Transfer /
     City Tour page (a page switch here; legacy has its own sidebar item) with its other-programmes section (other.ts, OtherSection.vue);
     a sales login's header, tiles and "Agent อื่น" cells (salesHead.ts).
     §vue7n · the last controls that opened legacy: the Seat Lock card's ⚙ and a hold chip, a lock row's and a hold row's จัดการ open the
     Seat Locks tab's own windows (locks/LockWindows.vue: the lock window with + เพิ่มที่นั่ง / + กรุ๊ปย่อย / ปล่อย / ดูทั้งหมด →, the hold
     window with แก้ไข / เหมาลำ / ปล่อยลำ); the Classic rows' re-confirm lead colour (GET /v1/config/rc_status_colors), the 🚶 มาเอง · ส่งกลับ /
     กลับเอง tag, and a waiting row's hold / total / VC / ✓ อนุมัติ cells (the approvals tab's approve, approvals/approveFlow.ts).
     Still legacy's (↗): the invoice document's ✎ แก้ไขใบ.
     §vue7o · the Ranong immigration (ตม.) line and grid on a Ranong row (RanongLine / RanongGrid, useRanong; legacy §tmPax, tmGridHtml). -->
<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { api, todayTh } from '../../core/api';
import { onDataChange } from '../../core/changes';
import { t as tr, tp } from '../../core/i18n';
import { byTripCss, compactCss, rescopeBt } from '../../core/legacyCss';
import * as BC from './compact';
import LockIcon from './LockIcon.vue';
import { useBookingUi } from '../stores/useBookingUi';
import { useByTrip } from '../stores/useByTrip';
import { useRanong } from '../stores/useRanong';
import type { TmBooking } from './ranong';
import { bdParts, dayVM, drawnGroups, savePlan, shiftDay, tickedPlan, vannedCount, type DayInput, type RowVM, type VanGroupVM } from './bytrip';
import ByTripTrip from './ByTripTrip.vue';
import BoatPicker from './BoatPicker.vue';
import { clearScan, leadOf, pickerVM, promisedBoat, refOf, splitsOn, tripOf } from './boats';
import { assignBoat, assignSelected, autoAssign, clearTrip, pageIO, unsplit, type BoatCtx, type Each } from './boatWrites';
import { groupId, moveGroup, orderVersion } from './vans';
import * as VW from './vanWrites';
import * as DW from './dayWrites';
import { command, isHeld, restoreToasts, type RestoreWarning } from '../detail/actions';
import * as DA from './dayActs';
import TurnBackDialog from './TurnBackDialog.vue';
import PayDialog from './PayDialog.vue';
import * as PD from './payDialog';
import type { SrvBooking, SrvInvoice, SrvTrip } from './types';
import LockFormDialog from '../locks/LockFormDialog.vue';
import PendAskDialog from '../locks/PendAskDialog.vue';
import LockWindows from '../locks/LockWindows.vue';
import { pendingCard, type ApprovalBooking } from '../approvals/approvals';
import { approveFlow } from '../approvals/approveFlow';
import { useLocks } from '../stores/useLocks';
import { createReq, newLockForm, type LockForm } from '../locks/lockForms';
import { autoAdjustedMsg, confirmPendingReq, NO_FREE_SEATS, releaseRoundAsk, releaseRoundReq, runLock, type PendMode, type ShortDay } from '../locks/lockActions';
import { buildLocks, holderName, poolHold, routeName, type Lock } from '../locks/locks';
import { drawTags, hitIds, holdChips, lockCard, lockNames, toggleHolder, type DrawTag, type LockCardVM, type LockDay } from './lockCard';
import { otherSection, type OtherRow } from './other';
import OtherSection from './OtherSection.vue';
import { salesCtx, salesHead } from './salesHead';
import { salesHeadCss } from '../../core/legacyCss';
import { filteredRows } from './bytrip';
import type { DetailBooking } from '../detail/types';
import StopDialog from './StopDialog.vue';
import VanSplitDialog from './VanSplitDialog.vue';
import { areaGroups, DRIVER_FIELD, editStopForm, newStopForm, splitPool, splitSet, sumHeads, type SplitForm, type SplitKey, type StopForm } from './editors';
import * as EW from './editWrites';
import * as U from './upgrades';
import * as UW from './upgWrites';
import VanUpgDialog from './VanUpgDialog.vue';
import UpgSheet from './UpgSheet.vue';
import ZonePick from './ZonePick.vue';
import BoatSplitDialog from './BoatSplitDialog.vue';
import UpgDialog from './UpgDialog.vue';
import { paxAll } from '../detail/actions';
import * as S from './sales';
import ExtraDialog from './ExtraDialog.vue';
import UpSaleDialog from './UpSaleDialog.vue';
import AgColorPop from './AgColorPop.vue';
import * as AC from './agColor';
import * as WX from './weather';
import WxDialog from './WxDialog.vue';
import WxPanel from './WxPanel.vue';
import PartnerEditor from './PartnerEditor.vue';
import { finalText } from './vans';
import { pierName } from './upgrades';
import * as SL from './slips';
import SlipsDialog from './SlipsDialog.vue';
import * as ID from './invDoc';
import InvDocDialog from './InvDocDialog.vue';

const ui = useBookingUi();
const st = useByTrip();
const today = todayTh();
const css = rescopeBt(byTripCss());
/* §vue7k · the view (legacy §btCompact / §btLayer): Classic, Compact or Layer, remembered per browser under legacy's own key; Compact's
   rules are legacy's (#btc-css), re-scoped to this host */
const view = ref<BC.BtView>(BC.readView());
const ccss = ref(compactCss());
const compact = computed(() => view.value !== 'classic');
function setView(v: BC.BtView): void { if (v === view.value) return; view.value = v; BC.writeView(v); if (!ccss.value) ccss.value = compactCss(); }
const pier = ref('all');
const family = ref('');
const q = ref('');
const date = computed(() => ui.date || today);
/** §vue7m · the Transfer / City Tour page (legacy _bkV2CityTourOnly, its own sidebar item there): land programmes only, all in the
    "other programmes" section below the boards (legacy _btOtherSection) */
const land = ref(false);
const key = computed(() => date.value + (land.value ? '|land' : '|marine'));
/** §vue7m · a sales login's tile / agent filter (legacy _bkV2SalesF: '' · __mine · __due · __pend · an agent id) */
const salesF = ref('');
function setSalesF(v: string): void { salesF.value = salesF.value === v ? '' : v; }
/** §vue7m · legacy window._btOtherShowAll: the other-programmes section shows every booking, not only the web's */
const otherAll = ref(false);
const ans = computed(() => st.days[key.value] ?? null);
/* §vue7o · each read of the day reads the Ranong travellers' immigration rows too (GET /v1/tm-pax?date=, useRanong) */
const rnSt = useRanong();
watch(ans, (a) => { if (a && !land.value) void rnSt.load(date.value, a.bookings as TmBooking[], a.routes); }, { immediate: true });
const loading = computed(() => !!st.loading[key.value]);
const error = computed(() => st.error[key.value] || '');

const boatMode = ref(false);
/** §vue7d · Re-confirm mode (legacy _bkV2.reconfirmMode): one mode at a time with Boat and Van mode, as legacy */
const rcMode = ref(false);
/** §vue7e · the Agency / Zone header sort (legacy _bkV2T2Sort: a second click on the same column turns it round) */
const sort = ref<{ col: 'agency' | 'zone' | ''; dir: 'asc' | 'desc' }>({ col: '', dir: 'asc' });
function setSort(col: 'agency' | 'zone'): void { sort.value = sort.value.col === col ? { col, dir: sort.value.dir === 'asc' ? 'desc' : 'asc' } : { col, dir: 'asc' }; }
const sel = ref<Record<string, boolean>>({});
/* §vue7m · the day's locks in legacy's shape (locks.ts buildLocks), the holder picked on the Seat Lock card (legacy _bkV2T2Lk) */
const lockDay = computed<LockDay | null>(() => { const a = ans.value; return a && a.locks ? { all: buildLocks(a.locks, a.lockGroups || []), names: lockNames(st.names) } : null; });
const lkSel = ref('');
function setLk(id: string): void { if (lockDay.value) lkSel.value = toggleHolder(lockDay.value, lkSel.value, id); }
const inp = computed<DayInput | null>(() => {
  const a = ans.value; if (!a) return null;
  return {
    locks: lockDay.value, now: Date.now(),
    scope: salesCtx(salesF.value),
    date: date.value, today, land: land.value, srv: a.srv, bookings: a.bookings, board: a.board, avail: a.avail,
    cat: { routes: a.routes, families: st.families }, names: st.names, ghosts: a.ghosts,
    filter: { pier: pier.value, family: family.value, route: ui.routeId, q: q.value },
    pfm: a.pfm, sales: a.sales, rc: rcMode.value, follow: a.follow, sort: sort.value, stops: a.stops, drivers: a.drivers,
    rcColors: st.rcColors,
  };
});
/* §vue7c · Van mode: on, the ticked rows (alloc key → tick order) and the day's van groups (GET /operations/van-groups/day) */
const vanMode = ref(false);
const vsel = ref<Record<string, number>>({});
let vselN = 0;
const vd = computed(() => st.vanDays[date.value] || null);
/** the trip tables are drawn again from the screen's data after a refused select / time box, so the refused choice does not stay on show */
const rev = ref(0);
const vm = computed(() => (inp.value ? dayVM(inp.value, { on: boatMode.value, sel: sel.value, van: { on: vanMode.value, sel: vsel.value, vd: vd.value } }) : null));

/** the booking ids on the tables (live and cancelled rows): the card's "N highlighted" counts those drawn from the picked holder */
const shownIds = computed<string[][]>(() => (vm.value?.trips || []).flatMap((t) => [
  ...t.body.flatMap((x) => (x.kind === 'row' ? [[x.row.bkId, x.row.bkKey]] : [])), ...t.cancelled.map((c) => [c.key, c.bkKey])]));
const card = computed<LockCardVM | null>(() => {
  const ld = lockDay.value, v = vm.value; if (!ld || !v) return null;
  const hits = hitIds(ld, date.value, lkSel.value);
  const c = lockCard(ld, v.trips.map((t) => t.rid), date.value, lkSel.value, []);
  c.hitN = lkSel.value ? new Set(shownIds.value.filter((ids) => ids.some((id) => hits.has(id))).map((ids) => ids[0])).size : 0;
  return c;
});
/** §vue7m · the land page's other-programmes section and the sales-login header (other.ts, salesHead.ts) */
const other = computed(() => (inp.value && land.value ? otherSection(inp.value, filteredRows(inp.value), otherAll.value) : null));
const sh = computed(() => (inp.value ? salesHead(inp.value, filteredRows({ ...inp.value, scope: undefined }), lockDay.value) : null));
const shCss = salesHeadCss();
/** legacy bookingV2FmtDate: "07 Dec" */
const fmtDay = (d: string): string => new Date(d + 'T00:00').toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }).replace('.', '');
function setLand(v: boolean): void { if (land.value === v) return; land.value = v; boatMode.value = false; pick.value = null; sel.value = {}; load(); }
const lkHits = computed(() => (lockDay.value ? hitIds(lockDay.value, date.value, lkSel.value) : new Set<string>()));
const lkTags = computed<Record<string, DrawTag[]>>(() => (lockDay.value ? drawTags(lockDay.value, date.value) : {}));
/* §vue7m · a lock row's buttons (legacy bookingV2LockPendConfirmGo / bookingV2LockReleaseRoundGo, ops/30): the same question and command */
const lockById = (id: string): Lock | null => lockDay.value?.all.find((l) => l.id === id) || null;
async function onLkConfirm(id: string): Promise<void> {
  try { if (typeof window.laGuardEdit === 'function' && !window.laGuardEdit('booking')) return; } catch { /* none */ }
  const l = lockById(id); const r = l ? confirmPendingReq(l, date.value) : null; if (!r) return;
  const out = await runLock('Pending seats not confirmed', [r], { quiet: ['no_free_seats'] });
  if (!out.ok && (out.error as { code?: string })?.code === 'no_free_seats') window.alert(NO_FREE_SEATS);
  reread();
}
async function onLkRelease(id: string): Promise<void> {
  const l = lockById(id), ld = lockDay.value; if (!l || !ld) return;
  if (!window.confirm(releaseRoundAsk(holderName(ld.names, l), date.value, poolHold(l, ld.all, date.value), l.scope === 'bulk'))) return;
  const r = releaseRoundReq(l, date.value); if (!r) return;
  if ((await runLock('Round not released', [r])).ok) reread();
}
function load(): void { if (!api.enabled()) return; void st.loadNames(); void st.loadDay(date.value, land.value); if (vanMode.value) void st.loadVanDay(date.value); }
function go(d: string): void { if (/^\d{4}-\d{2}-\d{2}$/.test(d)) ui.date = d; }
function setPier(p: string): void { pier.value = p; }
function setFamily(f: string): void { family.value = f; ui.routeId = null; }
function setRoute(r: string): void { ui.routeId = r || null; }
function clearFilters(): void { pier.value = 'all'; family.value = ''; ui.routeId = null; }
function open(k: string): void { ui.detailId = k; }
/** a write legacy does on this screen: open legacy By trip on this day and programme (7b–7d bring them here) */
function legacy(what: string): void {
  try { window.laOpenBooking?.({ tab: 'bytrip', date: date.value, route: ui.routeId }); } catch (e) { console.warn('[laVue] open legacy By trip failed (' + what + ')', e); }
}
function tab(t: string): void { ui.tab = t as typeof ui.tab; ui.detailId = null; }

/* ── §vue7b · the boat writes (boatWrites.ts sends them as ops/37 / ops/83 do); after a yes the day is read again ── */
const io = pageIO();
const canEdit = (() => { try { return typeof window.acctCanEditBookings !== 'function' || !!window.acctCanEditBookings(); } catch { return true; } })();
const pick = ref<{ key: string; bkId: string; rid: string; at: { left: number; right: number; top: number } } | null>(null);
const pickVM = computed(() => (pick.value && inp.value ? pickerVM(inp.value, pick.value.bkId, pick.value.rid) : null));
const nameOf = (id: string): string => (id ? (st.names.boats[id]?.name || id) : '');
const bookingOf = (bkId: string) => inp.value?.bookings.find((x) => x.id === bkId) || null;
const ctxOf = (bkId: string): BoatCtx => ({ date: date.value, promised: promisedBoat(tripOf(bookingOf(bkId), date.value)), name: nameOf });
function reread(): void { if (!api.enabled()) return; void st.loadDay(date.value, land.value); if (vanMode.value) void st.loadVanDay(date.value); }
function openPick(row: RowVM, el: HTMLElement): void {
  const r = el.getBoundingClientRect();
  pick.value = { key: row.key, bkId: row.bkId, rid: row.rid, at: { left: r.left, right: r.right, top: r.top } };
}
async function onPick(boatId: string): Promise<void> {
  const p = pickVM.value; pick.value = null; if (!p) return;
  if (await assignBoat(io, p.tripId, boatId || null, p.splitN, ctxOf(p.bkId))) reread();
}
async function onUnsplit(row: RowVM): Promise<void> {
  const t = tripOf(bookingOf(row.bkId), date.value, row.rid), sp = splitsOn(t);
  if (!t || !sp) return;
  if (await unsplit(io, t.id, sp, ctxOf(row.bkId))) reread();
}
async function onClear(boatId: string, rid: string): Promise<void> {
  const i = inp.value; if (!i || !boatId) return;
  const S = clearScan(i, boatId, rid);
  const one: Each[] = S.one.map((b) => ({ tripId: tripOf(b, i.date, rid)?.id || '', ref: refOf(b), lead: leadOf(b), promised: promisedBoat(tripOf(b, i.date)) }));
  if (await clearTrip(io, boatId, i.date, one, S.pax, S.split.map(refOf), nameOf)) reread();
}
async function onAuto(rid: string): Promise<void> { if (await autoAssign(io, date.value, rid)) reread(); }
function onSel(bkId: string): void { const s = { ...sel.value }; if (s[bkId]) delete s[bkId]; else s[bkId] = true; sel.value = s; }
async function onSelAssign(rid: string, boatId: string): Promise<void> {
  const rows: Each[] = [];
  Object.keys(sel.value).filter((k) => sel.value[k]).forEach((id) => {
    const b = bookingOf(id), t = tripOf(b, date.value, rid);
    if (b && t) rows.push({ tripId: t.id, ref: refOf(b), lead: leadOf(b), promised: promisedBoat(tripOf(b, date.value)) });
  });
  const done = await assignSelected(io, boatId, date.value, rows, nameOf);
  if (done.length) {
    const s = { ...sel.value };
    Object.keys(s).forEach((id) => { const t = tripOf(bookingOf(id), date.value, rid); if (t && done.includes(t.id)) delete s[id]; });
    sel.value = s; reread();
  }
}
/* ── §vue7c · the van writes (vanWrites.ts sends them as ops/34 / ops/36 do); after a yes the day and its van groups are read again;
   a refused select or time box draws the tables again from the screen's data (rev), so what was refused does not stay ── */
const vio = VW.pageIO();
const after = (ok: boolean | null | 'stale'): void => { if (ok === true || ok === 'stale') reread(); else if (ok === false) rev.value++; };
function onVtick(key: string): void { const s = { ...vsel.value }; if (s[key]) delete s[key]; else s[key] = ++vselN; vsel.value = s; }
async function onGroup(rid: string, zone: string, target: string): Promise<void> {
  const i = inp.value; if (!i) return;
  const plan = tickedPlan(i, rid, zone, vsel.value);
  if (typeof plan === 'string') { VW.refuse(vio, 'Group not created', plan); return; }
  const sid = target === 'new' ? 'new' : groupId(vd.value, rid, +target) || '';
  if (!sid) { VW.refuse(vio, 'Group not created', 'This group is not on operation-backend yet'); return; }
  if (await VW.groupSelected(vio, { date: date.value, rid, zone, target: sid, members: plan.members, selfLines: plan.selfLines })) { vsel.value = {}; reread(); }
}
async function onVset(vg: VanGroupVM, van: string): Promise<void> { after(await VW.setVan(vio, vg.sid, van)); }
async function onVtime(vg: VanGroupVM, text: string, done: boolean): Promise<void> {
  if (done) { api.wrote('van-group'); reread(); return; }
  if ((await VW.setGroupTime(vio, vg.sid, text)) === false) rev.value++;
}
async function onVret(vg: VanGroupVM, van: string): Promise<void> { after(await VW.setGroupReturn(vio, vg.sid, van)); }
async function onVdisband(vg: VanGroupVM): Promise<void> { after(await VW.disband(vio, vg.sid)); }
async function onVseq(vg: VanGroupVM): Promise<void> { after(await VW.clearSeq(vio, vg.sid)); }
async function onVsave(): Promise<void> {
  const i = inp.value; if (!i || !Object.keys(vsel.value).length) return;
  const plan = savePlan(i, vsel.value, vd.value);
  vsel.value = {};
  after(await VW.saveOrder(vio, plan));
}
async function onVmove(gk: string, from: number, to: number): Promise<void> {
  const [d, rid, ...zz] = gk.split('::'), zone = zz.join('::');
  const t = vm.value?.trips.find((x) => x.rid === rid); if (!t || d !== date.value) return;
  const next = moveGroup(drawnGroups(t, zone), from, to); if (!next) return;
  after(await VW.zoneOrder(vio, d, rid, zone, next.map((n) => groupId(vd.value, rid, n)), orderVersion(vd.value, rid, zone)));
}
async function onRtime(row: RowVM, text: string, done: boolean): Promise<void> {
  if (done) { api.wrote('trip-ops'); reread(); return; }
  const tm = row.vm?.time; if (!tm) return;
  const r = tm.own ? await VW.setPartTime(vio, row.bkId, row.tripId, tm.partIdx, text, '') : await VW.setFinal(vio, row.tripId, text);
  if (r === false) rev.value++;
}
async function onRret(row: RowVM, partIdx: number, van: string): Promise<void> { after(await VW.setRowReturn(vio, row.bkId, row.tripId, partIdx < 0 ? 0 : partIdx, van, '')); }
async function onSame(row: RowVM, on: boolean): Promise<void> { after(await VW.setSameVan(vio, row.tripId, on, '')); }
async function onVunsplit(row: RowVM): Promise<void> { after(await VW.vanUnsplit(vio, row.tripId)); }
async function onClearRoute(rid: string): Promise<void> { const i = inp.value; if (!i) return; after(await VW.clearRoute(vio, date.value, rid, vannedCount(i, rid))); }
function onVselClear(): void { vsel.value = {}; }
/** legacy bookingV2ScrollToVan: the van's group bar into view */
function scrollToVan(rid: string, vid: string): void {
  try {
    const t = document.querySelector('#bkvue-host .t2-trip[data-rid="' + rid + '"]');
    const bar = t ? [...t.querySelectorAll('tr.vgb')].find((x) => (x.querySelector('select[data-vg="van"]') as HTMLSelectElement | null)?.value === vid) : null;
    bar?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  } catch { /* none */ }
}

/** legacy bookingV2ToggleBoatMode */
function toggleBoat(): void { boatMode.value = !boatMode.value; pick.value = null; if (boatMode.value) { vanMode.value = false; rcMode.value = false; } }
/** legacy bookingV2ToggleVanMode · Boat mode and Van mode are one at a time here (legacy can draw both: §vanBoatBoth) */
function toggleVan(): void { vanMode.value = !vanMode.value; vsel.value = {}; pick.value = null; if (vanMode.value) { boatMode.value = false; rcMode.value = false; if (api.enabled()) void st.loadVanDay(date.value); } }
/** legacy bookingV2ToggleReconfirmMode */
function toggleRc(): void { rcMode.value = !rcMode.value; pick.value = null; if (rcMode.value) { boatMode.value = false; vanMode.value = false; vsel.value = {}; } }
function enterVan(): void { if (!vanMode.value) toggleVan(); }
/** a Notice cell (legacy noticeTable clicks the chip it was made from): เรือ enters Boat mode, รถ / รถกลับ Van mode, Re-confirm Re-confirm mode.
    §vue7n · these four are every kind the table has (bytrip.ts NT_KIND); legacy's other chips stay chips under its table, and the one it
    has besides these ("รถปนกันในกรุ๊ป", bookingV2VanGroupConflicts) has no server answer (bytrip.ts GAP), so nothing here opens legacy */
function notice(kind: string): void { if (kind === 'boat') { if (!boatMode.value) toggleBoat(); } else if (kind === 'van' || kind === 'ret') enterVan(); else if (kind === 'rc') { if (!rcMode.value) toggleRc(); } }

/* ── §vue7d · Re-confirm (dayWrites.ts, as ops/39 sends it) and Restore (the detail's command, as ops/40 sends it); after a yes the day is read again ── */
const dio = DW.pageIO();
async function onRc(bkId: string, via: string): Promise<void> { if (await DW.reconfirm(dio, bkId, via)) reread(); }
async function onRcClear(bkId: string): Promise<void> { if (await DW.reconfirmClear(dio, bkId)) reread(); }
async function onRcAll(rid: string): Promise<void> {
  const i = inp.value; if (!i) return;
  const n = await DW.reconfirmAll(dio, DW.rcTargets(i.bookings, i.date, rid), 'list');
  if (n) reread();
}
async function onRestore(bkId: string): Promise<void> {
  const b = bookingOf(bkId); if (!b) return;
  if (!confirm('Restore (un-cancel) booking ' + (b.voucher_ref || b.code || b.external_id || b.id) + ' back to Confirmed?')) return;
  const r = await command<{ warnings?: RestoreWarning[] }>(b as unknown as DetailBooking, 'restore', {}, 'Restore');
  if (r.ok && !isHeld(r.answer)) { for (const x of restoreToasts(b.external_id || b.id, r.answer?.warnings)) api.toast(x); reread(); }
}

/* ── §vue7e · the day actions (dayActs.ts, as ops/36 / ops/27 send them); after a yes the day is read again; a refusal keeps the dialog ── */
const aio = DA.pageIO();
const tbDlg = ref<{ tripId: string; form: DA.TbForm; head: string; has: boolean } | null>(null);
const tbBusy = ref(false);
/** legacy tbOpen: the row's turn-back record, else a new one · past legacy's check-in edit guard */
function openTb(row: RowVM): void {
  try { if (typeof window.ckGuard === 'function' && !window.ckGuard()) return; } catch { /* none */ }
  const b = bookingOf(row.bkId), t = tripOf(b, date.value, row.rid); if (!b || !t) return;
  const tb = DA.tbOf(t), h = DA.tbHead(t);
  tbDlg.value = { tripId: t.id, form: DA.tbForm(tb), has: !!tb,
    head: (b.voucher_ref || b.code || b.external_id || b.id) + ' · ' + (b.lead_pax || '') + ' · จอง ' + h.booked + ' · ขึ้นเรือ ' + h.on };
}
async function saveTb(): Promise<void> {
  const m = tbDlg.value; if (!m || tbBusy.value) return;
  tbBusy.value = true; const ok = await DA.tbSave(aio, m.tripId, m.form); tbBusy.value = false;
  if (ok) { tbDlg.value = null; reread(); }
}
async function removeTb(): Promise<void> {
  const m = tbDlg.value; if (!m || tbBusy.value) return;
  tbBusy.value = true; const ok = await DA.tbRemove(aio, m.tripId); tbBusy.value = false;
  if (ok) { tbDlg.value = null; reread(); }
}
/** legacy bookingV2WeatherNotify (ops/27): the closure on the row's trip, the booking's server id */
async function onNotify(row: RowVM): Promise<void> {
  try { if (typeof window.laCanEditArea === 'function' && !window.laCanEditArea('operations')) { window.alert('View only - no permission to edit operations'); return; } } catch { /* none */ }
  const cid = ans.value?.srv?.routes.find((r) => r.route_id === row.rid)?.cancelled?.closure_id;
  if (!cid) { api.fail('Notify agent failed', new Error('trip is not closed on the server')); return; }
  if (await DA.wxNotify(aio, cid, row.bkId)) reread();
}
/** §vue7h · ops/27 tcxPtUndo: a partner booking's undo (legacy laGuardEdit first, then its question) */
async function onPtUndo(row: RowVM): Promise<void> {
  if (!guardOps()) return;
  const b = bookingOf(row.bkId); if (!b) return;
  const cid = ans.value?.srv?.routes.find((r) => r.route_id === row.rid)?.cancelled?.closure_id;
  const ref = String(b.voucher_ref || b.code || b.external_id || b.id), pt = String(ans.value?.follow?.[b.id]?.partner?.name || '');
  if (!cid) { api.fail('Undo refused' + (pt ? ' (' + pt + ')' : '') + ' · nothing changed', new Error('This trip\'s closure has no operation-backend id · nothing was changed')); return; }
  if (await DA.wxUndoPartner(aio, cid, b.id, ref, pt)) reread();
}
/* ── §vue7i · a closed trip's results (weather.ts, as ops/27 sends them): Choose result…, the banner's Move all n… and Resolve by booking,
   the partner list editor; after a yes the day (and its closures) is read again; a refusal keeps the dialog as it is ── */
const wio = WX.pageIO();
const wxDlg = ref<WX.WxDlg | null>(null);
const wxBusy = ref(false);
/** the programmes to move to, per read (ops/27 tg.cache): null = still loading */
const wxTg = ref<Record<string, WX.TargetsAns | null>>({});
const wxCo = ref<WX.Company[] | null>(null);
const wxUsed = ref<WX.UsedName[] | null>(null);
const wxEd = ref<string | null>(null);
const wxEdBusy = ref(false);
const wxPan = ref<string | null>(null);
const closureOf = (rid: string) => ans.value?.closures?.[rid] || null;
const rname = (id: string): string => inp.value?.cat.routes.find((r) => r.id === id)?.name || id;
function wxBkOf(id: string, rid: string): WX.WxBk | null {
  const b = bookingOf(id); if (!b) return null;
  const sr = ans.value?.srv?.routes.find((r) => r.route_id === rid)?.rows?.find((x) => x.booking_id === id);
  const t = (b.trips || []).find((x) => x.route_id === rid && x.service_date === date.value);
  const ag = b.agent_id ? (st.names.agents[b.agent_id]?.name || null) : null;
  return WX.wxBk(b, rid, date.value, ag, sr ? +(sr.amount || 0) : +(t?.subtotal || 0), ans.value?.follow?.[id], finalText);
}
const wxBks = (D: WX.WxDlg): WX.WxBk[] => D.ids.map((id) => wxBkOf(id, D.rid)).filter(Boolean) as WX.WxBk[];
function wxTargets(D: WX.WxDlg): void {
  const k = WX.targetsKey(D); if (k in wxTg.value) return;
  wxTg.value = { ...wxTg.value, [k]: null };
  api.get<WX.TargetsAns>(WX.targetsPath(D.cid), WX.targetsQuery(D)).then((j) => { wxTg.value = { ...wxTg.value, [k]: j || { targets: [] } }; },
    (e) => { wxTg.value = { ...wxTg.value, [k]: { targets: [], suggested_route_id: null, pax: 0 } }; api.fail('Could not list the programs to move to', e); });
}
function wxLoadCo(): Promise<void> {
  return api.get<{ partner_companies?: WX.Company[] }>('/v1/partner-companies').then((j) => { wxCo.value = (j && j.partner_companies) || []; }, () => { wxCo.value = wxCo.value || []; });
}
function wxPartnerReads(): void {
  if (!wxUsed.value) api.get<Parameters<typeof WX.usedNames>[0]>('/v1/weather-closures/partners').then((j) => { wxUsed.value = WX.usedNames(j); }, () => { wxUsed.value = []; });
  if (!wxCo.value) void wxLoadCo();
}
watch(() => (wxDlg.value ? wxDlg.value.out + '|' + WX.targetsKey(wxDlg.value) : ''), () => {
  const D = wxDlg.value; if (!D) return;
  if (D.out === 'move') wxTargets(D);
  if (D.out === 'partner') wxPartnerReads();
});
const wxNames = computed(() => WX.ptNames(wxCo.value, wxUsed.value));
const wxView = computed(() => {
  const D = wxDlg.value; if (!D) return null;
  const c = closureOf(D.rid), bk = D.bulk ? null : wxBkOf(D.ids[0], D.rid);
  if (!D.bulk && !bk) return null;
  const f = D.bulk ? null : ans.value?.follow?.[D.ids[0]];
  const paid = f && f.refundable != null ? +f.refundable : +(bookingOf(D.ids[0])?.invoice?.paid || 0);
  return WX.dlgVM(D, { routeName: rname(D.rid), bk, paid, reason: WX.reasonKey(c), targets: wxTg.value[WX.targetsKey(D)] ?? null });
});
/** legacy tcxDlgOpen (Choose result… on a notified booking) */
function onWxChoose(row: RowVM): void {
  const c = closureOf(row.rid), cid = c?.id || ans.value?.srv?.routes.find((r) => r.route_id === row.rid)?.cancelled?.closure_id;
  if (!cid) { api.fail('Move refused', new Error('This closure has no operation-backend id · nothing was changed')); return; }
  wxTg.value = {};
  wxDlg.value = WX.dlgOne(cid, row.rid, date.value, row.bkId, WX.reasonKey(c));
}
/** ops/27 tcxDlgBulk (the banner's Move all n…) */
function onWxBulk(rid: string): void {
  if (!guardOps()) return;
  const c = closureOf(rid); if (!c) { api.fail('Could not open the move list', new Error('This trip is not closed on the server')); return; }
  const D = WX.dlgBulk(c); if (!D) return;
  wxTg.value = {};
  wxDlg.value = D;
}
function wxSet(k: 'out' | 'toDs' | 'all' | 'nr' | 'rsDs', v: string | boolean): void { if (wxDlg.value) wxDlg.value = WX.dlgSet(wxDlg.value, k, v); }
function wxPt(pt: WX.PtForm): void { if (wxDlg.value) wxDlg.value = { ...wxDlg.value, pt }; }
function wxPick(v: string): void { if (wxDlg.value) wxDlg.value = { ...wxDlg.value, pt: WX.ptPick(wxDlg.value.pt, v, wxNames.value) }; }
/** ops/27 tcxDlgApply */
async function wxApply(): Promise<void> {
  const D = wxDlg.value; if (!D || wxBusy.value) return;
  if (!guardOps()) return;
  const L = wxBks(D);
  let ok = false;
  wxBusy.value = true;
  try {
    if (D.out === 'partner') {
      const r0 = WX.partnerReq(D, L, wxCo.value);
      if ('alert' in r0) { window.alert(r0.alert); return; }
      if (r0.ask && !window.confirm(r0.ask)) return;
      if (!wxCo.value) await wxLoadCo();
      const r = WX.partnerReq(D, L, wxCo.value);
      if ('alert' in r) return;
      ok = await WX.sendPartner(wio, D.cid, r.body);
      if (ok) wxUsed.value = null;
    } else if (D.out === 'move') {
      const a = wxTg.value[WX.targetsKey(D)] ?? null, nr = WX.pickedTarget(D, a);
      if (!nr) { window.alert('Pick the program to move to.'); return; }
      if (D.bulk) {
        const t = WX.mapTargets(a).find((x) => x.id === nr);
        if (!window.confirm('Move ' + D.n + ' booking(s) · ' + D.bulkPax + ' guest(s) to ' + rname(nr) + ' on ' + D.toDs + '?' + (t && !t.fits ? '\n\nOnly ' + t.free + ' seat(s) free there.' : ''))) return;
        ok = await WX.moveAll(wio, D.cid, nr, D.toDs);
      } else if (L[0]) ok = await WX.moveOne(wio, L[0], D.rid, D.ds, nr, D.toDs);
    } else {
      if (D.bulk || !L[0]) return;
      if (D.out === 'reschedule' && (!D.rsDs || D.rsDs === D.ds)) { window.alert('Pick a new date.'); return; }
      if (!wxCan()) return;
      ok = await WX.resolveOne(wio, L[0], D.ds, D.out, D.rsDs);
    }
  } finally { wxBusy.value = false; }
  if (ok && wxDlg.value === D) { wxDlg.value = null; reread(); }
}
/* the partner list editor (ops/27 laOpsPartners / laOpsPartnerSave) */
async function wxPartners(arg: string): Promise<void> { if (!wxCo.value) await wxLoadCo(); wxEd.value = arg || ''; }
async function wxEdSave(id: string, vals: Record<string, string>, active: boolean): Promise<void> {
  if (!guardOps() || wxEdBusy.value) return;
  const r = WX.companyBody(id, vals, active);
  if ('alert' in r) { window.alert(r.alert); return; }
  const before = id ? String((wxCo.value || []).find((x) => x.id === id)?.name || '').trim().toLowerCase() : '';
  wxEdBusy.value = true; const saved = await WX.saveCompany(wio, id, r.body); wxEdBusy.value = false;
  if (!saved) return;
  wxCo.value = null; wxUsed.value = null;
  await wxLoadCo();
  const D = wxDlg.value;
  if (D) {
    const pt = { ...D.pt }, cur = String(pt.name || '').trim().toLowerCase();
    if (saved.name && (!cur || (before && cur === before) || cur === String(saved.name).trim().toLowerCase())) pt.name = saved.name;
    if (String(pt.ppx) === '' && saved.price_per_head != null) pt.ppx = String(saved.price_per_head);
    wxDlg.value = { ...D, pt };
  }
  wxEd.value = null;
  if (D && D.out === 'partner') wxPartnerReads();
}
/* Resolve by booking (ops/27 openPanel / renderPanel and its delegated buttons) */
const wxPanC = computed(() => (wxPan.value ? closureOf(wxPan.value) : null));
const wxPanRows = computed(() => (wxPanC.value ? WX.panelRows(wxPanC.value, rname) : []));
const wxPanDlg = (c: { id: string; route_id: string; service_date: string }, bid: string): WX.WxDlg => ({ ...WX.dlgOne(c.id, c.route_id, c.service_date, bid, ''), toDs: c.service_date, all: false });
const wxPanTg = computed(() => {
  const c = wxPanC.value, out: Record<string, WX.TargetsAns | null> = {}; if (!c) return out;
  wxPanRows.value.filter((r) => r.st === 'notified').forEach((r) => { out[r.bid] = wxTg.value[WX.targetsKey(wxPanDlg(c, r.bid))] ?? null; });
  return out;
});
watch(() => (wxPan.value ? wxPanRows.value.filter((r) => r.st === 'notified').map((r) => r.bid).join(',') + '|' + Object.keys(wxTg.value).length : ''), () => {
  const c = wxPanC.value; if (!c) return;
  wxPanRows.value.filter((r) => r.st === 'notified').forEach((r) => wxTargets(wxPanDlg(c, r.bid)));
});
function onWxPanel(rid: string): void {
  const c = closureOf(rid);
  if (!c) { api.fail('Could not load the follow-up list', new Error('This trip is not closed on the server')); return; }
  wxTg.value = {};
  wxPan.value = rid;
}
/** ops/27 canEdit / viewOnly (the panel's buttons, the resolve) */
function wxCan(): boolean {
  try { if (typeof window.laCanEditArea === 'function' && !window.laCanEditArea('operations')) { window.alert('View only - no permission to edit operations'); return false; } } catch { /* none */ }
  return true;
}
async function wxPanNotify(bid: string): Promise<void> {
  const c = wxPanC.value; if (!c || !wxCan() || wxBusy.value) return;
  wxBusy.value = true; const ok = await DA.wxNotify(aio, c.id, bid); wxBusy.value = false;
  if (ok) { wxTg.value = {}; reread(); }
}
async function wxPanResolve(bid: string, out: string, newDate: string, toRoute: string): Promise<void> {
  const c = wxPanC.value; if (!c || !wxCan() || wxBusy.value) return;
  const b = wxBkOf(bid, c.route_id);
  if (!b) { api.fail('Resolve refused · nothing changed', new Error('booking is not loaded')); return; }
  wxBusy.value = true;
  const ok = out === 'move' ? await WX.moveOne(wio, b, c.route_id, c.service_date, toRoute, c.service_date) : await WX.resolveOne(wio, b, c.service_date, out, newDate);
  wxBusy.value = false;
  if (ok) { wxTg.value = {}; reread(); }
}
async function wxPanEmail(bid: string): Promise<void> {
  const c = wxPanC.value; if (!c || !wxCan() || wxBusy.value) return;
  wxBusy.value = true; await WX.emailAgain(wio, c.id, bid); wxBusy.value = false;
  reread();
}
const wxBanOf = (rid: string): WX.BannerVM => { const c = closureOf(rid); return WX.bannerVM(c, c?.note ?? ans.value?.srv?.routes.find((r) => r.route_id === rid)?.cancelled?.note); };
/* the Pay chip's window (legacy bookingV2RowPayAction · payDialog.ts): issue the invoice / record a payment as ops/30 sends them;
   after a yes the window draws the invoice the server answered and the day is read again */
const pio = PD.pageIO();
const payDlg = ref<{ bkId: string; inv?: SrvInvoice | null } | null>(null);
/** §vue7h · the slips attached in the Pay window, per booking, until a payment names them (legacy _bkV2PaySlips) */
const paySlips = ref<Record<string, PD.PaySlip[]>>({});
const payUp = ref(0);
const payBusy = ref(false);
const payView = computed(() => {
  const m = payDlg.value; const b = m ? bookingOf(m.bkId) : null; if (!m || !b) return null;
  const ag = b.agent_id ? st.names.agents[b.agent_id] : null;
  return PD.payView(b, ag ? { name: ag.name, payType: ag.payType } : (b.agent_id ? { name: b.agent_id, payType: null } : null), m.inv);
});
function openPay(row: RowVM): void {
  try {
    if (typeof window.laLimited === 'function' && window.laLimited('lim-bkpay')) {
      api.toast({ kind: 'neutral', title: 'การชำระเงิน', status: 'INFO', sub: 'บัญชีนี้ไม่ได้รับสิทธิ์ดูรายละเอียดการจ่ายเงิน (ติดต่อ admin)', dur: 3500 }); return;
    }
  } catch { /* none */ }
  payDlg.value = { bkId: row.bkId };
}
async function payCreate(): Promise<void> {
  const m = payDlg.value, b = m ? bookingOf(m.bkId) : null; if (!m || !b || payBusy.value) return;
  payBusy.value = true; const inv = await PD.createInvoice(pio, b); payBusy.value = false;
  if (inv && payDlg.value === m) { m.inv = inv; payDlg.value = { ...m }; reread(); }
}
async function payRecord(amount: string | number, method: string): Promise<void> {
  const m = payDlg.value, v = payView.value; if (!m || !v || v.body.kind !== 'inv' || payBusy.value) return;
  const sl = (paySlips.value[m.bkId] || []).slice();
  payBusy.value = true; const inv = await PD.recordPayment(pio, v.body.invId, amount, method, sl, m.bkId); payBusy.value = false;
  if (inv) { const n = { ...paySlips.value }; delete n[m.bkId]; paySlips.value = n; }
  if (inv && payDlg.value === m) { m.inv = inv; payDlg.value = { ...m }; reread(); }
}
/** ops/38 bookingV2PaySlipPick: each file up and linked to the booking, then listed in the window */
async function paySlipAdd(files: File[]): Promise<void> {
  const m = payDlg.value; if (!m) return;
  const bkId = m.bkId;
  await Promise.all(files.map(async (f) => {
    payUp.value++;
    try { const s = await PD.attachSlip(pio, bkId, f); if (s) paySlips.value = { ...paySlips.value, [bkId]: [...(paySlips.value[bkId] || []), s] }; } finally { payUp.value--; }
  }));
  void loadPaySlipN();
}
/* §vue7l · the Pay window's 📎 สลิป (slips.ts, legacy pfmViewSlips as ops/38 runs it) and ดูเอกสาร (invDoc.ts, legacy acctOpenDoc) */
const slio = SL.slipsIO(pio);
/** the booking's live invoice as the window knows it (the one the server last answered, else the booking's own) */
function payInvId(bkId: string, inv?: SrvInvoice | null): string | null {
  const b = bookingOf(bkId); const iv = inv !== undefined ? inv : (b && b.invoice && b.invoice.id && b.invoice.status !== 'void' ? b.invoice : null);
  return (iv && iv.id) || null;
}
/** the button's count (legacy bookingV2PaySlipBtn over laPaySlips): the server's two lists, read when the window opens and after its saves */
const paySlipN = ref<number | null>(null);
async function loadPaySlipN(): Promise<void> {
  const m = payDlg.value; if (!m) return;
  const r = await SL.loadSlips(slio, m.bkId, payInvId(m.bkId, m.inv));
  if (payDlg.value && payDlg.value.bkId === m.bkId) paySlipN.value = r.rows.length;
}
watch(() => (payDlg.value ? payDlg.value.bkId + '|' + (payDlg.value.inv ? payDlg.value.inv.id + ':' + payDlg.value.inv.paid : '') : ''), (k) => { paySlipN.value = null; if (k) void loadPaySlipN(); });
const slipDlg = ref<{ bkId: string; invId: string | null; rows: SL.SlipRow[]; bkSlips: SL.SrvBkSlip[]; payments: SL.SrvPayment[]; bk: SrvBooking } | null>(null);
const slipVM = computed(() => (slipDlg.value ? SL.slipsVM(slipDlg.value.bk, slipDlg.value.rows) : null));
async function slipRead(bkId: string, invId: string | null): Promise<void> {
  const r = await SL.loadSlips(slio, bkId, invId);
  const m = slipDlg.value; if (!m || m.bkId !== bkId) return;
  slipDlg.value = { ...m, rows: r.rows, bkSlips: ((r.bk && r.bk.slips) || []) as SL.SrvBkSlip[], payments: r.payments, bk: (r.bk as unknown as SrvBooking) || m.bk };
}
/** legacy bookingV2PaySlipsOpen: the Pay window closes, the slip window opens on the booking */
async function openSlips(): Promise<void> {
  const m = payDlg.value, b = m ? bookingOf(m.bkId) : null; if (!m || !b) return;
  const invId = payInvId(m.bkId, m.inv);
  payDlg.value = null;
  slipDlg.value = { bkId: b.id, invId, rows: [], bkSlips: [], payments: [], bk: b };
  await slipRead(b.id, invId);
}
/** legacy pfmSlipsClose: back to the Pay window of that booking (its count read again) */
function closeSlips(): void {
  const m = slipDlg.value; slipDlg.value = null;
  if (m && bookingOf(m.bkId)) payDlg.value = { bkId: m.bkId };
}
async function slipAdd(files: File[]): Promise<void> {
  const m = slipDlg.value; if (!m) return;
  const res = await Promise.all(files.map((f) => SL.addSlip(pio, m.bkId, f)));
  if (res.some(Boolean)) await slipRead(m.bkId, m.invId);
}
async function slipDel(id: string): Promise<void> {
  const m = slipDlg.value; if (!m) return;
  const row = m.rows.find((x) => x.id === id); if (!row) return;
  if (await SL.removeSlip(pio, m.bkId, m.invId, row, m.bkSlips, m.payments)) await slipRead(m.bkId, m.invId);
}
const docDlg = ref<{ invId: string; mode: 'invoice' | 'receipt'; doc: ID.InvoiceDoc | null; rec: ID.ReceiptDoc | null; hasPay: boolean } | null>(null);
/** legacy acctOpenDoc(invId, 'invoice'): the invoice, its customer, the head and its lines' bookings, read from the server */
async function openDoc(): Promise<void> {
  const m = payDlg.value, v = payView.value; if (!m || !v || v.body.kind !== 'inv') return;
  const invId = v.body.invId;
  docDlg.value = { invId, mode: 'invoice', doc: null, rec: null, hasPay: false };
  try {
    const inv = await api.get<ID.SrvInvoiceFull>('/v1/invoices/' + encodeURIComponent(invId));
    if (!inv || !inv.id) throw new Error('Invoice ' + invId + ' not found');
    const [agent, head] = await Promise.all([
      inv.agent_id ? api.get<ID.DocAgent>('/v1/agents/' + encodeURIComponent(inv.agent_id)).catch(() => null) : Promise.resolve(null),
      api.get<{ value?: ID.InvHead }>('/v1/config/inv_cfg').catch(() => null),
    ]);
    const ids = [...new Set((inv.lines || []).filter((l) => l && !l.removed_at && l.booking_id).map((l) => String(l.booking_id)))];
    const bks: Record<string, ID.DocBk | null> = {};
    await Promise.all(ids.map(async (id) => { bks[id] = ID.docBk(bookingOf(id) || await api.get<SrvBooking>('/v1/bookings/' + encodeURIComponent(id)).catch(() => null)); }));
    const hd: ID.InvHead = (head && head.value) || { seller: {}, contact: {}, bank: {} };
    if (docDlg.value && docDlg.value.invId === invId) {
      docDlg.value = { ...docDlg.value, doc: ID.invoiceDoc(inv, agent, hd, bks), rec: ID.receiptDoc(inv, agent), hasPay: ID.livePays(inv).length > 0 };
    }
  } catch (e) { api.fail('Could not open the invoice', e); docDlg.value = null; }
}
/** legacy's check-in buttons: the van / pier check-in pages (nav, as legacy's onclick) */
function goCheckin(view: string): void { try { window.nav?.(document.querySelector('[data-view=' + view + ']')); } catch (e) { console.warn('[laVue] open check-in page failed', e); } }
/* + Lock seats (legacy bookingV2LockFromCalendar): the Seat Locks tab's own form, the day and (one programme on screen) its route filled in */
const LK = useLocks();
/** §vue7n · the Seat Lock card's ⚙ / a hold chip, a lock row's and a hold row's จัดการ: the Seat Locks tab's windows (LockWindows.vue) */
const LW = ref<InstanceType<typeof LockWindows> | null>(null);
/** §vue7n · a waiting row's ✓ อนุมัติ (legacy bookingV2ApproveBooking): the approvals tab's questions and command; the day is read again
    after the yes (wrote('booking') → onDataChange) */
async function onApprove(id: string): Promise<void> {
  const b = bookingOf(id); if (!b) return;
  await approveFlow(pendingCard(b as ApprovalBooking, (a) => st.names.agents[a]?.name || '', (r) => r));
}
const lockDlg = ref<{ form: LockForm } | null>(null);
const lockBusy = ref(false);
const pendAsk = ref<{ routeId: string; short: ShortDay[]; run: (m: PendMode) => void } | null>(null);
async function openLock(): Promise<void> {
  await LK.loadNames();
  const live = (vm.value?.trips || []).filter((t) => t.body.some((x) => x.kind === 'row') || t.pend.rows.length || t.band.locked > 0).map((t) => t.rid);
  lockDlg.value = { form: { ...newLockForm(), scope: 'day', routeId: ui.routeId || (live.length === 1 ? live[0] : ''), date: date.value } };
}
async function submitLock(mode: PendMode | null = null): Promise<void> {
  const m = lockDlg.value; if (!m || lockBusy.value || !LK.names) return;
  const c = createReq(m.form, LK.names, mode); if ('alert' in c) { window.alert(c.alert); return; }
  lockBusy.value = true;
  const out = await runLock('Seat lock not saved', [c.req], { onShort: true });
  lockBusy.value = false;
  if (out.ok) { lockDlg.value = null; reread(); const msg = autoAdjustedMsg(out.answer); if (msg) setTimeout(() => window.alert(msg), 0); }
  else if (out.short) pendAsk.value = { routeId: m.form.routeId, short: out.short, run: (md) => { void submitLock(md); } };
}
function pendGo(mode: PendMode | 'cancel'): void { const a = pendAsk.value; pendAsk.value = null; if (a && mode !== 'cancel') a.run(mode); }

/* ── §vue7f · the van editors (editWrites.ts, as ops/35 / ops/34 send them); after a yes the day is read again; a refusal keeps the dialog ── */
const canOps = (): boolean => { try { return typeof window.laCanEditArea !== 'function' || window.laCanEditArea('operations'); } catch { return true; } };
const routeNameOf = (rid: string): string => st.days[key.value]?.routes.find((r) => r.id === rid)?.name || rid;
const stopDlg = ref<StopForm | null>(null);
const stopBusy = ref(false);
const stopAreas = computed(() => areaGroups(st.names));
/** legacy vsOpen(date, rid, {vanId, vanGroup, zone}): a new stop on the group's van (the group by its server id here) */
function onStopNew(rid: string, sid: string): void { stopDlg.value = newStopForm(date.value, rid, routeNameOf(rid), sid); }
/** legacy vsEditOpen */
function onStopEdit(id: string): void {
  const s = (ans.value?.stops || []).find((x) => x.id === id);
  if (!s) { window.alert('Stop not found'); return; }
  stopDlg.value = editStopForm(s, routeNameOf(s.route_id), st.names);
}
async function saveStopDlg(): Promise<void> {
  const f = stopDlg.value; if (!f || stopBusy.value || !canOps()) return;
  stopBusy.value = true; const ok = await EW.saveStop(vio, f, st.names, (m) => window.alert(m)); stopBusy.value = false;
  if (ok && stopDlg.value === f) { stopDlg.value = null; reread(); }
}
async function removeStopDlg(): Promise<void> {
  const f = stopDlg.value; if (!f || !f.id || stopBusy.value || !canOps()) return;
  stopBusy.value = true; const ok = await EW.deleteStop(vio, f.id, f.label, f.place); stopBusy.value = false;
  if (ok && stopDlg.value === f) { stopDlg.value = null; reread(); }
}
/* the driver of the day (legacy vanJobsSetDriver, ops/35): typed key by key, the fields typed since the last send go 700 ms after the last key */
const drvDraft: Record<string, Record<string, string | null>> = {};
const drvTimer: Record<string, ReturnType<typeof setTimeout>> = {};
function onDrv(vid: string, field: 'driver' | 'phone' | 'plate', value: string): void {
  const k = DRIVER_FIELD[field]; if (!k || !vid || !canOps()) return;
  const d = date.value, dk = d + '::' + vid;
  (drvDraft[dk] = drvDraft[dk] || {})[k] = String(value).trim() || null;
  if (drvTimer[dk]) clearTimeout(drvTimer[dk]);
  drvTimer[dk] = setTimeout(() => {
    delete drvTimer[dk];
    const body = drvDraft[dk]; delete drvDraft[dk];
    void EW.putDriver(vio, d, vid, body).then((ok) => { if (!ok) rev.value++; });
  }, 700);
}
/* ✂ split a booking onto two vans (legacy bookingV2VanSplit → its dialog → bookingV2SplitApply, ops/34) */
const splitDlg = ref<SplitForm | null>(null);
const splitBusy = ref(false);
function onVsplit(row: RowVM): void {
  const b = bookingOf(row.bkId); if (!b) return;
  if (['cancelled', 'cancelled_weather', 'rejected'].includes(b.status)) { VW.refuse(vio, 'Split not done', 'This booking is ' + b.status); return; }
  const t = tripOf(b, date.value, row.rid) || tripOf(b, date.value);
  const p = splitPool(b, t);
  if (sumHeads(p.pool) < 2) { api.toast({ kind: 'error', title: 'แยกไม่ได้', sub: 'ส่วนนี้เหลือคนเดียว' }); return; }
  splitDlg.value = { bkId: b.id, tripId: t?.id || '', lead: b.lead_pax || b.external_id || b.id, pool: p.pool, again: p.again, mv: { ad: 0, chd: 0, inf: 0, foc: 0 } };
}
function splitSetK(k: SplitKey, v: string | number): void { if (splitDlg.value) splitDlg.value = splitSet(splitDlg.value, k, v); }
async function splitApply(): Promise<void> {
  const m = splitDlg.value; if (!m || splitBusy.value) return;
  splitBusy.value = true; const ok = await EW.vanSplit(vio, m); splitBusy.value = false;
  if (ok && splitDlg.value === m) { splitDlg.value = null; reread(); }
}

/* ── §vue7g · the last editors (upgWrites.ts, as ops/34 / ops/74 / ops/37 / ops/40 send them); after a yes the day is read again; a refusal keeps the dialog ── */
const uio = UW.pageIO();
/** legacy laGuardEdit('operations'): the "view only" toast and no dialog */
const guardOps = (): boolean => { try { return typeof window.laGuardEdit !== 'function' || window.laGuardEdit('operations'); } catch { return true; } };
const sumPax = (m: U.VanMember[]): number => m.reduce((n, x) => n + x.pax, 0);
/* the undo / blocked sheet (legacy bkUpgSheet): yes runs the undo; a 409 the undo answers opens the blocked sheet */
const sheet = ref<{ vm: U.SheetVM; yes: (() => Promise<void>) | null } | null>(null);
function sheetYes(): void { const s = sheet.value; sheet.value = null; if (s?.yes) void s.yes(); }
function sheetGo(rid: string): void { sheet.value = null; setRoute(rid); }
/* ⤴ Upgrade ทั้งคัน (legacy bookingV2VanUpgrade → bookingV2UpgVanModal → ConfirmView → Apply(true), ops/34) */
const vuDlg = ref<U.VanUpgForm | null>(null);
const vuBusy = ref(false);
async function onVupg(vg: VanGroupVM): Promise<void> {
  if (!guardOps()) return;
  const i = inp.value; if (!i) return;
  const f = U.vanUpgForm(i, { sid: vg.sid, g: vg.g, rid: vg.rid, zone: vg.zone, vid: vg.vid });
  if (typeof f === 'string') { window.alert(f); return; }
  vuDlg.value = f;
  const m = U.vanMembers(i, vg.rid, vg.sid)[0];
  const j = await api.get(U.targetsPath(m.bkId), { trip_id: m.tripId, date: date.value }).catch(() => null);
  if (vuDlg.value && vuDlg.value.sid === f.sid) vuDlg.value = { ...vuDlg.value, targets: U.targetsOf(j) };
}
function vuSet(k: 'to' | 'reason' | 'charge' | 'pick', v: string): void { if (vuDlg.value) vuDlg.value = { ...vuDlg.value, [k]: v }; }
function vuNext(): void { const f = vuDlg.value; if (!f) return; const why = U.vanUpgCheck(f); if (why) { window.alert(why); return; } vuDlg.value = { ...f, view: 'confirm' }; }
async function vuApply(): Promise<void> {
  const f = vuDlg.value; if (!f || vuBusy.value) return;
  vuBusy.value = true; const ok = await UW.vanUpgrade(uio, f); vuBusy.value = false;
  if (ok && vuDlg.value === f) { vuDlg.value = null; reread(); }
}
/* ↩ ยกเลิก Upgrade ทั้งคัน (ops/34 bookingV2VanUpgUndo): legacy's sheet, then POST …/upgrade/undo; its 409s open the blocked sheet */
function onVundo(vg: VanGroupVM): void {
  if (!guardOps()) return;
  const i = inp.value; if (!i) return;
  const m = U.vanMembers(i, vg.rid, vg.sid), u = U.vanUpgOf(m, vg.rid);
  if (!u) { window.alert('This van group did not come from a whole-van upgrade.'); return; }
  const pax = sumPax(m), d = date.value;
  sheet.value = {
    vm: U.sheetVM(i, { mode: 'ask', date: d, toRid: vg.rid, fromRid: u.from, who: '', whoSub: m.length + ' booking · ' + pax + ' pax', pax, title: tr('ย้ายทั้งคันกลับโปรแกรมเดิม?'),
      rows: U.vanUndoRows(i, m), tip: tr('ย้ายกลับแล้วเรือที่จัดไว้จะถูกล้าง ต้องจัดเรือใหม่ในโปรแกรมเดิม'), okLabel: tr('ยืนยันยกเลิกทั้งคัน') }),
    yes: async () => {
      const r = await UW.vanUndo(uio, vg.sid, pax);
      if (r === true) { reread(); return; }
      if (r && typeof r === 'object') {
        const n = r.blocked ? r.blocked.needed : pax, j = inp.value || i;
        sheet.value = { vm: U.sheetVM(j, { mode: 'blocked', date: d, toRid: vg.rid, fromRid: u.from, who: '', whoSub: m.length + ' booking · ' + n + ' pax', pax: n, short: r.blocked ? { free: r.blocked.free } : null }), yes: null };
      }
    },
  };
}
/* a row's pickup zone (legacy bookingV2ZonePickOpen → Sel → Confirm, ops/74) */
const zpDlg = ref<{ form: U.ZonePickForm; at: { left: number; top: number; bottom: number } } | null>(null);
const zpBusy = ref(false);
function onZone(row: RowVM, el: HTMLElement): void {
  const i = inp.value; if (!i || !canEdit) return;
  const f = U.zonePickForm(i, row.bkId); if (!f) return;
  const r = el.getBoundingClientRect();
  zpDlg.value = { form: f, at: { left: r.left, top: r.top, bottom: r.bottom } };
}
async function zpSet(k: 'sel' | 'zone' | 'q' | 'time' | 'follow', v: string | boolean): Promise<void> {
  const d = zpDlg.value; if (!d) return;
  const f = { ...d.form, [k]: v } as U.ZonePickForm;
  if (k === 'sel') { f.plan = null; f.time = true; f.follow = true; }
  zpDlg.value = { ...d, form: f };
  if (k === 'sel' && v && v !== f.cur) {
    const p = await UW.zonePlan(uio, f.bkId, String(v));
    const now = zpDlg.value;
    if (now && now.form.bkId === f.bkId && now.form.sel === v) zpDlg.value = { ...now, form: { ...now.form, plan: p } };
  }
}
async function zpOk(): Promise<void> {
  const d = zpDlg.value; if (!d || zpBusy.value) return;
  if (!canEdit) { window.alert('View only - you cannot edit bookings.'); return; }
  const b = bookingOf(d.form.bkId); if (!b) return;
  zpBusy.value = true; const r = await UW.zoneSave(uio, b, d.form); zpBusy.value = false;
  if (r === 'same') { zpDlg.value = null; return; }
  if (r === true && zpDlg.value === d) { zpDlg.value = null; reread(); }
}
/* ⇆ the boat split (legacy bookingV2BoatSplit → its dialog → bookingV2BoatSplitApply, ops/37) */
const bsDlg = ref<U.BsForm | null>(null);
const bsBusy = ref(false);
function openSplit(bkId: string, rid: string): void {
  const i = inp.value; if (!i) return;
  const f = U.bsOpen(i, bkId, rid);
  if (typeof f === 'string') { if (f) window.alert(f); return; }
  bsDlg.value = f;
}
function onBsplit(row: RowVM): void { openSplit(row.bkId, row.rid); }
function pickSplit(): void { const p = pick.value; pick.value = null; if (p) openSplit(p.bkId, p.rid); }
function bsSetK(i: number, k: U.BsKey, v: string): void { if (bsDlg.value) bsDlg.value = U.bsSet(bsDlg.value, i, k, v); }
function bsBoat(i: number, id: string): void { if (bsDlg.value) bsDlg.value = U.bsSetBoat(bsDlg.value, i, id); }
async function bsAuto(): Promise<void> { const f = bsDlg.value; if (!f) return; const n = await UW.boatSplitFill(uio, f); if (bsDlg.value === f) bsDlg.value = n; }
async function bsApply(): Promise<void> {
  const f = bsDlg.value; if (!f || bsBusy.value) return;
  bsBusy.value = true; const ok = await UW.boatSplitSave(io, uio, f, ctxOf(f.bkId), (m) => window.alert(m)); bsBusy.value = false;
  if (ok && bsDlg.value === f) { bsDlg.value = null; reread(); }
}
/* ⤴ a row's route Upgrade (legacy bookingV2BoatUpgrade → bookingV2UpgModal → bookingV2UpgApply(true), ops/40) · an upgraded row: its undo */
const upDlg = ref<U.UpgForm | null>(null);
const upBusy = ref(false);
async function openUpgrade(bkId: string, rid: string): Promise<void> {
  if (!guardOps()) return;
  const i = inp.value; if (!i) return;
  const b = bookingOf(bkId); if (!b) return;
  const d = date.value, t = U.seatTrip(b, d, rid) || U.seatTrip(b, d);
  if (!t) { window.alert('No seat trip on ' + d + ' for this booking.'); return; }
  const u = U.upgOf(t);
  if (u) { routeUndoAsk(b, t, u); return; }
  const f = U.upgForm(i, b.id, t.route_id); if (!f) return;
  upDlg.value = f;
  const j = await api.get(U.targetsPath(b.id), { trip_id: t.id, date: d }).catch(() => null);
  if (upDlg.value && upDlg.value.bkId === f.bkId) upDlg.value = { ...upDlg.value, targets: U.targetsOf(j) };
}
function onUpgrade(row: RowVM): void { void openUpgrade(row.bkId, row.rid); }
function pickUpgrade(): void { const p = pick.value; pick.value = null; if (p) void openUpgrade(p.bkId, p.rid); }
function upPick(k: 'to' | 'kind' | 'boat' | 'chg', v: string | boolean): void {
  const i = inp.value; if (!upDlg.value || !i) return;
  upDlg.value = U.upgPick(i, upDlg.value, k, v);
  if (k === 'chg' && v) void nextTick(() => document.getElementById('bkvue-upg-charge')?.focus());
}
function upChip(txt: string): void { if (upDlg.value) upDlg.value = U.upgChip(upDlg.value, txt); }
function upSet(k: 'reason' | 'charge' | 'showOther', v: string | boolean): void { if (upDlg.value) upDlg.value = { ...upDlg.value, [k]: v }; }
async function upApply(): Promise<void> {
  const f = upDlg.value; if (!f || upBusy.value) return;
  const why = U.upgCheck(f); if (why) { window.alert(why); return; }
  const b = bookingOf(f.bkId); if (!b) return;
  upBusy.value = true; const ok = await UW.routeUpgrade(b, f); upBusy.value = false;
  if (ok && upDlg.value === f) { upDlg.value = null; reread(); }
}
/** ops/40 bookingV2UpgUndo: legacy's sheet, then POST …/upgrade/undo with If-Match; its 409s open the blocked sheet */
function routeUndoAsk(b: SrvBooking, t: SrvTrip, u: NonNullable<ReturnType<typeof U.upgOf>>): void {
  const i = inp.value; if (!i) return;
  const pax = paxAll(t.pax), who = String(b.lead_pax || b.voucher_ref || b.id), vc = String(b.voucher_ref || ''), d = date.value, from = String(u.from_route_id);
  sheet.value = {
    vm: U.sheetVM(i, { mode: 'ask', date: d, toRid: t.route_id, fromRid: from, who, whoSub: (vc ? vc + ' · ' : '') + pax + ' pax', pax, title: tr('ย้ายลูกค้ากลับโปรแกรมเดิม?'),
      rows: U.routeUndoRows(b, u), tip: tr('ย้ายกลับแล้วเรือที่จัดไว้จะถูกล้าง ต้องจัดเรือใหม่ในโปรแกรมเดิม'), okLabel: tr('ยืนยันยกเลิก Upgrade') }),
    yes: async () => {
      const r = await UW.routeUndo(uio, b, t.id, pax);
      if (r === true) { reread(); return; }
      if (r && typeof r === 'object') {
        const n = r.blocked ? r.blocked.needed : pax, j = inp.value || i;
        sheet.value = { vm: U.sheetVM(j, { mode: 'blocked', date: d, toRid: t.route_id, fromRid: from, who, whoSub: (vc ? vc + ' · ' : '') + n + ' pax', pax: n, short: r.blocked ? { free: r.blocked.free } : null }), yes: null };
      }
    },
  };
}

/* ── §vue7h · the add-on cell's windows (sales.ts, as ops/36 / ops/40 send them); after a yes the window shows the server's answer and
   the day is read again; a refusal keeps the form as typed ── */
const sio = S.pageIO();
const sellers = ref<string[]>([]);
let sellersRead = false;
/** legacy sbSalesActive (the sellers' datalist): GET /v1/sales, the active ones */
async function loadSellers(): Promise<void> {
  if (sellersRead) return; sellersRead = true;
  try {
    const j = await api.get<{ sales?: { name?: string; active?: boolean }[] }>('/v1/sales');
    sellers.value = ((j && j.sales) || []).filter((x) => x && x.active !== false && x.name).map((x) => String(x.name));
  } catch { sellersRead = false; }
}
const upload = (f: File): Promise<S.Slip | null> => S.uploadSlip(sio, f);
const codeOf = (b: SrvBooking): string => String(b.code || b.external_id || b.id);
/* "Extra วันเดินทาง" (legacy bookingV2ExtraAdd → bookingV2ExtraRender) */
const exDlg = ref<{ bkId: string; list: S.SaleRow[] | null; form: S.ExtraForm; pay: S.PayState } | null>(null);
const exBusy = ref(false);
async function openExtra(bkId: string): Promise<void> {
  const b = bookingOf(bkId); if (!b) return;
  void loadSellers();
  exDlg.value = { bkId, list: null, form: S.newExtraForm(), pay: S.payReset(null, true) };
  const L = await S.loadSales(sio, b.id);
  if (exDlg.value && exDlg.value.bkId === bkId) exDlg.value = { ...exDlg.value, list: L || [] };
}
const exSet = (k: 'form' | 'pay', v: S.ExtraForm | S.PayState): void => { if (exDlg.value) exDlg.value = { ...exDlg.value, [k]: v }; };
function exSlip(sl: S.Slip): void { const m = exDlg.value; if (m) exDlg.value = { ...m, pay: { ...m.pay, slips: [...m.pay.slips, sl] } }; }
function exRmSlip(i: number): void { const m = exDlg.value; if (m) exDlg.value = { ...m, pay: { ...m.pay, slips: m.pay.slips.filter((_, j) => j !== i) } }; }
function exEdit(s: S.SaleRow): void { if (exDlg.value) exDlg.value = { ...exDlg.value, form: S.editExtraForm(s), pay: S.salePay(s) }; }
function exCancel(): void { if (exDlg.value) exDlg.value = { ...exDlg.value, form: S.newExtraForm(), pay: S.payReset(null, true) }; }
const upsert = (L: S.SaleRow[] | null, s: S.SaleRow): S.SaleRow[] => { const o = (L || []).slice(); const i = o.findIndex((x) => x.id === s.id); if (i < 0) o.push(s); else o[i] = s; return o; };
async function exSave(): Promise<void> {
  const m = exDlg.value; if (!m || exBusy.value) return;
  const b = bookingOf(m.bkId); if (!b) return;
  const r = S.extraSaveBody(m.form, m.pay, S.extraDay((b.trips || []).map((t) => t.service_date), date.value));
  if ('alert' in r) { window.alert(r.alert); return; }
  if (r.ask && !window.confirm(r.ask)) return;
  exBusy.value = true; const sale = await S.saveSale(sio, b, m.form.editId, r.body); exBusy.value = false;
  if (sale && exDlg.value === m) { exDlg.value = { ...m, list: sale.id ? upsert(m.list, sale) : m.list, form: S.newExtraForm(), pay: S.payReset(null, true) }; reread(); }
}
async function exDel(s: S.SaleRow): Promise<void> {
  const m = exDlg.value; if (!m || exBusy.value) return;
  const b = bookingOf(m.bkId); if (!b) return;
  exBusy.value = true; const ok = await S.deleteSale(sio, b, s.id); exBusy.value = false;
  if (ok && exDlg.value === m) {
    const ed = m.form.editId === s.id;
    exDlg.value = { ...m, list: (m.list || []).filter((x) => x.id !== s.id), form: ed ? S.newExtraForm() : m.form, pay: ed ? S.payReset(null, true) : m.pay }; reread();
  }
}
async function exCollect(s: S.SaleRow): Promise<void> {
  const m = exDlg.value; if (!m || exBusy.value) return;
  const b = bookingOf(m.bkId); if (!b) return;
  exBusy.value = true; const sale = await S.collectSale(sio, b, s); exBusy.value = false;
  if (sale && exDlg.value === m) { exDlg.value = { ...m, list: upsert(m.list, sale) }; reread(); }
}
/* "⬆ อัพเกรดหน้างาน" (legacy bookingV2UpgradeOpen → bookingV2UpgradeRender) · the list is the booking's upgrades as the server last answered */
const usDlg = ref<{ bkId: string; bk: SrvBooking | null; form: S.UpForm; pay: S.PayState } | null>(null);
const usBusy = ref(false);
const usBk = computed(() => (usDlg.value ? usDlg.value.bk || bookingOf(usDlg.value.bkId) : null));
const usList = computed(() => ((usBk.value?.upgrades || []) as S.UpRow[]).filter((u) => u && u.id));
function openUpSale(bkId: string): void {
  if (!bookingOf(bkId)) return;
  void loadSellers();
  usDlg.value = { bkId, bk: null, form: S.newUpForm(), pay: S.payReset(null, false) };
}
const usSet = (k: 'form' | 'pay', v: S.UpForm | S.PayState): void => { if (usDlg.value) usDlg.value = { ...usDlg.value, [k]: v }; };
function usSlip(sl: S.Slip): void { const m = usDlg.value; if (m) usDlg.value = { ...m, pay: { ...m.pay, slips: [...m.pay.slips, sl] } }; }
function usRmSlip(i: number): void { const m = usDlg.value; if (m) usDlg.value = { ...m, pay: { ...m.pay, slips: m.pay.slips.filter((_, j) => j !== i) } }; }
function usEdit(u: S.UpRow): void { if (usDlg.value) usDlg.value = { ...usDlg.value, form: S.editUpForm(u), pay: S.upPay(u) }; }
function usCancel(): void { if (usDlg.value) usDlg.value = { ...usDlg.value, form: S.newUpForm(), pay: S.payReset(null, false) }; }
const answered = (j: unknown): SrvBooking | null => (j && typeof j === 'object' && (j as SrvBooking).id ? j as SrvBooking : null);
async function usSave(): Promise<void> {
  const m = usDlg.value, b = usBk.value; if (!m || !b || usBusy.value) return;
  const prev = m.form.editId ? usList.value.find((u) => u.id === m.form.editId) || null : null;
  const r = S.upSaveItem(m.form, m.pay, prev, 'up_' + Date.now());
  if ('alert' in r) { window.alert(r.alert); return; }
  usBusy.value = true; const j = await S.saveUp(sio, b, r.item, prev); usBusy.value = false;
  if (j !== null && usDlg.value === m) { usDlg.value = { ...m, bk: answered(j) || m.bk, form: S.newUpForm(), pay: S.payReset(null, false) }; if (j !== 'same') reread(); }
}
async function usDel(u: S.UpRow): Promise<void> {
  const m = usDlg.value, b = usBk.value; if (!m || !b || !u.id || usBusy.value) return;
  usBusy.value = true; const j = await S.deleteUp(sio, b, u.id); usBusy.value = false;
  if (j !== null && usDlg.value === m) {
    const ed = m.form.editId === u.id;
    usDlg.value = { ...m, bk: answered(j) || (b ? { ...b, upgrades: (b.upgrades || []).filter((x) => x.id !== u.id) } : m.bk), form: ed ? S.newUpForm() : m.form, pay: ed ? S.payReset(null, false) : m.pay };
    reread();
  }
}
// the day read again replaces the booking: the window then shows that copy
watch(() => usDlg.value && bookingOf(usDlg.value.bkId), (nb) => { const m = usDlg.value; if (m && m.bk && nb && nb !== m.bk && (nb.version ?? 0) >= (m.bk.version ?? 0)) usDlg.value = { ...m, bk: null }; });

/* ── §vue7h · an agent's colour from the Agency cell (legacy bookingV2AgentColorEdit → ops/16 setColour) ── */
const acio = AC.pageIO();
const agPop = ref<{ agentId: string; name: string; shown: string; at: { left: number; top: number; bottom: number } } | null>(null);
const agUsed = computed(() => AC.usedColours(st.names.agents));
async function agSave(agentId: string, c: string | null): Promise<void> {
  if (await AC.setColour(acio, agentId, c)) { agPop.value = null; await st.loadNames(true); reread(); }
}
function onAgColor(row: RowVM, ev: MouseEvent): void {
  const b = bookingOf(row.bkId); const id = b?.agent_id; if (!id || !st.names.agents[id]) return;
  if (ev.altKey) { void agSave(id, null); return; }
  const r = (ev.currentTarget as HTMLElement).getBoundingClientRect();
  agPop.value = { agentId: id, name: st.names.agents[id]!.name, shown: row.agent?.color || '#8b909c', at: { left: r.left, top: r.top, bottom: r.bottom } };
}

/** §vue7m · an agent chip in the other-programmes section: the same colour popover (legacy bookingV2AgentColorEdit) */
function onOtherAg(row: OtherRow, ev: MouseEvent): void {
  const id = row.agentId; if (!id || !st.names.agents[id]) return;
  if (ev.altKey) { void agSave(id, null); return; }
  const r = (ev.currentTarget as HTMLElement).getBoundingClientRect();
  agPop.value = { agentId: id, name: st.names.agents[id]!.name, shown: row.agent?.color || '#8b909c', at: { left: r.left, top: r.top, bottom: r.bottom } };
}

let timer: ReturnType<typeof setTimeout> | null = null;
let stop: (() => void) | null = null;
onMounted(() => {
  if (!ui.date) ui.date = today;
  view.value = BC.readView(); BC.applyBody(view.value); if (!ccss.value) ccss.value = compactCss();
  load();
  // a save of this day (own or another desk's) reads the day again, once per burst
  stop = onDataChange((c) => {
    if (c.days && !c.days.includes(date.value)) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => { reread(); }, 400);
  });
});
/* Sticky mode bar (staff ask, 2026-12-03; not in legacy): while Van / Boat / Re-confirm is on and the mode cards have scrolled
   above the top bar, a slim bar pinned under the top bar keeps the three counts (and, in Van mode, the ticked rows' group bar) in
   sight. It reads the same counts and calls the same toggles; it adds nothing to the server. */
const pairEl = ref<HTMLElement | null>(null);
const stuck = ref(false);
const mainEl = ref<HTMLElement | null>(null);
/** where the bar sits: under the top bar, as wide as the By trip table (fixed, because .bkv2-bodycard clips a sticky one) */
const stickBox = ref({ top: 52, left: 0, width: 0 });
let stuckRaf = 0;
function topbarPx(): number { const v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--topbar')); return Number.isFinite(v) ? v : 52; }
function checkStuck(): void {
  stuckRaf = 0; const el = pairEl.value, top = topbarPx();
  stuck.value = !!el && el.getBoundingClientRect().bottom < top;
  const m = mainEl.value?.getBoundingClientRect();
  if (stuck.value && m) stickBox.value = { top, left: Math.round(m.left), width: Math.round(m.width) };
}
function onScrollStuck(): void { if (!stuckRaf) stuckRaf = requestAnimationFrame(checkStuck); }
const stickModes = computed(() => {
  const m = vm.value?.notice.modes; if (!m) return [];
  const n = (x: number) => (x > 0 ? String(x) : '✓');
  const L = [{ k: 'van', t: 'Van', n: n(m.van), on: vanMode.value, c: '#0F6E56', go: toggleVan }];
  if (!land.value) L.push({ k: 'boat', t: 'Boat', n: n(m.boat), on: boatMode.value, c: '#185FA5', go: toggleBoat });
  L.push({ k: 'rc', t: 'Re-confirm', n: n(m.rc), on: rcMode.value, c: '#7A4A00', go: toggleRc });
  return L;
});
const anyMode = computed(() => vanMode.value || boatMode.value || rcMode.value);
const showStick = computed(() => anyMode.value && stuck.value && !!vm.value && !sh.value);
onMounted(() => { window.addEventListener('scroll', onScrollStuck, { passive: true }); window.addEventListener('resize', onScrollStuck, { passive: true }); });
watch(anyMode, () => { void nextTick(checkStuck); });
onBeforeUnmount(() => { if (timer) clearTimeout(timer); if (stop) stop(); window.removeEventListener('scroll', onScrollStuck); window.removeEventListener('resize', onScrollStuck); if (stuckRaf) cancelAnimationFrame(stuckRaf); });
watch(date, () => { pick.value = null; sel.value = {}; vsel.value = {}; load(); });

const pierBtns = [['all', 'All'], ['panwa', 'Panwa'], ['tublamu', 'Tub Lamu'], ['ranong', 'Ranong']] as const;
const pierScoped = computed(() => { try { return !!window.laMyPier?.(); } catch { return false; } });
const filtered = computed(() => pier.value !== 'all' || !!family.value || !!ui.routeId);
const band = computed(() => vm.value?.bandColor || '');
const ntGrid = 'display:grid;grid-template-columns:minmax(0,1fr) repeat(var(--nc),58px);gap:4px;align-items:center;';
const tgBtn = 'border:0;background:transparent;font:inherit;font-size:11.5px;font-weight:700;color:#5B6275;padding:3px 11px;border-radius:12px;cursor:pointer;letter-spacing:0;';
/** legacy's view switch (§btCompact toggle): its buttons and titles word for word */
const VIEWS = [['classic', 'Classic', 'แบบเดิม'], ['compact', 'Compact', 'แบบกระชับ · เห็นทุกคอลัมน์'], ['layer', 'Layer', 'แบบกระชับ จัดเป็นการ์ดซ้อน: ทริป → พื้นที่รับ (Phuket / Khaolak / Own) → กรุ๊ปรถ → ใบ']] as const;
/** §vue7k · Compact's Boats running table: the held seats of a trip (the same figure the programme row shows) */
const lockedOf = computed<Record<string, number>>(() => {
  const m: Record<string, number> = {};
  (vm.value?.prog.families || []).forEach((f) => f.variants.forEach((v) => { if (v.rid) m[v.rid] = +(v.locked || 0); }));
  return m;
});
/** §vue7k · legacy selCard: the picked trip's seat bar and a bar per boat (from its "pax/cap" line) */
function ldBar(txt: string, col: string): ReturnType<typeof BC.mkBar> { const m = txt.match(/(\d+)\s*\/\s*(\d+)/); return m ? BC.mkBar(+m[1], 0, +m[2], col) : []; }
const ldText = (b: { ovnTo?: string | null; pax: number; cap: number; over: boolean; overBy?: number }): string => (b.ovnTo ? 'ค้างเกาะ · กลับ ' + b.ovnTo : (b.pax + (b.cap ? '/' + b.cap : '') + (b.over ? ' +' + b.overBy : '')));
/** §vue7k · legacy vanBars: a van card's "x/y pax" as a thin line */
function vanPct(c: { badge: string; name: string; plate: string; text: string; paxTxt: string; area: string }): number | null {
  const m = (c.badge + c.name + (c.plate ? ' ' + c.plate : '') + c.text + c.paxTxt + c.area).match(/(\d+)\s*\/\s*(\d+)\s*pax/);
  return m && +m[2] > 0 ? Math.min(100, +m[1] * 100 / +m[2]) : null;
}
</script>

<template>
  <div class="bkvue-bytrip" :class="{ btc: compact, btl: view === 'layer' }" :data-btview="view">
    <component :is="'style'" id="bkvue-t2-style">{{ css }}</component>
    <component :is="'style'" v-if="ccss" id="bkvue-btc-style">{{ ccss }}</component>
    <component :is="'style'" v-if="sh" id="bkvue-sales-css">{{ shCss }}</component>
    <div v-if="!ans && error" style="padding:16px;font-size:12px;color:#A32D2D">Could not read {{ date }}: {{ error }} <button type="button" class="bkv2-todaylink" @click="load">Retry</button></div>
    <div v-else-if="!vm" style="padding:16px;font-size:12px;color:var(--ink-soft,#888)">กำลังโหลดข้อมูลวันนี้…</div>
    <div v-else class="t2-shell" :style="band ? { '--btband': band + '22', '--btbandb': band + '55' } : {}">
      <div ref="mainEl" class="t2-main">
        <div class="bt-pkh">
          <div class="bt-hdtop">
            <button class="bt-arw" title="Previous day" @click="go(shiftDay(date, -1))">&lsaquo;</button>
            <span class="bt-dnum">{{ vm.parts.dnum }}</span>
            <span class="bt-dgrp"><span class="bt-dwk">{{ vm.parts.weekday }}</span>
              <label class="bt-dmo">{{ vm.parts.monthYear }}
                <input type="date" :value="date" @click.stop="(e) => { try { (e.target as HTMLInputElement).showPicker(); } catch { /* none */ } }" @change="(e) => go((e.target as HTMLInputElement).value)"></label></span>
            <span v-if="vm.isToday" class="bt-today">TODAY</span>
            <button v-else class="bt-today gh" @click="go(today)">Go to today</button>
            <button class="bt-arw" title="Next day" @click="go(shiftDay(date, 1))">&rsaquo;</button>
            <span v-if="loading" class="bt-dayload" style="display:inline-flex;align-items:center;gap:6px;font-size:11.5px;font-weight:600;color:#1683C7;background:#E6F1FB;border-radius:10px;padding:3px 10px">กำลังโหลดข้อมูลวันนี้…</span>
            <span class="bt-brand">{{ vm.brand }}</span>
            <!-- §vue7m · the page: boat trips, or Transfer / City Tour (legacy's second sidebar item "Booking – Transfer / City Tour") -->
            <span class="bkvue-pgtg" style="display:inline-flex;gap:2px;background:#fff;border:1px solid #E1E5EC;border-radius:14px;padding:2px">
              <button type="button" data-page="marine" :style="tgBtn + (!land ? 'background:#16265C;color:#fff' : '')" @click="setLand(false)">{{ tr('เรือ') }}</button>
              <button type="button" data-page="land" :style="tgBtn + (land ? 'background:#16265C;color:#fff' : '')" @click="setLand(true)">Transfer / City Tour</button></span>
            <!-- legacy's view switch (08-app.js §btCompact toggle, its rules inline) · §vue7k: Classic / Compact / Layer are all Vue's -->
            <span class="btc-tg" :data-v="view" style="margin-left:auto;display:inline-flex;align-items:center;gap:6px;font-size:10.5px;font-weight:700;color:#8A8F9C;letter-spacing:.04em">มุมมอง<span class="sg" style="display:inline-flex;gap:2px;background:#fff;border:1px solid #E1E5EC;border-radius:14px;padding:2px">
              <button v-for="v in VIEWS" :key="v[0]" type="button" :data-v="v[0]" :class="{ on: v[0] === view }" :title="v[2]" :style="tgBtn + (v[0] === view ? 'background:#16265C;color:#fff' : '')" @click.stop="setView(v[0])">{{ v[1] }}</button></span></span>
          </div>
          <div class="bt-hgrid" :class="{ 'bt-hgrid-noboat': land }">
            <!-- Programmes (legacy _btProg) -->
            <div><div class="bt-c bt-prog"><div class="bt-ct"><span class="big">Programmes</span>
              <span class="bt-cnt">{{ vm.prog.count }} route{{ vm.prog.count === 1 ? '' : 's' }}</span>
              <span class="bt-seg"><template v-if="!pierScoped"><button v-for="p in pierBtns" :key="p[0]" class="bt-seg-b" :class="{ on: pier === p[0] }" @click="setPier(p[0])">{{ p[1] }}</button></template></span>
              <button v-if="filtered" class="bt-clear" @click="clearFilters">Clear</button>
              <span class="sp"></span>
              <span class="bt-daytot"><b>{{ vm.prog.bookings }}</b> booking &middot; <b>{{ vm.prog.pax }}</b> pax<i>{{ vm.prog.bd.ad }}A&middot;{{ vm.prog.bd.chd }}C&middot;{{ vm.prog.bd.inf }}I&middot;{{ vm.prog.bd.foc }}F</i></span></div>
              <div class="bt-pgbody">
                <template v-for="f in vm.prog.families" :key="f.id">
                  <div class="bt-pgf" :class="{ on: f.on }" :style="{ '--e': f.color, '--ink': f.color, background: f.color + '1A' }" :title="'Filter ' + f.name" @click="setFamily(f.on ? '' : f.id)">
                    <span class="ar">&#9662;</span><span class="dot"></span>
                    <span class="nm">{{ f.name }}</span><span class="n">{{ f.pax }}</span><span v-if="sh" class="bt-smine" :class="{ z: !sh.fam[f.id] }" :title="tr('ลูกค้าของฉันในโปรแกรมนี้')">{{ tr('ฉัน') }} {{ sh.fam[f.id] || 0 }}</span>
                    <span v-if="f.bd && bdParts(f.bd).length" class="bt-bd f" :title="`AD ${f.bd.ad} · CHD ${f.bd.chd} · INF ${f.bd.inf} · FOC ${f.bd.foc}`"><span v-for="p in bdParts(f.bd)" :key="p.k" :class="p.k"><b>{{ p.n }}</b>{{ p.l }}</span></span>
                    <span v-if="f.sum" class="bt-fsum"><span v-if="f.sum.locked" class="lk"><template v-if="compact"><LockIcon />{{ f.sum.locked }}</template><template v-else>&#128274; {{ f.sum.locked }}</template></span><span class="tt">{{ tr('รวม') }} <b>{{ f.sum.tot }}</b>{{ f.sum.capN ? '/' + f.sum.cap : '' }}</span><span v-if="f.sum.capN" class="bt-free" :class="f.sum.cls">{{ f.sum.free <= 0 ? (compact ? 'เต็ม' : 'full') : (compact ? 'ว่าง ' + f.sum.free : f.sum.free + ' free') }}</span></span>
                    <span class="sp"><span class="bt-tag run">{{ f.nRun }} running</span><span v-if="f.nOff > 0" class="bt-tag no">{{ f.nOff }} not running</span></span>
                  </div>
                  <template v-for="v in f.variants" :key="v.rid">
                    <div v-if="v.kind === 'cxl'" class="bt-pgv off" :title="tr('ทริปนี้ถูกยกเลิก · ไม่นับคนเข้ายอด · เปิดแท็บ Cancellations')" @click="tab('cancel')"><span class="vn">{{ v.name }}</span><span>{{ v.dep }}{{ v.pier ? ' · ' + v.pier : '' }}</span><span class="sp"><span v-if="v.cxlPax" class="bt-seat" style="color:#A32D2D"><b>{{ v.cxlPax }}</b> pax</span><span class="bt-free none" style="background:#FBE4E0;color:#A32D2D">{{ v.cxlLabel }}</span></span></div>
                    <div v-else-if="v.kind === 'off'" class="bt-pgv off"><span class="vn">{{ v.name }}</span><span>{{ v.dep }}{{ v.pier ? ' · ' + v.pier : '' }} · not running</span><span class="sp"><span class="bt-free none">&mdash;</span></span></div>
                    <!-- §vue7k · Compact (legacy progBars): the same row as columns · name · time · short pier · held · booked/cap · AD/CHD… · CXL / free -->
                    <div v-else-if="compact" class="bt-pgv btc-pr" :class="{ on: v.on }" :title="v.title" @click="setRoute(v.on ? '' : v.rid)">
                      <span class="vn" :title="v.name">{{ v.name }}</span><span class="tm" :title="BC.progTime(v.dep, v.pier).full"><b>{{ BC.progTime(v.dep, v.pier).b }}</b>{{ BC.progTime(v.dep, v.pier).rest }}</span>
                      <span class="lk"><template v-if="(v.locked || 0) > 0"><LockIcon />{{ v.locked }}</template></span>
                      <span class="st"><b style="color:#0F1B3D">{{ v.booked }}</b><span v-if="!v.noCap && v.cap" style="color:#8A8F9C">/{{ v.cap }}</span></span>
                      <span class="btc-pbd"><span v-if="bdParts(v.bd).length" class="bt-bd v"><span v-for="p in bdParts(v.bd)" :key="p.k" :class="p.k"><b>{{ p.n }}</b>{{ p.l }}</span></span></span>
                      <span class="fr"><template v-if="v.noCap"><span v-if="(v.lost || 0) > 0" class="bt-cxl">CXL {{ v.lost }}</span><span class="bt-free none">{{ tr('ไม่จำกัด') }}</span></template>
                        <template v-else><span v-if="(v.lost || 0) > 0" class="bt-cxl" :title="`${tr('จอง')} ${v.lostBooked} · ${tr('ไม่มา/ยกเลิกหน้างาน')} ${v.lost}`">CXL {{ v.lost }}</span><span class="bt-free" :class="v.freeCls">{{ (v.free || 0) <= 0 ? 'เต็ม' : 'ว่าง ' + v.free }}</span></template></span>
                    </div>
                    <div v-else class="bt-pgv" :class="{ on: v.on }" :title="v.title" @click="setRoute(v.on ? '' : v.rid)">
                      <span class="vn">{{ v.name }}</span><span>{{ v.dep }}{{ v.pier ? ' · ' + v.pier : '' }}</span>
                      <span v-if="bdParts(v.bd).length" class="bt-bd v"><span v-for="p in bdParts(v.bd)" :key="p.k" :class="p.k"><b>{{ p.n }}</b>{{ p.l }}</span></span>
                      <span class="sp"><span v-if="(v.holds || 0) > 0" class="bt-lk bt-bhold" style="background:#F3EBFA;color:#53207A;border-color:#DCC7EE" :title="tr('เรือที่กันไว้ทั้งลำให้เอเยนต์ · ไม่อยู่ในพูลขายที่นั่งแล้ว')">&#9973; {{ v.holds }}</span><span v-if="(v.locked || 0) > 0" class="bt-lk">&#128274; {{ v.locked }}</span>
                        <template v-if="v.noCap"><span class="bt-seat"><b>{{ v.booked }}</b> booked</span><span v-if="(v.lost || 0) > 0" class="bt-cxl">CXL {{ v.lost }}</span><span class="bt-free none">{{ tr('ไม่จำกัด') }}</span></template>
                        <template v-else><span class="bt-seat"><b>{{ v.booked }}</b>/{{ v.cap }}</span><span v-if="(v.lost || 0) > 0" class="bt-cxl" :title="`${tr('จอง')} ${v.lostBooked} · ${tr('ไม่มา/ยกเลิกหน้างาน')} ${v.lost}`">CXL {{ v.lost }}</span><span class="bt-free" :class="v.freeCls">{{ (v.free || 0) <= 0 ? 'full' : v.free + ' free' }}</span></template>
                      </span>
                    </div>
                  </template>
                </template>
                <div v-if="!vm.prog.families.length" class="bt-none">No programme on this day</div>
              </div></div></div>
            <!-- Boats running (legacy _btBoatCard) -->
            <div>
              <!-- §vue7m · a sales login: "Agent ของฉัน · วันนี้" in place of Boats running (legacy bookingV2SalesHead ag) -->
              <div v-if="sh" class="bt-c bt-boat bt-sag" style="--c:#B9B3AA"><div class="bt-ct">{{ tr('Agent ของฉัน · วันนี้') }}<span class="sp"></span><span class="bt-cnt">{{ sh.ag.rows.length }} agent &middot; {{ sh.ag.n }} booking &middot; {{ sh.ag.pax }} pax</span></div>
                <div class="bt-sagl"><div class="h"><span>Agent</span><span>booking</span><span>pax</span><span>{{ tr('สถานะ') }}</span></div>
                  <div v-for="a in sh.ag.rows" :key="a.id" class="t" :class="{ on: a.on }" :data-sag="a.id" :title="a.tip + ' · ' + tr('แตะ = ดูเฉพาะ Agent นี้')" @click="setSalesF(a.id)">
                    <span class="nm"><i :style="{ background: a.col }"></i><b>{{ a.nm }}</b><span class="fd"><u v-for="fc in a.fams" :key="fc" :style="{ background: fc }"></u></span></span>
                    <span class="n">{{ a.n }}</span><span class="n"><b>{{ a.pax }}</b></span>
                    <span class="st"><em v-if="a.np" class="low">{{ tr('รออนุมัติ') }} {{ a.np }}</em><em v-if="a.nd" class="full">{{ tr('ค้างจ่าย') }} {{ a.nd }}</em><em v-if="!a.np && !a.nd" class="ok">{{ tr('จ่ายครบ') }}</em></span></div>
                  <div v-if="!sh.ag.rows.length" class="bt-none">{{ tr('วันนี้ยังไม่มีลูกค้าของ Agent ฉัน') }}</div>
                  <div v-if="sh.ag.oth" class="t oth" :title="tr('Agent ของเซลล์ท่านอื่น · ไม่แสดงชื่อ')"><span class="nm"><i></i><b>{{ tr('Agent อื่น') }}</b></span><span class="n">{{ sh.ag.oth.n }}</span><span class="n">{{ sh.ag.oth.pax }}</span><span class="st"></span></div></div>
                <div class="bt-tgfoot"><a v-if="sh.ag.picked" @click="setSalesF('')">{{ tr('ดูทุกใบ') }} &times;</a><template v-else>{{ tr('แตะ Agent เพื่อดูเฉพาะลูกค้าของ Agent นั้นในตาราง') }}</template></div></div>
              <div v-else-if="vm.boats.sel" class="bt-c bt-boat" :style="{ '--c': vm.boats.sel.color }">
                <div class="bt-ct">Boats running<span class="sp"></span><span class="bt-cnt">{{ vm.boats.sel.boats.length }} boat{{ vm.boats.sel.boats.length === 1 ? '' : 's' }}</span>
                  <span v-if="vm.boats.sel.nOver" class="bt-cnt over">&#9888; {{ vm.boats.sel.nOver }} over</span></div>
                <div class="bt-bnm">{{ vm.boats.sel.name }}<span>{{ vm.boats.sel.dep }}{{ vm.boats.sel.pier ? ' · ' + vm.boats.sel.pier : '' }}</span></div>
                <div class="bt-avrow">
                  <span class="bt-av"><span class="k">Free</span><span class="v" :class="vm.boats.sel.freeCls">{{ vm.boats.sel.cap <= 0 ? '—' : vm.boats.sel.free }}</span></span><span class="bt-avs"></span>
                  <span class="bt-av"><span class="k">Booked</span><span class="v">{{ vm.boats.sel.booked }}</span><span v-if="bdParts(vm.boats.sel.bd).length" class="bt-bd s"><span v-for="p in bdParts(vm.boats.sel.bd)" :key="p.k" :class="p.k"><b>{{ p.n }}</b>{{ p.l }}</span></span></span><span class="bt-avs"></span>
                  <span class="bt-av"><span class="k">Capacity</span><span class="v dim">{{ vm.boats.sel.cap }}</span></span><span class="bt-avs"></span>
                  <span class="bt-av"><span class="k">Locked</span><span class="v lk">{{ vm.boats.sel.locked }}</span></span></div>
                <!-- §vue7k · Compact (legacy selCard): the trip's seat bar, booked solid and held striped -->
                <div v-if="compact && vm.boats.sel.cap > 0" class="btc-sbar" :title="'จอง ' + vm.boats.sel.booked + ' · ล็อก ' + vm.boats.sel.locked + ' / ' + vm.boats.sel.cap"><i v-for="(s, j) in BC.mkBar(vm.boats.sel.booked, vm.boats.sel.locked, vm.boats.sel.cap, vm.boats.sel.color)" :key="j" :class="s.cls" :style="s.style"></i></div>
                <div class="bt-blist">
                  <span v-for="b in vm.boats.sel.boats" :key="b.id" class="bt-brow" :class="{ over: b.over }"><span class="d" :style="{ background: b.color }"></span><span class="nm">{{ b.name }}</span>
                    <span v-if="b.charter" class="bt-chtr" title="Private charter" style="display:inline-block;margin:0 4px;padding:1px 6px;border-radius:9px;background:#FCEBD9;color:#9A4A00;font-size:10.5px;font-weight:700;white-space:nowrap;vertical-align:middle">&#9973; เหมาลำ</span>
                    <span v-if="!b.ovnTo && bdParts(b.bd).length" class="bt-bd b"><span v-for="p in bdParts(b.bd)" :key="p.k" :class="p.k"><b>{{ p.n }}</b>{{ p.l }}</span></span>
                    <span v-if="compact && ldBar(ldText(b), b.color).length" class="btc-bbar"><i v-for="(s, j) in ldBar(ldText(b), b.color)" :key="j" :class="s.cls" :style="s.style"></i></span>
                    <span class="ld" :class="{ ovn: !!b.ovnTo }">{{ b.ovnTo ? 'ค้างเกาะ · กลับ ' + b.ovnTo : (b.pax + (b.cap ? '/' + b.cap : '') + (b.over ? ' +' + b.overBy : '')) }}</span></span>
                  <span v-if="!vm.boats.sel.boats.length && !holdChips(lockDay, vm.boats.sel.rid, date).length" class="bt-none2">No boat assigned to this trip</span>
                  <span v-for="h in holdChips(lockDay, vm.boats.sel.rid, date)" :key="h.id" class="bt-brow bt-bholdc" style="background:#F3EBFA;border-color:#DCC7EE;color:#53207A" :title="tr('กันทั้งลำ') + ' · ' + h.who + (h.reason ? ' · ' + h.reason : '')">&#9973; {{ h.boat }} <span style="font-weight:600;opacity:.85">{{ tr('กันทั้งลำ') }} · {{ h.who }}</span></span>
                </div>
                <div v-if="vm.boats.sel.why.length" class="bt-ghost"><span v-for="w in vm.boats.sel.why" :key="w.t" :class="'g' + w.k" @click.stop="w.go && tab(w.go)">{{ w.t }}{{ w.go ? ' →' : '' }}</span></div>
                <div v-if="vm.boats.sel.prep.length" class="bt-prep"><span class="l">Prep</span><span v-for="c in vm.boats.sel.prep" :key="c.text" class="bt-pc" :style="{ background: c.bg, color: c.fg }">{{ c.text }}</span></div>
              </div>
              <div v-else class="bt-c bt-boat" style="--c:#B9B3AA">
                <div class="bt-ct">Boats running<span class="sp"></span><span class="bt-cnt">{{ vm.boats.nBoats }} boat{{ vm.boats.nBoats === 1 ? '' : 's' }} &middot; {{ vm.boats.nTrips }} trip{{ vm.boats.nTrips === 1 ? '' : 's' }}</span>
                  <span v-if="vm.boats.nOver" class="bt-cnt over">&#9888; {{ vm.boats.nOver }} over</span></div>
                <!-- §vue7k · Compact (legacy boatsTable): the trips running as a table · time, trip, pier, booked/seats, held, free; a line per boat;
                     the "no boat" chip, the why and Prep lines as drawn -->
                <div v-if="compact && vm.boats.trips.length" class="bt-tgl" data-btc="1"><div class="btc-bt">
                  <div class="h"><span>เวลา</span><span>รอบ · เรือ</span><span>ท่า</span><span style="text-align:right">จอง/ที่นั่ง</span><span style="text-align:right">ล็อก</span><span style="text-align:right">ว่าง</span></div>
                  <div v-for="t in vm.boats.trips" :key="t.rid" class="t" :style="{ '--tc': t.color }" :title="t.name + ' · เลือกรอบนี้'" @click="setRoute(t.rid)">
                    <div class="r"><span class="tm">{{ BC.boatsLine(t, lockedOf[t.rid] || 0).t0 }}</span><span class="nm" :title="t.name + (BC.boatsLine(t, 0).pier ? ' · ' + BC.boatsLine(t, 0).pier : '')"><i></i><b>{{ t.name }}</b></span>
                      <span class="pr" :title="BC.boatsLine(t, 0).pier">{{ BC.boatsLine(t, 0).pierS }}</span>
                      <span class="n"><b>{{ BC.boatsLine(t, 0).booked }}</b><s v-if="BC.boatsLine(t, 0).cap !== null">/{{ BC.boatsLine(t, 0).cap }}</s></span>
                      <span class="lk">{{ (lockedOf[t.rid] || 0) > 0 ? lockedOf[t.rid] : '' }}</span>
                      <span class="fr"><em :class="t.cls">{{ BC.freeTh(t.label) }}</em></span></div>
                    <div v-for="b in t.boats" :key="b.id" class="b" :class="{ over: b.over }" :style="{ '--bc': b.color }"><span></span><span class="nm"><i></i>&#9972; {{ BC.boatChip(b).bn }}<template v-if="BC.boatChip(b).ovn"> <span style="font-size:10.5px;color:#0369A1;font-weight:700">{{ BC.boatChip(b).st }}</span></template></span>
                      <span class="n"><template v-if="!BC.boatChip(b).ovn">{{ BC.boatChip(b).n }}<s v-if="BC.boatChip(b).s !== null">/{{ BC.boatChip(b).s }}</s></template></span><span></span><span></span></div>
                    <div v-if="!t.boats.length" class="x"><span class="bt-tbc none">no boat</span></div>
                    <div v-if="t.why.length || t.prep.length" class="x"><div v-if="t.why.length" class="bt-ghost"><span v-for="w in t.why" :key="w.t" :class="'g' + w.k" @click.stop="w.go && tab(w.go)">{{ w.t }}{{ w.go ? ' →' : '' }}</span></div><div v-if="t.prep.length" class="bt-prep"><span class="l">Prep</span><span v-for="c in t.prep" :key="c.text" class="bt-pc" :style="{ background: c.bg, color: c.fg }">{{ c.text }}</span></div></div>
                  </div>
                </div></div>
                <div v-else class="bt-tgl">
                  <div v-for="t in vm.boats.trips" :key="t.rid" class="bt-tgp" :style="{ '--tc': t.color }" title="Select this trip" @click="setRoute(t.rid)">
                    <div class="bt-tgh"><i></i><span class="nm">{{ t.name }}</span><span class="tm">{{ t.dep }}{{ t.pier ? ' · ' + t.pier : '' }}</span>
                      <span class="sm">{{ t.booked }}/{{ t.cap }}<em :class="t.cls">{{ t.label }}</em></span></div>
                    <div class="bt-tgb">
                      <span v-for="b in t.boats" :key="b.id" class="bt-tbc" :class="{ over: b.over }"><i :style="{ background: b.color }"></i>{{ b.name }}<span v-if="b.charter" class="bt-chtr" title="Private charter" style="display:inline-block;margin:0 4px;padding:1px 6px;border-radius:9px;background:#FCEBD9;color:#9A4A00;font-size:10.5px;font-weight:700;white-space:nowrap;vertical-align:middle">&#9973; เหมาลำ</span><s :class="{ ovn: !!b.ovnTo }">{{ b.ovnTo ? 'ค้างเกาะ · กลับ ' + b.ovnTo : (b.pax + (b.cap ? '/' + b.cap : '') + (b.over ? ' +' + b.overBy : '')) }}</s></span>
                      <span v-if="!t.boats.length && !holdChips(lockDay, t.rid, date).length" class="bt-tbc none">no boat</span>
                      <span v-for="h in holdChips(lockDay, t.rid, date)" :key="h.id" class="bt-tbc bt-bholdc" style="background:#F3EBFA;border-color:#DCC7EE;color:#53207A" :title="tr('กันทั้งลำ') + ' · ' + h.who + (h.reason ? ' · ' + h.reason : '')">&#9973; {{ h.boat }} <span style="font-weight:600;opacity:.85">{{ tr('กันทั้งลำ') }} · {{ h.who }}</span></span>
                    </div>
                    <div v-if="t.why.length" class="bt-ghost"><span v-for="w in t.why" :key="w.t" :class="'g' + w.k" @click.stop="w.go && tab(w.go)">{{ w.t }}{{ w.go ? ' →' : '' }}</span></div>
                    <div v-if="t.prep.length" class="bt-prep"><span class="l">Prep</span><span v-for="c in t.prep" :key="c.text" class="bt-pc" :style="{ background: c.bg, color: c.fg }">{{ c.text }}</span></div>
                  </div>
                  <div v-if="!vm.boats.trips.length" class="bt-none">No trip running today</div>
                </div>
                <div class="bt-tgfoot">Pick a programme on the left to see its free seats and assign boats</div>
              </div>
            </div>
            <!-- modes · search · Seat Lock · Notice (legacy bt-col3) -->
            <div class="bt-col3">
              <!-- §btModeSlim · in Van mode the VANS card takes Seat Lock + Notice's place; without flex:none the mode row stretched to fill it (cards 45px → 99px) -->
              <div ref="pairEl" class="bt-pair" :style="vm.vans ? { flex: 'none' } : undefined">
                <!-- §vue7m · a sales login: the tiles ลูกค้าของฉัน · ค้างจ่าย · รออนุมัติ (a click filters the table) -->
                <div v-if="sh" class="bt-c"><div class="bt-mrow">
                  <button v-for="t in sh.tiles" :key="t.f" class="bt-mc" :class="[t.k, { on: t.on }]" :data-stile="t.f" :style="{ '--mc': t.mc }" :title="tr(t.t)" @click="setSalesF(t.f)"><span class="tx"><span class="t">{{ tr(t.t) }}</span><span class="s">{{ tr(t.s) }}</span></span><span class="n">{{ t.n }}</span><span v-if="t.on" class="x">&times;</span></button>
                </div></div>
                <div v-else class="bt-c"><div class="bt-mrow">
                  <button class="bt-mc" :class="[vm.notice.modes.van > 0 ? 'warn' : 'ok', { on: vanMode }]" style="--mc:#0F6E56" title="Van" data-mode="van" @click="toggleVan"><span class="tx"><span class="t">Van</span><span class="s">{{ vm.notice.modes.van > 0 ? 'not assigned' : 'all assigned' }}</span></span><span class="n">{{ vm.notice.modes.van > 0 ? vm.notice.modes.van : '✓' }}</span><span v-if="vanMode" class="x">&times;</span></button>
                  <button v-if="!land" class="bt-mc" :class="[vm.notice.modes.boat > 0 ? 'warn' : 'ok', { on: boatMode }]" style="--mc:#185FA5" title="Boat" data-mode="boat" @click="toggleBoat"><span class="tx"><span class="t">Boat</span><span class="s">{{ vm.notice.modes.boat > 0 ? 'not assigned' : 'all assigned' }}</span></span><span class="n">{{ vm.notice.modes.boat > 0 ? vm.notice.modes.boat : '✓' }}</span><span v-if="boatMode" class="x">&times;</span></button>
                  <button class="bt-mc" :class="[vm.notice.modes.rc > 0 ? 'warn' : 'ok', { on: rcMode }]" style="--mc:#7A4A00" title="Re-confirm" data-mode="rc" @click="toggleRc"><span class="tx"><span class="t">Re-confirm</span><span class="s">{{ vm.notice.modes.rc > 0 ? 'not confirmed' : 'all confirmed' }}</span></span><span class="n">{{ vm.notice.modes.rc > 0 ? vm.notice.modes.rc : '✓' }}</span><span v-if="rcMode" class="x">&times;</span></button>
                </div></div>
                <div class="bt-c"><div class="bt-srow">
                  <span class="bt-sbox"><span class="ic">&#128269;</span>
                    <input id="bkvue-bt-q" v-model="q" placeholder="Search · voucher · name · phone · hotel">
                    <button v-if="q" class="clr" title="Clear search" @click="q = ''">&times;</button></span>
                  <span v-if="q" class="bt-shit">{{ vm.hits }} rows</span></div></div>
              </div>
              <!-- §vue7c · Van mode: legacy's VANS card in place of Seat Lock + Notice (§btVanCard) -->
              <div v-if="vm.vans" class="bt-c bt-vans" :class="{ act: vm.vans.anySel }">
                <div class="bt-ct">VANS<span class="bt-cnt">{{ vm.vans.nVan }} van{{ vm.vans.nVan === 1 ? '' : 's' }}{{ vm.vans.one ? '' : ' · ' + vm.vans.trips.length + ' trips' }}</span>
                  <button v-if="vm.vans.one && vm.vans.trips[0].n" data-vc="clear" title="ล้างการจัดรถของโปรแกรมนี้" style="background:#fff;border:1px solid #E6C9C3;color:#A32D2D;border-radius:6px;padding:5px 9px;font-size:10.5px;font-weight:600;cursor:pointer;font-family:inherit;white-space:nowrap;flex:none" @click.stop="onClearRoute(vm.vans.trips[0].rid)">ล้าง</button><span class="sp"></span></div>
                <div class="bt-vgrid">
                  <template v-for="vt in vm.vans.trips" :key="vt.rid">
                    <span v-if="!vm.vans.one" class="bt-vtrip"><i :style="{ background: vt.color }"></i><b :style="{ color: vt.color }">{{ vt.name }}</b><span>{{ vt.dep }}{{ vt.n ? ' · ' + vt.n + ' van' + (vt.n === 1 ? '' : 's') : '' }}</span></span>
                    <div v-for="c in vt.cards" :key="c.id" :title="'คลิกเพื่อเลื่อนไปที่แถวของ ' + c.name" :style="'background:#fff;border:1px solid ' + (c.over ? '#E6C9C3' : '#e6e4dd') + ';border-radius:8px;padding:4px 8px;display:flex;align-items:center;gap:6px;min-width:0;box-sizing:border-box;cursor:pointer'" @click.stop="scrollToVan(vt.rid, c.id)">
                      <span style="width:8px;height:8px;border-radius:50%;background:#0F6E56;flex:none"></span>
                      <div style="flex:1;min-width:0"><div style="font-weight:700;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:flex;align-items:center"><span v-if="c.badge" :title="c.badgeTitle" style="background:#0F6E56;color:#fff;font-size:8.5px;font-weight:700;border-radius:4px;padding:0 5px;margin-right:5px;white-space:nowrap;flex:none">{{ c.badge }}</span><span style="overflow:hidden;text-overflow:ellipsis">{{ c.name }}<template v-if="c.plate">{{ ' ' }}<span style="font-size:9px;color:#999;font-family:'DM Mono',monospace">{{ c.plate }}</span></template></span></div>
                        <div style="font-size:9px;color:#7a7a72">{{ c.text }}<span :style="{ fontWeight: 700, color: c.over ? '#A32D2D' : '#0F6E56' }">{{ c.paxTxt }}</span></div>
                        <div v-if="c.area" style="font-size:8.5px;color:#B07A1F;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:160px" :title="'รับที่: ' + c.area">&#128205; {{ c.area }}</div></div>
                      <span v-if="compact && vanPct(c) !== null" class="btc-vbar"><i :style="{ width: vanPct(c) + '%' }"></i></span>
                    </div>
                    <span v-if="vt.un > 0" style="font-size:11px;font-weight:700;color:#9A5B00;background:#FFF9F0;border:1px solid #E6B97A;border-radius:8px;padding:6px 10px">&#9888; ยังไม่จัดรถ {{ vt.un }} pax</span>
                    <span v-if="vt.self > 0" style="font-size:11px;color:#5F5E5A;background:#F1EFE8;border-radius:8px;padding:6px 10px">self-arrive {{ vt.self }} pax</span>
                  </template>
                  <span v-if="!vm.vans.trips.length" class="bt-none2">No van assigned yet</span>
                </div>
                <div class="bt-vgrp">
                  <template v-for="vt in vm.vans.grpTrips" :key="vt.rid">
                    <span v-if="vm.vans.grpTrips.length > 1" class="bt-vgrpt"><i :style="{ background: vt.color }"></i><b :style="{ color: vt.color }">{{ vt.name }}</b><em>{{ vt.dep }}</em></span>
                    <div v-if="vt.grp" data-vc="grp" style="display:flex;align-items:center;gap:8px;height:44px;box-sizing:border-box;padding:0 16px 0 21px;background:#EAF3FB;border-top:1px solid #CFE0F2;overflow-x:auto;flex-wrap:nowrap">
                      <span style="display:inline-flex;align-items:baseline;gap:8px;flex:none"><span class="bkv2-selcount" style="background:#185FA5;color:#fff;font-family:'DM Mono',monospace;font-size:24px;font-weight:700;line-height:1;border-radius:10px;padding:7px 16px;box-shadow:0 2px 6px rgba(24,95,165,.3)">{{ vt.grp.pax }}</span><span style="color:#0C447C;font-size:13px;font-weight:700">pax</span><span style="color:#5a7290;font-size:11px;font-family:'DM Mono',monospace">· {{ vt.grp.n }} ราย</span></span>
                      <button data-vc="new" style="background:#185FA5;color:#fff;border:none;border-radius:6px;padding:5px 11px;font-size:11px;font-weight:700;cursor:pointer;font-family:inherit;white-space:nowrap;flex:none" @click.stop="onGroup(vt.rid, vt.grp!.zone, 'new')">&#128101; จับเป็นกรุ๊ปใหม่</button>
                      <button v-for="g in vt.grp.existing" :key="g" :data-vc="'g' + g" style="background:#fff;border:1px solid #B5D4F4;color:#185FA5;border-radius:6px;padding:5px 9px;font-size:11px;font-weight:600;cursor:pointer;font-family:inherit;white-space:nowrap;flex:none" @click.stop="onGroup(vt.rid, vt.grp!.zone, String(g))">+ กรุ๊ป {{ g }}</button>
                      <button style="background:transparent;border:none;color:#888;font-size:11px;cursor:pointer;font-family:inherit;white-space:nowrap;flex:none" @click.stop="onVselClear">ล้าง</button>
                    </div>
                    <div v-else style="display:flex;align-items:center;gap:8px;height:44px;box-sizing:border-box;padding:0 16px 0 21px;background:#F7FAFE;border-top:1px solid #E6EEF7;color:#8a8a82;font-size:12px"><span style="color:#185FA5;font-weight:700;flex:none">&#9745; Grouping</span> ติ๊กแถวที่จะไปด้วยกัน แล้วกดจับกลุ่ม</div>
                  </template>
                </div>
              </div>
              <!-- §vue7m · a sales login: Seat Lock · Agent ของฉัน and Notice · ของฉัน (legacy bookingV2SalesHead lock / notice) -->
              <div v-else-if="sh" class="bt-pair2">
                <div class="bt-c bt-lockc bt-slock"><div class="bt-ct">{{ tr('Seat Lock · Agent ของฉัน') }}<span class="sp"></span><span v-if="sh.lock.left > 0" class="bt-lkbadge">{{ sh.lock.left }} left</span><span v-else class="bt-cnt">{{ sh.lock.items.length ? 'none left' : tr('ไม่มี') }}</span></div>
                  <div class="bt-lkl"><span v-for="(x, i) in sh.lock.items" :key="i" class="bt-lkr" :class="x.cls"><i></i><span class="nm">{{ x.nm }} <s>&middot; {{ x.route }}</s></span><span class="q"><b>{{ x.left }}</b><s>/ {{ x.qty }}</s></span></span><span v-if="!sh.lock.items.length" class="bt-none2">{{ tr('ไม่มีล็อกของ Agent ฉันวันนี้') }}</span></div>
                  <div v-if="sh.lock.oth" class="bt-lkfoot">{{ tp('ล็อกของเซลล์ท่านอื่น / Office {0} ล็อก · ไม่แสดงชื่อ', sh.lock.oth) }}</div></div>
                <div class="bt-c bt-notice bt-snotice"><div class="bt-ct">{{ tr('Notice · ของฉัน') }}<span class="sp"></span><span class="bt-cnt">today</span></div><div class="bt-ncb">
                  <div v-for="(x, i) in sh.notes" :key="i" class="bt-nc warn"><span class="i">{{ x.kind === 'pend' ? '⚑' : '⚠' }}</span><span><b>{{ tr(x.kind === 'pend' ? 'รออนุมัติ' : 'ค้างจ่าย') }}</b> &middot; {{ x.code }} &middot; {{ x.agent }}<i>{{ x.route }} &middot; {{ x.pax }} pax<template v-if="x.kind === 'pend'"> &middot; {{ tr('ยังไม่นับในยอดทริป') }}</template></i></span></div>
                  <div v-if="!sh.notes.length" class="bt-nc ok"><span class="i">&#10003;</span><span><b>{{ tr('ไม่มีอะไรค้าง') }}</b><i>{{ tr('ลูกค้าของฉันวันนี้จ่ายครบ ไม่มีใบรออนุมัติ') }}</i></span></div></div></div>
              </div>
              <div v-else class="bt-pair2">
                <!-- §vue7m · legacy _btLock: one line per holder (left / held, sub-groups, ⚙ manage ↗), the whole-boat holds, the footer;
                     a line's click highlights the bookings drawn from that holder's locks (§btLkHit) -->
                <div v-if="card" class="bt-c bt-lockc"><div class="bt-ct">Seat Lock<span class="sp"></span>
                  <span v-if="card.sel" class="bt-lkhi">&#9679; {{ card.hitN }} highlighted</span>
                  <span v-if="card.holds.length" class="bt-lkbadge" style="background:#F3EBFA;color:#53207A;border-color:#DCC7EE">&#9973; {{ card.holds.length }} {{ tr('ลำ') }}</span>
                  <span v-if="card.left > 0" class="bt-lkbadge">{{ card.left }} left</span><span v-else-if="!card.holds.length" class="bt-cnt">none left</span>
                  <button class="bt-lkbtn" data-btlock="1" :title="tr('ล็อกที่นั่งของวันนี้')" @click="openLock"><template v-if="compact"><LockIcon />+ Lock seats</template><template v-else>&#128274; + Lock seats</template></button>
                  <button class="bt-lkbtn gh" @click="tab('locks')">All &rarr;</button></div>
                  <div class="bt-lkl"><span v-for="a in card.items" :key="a.nm" class="bt-lkr" :class="[a.cls, { on: a.on }]" :title="'Highlight bookings drawn from ' + a.nm + '\'s lock'" @click="setLk(a.id)"><i></i><span class="nm">{{ a.nm }}</span><span class="q"><s v-if="a.qty <= 0">released</s><template v-else><b>{{ a.left }}</b><s>/ {{ a.qty }}</s></template></span><span v-if="a.kids" class="sub">{{ a.kids }} sub</span><button class="mg" title="Manage lock · add sub-group / release" @click.stop="LW?.manage(a.id)">&#9881;</button></span><span v-if="!card.items.length && !card.holds.length" class="bt-none2">No seat lock on this day</span><span v-for="h in card.holds" :key="h.id" class="bt-lkr bt-lkboat" style="background:#F3EBFA;border-color:#DCC7EE" :title="tr('กันทั้งลำ') + ' · ' + h.boat + ' ' + h.cap + (h.reason ? ' · ' + h.reason : '')" @click="LW?.editHold(h.id)"><i style="background:#6B289A"></i><span class="nm">&#9973; {{ h.nm }}</span><span class="q"><b style="color:#6B289A">{{ h.boat }}</b><s>{{ h.cap }}</s></span></span></div>
                  <div v-if="card.items.length" class="bt-lkfoot"><b>{{ card.tot }}</b> held &middot; <b>{{ card.tot - card.left }}</b> used &middot; <b>{{ card.items.length }}</b> holder{{ card.items.length === 1 ? '' : 's' }} &middot; <b>{{ card.n }}</b> lock{{ card.n === 1 ? '' : 's' }}<span v-if="card.items.length > 3" class="scr">&#9662; {{ card.items.length - 3 }} more</span><span class="hint">{{ card.sel ? 'Click again to clear highlight' : 'Click a row to highlight its bookings · ⚙ to manage' }}</span></div></div>
                <!-- the locks did not load: the server's held seats on the trips shown -->
                <div v-else class="bt-c bt-lockc"><div class="bt-ct">Seat Lock<span class="sp"></span>
                  <span v-if="vm.locked > 0" class="bt-lkbadge">{{ vm.locked }} left</span><span v-else class="bt-cnt">none left</span>
                  <button class="bt-lkbtn" data-btlock="1" :title="tr('ล็อกที่นั่งของวันนี้')" @click="openLock"><template v-if="compact"><LockIcon />+ Lock seats</template><template v-else>&#128274; + Lock seats</template></button>
                  <button class="bt-lkbtn gh" @click="tab('locks')">All &rarr;</button></div>
                  <!-- GAP: legacy lists each holder (held / drawn, sub-groups) from its own lock records; the server's held seats per trip only here -->
                  <div class="bt-lkl"><span v-if="!vm.locked" class="bt-none2">No seat lock on this day</span><span v-else class="bt-none2"><template v-if="compact"><LockIcon />{{ vm.locked }}</template><template v-else>&#128274; {{ vm.locked }}</template> held · the holders are on the Seat Locks tab</span></div></div>
                <div class="bt-c bt-notice"><div class="bt-ct">Notice<span class="sp"></span><span class="bt-cnt">today</span></div>
                  <div class="bt-ncb">
                    <!-- legacy's Notice table (§ntClassic): its rules (08-app.js §btCompact CSS, scoped to #view-booking) are put inline here -->
                    <div v-if="vm.notice.table" class="t2-hd-warn btc-done" style="display:block;background:none;border:0;padding:0">
                      <div class="btc-nt" style="width:100%;font-size:12px" :style="{ '--nc': vm.notice.table.cols.length }">
                        <div class="h" :style="ntGrid + 'height:20px;font-size:9.5px;font-weight:700;color:#8A8F9C;border-bottom:1px solid #EEF0F3'"><span style="text-align:left">ยังไม่ครบ (pax)</span><span v-for="c in vm.notice.table.cols" :key="c.kind" style="text-align:center">{{ c.head }}</span></div>
                        <div v-for="r in vm.notice.table.rows" :key="r.name" class="r" :style="ntGrid + 'height:24px;border-bottom:1px solid #F5F6F8'">
                          <span class="p" :title="r.name" style="font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{{ r.name }}</span>
                          <template v-for="(n, j) in r.cells" :key="j">
                            <span v-if="n" class="c" :data-k="vm.notice.table.cols[j].kind" :style="{ background: vm.notice.table.cols[j].bg, color: vm.notice.table.cols[j].fg }" style="text-align:center;font-weight:800;cursor:pointer;border-radius:6px;padding:1px 0" :title="vm.notice.table.cols[j].title" @click="notice(vm.notice.table.cols[j].kind)">{{ n }}</span>
                            <span v-else class="c z" style="text-align:center;color:#D5D9E0;font-weight:400;cursor:default;border-radius:6px;padding:1px 0">·</span>
                          </template>
                        </div>
                        <div v-if="vm.notice.table.tot" class="r tot" :style="ntGrid + 'height:24px;border-bottom:0;font-weight:800'"><span>รวม</span><span v-for="(n, j) in vm.notice.table.tot" :key="j" class="c" :data-k="vm.notice.table.cols[j].kind" style="text-align:center;font-weight:800;cursor:pointer;border-radius:6px;padding:1px 0" :style="{ color: vm.notice.table.cols[j].fg }" @click="notice(vm.notice.table.cols[j].kind)">{{ n }}</span></div>
                      </div>
                    </div>
                    <div v-if="vm.notice.pending > 0" class="bt-nc warn"><span class="i">&#9873;</span><span><b>Pending approval</b> &middot; {{ vm.notice.pending }} booking<i>Not counted in trip totals &middot; not on van/boat job orders yet</i></span></div>
                    <!-- §vue7e · legacy _ckBar: the day's check-ins, each button opens that check-in page -->
                    <div v-if="vm.notice.ck" data-ck="bar" style="display:inline-flex;align-items:center;gap:7px;flex-wrap:wrap;margin-top:8px;padding:4px 10px;background:#F1F8F5;border:1px solid #CFE7DC;border-radius:8px">
                      <span style="font-size:11px;font-weight:700;color:#0F6E56">&#10003; {{ tr('เช็คอินหน้างาน') }}</span>
                      <button v-if="vm.notice.ck.vD" data-ck="van" :title="tr('ไปหน้าเช็คอินรถ')" style="font-size:10.5px;font-weight:700;color:#fff;background:#0F6E56;border:none;border-radius:6px;padding:3px 9px;cursor:pointer;font-family:inherit" @click="goCheckin('vancheckin')">{{ tr('รถ') }} {{ vm.notice.ck.vD }}/{{ vm.notice.ck.vT }}{{ vm.notice.ck.vN > 0 ? ' · No-show ' + vm.notice.ck.vN : '' }}</button>
                      <button v-if="vm.notice.ck.pD" data-ck="pier" :title="tr('ไปหน้าเช็คอินหน้าท่า')" style="font-size:10.5px;font-weight:700;color:#fff;background:#185FA5;border:none;border-radius:6px;padding:3px 9px;cursor:pointer;font-family:inherit" @click="goCheckin('piercheckin')">{{ tr('ท่าเรือ') }} {{ vm.notice.ck.pD }}/{{ vm.notice.ck.pT }}{{ vm.notice.ck.pN > 0 ? ' · No-show ' + vm.notice.ck.pN : '' }}</button>
                      <span style="font-size:10px;color:#5F7A70">{{ tr('ป้าย No-show อยู่บนแถว booking · ยอดจอง/ราคาไม่ถูกแก้') }}</span>
                    </div>
                    <div v-if="!vm.notice.chips.length && !vm.notice.pending && !vm.notice.ck" class="bt-nc ok"><span class="i">&#10003;</span><span><b>Nothing pending</b><i>Vans, boats and re-confirm are all done</i></span></div>
                    <div v-if="vm.notice.tb" class="bt-nc warn" data-tb="notice"><span class="i">&#9973;</span><span><b>{{ tr('ออกเรือแล้วกลับเข้าท่า') }}</b> &middot; {{ vm.notice.tb.n }} booking &middot; {{ vm.notice.tb.pax }} pax<i>{{ vm.notice.tb.text }}<template v-if="vm.notice.tb.pend"> &middot; <b style="color:#A32D2D">{{ tp('รอตกลงเรื่องเงิน {0} ใบ', vm.notice.tb.pend) }}</b></template> &middot; {{ tr('คนนับว่าเดินทางแล้ว · ดูป้ายที่แถว') }}</i></span></div>
                    <div v-if="vm.notice.cxl" class="bt-nc warn" style="cursor:pointer" :title="tr('เปิดแท็บ Cancellations')" @click="tab('cancel')"><span class="i">&#10006;</span><span><b>{{ tr('ทริปยกเลิก') }}</b> &middot; {{ vm.notice.cxl.bookings }} booking &middot; {{ vm.notice.cxl.pax }} pax<i>{{ vm.notice.cxl.text }}{{ vm.notice.cxl.pending ? ' · ' + tp('รอจัดการ {0} ใบ', vm.notice.cxl.pending) : '' }} &middot; {{ tr('ไม่นับเข้ายอดวัน · ไม่ต้องจัดเรือ/รถ') }}</i></span></div>
                  </div></div>
              </div>
            </div>
          </div>
        </div>
        <!-- sticky mode bar (see showStick): fixed over the table's width, so it never shifts the table -->
        <div v-if="showStick" :style="{ position: 'fixed', top: stickBox.top + 'px', left: stickBox.left + 'px', width: stickBox.width + 'px', zIndex: 40 }">
          <div data-stick="modes" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:7px 10px;background:#fff;border:1px solid #E4E1DA;border-radius:0 0 12px 12px;box-shadow:0 6px 16px rgba(20,30,50,.10)">
            <button v-for="m in stickModes" :key="m.k" type="button" :data-smode="m.k" :title="m.t" :style="{ display: 'inline-flex', alignItems: 'center', gap: '8px', border: '1px solid ' + (m.on ? m.c : '#E4E1DA'), background: m.on ? m.c : '#fff', color: m.on ? '#fff' : '#2B2F38', borderRadius: '9px', padding: '5px 10px', fontFamily: 'inherit', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }" @click="m.go()">
              <span>{{ m.t }}</span><span :style="{ fontFamily: 'DM Mono, monospace', fontSize: '13px', background: m.on ? 'rgba(255,255,255,.22)' : (m.n === '✓' ? '#E5F4E4' : '#FBEFD9'), color: m.on ? '#fff' : (m.n === '✓' ? '#1F7A3A' : '#7A4A00'), borderRadius: '6px', padding: '1px 7px' }">{{ m.n }}</span><span v-if="m.on" style="opacity:.8">&times;</span>
            </button>
            <template v-if="vanMode && vm.vans">
              <template v-for="vt in vm.vans.grpTrips" :key="'s' + vt.rid">
                <span v-if="vt.grp" data-stick="grp" style="display:inline-flex;align-items:center;gap:6px;margin-left:6px;padding-left:10px;border-left:1px solid #E4E1DA;flex-wrap:wrap">
                  <b v-if="vm.vans.grpTrips.length > 1" :style="{ color: vt.color, fontSize: '11px' }">{{ vt.name }}</b>
                  <span style="background:#185FA5;color:#fff;font-family:'DM Mono',monospace;font-size:15px;font-weight:700;border-radius:8px;padding:3px 10px">{{ vt.grp.pax }}</span><span style="font-size:11px;color:#185FA5;font-weight:700">pax</span>
                  <button type="button" style="background:#185FA5;color:#fff;border:none;border-radius:6px;padding:5px 10px;font-size:11px;font-weight:700;cursor:pointer;font-family:inherit" @click.stop="onGroup(vt.rid, vt.grp!.zone, 'new')">&#128101; จับเป็นกรุ๊ปใหม่</button>
                  <button v-for="g in vt.grp.existing" :key="g" type="button" style="background:#fff;border:1px solid #B5D4F4;color:#185FA5;border-radius:6px;padding:5px 8px;font-size:11px;font-weight:600;cursor:pointer;font-family:inherit" @click.stop="onGroup(vt.rid, vt.grp!.zone, String(g))">+ กรุ๊ป {{ g }}</button>
                  <button type="button" style="background:transparent;border:none;color:#888;font-size:11px;cursor:pointer;font-family:inherit" @click.stop="onVselClear">ล้าง</button>
                </span>
              </template>
            </template>
          </div>
        </div>
        <div v-if="!vm.trips.length" class="bkv2-empty"><div class="ttl">{{ other ? 'No boat trips' : 'No trips' }}{{ filtered ? ' match this filter' : ' on ' + fmtDay(date) }}</div><div class="sub">{{ filtered ? 'Clear the filter or' : 'Pick another day in the calendar or use the arrows' }}</div></div>
        <div v-else class="t2-wrap">
          <ByTripTrip v-for="t in vm.trips" :key="t.rid + '|' + rev" :trip="t" :date="date" :view="view" :can-edit="canEdit" :picking="pick ? pick.key : ''" :sort="sort" @sort="setSort" @open="open" @tab="tab"
            @pick="openPick" @auto="onAuto" @clear="onClear" @unsplit="onUnsplit" @sel="onSel" @sel-clear="sel = {}" @sel-assign="onSelAssign"
            @vtick="onVtick" @vset="onVset" @vtime="onVtime" @vret="onVret" @vdisband="onVdisband" @vseq="onVseq" @vsave="onVsave" @vmove="onVmove"
            @rtime="onRtime" @rret="onRret" @same="onSame" @vunsplit="onVunsplit" @vanmode="enterVan"
            @rc="onRc" @rc-clear="onRcClear" @rc-all="onRcAll" @restore="onRestore" @tb="openTb" @notify="onNotify" @pay="openPay"
            @stop-new="onStopNew" @stop-edit="onStopEdit" @drv="onDrv" @vsplit="onVsplit"
            @vupg="onVupg" @vundo="onVundo" @zone="onZone" @bsplit="onBsplit" @upgrade="onUpgrade" @extra="openExtra" @upsale="openUpSale" @ptundo="onPtUndo" @agcolor="onAgColor"
            :wx-ban="t.wx ? wxBanOf(t.rid) : null" @wxchoose="onWxChoose" @wxbulk="onWxBulk" @wxpanel="onWxPanel"
            :hits="lkSel ? lkHits : null" :tags="lkTags" @lkconfirm="onLkConfirm" @lkrelease="onLkRelease" @lkmanage="(id) => LW?.manage(id)" @lkhold="(id) => LW?.editHold(id)" @approve="onApprove" />
          <OtherSection v-if="other" :vm="other" @open="open" @toggle="otherAll = !otherAll" @agcolor="onOtherAg" />
        </div>
        <OtherSection v-if="other && !vm.trips.length" :vm="other" @open="open" @toggle="otherAll = !otherAll" @agcolor="onOtherAg" />
      </div>
    </div>
    <AgColorPop v-if="agPop" :key="agPop.agentId" :name="agPop.name" :cur="String(st.names.agents[agPop.agentId]?.color || '').toLowerCase()" :shown="agPop.shown" :used="agUsed" :at="agPop.at" @close="agPop = null" @set="(c) => agPop && agSave(agPop.agentId, c)" />
    <ExtraDialog v-if="exDlg && bookingOf(exDlg.bkId)" :code="codeOf(bookingOf(exDlg.bkId)!)" :list="exDlg.list" :form="exDlg.form" :pay="exDlg.pay" :busy="exBusy" :sellers="sellers" :upload="upload"
      @close="exDlg = null" @form="(f) => exSet('form', f)" @pay="(p) => exSet('pay', p)" @slip="exSlip" @rmslip="exRmSlip" @save="exSave" @edit="exEdit" @cancel="exCancel" @del="exDel" @collect="exCollect" />
    <UpSaleDialog v-if="usDlg && usBk" :code="codeOf(usBk)" :list="usList" :form="usDlg.form" :pay="usDlg.pay" :busy="usBusy" :sellers="sellers" :upload="upload"
      @close="usDlg = null" @form="(f) => usSet('form', f)" @pay="(p) => usSet('pay', p)" @slip="usSlip" @rmslip="usRmSlip" @save="usSave" @edit="usEdit" @cancel="usCancel" @del="usDel" />
    <PayDialog v-if="payDlg && payView" :view="payView" :busy="payBusy" :slips="paySlips[payDlg.bkId] || []" :uploading="payUp > 0" :slip-n="paySlipN" @slips="paySlipAdd" @close="payDlg = null" @create="payCreate" @record="payRecord"
      @manager="openSlips" @doc="openDoc" />
    <SlipsDialog v-if="slipDlg && slipVM" :vm="slipVM" @close="closeSlips" @add="slipAdd" @del="slipDel" />
    <InvDocDialog v-if="docDlg" :mode="docDlg.mode" :doc="docDlg.doc" :rec="docDlg.rec" :has-pay="docDlg.hasPay" @close="docDlg = null" @mode="(md) => { if (docDlg) docDlg = { ...docDlg, mode: md }; }"
      @legacy="(w) => { docDlg = null; payDlg = null; legacy(w); }" />
    <StopDialog v-if="stopDlg" :form="stopDlg" :areas="stopAreas" :busy="stopBusy" @close="stopDlg = null" @save="saveStopDlg" @remove="removeStopDlg" />
    <VanSplitDialog v-if="splitDlg" :form="splitDlg" :busy="splitBusy" @close="splitDlg = null" @set="splitSetK" @apply="splitApply" />
    <TurnBackDialog v-if="tbDlg" :form="tbDlg.form" :head="tbDlg.head" :has="tbDlg.has" :busy="tbBusy" @close="tbDlg = null" @save="saveTb" @remove="removeTb" />
    <LockFormDialog v-if="lockDlg && LK.names" :form="lockDlg.form" :names="LK.names" :editing="null" :locked="false" :busy="lockBusy" @close="lockDlg = null" @submit="submitLock(null)" />
    <!-- §vue7n · a lock's window and a hold's (the Seat Locks tab's own, locks/LockWindows.vue) -->
    <LockWindows ref="LW" />
    <PendAskDialog v-if="pendAsk && LK.names" kind="create" :route="routeName(LK.names, pendAsk.routeId)" :short="pendAsk.short" @go="pendGo" />
    <BoatPicker v-if="pick && pickVM" :vm="pickVM" :at="pick.at" @pick="onPick" @close="pick = null" @upgrade="pickUpgrade" @split="pickSplit" />
    <VanUpgDialog v-if="vuDlg && inp" :form="vuDlg" :inp="inp" :busy="vuBusy" @close="vuDlg = null" @set="vuSet" @next="vuNext" @back="vuDlg = { ...vuDlg, view: 'form' }" @apply="vuApply" />
    <UpgDialog v-if="upDlg && inp" :form="upDlg" :inp="inp" :busy="upBusy" @close="upDlg = null" @pick="upPick" @chip="upChip" @set="upSet" @apply="upApply" />
    <BoatSplitDialog v-if="bsDlg && inp" :form="bsDlg" :inp="inp" :busy="bsBusy" @close="bsDlg = null" @set="bsSetK" @boat="bsBoat" @add="bsDlg = U.bsAdd(bsDlg)" @del="(i) => { if (bsDlg) bsDlg = U.bsDel(bsDlg, i); }" @auto="bsAuto" @apply="bsApply" />
    <ZonePick v-if="zpDlg && inp" :form="zpDlg.form" :inp="inp" :at="zpDlg.at" :busy="zpBusy" @close="zpDlg = null" @set="zpSet" @ok="zpOk" />
    <WxDialog v-if="wxDlg && wxView" :D="wxDlg" :vm="wxView" :bks="wxBks(wxDlg)" :route-name="rname(wxDlg.rid)" :pier-name="pierName" :names="wxNames" :companies="wxCo" :busy="wxBusy"
      @close="wxDlg = null" @set="wxSet" @pt="wxPt" @pick="wxPick" @partners="wxPartners" @apply="wxApply" />
    <WxPanel v-if="wxPan && wxPanC" :rows="wxPanRows" :r="WX.TCX_R[wxPanC.reason || ''] || WX.TCX_R.weather" :route-name="rname(wxPanC.route_id)" :date="wxPanC.service_date" :next="shiftDay(wxPanC.service_date, 1)" :targets="wxPanTg" :busy="wxBusy"
      @close="wxPan = null" @notify="wxPanNotify" @resolve="wxPanResolve" @email="wxPanEmail" />
    <PartnerEditor v-if="wxEd !== null && wxCo" :arg="wxEd" :companies="wxCo" :busy="wxEdBusy" @close="wxEd = null" @open="(a) => { wxEd = a; }" @save="wxEdSave" />
    <UpgSheet v-if="sheet" :vm="sheet.vm" @close="sheet = null" @yes="sheetYes" @go="sheetGo" />
  </div>
</template>
