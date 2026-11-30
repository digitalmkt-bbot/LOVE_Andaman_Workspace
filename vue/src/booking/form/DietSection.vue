<!-- §vue6b · Dietary & luggage (legacy bookingV2RenderDietaryLuggageSection): vegetarian / vegan / halal heads (never more than the group,
     legacy _bkV2MealRoom), large luggage (3+ warns), allergy chips with their heads (+ presets), the kitchen note. An allergy typed and not
     added goes with the save (store flushAllergy, legacy §bkAlFlush). The "By trip date" preview column and the diet-word check are not in Vue yet -->
<script setup lang="ts">
import { computed } from 'vue';
import { useBookingForm } from '../stores/useBookingForm';
import { paxAll } from './body';

const f = useBookingForm();
const d = computed(() => f.draft!);
const m = computed(() => d.value.specialMeals);
type Diet = 'veg' | 'vegan' | 'halal';
const DIETS: [Diet, string][] = [['veg', 'Vegetarian'], ['vegan', 'Vegan'], ['halal', 'Halal']];
/** legacy _bkV2Headcount / _bkV2MealRoom: the largest trip's heads, less the other diets */
const headcount = computed(() => d.value.trips.reduce((mx, t) => Math.max(mx, paxAll(t.pax)), 0));
const room = (k: Diet) => Math.max(0, headcount.value - (['veg', 'vegan', 'halal'] as Diet[]).filter((x) => x !== k).reduce((s, x) => s + (m.value[x] || 0), 0));
function toggleDiet(k: Diet, on: boolean) { m.value[k] = on ? Math.min(Math.max(1, m.value[k] || 0), room(k)) : 0; }
function setDiet(k: Diet, e: Event) { const el = e.target as HTMLInputElement; const v = Math.min(Math.max(0, Math.floor(Number(el.value) || 0)), room(k)); m.value[k] = v; if (String(v) !== el.value) el.value = String(v); }
function toggleLuggage(on: boolean) { d.value.largeLuggage = on ? Math.max(1, d.value.largeLuggage || 0) : 0; }
const allergyCount = computed(() => m.value.allergyList.reduce((s, a) => s + Math.max(0, Math.floor(+a.qty || 0)), 0));
const qtyTyped = { v: 1 };
function addAllergy(name: string, qty: number) {
  const n = name.trim(); if (!n) return;
  const ex = m.value.allergyList.find((a) => (a.name || '').toLowerCase() === n.toLowerCase());
  if (ex) ex.qty = Math.floor(+ex.qty || 0) + qty; else m.value.allergyList.push({ name: n, qty });
}
function addTyped() { addAllergy(f.allergyTyped, Math.max(1, Math.floor(qtyTyped.v || 1))); f.allergyTyped = ''; }
const PRESETS = ['Peanut', 'Tree nuts', 'Shellfish', 'Fish', 'Egg', 'Milk/Lactose', 'Gluten', 'Soy'];
const pill = (on: boolean) => ({ display: 'inline-flex', alignItems: 'center', gap: '8px', height: '36px', boxSizing: 'border-box' as const, padding: '0 12px', background: on ? '#E8F3FB' : '#fff', border: '1.5px solid ' + (on ? '#1272B3' : '#C9CCD6'), borderRadius: '18px', cursor: 'pointer', fontSize: '13px', fontWeight: 600, color: on ? '#0B4F7A' : '#0F1B3D' });
const LAB = 'font-size:9px;color:#3E4658;font-weight:700;letter-spacing:.08em;text-transform:uppercase;line-height:36px';
const QTY = "width:42px;height:24px;font-size:13px;font-weight:500;text-align:center;font-variant-numeric:tabular-nums;border:1px solid #9CC4E0;border-radius:6px;padding:0 3px;background:#fff;color:#0B4F7A;font-family:'DM Mono',monospace";
</script>

<template>
  <div style="display:flex;flex-wrap:wrap;gap:16px;align-items:flex-start">
    <div style="flex:1 1 520px;min-width:0;display:grid;grid-template-columns:86px minmax(0,1fr);gap:12px;align-items:start">
      <span :style="LAB">Diet</span>
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px">
        <label v-for="x in DIETS" :key="x[0]" :style="pill((m[x[0]] || 0) > 0)">
          <input type="checkbox" :class="'bkvue-diet-' + x[0]" :checked="(m[x[0]] || 0) > 0" style="accent-color:#16265C;width:15px;height:15px;margin:0;flex-shrink:0" @change="toggleDiet(x[0], ($event.target as HTMLInputElement).checked)">
          <span>{{ x[1] }}</span>
          <span v-if="(m[x[0]] || 0) > 0" style="display:inline-flex;align-items:center;gap:4px;margin-left:2px" @click.stop><input type="number" min="1" max="99" :class="'bkvue-dietn-' + x[0]" :value="m[x[0]]" :style="QTY" @input="setDiet(x[0], $event)"></span>
        </label>
        <div style="flex-basis:100%;font-size:10.5px;color:#6B7280;margin-top:1px">ทานมังสวิรัติ / วีแกน / ฮาลาล ติ๊กที่นี่แล้วใส่จำนวนคน &middot; ครัวนับยอดจากช่องนี้</div>
      </div>
      <span :style="LAB">Luggage</span>
      <div>
        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px">
          <label :style="pill(d.largeLuggage > 0)">
            <input type="checkbox" class="bkvue-luggage" :checked="d.largeLuggage > 0" style="accent-color:#16265C;width:15px;height:15px;margin:0;flex-shrink:0" @change="toggleLuggage(($event.target as HTMLInputElement).checked)">
            <span>Large luggage</span>
            <span v-if="d.largeLuggage > 0" style="display:inline-flex;align-items:center;gap:4px;margin-left:2px" @click.stop><input type="number" min="1" max="99" class="bkvue-luggagen" :value="d.largeLuggage" :style="QTY" @input="d.largeLuggage = Math.max(0, Number(($event.target as HTMLInputElement).value) || 0)"></span>
          </label>
        </div>
        <div v-if="d.largeLuggage >= 3" style="background:#FBEBD3;border-radius:10px;padding:8px 12px;margin-top:8px;font-size:12.5px;font-weight:600;color:#7A4300">&#9888; {{ d.largeLuggage }} large bag(s) may require van seat reduction · check with dispatcher</div>
      </div>
      <span :style="LAB">Allergies</span>
      <div>
        <div v-if="allergyCount > 0" style="font-size:12px;font-weight:600;color:#8E2019;margin-bottom:6px">&#9888; {{ allergyCount }} ราย</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">
          <span v-for="(a, i) in m.allergyList" :key="a.name" class="bkvue-allergy" style="display:inline-flex;align-items:center;gap:5px;background:#FCEBEB;border:1px solid #F0C9C9;color:#A32D2D;border-radius:12px;padding:4px 5px 4px 11px;font-size:11.5px;font-weight:700">{{ a.name }} &times;<input type="number" min="1" max="99" :value="Math.floor(+a.qty || 1)" style="width:44px;height:24px;box-sizing:border-box;padding:0 3px;text-align:center;border:1px solid #E6B8B8;border-radius:6px;font-size:13px;font-weight:500;color:#8E2019;font-family:'DM Mono',monospace;background:#fff" @click.stop @change="a.qty = Math.max(1, Math.floor(Number(($event.target as HTMLInputElement).value) || 1))"><span style="cursor:pointer;color:#C77;font-size:14px;padding:0 3px;line-height:1" title="ลบ" @click="m.allergyList.splice(i, 1)">&times;</span></span>
          <input id="bkv2-allerg-name" class="bkvue-allerg-name" placeholder="เฉพาะสิ่งที่แพ้ เช่น Peanut, กุ้ง" :value="f.allergyTyped" style="flex:1;min-width:150px;height:36px;box-sizing:border-box;border:1.5px solid #C9CCD6;border-radius:10px;padding:0 10px;font-size:13px;font-family:inherit" @input="f.allergyTyped = ($event.target as HTMLInputElement).value" @keydown.enter.prevent="addTyped">
          <input type="number" min="1" max="99" value="1" title="จำนวนคน" class="bkvue-allerg-qty" style="width:52px;height:36px;box-sizing:border-box;text-align:center;border:1.5px solid #C9CCD6;border-radius:10px;font-size:13px;font-weight:500;font-family:'DM Mono',monospace" @input="qtyTyped.v = Number(($event.target as HTMLInputElement).value) || 1">
          <button type="button" class="bkvue-allerg-add" style="height:36px;background:#16265C;color:#fff;border:none;border-radius:10px;padding:0 14px;font-size:13px;font-weight:600;cursor:pointer;font-family:inherit" @click="addTyped">+ เพิ่ม</button>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:6px">
          <button v-for="p in PRESETS" :key="p" type="button" style="font-size:10.5px;color:#3E4658;background:#fff;border:1px dashed #C9CCD6;border-radius:13px;padding:4px 10px;cursor:pointer;font-family:inherit" @click="addAllergy(p, 1)">+ {{ p }}</button>
        </div>
        <div style="margin-top:8px">
          <label class="bkv2-nb-label" style="display:flex;align-items:center;gap:7px;flex-wrap:wrap">โน้ตอาหารถึงครัว / ไกด์
            <em style="font-weight:600;font-style:normal;color:var(--ink-soft);font-size:10px">ขึ้นบนใบพิมพ์ · ไม่นับเป็นจำนวนคน · ถ้าแพ้อาหารให้เพิ่มในช่อง Allergies ด้านบน</em>
          </label>
          <textarea id="bkv2-allerg-free" class="bkvue-mealnote" rows="2" placeholder="เช่น มังสวิรัติทานไข่ได้ · ขอข้าวสวยเพิ่ม 2 ที่ · เด็ก 1 คนขอไม่เผ็ด" :value="m.allergies"
            style="width:100%;box-sizing:border-box;margin-top:5px;border:1px solid var(--border);background:var(--white);border-radius:10px;padding:9px 12px;font-size:13px;font-family:inherit;line-height:1.45;resize:vertical" @input="m.allergies = ($event.target as HTMLTextAreaElement).value"></textarea>
        </div>
      </div>
    </div>
  </div>
</template>
