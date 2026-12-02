<!-- §vue4d · legacy's "Lock seats" / "Edit lock" window (bookingV2RenderLockModal + bookingV2LockFormFields): markup, inline styles
     and words copied. The form only collects; the parent checks the shape and sends (lockForms.ts createReq / editBody).
     The route list is the server's boat routes under their pier. A bulk lock's "· N รอบ" is the server's departures count, shown
     only while the route, range and weekdays are the saved ones (legacy counts the route's sailing days in the browser).
     Drawn in place (no Teleport), inside #view-booking-vue, so legacy's form classes (bkv2-nb-label / -input, scoped to the booking
     views) style it as they style legacy's. -->
<script setup lang="ts">
import { computed } from 'vue';
import { t } from '../../core/i18n';
import type { Lock, Names } from './locks';
import { dmy, dowTxt, routeGroups, type LockForm } from './lockForms';

const props = defineProps<{ form: LockForm; names: Names; editing: Lock | null; locked: boolean; busy?: boolean }>();
const emit = defineEmits<{ (e: 'close'): void; (e: 'submit'): void }>();
const f = props.form;
const DOWL = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];
const isBulk = computed(() => f.scope === 'bulk');
const groups = computed(() => routeGroups(props.names, f.routeId, t));
const agents = computed(() => [...props.names.agent.values()].map((a) => a.name));
/** the server's departures of the saved bulk lock, while the form still says the same route, range and weekdays */
const peek = computed<number | null>(() => {
  const l = props.editing;
  if (!l || !l.isGroup || l.departures == null) return null;
  return f.routeId === l.routeId && f.dateFrom === l.dateFrom && f.dateTo === l.dateTo && f.dow.slice().sort().join(',') === l.dow.slice().sort().join(',') ? l.departures : null;
});
function toggleDow(i: number) { const k = f.dow.indexOf(i); if (k >= 0) f.dow.splice(k, 1); else f.dow.push(i); }
const scopeBtn = (on: boolean) => `border:none;cursor:pointer;font-family:inherit;font-size:11.5px;font-weight:700;padding:5px 13px;background:${on ? '#C0392B' : '#fff'};color:${on ? '#fff' : '#9a3b21'};border-radius:6px`;
const dowBtn = (on: boolean) => `width:40px;height:32px;border-radius:8px;border:1px solid ${on ? '#5B3FA5' : 'var(--border)'};background:${on ? '#5B3FA5' : '#FBFAF7'};color:${on ? '#fff' : 'var(--ink-soft)'};font-family:inherit;font-size:11.5px;font-weight:600;cursor:pointer`;
const LAB = 'display:block;margin-bottom:4px';
const EM = 'font-weight:500;color:#b4b2a9;font-style:normal';
</script>

<template>
    <div class="bkvue-lk-form" style="position:fixed;inset:0;background:rgba(15,23,42,.45);z-index:9998;display:flex;align-items:center;justify-content:center;padding:20px" @click.self="emit('close')">
      <div class="bkv2-locks" style="background:#fff;border-radius:15px;width:720px;max-width:96vw;max-height:92vh;overflow:auto;box-shadow:0 16px 50px rgba(0,0,0,.3)">
        <div style="padding:14px 18px;border-bottom:1px solid var(--border);display:flex;align-items:center;gap:10px">
          <div style="flex:1"><div style="font-size:9.5px;font-weight:700;letter-spacing:.07em;color:#C0392B;text-transform:uppercase">{{ editing ? 'Edit lock' : 'Lock seats' }}</div><div style="font-size:15.5px;font-weight:700;color:var(--ink);margin-top:2px">{{ editing ? 'แก้รายละเอียดล็อก' : 'กันที่นั่งไว้ก่อน' }}{{ f.date ? ` · ${f.date}` : '' }}</div></div>
          <button type="button" style="border:none;background:transparent;font-size:20px;color:var(--ink-soft);cursor:pointer;line-height:1" @click="emit('close')">&times;</button>
        </div>
        <div style="padding:16px 18px">
          <div v-if="locked" data-lkf="locked" style="margin-bottom:12px;background:#FFF7ED;border:1px solid #FED7AA;color:#9A3412;border-radius:10px;padding:9px 12px;font-size:11.5px;line-height:1.55">
            ล็อกนี้มีใบจองดึงที่นั่งไปแล้ว · แก้ได้เฉพาะ<b>จำนวนที่นั่ง กติกาปล่อยคืน และโน้ต</b><br>
            เส้นทาง วันที่ และผู้ถือ ย้ายไม่ได้ เพราะใบจองที่ดึงไปแล้วผูกอยู่กับของเดิม
          </div>
          <div style="display:flex;align-items:center;gap:9px;margin-bottom:12px">
            <span style="font-size:10px;font-weight:700;color:var(--ink-soft);text-transform:uppercase;letter-spacing:.05em">แบบ</span>
            <span style="display:inline-flex;background:#F7E9E6;border:1px solid #EAC6BF;border-radius:8px;padding:3px;gap:2px"><button type="button" data-lkf-scope="day" :disabled="locked" :style="scopeBtn(f.scope === 'day')" @click="f.scope = 'day'">รายวัน · วันเดียว</button><button type="button" data-lkf-scope="bulk" :disabled="locked" :style="scopeBtn(f.scope === 'bulk')" @click="f.scope = 'bulk'">Bulk · ช่วงวันที่</button></span>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:12px;align-items:flex-end">
            <div style="flex:2 1 210px;min-width:190px"><label class="bkv2-nb-label" :style="LAB">เส้นทาง</label><select v-model="f.routeId" data-lkf="route" class="bkv2-nb-input" :disabled="locked" style="width:100%"><option value="">— เลือกเส้นทาง —</option><optgroup v-for="g in groups" :key="g.pier" :label="g.label"><option v-for="r in g.routes" :key="r.id" :value="r.id">{{ r.name }}</option></optgroup></select></div>
            <div v-if="isBulk" style="flex:1 1 300px;min-width:270px"><label class="bkv2-nb-label" :style="LAB">ช่วงวันที่</label>
              <div style="display:flex;align-items:center;gap:7px">
                <input v-model.lazy="f.dateFrom" data-lkf="from" class="bkv2-nb-input" :disabled="locked" type="date" style="flex:1">
                <span style="color:var(--ink-faint)">&rarr;</span>
                <input v-model.lazy="f.dateTo" data-lkf="to" class="bkv2-nb-input" :disabled="locked" type="date" :min="f.dateFrom" style="flex:1">
              </div></div>
            <div v-else style="flex:1 1 150px;min-width:140px"><label class="bkv2-nb-label" :style="LAB">วันที่</label><input v-model.lazy="f.date" data-lkf="date" class="bkv2-nb-input" :disabled="locked" type="date" style="width:100%"></div>
            <div style="flex:1 1 130px;min-width:120px"><label class="bkv2-nb-label" :style="LAB">ผู้ถือ</label><select v-model="f.holderType" data-lkf="holder" class="bkv2-nb-input" :disabled="locked" style="width:100%">
              <option value="office">Office hold</option>
              <option value="agent">Agent</option>
              <option value="global">Global pool</option>
            </select></div>
            <div v-if="f.holderType === 'agent'" style="flex:1 1 170px;min-width:150px"><label class="bkv2-nb-label" :style="LAB">Agent</label><input v-model="f.holderName" data-lkf="agent" class="bkv2-nb-input" :disabled="locked" list="bkvue-lock-agents" placeholder="พิมพ์ชื่อเอเจ้น…" style="width:100%"><datalist id="bkvue-lock-agents"><option v-for="(a, i) in agents" :key="i" :value="a"></option></datalist></div>
          </div>
          <div v-if="isBulk" style="margin-top:13px"><label class="bkv2-nb-label" :style="LAB">วันในสัปดาห์ <em :style="EM">· ไม่ติ๊ก = ทุกวัน</em></label>
            <div style="display:flex;gap:5px;flex-wrap:wrap"><button v-for="(d, i) in DOWL" :key="i" type="button" :data-lkf-dow="i" :disabled="locked" :style="dowBtn(f.dow.includes(i))" @click="toggleDow(i)">{{ d }}</button></div></div>
          <div style="display:flex;flex-wrap:wrap;gap:12px;align-items:flex-end;margin-top:13px">
            <div style="flex:0 1 150px;min-width:130px"><label class="bkv2-nb-label" :style="LAB">{{ isBulk ? 'ที่นั่งต่อรอบ' : 'ที่นั่ง' }}</label><input v-model="f.qty" data-lkf="qty" class="bkv2-nb-input" type="number" min="1" placeholder="เช่น 10" style="width:100%"></div>
            <div v-if="isBulk" style="flex:1 1 260px;min-width:240px"><label class="bkv2-nb-label" :style="LAB">ปล่อยคืน <em :style="EM">· ก่อนวันเดินทางแต่ละรอบ</em></label>
              <div style="display:flex;align-items:center;gap:6px">
                <input v-model="f.releaseDaysBefore" data-lkf="rdb" class="bkv2-nb-input" type="number" min="0" style="width:66px">
                <span style="font-size:11.5px;color:var(--ink-soft);white-space:nowrap">วันก่อน เวลา</span>
                <input data-lkf="rtime" class="bkv2-nb-input" type="time" :value="f.releaseTime || '18:00'" style="width:112px" @change="f.releaseTime = ($event.target as HTMLInputElement).value">
              </div></div>
            <!-- §lkExpTime (main 8f51ea2b, legacy bookingV2LockFormFields): the date and the release time (Thai) · no time = the end of the day -->
            <div v-else style="flex:1 1 260px;min-width:240px"><label class="bkv2-nb-label" :style="LAB">หมดอายุ <em :style="EM">· ปล่อยคืนอัตโนมัติ · ไม่ใส่เวลา = สิ้นวัน</em></label>
              <div style="display:flex;align-items:center;gap:6px">
                <input v-model.lazy="f.expiry" data-lkf="expiry" class="bkv2-nb-input" type="date" style="flex:1;min-width:0">
                <span style="font-size:11.5px;color:var(--ink-soft);white-space:nowrap">เวลา</span>
                <input v-model.lazy="f.expiryTime" data-lkf="exptime" class="bkv2-nb-input" type="time" style="width:132px">
              </div></div>
            <div style="flex:1 1 100%"><label class="bkv2-nb-label" :style="LAB">โน้ต</label><input v-model="f.reason" data-lkf="reason" class="bkv2-nb-input" placeholder="เช่น allotment รายสัปดาห์ · กรุ๊ปสอบถาม" style="width:100%"></div>
          </div>
          <div data-lkf="summary" style="margin-top:13px;font-size:11.5px;color:var(--ink-soft);background:#F7F6F1;border-radius:9px;padding:9px 12px;line-height:1.55">
            <template v-if="isBulk">กันไว้ <b>{{ f.qty || '—' }} ที่ทุกรอบ</b> ที่ออกระหว่าง <b>{{ dmy(f.dateFrom) }} – {{ dmy(f.dateTo || f.dateFrom) }}</b> เฉพาะวัน <b>{{ dowTxt(f.dow) }}</b>
              <b v-if="f.dateFrom && peek != null" :style="`color:${peek ? '#0F6E56' : '#A32D2D'}`">· {{ peek }} รอบ</b><br>
              จองวันไหนไปก็ตัดยอดเฉพาะวันนั้น วันอื่นยังมี {{ f.qty || '—' }} ที่เต็ม · พอถึง <b>{{ f.releaseDaysBefore || 0 }} วันก่อนเดินทาง เวลา {{ f.releaseTime || '18:00' }}</b> ระบบจะ<b>เตือน</b>ว่าเลยกำหนดปล่อย แต่ที่นั่งยังกันไว้จนกว่าจะกดปล่อยเอง</template>
            <template v-else>กันที่นั่งไว้เฉพาะรอบของวันนั้นวันเดียว</template>
          </div>
          <div v-if="isBulk && f.dateFrom && peek === 0" style="margin-top:10px;background:#FDECEA;border:1px solid #F5C9C4;color:#A32D2D;border-radius:10px;padding:9px 12px;font-size:11.5px;line-height:1.55">
            <b>ล็อกนี้ยังไม่ครอบรอบไหนเลย</b> — ช่วง {{ dmy(f.dateFrom) }} – {{ dmy(f.dateTo || f.dateFrom) }} ไม่มีวัน <b>{{ dowTxt(f.dow) }}</b> ที่เส้นทางนี้ออก<br>
            บันทึกไปก็จะไม่ขึ้นใน manifest วันไหนเลย · <template v-if="!f.dateTo">ส่วนใหญ่เกิดจาก<b>ยังไม่ได้ใส่วันจบ</b> ช่วงจึงเหลือวันเดียว</template><template v-else>ลองตรวจวันในสัปดาห์ที่ติ๊กไว้</template>
          </div>
        </div>
        <div style="display:flex;gap:8px;justify-content:flex-end;padding:12px 18px;background:#fafafa;border-top:1px solid var(--border)">
          <button type="button" style="font-size:12px;font-weight:600;color:var(--ink-soft);background:#fff;border:1px solid var(--border);border-radius:9px;padding:8px 14px;cursor:pointer;font-family:inherit" @click="emit('close')">ยกเลิก</button>
          <button type="button" data-lkf="go" class="bkv2-newbtn2" :disabled="busy" style="font-size:12px" @click="emit('submit')">{{ editing ? 'บันทึกการแก้ไข' : 'สร้างล็อก' }}</button>
        </div>
      </div>
    </div>
</template>
