<!-- §vue3a · the booking sheet (legacy bkVcDoc): the same 900px document, the same inline look, so a side-by-side read matches and
     a Copy / Save later makes the same picture. Every value comes from voucher.ts (the server's booking). -->
<script setup lang="ts">
import { computed } from 'vue';
import type { Voucher } from './voucher';

const props = defineProps<{ v: Voucher; allNames: boolean }>();

const NAVY = '#0B1E5B', CY = '#00B4E0', MUT = '#6B7693', SUB = '#3E4A6B', LINE = '#DCE3EC', YEL = '#FFE45C';
const MONO = "font-family:'DM Mono',monospace;";
const LAB = 'font-size:10.5px;font-weight:700;letter-spacing:.09em;color:' + MUT + ';text-transform:uppercase;';
const GMAX = 10;

const guests = computed(() => {
  const g = props.v.guests;
  const more = !props.allNames && g.length > GMAX ? g.length - GMAX : 0;
  return { list: more ? g.slice(0, GMAX) : g, more, count: g.length };
});
const side = computed(() => !!props.v.billing || (props.v.guest && !!props.v.cot));
const statusCol = computed(() => props.v.statusTone === 'bad' ? '#C8102E' : props.v.statusTone === 'wait' ? '#9A5B00' : MUT);
const cell = (n: number) => 'display:block;' + MONO + 'font-size:15px;font-weight:500;color:' + (n ? NAVY : '#B4BDCF');
</script>

<template>
  <div class="bkvc2-doc" :style="`width:900px;box-sizing:border-box;background:#fff;color:${NAVY};font-family:'DM Sans','IBM Plex Sans Thai',sans-serif;border-radius:14px;overflow:hidden;text-align:left;line-height:1.35`">
    <div :style="`display:flex;align-items:center;gap:14px;padding:16px 28px;background:${NAVY};color:#fff;border-bottom:5px solid ${CY}`">
      <div><div style="font-size:21px;font-weight:800;letter-spacing:.1em;line-height:1.1">LOVE ANDAMAN</div><div style="font-size:12px;font-style:italic;color:#B9C6E8">Your experience, Our Passion</div></div>
      <div style="margin-left:auto;text-align:right"><div style="font-size:13px;font-weight:700;letter-spacing:.14em">BOOKING CONFIRMATION</div>
        <div :style="`margin-top:3px;display:inline-block;padding:2px 10px;border-radius:10px;background:${CY};font-size:11px;font-weight:700;letter-spacing:.1em`">{{ v.guest ? 'GUEST COPY' : 'AGENT COPY' }}</div></div>
    </div>

    <div :style="`display:grid;grid-template-columns:${v.vref ? '1.25fr 1fr 1fr' : '1.25fr 1fr'};border-bottom:1px solid ${LINE}`">
      <div style="padding:14px 28px;min-width:0"><div :style="LAB">{{ v.vref ? 'Agent voucher no.' : 'Love Andaman booking no.' }}</div>
        <div :style="`margin-top:2px;${MONO}font-size:25px;font-weight:500;color:#C8102E;overflow-wrap:anywhere;line-height:1.15`">{{ v.vref || v.code || '—' }}</div></div>
      <div v-if="v.vref" :style="`padding:14px 18px;border-left:1px solid ${LINE};min-width:0`"><div :style="LAB">Love Andaman booking no.</div>
        <div :style="`margin-top:5px;${MONO}font-size:18px;font-weight:500;overflow-wrap:anywhere`">{{ v.code || '—' }}</div></div>
      <div :style="`padding:14px 18px;border-left:1px solid ${LINE};min-width:0`"><div :style="LAB + 'color:' + statusCol">{{ v.status }}</div>
        <div style="margin-top:5px;font-size:14px;font-weight:600">{{ v.when }}{{ v.whenTime ? ' · ' + v.whenTime : '' }}</div>
        <div v-if="v.by" :style="`font-size:12px;color:${MUT}`">by {{ v.by }}</div></div>
    </div>

    <div :style="`display:grid;grid-template-columns:1fr 1fr;border-bottom:2px dashed ${LINE}`">
      <div style="padding:14px 28px 16px;min-width:0"><div :style="LAB">Booked by{{ v.isB2C ? '' : ' (agent)' }}</div><div style="margin-top:3px;font-size:18px;font-weight:700">{{ v.agentName }}</div></div>
      <div :style="`padding:14px 18px 16px;border-left:1px solid ${LINE};min-width:0`"><div :style="LAB">Lead guest</div><div style="margin-top:3px;font-size:18px;font-weight:700">{{ v.lead || '—' }}</div>
        <div v-if="v.leadBits.length || v.langs.length" :style="`margin-top:4px;display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-size:13px;color:${SUB}`">
          <span v-if="v.leadBits.length" style="overflow-wrap:anywhere;min-width:0">{{ v.leadBits.join(' · ') }}</span>
          <span v-if="v.langs.length" style="padding:3px 11px;border-radius:7px;background:#DDF1EA;color:#0B5A43;font-size:13.5px;font-weight:700;white-space:nowrap"><span style="font-size:10.5px;letter-spacing:.08em;opacity:.85">GUIDE</span>&nbsp; {{ v.langs.join(', ') }}</span>
        </div></div>
    </div>

    <div style="padding:16px 28px 4px">
      <div style="display:flex;align-items:center;gap:10px;height:36px;padding:0 16px;border-radius:8px;background:#E3F6FB"><span :style="`width:7px;height:7px;border-radius:4px;background:${CY}`"></span><span style="font-size:13px;font-weight:800;letter-spacing:.1em">TRIPS</span>
        <span :style="`margin-left:auto;font-size:12.5px;color:${SUB}`">{{ v.trips.length }} trip{{ v.trips.length === 1 ? '' : 's' }}{{ v.paxAll ? ' · ' + v.paxAll + ' guest' + (v.paxAll === 1 ? '' : 's') : '' }}</span></div>

      <div v-for="t in v.trips" :key="t.key" :style="`display:grid;grid-template-columns:5px minmax(0,1fr);gap:14px;padding:14px 0;border-bottom:1px solid ${LINE}`">
        <div :style="`border-radius:3px;background:${t.color}`"></div>
        <div>
          <div style="display:flex;align-items:baseline;gap:10px;flex-wrap:wrap"><span style="font-size:16px;font-weight:700">{{ t.routeName }}</span>
            <span v-for="k in t.kinds" :key="k" :style="`padding:1px 8px;border-radius:6px;background:#EEF2F8;font-size:11.5px;font-weight:600;color:${SUB}`">{{ k }}</span>
            <span v-if="t.upgrade" style="padding:1px 8px;border-radius:6px;background:#F4E8FB;font-size:11.5px;font-weight:600;color:#4A1D6E">{{ t.upgrade }}</span></div>
          <div style="display:grid;grid-template-columns:1fr 1fr 1.5fr;gap:12px;margin-top:8px;align-items:start">
            <div><div :style="LAB">Trip date</div><div :style="`display:inline-block;margin-top:2px;padding:2px 9px;border-radius:6px;background:${YEL};${MONO}font-size:17px;font-weight:500;color:${NAVY}`">{{ t.date }}</div>
              <div v-if="t.dow" :style="`font-size:12px;color:${MUT}`">{{ t.dow }}</div></div>
            <div><div :style="LAB">Pier</div><div style="font-size:14px;font-weight:600">{{ t.pier || '—' }}</div><div v-if="t.departs" :style="`font-size:12px;color:${MUT}`">Departs {{ t.departs }}</div></div>
            <div v-if="t.vehicle" style="border-radius:8px;background:#EEF2F8;padding:7px 12px"><div :style="LAB">Vehicle</div><div style="font-size:15px;font-weight:700">{{ t.vehicle.name }} × {{ t.vehicle.qty }}</div></div>
            <div v-else style="display:flex;align-items:center;border-radius:8px;background:#EEF2F8;padding:5px 4px">
              <span v-for="c in ([['ADULT', t.pax.ad], ['CHILD', t.pax.chd], ['INFANT', t.pax.inf], ['FOC', t.pax.foc], ['TOTAL', t.pax.total]] as [string, number][])" :key="c[0]" style="flex:1;text-align:center">
                <span :style="`display:block;font-size:10px;font-weight:700;letter-spacing:.06em;color:${MUT}`">{{ c[0] }}</span><span :style="cell(c[1])">{{ c[1] || '·' }}</span></span>
            </div>
          </div>
          <div v-if="t.self" style="margin-top:10px;padding:10px 14px;border:1.5px dashed #C4611A;border-radius:8px;background:#FFF8EC;color:#7A4300;font-size:13.5px;display:flex;gap:14px;align-items:center">
            <div style="flex:1;min-width:0"><b>SELF-ARRIVE · no transfer arranged</b>
              <template v-if="t.pier"><br>Please make your own way to <b>{{ t.pier }} pier</b>{{ t.time ? '.' : ' before departure time.' }}</template></div>
            <div v-if="t.time" :style="`flex:none;text-align:center;white-space:nowrap;padding:6px 14px;border-radius:8px;background:${YEL}`"><div style="font-size:10.5px;font-weight:700;letter-spacing:.08em;color:#5E4300">BE AT THE PIER</div>
              <div :style="`${MONO}font-size:18px;font-weight:500;color:${NAVY}`">{{ t.time }}</div></div>
          </div>
          <div v-else style="margin-top:10px;padding:10px 14px;border-radius:8px;background:#F4F6FA;display:flex;gap:14px;align-items:center">
            <div style="flex:1;min-width:0"><div :style="LAB">Pickup</div>
              <div style="margin-top:1px;font-size:18px;font-weight:700;line-height:1.25"><template v-if="v.hotel">{{ v.hotel }}</template><span v-else style="color:#B4BDCF">not set</span></div>
              <div v-if="v.room" style="font-size:16px;font-weight:600">Room {{ v.room }}</div>
              <div v-if="v.zoneTxt" :style="`font-size:12.5px;color:${SUB}`">{{ v.zoneTxt }}</div>
              <div v-if="!v.dropDiff" :style="`margin-top:3px;font-size:12.5px;color:${SUB}`">Drop-off: same place</div></div>
            <div v-if="v.dropDiff" :style="`flex:1;min-width:0;align-self:stretch;padding-left:14px;border-left:2px solid ${LINE}`"><div :style="LAB + 'color:#C4611A'">Drop-off · different place</div>
              <div style="margin-top:1px;font-size:18px;font-weight:700;line-height:1.25">{{ v.dropName }}</div></div>
            <div :style="`flex:none;text-align:center;white-space:nowrap;padding:6px 14px;border-radius:8px;background:${YEL}`"><div style="font-size:10.5px;font-weight:700;letter-spacing:.08em;color:#5E4300">PICKUP TIME</div>
              <div :style="`${MONO}font-size:18px;font-weight:500;color:${NAVY}`">{{ t.time || 'to be confirmed' }}</div></div>
          </div>
        </div>
      </div>
      <div v-if="!v.trips.length" :style="`padding:18px;text-align:center;color:${MUT}`">No trip on this booking</div>

      <div v-if="v.alt.length" style="margin-top:12px;padding:10px 14px;border-radius:8px;background:#F3EEFB"><div :style="LAB + 'color:#5B289A'">Split pickup · {{ v.alt.length }} more place{{ v.alt.length === 1 ? '' : 's' }}</div>
        <div v-for="(a, i) in v.alt" :key="i" style="display:flex;gap:10px;align-items:baseline;margin-top:4px;font-size:14px"><span :style="MONO + 'font-weight:500;white-space:nowrap'">{{ a.qty }} pax</span><span style="font-weight:600">{{ a.place }}</span>
          <span v-if="a.drop" style="color:#B4541A;font-weight:600">→ Drop-off: {{ a.drop }}</span></div></div>
      <div v-if="v.services.length" style="display:flex;gap:10px;margin-top:12px;font-size:13.5px;align-items:baseline"><span :style="LAB + 'white-space:nowrap'">Add-ons</span><span style="flex:1;font-weight:600">{{ v.services.join(' · ') }}</span></div>
      <div v-if="v.cot" style="margin-top:12px;padding:9px 14px;border:1.5px dashed #C4611A;border-radius:8px;background:#FFF8EC;color:#7A4300;font-size:13.5px"><b>Cash on tour · {{ v.cot }}</b> — the guest pays this at the pier on the day.</div>
    </div>

    <div :style="`display:grid;grid-template-columns:${side ? 'minmax(0,1fr) 290px' : 'minmax(0,1fr)'};gap:20px;padding:16px 28px 20px;align-items:start`">
      <div>
        <div :style="LAB">Guests{{ guests.count > GMAX ? ' · ' + guests.count : '' }}</div>
        <template v-if="guests.count">
          <div v-for="(g, i) in guests.list" :key="i" :style="`display:flex;gap:12px;padding:7px 0;border-bottom:1px dashed ${LINE};font-size:14px`"><span :style="`width:18px;color:${MUT}`">{{ i + 1 }}.</span>
            <span style="flex:1;font-weight:600">{{ g.name }}<template v-if="g.tag">{{ ' ' }}<span :style="`font-weight:400;color:${MUT}`">{{ g.tag }}</span></template></span>
            <span :style="`width:60px;color:${SUB}`">{{ g.type }}</span><span :style="`width:90px;text-align:right;color:${SUB}`">{{ g.nat }}</span></div>
          <div v-if="guests.more" :style="`padding:8px 0;font-size:13.5px;font-weight:600;color:${SUB}`">+ {{ guests.more }} more guest{{ guests.more === 1 ? '' : 's' }}</div>
        </template>
        <div v-else :style="`padding:7px 0;font-size:13px;color:${MUT}`">No guest names on this booking</div>
        <template v-if="v.requests.length">
          <div :style="'margin-top:14px;' + LAB">Requests</div>
          <div style="margin-top:5px;padding:9px 14px;border-radius:8px;background:#FFF8E0;color:#5E4300;font-size:13.5px;line-height:1.6">
            <template v-for="(r, i) in v.requests" :key="i"><br v-if="i"><b>{{ r.label }}</b>{{ ' ' }}<span v-if="r.pre" style="white-space:pre-wrap">{{ r.text }}</span><template v-else>{{ r.text }}</template></template>
          </div>
        </template>
      </div>
      <div v-if="v.billing" style="padding:14px 16px 16px;border-radius:12px;background:#EEF2F8">
        <div style="display:flex;align-items:center;gap:8px"><span style="font-size:13px;font-weight:800;letter-spacing:.1em">BILLING</span>
          <span v-if="v.billing.pill" :style="`margin-left:auto;padding:2px 9px;border-radius:10px;background:${NAVY};color:#fff;${MONO}font-size:10.5px;letter-spacing:.06em`">{{ v.billing.pill }}</span></div>
        <div v-if="v.billing.rows.length" style="margin-top:4px">
          <div v-for="(r, i) in v.billing.rows" :key="i" :style="`display:flex;justify-content:space-between;padding:5px 0;font-size:13.5px;color:${r.tone === 'extra' ? '#7A4300' : r.tone === 'disc' ? '#0B7A4B' : NAVY}`"><span>{{ r.label }}</span><span :style="MONO">{{ r.amount }}</span></div></div>
        <div :style="`display:flex;justify-content:space-between;align-items:baseline;margin-top:6px;padding:10px 0 6px;border-top:2px solid ${CY};font-size:16px;font-weight:800`"><span>{{ v.isB2C ? 'Total' : 'Net to invoice' }}</span><span :style="MONO + 'font-weight:500'">{{ v.billing.total }}</span></div>
        <div v-if="!v.isB2C" :style="`font-size:12px;color:${SUB};line-height:1.5`">Billed to {{ v.agentName }}.</div>
        <div v-if="v.cot" style="display:flex;justify-content:space-between;margin-top:8px;padding-top:8px;border-top:1px dashed #C9D2E0;font-size:13px;color:#7A4300;font-weight:600"><span>Guest pays at pier</span><span :style="MONO">{{ v.cot }}</span></div>
      </div>
      <div v-else-if="v.guest && v.cot" style="padding:14px 16px 16px;border-radius:12px;background:#EEF2F8"><div style="font-size:13px;font-weight:800;letter-spacing:.1em">ON THE DAY</div>
        <div :style="`display:flex;justify-content:space-between;margin-top:8px;padding:8px 0;border-top:2px solid ${CY};font-size:14px;font-weight:700;color:#7A4300`"><span>Pay at the pier</span><span :style="MONO + 'font-weight:500'">{{ v.cot }}</span></div>
        <div :style="`font-size:12.5px;color:${SUB};line-height:1.5`">Cash on tour. Everything else is arranged through {{ v.agentName }}.</div></div>
    </div>

    <div :style="`padding:10px 28px 12px;background:#F4F6FA;border-top:1px solid ${LINE};font-size:11.5px;color:${SUB};display:flex;gap:16px`"><span>LOVE ISLAND CO.,LTD. · T.TALAD NUEA, A.MUENG, PHUKET 83000 · MOBILE +66 (0)887654678</span>
      <span style="margin-left:auto;white-space:nowrap">{{ v.vref ? 'Please quote the voucher no. on the day of travel' : '' }}</span></div>
  </div>
</template>
