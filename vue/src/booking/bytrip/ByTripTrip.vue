<!-- §vue7a · one trip's table on By trip · date (legacy bookingV2RenderTab2 `trips`, Classic view, read mode): the programme band,
     the waiting-for-approval rows, the zone bands with legacy's van-group headers, the booking rows, then the rescheduled-away
     and the cancelled bookings. Markup, classes and inline styles are legacy's (bkv2-t2-style). §vue7b: the Boat column's picker
     and Boat mode (per-boat headers, ticks, bulk bar, auto, ✕ ถอดทั้งลำ, รวมกลับ) emit to the tab, which writes (boatWrites.ts); a row click opens
     the Vue booking detail. (Until 7n some write controls opened legacy By trip with ↗; none does now.)
     §vue7c: Van mode (legacy vanMode): Add-on / Pay / Total / VC out, the ✓ กลุ่ม column in, the group bars (tr.vgb), the time boxes;
     their writes emit to the tab (vanWrites.ts).
     §vue7i: a closed trip's banner (legacy tcxByTripBanner: Move all n… / Resolve by booking) and Choose result… emit to the tab (weather.ts).
     §vue7n: the lock row's จัดการ (lkmanage) and the hold row's (lkhold) open the tab's lock windows (locks/LockWindows.vue); a waiting row
     draws legacy's cells (🔒 กันที่นั่งไว้ / ไม่กันที่นั่ง, the amount, VC, ✓ อนุมัติ → approve, the tab's approveFlow); the lead shows its
     re-confirm colour and the 🚶 มาเอง tag. -->

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, onUpdated, ref } from 'vue';
import type { BoatCellVM, BodyItem, RowVM, TripVM, VanCellVM, VanGroupVM } from './bytrip';
import * as BC from './compact';
import LockIcon from './LockIcon.vue';
import VanIcon from './VanIcon.vue';
import type { WxCell } from './dayActs';
import type { BannerVM } from './weather';
import { tagsOf, type DrawTag } from './lockCard';
import RanongLine from './RanongLine.vue';
import RanongGrid from './RanongGrid.vue';
import { useRanong } from '../stores/useRanong';
import * as RN from './ranong';
/** §vue7i · legacy's Love Andaman tab logo (08-app.js LA_LOGO_TAB, a data URL) */
const LOGO = (() => { try { return String(window.LA_LOGO_TAB || ''); } catch { return ''; } })();
import { fmtTHB } from './bytrip';
import { t as tr, tp } from '../../core/i18n';

const props = defineProps<{ trip: TripVM; date: string; canEdit: boolean; picking: string; sort?: { col: string; dir: string }; /** §vue7i · the closed trip's banner */ wxBan?: BannerVM | null;
  /** §vue7k · Classic, Compact or Layer (legacy §btCompact / §btLayer) */ view?: BC.BtView;
  /** §vue7m · the bookings drawn from the holder picked on the Seat Lock card (null: none picked) · each booking's "🔒 <holder>" tags */
  hits?: Set<string> | null; tags?: Record<string, DrawTag[]> }>();
const lkHit = (r: RowVM): boolean => !!props.hits && (props.hits.has(r.bkId) || props.hits.has(r.bkKey));
const DASH = '—';
const emit = defineEmits<{
  /** §vue7m · a lock row's ยืนยัน N (confirm pending) and ปล่อย N (release the round), by the lock's id */
  (e: 'lkconfirm', id: string): void; (e: 'lkrelease', id: string): void;
  /** §vue7n · a lock row's จัดการ (legacy bookingV2LockManageOpen) and a hold row's (legacy bookingV2BoatLockEditOpen), by the lock's id */
  (e: 'lkmanage', id: string): void; (e: 'lkhold', id: string): void;
  /** §vue7n · a waiting row's ✓ อนุมัติ (legacy bookingV2ApproveBooking), by the server's booking id */
  (e: 'approve', id: string): void;
  (e: 'open', key: string): void; (e: 'tab', tab: string): void;
  /** §vue7b · the boat writes: the picker of a row, Boat mode's auto / ✕ ถอดทั้งลำ / รวมกลับ / tick / bulk bar */
  (e: 'pick', row: RowVM, el: HTMLElement): void; (e: 'auto', rid: string): void; (e: 'clear', boatId: string, rid: string): void;
  (e: 'unsplit', row: RowVM): void; (e: 'sel', bkId: string): void; (e: 'selClear'): void; (e: 'selAssign', rid: string, boatId: string): void;
  /** §vue7c · Van mode: a row's tick, the group bar's van / time / return van / ✕ / ↻ / Save, the drag order, a row's time / return van,
      กลับคันเดิม, รวม; 'vanmode' enters Van mode (legacy's controls that do so outside it) · the time boxes say 'done' when left */
  (e: 'vtick', key: string): void; (e: 'vset', vg: VanGroupVM, van: string): void; (e: 'vtime', vg: VanGroupVM, text: string, done: boolean): void;
  (e: 'vret', vg: VanGroupVM, van: string): void; (e: 'vdisband', vg: VanGroupVM): void; (e: 'vseq', vg: VanGroupVM): void; (e: 'vsave'): void;
  (e: 'vmove', gk: string, from: number, to: number): void; (e: 'rtime', row: RowVM, text: string, done: boolean): void;
  (e: 'rret', row: RowVM, partIdx: number, van: string): void; (e: 'same', row: RowVM, on: boolean): void; (e: 'vunsplit', row: RowVM): void; (e: 'vanmode'): void;
  /** §vue7d · Re-confirm mode: a row's List / โทร, its ×, the trip's all · a cancelled booking's Restore (by the server's booking id) */
  (e: 'rc', bkId: string, via: string): void; (e: 'rcClear', bkId: string): void; (e: 'rcAll', rid: string): void; (e: 'restore', bkId: string): void;
  /** §vue7e · a row's turn-back badge opens its dialog · a closed trip's Notify agent */
  (e: 'tb', row: RowVM): void; (e: 'notify', row: RowVM): void;
  /** §vue7e · the Agency / Zone header sort (legacy bookingV2Tab2SetSort) */
  (e: 'sort', col: 'agency' | 'zone'): void;
  /** §vue7e · the Pay chip's window (legacy bookingV2RowPayAction) */
  (e: 'pay', row: RowVM): void;
  /** §vue7f · + จุดแวะ of a group (its server id and number) · แก้ on a stop row · the driver boxes of a group's van (typed key by key) · ✂ a row */
  (e: 'stopNew', rid: string, sid: string, g: number): void; (e: 'stopEdit', id: string): void;
  (e: 'drv', vid: string, field: 'driver' | 'phone' | 'plate', value: string): void; (e: 'vsplit', row: RowVM): void;
  /** §vue7g · ⤴ / ↩ the whole van of a group · a row's Zone cell (the pickup-zone picker, by the clicked cell) · ⇆ a row's boat split · ⤴ a row's route Upgrade (or its undo) */
  (e: 'vupg', vg: VanGroupVM): void; (e: 'vundo', vg: VanGroupVM): void; (e: 'zone', row: RowVM, el: HTMLElement): void; (e: 'bsplit', row: RowVM): void; (e: 'upgrade', row: RowVM): void;
  /** §vue7h · the add-on cell: + and an on-tour sale chip open the Extra window, ⬆ and an upgrade-sale chip the upgrade-sale window (by the booking's server id) */
  (e: 'extra', bkId: string): void; (e: 'upsale', bkId: string): void;
  /** §vue7h · a partner booking's undo on a closed trip's Manage cell */
  (e: 'ptundo', row: RowVM): void;
  /** §vue7h · the Agency cell: the agent's colour popover (Alt-click = สีอัตโนมัติ at once) */
  (e: 'agcolor', row: RowVM, ev: MouseEvent): void;
  /** §vue7i · Choose result… on a notified booking · the banner's Move all n… and Resolve by booking (by the trip's route) */
  (e: 'wxchoose', row: RowVM): void; (e: 'wxbulk', rid: string): void; (e: 'wxpanel', rid: string): void;
}>();
const COLN = computed(() => (props.trip.vanMode ? 15 : 18) + (props.trip.rcMode ? 1 : 0) + (props.trip.wx ? 1 : 0));
/** §vue7c · the group drag (legacy §grpDrag: only the handle drags; a drop on a group of the same route and zone moves it) */
const drag = ref<{ gk: string; g: number } | null>(null);
const over = ref<number>(0);
const vgb = (x: BodyItem) => (x as Extract<BodyItem, { kind: 'vgb' }>).vg;
function dragStart(ev: DragEvent, vg: VanGroupVM): void { drag.value = { gk: vg.gk, g: vg.g }; try { ev.dataTransfer!.effectAllowed = 'move'; ev.dataTransfer!.setData('text/plain', String(vg.g)); } catch { /* none */ } }
function dragOver(ev: DragEvent, vg: VanGroupVM): void { if (!drag.value || drag.value.gk !== vg.gk) return; ev.preventDefault(); if (drag.value.g !== vg.g) over.value = vg.g; }
function drop(ev: DragEvent, vg: VanGroupVM): void {
  const d = drag.value; if (!d || d.gk !== vg.gk) return;
  ev.preventDefault(); drag.value = null; over.value = 0;
  if (d.g !== vg.g) emit('vmove', vg.gk, d.g, vg.g);
}
function dragEnd(): void { drag.value = null; over.value = 0; }
const vCell = (r: RowVM) => r.vm!.cell as Extract<VanCellVM, { kind: 'cell' }>;
const ntCell = (r: RowVM) => r.vm!.cell as Extract<VanCellVM, { kind: 'nt' }>;
const val = (e: Event): string => (e.target as HTMLInputElement | HTMLSelectElement).value;
const cxlOpen = ref(false);
const openPax = ref<Record<string, boolean>>({});
const rowOf = (x: BodyItem): RowVM | null => (x.kind === 'row' ? x.row : null);
/** §vue7o · the Ranong rows (legacy §tmPax): the grid open or not (legacy window._tmPaxOpen, by booking and route), the VC's QR colour, a zone band's QR sum */
const rn = useRanong();
const tmKey = (r: RowVM): string => r.bkId + '|' + r.rid;
const tmQr = (r: RowVM) => { const b = rn.bks[r.bkId]; return b ? RN.qrStatus(rn.ctx, b) : { n: 0, on: 0 }; };
const vqr = (r: RowVM): string => (r.tm ? ({ ok: 't2-vqr-ok', pt: 't2-vqr-pt' } as Record<string, string>)[RN.qrCls(tmQr(r))] || '' : '');
const nxDay = (d: string): string => { const x = new Date(d + 'T00:00:00Z'); return isNaN(+x) ? d : x.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }).replace('Sept', 'Sep'); };
function qrZone(i: number): ReturnType<typeof RN.qrSum> {
  let on = 0, n = 0; const B = props.trip.body;
  for (let j = i + 1; j < B.length && B[j].kind !== 'zband'; j++) { const r = rowOf(B[j]); if (r && r.tm) { const q = tmQr(r); on += q.on; n += q.n; } }
  return RN.qrSum(on, n);
}
/** legacy _sortArrow */
const arrow = (c: string): string => (props.sort && props.sort.col === c ? (props.sort.dir === 'asc' ? ' ▲' : ' ▼') : '');
const wxDone = (r: RowVM): string => (r.wx as Extract<WxCell, { kind: 'done' }>).text;
const wxPt = (r: RowVM) => r.wx as Extract<WxCell, { kind: 'partner' }>;
const splitCell = (r: RowVM) => r.bm as Extract<BoatCellVM, { kind: 'split' }>;
const charterCell = (r: RowVM) => r.bm as Extract<BoatCellVM, { kind: 'charter' }>;
const pickCell = (r: RowVM) => r.bm as Extract<BoatCellVM, { kind: 'pick' }>;
const bhd = (x: BodyItem) => x as Extract<BodyItem, { kind: 'boathd' }>;
/** legacy pnwhy · the B2C hold keeps its 'B2C · ' prefix untranslated, as legacy */
/** legacy bookingV2PaidLine's title */
const paidTitle = (p: { paid: number; bal: number; multi?: number; invNo?: string }): string => p.multi ? 'ใบรวม ' + (p.invNo || '') + ' · ' + p.multi + ' booking · ยอดจ่าย/ค้างเป็นของทั้งใบ'
  : 'จ่าย ' + fmtTHB(p.paid) + ' · ' + (p.bal > 0 ? 'ค้าง ' + fmtTHB(p.bal) : 'ครบ');
const whyText = (w: { th: string; n?: number; amt?: number }): string => w.n != null ? tp(w.th, w.n)
  : w.amt != null ? tr('ส่วนลด') + ' ฿' + w.amt.toLocaleString('en-US') + ' · ' + tr('รอเซลล์ยืนยัน')
  : w.th.startsWith('B2C · ') ? 'B2C · ' + tr('ระบบพักไว้') : tr(w.th);

/* §vue7k · Compact / Layer (legacy §btCompact / §btLayer): the same rows, drawn with the classes and extra pieces legacy's skin pass adds */
const compact = computed(() => !!props.view && props.view !== 'classic');
const layer = computed(() => props.view === 'layer');
const LY0: BC.LyItem = { cls: [], style: {}, spBefore: false, spAfter: false, cols: false, zr: null };
const ly = computed(() => (layer.value ? BC.layerPlan(props.trip) : null));
const lyOf = (i: number): BC.LyItem => (ly.value ? ly.value[i] || LY0 : LY0);
/** the pend rows and the passenger list sit outside the zone cards; a passenger list under a zone's row is part of its card */
const lyIn = (i: number): string[] => lyOf(i).cls.filter((c) => c !== 'ly-last');
/** the table's columns: legacy's header text and Classic width; Compact narrows some (legacy colWidths, by header text) */
const cols = computed(() => {
  const t = props.trip, c: [string, number][] = [['Voucher', 104], ['Agency' + arrow('agency'), 196], ['Customer (lead)', 210], ['AD', 40], ['CHD', 46], ['INF', 42], ['FOC', 46], ['Time', 104]];
  if (t.vanMode) c.push(['✓ ' + tr('กลุ่ม'), 150]);
  c.push(['Pickup', 172], ['Room', 50], ['Zone' + arrow('zone'), 96], ['Send back', 148]);
  if (!t.vanMode) c.push(['Add-on', 74]);
  c.push(['Special request', 128]);
  if (!t.vanMode) c.push(['Pay', 86], ['Total', 94], ['', 48]);
  c.push(['🚤 Boat', t.boatMode ? 138 : 96]);
  if (t.rcMode) c.push(['Re-confirm', 106]);
  if (t.wx) c.push(['Manage', 94]);
  return c.map(([h, px]) => BC.colW(h, px, compact.value));
});
/** legacy fzFix: Agency / Customer stick at the measured widths of the columns before them (Compact narrows Agency) */
const fz = computed(() => (compact.value ? { '--t2-fz1': cols.value[0] + 'px', '--t2-fz2': (cols.value[0] + cols.value[1]) + 'px' } : {}));
/** legacy oneLine: the outstanding amount under the total, as legacy reads it out of the "จ่าย … · ค้าง ฿…" line */
const dueOf = (bal: number): string => { const m = ('ค้าง ฿' + fmtTHB(bal)).match(/ค้าง\s*(฿?[\d,]+)/); return bal > 0 && m ? 'ค้าง ' + m[1].replace('฿', '') : ''; };
/** legacy oneLine: a Special request cell's full text on hover */
const reqTitle = (r: RowVM): string | undefined => {
  const q = r.req, s = [q.moved, q.tb ? q.tb.text : '', q.split, q.badges.map((b) => b.text).join(' '), q.allergy ? 'Allergy: ' + q.allergy : '', q.note].filter(Boolean).join(' ');
  return compact.value && s ? s : undefined;
};
const root = ref<HTMLElement | null>(null);
const fit = (): void => { if (compact.value) BC.lnumFit(root.value); };
let rz: ReturnType<typeof setTimeout> | null = null;
const onResize = (): void => { if (rz) clearTimeout(rz); rz = setTimeout(fit, 150); };
onMounted(() => { fit(); window.addEventListener('resize', onResize); });
onUpdated(fit);
onBeforeUnmount(() => { if (rz) clearTimeout(rz); window.removeEventListener('resize', onResize); });
</script>

<template>
  <div ref="root" class="t2-trip t2-trip-variant" :class="{ 't2-trip-wx': trip.wx, 't2-trip-closed': trip.notRun }" :style="{ '--fam': trip.color }" :data-rid="trip.rid">
    <div v-if="trip.notRun" class="t2-notrun"><span class="t2-notrun-ic">&#9888;</span><div style="flex:1;min-width:0"><div class="t2-notrun-t"><span class="t2-notrun-nm" data-notrun-nm="1">{{ trip.name }}</span><span class="t2-notrun-tag">{{ tr('ไม่ออกวันนี้') }}</span><span class="t2-notrun-why">{{ trip.notRunWhy }}</span></div><div class="t2-notrun-s"><template v-if="trip.notRunLive > 0">ยังมี <b>{{ trip.notRunLive }}</b> booking ค้างอยู่บนวันนี้ — ต้องเลื่อนวันหรือยกเลิกให้เรียบร้อย</template><template v-else>เหลือแต่รายการที่ยกเลิกแล้ว (เก็บไว้เป็นประวัติ)</template></div></div></div>
    <!-- §vue7i · legacy tcxByTripBanner (ops/27): the closure's reason, note and snapshot, its counts, Move all n… and Resolve by booking -->
    <div v-if="wxBan" data-wxban="1" :style="{ background: wxBan.r.bg, border: '1.5px solid ' + wxBan.r.bd, borderRadius: '9px', padding: '10px 14px', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }">
      <span :style="{ fontSize: '20px', color: wxBan.r.fg }">{{ wxBan.r.ic }}</span>
      <div style="flex:1;min-width:220px"><div :style="{ fontSize: '13px', fontWeight: 700, color: wxBan.r.fg }">Trip cancelled · {{ wxBan.r.en }} <span style="font-weight:600">· {{ wxBan.r.th }}</span></div>
        <div :style="{ fontSize: '11px', color: wxBan.r.fg, opacity: .85, marginTop: '1px' }">{{ wxBan.sub }}</div></div>
      <span v-if="wxBan.open" style="font-size:11px;font-weight:700;background:#FBF1DF;color:#7A4300;border-radius:8px;padding:3px 8px">To resolve {{ wxBan.open }} / {{ wxBan.total }}</span>
      <button v-if="wxBan.open" data-wx="bulk" :style="{ background: '#fff', border: '1px solid ' + wxBan.r.fg, color: wxBan.r.fg, fontFamily: 'inherit', fontSize: '11.5px', fontWeight: 700, padding: '7px 11px', borderRadius: '8px', cursor: 'pointer', whiteSpace: 'nowrap' }" @click.stop="emit('wxbulk', trip.rid)">Move all {{ wxBan.open }}…</button>
      <button data-wx="panel" :style="{ background: wxBan.r.fg, color: '#fff', border: 'none', fontFamily: 'inherit', fontSize: '11.5px', fontWeight: 600, padding: '8px 14px', borderRadius: '8px', cursor: 'pointer', whiteSpace: 'nowrap' }" @click.stop="emit('wxpanel', trip.rid)">Resolve by booking</button></div>
    <div class="t2-tripcard"></div>
    <div class="t2-listcard">
      <!-- §vue7b · Boat mode's bulk bar (legacy boatSelStrip, its markup word for word). GAP / legacy bug: legacy builds this bar but never
           draws it (`${''+(boatSelStrip?'':'')}`, §btFix), so its ticks lead nowhere; here the ticked rows go to one boat -->
      <div v-if="trip.boatMode && trip.selBar" class="bkv2-boatselbar" style="display:flex;align-items:center;gap:10px;padding:8px 16px 8px 21px;background:#EAF3FB;border-top:1px solid #CFE0F2;overflow-x:auto;flex-wrap:nowrap">
        <span style="display:inline-flex;align-items:baseline;gap:8px;flex:none"><span class="bkv2-selcount" style="background:#185FA5;color:#fff;font-family:'DM Mono',monospace;font-size:22px;font-weight:700;line-height:1;border-radius:10px;padding:6px 14px;box-shadow:0 2px 6px rgba(24,95,165,.3)">{{ trip.selBar.pax }}</span><span style="color:#0C447C;font-size:13px;font-weight:700">pax</span><span style="color:#5a7290;font-size:11px;font-family:'DM Mono',monospace">· {{ trip.selBar.n }} ราย</span></span>
        <span style="color:#0C447C;font-size:12px;font-weight:700;flex:none">&#128676; จัดลงเรือ:</span>
        <select data-bm="selboat" style="border:1px solid #9FC5EC;border-radius:7px;padding:6px 9px;font-size:12px;font-family:inherit;background:#fff;font-weight:600;color:#0C447C;flex:none" @change="(e) => { const v = (e.target as HTMLSelectElement).value; if (v) emit('selAssign', trip.rid, v); }">
          <option value="">— เลือกเรือที่จะลง —</option>
          <option v-for="o in trip.selBar.options" :key="o.id" :value="o.id">{{ o.text }}</option>
        </select>
        <button style="background:transparent;border:none;color:#888;font-size:11px;cursor:pointer;font-family:inherit;white-space:nowrap;flex:none" @click.stop="emit('selClear')">ล้างที่เลือก</button>
      </div>
      <!-- §vue7d · Re-confirm mode's roll-up strip (legacy rcStrip) -->
      <div v-if="trip.rcStrip" class="t2-boatstrip" style="background:#FDFAF1" data-rc="strip"><span class="t2-boatstrip-lbl" style="color:#7A4A00">&#9989; Re-confirm</span>
        <span :style="{ fontSize: '13px', fontWeight: 700, color: trip.rcStrip.tot > 0 && trip.rcStrip.done === trip.rcStrip.tot ? '#0F6E56' : '#7A4A00' }">{{ trip.rcStrip.done }}/{{ trip.rcStrip.tot }}</span>
        <span style="font-size:11px;color:#8a8a82">ยืนยันแล้ว{{ trip.rcStrip.tot > 0 && trip.rcStrip.done === trip.rcStrip.tot ? ' · ครบ ✓' : (trip.rcStrip.tot - trip.rcStrip.done > 0 ? ' · ค้าง ' + (trip.rcStrip.tot - trip.rcStrip.done) : '') }}</span>
        <button v-if="trip.rcStrip.tot - trip.rcStrip.done > 0" data-rc="stripall" style="margin-left:auto;background:#7A4A00;color:#fff;border:none;border-radius:7px;padding:5px 12px;font-size:11px;font-weight:700;cursor:pointer;font-family:inherit" @click.stop="emit('rcAll', trip.rid)">ยืนยันทั้งหมด (list)</button>
      </div>
      <div v-if="trip.empty" class="t2-nobk t2-dep" :data-dep="trip.rid" :style="{ '--c': trip.color }">
        <span class="t2-depnm">{{ trip.name }}</span>
        <span class="t2-depmt">{{ trip.dep }}{{ trip.pier ? ' · ' + trip.pier : '' }}</span>
        <span v-for="b in trip.empty.boats" :key="b.name" class="t2-depb">{{ b.name }}<template v-if="b.cap"> <b>0/{{ b.cap }}</b></template></span>
        <span class="t2-depno">{{ trip.empty.boats.length ? 'วางเรือไว้แล้ว · ' : '' }}ยังไม่มี booking</span>
      </div>
      <div v-else class="t2-tblscroll" :style="fz">
        <table class="t2-mtbl t2-fixed" :class="{ 't2-van': trip.vanMode }">
          <colgroup>
            <col v-for="(w, j) in cols" :key="j" :style="{ width: w + 'px' }">
          </colgroup>
          <thead><tr>
            <th class="t2-vc">Voucher</th><th class="t2-ag" style="cursor:pointer;user-select:none" title="Sort by agency" @click="emit('sort', 'agency')">Agency{{ arrow('agency') }}</th><th class="t2-cu">Customer (lead)</th>
            <th class="t2-c">AD</th><th class="t2-c">CHD</th><th class="t2-c">INF</th><th class="t2-c">FOC</th>
            <th>Time</th><th v-if="trip.vanMode" class="t2-c t2-gwrap" style="color:#0C6B47;background:#DCF0E7;white-space:nowrap" :title="tr('ติ๊กแถวที่จะไปด้วยกัน แล้วกดจับกลุ่ม')">&#10003; {{ tr('กลุ่ม') }}</th><th class="t2-pk">Pickup</th><th class="t2-c">Room</th><th class="t2-zn" style="cursor:pointer;user-select:none" title="Sort by pickup area" @click="emit('sort', 'zone')">Zone{{ arrow('zone') }}</th><th>Send back</th><th v-if="!trip.vanMode">Add-on</th><th>Special request</th><template v-if="!trip.vanMode"><th>Pay</th><th class="t2-r">Total</th><th class="t2-c"></th></template>
            <th v-if="trip.boatMode" class="t2-c t2-bst" style="color:#12518F;background:#E2EEFA;white-space:nowrap">&#128676; Boat <button data-bm="auto" style="background:#185FA5;color:#fff;border:none;border-radius:5px;padding:2px 7px;font-size:9px;font-weight:700;cursor:pointer;font-family:inherit;margin-left:4px" @click.stop="emit('auto', trip.rid)">auto</button></th>
            <th v-else class="t2-c">&#128676; Boat</th>
            <th v-if="trip.rcMode" class="t2-c" style="color:#7A4A00;background:#FAEBD2;white-space:nowrap">&#9989; Re-confirm <button data-rc="all" title="ยืนยันทั้งหมด (list)" style="background:#7A4A00;color:#fff;border:none;border-radius:5px;padding:2px 7px;font-size:9px;font-weight:700;cursor:pointer;font-family:inherit;margin-left:4px" @click.stop="emit('rcAll', trip.rid)">all</button></th>
            <th v-if="trip.wx" class="t2-c" style="color:#A32D2D;background:#FBE8E4;white-space:nowrap">&#9928; Manage</th>
          </tr></thead>
          <tbody>
            <tr class="t2-pband" :class="{ off: trip.notRun }" :style="{ '--pc': trip.notRun ? '#A32D2D' : trip.color }">
              <td colspan="3" class="pl"><div class="pw"><span class="pd"></span><span class="pn" :title="trip.name">{{ trip.name }}</span><span class="pt">{{ trip.dep }}{{ trip.pier ? ' · ' + trip.pier : '' }}</span></div></td>
              <td class="pp" :class="{ z: !trip.band.ad }" data-px="ad">{{ trip.band.ad }}</td>
              <td class="pp" :class="{ z: !trip.band.chd }" data-px="chd">{{ trip.band.chd }}</td>
              <td class="pp" :class="{ z: !trip.band.inf }" data-px="inf">{{ trip.band.inf }}</td>
              <td class="pp" :class="{ z: !trip.band.foc }" data-px="foc">{{ trip.band.foc }}</td>
              <td :colspan="COLN - 7" class="pr"><div class="pw">
                <span v-if="trip.notRun" class="poff" data-pboff="1" :title="trip.notRunWhy">&#8856; {{ tr('ไม่ออกวันนี้') }}</span>
                <span v-if="compact" class="ps btc-tb" :title="tr('ที่นั่งที่ใช้ไป / ความจุเรือที่เปิดขาย')"><b>{{ trip.band.booked }}</b><span v-if="trip.band.locked > 0" class="pslk" :data-lk="trip.band.locked"><i>+</i><LockIcon /><u>{{ trip.band.locked }}</u></span>/{{ trip.band.cap }}<span v-if="trip.band.cap > 0" class="btc-tbar" :title="'จอง ' + trip.band.booked + (trip.band.locked ? ' + ล็อก ' + trip.band.locked : '') + ' / ' + trip.band.cap"><i v-for="(s, j) in BC.mkBar(trip.band.booked, trip.band.locked, trip.band.cap, trip.notRun ? '#A32D2D' : trip.color)" :key="j" :class="s.cls" :style="s.style"></i></span><em :class="trip.notRun ? 'off' : trip.band.cls">{{ trip.notRun ? 'closed' : (trip.band.free <= 0 ? 'เต็ม' : 'ว่าง ' + trip.band.free) }}</em></span>
                <span v-else class="ps" :title="tr('ที่นั่งที่ใช้ไป / ความจุเรือที่เปิดขาย')"><b>{{ trip.band.booked }}</b><span v-if="trip.band.locked > 0" class="pslk" :data-lk="trip.band.locked" :title="tr('ที่นั่งที่กันไว้ให้เอเยนต์ · ยังไม่ถูกนับเป็น booking')"><i>+</i>&#128274;<u>{{ trip.band.locked }}</u></span>/{{ trip.band.cap }}<em :class="trip.notRun ? 'off' : trip.band.cls">{{ trip.notRun ? 'closed' : (trip.band.free <= 0 ? 'full' : trip.band.free + ' free') }}</em></span>
                <span v-if="trip.band.seatPax !== trip.band.booked" class="pb ptot" :title="tp('ลูกค้าจอยที่ยืนยันแล้ว {0} คน', trip.band.seatPax) + ' · ' + tr('ที่นั่งที่ใช้ไป: หัก No-show/CXL หน้าท่า · รวมใบรออนุมัติที่กันที่ไว้')">{{ tr('รวม') }} {{ trip.band.seatPax }} pax</span>
                <span v-if="trip.band.nBoats" class="pb">{{ trip.band.nBoats }} boat{{ trip.band.nBoats === 1 ? '' : 's' }}</span>
                <span v-if="trip.lk && trip.lk.pend > 0" class="plk ppd" :title="tr('ล็อกที่รอที่ว่าง · ยังไม่คอนเฟิร์ม ไม่กันที่นั่ง')">&#9203; Pending {{ trip.lk.pend }}</span>
                <span v-if="trip.lk && trip.lk.holds.length" class="plk" style="background:#F3EBFA;color:#53207A;border-color:#DCC7EE" :title="tr('เรือที่กันไว้ทั้งลำให้เอเยนต์ · ไม่อยู่ในพูลขายที่นั่งแล้ว')">&#9973; {{ tp('กันไว้ {0} ลำ', trip.lk.holds.length) }} &middot; {{ trip.lk.boatSeats }} {{ tr('ที่') }}</span>
                <span v-if="trip.band.cap > 0 && trip.band.booked + trip.band.locked - trip.band.cap > 0" class="pover">&#9888; {{ tp('ล็อกเกิน {0} ที่', trip.band.booked + trip.band.locked - trip.band.cap) }}</span>
              </div></td>
            </tr>
            <template v-if="trip.pend.rows.length">
              <tr class="t2-pnband"><td :colspan="COLN"><div class="zw"><span class="zkind">&#9203; {{ tr('รออนุมัติ') }}</span><span class="zsub"><b>{{ trip.pend.rows.length }}</b> booking &middot; <b>{{ trip.pend.pax }}</b> pax &middot; {{ tr('ยังไม่นับในยอดของทริป') }} &middot; {{ tr('ยังไม่เข้าใบงานรถ/เรือ') }}</span></div></td></tr>
              <tr v-for="p in trip.pend.rows" :key="'p' + p.key" class="t2-row t2-pnrow" :data-rid="trip.rid" style="cursor:pointer" @click="emit('open', p.bkKey)">
                <td class="t2-vc"><span class="pnvc">{{ p.voucher }}</span></td>
                <td><span class="pnag">{{ p.agent }}</span></td>
                <td class="t2-cu"><span class="pncu">{{ p.lead }}</span><span class="pnwhy" :title="whyText(p.why)">{{ whyText(p.why) }}</span></td>
                <td v-for="k in (['ad', 'chd', 'inf', 'foc'] as const)" :key="k" class="t2-c t2-mono"><template v-if="p.pax[k]">{{ p.pax[k] }}</template><span v-else class="t2-dim">0</span></td>
                <td class="t2-mono"><template v-if="p.time">{{ p.time }}</template><span v-else class="t2-dim">&mdash;</span></td>
                <td v-if="trip.vanMode" class="t2-c"><span class="t2-dim">&mdash;</span></td>
                <td class="t2-pk"><span v-if="p.pickup" class="pnclip" :title="p.pickup">{{ p.pickup }}</span><span v-else class="t2-dim">&mdash;</span></td>
                <td class="t2-c"><span class="t2-dim">&mdash;</span></td>
                <td><span v-if="p.zone" class="t2-zonetag" :title="p.zone">{{ p.zone }}</span><span v-else class="t2-dim">&mdash;</span></td>
                <td><span class="t2-dim">&mdash;</span></td>
                <td v-if="!trip.vanMode" class="t2-req" :class="{ 'btc-rq': compact }"><span class="t2-dim">&mdash;</span></td>
                <td class="t2-req" :class="{ 'btc-rq': compact }"><span class="t2-dim">&mdash;</span></td>
                <!-- §vue7n · legacy §btPendRow's last cells: holds its seats or not (bkPendHoldsSeat), the trip's amount, VC, and ✓ อนุมัติ
                     (Van mode: View + ✓ in the last cell) · the approve is the approvals tab's (approvals/approveFlow.ts) -->
                <template v-if="!trip.vanMode">
                  <td><span class="pnhold" :class="{ no: !p.held }" :title="p.held ? tr('ที่นั่งถูกกันไว้ระหว่างรออนุมัติ · นับอยู่ในที่นั่งที่ใช้ไปแล้วของทริป') : tr('ที่นั่งเกิน cap อยู่แล้ว จึงไม่ถูกกันไว้')"><template v-if="p.held"><template v-if="compact"><LockIcon />{{ tr('กันที่นั่งไว้') }}</template><template v-else>&#128274; {{ tr('กันที่นั่งไว้') }}</template></template><template v-else>{{ tr('ไม่กันที่นั่ง') }}</template></span></td>
                  <td class="t2-r t2-mono">&#3647;{{ fmtTHB(p.total) }}</td>
                  <td class="t2-c"><button class="t2-vcbtn" :title="'Voucher · ' + tr('ดูรายละเอียด')" aria-label="Voucher" @click.stop="emit('open', p.bkKey)">VC</button></td>
                </template>
                <td class="t2-c"><div v-if="trip.vanMode" class="pnacts"><button class="pnbtn" :title="tr('ดูรายละเอียด')" @click.stop="emit('open', p.bkKey)">View</button><button class="pnbtn ok" :title="tr('อนุมัติ')" @click.stop="emit('approve', p.key)">&#10003;</button></div>
                  <div v-else class="pnacts"><button class="pnbtn ok pnapp" :title="tr('อนุมัติ · แถวจะย้ายลงไปอยู่ใน manifest')" @click.stop="emit('approve', p.key)">&#10003; {{ tr('อนุมัติ') }}</button></div></td>
                <td v-if="trip.rcMode" class="t2-c"><span class="t2-dim">&mdash;</span></td>
                <td v-if="trip.wx" class="t2-c"><span class="t2-dim">&mdash;</span></td>
              </tr>
            </template>
            <!-- §vue7m · legacy §btLkOne / §bkLockRow: one row per whole-boat hold, then per seat lock still holding (or pending) seats that day;
                 ยืนยัน N / ปล่อย N are real (ops/30's commands); §vue7n · จัดการ opens the lock window / the hold window (locks/LockWindows.vue) -->
            <template v-if="trip.lk && (trip.lk.rows.length || trip.lk.holds.length)">
              <tr class="t2-zgap t2-lkgap"><td :colspan="COLN"></td></tr>
              <tr v-for="h in trip.lk.holds" :key="'bl' + h.id" class="t2-row t2-lrow" :data-rid="trip.rid" :data-bl="h.id" :style="{ '--lc': h.c, '--lci': h.ci }">
                <td class="t2-vc"><span class="lkcode" :title="h.code" style="display:block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">&#9973; {{ h.code }}</span></td>
                <td><span class="lkwho" :style="{ background: h.c, color: h.ink }">{{ h.nm }}</span></td>
                <td class="t2-cu"><span class="lkwait">{{ tr('ล็อกเรือทั้งลำ · ยังไม่ยืนยัน') }}</span><span style="display:inline-block;background:#F3EBFA;color:#53207A;border:1px solid #DCC7EE;border-radius:5px;padding:1px 7px;font-size:10.5px;font-weight:700;margin-left:6px">&#9973; {{ h.boat }} &middot; {{ h.cap }}</span></td>
                <td v-for="k in 4" :key="k" class="t2-c"><span class="t2-dim">{{ DASH }}</span></td>
                <td><span v-if="h.od" class="lkrule lkover" :title="tr('เลยวันที่ตั้งไว้แล้ว แต่เรือยังถูกกันทั้งลำ')">&#9888; {{ tr('เลยกำหนด') }}</span><span v-else-if="h.expiry" class="lkrule" :title="tr('หมดอายุ') + ' ' + h.expiry" style="display:inline-block;max-width:100%;white-space:normal;line-height:1.35">{{ tr('หมดอายุ') }} {{ h.expiry }}</span><span v-else class="t2-dim">{{ DASH }}</span></td>
                <td v-if="trip.vanMode" class="t2-c"><span class="t2-dim">{{ DASH }}</span></td>
                <td class="t2-pk"><span class="lkwait lkclip" :title="h.story">{{ h.story }}</span><span v-if="h.note" class="lknote" style="display:block;white-space:normal;overflow-wrap:anywhere;font-size:11px;line-height:1.45;color:#53207A;margin-top:2px">&#128221; {{ h.note }}</span></td>
                <td class="t2-c"><span class="t2-dim">{{ DASH }}</span></td><td><span class="t2-dim">{{ DASH }}</span></td><td><span class="t2-dim">{{ DASH }}</span></td>
                <td v-if="!trip.vanMode" class="t2-req"><span class="t2-dim">{{ DASH }}</span></td>
                <td class="t2-req"><span class="lkwait">{{ tr('รอยืนยันจำนวนหัว') }}</span></td>
                <template v-if="!trip.vanMode"><td><span class="lkhold" style="background:#F3EBFA;color:#53207A">&#9973; {{ tr('กันทั้งลำ') }}</span></td><td class="t2-r"><span class="t2-dim">{{ DASH }}</span></td>
                  <td class="t2-c lkact"><button class="lkgo" :title="tr('จัดการล็อกเรือ · แก้ไข / เหมาลำ / ปล่อยลำ')" @click.stop="emit('lkhold', h.id)">{{ tr('จัดการ') }}</button></td></template>
                <td class="t2-c"><span class="t2-dim">{{ DASH }}</span></td>
                <td v-if="trip.rcMode" class="t2-c"><span class="t2-dim">{{ DASH }}</span></td>
                <td v-if="trip.wx" class="t2-c"><span class="t2-dim">{{ DASH }}</span></td>
              </tr>
              <tr v-for="l in trip.lk.rows" :key="'lk' + l.id" class="t2-row t2-lrow" :class="{ 't2-lpend': !(l.held > 0) }" :data-rid="trip.rid" :data-lk="l.id" :style="{ '--lc': l.c, '--lci': l.ci }">
                <td class="t2-vc"><span class="lkcode"><template v-if="compact"><LockIcon />{{ l.code }}</template><template v-else>&#128274; {{ l.code }}</template></span></td>
                <td><span class="lkwho" :style="{ background: l.c, color: l.ink }">{{ l.nm }}</span></td>
                <td class="t2-cu"><span class="lkwait">{{ l.held > 0 ? tr('ล็อกที่นั่ง · ยังไม่ส่งชื่อ') : tr('รอที่ว่าง · ยังไม่คอนเฟิร์ม') }}</span><span v-if="l.pd" class="lkpd" :data-lkpd="l.id" :title="tp('ขอไว้ {0} ที่ · ยังไม่ได้ที่ {1}', l.qty, l.pd) + ' · ' + tr('ไม่กันที่นั่ง ดึงไปจองไม่ได้')">&#9203; Pending {{ l.pd }}</span><span v-if="l.kids" class="lkkid" :class="{ pd: l.kidPd === l.kids }" :title="tr('กรุ๊ปย่อย') + ' · ' + l.kidTip">&#8627; {{ tp('{0} กรุ๊ป', l.kids) }}<template v-if="l.kidPd"> &middot; &#9203;{{ l.kidPd }}</template></span></td>
                <td class="t2-c"><b class="lkq" :class="{ z: !(l.held > 0) }">{{ l.held }}</b></td>
                <td v-for="k in 3" :key="k" class="t2-c"><span class="t2-dim">{{ DASH }}</span></td>
                <td><span v-if="l.od" class="lkrule lkover" :title="tr('เลยเวลาที่ตั้งไว้แล้ว แต่ที่นั่งยังถูกกันอยู่') + ' · ' + l.cut">&#9888; {{ tr('เลยกำหนด') }}</span><span v-else-if="l.cut" class="lkrule">{{ l.cut }}</span><span v-else class="t2-dim">{{ DASH }}</span></td>
                <td v-if="trip.vanMode" class="t2-c"><span class="t2-dim">{{ DASH }}</span></td>
                <td class="t2-pk"><span class="lkwait lkclip" :title="l.story">{{ l.story }}</span></td>
                <td class="t2-c"><span class="t2-dim">{{ DASH }}</span></td><td><span class="t2-dim">{{ DASH }}</span></td><td><span class="t2-dim">{{ DASH }}</span></td>
                <td v-if="!trip.vanMode" class="t2-req"><span class="t2-dim">{{ DASH }}</span></td>
                <td class="t2-req"><span class="lkwait">{{ tr('รอ rooming list') }}</span></td>
                <template v-if="!trip.vanMode"><td><span v-if="l.held > 0" class="lkhold"><template v-if="compact"><LockIcon />{{ tr('กันไว้') }}</template><template v-else>&#128274; {{ tr('กันไว้') }}</template></span><span v-else class="lkhold lkpdh">&#9203; {{ tr('รอที่ว่าง') }}</span></td><td class="t2-r"><span class="t2-dim">{{ DASH }}</span></td>
                  <td class="t2-c lkact"><button v-if="l.pdCan > 0" class="lkgo lkpdgo" :data-lkpdgo="l.id" :title="tp('มีที่ว่างแล้ว {0} ที่ · กดเพื่อดันเข้าเป็นล็อกจริง', l.pdCan)" @click.stop="emit('lkconfirm', l.id)">{{ tr('ยืนยัน') }} {{ l.pdCan }}</button><button v-if="l.od" class="lkgo lkrel" :title="tr('คืนที่นั่งของรอบนี้เข้า pool')" @click.stop="emit('lkrelease', l.id)">{{ tr('ปล่อย') }} {{ l.held }}</button><button class="lkgo" :title="tr('จัดการล็อก · เพิ่มกรุ๊ปย่อย / ปล่อย') + (l.kids ? ' · ' + tr('กรุ๊ปย่อย') + ': ' + l.kidTip : '')" @click.stop="emit('lkmanage', l.id)">{{ tr('จัดการ') }}</button></td></template>
                <td class="t2-c"><span class="t2-dim">{{ DASH }}</span></td>
                <td v-if="trip.rcMode" class="t2-c"><span class="t2-dim">{{ DASH }}</span></td>
                <td v-if="trip.wx" class="t2-c"><span class="t2-dim">{{ DASH }}</span></td>
              </tr>
              <tr v-if="trip.body.length" class="t2-zgap t2-lkgap"><td :colspan="COLN"></td></tr>
            </template>
            <template v-for="(x, i) in trip.body" :key="i">
              <!-- §vue7k · Layer (legacy §btLayer): a spacer between two zone cards -->
              <tr v-if="lyOf(i).spBefore" class="ly-sp"><td :colspan="COLN"></td></tr>
              <tr v-if="x.kind === 'zband' && x.charter" class="t2-zband t2-zband-ch" :class="lyOf(i).cls" :style="lyOf(i).style"><td :colspan="COLN"><div class="zw">
                <span class="zkind" :style="layer ? 'display:none' : undefined">{{ tr('เหมาลำ') }}</span><span class="znm">&#128676; CHARTER</span>
                <span class="zsub">{{ x.bookings }} booking &middot; {{ x.pax }} pax<template v-if="x.cbd">{{ ' ' }}<span class="zpx">({{ x.cbd }})</span></template> &middot; {{ tr('ทั้งลำ') }}</span><span v-if="qrZone(i)" class="t2-qr t2-qrsum" :class="qrZone(i)!.cls" :title="qrZone(i)!.title"><svg viewBox="0 0 12 12" width="11" height="11" style="display:block;flex:none"><path fill="none" stroke="currentColor" stroke-width="1.4" d="M1 1h3.6v3.6H1zM7.4 1H11v3.6H7.4zM1 7.4h3.6V11H1z" /><path fill="currentColor" d="M7 7h2v2H7zM9.4 9.4H11V11H9.4zM9.4 7H11v1.4H9.4zM7 9.6h1.4V11H7z" /></svg>{{ qrZone(i)!.text }}</span>
                <span v-if="x.boats.length" class="zboats"><span v-for="(b, j) in x.boats" :key="j" class="zb"><b>&#128676; {{ b.name }}</b><s>{{ b.text }}</s></span></span>
                <span v-if="lyOf(i).zr" class="ly-zr"><span v-for="(z, j) in lyOf(i).zr" :key="j" :class="{ w: z.w }">{{ z.t }}</span></span>
              </div></td></tr>
              <tr v-else-if="x.kind === 'zband'" class="t2-zband" :class="lyOf(i).cls" :style="lyOf(i).style"><td :colspan="COLN" :style="{ '--zc': x.color }"><div class="zw">
                <span class="zkind" :style="layer ? 'display:none' : undefined">{{ tr('โซน') }}</span><span class="znm">{{ x.label }}</span><span class="zsub">{{ x.bookings }} booking &middot; {{ x.pax }} pax</span><span v-if="qrZone(i)" class="t2-qr t2-qrsum" :class="qrZone(i)!.cls" :title="qrZone(i)!.title"><svg viewBox="0 0 12 12" width="11" height="11" style="display:block;flex:none"><path fill="none" stroke="currentColor" stroke-width="1.4" d="M1 1h3.6v3.6H1zM7.4 1H11v3.6H7.4zM1 7.4h3.6V11H1z" /><path fill="currentColor" d="M7 7h2v2H7zM9.4 9.4H11V11H9.4zM9.4 7H11v1.4H9.4zM7 9.6h1.4V11H7z" /></svg>{{ qrZone(i)!.text }}</span>
                <span v-if="lyOf(i).zr" class="ly-zr"><span v-for="(z, j) in lyOf(i).zr" :key="j" :class="{ w: z.w }">{{ z.t }}</span></span>
              </div></td></tr>
              <!-- §vue7c · Van mode's group bar (legacy §vgBar, tr.vgb): handle · กรุ๊ป N · seats · van · pickup time · return van · driver · actions.
                   The van / time / return van / ✕ / ↻ / Save and the drag are real (vanWrites.ts); §vue7f: the driver boxes and + จุดแวะ too
                   (editWrites.ts); §vue7g: ⤴ Upgrade ทั้งคัน and ↩ its undo too (upgWrites.ts) -->
              <tr v-else-if="x.kind === 'vgb'" class="vgb" :class="[vgb(x).vid ? 'on' : 'off', { 'grp-dropinto': over === vgb(x).g, 'grp-dragging': drag && drag.g === vgb(x).g && drag.gk === vgb(x).gk }, lyOf(i).cls]" :style="lyOf(i).style"
                :data-grp="vgb(x).g" :data-gk="vgb(x).gk" :data-sid="vgb(x).sid" @dragover="(e) => dragOver(e, vgb(x))" @dragleave="over = 0" @drop="(e) => drop(e, vgb(x))">
                <td :colspan="COLN" :style="'padding:0;background:' + vgb(x).bg + ';' + (vgb(x).vid ? '' : 'border-top:2px solid #E05B5B;border-left:2px solid #E05B5B;border-right:2px solid #E05B5B')">
                <div class="vgb-in" :style="{ '--vc': vgb(x).color, background: vgb(x).bg }">
                  <span class="grp-grab" draggable="true" :title="tr('ลากเพื่อสลับลำดับกรุ๊ป · ลำดับนี้ทั้งทีมเห็นเหมือนกันและอยู่ถาวร')" @dragstart="(e) => dragStart(e, vgb(x))" @dragend="dragEnd" @click.stop>&#8942;&#8942;</span><span class="vgb-g" :title="vgb(x).vid ? '' : tr('ยังไม่เลือกรถ')">{{ tr('กรุ๊ป') }} {{ vgb(x).g }}</span>
                  <span class="vgb-n" :title="vgb(x).n + ' booking · ' + vgb(x).gseat + (vgb(x).cap ? '/' + vgb(x).cap : '') + ' pax' + (vgb(x).stopSeats ? ' · ' + tr('ลูกค้า') + ' ' + vgb(x).gpax + ' + ' + tr('ติดรถ') + ' ' + vgb(x).stopSeats : '')"><span class="vgb-cap" :class="{ over: vgb(x).over }"><b>{{ vgb(x).gseat }}</b><template v-if="vgb(x).cap"><i>/{{ vgb(x).cap }}</i><em><s :style="{ width: vgb(x).capPct + '%' }"></s></em></template><i v-else> pax</i></span><span class="vgb-bk">{{ vgb(x).n }} booking<template v-if="vgb(x).stopSeats"> · <span style="color:#0E7490;font-weight:700">+{{ vgb(x).stopSeats }} {{ tr('ติดรถ') }}</span></template></span></span>
                  <span class="vgb-f v" :class="vgb(x).vid ? 'sel' : 'need'" :title="vgb(x).vid ? tr('รถของกรุ๊ปนี้') : (vgb(x).noPool ? tr('ยังไม่มีรถจัดให้โปรแกรมนี้ · จัดในตารางเดือน') : tr('ยังไม่เลือกรถ · เลือกทีหลังได้'))" @click.stop><VanIcon :k="vgb(x).vid ? 'van' : 'warn'" />
                    <select data-vg="van" @click.stop @change="(e) => emit('vset', vgb(x), val(e))"><option v-for="o in vgb(x).vanOpts" :key="o.value" :value="o.value" :selected="o.selected" :disabled="o.disabled">{{ o.text }}</option></select></span>
                  <span class="vgb-f t" :title="tr('ตั้งเวลารับให้ทุกแถวในกรุ๊ป (ปรับรายโรงแรมได้ที่คอลัมน์เวลา)')" @click.stop><VanIcon k="clock" /><input data-vg="time" type="text" :value="vgb(x).ctime" :placeholder="tr('เวลารับ')" @click.stop @input="(e) => emit('vtime', vgb(x), val(e), false)" @change="(e) => emit('vtime', vgb(x), val(e), true)"></span>
                  <span class="vgb-f r" :class="{ set: !!vgb(x).rvid }" :title="tr('รถขากลับ (ถ้าต่างจากขาไป)')" @click.stop><VanIcon k="ret" />
                    <select data-vg="ret" @click.stop @change="(e) => emit('vret', vgb(x), val(e))"><option v-for="o in vgb(x).retOpts" :key="o.value" :value="o.value" :selected="o.selected">{{ o.text }}</option></select></span>
                  <!-- §vue7f · the driver of the day (legacy vanJobsSetDriver → ops/35 PUT /operations/van-days/{date}/{van}, typed key by key, 700 ms) -->
                  <span v-if="vgb(x).driver" class="vgb-f d" :title="tr('คนขับวันนี้ของรถคันนี้ — เชื่อมกับใบงานรถ (แก้ที่ไหนก็อัปเดตอีกที่)')" data-vg="driver" @click.stop><VanIcon k="user" /><input class="dn" :value="vgb(x).drvDay.driver" :placeholder="vgb(x).driver!.driver || tr('คนขับ')" @input="(e) => emit('drv', vgb(x).vid, 'driver', val(e))"><i class="sep"></i><input class="dp" :value="vgb(x).drvDay.phone" :placeholder="vgb(x).driver!.phone || tr('เบอร์')" @input="(e) => emit('drv', vgb(x).vid, 'phone', val(e))"><template v-if="vgb(x).driver!.partner"><i class="sep"></i><input class="dl" :value="vgb(x).drvDay.plate" :placeholder="vgb(x).driver!.plate && vgb(x).driver!.plate !== '-' ? vgb(x).driver!.plate : tr('ทะเบียน')" :title="tr('ทะเบียนรถวันนี้ (รถร่วม)')" @input="(e) => emit('drv', vgb(x).vid, 'plate', val(e))"></template><span v-if="vgb(x).drvDay.driver || vgb(x).drvDay.phone || vgb(x).drvDay.plate" style="font-size:9px" :title="tr('อัปเดตแล้ว')">&#128204;</span></span>
                  <span v-else class="vgb-f d dis" :title="tr('คนขับผูกกับรถ · เลือกรถก่อน')"><VanIcon k="user" /><span>{{ tr('เลือกรถก่อน') }}</span></span>
                  <span v-if="vgb(x).conf.length" :title="'รถปนกันในกรุ๊ป: ' + vgb(x).conf.join(' / ') + ' — เลือกรถใหม่ให้ทั้งกรุ๊ปเป็นคันเดียว มิฉะนั้นใบงานจะส่งคนผิดคัน'" style="display:inline-flex;align-items:center;gap:5px;background:#F3E0F7;color:#7A1FA2;border:1px solid #D9A8E8;border-radius:999px;padding:3px 11px;font-size:11px;font-weight:800;white-space:nowrap">&#9888; รถปนกัน: {{ vgb(x).conf.join(' / ') }}</span>
                  <span class="vgb-act">
                    <button v-if="vgb(x).vid" type="button" class="vgb-b" data-vg="stop" :title="tr('เพิ่มจุดแวะที่ไม่ใช่ลูกค้า · ไกด์ติดรถ หรือแวะเอาของ')" @click.stop="emit('stopNew', trip.rid, vgb(x).sid, vgb(x).g)"><VanIcon k="plus" />{{ tr('จุดแวะ') }}{{ vgb(x).stopN ? ' (' + vgb(x).stopN + ')' : '' }}</button>
                    <span v-else class="vgb-b dis" :title="tr('จุดแวะผูกกับรถ · เลือกรถให้กรุ๊ปนี้ก่อน แล้วปุ่มนี้จะกดได้')"><VanIcon k="plus" />{{ tr('จุดแวะ') }}</span>
                    <span class="vgb-seg"><button v-if="vgb(x).undoFrom" type="button" class="up" data-upgvan="undo" :title="tr('ทั้งคันนี้ย้ายมาจาก') + ' ' + vgb(x).undoFrom + ' · ' + tr('กดเพื่อย้ายกลับทั้งคัน')" @click.stop="emit('vundo', vgb(x))">&#8617; {{ tr('ยกเลิก Upgrade') }}</button><button v-else type="button" class="up" data-upgvan="go" :title="tr('Upgrade ทั้งคัน') + ' · ' + tr('ย้ายทุกใบในกรุ๊ปนี้ไปโปรแกรมอื่น · รถคันเดิม ลำดับรับเดิม')" @click.stop="emit('vupg', vgb(x))"><VanIcon k="up" /></button><button v-if="vgb(x).hasSeq" type="button" data-vg="seq" :title="tr('เรียงตามเวลา · ล้างลำดับที่ตั้งเอง')" @click.stop="emit('vseq', vgb(x))"><VanIcon k="sort" /></button><span v-else class="dis" :title="tr('เรียงตามเวลาอยู่แล้ว')"><VanIcon k="sort" /></span></span>
                    <button type="button" class="vgb-x" data-vg="x" :title="tr('ยกเลิกกรุ๊ปนี้ (booking กลับไปยังไม่จัด)')" @click.stop="emit('vdisband', vgb(x))"><VanIcon k="x" /></button>
                    <button type="button" class="vgb-sv" data-vg="save" :title="tr('บันทึก · ถ้าติ๊กแถวไว้จะจัดลำดับตามที่ติ๊ก')" @click.stop="emit('vsave')"><VanIcon k="chk" />Save</button></span>
                </div></td></tr>
              <tr v-else-if="x.kind === 'grp'" :data-grp="x.g" :class="lyOf(i).cls" :style="lyOf(i).style"><td :colspan="COLN" style="padding:7px 12px" :style="{ background: x.color + '14' }">
                <div style="display:flex;align-items:center;gap:11px;flex-wrap:wrap">
                  <span v-if="x.retName" style="font-size:10px;font-weight:700;color:#0F6E56;letter-spacing:.02em">รับ</span>
                  <span v-if="x.vanName" style="display:inline-flex;align-items:center;gap:7px;color:#fff;border-radius:999px;padding:4px 13px 4px 5px;font-size:12px;font-weight:700;white-space:nowrap" :style="{ background: x.color }"><span style="width:19px;height:19px;border-radius:50%;background:rgba(255,255,255,.28);display:flex;align-items:center;justify-content:center;font-size:10px;font-family:'DM Mono',monospace">{{ x.g }}</span>{{ x.vanName }}</span>
                  <span v-else style="display:inline-flex;align-items:center;gap:7px;background:#fff;color:#9a8f88;border:1px dashed #cfc8c0;border-radius:999px;padding:4px 13px 4px 5px;font-size:12px;font-weight:700;white-space:nowrap"><span style="width:19px;height:19px;border-radius:50%;background:#EEEDE8;color:#7a7870;display:flex;align-items:center;justify-content:center;font-size:10px;font-family:'DM Mono',monospace">{{ x.g }}</span>ยังไม่เลือกรถ</span>
                  <span v-if="x.retName" style="display:inline-flex;align-items:center;gap:6px;background:#FBF0E0;color:#9A5B00;border-radius:999px;padding:4px 12px;font-size:12px;font-weight:700;white-space:nowrap">↩ กลับ {{ x.retName }}</span>
                  <span v-if="x.plate || x.driver || x.phone" style="display:inline-flex;align-items:center;gap:13px;flex-wrap:wrap">
                    <span v-if="x.plate" style="display:inline-flex;align-items:center;gap:4px"><span style="font-size:9px;color:#a3a39b;text-transform:uppercase;letter-spacing:.03em">ทะเบียน</span><b style="font-weight:700;color:#3a3a36;font-family:'DM Mono',monospace">{{ x.plate }}</b><span v-if="x.plateOv" title="อัปเดตวันนี้" style="font-size:9px;margin-left:2px">&#128204;</span></span>
                    <span v-if="x.driver" style="display:inline-flex;align-items:center;gap:4px"><span style="font-size:9px;color:#a3a39b;text-transform:uppercase;letter-spacing:.03em">คนขับ</span><b style="font-weight:700;color:#3a3a36">{{ x.driver }}</b><span v-if="x.drvOv" title="อัปเดตวันนี้" style="font-size:9px;margin-left:2px">&#128204;</span></span>
                    <a v-if="x.phone" :href="'tel:' + x.phone" style="display:inline-flex;align-items:center;gap:4px;text-decoration:none;color:#185FA5" @click.stop><span style="font-size:11px">&#128222;</span><b style="font-weight:700;font-family:'DM Mono',monospace">{{ x.phone }}</b></a>
                  </span>
                  <!-- §vue7k · Compact (legacy groupNoPickup): how many rows of the group have no pickup -->
                  <span v-if="compact && BC.noPickupAfter(trip.body, i)" class="btc-gnp">&#9679; ไม่มีจุดรับ {{ BC.noPickupAfter(trip.body, i) }}</span>
                  <span style="margin-left:auto;font-size:11px;color:#8a8a82;font-family:'DM Mono',monospace;white-space:nowrap">{{ x.head }}<span v-if="x.stopSeats" style="color:#0E7490;font-weight:600"> ({{ tr('ลูกค้า') }} {{ x.gpax }} + {{ tr('ติดรถ') }} {{ x.stopSeats }})</span>{{ x.gtime ? ' · ' + x.gtime : '' }}</span>
                  <!-- §vue7f · legacy _vsBtn: + จุดแวะ (N) on a group with a van (the stop form, editWrites.ts), else the dashed "เลือกรถก่อน" -->
                  <button v-if="x.vid" type="button" data-vg="stop" :title="tr('เพิ่มจุดแวะที่ไม่ใช่ลูกค้า · ไกด์ติดรถ หรือแวะเอาของ')" style="background:#fff;border:1px solid #B3DAE6;color:#0E7490;border-radius:7px;padding:3px 10px;font-size:10.5px;font-weight:700;cursor:pointer;font-family:inherit;white-space:nowrap" @click.stop="emit('stopNew', trip.rid, x.sid, x.g)">+ {{ tr('จุดแวะ') }}{{ x.stopN ? ' (' + x.stopN + ')' : '' }}</button>
                  <span v-else :title="tr('จุดแวะผูกกับรถ · เลือกรถให้กรุ๊ปนี้ก่อน แล้วปุ่มนี้จะกดได้')" style="background:#FAFAF8;border:1px dashed #D9D7D0;color:#A9A7A0;border-radius:7px;padding:3px 10px;font-size:10.5px;font-weight:600;cursor:not-allowed;white-space:nowrap">+ {{ tr('จุดแวะ') }} · {{ tr('เลือกรถก่อน') }}</span>
                </div></td></tr>
              <!-- §vue7f · a van stop under its group (legacy _vsGrpRows): not a booking, so the four pax cells are dashes; แก้ opens the stop form -->
              <tr v-else-if="x.kind === 'stop'" class="t2-row t2-vsrow" :class="lyOf(i).cls" :style="lyOf(i).style" :data-rid="trip.rid" :data-vs="x.s.id">
                <td class="t2-vc"><span class="vstag">{{ x.s.kindIc }} {{ tr('จุดแวะ') }}</span></td>
                <td><span class="t2-dim">&mdash;</span></td>
                <td class="t2-cu"><span class="vswho">{{ x.s.label }}</span><span class="vskind">{{ x.s.kindTxt }}</span><span v-if="x.s.seats" class="vsseat" :title="tr('คนติดรถกินที่นั่งรถ แต่ไม่ลงเรือ')">{{ tp('{0} ที่นั่ง', x.s.seats) }}</span><span v-if="x.s.leg" class="vsleg" :style="{ background: x.s.leg.bg, color: x.s.leg.c }" :title="tr('ขาที่รถต้องแวะจุดนี้')">{{ x.s.leg.ic }} {{ x.s.leg.t }}</span></td>
                <td v-for="k in 4" :key="k" class="t2-c"><span class="t2-dim">&mdash;</span></td>
                <td class="t2-mono"><template v-if="x.s.time">{{ x.s.time }}</template><span v-else class="t2-dim">&mdash;</span></td>
                <td v-if="trip.vanMode" class="t2-c"><span class="t2-dim">&mdash;</span></td>
                <td class="t2-pk"><span class="pnclip" :title="x.s.place">{{ x.s.place }}</span></td>
                <td class="t2-c"><span class="t2-dim">&mdash;</span></td>
                <td><span v-if="x.s.area" class="t2-zonetag" :title="x.s.area">{{ x.s.area }}</span><span v-else class="t2-dim">&mdash;</span></td>
                <td><span class="t2-dim">&mdash;</span></td>
                <td v-if="!trip.vanMode" class="t2-req" :class="{ 'btc-rq': compact }"><span class="t2-dim">&mdash;</span></td>
                <td class="t2-req" :class="{ 'btc-rq': compact }" :title="compact && x.s.note ? x.s.note : undefined"><span v-if="x.s.note" class="vsnote">{{ x.s.note }}</span><span v-else class="t2-dim">&mdash;</span></td>
                <template v-if="!trip.vanMode"><td><span class="t2-dim">&mdash;</span></td><td class="t2-r"><span class="t2-dim">&mdash;</span></td>
                  <td class="t2-c"><button class="vsbtn" data-vs="edit" :title="tr('แก้ไขจุดแวะ')" @click.stop="emit('stopEdit', x.s.id)">{{ tr('แก้') }}</button></td></template>
                <td class="t2-c"><button v-if="trip.vanMode" class="vsbtn" data-vs="edit" :title="tr('แก้ไขจุดแวะ')" @click.stop="emit('stopEdit', x.s.id)">{{ tr('แก้') }}</button><span v-else class="t2-dim">&mdash;</span></td>
                <td v-if="trip.rcMode" class="t2-c"><span class="t2-dim">&mdash;</span></td>
                <td v-if="trip.wx" class="t2-c"><span class="t2-dim">&mdash;</span></td>
              </tr>
              <template v-else-if="x.kind === 'unhd'">
                <tr class="t2-unhd" :class="lyOf(i).cls" :style="lyOf(i).style"><td :colspan="COLN"><span class="t">&#9888; {{ tr('ยังไม่จัดรถ') }}</span><span class="n">{{ x.n }} booking · {{ x.pax }} pax</span><span class="m">{{ tr('ลูกค้าจะไม่มีรถไปรับ — จับเข้ากลุ่มหรือเลือกรถก่อนปิดวัน') }}</span><span v-if="x.hint" class="h">{{ tr('เลือกรถในช่องรถของแถวด้านล่าง') }}</span><button v-else type="button" class="b" @click.stop="emit('vanmode')">{{ tr('จัดรถให้ใบนี้') }} &rarr;</button></td></tr>
              </template>
              <tr v-else-if="x.kind === 'ownhd'" class="t2-ownhd" :class="lyOf(i).cls" :style="lyOf(i).style"><td :colspan="COLN" style="background:#F5F2FB;box-shadow:inset 4px 0 0 #5B289A;padding:6px 12px;font-size:12px;color:#5B289A"><b>&#128694; {{ tr('เดินทางเองที่ท่า') }}</b> <span style="font-size:11px;opacity:.85">{{ x.n }} booking · {{ x.pax }} pax · {{ tr('ไม่ต้องจัดรถ') }}</span></td></tr>
              <tr v-else-if="x.kind === 'ovnhd'" class="t2-ownhd" :class="lyOf(i).cls" :style="lyOf(i).style"><td :colspan="COLN" style="background:#F5F2FB;box-shadow:inset 4px 0 0 #5B289A;padding:6px 12px;font-size:12px;color:#5B289A"><b>&#8617; {{ tr('รับกลับจากเกาะ (OVN)') }}</b> <span style="font-size:11px;opacity:.85">{{ x.n }} booking · {{ x.pax }} pax · {{ tr('ไม่มีรถไปรับ · ต้องจัดรถไปส่ง') }}</span></td></tr>
              <tr v-else-if="x.kind === 'sp'" class="t2-unsp" :class="lyOf(i).cls" :style="lyOf(i).style"><td :colspan="COLN"></td></tr>
              <tr v-else-if="x.kind === 'chgap'" class="t2-chgap" :class="lyOf(i).cls" :style="lyOf(i).style"><td :colspan="COLN"></td></tr>
              <tr v-else-if="x.kind === 'zgap'" class="t2-zgap" :class="lyOf(i).cls" :style="lyOf(i).style"><td :colspan="COLN"></td></tr>
              <!-- §vue7b · Boat mode's per-boat header (legacy _boatHdrRow): the rows on no boat, else the boat's day load and ✕ ถอดทั้งลำ -->
              <tr v-else-if="x.kind === 'boathd' && !bhd(x).id" data-bhd="" :class="lyOf(i).cls" :style="lyOf(i).style"><td :colspan="COLN" style="background:#FFF7E6;box-shadow:inset 4px 0 0 #E6A23C;padding:6px 12px"><span style="font-weight:700;font-size:12px;color:#9A6B00">&#9888; ยังไม่จัดเรือ</span> <span style="font-size:11px;color:#9A6B00">{{ bhd(x).n }} ราย · {{ bhd(x).pax }} pax — เลือกเรือในคอลัมน์ Boat</span></td></tr>
              <tr v-else-if="x.kind === 'boathd'" :data-bhd="bhd(x).id" :class="[{ 'btc-bb': compact }, lyOf(i).cls]" :style="lyOf(i).style"><td :colspan="COLN" :style="{ background: bhd(x).color + '1A', boxShadow: 'inset 4px 0 0 ' + bhd(x).color, padding: '6px 12px' }">
                <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
                  <span :style="{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 700, fontSize: '12px', color: bhd(x).color }"><span :style="{ width: '19px', height: '19px', borderRadius: '50%', background: bhd(x).color, color: '#fff', fontSize: '9px', fontWeight: 700, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontFamily: '\'DM Mono\',monospace' }">{{ bhd(x).initials }}</span>&#128676; {{ bhd(x).name }}</span>
                  <span style="font-size:11px;color:#6a6a64">{{ bhd(x).n }} booking{{ bhd(x).xZone ? ' · ' + bhd(x).pax + ' โซนนี้' : '' }} · <b :style="{ color: bhd(x).over ? '#A32D2D' : bhd(x).color }">{{ bhd(x).dayPax }}{{ bhd(x).cap ? '/' + bhd(x).cap : '' }} pax</b><template v-if="bhd(x).over"> <span style="color:#A32D2D;font-weight:700">เกิน {{ bhd(x).dayPax - bhd(x).cap }}</span></template></span>
                  <button v-if="bhd(x).n" type="button" class="t2-bclr" data-bm="clear" :title="tr('ถอดเรือลำนี้ออกจากทุก booking ของรอบนี้ (ทุกโซน) · กลับไปเป็นยังไม่จัดเรือ')" @click.stop="emit('clear', bhd(x).id, trip.rid)">&#10005; {{ tr('ถอดทั้งลำ') }}</button>
                </div></td></tr>
              <template v-else-if="rowOf(x)">
                <tr :class="[rowOf(x)!.cls, rowOf(x)!.tm ? 't2-full' : '', lyOf(i).cls, lkHit(rowOf(x)!) ? 't2-lkhit' : '']" :style="[rowOf(x)!.style, lyOf(i).style]" :data-al="rowOf(x)!.key" :data-bk="rowOf(x)!.bkKey" style="cursor:pointer" @click="emit('open', rowOf(x)!.bkKey)">
                  <td>
                    <template v-if="rowOf(x)!.voucher">
                      <span v-if="rowOf(x)!.voucher!.split" class="t2-mono t2-vch" :title="rowOf(x)!.voucher!.text + ' · แยกรับหลายจุด (บุคกิ้งเดียวกัน)'" :style="{ color: rowOf(x)!.voucher!.color, fontWeight: 800, border: '1px solid ' + rowOf(x)!.voucher!.color + '55', background: rowOf(x)!.voucher!.color + '12', borderRadius: '5px', padding: '1px 5px' }">&#128279; {{ rowOf(x)!.voucher!.text }}</span>
                      <span v-else class="t2-mono t2-vch" :class="vqr(rowOf(x)!)" :data-tmqrv="rowOf(x)!.tm ? rowOf(x)!.bkId : undefined" :title="rowOf(x)!.voucher!.text">{{ rowOf(x)!.voucher!.text }}</span>
                    </template>
                    <span v-else class="t2-dim">—</span>
                    <div v-if="rowOf(x)!.b2c" style="margin-top:3px"><span style="background:#E6F7F9;color:#0E7D8A;font-size:9px;font-weight:700;padding:1px 6px;border-radius:4px;letter-spacing:.03em">Love Andaman</span></div>
                    <!-- §vue7o · §btNxVc: a Ranong row's other-trip chip sits under the VC, the day only (legacy bkOtherTripsChip(…, true); its popup is legacy's) -->
                    <div v-if="rowOf(x)!.tm && rowOf(x)!.nxt" class="t2-vnx"><span class="t2-nxt t2-nxp" :data-nxt="rowOf(x)!.nxt!.date"><i>{{ rowOf(x)!.nxt!.arr }}</i><span>{{ nxDay(rowOf(x)!.nxt!.date || '') }}</span><b v-if="rowOf(x)!.nxt!.more">+{{ rowOf(x)!.nxt!.more }}</b></span></div>
                  </td>
                  <td class="t2-ag" :style="rowOf(x)!.agent ? 'padding:0' : ''">
                    <!-- §vue7i · a Love Andaman (b2c_) booking: legacy's agency tab (laAgencyTabStyle / laAgencyTabInner(22, {tile: 40})); the click opens the same colour popover -->
                    <div v-if="rowOf(x)!.agent && rowOf(x)!.b2c" data-agcol="b2c" class="la-agtab" :title="'Love Andaman · ' + tr('ขายเอง (B2C)') + ' · ' + tr('คลิกเปลี่ยนสีประจำเอเยนต์ (ใช้ที่หน้าอื่น)')" style="display:flex;max-width:190px;align-items:center;gap:8px;overflow:hidden;box-sizing:border-box;border:1px solid #E6E8EE;border-radius:8px;margin:2px 3px;padding:0 8px 0 0;box-shadow:0 1px 2px rgba(11,30,91,.08);cursor:pointer" @click.stop="emit('agcolor', rowOf(x)!, $event)"><span aria-hidden="true" :style="'flex:none;width:41px;height:40px;background:url(' + LOGO + ') left center/cover no-repeat'"></span><span style="display:flex;flex-direction:column;justify-content:center;min-width:0;text-align:left;overflow:hidden"><b style="font:900 12px/1.1 'Arial Black','Helvetica Neue',Arial,sans-serif;letter-spacing:.06em;color:#03114E;white-space:nowrap">LOVE ANDAMAN</b><i style="font:italic 400 8.5px/1.25 'Segoe UI','Helvetica Neue',Arial,sans-serif;color:#555;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">Your experience, Our Passion</i></span></div>
                    <!-- §vue7m · §salesDim: another salesperson's booking on a sales login (legacy t2-agother) -->
                    <div v-else-if="rowOf(x)!.agOther" class="t2-agother" :title="tr('Agent ของเซลล์คนอื่น')">{{ tr('Agent อื่น') }}</div>
                    <div v-else-if="rowOf(x)!.agent" data-agcol="1" :class="{ 'btc-ag': compact }" :title="rowOf(x)!.agent!.name + ' · ' + tr('คลิกเปลี่ยนสี · Alt+คลิก = สีอัตโนมัติ')" :style="{ '--agc': compact ? rowOf(x)!.agent!.color : undefined, background: rowOf(x)!.agent!.color, color: rowOf(x)!.agent!.ink, margin: '2px 3px', padding: '11px 11px', borderRadius: '8px', fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '180px', boxShadow: '0 1px 2px rgba(0,0,0,.10)' }" @click.stop="emit('agcolor', rowOf(x)!, $event)">{{ rowOf(x)!.agent!.name }}</div>
                    <span v-else class="t2-agency">{{ rowOf(x)!.agentText }}</span>
                  </td>
                  <td class="t2-cu" :class="{ 't2-tgcell': !!rowOf(x)!.tog }">
                    <template v-if="rowOf(x)!.tog"><span class="t2-tog fl" :style="{ '--tgc': rowOf(x)!.tog }" :data-tog="rowOf(x)!.bkKey">&#128101; Together</span>{{ ' ' }}</template>
                    <!-- §vue7n · legacy's lead on its re-confirm colour (Compact: a bar, btc-rc) and the 🚶 self-arrive tag -->
                    <span v-if="rowOf(x)!.rcLead" class="t2-lead" :class="{ 'btc-rc': compact }" :style="{ '--rcc': compact ? rowOf(x)!.rcLead!.c : undefined, background: rowOf(x)!.rcLead!.c, color: rowOf(x)!.rcLead!.ink, padding: '1px 7px', borderRadius: '5px' }" :title="rowOf(x)!.lead + ' · Re-confirm: ' + rowOf(x)!.rcLead!.label">{{ rowOf(x)!.lead }}</span><span v-else class="t2-lead" :title="rowOf(x)!.lead">{{ rowOf(x)!.lead }}</span><span v-if="rowOf(x)!.self" :title="rowOf(x)!.self!.title" style="background:#F3E8FF;color:#5B289A;font-size:8px;font-weight:700;padding:1px 5px;border-radius:3px;letter-spacing:.04em;margin-left:4px;cursor:help">🚶 {{ rowOf(x)!.self!.text }}</span><span v-if="rowOf(x)!.ck" :class="rowOf(x)!.ck!.cls" :title="rowOf(x)!.ck!.title">{{ rowOf(x)!.ck!.text }}</span><span v-for="d in tagsOf(tags || {}, [rowOf(x)!.bkId, rowOf(x)!.bkKey])" :key="d.lk" class="t2-drawn" :style="{ background: d.c, color: d.ink }" :title="tr('ที่นั่งใบนี้ดึงมาจากล็อกของ') + ' ' + d.nm + ' ' + tp('{0} ที่', d.q)"><template v-if="compact"><LockIcon />{{ d.nm }}</template><template v-else>&#128274; {{ d.nm }}</template></span>{{ ' ' }}
                    <RanongLine v-if="rowOf(x)!.tm" :bk-id="rowOf(x)!.bkId" :open="!!rn.open[tmKey(rowOf(x)!)]" :more="rowOf(x)!.more" @toggle="rn.open[tmKey(rowOf(x)!)] = !rn.open[tmKey(rowOf(x)!)]" />
                    <div v-else-if="rowOf(x)!.nxt" class="t2-cul2">
                      <button v-if="rowOf(x)!.more" class="t2-more" @click.stop="openPax[rowOf(x)!.key] = !openPax[rowOf(x)!.key]"><span style="display:inline-block">▾</span> +{{ rowOf(x)!.more }}</button>
                      <span v-else-if="rowOf(x)!.leadOnly" class="t2-dim t2-leadonly">lead only</span>
                      <span class="t2-nxt" :data-nxt="rowOf(x)!.nxt!.text"><i>{{ rowOf(x)!.nxt!.arr }}</i><span>{{ rowOf(x)!.nxt!.text }}</span><b v-if="rowOf(x)!.nxt!.more">+{{ rowOf(x)!.nxt!.more }}</b></span>
                    </div>
                    <template v-else>
                      <button v-if="rowOf(x)!.more" class="t2-more" @click.stop="openPax[rowOf(x)!.key] = !openPax[rowOf(x)!.key]"><span style="display:inline-block">▾</span> +{{ rowOf(x)!.more }}</button>
                      <span v-else-if="rowOf(x)!.leadOnly" class="t2-dim t2-leadonly">lead only</span>
                    </template>
                  </td>
                  <td v-for="k in (['ad', 'chd', 'inf', 'foc'] as const)" :key="k" class="t2-c t2-mono" :class="{ 't2-dim': rowOf(x)!.splitPax && !rowOf(x)!.pax[k], 'btc-fc': compact && !rowOf(x)!.splitPax && !!rowOf(x)!.ckLeft && rowOf(x)!.ckLeft![k] != null }"
                    :style="rowOf(x)!.splitPax && rowOf(x)!.pax[k] ? (k === 'foc' ? 'color:#A32D2D;font-weight:700' : 'color:#5B289A;font-weight:700') : ''"
                    :title="rowOf(x)!.ckLeft && rowOf(x)!.ckLeft![k] != null ? 'จองมา ' + rowOf(x)!.pax[k] + ' · เดินทางจริง ' + rowOf(x)!.ckLeft![k] : undefined">
                    <template v-if="rowOf(x)!.splitPax">{{ rowOf(x)!.pax[k] || 0 }}</template>
                    <!-- §vue7e · who travelled, the booked heads struck under it (legacy §check-in ckPaxLeft, the server's aboard.left) -->
                    <!-- §vue7k · Compact (legacy oneLine §btcJongRed): the number and the booked heads in one box, the tag floating after it (red) -->
                    <span v-else-if="compact && rowOf(x)!.ckLeft && rowOf(x)!.ckLeft![k] != null" class="btc-lnum"><span :style="{ color: rowOf(x)!.ckLeft![k] ? '#A32D2D' : '#c8c6be', fontWeight: 700 }">{{ rowOf(x)!.ckLeft![k] }}</span><div class="btc-ft bk" :title="'จองมา ' + rowOf(x)!.pax[k]" style="font-size:9px;color:#c2c0b7;line-height:1.1;margin-top:1px;text-decoration:line-through">{{ rowOf(x)!.pax[k] }}</div></span>
                    <template v-else-if="rowOf(x)!.ckLeft && rowOf(x)!.ckLeft![k] != null"><span :style="{ color: rowOf(x)!.ckLeft![k] ? '#A32D2D' : '#c8c6be', fontWeight: 700 }">{{ rowOf(x)!.ckLeft![k] }}</span><div style="font-size:9px;color:#c2c0b7;line-height:1.1;margin-top:1px;text-decoration:line-through">{{ rowOf(x)!.pax[k] }}</div></template>
                    <template v-else-if="rowOf(x)!.pax[k]"><span v-if="k === 'foc'" style="color:#A32D2D">{{ rowOf(x)!.pax[k] }}</span><template v-else>{{ rowOf(x)!.pax[k] }}</template></template>
                    <span v-else class="t2-dim">0</span>
                  </td>
                  <td class="t2-mono t2-tm">
                    <template v-if="rowOf(x)!.time.kind === 'ovnh'"><span class="t2-ovnh">{{ rowOf(x)!.time.text }}</span><span class="t2-ovnh2">{{ rowOf(x)!.time.sub }}</span></template>
                    <span v-else-if="rowOf(x)!.time.kind === 'ovnleg'" style="color:#8a5500;font-weight:600">{{ rowOf(x)!.time.text }}</span>
                    <span v-else-if="rowOf(x)!.time.kind === 'self'" style="color:#5B289A;font-weight:700" title="ขาไปลูกค้ามาเองที่ท่าเรือ · ไม่มีรถไปรับ">{{ rowOf(x)!.time.text }}</span>
                    <input v-else-if="rowOf(x)!.vm && rowOf(x)!.vm!.time" data-vr="time" type="text" :value="rowOf(x)!.vm!.time!.value" :placeholder="rowOf(x)!.vm!.time!.placeholder" :title="rowOf(x)!.vm!.time!.title"
                      style="border:1px solid var(--border);border-radius:6px;padding:2px 5px;font-size:10px;font-family:'DM Mono',monospace;width:98px;box-sizing:border-box"
                      @click.stop @input="(e) => emit('rtime', rowOf(x)!, val(e), false)" @change="(e) => emit('rtime', rowOf(x)!, val(e), true)">
                    <template v-else-if="rowOf(x)!.time.kind === 'final'"><div :class="{ 'btc-mv': compact && !!rowOf(x)!.time.orig }" :title="compact && rowOf(x)!.time.orig ? 'เวลาเดิม ' + rowOf(x)!.time.orig : undefined" style="font-weight:700;color:#0F6E56;line-height:1.25">{{ rowOf(x)!.time.text }}</div><div v-if="rowOf(x)!.time.orig" :class="{ 'btc-was': compact }" style="font-size:9px;color:#b0b0a8;line-height:1.25;text-decoration:line-through" title="เวลารับเดิมก่อนแก้">{{ rowOf(x)!.time.orig }}</div></template>
                    <template v-else>{{ rowOf(x)!.time.text }}</template>
                    <div v-if="rowOf(x)!.vanChips.length" style="margin-top:4px;display:flex;flex-wrap:wrap;gap:3px"><span v-for="(c, j) in rowOf(x)!.vanChips" :key="j" :style="'display:inline-flex;align-items:center;gap:3px;background:#EFEDE6;color:#8a877e;font-size:9.5px;font-weight:700;padding:1px 6px;border-radius:5px;white-space:nowrap;' + (c.van ? '' : 'border:1px dashed #cfc8c0')">&#128656; {{ c.text }}</span></div>
                  </td>
                  <!-- §vue7c · Van mode's group cell (legacy bookingV2VanCellHTML): ✓ tick · group chip · return van · ✂ (§vue7f: the split dialog, VanSplitDialog) / รวม -->
                  <td v-if="trip.vanMode && rowOf(x)!.vm" class="t2-c t2-gwrap" style="background:#F3FBF7">
                    <template v-if="rowOf(x)!.vm!.cell.kind === 'nt'"><span style="font-size:10px;color:#8a8a82;font-style:italic">self-arrive</span><div v-if="ntCell(rowOf(x)!).ret" style="display:inline-flex;align-items:center;gap:4px;margin-left:4px"><select data-vr="ntret" :title="ntCell(rowOf(x)!).ret!.title"
                      :style="'border:1px solid ' + (ntCell(rowOf(x)!).ret!.cur ? '#C7B8E8' : '#D9534A') + ';border-radius:6px;padding:1px 4px;font-size:9.5px;font-family:inherit;background:#fff;color:' + (ntCell(rowOf(x)!).ret!.cur ? '#534AB7' : '#A32D2D') + ';max-width:84px;padding:1px 0 1px 2px'"
                      @click.stop @change="(e) => emit('rret', rowOf(x)!, 0, val(e))"><option v-for="o in ntCell(rowOf(x)!).ret!.opts" :key="o.value" :value="o.value" :selected="o.selected">{{ o.text }}</option></select></div></template>
                    <div v-else style="display:flex;align-items:center;gap:4px;justify-content:center;flex-wrap:nowrap;white-space:nowrap">
                      <span data-vr="tick" title="เลือกเพื่อจับกลุ่ม" :style="'display:inline-flex;width:16px;height:16px;border-radius:4px;cursor:pointer;align-items:center;justify-content:center;font-size:11px;flex:none;' + (vCell(rowOf(x)!).sel ? 'background:#185FA5;color:#fff' : 'border:1.5px solid #C9CDD4;color:transparent')" @click.stop="emit('vtick', vCell(rowOf(x)!).key)">&#10003;</span>
                      <span v-if="vCell(rowOf(x)!).g" :title="'กรุ๊ป ' + vCell(rowOf(x)!).chip" :style="{ fontSize: '10px', fontWeight: 700, padding: '1px 6px', borderRadius: '5px', background: vCell(rowOf(x)!).chipBg, color: vCell(rowOf(x)!).chipFg, whiteSpace: 'nowrap', maxWidth: '88px', overflow: 'hidden', textOverflow: 'ellipsis' }">{{ vCell(rowOf(x)!).chip }}</span>
                      <span v-else style="font-size:10px;color:#c4c2ba">—</span>
                      <select v-if="vCell(rowOf(x)!).ret" data-vr="ret" title="รถขากลับ · ว่างไว้ = กลับคันเดิมของกรุ๊ป"
                        :style="'border:1px solid ' + (vCell(rowOf(x)!).ret!.cur ? '#C7B8E8' : '#e3e0d9') + ';border-radius:6px;padding:1px 4px;font-size:9.5px;font-family:inherit;background:#fff;color:' + (vCell(rowOf(x)!).ret!.cur ? '#534AB7' : '#a8a59e') + ';max-width:46px;width:46px;padding:1px 0 1px 2px'"
                        @click.stop @change="(e) => emit('rret', rowOf(x)!, vCell(rowOf(x)!).ret!.partIdx, val(e))"><option v-for="o in vCell(rowOf(x)!).ret!.opts" :key="o.value" :value="o.value" :selected="o.selected">{{ o.text }}</option></select>
                      <button v-if="vCell(rowOf(x)!).split === 'one'" data-vr="split" title="แยกคนขึ้นหลายคัน (เช่น 16 = 12 + 4)" style="font-size:9px;color:#5B289A;background:#F3EFFB;border:1px solid #D9CEF0;border-radius:5px;padding:1px 6px;cursor:pointer;font-family:inherit;white-space:nowrap" @click.stop="emit('vsplit', rowOf(x)!)">&#9986;</button>
                      <span v-else-if="vCell(rowOf(x)!).split === 'first'" style="display:inline-flex;gap:4px"><button data-vr="split" title="แยกเพิ่มอีกคัน" style="font-size:9px;color:#5B289A;background:#F3EFFB;border:1px solid #D9CEF0;border-radius:5px;padding:1px 6px;cursor:pointer;font-family:inherit" @click.stop="emit('vsplit', rowOf(x)!)">&#9986;+</button><button data-vr="unsplit" title="รวมกลับเป็นก้อนเดียว" style="font-size:9px;color:#A32D2D;background:#fff;border:1px solid #E6C9C3;border-radius:5px;padding:1px 6px;cursor:pointer;font-family:inherit" @click.stop="emit('vunsplit', rowOf(x)!)">รวม</button></span>
                    </div>
                  </td>
                  <td class="t2-pk" :title="compact ? (rowOf(x)!.pickup.kind === 'none' ? 'ไม่มีจุดรับ' : rowOf(x)!.pickup.text + (rowOf(x)!.pickup.back ? ' ↩ ส่งกลับ: ' + rowOf(x)!.pickup.back : '')) : undefined">
                    <span v-if="rowOf(x)!.pickup.kind === 'split'" class="t2-pickcell" style="color:#5B289A;font-weight:600">{{ rowOf(x)!.pickup.text }}</span>
                    <span v-else-if="rowOf(x)!.pickup.kind === 'ovnleg'" class="t2-pickcell" style="color:#8a5500;font-weight:600">{{ rowOf(x)!.pickup.text }}</span>
                    <template v-else-if="rowOf(x)!.pickup.kind === 'self'"><span class="t2-pickcell" style="color:#5B289A;font-weight:700" title="ขาไปลูกค้ามาเองที่ท่าเรือ · ไม่มีรถไปรับ">{{ rowOf(x)!.pickup.text }}</span><div v-if="rowOf(x)!.pickup.back" style="font-size:10px;color:#8a8a82;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" :title="'ขากลับรถส่งที่ ' + rowOf(x)!.pickup.back">&#8617; ส่งกลับ: {{ rowOf(x)!.pickup.back }}</div></template>
                    <span v-else-if="rowOf(x)!.pickup.kind === 'hotel'" class="t2-pickcell" :title="rowOf(x)!.pickup.text">{{ rowOf(x)!.pickup.text }}</span>
                    <span v-else class="t2-needpickup" :class="{ 'btc-np': compact }" :title="tr('ยังไม่ได้ระบุจุดรับ · กดแก้ไขเพื่อเพิ่ม')">{{ compact && /no pickup/i.test(rowOf(x)!.pickup.text) ? 'ไม่มีจุดรับ' : rowOf(x)!.pickup.text }}</span>
                    <div v-if="rowOf(x)!.unvan" class="t2-unvan"><span class="nv">&#128652; {{ tr('ยังไม่มีรถ') }}</span><button type="button" class="pk" @click.stop="emit('vanmode')">+ {{ tr('เลือกรถ') }}</button></div>
                  </td>
                  <td class="t2-c"><span v-if="rowOf(x)!.room" class="t2-mono t2-room" :title="'ห้อง ' + rowOf(x)!.room">{{ rowOf(x)!.room }}</span><span v-else class="t2-dim">—</span></td>
                  <td>
                    <!-- §vue7g · legacy _zp: the booking's own area opens the pickup-zone picker (editors who may edit bookings) -->
                    <span v-if="rowOf(x)!.zp && canEdit" class="t2-zonepick" :title="tr('กดเพื่อเปลี่ยนโซนรับ')" @click.stop="(e) => emit('zone', rowOf(x)!, e.currentTarget as HTMLElement)"><span v-if="rowOf(x)!.zone" class="t2-zonetag" :style="rowOf(x)!.zone!.raw ? 'background:#F4F3EF;color:#8A887F;font-style:italic' : ''" :title="rowOf(x)!.zone!.text">{{ rowOf(x)!.zone!.text }}</span><span v-else class="t2-dim">&mdash;</span></span>
                    <template v-else>
                    <span v-if="rowOf(x)!.zone" class="t2-zonetag" :data-lend="rowOf(x)!.zone!.lend ? '1' : undefined"
                      :style="(rowOf(x)!.zone!.raw ? 'background:#F4F3EF;color:#8A887F;font-style:italic' : '') + (rowOf(x)!.zone!.lend ? (rowOf(x)!.zone!.raw ? ';opacity:.8' : 'opacity:.62;font-style:italic') : '')" :title="rowOf(x)!.zone!.text">{{ rowOf(x)!.zone!.text }}</span>
                    <span v-else class="t2-dim">&mdash;</span>
                    </template>
                  </td>
                  <td class="t2-sbk" :class="{ 'btc-sbx': compact && !!rowOf(x)!.sendBack?.place && !rowOf(x)!.sendBack?.chip && rowOf(x)!.sendBack!.warn, 'btc-fc': compact && !!rowOf(x)!.sendBack?.place && !rowOf(x)!.sendBack?.chip && rowOf(x)!.sendBack!.warn }"
                    :title="compact && rowOf(x)!.sendBack?.place && !rowOf(x)!.sendBack?.chip && rowOf(x)!.sendBack!.warn ? [rowOf(x)!.sendBack!.ovn, rowOf(x)!.sendBack!.place, '⚠ รถกลับ'].filter(Boolean).join(' ') : undefined">
                    <!-- §vue7k · Compact (legacy oneLine): the "not arranged" warning becomes a floating ⚠ รถกลับ tag; hover shows the long text and the same-van button -->
                    <template v-if="compact && rowOf(x)!.sendBack && rowOf(x)!.sendBack!.place && !rowOf(x)!.sendBack!.chip && rowOf(x)!.sendBack!.warn">
                      <span v-if="rowOf(x)!.sendBack!.ovn" style="display:inline-block;font-size:10px;font-weight:700;color:#5B289A;background:#EDE7FB;border-radius:8px;padding:3px 10px;white-space:nowrap">{{ rowOf(x)!.sendBack!.ovn }}</span>
                      <span class="t2-sb" :title="rowOf(x)!.sendBack!.place">{{ rowOf(x)!.sendBack!.place }}</span>
                      <br>{{ ' ' }}<span class="btc-ft ret" title="ส่งกลับคนละที่กับตอนรับ · ยังไม่จัดรถกลับ"><span class="s">⚠ รถกลับ</span><span class="x">ยังไม่จัดรถกลับ ·</span><span class="t2-rb x btc-fa" data-vr="same" :style="'background:' + (trip.vanMode ? '#EAF1FA' : '#EFE7D6') + ';color:' + (trip.vanMode ? '#2C5F94' : '#8A6A1A') + ';white-space:nowrap;cursor:pointer;font-weight:700'" :title="trip.vanMode ? 'รถขาไปพากลับเอง ไปส่งจุดใหม่ (ไม่ต้องจัดรถคันอื่น)' : 'เปิดโหมด Van ก่อนถึงจะจัดรถกลับได้ · คลิกเพื่อเข้าโหมด Van'" @click.stop="trip.vanMode ? emit('same', rowOf(x)!, true) : emit('vanmode')">↩ ใช้คันเดิม</span></span>
                    </template>
                    <template v-else-if="rowOf(x)!.sendBack">
                      <span v-if="rowOf(x)!.sendBack!.ovn" style="display:inline-block;font-size:10px;font-weight:700;color:#5B289A;background:#EDE7FB;border-radius:8px;padding:3px 10px;white-space:nowrap">{{ rowOf(x)!.sendBack!.ovn }}</span>
                      <template v-if="rowOf(x)!.sendBack!.place"><span class="t2-sb" :title="rowOf(x)!.sendBack!.place">{{ rowOf(x)!.sendBack!.place }}</span>
                        <span v-if="rowOf(x)!.sendBack!.chip && rowOf(x)!.sendBack!.chip!.same" class="t2-rtft" data-vr="sameoff" :style="{ background: rowOf(x)!.sendBack!.chip!.bg, cursor: 'pointer' }" :title="trip.vanMode ? 'รถขาไปพากลับ · ส่งจุดใหม่ · คลิกเพื่อยกเลิก' : 'เปิดโหมด Van ก่อนถึงจะจัดรถกลับได้ · คลิกเพื่อเข้าโหมด Van'" @click.stop="trip.vanMode ? emit('same', rowOf(x)!, false) : emit('vanmode')">{{ rowOf(x)!.sendBack!.chip!.text }}</span>
                        <span v-else-if="rowOf(x)!.sendBack!.chip" class="t2-rtft" :style="{ background: rowOf(x)!.sendBack!.chip!.bg }">{{ rowOf(x)!.sendBack!.chip!.text }}</span>
                        <template v-else-if="rowOf(x)!.sendBack!.warn"><br><span class="t2-rb" style="background:#FBE3E1;color:#C0392B;font-weight:700;white-space:nowrap" title="ส่งกลับคนละที่กับตอนรับ · ยังไม่จัดรถกลับ">⚠ ยังไม่จัดรถกลับ</span> <span class="t2-rb" data-vr="same" :style="'background:' + (trip.vanMode ? '#EAF1FA' : '#EFE7D6') + ';color:' + (trip.vanMode ? '#2C5F94' : '#8A6A1A') + ';white-space:nowrap;cursor:pointer;font-weight:700'" :title="trip.vanMode ? 'รถขาไปพากลับเอง ไปส่งจุดใหม่ (ไม่ต้องจัดรถคันอื่น)' : 'เปิดโหมด Van ก่อนถึงจะจัดรถกลับได้ · คลิกเพื่อเข้าโหมด Van'" @click.stop="trip.vanMode ? emit('same', rowOf(x)!, true) : emit('vanmode')">↩ กลับคันเดิม{{ trip.vanMode ? '' : ' (เปิด Van)' }}</span></template>
                      </template>
                    </template>
                    <span v-else class="t2-dim">—</span>
                  </td>
                  <template v-if="trip.vanMode"></template>
                  <td v-else-if="rowOf(x)!.second" class="t2-req" :class="{ 'btc-rq': compact }"></td>
                  <td v-else class="t2-req"><div class="t2-addoncell"><div class="t2-addoncell-badges"><span v-for="(b, j) in rowOf(x)!.addons" :key="j" class="t2-rb" :title="b.title" :style="{ background: b.bg, color: b.fg }">{{ b.text }}</span><template v-for="(c, j) in rowOf(x)!.mchips" :key="'m' + j"><span v-if="c.kind === 'fee'" class="t2-rb" :data-mc="c.kind" :title="c.title" :style="{ background: c.bg, color: c.fg }">{{ c.text }}</span><span v-else class="t2-rb" :data-mc="c.kind" :title="c.title" :style="{ background: c.bg, color: c.fg, cursor: 'pointer' }" @click.stop="c.kind === 'upgrade' ? emit('upsale', rowOf(x)!.bkId) : emit('extra', rowOf(x)!.bkId)">{{ c.kind === 'upgrade' ? '⬆ ' : '' }}<span style="display:inline-block;max-width:50px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;vertical-align:bottom">{{ c.short }}</span>{{ c.tail }}</span></template></div><div class="t2-addoncell-acts"><button class="t2-addbtn" data-add="extra" style="color:var(--ink-soft);font-weight:700" :title="tr('เพิ่ม extra วันเดินทาง (ขายหน้างาน)')" @click.stop="emit('extra', rowOf(x)!.bkId)">+</button><button class="t2-addbtn t2-addbtn-up" data-add="upsale" :title="tr('อัพเกรด/ขายเพิ่มหน้างาน')" @click.stop="emit('upsale', rowOf(x)!.bkId)">&#11014;</button></div></div></td>
                  <td class="t2-req" :class="{ 'btc-rq': compact }" :title="reqTitle(rowOf(x)!)">
                    <div v-if="rowOf(x)!.req.moved" class="t2-movedin">{{ rowOf(x)!.req.moved }}</div>
                    <div v-if="rowOf(x)!.req.tb" class="t2-movedin" data-tb="1" style="background:#FFF1DE;color:#7A4300;border-color:#F0C37A;cursor:pointer" :title="rowOf(x)!.req.tb!.title" @click.stop="emit('tb', rowOf(x)!)">{{ rowOf(x)!.req.tb!.text }}</div>
                    <div v-if="rowOf(x)!.req.split" class="t2-altpick">{{ rowOf(x)!.req.split }}</div>
                    <div v-if="rowOf(x)!.req.badges.length" class="t2-rbwrap"><span v-for="(b, j) in rowOf(x)!.req.badges" :key="j" class="t2-rb" :style="{ background: b.bg, color: b.fg }">{{ b.text }}</span></div>
                    <div v-if="rowOf(x)!.req.allergy" class="t2-allerg" :title="'Allergy: ' + rowOf(x)!.req.allergy">Allergy: {{ rowOf(x)!.req.allergy }}</div>
                    <div v-if="rowOf(x)!.req.note" class="t2-note" :title="rowOf(x)!.req.note">{{ rowOf(x)!.req.note }}</div>
                    <span v-if="!rowOf(x)!.req.moved && !rowOf(x)!.req.tb && !rowOf(x)!.req.split && !rowOf(x)!.req.badges.length && !rowOf(x)!.req.allergy && !rowOf(x)!.req.note" class="t2-dim">—</span>
                  </td>
                  <template v-if="trip.vanMode"></template>
                  <td v-else-if="rowOf(x)!.second"></td>
                  <!-- §vue7d · the Pay cell (legacy bookingV2PayChip + COT + cash reschedule, then the floating upgrade chip bkUpgPayChip 'fl'), money.ts ·
                       §vue7e: the chip opens the pay window (PayDialog.vue, payDialog.ts) -->
                  <td v-else-if="rowOf(x)!.money" :class="{ 't2-pyc': !!rowOf(x)!.money!.upg }"><div class="t2-paywrap">
                    <span v-for="(c, j) in rowOf(x)!.money!.chips" :key="j" class="t2-pay" :data-lk="c.lk ? '1' : undefined" :style="{ background: c.bg, color: c.fg, border: '1px solid ' + c.bd, fontWeight: 600, cursor: c.click ? 'pointer' : undefined, marginLeft: c.lk && !c.click ? '3px' : undefined }" :title="c.title" @click.stop="c.click && emit('pay', rowOf(x)!)">{{ c.text }}</span>
                    <span v-if="rowOf(x)!.money!.cot" class="t2-cot" title="Cash on tour · เก็บเงินสดวันเดินทาง">{{ rowOf(x)!.money!.cot }}</span>
                    <span v-if="rowOf(x)!.money!.resch" data-mc="resch" style="display:inline-block;font-size:10px;font-weight:700;color:#0F6E56;background:#E1F5EE;border:1px solid #BFE3CC;border-radius:7px;padding:2px 8px;white-space:nowrap" :title="rowOf(x)!.money!.resch!.title">{{ rowOf(x)!.money!.resch!.text }}</span>
                  </div><span v-if="rowOf(x)!.money!.upg" class="t2-upgpay fl" data-upgnote="1" :title="rowOf(x)!.money!.upg!.title" :style="{ background: rowOf(x)!.money!.upg!.bg }">{{ rowOf(x)!.money!.upg!.text }}</span></td>
                  <td v-else></td>
                  <template v-if="trip.vanMode"></template>
                  <td v-else-if="rowOf(x)!.second" class="t2-r t2-mono t2-dim" title="รวมอยู่ในแถวจุดหลัก">&#8629;</td>
                  <td v-else class="t2-r t2-mono" :class="{ 'btc-fc': compact && !!rowOf(x)!.money?.paid && !!dueOf(rowOf(x)!.money!.paid!.bal) }" :title="compact && rowOf(x)!.money?.paid ? paidTitle(rowOf(x)!.money!.paid!) : undefined">&#3647;{{ fmtTHB(rowOf(x)!.total) }}<div v-if="rowOf(x)!.money && rowOf(x)!.money!.paid" data-mc="paid" :class="{ 'btc-paid': compact }" :title="paidTitle(rowOf(x)!.money!.paid!)" style="font-size:10.5px;line-height:1.35;margin-top:2px;white-space:normal"><span :style="{ whiteSpace: 'nowrap', color: rowOf(x)!.money!.paid!.paid > 0 ? '#0F6E56' : '#9a988f' }">จ่าย &#3647;{{ fmtTHB(rowOf(x)!.money!.paid!.paid) }}</span> · <span style="white-space:nowrap"><span v-if="rowOf(x)!.money!.paid!.bal > 0" style="color:#A32D2D">ค้าง &#3647;{{ fmtTHB(rowOf(x)!.money!.paid!.bal) }}</span><span v-else style="color:#0F6E56">ครบ</span></span><template v-if="rowOf(x)!.money!.paid!.multi">{{ ' ' }}<span style="color:#9a988f;white-space:nowrap">(ใบรวม)</span></template><template v-if="rowOf(x)!.money!.paid!.order">{{ ' ' }}<span style="color:#9a988f;white-space:nowrap">(ทั้งออเดอร์ {{ rowOf(x)!.money!.paid!.order }} รายการ)</span></template></div><span v-if="compact && rowOf(x)!.money && rowOf(x)!.money!.paid && dueOf(rowOf(x)!.money!.paid!.bal)" class="btc-ft due" :title="paidTitle(rowOf(x)!.money!.paid!)">{{ dueOf(rowOf(x)!.money!.paid!.bal) }}</span></td>
                  <template v-if="trip.vanMode"></template>
                  <td v-else-if="rowOf(x)!.second" class="t2-c"></td>
                  <td v-else class="t2-c"><button class="t2-vcbtn" :title="'Voucher · ' + tr('ดูรายละเอียด booking')" aria-label="Voucher" @click.stop="emit('open', rowOf(x)!.bkKey)">VC</button></td>
                  <!-- §vue7b · Boat mode's cell (legacy baBoatCellHTML): the tick, then the picker button with ⤴ / ⇆, a boat part's chip, or a charter's chips -->
                  <td v-if="trip.boatMode" class="t2-c t2-bst" style="background:#F4F9FE" :class="{ 'bpk-cell': picking === rowOf(x)!.key }">
                    <div class="t2-bcell" style="display:flex;align-items:center;gap:7px;justify-content:flex-start;min-width:0;padding:0">
                      <input type="checkbox" :checked="rowOf(x)!.sel" title="ติ๊กเพื่อเลือกหลายแถว แล้วจัดลงเรือทีเดียว" style="width:15px;height:15px;cursor:pointer;flex:none;accent-color:#185FA5" @click.stop="emit('sel', rowOf(x)!.bkId)">
                      <div v-if="rowOf(x)!.bm && rowOf(x)!.bm!.kind === 'split'" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:1px">
                        <span v-if="splitCell(rowOf(x)!).id" :title="splitCell(rowOf(x)!).name + ' · ' + splitCell(rowOf(x)!).head + ' คนจากใบนี้ · ทั้งลำ ' + splitCell(rowOf(x)!).load + '/' + splitCell(rowOf(x)!).cap"
                          :style="{ display: 'inline-flex', alignItems: 'center', gap: '5px', background: splitCell(rowOf(x)!).over ? '#FDECEA' : '#F1ECFB', border: '1px solid ' + (splitCell(rowOf(x)!).over ? '#F5C9C4' : '#5B289A55'), color: splitCell(rowOf(x)!).over ? '#A32D2D' : '#5B289A', borderRadius: '7px', padding: '3px 9px', fontSize: '10.5px', fontWeight: 700, whiteSpace: 'nowrap' }">{{ splitCell(rowOf(x)!).over ? '⚠ ' : '🚤 ' }}{{ splitCell(rowOf(x)!).name }} <b style="font-family:DM Mono,monospace">{{ splitCell(rowOf(x)!).load }}/{{ splitCell(rowOf(x)!).cap }}</b></span>
                        <span v-else style="display:inline-flex;align-items:center;gap:5px;background:#FDECEA;border:1px solid #F5C9C4;color:#A32D2D;border-radius:7px;padding:3px 9px;font-size:10.5px;font-weight:700">&#9888; ยังไม่เลือกลำ</span>
                        <template v-if="splitCell(rowOf(x)!).first">
                          <button data-bm="split" title="แก้การแยกลำ" style="border:1px solid #D9CFF2;background:#F6F2FE;color:#5B289A;border-radius:999px;padding:2px 8px;font-size:9px;font-weight:700;cursor:pointer;font-family:inherit;margin:1px" @click.stop="emit('bsplit', rowOf(x)!)">แก้การแยก</button>
                          <button data-bm="unsplit" title="รวมคนกลับเป็นลำเดียว" style="border:1px solid #E4E1D9;background:#fff;color:#6b6b64;border-radius:999px;padding:2px 8px;font-size:9px;font-weight:700;cursor:pointer;font-family:inherit;margin:1px" @click.stop="emit('unsplit', rowOf(x)!)">รวมกลับ</button>
                        </template>
                      </div>
                      <div v-else-if="rowOf(x)!.bm && rowOf(x)!.bm!.kind === 'charter'" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:1px">
                        <span v-for="(c, j) in charterCell(rowOf(x)!).chips" :key="j" :title="'เหมาลำ · ' + c.name + (c.n ? ' · ' + c.n + ' คน' : '')" style="display:inline-flex;align-items:center;gap:4px;background:#F1ECFB;border:1px solid #5B289A55;color:#5B289A;border-radius:7px;padding:3px 8px;font-size:10.5px;font-weight:700;white-space:nowrap;margin:1px">&#128676; {{ c.name }}<template v-if="c.n"> <b style="font-family:DM Mono,monospace">{{ c.n }}</b></template></span>
                        <button data-bm="split" :title="charterCell(rowOf(x)!).sp ? 'แก้การแยกลำ' : 'กรุ๊ปใหญ่ที่ลำเดียวไม่พอ · แยกคนลงหลายลำ'" style="border:1px solid #D9CFF2;background:#F6F2FE;color:#5B289A;border-radius:999px;padding:2px 9px;font-size:9.5px;font-weight:700;cursor:pointer;font-family:inherit;margin:1px" @click.stop="emit('bsplit', rowOf(x)!)">{{ charterCell(rowOf(x)!).sp ? 'แก้การแยก' : 'แยกลงหลายลำ' }}</button>
                        <button v-if="charterCell(rowOf(x)!).sp" data-bm="unsplit" title="รวมคนกลับเป็นลำเดียว" style="border:1px solid #E4E1D9;background:#fff;color:#6b6b64;border-radius:999px;padding:2px 9px;font-size:9.5px;font-weight:700;cursor:pointer;font-family:inherit;margin:1px" @click.stop="emit('unsplit', rowOf(x)!)">รวมกลับ</button>
                      </div>
                      <div v-else-if="rowOf(x)!.bm" style="display:flex;flex-direction:column;align-items:flex-start;gap:3px;min-width:0;flex:1 1 auto">
                        <button data-babtn="pick" :title="pickCell(rowOf(x)!).pulled ? 'เรือถูกถอดจาก Boat Operation · จัดเรือใหม่' : (pickCell(rowOf(x)!).cur ? pickCell(rowOf(x)!).label + ' · Choose boat' : 'Choose boat')"
                          :style="{ minWidth: 0, maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', border: '1px solid ' + (pickCell(rowOf(x)!).pulled ? '#E89A92' : (pickCell(rowOf(x)!).cur ? '#9FE1CB' : '#E6C9C3')), background: pickCell(rowOf(x)!).pulled ? '#FCEBEB' : (pickCell(rowOf(x)!).cur ? '#fff' : '#FEF9F2'), borderRadius: '7px', padding: '4px 9px', fontSize: '11px', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', color: pickCell(rowOf(x)!).pulled ? '#A32D2D' : (pickCell(rowOf(x)!).cur ? '#1B2A55' : '#A05A1A'), whiteSpace: 'nowrap' }"
                          @click.stop="(e) => emit('pick', rowOf(x)!, e.currentTarget as HTMLElement)">{{ pickCell(rowOf(x)!).pulled ? '⚠ ' : '' }}{{ pickCell(rowOf(x)!).label }}{{ pickCell(rowOf(x)!).up ? ' ⤴' : '' }}</button>
                        <div data-babtn="sub" style="display:flex;align-items:center;gap:4px;flex-wrap:nowrap">
                          <button data-babtn="up" :title="pickCell(rowOf(x)!).up ? 'Upgraded from ' + pickCell(rowOf(x)!).upFrom + ' · click to undo' : 'Upgrade · move to another programme'" :style="{ flex: 'none', background: '#fff', border: '1px solid ' + (pickCell(rowOf(x)!).up ? '#D9CFFA' : 'var(--border)'), color: pickCell(rowOf(x)!).up ? '#6B289A' : '#999', borderRadius: '6px', padding: '2px 6px', fontSize: '11px', lineHeight: 1.2, whiteSpace: 'nowrap', cursor: 'pointer', fontFamily: 'inherit' }" @click.stop="emit('upgrade', rowOf(x)!)">⤴</button>
                          <button v-if="pickCell(rowOf(x)!).canSplit" data-babtn="split" title="แยกคนลงหลายลำ (กรุ๊ปใหญ่ที่ลำเดียวไม่พอ)" :style="{ flex: 'none', background: pickCell(rowOf(x)!).splitOn ? '#F6F2FE' : '#fff', border: '1px solid ' + (pickCell(rowOf(x)!).splitOn ? '#C7B8E8' : 'var(--border)'), color: pickCell(rowOf(x)!).splitOn ? '#5B289A' : '#999', borderRadius: '6px', padding: '2px 6px', fontSize: '11px', lineHeight: 1.2, whiteSpace: 'nowrap', cursor: 'pointer', fontFamily: 'inherit' }" @click.stop="emit('bsplit', rowOf(x)!)">&#8646;</button>
                        </div>
                      </div>
                    </div>
                  </td>
                  <td v-else class="t2-c" :class="{ 'bpk-cell': picking === rowOf(x)!.key }">
                    <template v-if="rowOf(x)!.boat">
                      <button v-if="rowOf(x)!.pickable && canEdit" type="button" class="t2-bpk" :title="tr('กดเพื่อเปลี่ยนเรือ')" @click.stop="(e) => emit('pick', rowOf(x)!, e.currentTarget as HTMLElement)"><span style="display:inline-flex;align-items:center;gap:6px;white-space:nowrap;max-width:100%" :title="rowOf(x)!.boat!.name">
                        <span style="width:22px;height:22px;border-radius:50%;color:#fff;font-size:9px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;font-family:'DM Mono',monospace;flex:none" :style="{ background: rowOf(x)!.boat!.pulled ? '#C0392B' : rowOf(x)!.boat!.color }">{{ rowOf(x)!.boat!.pulled ? '⚠' : rowOf(x)!.boat!.initials }}</span>
                        <span class="t2-bnm" style="font-size:12px;font-weight:600;min-width:0;overflow:hidden;text-overflow:ellipsis" :style="{ color: rowOf(x)!.boat!.pulled ? '#A32D2D' : 'var(--ink)' }">{{ rowOf(x)!.boat!.name }}</span>
                      </span></button>
                      <span v-else style="display:inline-flex;align-items:center;gap:6px;white-space:nowrap;max-width:100%" :title="rowOf(x)!.boat!.name">
                        <span style="width:22px;height:22px;border-radius:50%;color:#fff;font-size:9px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;font-family:'DM Mono',monospace;flex:none" :style="{ background: rowOf(x)!.boat!.pulled ? '#C0392B' : rowOf(x)!.boat!.color }">{{ rowOf(x)!.boat!.pulled ? '⚠' : rowOf(x)!.boat!.initials }}</span>
                        <span class="t2-bnm" style="font-size:12px;font-weight:600;min-width:0;overflow:hidden;text-overflow:ellipsis" :style="{ color: rowOf(x)!.boat!.pulled ? '#A32D2D' : 'var(--ink)' }">{{ rowOf(x)!.boat!.name }}</span>
                      </span>
                    </template>
                    <button v-else-if="rowOf(x)!.pickable && canEdit" type="button" class="t2-bpk add" :title="tr('กดเพื่อเลือกเรือ')" :aria-label="tr('เลือกเรือ')" @click.stop="(e) => emit('pick', rowOf(x)!, e.currentTarget as HTMLElement)">+</button>
                    <span v-else class="t2-dim">—</span>
                  </td>
                  <!-- §vue7d · Re-confirm mode's cell (legacy rcMode td): ✓ list / โทร with its time and ×, else the List / โทร buttons (dayWrites.ts) -->
                  <td v-if="trip.rcMode && rowOf(x)!.rc" class="t2-c" style="background:#FDFAF1">
                    <span v-if="rowOf(x)!.rc!.done" style="display:inline-flex;align-items:center;gap:4px"><span style="background:#E1F5EE;color:#0F6E56;font-size:10px;font-weight:700;padding:2px 7px;border-radius:6px" :title="'re-confirmed ' + rowOf(x)!.rc!.via + ' ' + rowOf(x)!.rc!.at">&#10003; {{ rowOf(x)!.rc!.via === 'phone' ? 'โทร' : 'list' }}</span><button data-rc="clear" title="ยกเลิก" style="background:transparent;border:none;color:#A32D2D;font-size:11px;cursor:pointer" @click.stop="emit('rcClear', rowOf(x)!.bkId)">&times;</button></span>
                    <div v-else style="display:flex;gap:3px;justify-content:center"><button data-rc="list" style="background:#fff;border:1px solid #EAD9B0;color:#7A4A00;border-radius:6px;padding:3px 8px;font-size:10px;font-weight:700;cursor:pointer;font-family:inherit" @click.stop="emit('rc', rowOf(x)!.bkId, 'list')">List</button><button data-rc="phone" style="background:#fff;border:1px solid #EAD9B0;color:#7A4A00;border-radius:6px;padding:3px 8px;font-size:10px;font-weight:700;cursor:pointer;font-family:inherit" @click.stop="emit('rc', rowOf(x)!.bkId, 'phone')">โทร</button></div>
                  </td>
                  <!-- §vue7e · a closed trip's Manage cell (legacy bookingV2WeatherInlineCell, dayActs.ts): Notify agent, a partner's undo (§vue7h) and
                       Choose result… (§vue7i, WxDialog) are Vue's -->
                  <td v-if="trip.wx" class="t2-c" style="background:#FBE8E4" data-wx="1">
                    <span v-if="!rowOf(x)!.wx || rowOf(x)!.wx!.kind === 'none'" class="t2-dim">&mdash;</span>
                    <span v-else-if="rowOf(x)!.wx!.kind === 'done'" style="font-size:10px;color:#0F6E56;font-weight:700;white-space:nowrap">{{ wxDone(rowOf(x)!) }}</span>
                    <div v-else-if="rowOf(x)!.wx!.kind === 'partner'" style="display:flex;flex-direction:column;gap:2px;min-width:128px"><span style="font-size:10px;color:#0F6E56;font-weight:800;white-space:nowrap">{{ wxPt(rowOf(x)!).name }}</span><span style="font-size:9.5px;color:#3E4658;white-space:nowrap">{{ wxPt(rowOf(x)!).line }}</span><button data-wx="ptundo" style="align-self:flex-start;background:none;border:0;padding:0;font-family:inherit;font-size:9.5px;color:#8A8F9C;text-decoration:underline;cursor:pointer" @click.stop="emit('ptundo', rowOf(x)!)">undo</button></div>
                    <div v-else-if="rowOf(x)!.wx!.kind === 'notified'" style="display:flex;flex-direction:column;gap:3px;min-width:128px"><span style="font-size:8px;font-weight:700;color:#7A4A00;letter-spacing:.02em">Notified · awaiting</span><button data-wx="choose" style="height:26px;background:#A32D2D;color:#fff;border:none;font-family:inherit;font-size:10px;font-weight:700;padding:0 10px;border-radius:6px;cursor:pointer;white-space:nowrap" @click.stop="emit('wxchoose', rowOf(x)!)">Choose result…</button></div>
                    <button v-else data-wx="notify" style="background:#185FA5;color:#fff;border:none;font-family:inherit;font-size:10px;font-weight:700;padding:5px 9px;border-radius:6px;cursor:pointer;white-space:nowrap" @click.stop="emit('notify', rowOf(x)!)">Notify agent</button>
                  </td>
                </tr>
                <!-- legacy's passenger list under the row (+N), opened in place -->
                <!-- §vue7o · a Ranong row's grid (legacy tmGridHtml) in place of the passenger list -->
                <tr v-if="rowOf(x)!.tm && rowOf(x)!.first && rn.open[tmKey(rowOf(x)!)]" class="t2-paxrow" :class="lyIn(i)" :style="lyOf(i).style" style="display:table-row"><td :colspan="COLN"><RanongGrid :bk-id="rowOf(x)!.bkId" /></td></tr>
                <tr v-else-if="!rowOf(x)!.tm && rowOf(x)!.first && rowOf(x)!.people.length && openPax[rowOf(x)!.key]" class="t2-paxrow" :class="lyIn(i)" :style="lyOf(i).style" style="display:table-row"><td :colspan="COLN">
                  <div class="t2-paxttl">Passengers · {{ rowOf(x)!.people.length + 1 }}</div>
                  <div class="t2-paxlist"><span><b>{{ rowOf(x)!.lead }}</b> <span class="t2-natl">lead</span></span><span v-for="(p, j) in rowOf(x)!.people" :key="j">{{ p.name }}<template v-if="p.nat"> <span class="t2-natl">{{ p.nat }}</span></template></span></div>
                </td></tr>
              </template>
              <!-- §vue7k · Layer (legacy §btLayer): under a zone card's header, a copy of the column heads (legacy clones each th's class and
                   content into a td: the heads' own clicks and inline styles stay on the hidden top row, their buttons come along) -->
              <tr v-if="lyOf(i).cols" class="ly-cols ly-in" :class="lyOf(i).cls.filter((c) => c.startsWith('ly-z-'))" :style="{ '--lyc': lyOf(i).style['--lyc'], '--lyb': lyOf(i).style['--lyb'] }">
                <td class="t2-vc">Voucher</td><td class="t2-ag">Agency{{ arrow('agency') }}</td><td class="t2-cu">Customer (lead)</td>
                <td class="t2-c">AD</td><td class="t2-c">CHD</td><td class="t2-c">INF</td><td class="t2-c">FOC</td>
                <td>Time</td><td v-if="trip.vanMode" class="t2-c t2-gwrap">&#10003; {{ tr('กลุ่ม') }}</td><td class="t2-pk">Pickup</td><td class="t2-c">Room</td><td class="t2-zn">Zone{{ arrow('zone') }}</td><td>Send back</td><td v-if="!trip.vanMode">Add-on</td><td>Special request</td><template v-if="!trip.vanMode"><td>Pay</td><td class="t2-r">Total</td><td class="t2-c"></td></template>
                <td v-if="trip.boatMode" class="t2-c t2-bst">&#128676; Boat <button data-bm="auto" style="background:#185FA5;color:#fff;border:none;border-radius:5px;padding:2px 7px;font-size:9px;font-weight:700;cursor:pointer;font-family:inherit;margin-left:4px" @click.stop="emit('auto', trip.rid)">auto</button></td>
                <td v-else class="t2-c">&#128676; Boat</td>
                <td v-if="trip.rcMode" class="t2-c">&#9989; Re-confirm <button data-rc="all" title="ยืนยันทั้งหมด (list)" style="background:#7A4A00;color:#fff;border:none;border-radius:5px;padding:2px 7px;font-size:9px;font-weight:700;cursor:pointer;font-family:inherit;margin-left:4px" @click.stop="emit('rcAll', trip.rid)">all</button></td>
                <td v-if="trip.wx" class="t2-c">&#9928; Manage</td>
              </tr>
              <!-- §vue7k · Layer: a spacer after a zone card's last row -->
              <tr v-if="lyOf(i).spAfter" class="ly-sp"><td :colspan="COLN"></td></tr>
            </template>
          </tbody>
        </table>
      </div>
      <div v-if="trip.ghosts.length" class="t2-ghost-sec">
        <div class="t2-ghost-hd">&#10515; Rescheduled away · {{ trip.ghosts.length }} booking(s) <span style="font-weight:500;text-transform:none;color:#9a6">(original details kept for reference)</span></div>
        <div v-for="g in trip.ghosts" :key="g.key" class="t2-ghost-row">
          <span class="t2-ghost-vc">{{ g.voucher }}</span><span class="t2-ghost-ag">{{ g.agent }}</span><span class="t2-ghost-cu">{{ g.lead }}</span>
          <span class="t2-ghost-px">{{ g.pax }} pax</span><span class="t2-ghost-mv">{{ g.moved }}</span>
          <button class="t2-ghost-go" title="View booking" @click.stop="emit('open', g.bkKey)">View &rarr;</button>
        </div>
      </div>
      <div v-if="trip.cancelled.length" class="t2-cxl-sec" :class="{ open: cxlOpen }">
        <div class="t2-cxl-hd" role="button" tabindex="0" :title="tr('กดเพื่อดู / ซ่อนรายการที่ยกเลิก')" @click="cxlOpen = !cxlOpen">&#10005; Cancelled &middot; {{ trip.cancelled.length }} booking{{ trip.cancelled.length > 1 ? 's' : '' }} <span style="font-weight:500;text-transform:none;color:#b08">(record kept &middot; not counted)</span><span class="t2-cxl-tg"><span class="sh">{{ tr('ดูรายการ') }}</span><span class="hd">{{ tr('ซ่อน') }}</span> <i>&#9662;</i></span></div>
        <div class="t2-cxl-list">
          <div v-for="c in trip.cancelled" :key="c.key" class="t2-cxl-row">
            <span class="t2-cxl-vc">{{ c.voucher }}</span><span class="t2-cxl-ag">{{ c.agent }}</span><span class="t2-cxl-cu">{{ c.lead }}</span>
            <span class="t2-cxl-px">{{ c.pax }} pax</span><span class="t2-cxl-ch">{{ c.charge }}</span><span class="t2-cxl-rs">{{ c.reason }}</span>
            <button class="t2-ghost-go" title="View booking" @click.stop="emit('open', c.bkKey)">View</button>
            <button class="t2-ghost-go" data-restore="1" style="color:#0F6E56;border-color:#9FE1CB" :title="tr('กู้คืน booking (ยกเลิกการยกเลิก)')" @click.stop="emit('restore', c.key)">&#8634; {{ tr('กู้คืน') }}</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
