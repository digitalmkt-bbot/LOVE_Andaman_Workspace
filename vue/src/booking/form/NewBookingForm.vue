<!-- §vue6a · New booking on the Vue page (legacy bookingV2RenderNewBooking), Phase 6a: agent / voucher, booking date, submitted and
     confirmed by, the seat trips and their pax, the lead guest, guide languages and notes, the review panel with the server's price,
     Confirm Booking / Save Draft (POST /v1/bookings). §vue6b adds the guests, pickup, dietary, payment / cash on tour, FOC,
     adjustments and documents. The sections still in legacy only are shown as notes ("coming in 6c").
     Nothing is saved on screen before the server says yes; then the new booking's detail opens. -->
<script setup lang="ts">
import { computed, watch } from 'vue';
import { useBookingForm } from '../stores/useBookingForm';
import { useBookingUi } from '../stores/useBookingUi';
import { bookableRouteIds, focNeedNote, focTotal, noRateTrips, syncPassengers } from './body';
import type { Intent } from './body';
import type { FormDraft } from './types';
import AgentPicker from './AgentPicker.vue';
import TripsSection from './TripsSection.vue';
import ReviewPanel from './ReviewPanel.vue';
import GuestsSection from './GuestsSection.vue';
import PickupSection from './PickupSection.vue';
import DietSection from './DietSection.vue';
import PaymentSection from './PaymentSection.vue';
import FocSection from './FocSection.vue';
import AttachSection from './AttachSection.vue';

const f = useBookingForm();
const ui = useBookingUi();
const d = computed(() => f.draft!);
const rt = computed(() => f.rateType);
const bookable = computed(() => bookableRouteIds(f.agent, rt.value));

/* every change the server prices (agent, date of booking, nationality) asks the quote again; the trip edits ask it themselves */
watch(() => [d.value.bookingDate, d.value.leadNationality, d.value.agentId], () => f.askQuote());

/* §vue6b · the guest rows follow the trips' heads and the lead's FOC star (legacy bookingV2SyncPassengers on every draw) */
watch(() => [d.value.trips.map((t) => JSON.stringify(t.pax)).join('|'), d.value.leadFoc], () => syncPassengers(d.value), { immediate: true });
/* the voucher typed: the server's live bookings that carry it (legacy bookingV2VoucherLiveCheck), 400 ms after typing stops */
let vTimer: ReturnType<typeof setTimeout> | null = null;
watch(() => d.value.voucherRef, (v) => { if (vTimer) clearTimeout(vTimer); vTimer = setTimeout(() => void f.voucherCheck(v), 400); });
const vDup = computed(() => {
  const hits = f.voucherDups(d.value.voucherRef);
  const b = hits[0]; if (!b) return null;
  const t0 = b.trips?.[0];
  return { lead: b.lead_pax || '-', date: t0?.service_date || '', route: t0?.route_id ? f.route(t0.route_id)?.name || '' : '', more: hits.length > 1 ? ' · และอีก ' + (hits.length - 1) : '' };
});

const hasTrips = computed(() => d.value.trips.some((t) => t.routeId && t.date));
const focPax = computed(() => focTotal(d.value));
const noRate = computed(() => noRateTrips(f.quote?.q ?? null, f.quote?.map ?? []));
/** legacy bookingV2RenderSubmitButton's "ready": with FOC heads the FOC type (and a note for comp / other) is needed too */
const focOk = computed(() => !focPax.value || (!!d.value.focType && (!focNeedNote(d.value.focType) || d.value.focReason.trim().length > 0)));
const ready = computed(() => !!(d.value.agentId && d.value.leadPax && d.value.rateTypeRef && hasTrips.value && focOk.value));

function set<K extends keyof FormDraft>(k: K, v: FormDraft[K]) { d.value[k] = v; }
function close() {
  const x = d.value;
  if ((x.agentId || x.leadPax) && !window.confirm('Discard this draft?\n\nThis booking draft will be discarded.')) return;
  f.close(); ui.formOpen = false;
}
async function save(intent: Intent) {
  const r = await f.save(intent);
  if (r.ok) { ui.formOpen = false; ui.detailId = r.answer.external_id || r.answer.id; }
}
</script>

<template>
  <div class="bkv2-nb bkv2-nbf bkvue-form">
    <div class="bkv2-nb-topbar">
      <div class="nbf-l">
        <button type="button" class="bkv2-nb-back" @click="close">&larr; Back to list</button>
        <div class="bkvue-form-code" style="font-family:'DM Mono',monospace;font-size:11px;color:var(--ink-soft);margin-left:6px">{{ d.code || '—' }}</div>
        <div class="bkv2-nb-draft"><span class="dot"></span>Draft</div>
      </div>
      <div class="bkv2-nb-h1"><i>LOVE ANDAMAN</i>New Booking</div>
      <div></div>
    </div>

    <div style="display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:12px;background:transparent;min-height:calc(100vh - 80px)">
      <div class="nbf-main">
        <div class="bkv2-nb-sec">
          <div class="bkv2-nb-sec-h">Agent &amp; Voucher</div>
          <div class="bkv2-nb-row" style="grid-template-columns:minmax(0,2.2fr) minmax(0,1fr)">
            <div class="bkv2-nb-field">
              <label class="bkv2-nb-label">Agent * <em style="font-weight:500;color:#b4b2a9;font-style:normal">· type to search</em></label>
              <AgentPicker :agents="f.agents" :market-name="f.marketName" :ranking="f.ranking" :value="d.agentId" @pick="f.pickAgent" />
            </div>
            <div class="bkv2-nb-field">
              <label class="bkv2-nb-label">Voucher ref <em style="font-weight:500;color:#b4b2a9;font-style:normal">· from agent</em></label>
              <input class="bkv2-nb-input bkvue-voucher" type="text" placeholder="e.g. AT-VC-25060042" :value="d.voucherRef" @input="set('voucherRef', ($event.target as HTMLInputElement).value)">
              <div id="bkv2-voucher-dup-warn" class="bkvue-voucher-dup" style="margin-top:4px"><div v-if="vDup" style="display:flex;align-items:flex-start;gap:6px;background:#FCEBEB;border:1px solid #F0C9C9;border-radius:7px;padding:5px 9px;font-size:11px;color:#A32D2D;font-weight:600">&#9888;<span>เลข Voucher นี้มีอยู่แล้ว: {{ vDup.lead }}<template v-if="vDup.date"> · {{ vDup.date }}</template><template v-if="vDup.route"> · {{ vDup.route }}</template>{{ vDup.more }} — ตรวจว่าไม่ใช่การลงซ้ำ</span></div></div>
            </div>
          </div>
          <div class="bkv2-nb-row" style="grid-template-columns:1fr 1fr 1fr">
            <div class="bkv2-nb-field">
              <label class="bkv2-nb-label">Booking date <em style="font-weight:500;color:#b4b2a9;font-style:normal">· default today</em></label>
              <input class="bkv2-nb-input" type="date" :value="d.bookingDate" @change="set('bookingDate', ($event.target as HTMLInputElement).value)">
            </div>
            <div class="bkv2-nb-field">
              <label class="bkv2-nb-label">Submitted by</label>
              <input class="bkv2-nb-input bkvue-createdby" type="text" placeholder="name / initials" :value="d.createdBy" @input="set('createdBy', ($event.target as HTMLInputElement).value)">
            </div>
            <div class="bkv2-nb-field">
              <label class="bkv2-nb-label">Confirmed by <span style="font-weight:400;color:#9aa">· auto = ผู้ล็อกอิน</span></label>
              <input class="bkv2-nb-input bkvue-confirmedby" type="text" placeholder="auto = ผู้ล็อกอิน" :value="d.confirmedBy" @input="set('confirmedBy', ($event.target as HTMLInputElement).value)">
            </div>
          </div>
          <div v-if="rt" class="bkv2-nb-rt-preview">
            <div><strong>{{ rt.code }} &middot; {{ rt.name }}</strong></div>
            <div class="meta">{{ bookable.ids.length }} route{{ bookable.ids.length === 1 ? '' : 's' }} bookable<template v-if="bookable.rtIds.length && bookable.rtIds.length !== bookable.ids.length"> &middot; {{ bookable.rtIds.length }} in rate type</template> &middot; valid {{ rt.valid_from || '—' }} &rarr; {{ rt.valid_to || '—' }}</div>
            <div v-if="bookable.src === 'contract' && bookable.rtIds.length > bookable.ids.length" class="meta" style="color:#8A5A0B;margin-top:3px">&#9888; เส้นทางที่จองได้ยึดตามโปรแกรมในสัญญาของเอเยนต์ &middot; เพิ่มใน Rate Type อย่างเดียวยังจองไม่ได้ ต้องเพิ่มที่หน้า Agent ด้วย</div>
          </div>
          <div v-else-if="d.agentId && !d.rateTypeRef" class="bkv2-nb-rt-preview" style="background:#FFF6E5;border-color:#EAD9B0;color:#633806"><strong>&#9888; No Rate Type bound</strong><div class="meta">This agent has no Rate Type assigned · go to Agent List to bind one before proceeding</div></div>
          <div v-if="f.agent?.house" style="margin-top:8px;font-size:11.5px;color:#7A4300">House account (walk-in / staff / company): sold by, staff member, purpose and manual price · coming in 6c · use legacy Booking for these for now</div>
        </div>

        <div class="bkv2-nb-sec">
          <div class="bkv2-nb-sec-h">Trips &amp; Pax</div>
          <TripsSection :land="ui.kind === 'land'" />
        </div>

        <div class="bkv2-nb-sec">
          <div class="bkv2-nb-sec-h">Guests <em style="font-weight:500;color:#b4b2a9;font-style:normal;font-size:11px;text-transform:none;letter-spacing:0">&middot; lead + auto-sized to Adult pax</em></div>
          <GuestsSection />
        </div>

        <div class="bkv2-nb-sec">
          <div class="bkv2-nb-sec-h">Pickup &amp; Drop-off</div>
          <PickupSection />
        </div>

        <div class="bkv2-nb-sec">
          <div class="bkv2-nb-sec-h">Dietary, Luggage &amp; Guides</div>
          <DietSection />
          <div style="height:1px;background:var(--border);margin:14px 0 12px"></div>
          <div style="display:grid;grid-template-columns:86px minmax(0,1fr);gap:12px;align-items:start;margin-bottom:12px">
            <span style="font-size:9px;color:#3E4658;font-weight:700;letter-spacing:.08em;text-transform:uppercase;line-height:36px">Guide</span>
            <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px">
              <label v-for="g in ([['english', 'English'], ['russian', 'Russian'], ['chinese', 'Chinese']] as const)" :key="g[0]"
                :style="{ display: 'inline-flex', alignItems: 'center', gap: '8px', height: '36px', boxSizing: 'border-box', padding: '0 12px', background: d.guides[g[0]] ? '#E8F3FB' : '#fff', border: '1.5px solid ' + (d.guides[g[0]] ? '#1272B3' : '#C9CCD6'), borderRadius: '18px', cursor: 'pointer', fontSize: '13px', fontWeight: 600, color: d.guides[g[0]] ? '#0B4F7A' : '#0F1B3D' }">
                <input type="checkbox" :class="'bkvue-guide-' + g[0]" :checked="d.guides[g[0]]" style="accent-color:#16265C;margin:0;width:15px;height:15px" @change="d.guides[g[0]] = ($event.target as HTMLInputElement).checked"><span>{{ g[1] }}</span>
              </label>
              <input type="text" placeholder="+ other language…" :value="d.guides.otherLang" style="flex:1;min-width:140px;height:36px;box-sizing:border-box;padding:0 12px;font-family:inherit;font-size:13px;background:#fff;border:1.5px dashed #C9CCD6;border-radius:18px;color:var(--ink)" @input="d.guides.otherLang = ($event.target as HTMLInputElement).value">
            </div>
          </div>
          <div style="display:grid;grid-template-columns:86px minmax(0,1fr);gap:12px;align-items:start"><span style="font-size:9px;color:#3E4658;font-weight:700;letter-spacing:.08em;text-transform:uppercase;line-height:36px">Notes</span>
            <textarea class="bkv2-nb-input bkvue-notes" rows="3" placeholder="e.g. VIP family · prefers speedboat · notify guide for life vest sizes" style="width:100%;box-sizing:border-box;font-family:inherit;resize:vertical;margin-top:0" :value="d.notes" @input="set('notes', ($event.target as HTMLTextAreaElement).value)"></textarea>
          </div>
        </div>

        <PaymentSection />

        <FocSection />
      </div>

      <div class="bkv2-review-cell">
        <div class="bkv2-review-sticky">
          <div class="bkv2-review-inner">
            <div class="bkv2-nb-sec-h" style="margin-bottom:10px;color:var(--bk-navy)">Booking Review</div>
            <div class="bkvue-review"><ReviewPanel /></div>
            <div style="height:1px;background:var(--border);margin:14px 0 12px"></div>
            <AttachSection />
            <div style="display:flex;flex-direction:column;gap:6px">
              <button v-if="noRate.size" type="button" class="bkv2-nb-btn" disabled title="Some trips have no rate · fix Rate Type or change route/zone" style="cursor:not-allowed;color:#A32D2D;border-color:#F5B5B5;background:#FDECEA">⚠ No rate · {{ noRate.size }} trip{{ noRate.size === 1 ? '' : 's' }} · cannot save</button>
              <button v-else-if="focPax" type="button" :class="'bkv2-nb-btn bkvue-confirm' + (ready ? ' pri' : '')" :disabled="!ready || f.saving" :style="ready ? 'background:#BA7517;border-color:#BA7517' : ''" @click="save('confirm')">Submit · FOC review</button>
              <button v-else type="button" class="bkv2-nb-btn pri bkvue-confirm" :disabled="!ready || f.saving" @click="save('confirm')">Confirm Booking &check;</button>
              <button type="button" class="bkv2-nb-btn bkvue-draft" :disabled="!d.agentId || f.saving" style="width:100%" @click="save('quote')">Save Draft</button>
              <button type="button" class="bkv2-nb-btn ghost" style="width:100%" @click="close">Cancel</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
