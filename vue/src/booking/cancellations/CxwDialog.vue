<!-- §vue5c · "ระบุเหตุผลการยกเลิก" (legacy cxwOpen / cxwRender / cxwPick / cxwSave, ops/41-ops-cancel-reason.js): one row per booking
     cancelled without a reason, a reason (the server's GET /v1/cancel-categories) and a note each, Save → POST /cancel-reason.
     A row leaves only after the server's yes; a refusal is the red toast and keeps what was picked. Same markup as legacy's. -->
<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { loadCategories, type CancelCategory } from '../detail/actions';
import { useCancellations } from '../stores/useCancellations';
import { reasonBody, reasonProblem, type CxwRow } from './cancellations';

const props = defineProps<{ rows: CxwRow[] }>();
const emit = defineEmits<{ (e: 'close'): void }>();
const S = useCancellations();
const cats = ref<CancelCategory[]>([]);
const done = ref<string[]>([]);
const pick = reactive<Record<string, { c: string; n: string }>>({});
const L = computed(() => props.rows.filter((r) => !done.value.includes(r.serverId)));
watch(() => props.rows.map((r) => r.serverId), (ids) => { for (const id of ids) if (!pick[id]) pick[id] = { c: '', n: '' }; }, { immediate: true });
const f = (r: CxwRow) => pick[r.serverId] ?? { c: '', n: '' };

onMounted(async () => { cats.value = await loadCategories(); });
async function save(r: CxwRow) {
  const x = f(r);
  const bad = reasonProblem(x.c, x.n);
  if (bad) { alert(bad); return; }
  if (await S.saveReason(r, reasonBody(x.c, x.n))) done.value = [...done.value, r.serverId];
}
const INP = 'font-size:12px;font-family:inherit;border:1px solid #D8D4CA;border-radius:8px;padding:7px 8px';
</script>

<template>
  <Teleport to="body">
    <div class="bkvue-cxw-modal" style="position:fixed;inset:0;z-index:9999;background:rgba(15,20,25,.45);display:flex;align-items:center;justify-content:center;padding:24px" @click.self="emit('close')">
        <div style="background:#fff;border-radius:14px;max-width:760px;width:100%;max-height:88vh;overflow:auto;box-shadow:0 20px 60px rgba(0,0,0,.3)">
          <div style="padding:16px 20px;border-bottom:1px solid #EEE;display:flex;align-items:center;justify-content:space-between">
            <div>
              <div style="font-size:15px;font-weight:700;color:#A32D2D">ระบุเหตุผลการยกเลิก</div>
              <div style="font-size:11px;color:#777">{{ L.length ? L.length + ' ใบ · ระบุเหตุผลอย่างเดียว ไม่เปลี่ยนค่าปรับหรือที่นั่ง' : 'ครบแล้ว' }}</div>
            </div>
            <button type="button" style="background:transparent;border:none;font-size:20px;color:#777;cursor:pointer" @click="emit('close')">✕</button>
          </div>
          <div style="padding:4px 20px 16px">
            <div v-for="r in L" :key="r.serverId" class="cxw-row" :data-id="r.key" style="border-top:1px solid #F1E3E0;padding:12px 0;display:flex;flex-direction:column;gap:7px">
              <div style="display:flex;gap:10px;align-items:baseline;flex-wrap:wrap"><b style="font-size:13px">{{ r.ref }}</b>
                <span style="font-size:12px;color:#555">{{ r.lead }}</span>
                <span :style="`font-size:11px;font-weight:700;color:${r.b2c ? '#185FA5' : '#7A4A00'}`">{{ r.b2c ? 'B2C' : 'ในระบบ' }}</span></div>
              <div style="font-size:11.5px;color:#666">เดินทาง {{ r.lastDate }} · {{ r.route }} · {{ r.pax }} คน{{ r.when ? ' · ยกเลิก ' + r.when : '' }}</div>
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                <select v-model="f(r).c" class="cxw-c" :style="'flex:1 1 220px;' + INP">
                  <option value="">— เลือกเหตุผล —</option>
                  <option v-for="c in cats" :key="c.code" :value="c.code">{{ c.th + ' · ' + c.en }}</option>
                </select>
                <input v-model="f(r).n" class="cxw-n" placeholder="รายละเอียด (บังคับเมื่อเลือก อื่นๆ)" :style="'flex:1 1 200px;' + INP + (f(r).c === 'other' ? ';border-color:#A32D2D' : '')">
                <button type="button" class="cxw-save" :disabled="!!S.saving" style="background:#A32D2D;color:#fff;border:none;font-family:inherit;font-size:12px;font-weight:700;padding:7px 14px;border-radius:8px;cursor:pointer" @click="save(r)">บันทึก</button>
              </div>
            </div>
            <div v-if="!L.length" style="padding:18px 0;font-size:13px;color:#047857;font-weight:700">ทุกใบระบุเหตุผลแล้ว</div>
          </div>
        </div>
    </div>
  </Teleport>
</template>
