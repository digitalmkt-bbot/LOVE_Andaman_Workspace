<!-- §vueD4 · one "Live bookings" card, B2C or B2B (legacy _dashLiveFeedHtml with ops/73's header): the side's newest 12 bookings and the
     picked day's figures from GET /v1/bookings/recent (live.ts). A row opens the booking in the Booking (Vue) page (legacy dashOpenBooking);
     the header and "รายละเอียดทั้งวัน" open the day-detail popup (legacy dashOpenDayDetail). -->
<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue';
import { t } from '../core/i18n';
import { openBookingVue } from '../core/handoff';
import { agentInk } from './display';
import { feedHead, feedRows, type Side } from './live';
import { useDashboard } from './useDashboard';

const F = 'font-family:Manrope,-apple-system,system-ui,sans-serif;';
// Same asset and 19px tile as legacy laAgencyMark(b, 13, { inline: true, margin: false, radius: '7px' }).
const LOGO = String(window.LA_LOGO_TAB || '');
// §dashDeck4 · the heart mark alone (08-app.js LA_LOGO_MARK), drawn sharp as the B2C icon of the deck look
const MARK = String((window as unknown as { LA_LOGO_MARK?: string }).LA_LOGO_MARK || '');
const props = defineProps<{ side: Side }>();
const emit = defineEmits<{ (e: 'detail', side: Side): void }>();
const dash = useDashboard();

/* the "2m ago" figures move on their own, as legacy's do on every redraw */
const now = ref(Date.now());
const tick = setInterval(() => { now.value = Date.now(); }, 30000);
onBeforeUnmount(() => clearInterval(tick));

const day = computed(() => dash.feedDays[dash.date]?.[props.side] ?? null);
const state = computed(() => dash.feedStatus[dash.date + '|' + props.side] ?? 'idle');
/* every booking read this visit (legacy's rows come from all SB_BOOKINGS holds: the newest page, each day looked at, the popup's ranges) */
const rows = computed(() => feedRows(dash.feedPool,
  props.side, dash.agents ?? {}, dash.routes ?? [], dash.families ?? [], agentInk, now.value));
const head = computed(() => feedHead(day.value?.summary, day.value?.rows ?? [], props.side, dash.date, t));
const b2c = computed(() => props.side === 'b2c');
/* §dashDeck4 · the agent's icon: the first letters of its first two words (one word: its first two letters) */
function ini(name: string): string {
  const w = String(name || '').replace(/[()·.,/&+-]/g, ' ').trim().split(/\s+/).filter(Boolean);
  if (!w.length) return '—';
  const two = w.length > 1 ? [...w[0]][0] + [...w[1]][0] : [...w[0]].slice(0, 2).join('');
  return two.toUpperCase();
}
</script>

<template>
  <div class="dv-c dk-live" :data-side="side" :style="F + 'padding:0 12px 12px'">
    <div class="dv-ct"><span class="big" :style="{ color: b2c ? '#8C2D52' : '#12518F' }">Live bookings</span>
      <span v-if="!b2c" class="dv-cnt" style="background:#E6F1FB;color:#12518F">B2B &middot; {{ t('เอเย่นต์') }}</span>
      <span v-else class="dv-cnt" style="background:#FDE6EE;color:#8C2D52">B2C &middot; {{ t('ขายเอง') }}</span>
      <span class="sp"></span>
      <span style="display:inline-flex;align-items:center;gap:5px;font-size:10px;font-weight:800;color:#0F6E56;letter-spacing:0;text-transform:none"><span style="width:7px;height:7px;border-radius:50%;background:#2F9E5B;animation:dashlvpulse 1.4s infinite"></span>live</span>
    </div>
    <div v-if="state === 'failed'" role="status" style="padding:12px">Live totals could not load. <span v-if="day">Showing the previous result.</span> <button @click="dash.loadFeed(true)">Retry</button></div>
    <div v-if="!day" role="status" :data-dashboard-widget="'feed-' + side" style="padding:24px;text-align:center">{{ state === 'failed' ? 'Live totals unavailable.' : 'Loading live totals…' }}</div>
    <div v-else class="dv-lvhd" @click="emit('detail', side)">
      <span class="s" :title="head.countTitle"><b>{{ head.n }}</b><i>{{ t('ใบวันนี้') }}</i></span><span class="sep"></span>
      <span class="s"><b>{{ head.pax }}</b><i>pax</i></span><span class="sep"></span>
      <span class="s" :title="head.moneyTitle"><b>{{ head.money }}</b><i>{{ t('ยอดวันนี้') }}</i></span><span class="sep"></span>
      <template v-if="head.free"><span class="s" :title="t('ใบของบริษัทเองที่ไม่เก็บเงิน · ยังอยู่ในรายการและยังกินที่นั่ง แต่ไม่นับเป็นยอดขาย')"><b class="dim">{{ head.free }}</b><i>{{ t('ไม่นับยอด') }}</i></span><span class="sep"></span></template>
      <span class="s"><b>{{ head.last }}</b><i>{{ b2c ? t('เฉลี่ย / ใบ') : t('เอเย่นต์') }}</i></span>
    </div>
    <div class="dv-lvlist">
      <div v-for="r in rows" :key="r.id" class="dv-lv" :class="{ cx: r.cx }" :data-new="r.ts > 0 && now - r.ts < 300000 ? '1' : undefined" :data-side="side" @click="openBookingVue({ id: r.id })">
        <span class="dv-lvm">
          <div v-if="r.loveAndaman" class="la-agtab" :title="'Love Andaman · ' + t('ขายเอง (B2C)')" style="display:inline-flex;vertical-align:middle;align-items:center;gap:8px;overflow:hidden;box-sizing:border-box;border:1px solid #E6E8EE;border-radius:7px;padding:0 8px 0 0;box-shadow:0 1px 2px rgba(11,30,91,.08)">
            <span aria-hidden="true" :style="'flex:none;width:19px;height:19px;background:url(' + LOGO + ') left center/cover no-repeat'"></span>
            <span style="display:flex;flex-direction:column;justify-content:center;min-width:0;text-align:left;overflow:hidden"><b style="font:900 10px/1.1 'Arial Black','Helvetica Neue',Arial,sans-serif;letter-spacing:.06em;color:#03114E;white-space:nowrap">LOVE ANDAMAN</b></span>
            <i v-if="MARK" class="dk-lamark" aria-hidden="true" :style="{ backgroundImage: 'url(' + MARK + ')' }"></i>
          </div>
          <span v-else class="dv-lvmk" :data-ini="ini(r.mark.text)" :style="{ background: r.mark.bg, color: r.mark.ink }" :title="r.mark.title ?? undefined">{{ r.mark.text }}</span>
        </span>
        <span class="dv-lvtx">
          <span class="rt" :style="{ color: r.routeInk, '--rc': r.routeCol }">{{ r.route }}<template v-if="r.cx">{{ ' ' }}<em>&middot; {{ t('ยกเลิก') }}</em></template></span>
          <span class="dt" :data-ag="!b2c && r.mark.text && r.mark.text !== '—' ? r.mark.text : undefined">{{ r.date }}<template v-if="r.more"> +{{ r.more }}</template> &middot; {{ r.pax }} pax<template v-if="r.vc"> &middot; <b :title="r.vcFull">{{ r.vc }}</b></template></span>
        </span>
        <span class="dv-lvrt"><span class="m">{{ r.money }}</span><span class="t"><template v-if="r.isNew"><b>NEW</b>{{ ' ' }}</template>{{ r.ago }}</span></span>
      </div>
      <div v-if="!rows.length" role="status" style="font-size:12px;color:#9a958c;text-align:center;padding:14px 0">
        <template v-if="dash.newestStatus === 'loading'">Loading recent bookings…</template>
        <template v-else-if="dash.newestStatus === 'failed'">Recent bookings could not load. <button @click="dash.loadFeed(true)">Retry</button></template>
        <template v-else>{{ t('ยังไม่มี booking') }}</template>
      </div>
    </div>
    <div class="dv-sync"><span class="sy" :title="t('อัปเดตเองไม่ต้องรีเฟรช')"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:block"><path d="M20 11a8 8 0 0 0-14-4.5L4 9"/><path d="M4 13a8 8 0 0 0 14 4.5L20 15"/><path d="M4 5v4h4M20 19v-4h-4"/></svg>{{ t('อัปเดตเองไม่ต้องรีเฟรช') }}</span>
      <span class="dv-ddbt" :title="t('ดูใบจองทั้งหมดของวันนี้ แยก B2C / B2B')" @click="emit('detail', side)">{{ t('รายละเอียดทั้งวัน') }} &rsaquo;</span></div>
  </div>
</template>
