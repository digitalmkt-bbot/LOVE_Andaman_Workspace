<!-- §vue6b · Pickup & Drop-off (legacy bookingV2RenderPickupSection): the trips' zone, the pickup area (the server's list for that zone,
     most used first), hotel / location and room, each trip's pickup time (the server's for the area, GET /v1/pickup-time; typed over =
     EDITED, "Reset to auto" asks again), self-arrive, drop-off same or another area and location. A No-Transfer trip takes the server's
     pier area (GET /v1/pickup-areas/no-transfer). Split pickups (รับหลายจุด) are not in Vue yet -->
<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useBookingForm } from '../stores/useBookingForm';
import { areaLabel, dmy, zoneLabel } from './body';
import AreaPicker from './AreaPicker.vue';

const f = useBookingForm();
const d = computed(() => f.draft!);
const area = computed(() => f.areaOf(d.value.pickupAreaId));
const tripZones = computed(() => [...new Set(d.value.trips.filter((t) => t.zone).map((t) => t.zone))]);
const effZone = computed(() => tripZones.value[0] || d.value.pickupZoneFilter || 'PK');
const pickIsNT = computed(() => (area.value && (area.value.zone === 'NoTransfer' || area.value.zone === 'NT')) || d.value.pickupZoneFilter === 'NoTransfer');
const routeName = (id: string) => f.route(id)?.name || id;
const timeTrips = computed(() => d.value.trips.map((t, i) => ({ t, i })).filter((x) => x.t.routeId && (x.t.pickupTime || x.t.date)));

/* the area lists: the pickup's zone, and every zone for the drop-off (legacy: drop anywhere) */
watch(() => d.value.pickupZoneFilter, (z) => void f.loadAreas(z || ''), { immediate: true });
watch(() => d.value.dropoffSame, (same) => { if (!same) void f.loadAreas(''); }, { immediate: true });
const pickupAreas = computed(() => f.areaLists[d.value.pickupZoneFilter || ''] ?? []);
const allAreas = computed(() => f.areaLists[''] ?? []);

/* hotel / location: the names used in this area (GET /v1/hotel-names?area_id=), type to filter, free text kept as typed */
const hotelOpen = ref(false);
const hotelShown = computed(() => {
  const q = d.value.hotelName.trim().toLowerCase();
  const list = d.value.pickupAreaId ? f.hotelNames[d.value.pickupAreaId] ?? [] : [];
  return list.filter((n) => !q || n.toLowerCase().includes(q)).slice(0, 50);
});
function pickHotel(n: string) { d.value.hotelName = n; hotelOpen.value = false; }
function setTime(i: number, e: Event) { f.setTripPickupTime(i, (e.target as HTMLInputElement).value); }
</script>

<template>
  <div class="nbf-pk4">
    <div class="bkv2-nb-row" style="grid-template-columns:auto minmax(0,1fr)">
      <div class="bkv2-nb-field">
        <label class="bkv2-nb-label">Zone <em style="font-weight:500;color:#b4b2a9;font-style:normal">· from trip above</em></label>
        <div class="bkvue-pk-zone" style="padding:0 12px;background:#F7F7F5;border:1.5px solid #ECEBE6;border-radius:10px;font-size:13.5px;font-weight:600;color:var(--ink);display:flex;align-items:center;gap:7px;height:38px;box-sizing:border-box;white-space:nowrap">
          <span style="flex:1">{{ zoneLabel(effZone) }}<span v-if="tripZones.length > 1" style="font-size:9px;color:#a32d2d;font-weight:600;margin-left:4px"> ⚠ trips have mixed zones</span></span>
        </div>
      </div>
      <div class="bkv2-nb-field">
        <label class="bkv2-nb-label">Pickup area * <em style="font-weight:500;color:#b4b2a9;font-style:normal">· type to search</em></label>
        <div v-if="d.pickupZoneFilter === 'NoTransfer' && d.pickupAreaId" class="bkvue-pk-auto" style="padding:0 12px;background:#DDF1EA;border:1.5px solid #DDF1EA;border-radius:10px;font-size:13px;color:#0B5A43;font-weight:600;height:38px;display:flex;align-items:center;gap:8px;box-sizing:border-box"><span style="font-size:11px">✓ AUTO</span><span style="font-family:'DM Mono',monospace;font-size:11px">{{ areaLabel(area) }}</span></div>
        <AreaPicker v-else kind="pickup" :areas="pickupAreas" :value="d.pickupAreaId" :label="areaLabel(area)" @pick="(id) => f.setPickupArea(id)" />
      </div>
    </div>
    <template v-if="area">
      <div class="bkv2-nb-row" style="grid-template-columns:minmax(0,2.2fr) minmax(0,1fr)">
        <div class="bkv2-nb-field">
          <label class="bkv2-nb-label"><template v-if="pickIsNT">Note <em style="font-weight:500;color:#b4b2a9;font-style:normal">· optional · self-arrival</em></template><template v-else>Hotel / Pickup Location</template></label>
          <div class="bkv2-nb-ddwrap" style="position:relative">
            <input id="bkv2-hotel-input" class="bkv2-nb-input" type="text" autocomplete="off" :placeholder="pickIsNT ? 'optional note · guest arrives on their own' : 'e.g. Thavorn Beach Village · Patong main road · etc.'"
              :value="d.hotelName" @input="d.hotelName = ($event.target as HTMLInputElement).value; hotelOpen = true" @focus="hotelOpen = true" @blur="hotelOpen = false">
            <div id="bkv2-hotel-dd" class="bkv2-nb-dd" :class="{ open: hotelOpen && hotelShown.length > 0 }">
              <div v-for="n in hotelShown" :key="n" class="bkv2-nb-dd-item" :data-label="n" @mousedown.prevent="pickHotel(n)"><span class="bkv2-nb-dd-name">{{ n }}</span></div>
            </div>
          </div>
        </div>
        <div class="bkv2-nb-field">
          <label class="bkv2-nb-label">Room #</label>
          <input class="bkv2-nb-input bkvue-room" type="text" placeholder="A-205" :value="d.roomNumber" @input="d.roomNumber = ($event.target as HTMLInputElement).value">
        </div>
      </div>
      <div v-if="timeTrips.length" style="grid-column:1/-1;margin-top:10px;display:flex;flex-direction:column;gap:4px">
        <div style="font-size:11.5px;font-weight:600;color:#3E4658">Pickup time <span style="font-weight:400;color:#5B6170">&middot; per trip &middot; type over it if another time was agreed</span></div>
        <div v-for="x in timeTrips" :key="x.i" class="bkvue-pktime" style="display:flex;align-items:center;gap:10px;padding:8px 12px;background:#F7F7F5;border:1px solid #ECEBE6;border-radius:9px;font-size:12.5px">
          <span style="font-family:'DM Mono',monospace;color:var(--ink-soft);min-width:80px">{{ x.t.date ? dmy(x.t.date) : '—' }}</span>
          <span style="order:-1;flex:1;color:var(--ink);font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">{{ routeName(x.t.routeId) }}</span>
          <input type="text" :class="'bkvue-pktime-' + x.i" :value="x.t.pickupTime" placeholder="—" style="width:136px;height:30px;box-sizing:border-box;text-align:center;font-family:'DM Mono',monospace;font-size:14px;font-weight:500;color:#0F1B3D;background:#fff;border:1.5px solid #C9CCD6;border-radius:8px;padding:0 6px" @change="setTime(x.i, $event)">
          <span v-if="x.t.pickupTime" :style="{ background: x.t.pickupTimeEdited ? '#FBEBD3' : '#DDF1EA', color: x.t.pickupTimeEdited ? '#7A4300' : '#0B5A43', fontSize: '9px', padding: '1px 7px', borderRadius: '5px', fontWeight: 700, letterSpacing: '.06em' }">{{ x.t.pickupTimeEdited ? 'EDITED' : 'AUTO' }}</span>
          <button v-if="x.t.pickupTimeEdited" type="button" class="bkvue-pktime-reset" style="border:none;background:none;color:#0F6CA6;font-size:12px;font-weight:600;cursor:pointer;font-family:inherit;padding:0;white-space:nowrap" @click="f.resetTripPickupTime(x.i)">Reset to auto</button>
        </div>
      </div>
    </template>
  </div>
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:10px;margin-top:12px">
    <label :style="{ display: 'flex', alignItems: 'flex-start', gap: '10px', padding: '10px 12px', background: d.pickupSelf ? '#E8F3FB' : '#fff', border: '1.5px solid ' + (d.pickupSelf ? '#1272B3' : '#C9CCD6'), borderRadius: '10px', cursor: 'pointer' }">
      <input type="checkbox" class="bkvue-pkself" :checked="d.pickupSelf" style="accent-color:#16265C;width:16px;height:16px;margin:2px 0 0;flex:none" @change="d.pickupSelf = !d.pickupSelf">
      <span :style="{ fontSize: '13px', color: d.pickupSelf ? '#0B4F7A' : 'var(--ink)', fontWeight: 600 }">&#128694; ขารับ: ลูกค้ามาเองที่ท่าเรือ (self-arrive · เก็บเรทเต็ม)<span style="display:block;font-size:12px;font-weight:400;color:#5B6170;margin-top:1px">No van on the way out &middot; the full rate still applies</span></span>
    </label>
    <label :style="{ display: 'flex', alignItems: 'flex-start', gap: '10px', padding: '10px 12px', background: d.dropoffSame ? '#E8F3FB' : '#fff', border: '1.5px solid ' + (d.dropoffSame ? '#1272B3' : '#C9CCD6'), borderRadius: '10px', cursor: 'pointer' }">
      <input type="checkbox" class="bkvue-dropsame" :checked="d.dropoffSame" style="accent-color:#16265C;width:16px;height:16px;margin:2px 0 0;flex:none" @change="f.toggleDropoffSame()">
      <span :style="{ fontSize: '13px', color: d.dropoffSame ? '#0B4F7A' : 'var(--ink)', fontWeight: 600 }">Drop-off same as pickup<span style="display:block;font-size:12px;font-weight:400;color:#5B6170;margin-top:1px">Untick to choose another area and location for the way back</span></span>
    </label>
    <div v-if="d.pickupSelf && d.hotelName.trim()" style="grid-column:1/-1;padding:8px 12px;background:#FBE3E0;border-radius:10px;font-size:12.5px;color:#8E2019;line-height:1.45">&#9888; ติ๊ก self-arrive (ลูกค้ามาเอง) แต่กรอกโรงแรม "<b>{{ d.hotelName }}</b>" ไว้ — <b>ขาไปลูกค้ามาเอง ไม่มีรถไปรับ</b> · ขากลับรถยังส่งที่โรงแรมนี้ · ถ้าต้องให้รถไปรับที่โรงแรม เอาติ๊กออก</div>
  </div>
  <div v-if="!d.dropoffSame" class="bkv2-nb-row" style="margin-top:10px;grid-template-columns:minmax(0,1fr) minmax(0,1.4fr)">
    <div class="bkv2-nb-field">
      <label class="bkv2-nb-label">Drop-off area <em style="font-weight:500;color:#b4b2a9;font-style:normal">· zone</em></label>
      <AreaPicker kind="dropoff" :areas="allAreas" :value="d.dropoffAreaId" :label="areaLabel(f.areaOf(d.dropoffAreaId))" @pick="(id) => f.setDropoffArea(id)" />
    </div>
    <div class="bkv2-nb-field">
      <label class="bkv2-nb-label">Drop-off Location</label>
      <input class="bkv2-nb-input bkvue-droploc" type="text" placeholder="e.g. Airport · Hotel name · Patong main road" :value="d.dropoffHotelName" @input="d.dropoffHotelName = ($event.target as HTMLInputElement).value">
    </div>
  </div>
  <div style="margin-top:12px;padding:10px 12px;background:#fff;border:1px solid #D5D7DE;border-radius:12px;font-size:12px;color:var(--ink-soft);font-style:italic">&#128652; แยกคน · รับหรือส่งคนละที่ (split pickups) · not in Vue yet · use legacy Booking for these for now</div>
</template>
