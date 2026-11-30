<!-- §vue6a · New booking on the Vue page (legacy bookingV2RenderNewBooking), Phase 6a: agent / voucher, booking date, submitted and
     confirmed by, the seat trips and their pax, the lead guest, guide languages and notes, the review panel with the server's price,
     Confirm Booking / Save Draft (POST /v1/bookings). §vue6b adds the guests, pickup, dietary, payment / cash on tour, FOC,
     adjustments and documents. The sections still in legacy only are shown as notes ("not in Vue yet").
     Nothing is saved on screen before the server says yes; then the new booking's detail opens.
     §vue6c · the same form edits a booking (store openEdit, legacy bookingV2EditBooking): Edit Booking / Editing / Back to detail, Update
     Booking (or Update · FOC review), the Changes box and legacy's Review changes question before Update, the §rtKeep drift line;
     the save sends only what changed (form/edit.ts).
     §vue6d · the Add-ons card beside the trips (the server's offers), split pickups, the seat-lock banner and draw picker. -->

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useBookingForm } from '../stores/useBookingForm';
import { useBookingUi } from '../stores/useBookingUi';
import { bookableRouteIds, dmy, focNeedNote, focTotal, moneyOf, noRateTrips, paxAll, syncPassengers } from './body';
import type { Intent } from './body';
import type { FormDraft } from './types';
import AgentPicker from './AgentPicker.vue';
import TripsSection from './TripsSection.vue';
import AddOnsSection from './AddOnsSection.vue';
import ReviewPanel from './ReviewPanel.vue';
import GuestsSection from './GuestsSection.vue';
import PickupSection from './PickupSection.vue';
import DietSection from './DietSection.vue';
import PaymentSection from './PaymentSection.vue';
import FocSection from './FocSection.vue';
import AttachSection from './AttachSection.vue';
import EditChanges from './EditChanges.vue';
import { editDiff } from './edit';
import { t } from '../../core/i18n';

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

const hasAddOns = computed(() => !!f.rateType && d.value.trips.some((x) => x.routeId) && ((f.quote?.q.add_on_offers ?? []).length > 0 || d.value.addOns.length > 0));
const hasTrips = computed(() => d.value.trips.some((t) => t.routeId && t.date));
const focPax = computed(() => focTotal(d.value));
const noRate = computed(() => noRateTrips(f.quote?.q ?? null, f.quote?.map ?? []));
/** legacy bookingV2RenderSubmitButton's "ready": with FOC heads the FOC type (and a note for comp / other) is needed too */
const focOk = computed(() => !focPax.value || (!!d.value.focType && (!focNeedNote(d.value.focType) || d.value.focReason.trim().length > 0)));
const ready = computed(() => !!(d.value.agentId && d.value.leadPax && d.value.rateTypeRef && hasTrips.value && focOk.value));

function set<K extends keyof FormDraft>(k: K, v: FormDraft[K]) { d.value[k] = v; }
/* §vue6c · editing a booking */
const ed = computed(() => f.editing);
const diff = computed(() => {
  const e = ed.value; if (!e) return [];
  const nm = { agent: (id: string) => f.agents.find((a) => a.id === id)?.name || id, rate: (id: string) => f.rateTypes[id]?.name || id,
    area: (id: string) => f.areaOf(id)?.name || id, route: (id: string) => f.route(id)?.name || id };
  const q = f.quote?.q;
  return editDiff(e.orig, d.value, nm, { was: e.total, now: q && typeof q.total === 'number' ? moneyOf(q, [], 0).total : null, drift: !!e.drift });
});
const ask = ref(false);
const askTrips = computed(() => d.value.trips.filter((x) => x.routeId).map((x) => ({ name: f.route(x.routeId)?.name || x.routeId, date: x.date ? dmy(x.date) : '—', pax: paxAll(x.pax), zone: x.zone || d.value.pickupZoneFilter || '' })));
const askPax = computed(() => askTrips.value.reduce((s, x) => s + x.pax, 0));
const B = (n: number) => '฿' + Math.round(Number(n) || 0).toLocaleString();
function close() {
  const x = d.value;
  if (ed.value) {
    if ((x.agentId || x.leadPax) && !window.confirm('Discard your edits?\n\nYour unsaved changes will be lost and you\'ll return to the booking detail.')) return;
    f.close(); ui.formOpen = false; return;
  }
  if ((x.agentId || x.leadPax) && !window.confirm('Discard this draft?\n\nThis booking draft will be discarded.')) return;
  f.close(); ui.formOpen = false;
}
async function save(intent: Intent) {
  const back = ed.value ? ui.detailId : null;
  const r = await f.save(intent);
  if (r.ok) { ui.formOpen = false; ui.detailId = back || r.answer.external_id || r.answer.id; }
}
/** legacy bookingV2SubmitBooking while editing: the FOC and §rtKeep checks, then Review changes (when something changed), then the save */
function update() {
  if (!ed.value) { void save('confirm'); return; }
  if (!f.editPreCheck()) return;
  if (diff.value.length) { ask.value = true; return; }
  void save('confirm');
}
function askYes() { ask.value = false; void save('confirm'); }
</script>

<template>
  <div class="bkv2-nb bkv2-nbf bkvue-form">
    <div class="bkv2-nb-topbar">
      <div class="nbf-l">
        <button type="button" class="bkv2-nb-back" @click="close">&larr; {{ ed ? 'Back to detail' : 'Back to list' }}</button>
        <div class="bkvue-form-code" style="font-family:'DM Mono',monospace;font-size:11px;color:var(--ink-soft);margin-left:6px">{{ (ed ? ed.ext : d.code) || '—' }}</div>
        <div class="bkv2-nb-draft" :style="ed ? 'background:#dbeafe;color:#1e40af' : ''"><span class="dot" :style="ed ? 'background:#1e40af' : ''"></span>{{ ed ? 'Editing' : 'Draft' }}</div>
      </div>
      <div class="bkv2-nb-h1 bkvue-form-title"><i>LOVE ANDAMAN</i>{{ ed ? 'Edit Booking' : 'New Booking' }}</div>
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
          <div v-if="ed?.drift" class="meta bkv2-rtdrift bkvue-rtdrift" data-rtdrift="1" style="color:#A32D2D;background:#FDECEA;border-radius:7px;padding:6px 9px;margin-top:6px;line-height:1.55">&#9888; {{ t('ยอดที่บันทึกไว้') }} <b>{{ B(ed.drift.was) }}</b> {{ t('ไม่ตรงกับยอดที่คิดจากเรทตอนนี้') }} <b>{{ B(ed.drift.now) }}</b><br>{{ t('ราคาในชุดนี้ถูกแก้หลังจากใบนี้บันทึก · ถ้ากดบันทึก ใบนี้จะเปลี่ยนเป็นยอดใหม่') }}</div>
          <div v-if="!rt && d.agentId && !d.rateTypeRef" class="bkv2-nb-rt-preview" style="background:#FFF6E5;border-color:#EAD9B0;color:#633806"><strong>&#9888; No Rate Type bound</strong><div class="meta">This agent has no Rate Type assigned · go to Agent List to bind one before proceeding</div></div>
          <div v-if="f.agent?.house" style="margin-top:8px;font-size:11.5px;color:#7A4300">House account (walk-in / staff / company): sold by, staff member, purpose and manual price · not in Vue yet · use legacy Booking for these for now</div>
        </div>

        <!-- §vue6d · legacy bookingV2HasAvailableAddOns: the Add-ons card beside the trips while the server offers some or some are ticked -->
        <div v-if="hasAddOns" class="bkv2-nb-sec">
          <div style="display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);gap:20px">
            <div>
              <div class="bkv2-nb-sec-h">Trips &amp; Pax</div>
              <TripsSection :land="ui.kind === 'land'" />
            </div>
            <div>
              <div class="bkv2-nb-sec-h">Add-ons</div>
              <AddOnsSection />
            </div>
          </div>
        </div>
        <div v-else class="bkv2-nb-sec">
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
            <template v-if="ed">
              <div v-if="!diff.length" class="bkvue-nochange" style="display:flex;align-items:center;gap:8px;background:#F7F7F5;border:1px solid #ECEBE6;border-radius:10px;padding:9px 12px;margin-bottom:10px;font-size:12px;color:#7C8091"><span style="width:7px;height:7px;border-radius:50%;background:#B8BDC7;flex:none"></span>ยังไม่มีการแก้ไข</div>
              <div v-else style="background:#fff;border:1.5px solid #16265C;border-radius:12px;padding:12px 14px 8px;margin-bottom:10px"><EditChanges :lines="diff" :self-arrive="d.pickupSelf" :hotel="d.hotelName.trim()" /></div>
            </template>
            <div style="display:flex;flex-direction:column;gap:6px">
              <button v-if="noRate.size" type="button" class="bkv2-nb-btn" disabled title="Some trips have no rate · fix Rate Type or change route/zone" style="cursor:not-allowed;color:#A32D2D;border-color:#F5B5B5;background:#FDECEA">⚠ No rate · {{ noRate.size }} trip{{ noRate.size === 1 ? '' : 's' }} · cannot save</button>
              <button v-else-if="focPax" type="button" :class="'bkv2-nb-btn bkvue-confirm' + (ready ? ' pri' : '')" :disabled="!ready || f.saving" :style="ready ? 'background:#BA7517;border-color:#BA7517' : ''" @click="update">{{ ed ? 'Update · FOC review' : 'Submit · FOC review' }}</button>
              <button v-else type="button" class="bkv2-nb-btn pri bkvue-confirm" :disabled="!ready || f.saving" @click="update">{{ ed ? 'Update Booking' : 'Confirm Booking' }} &check;</button>
              <button type="button" class="bkv2-nb-btn bkvue-draft" :disabled="!d.agentId || f.saving" style="width:100%" @click="save('quote')">Save Draft</button>
              <button type="button" class="bkv2-nb-btn ghost" style="width:100%" @click="close">Cancel</button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- §nbDiffAsk · legacy bookingV2EditDiffAsk: what Update will save, asked before it is sent -->
    <div v-if="ask && ed" class="la-modal bkvue-editask" style="z-index:100050" @click.self="ask = false">
      <div class="la-card" style="width:470px;max-width:94vw;padding:18px 20px;display:flex;flex-direction:column;max-height:92vh;border-radius:16px;color:#0F1B3D;text-align:left">
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><div style="font-size:11px;font-weight:700;letter-spacing:.10em;text-transform:uppercase;color:#3E4658">Review changes</div>
          <span style="background:#dbeafe;color:#1e40af;font-size:11.5px;font-weight:700;border-radius:12px;padding:2px 10px;display:inline-flex;align-items:center;gap:6px"><span style="width:6px;height:6px;border-radius:50%;background:#1e40af"></span>Editing</span>
          <span style="margin-left:auto;font-family:'DM Mono',monospace;font-size:11px;color:#5B6170">{{ ed.ext }}</span></div>
        <div style="font-size:19px;font-weight:700;color:#0F1B3D;margin-top:8px;letter-spacing:-.01em">ยืนยันการแก้ไข booking</div>
        <div style="overflow:auto;min-height:0;flex:1 1 auto;margin:12px -6px 0;padding:0 6px">
          <div style="padding:10px 12px;background:#F7F7F5;border:1px solid #ECEBE6;border-radius:10px;display:grid;grid-template-columns:1fr 1fr;gap:8px 14px">
            <div style="min-width:0"><div style="font-size:10px;font-weight:700;letter-spacing:.09em;text-transform:uppercase;color:#5B6170">Agent</div><div style="font-size:13px;font-weight:700;margin-top:2px;overflow-wrap:anywhere">{{ f.agent?.name || '—' }}</div><div v-if="d.voucherRef" style="font-size:11px;color:#5B6170;overflow-wrap:anywhere">Voucher: {{ d.voucherRef }}</div></div>
            <div style="min-width:0"><div style="font-size:10px;font-weight:700;letter-spacing:.09em;text-transform:uppercase;color:#5B6170">Guest</div><div style="font-size:13px;font-weight:700;margin-top:2px;overflow-wrap:anywhere">{{ d.leadPax || '—' }}</div><div style="font-size:11px;color:#5B6170">{{ askPax }} pax</div></div>
            <div v-for="(x, i) in askTrips" :key="i" style="grid-column:1/-1;border-left:3px solid #2F7D32;padding-left:10px"><div style="font-size:12.5px;font-weight:700;color:#0F1B3D">{{ i + 1 }}. {{ x.name }}</div>
              <div style="font-family:'DM Mono',monospace;font-size:11.5px;color:#5B6170">{{ x.date }} · {{ x.pax }} pax <span v-if="x.zone" style="background:#ECEBE6;border-radius:3px;padding:0 5px;font-size:10px">{{ x.zone }}</span></div></div>
          </div>
          <div style="margin-top:16px"><EditChanges :lines="diff" :self-arrive="d.pickupSelf" :hotel="d.hotelName.trim()" /></div>
        </div>
        <button type="button" class="bkvue-editask-yes" style="margin-top:12px;background:#16265C;color:#fff;border:none;border-radius:12px;min-height:48px;font:700 15px inherit;cursor:pointer;width:100%" @click="askYes">Confirm Update · {{ diff.length }} รายการ &check;</button>
        <button type="button" class="bkvue-editask-no" style="margin-top:6px;background:#fff;border:1px solid #CFCFC8;border-radius:10px;min-height:40px;font:600 13px inherit;color:#0F1B3D;cursor:pointer;width:100%" @click="ask = false">&larr; กลับไปแก้</button>
      </div>
    </div>
  </div>
</template>
