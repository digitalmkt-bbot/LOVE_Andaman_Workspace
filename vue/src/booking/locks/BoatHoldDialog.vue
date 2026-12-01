<!-- §vue4d · legacy's "Hold whole boat" window (bookingV2BoatLockModal), new and edit: markup, inline styles and words copied.
     The boat list is the server's (GET /v1/seat-locks/boat-options): each boat of the route's pier that day with ok / why /
     the route it is placed on, and for a boat that cannot be held the bookings on it (blockers). The parent reads the list and
     sends (lockForms.ts holdReq). -->
<script setup lang="ts">
import { computed } from 'vue';
import { t } from '../../core/i18n';
import type { Names } from './locks';
import { boatRowLabel, type BoatOption, type HoldForm } from './lockForms';

const props = defineProps<{ form: HoldForm; names: Names; options: BoatOption[] | null; busy?: boolean }>();
const emit = defineEmits<{ (e: 'close'): void; (e: 'submit'): void; (e: 'pick', id: string): void; (e: 'charter'): void; (e: 'release'): void }>();
const f = props.form;
const routes = computed(() => [...props.names.route.entries()].filter(([, r]) => !r.land).map(([id, r]) => ({ id, name: r.name })));
const agents = computed(() => [...props.names.agent.values()].map((a) => a.name));
const list = computed(() => props.options ?? []);
const pick = computed(() => list.value.find((b) => b.boat_id === f.boatId) ?? null);
const capNow = computed(() => pick.value?.capacity ?? 0);
const boatName = computed(() => (f.boatId ? pick.value?.name || props.names.boat.get(f.boatId) || f.boatId : ''));
const blk = computed(() => (pick.value && !pick.value.ok ? pick.value.blockers ?? null : null));
const ready = computed(() => !!(f.routeId && f.date && f.boatId && f.expiry && pick.value && pick.value.ok));
const agentNm = (id: string | null | undefined) => (id ? props.names.agent.get(id)?.name || id : '');
const lab = 'display:block;font-size:9.5px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:#6e675e;margin-bottom:5px';
const inp = 'width:100%;border:1px solid var(--border);border-radius:8px;background:#FCFBF9;padding:8px 10px;font-family:inherit;font-size:12.5px;color:var(--ink)';
const dot = (on: boolean) => `width:13px;height:13px;border-radius:50%;flex:none;border:2px solid ${on ? '#6B289A' : '#C3BCB2'};background:${on ? '#6B289A' : 'transparent'};box-shadow:${on ? 'inset 0 0 0 2.5px #fff' : 'none'}`;
const pillBox = (on: boolean) => `flex:1 1 220px;cursor:pointer;border:1px solid ${on ? '#6B289A' : 'var(--border)'};background:${on ? '#F3EBFA' : '#FCFBF9'};border-radius:10px;padding:10px 12px;${on ? 'box-shadow:inset 0 0 0 1px #6B289A' : ''}`;
const rowStyle = (b: BoatOption) => `display:flex;align-items:center;gap:10px;padding:8px 11px;border-bottom:1px solid #EFECE6;font-size:12.5px;${b.ok ? 'cursor:pointer;' : 'background:#F7F5F2;color:#a8a29a;'}${f.boatId === b.boat_id ? 'background:#F3EBFA;' : ''}`;
const td = 'padding:6px 11px;border-bottom:1px solid #F0EDE7';
</script>

<template>
  <Teleport to="body">
    <div class="bkvue-lk-hold" style="position:fixed;inset:0;background:rgba(15,23,42,.45);z-index:9998;display:flex;align-items:center;justify-content:center;padding:20px" @click.self="emit('close')">
      <div class="bkv2-locks" style="background:#fff;border-radius:15px;width:760px;max-width:96vw;max-height:92vh;overflow:auto;box-shadow:0 16px 50px rgba(0,0,0,.3)">
        <div style="padding:14px 18px;border-bottom:1px solid var(--border);display:flex;align-items:center;gap:10px">
          <div style="flex:1">
            <div style="font-size:9.5px;font-weight:700;letter-spacing:.07em;color:#6B289A;text-transform:uppercase">Hold whole boat</div>
            <div style="font-size:15.5px;font-weight:700;margin-top:2px">{{ f.editId ? 'แก้ไขใบล็อกเรือทั้งลำ' : 'ล็อกเรือทั้งลำ · ใบใหม่' }}</div>
          </div>
          <button type="button" style="border:none;background:transparent;font-size:20px;color:var(--ink-soft);cursor:pointer;line-height:1" @click="emit('close')">&times;</button>
        </div>
        <div style="padding:16px 18px">
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px">
            <div><label :style="lab">เส้นทาง</label>
              <select v-model="f.routeId" data-lkh="route" :style="inp"><option value="">— เลือกเส้นทาง —</option><option v-for="r in routes" :key="r.id" :value="r.id">{{ r.name }}</option></select></div>
            <div><label :style="lab">วันที่เดินทาง</label>
              <input v-model.lazy="f.date" data-lkh="date" type="date" :style="inp"></div>
            <div><label :style="lab">ผู้ถือ</label>
              <div style="display:flex;gap:6px">
                <select v-model="f.holderType" data-lkh="holder" :style="inp + ';width:auto'">
                  <option value="agent">เอเยนต์</option>
                  <option value="office">Office</option>
                </select>
                <template v-if="f.holderType === 'agent'"><input v-model="f.holderName" data-lkh="agent" list="bkvue-bl-ag" :style="inp" placeholder="ชื่อเอเยนต์"><datalist id="bkvue-bl-ag"><option v-for="(a, i) in agents" :key="i" :value="a"></option></datalist></template>
              </div></div>
            <div><label :style="lab">หมดอายุ <span style="color:#B3261E;text-transform:none;letter-spacing:0">· บังคับกรอก</span></label>
              <input v-model.lazy="f.expiry" data-lkh="expiry" type="date" :style="inp"></div>
          </div>

          <div style="margin-top:14px"><label :style="lab">ลำเรือ</label>
            <div data-lkh="boats" style="border:1px solid var(--border);border-radius:9px;overflow:hidden;max-height:208px;overflow-y:auto">
              <div v-for="b in list" :key="b.boat_id" :data-bklk-boat="b.boat_id" :data-bklk-ok="b.ok ? 1 : 0" :style="rowStyle(b)" @click="b.ok && emit('pick', b.boat_id)">
                <span :style="dot(f.boatId === b.boat_id)"></span>
                <b style="font-weight:700">{{ b.name }}</b>
                <span :style="`font-family:'DM Mono',monospace;font-size:11.5px;color:${b.ok ? 'var(--ink-soft)' : 'inherit'}`">{{ b.capacity }} ที่</span>
                <span :style="`margin-left:auto;font-size:11px;font-weight:600;color:${b.own ? '#6B289A' : (b.ok ? '#0C6B47' : '#8A6A1A')}`">{{ boatRowLabel(b, names, t) }}</span>
              </div>
              <div v-if="!list.length" style="padding:14px;text-align:center;color:var(--ink-faint);font-size:12px">{{ options === null && f.routeId && f.date ? 'loading…' : 'วันนี้ไม่มีเรือ' }}</div>
            </div>
            <div v-if="blk && blk.bookings && blk.bookings.length" data-lkh="blockers" style="margin-top:10px;border:1px solid #EFC9C4;background:#fff;border-radius:10px;overflow:hidden">
              <div style="background:#FBEAE8;padding:9px 12px;border-bottom:1px solid #EFC9C4">
                <b style="font-size:12.5px;color:#B3261E">ล็อกลำนี้ไม่ได้ · มีใบจองอยู่แล้ว {{ blk.pax ?? 0 }} ที่</b>
                <div style="font-size:11px;color:#7a4a44;margin-top:3px">ย้ายใบเหล่านี้ไปลำอื่นก่อน แล้วค่อยกลับมาล็อก</div>
              </div>
              <div style="max-height:150px;overflow:auto">
                <table style="width:100%;border-collapse:collapse;font-size:12px">
                  <tr v-for="r in blk.bookings.slice(0, 12)" :key="r.booking_id">
                    <td :style="td + `;font-family:'DM Mono',monospace`">{{ r.voucher_ref || r.booking_id }}</td>
                    <td :style="td">{{ agentNm(r.agent_id) }}</td>
                    <td :style="td + `;text-align:center;font-family:'DM Mono',monospace`">{{ r.pax }}</td>
                    <td :style="td + ';text-align:right;font-size:11px;color:var(--ink-soft)'">{{ r.from_lock ? 'ดึงจากล็อก ' + r.from_lock : '—' }}</td>
                  </tr>
                </table>
              </div>
            </div></div>

          <div style="margin-top:14px"><label :style="lab">แบบการตกลงกับเอเยนต์</label>
            <div style="display:flex;gap:10px;flex-wrap:wrap">
              <div data-lkh="fixed" :style="pillBox(f.fixed !== false)" @click="f.fixed = true">
                <div style="font-size:12.5px;font-weight:700;display:flex;align-items:center;gap:8px"><span :style="dot(f.fixed !== false)"></span>สัญญาลำนี้เลย{{ f.boatId ? ' · ' + boatName : '' }}</div>
                <div style="font-size:11px;color:var(--ink-soft);line-height:1.6;margin-top:4px">เอเยนต์รู้ชื่อเรือ เอาไปขายต่อได้ · ฝ่ายเรือสลับลำไม่ได้เงียบ ๆ ต้องเด้งเตือนก่อน</div></div>
              <div data-lkh="any" :style="pillBox(f.fixed === false)" @click="f.fixed = false">
                <div style="font-size:12.5px;font-weight:700;display:flex;align-items:center;gap:8px"><span :style="dot(f.fixed === false)"></span>สัญญา “เรือ 1 ลำ”</div>
                <div style="font-size:11px;color:var(--ink-soft);line-height:1.6;margin-top:4px">ฝ่ายเรือสลับลำได้เองจนถึงวันเดินทาง ถ้าความจุไม่ต่ำกว่าที่สัญญาไว้</div></div>
            </div>
            <div style="margin-top:9px;display:flex;align-items:center;gap:9px;flex-wrap:wrap">
              <span style="font-size:11.5px;color:var(--ink-soft)">ที่นั่งขั้นต่ำที่รับปากไว้</span>
              <input data-lkh="mincap" type="number" min="1" :style="inp + `;width:92px;text-align:right;font-family:'DM Mono',monospace`" :value="f.minCap" @input="f.minCap = ($event.target as HTMLInputElement).value; f.capTouched = true">
              <span style="font-size:11.5px;color:var(--ink-soft)">ที่{{ capNow ? ' · ลำที่เลือกจุ ' + capNow : '' }}</span>
            </div>
          </div>

          <div style="margin-top:14px"><label :style="lab">หมายเหตุ <span style="text-transform:none;letter-spacing:0;font-weight:500;color:#8a8378">· ขึ้นในหน้า Seat Locks และใบงาน By trip</span></label>
            <textarea v-model="f.reason" data-lkh="note" rows="2" :style="inp + ';resize:vertical;line-height:1.5'" placeholder="เช่น กรุ๊ปบริษัท · รอยืนยันจำนวนหัว · ผู้ประสานงาน"></textarea></div>

          <div style="margin-top:14px;border:1px solid #DCC7EE;background:#F3EBFA;border-radius:10px;padding:11px 13px;font-size:12px;color:#53207A;line-height:1.65">
            <b>=</b> กันไว้ <b>ทั้งลำ{{ f.boatId ? ' · ' + boatName + ' · ' + capNow + ' ที่' : '' }}</b>
            — ความจุของวันนั้นลดลง {{ capNow }} ที่หนึ่งครั้ง
            และ<b>ไม่ไปหักจากพูลที่นั่งซ้ำอีกรอบ</b>
          </div>
        </div>
        <div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;padding:12px 18px;background:#fafafa;border-top:1px solid var(--border)">
          <template v-if="f.editId">
            <button type="button" data-lkh="charter" title="เปิดฟอร์มจองเหมาลำ กรอกให้ล่วงหน้าจากใบล็อกนี้" style="font-family:inherit;font-size:12px;font-weight:700;color:#6B289A;background:#F3EBFA;border:1px solid #DCC7EE;border-radius:9px;padding:8px 14px;cursor:pointer" @click="emit('charter')">เหมาลำ</button>
            <button type="button" data-lkh="release" title="คืนเรือลำนี้เข้าพูลขายที่นั่งทันที" style="font-family:inherit;font-size:12px;font-weight:600;color:#A32D2D;background:#FDECEA;border:1px solid #F5C9C4;border-radius:9px;padding:8px 14px;cursor:pointer" @click="emit('release')">ปล่อยลำ</button>
            <span style="flex:1"></span>
          </template>
          <button type="button" style="font-family:inherit;font-size:12px;font-weight:600;color:var(--ink-soft);background:#fff;border:1px solid var(--border);border-radius:9px;padding:8px 14px;cursor:pointer" @click="emit('close')">ยกเลิก</button>
          <button type="button" data-lkh="go" :disabled="!ready || busy" :style="`font-family:inherit;font-size:12px;font-weight:700;color:#fff;background:${ready ? '#6B289A' : '#C9C4BC'};border:1px solid ${ready ? '#6B289A' : '#C9C4BC'};border-radius:9px;padding:8px 16px;cursor:${ready ? 'pointer' : 'not-allowed'}`" @click="emit('submit')">{{ f.editId ? 'บันทึกการแก้ไข' : 'ล็อกลำนี้' }}</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>
