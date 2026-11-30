<!-- §vue6a · the Agent field (legacy #bkv2-agent-input + bookingV2AgentDD*): type to search, Recent / Top / All agents when empty
     (Recent and Top are the server's GET /v1/agents/ranking), arrows + Enter, × clears the text. Picking emits the agent's id;
     an exact text on blur picks too (legacy bookingV2PickAgentByText). -->
<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import type { FormAgent, Ranking } from './types';
import { agentLabel } from './body';

const props = defineProps<{ agents: FormAgent[]; marketName: (id: string | null | undefined) => string; ranking: Ranking | null; value: string | null }>();
const emit = defineEmits<{ (e: 'pick', id: string | null): void }>();

interface Opt { id: string; code: string; name: string; market: string; label: string }
const opts = computed<Opt[]>(() => props.agents.filter((a) => a.active !== false).map((a) => {
  const market = props.marketName(a.market_id);
  return { id: a.id, code: a.code || '', name: a.name || '', market, label: agentLabel(a, market) };
}).sort((a, b) => a.code.localeCompare(b.code) || a.name.localeCompare(b.name)));
const byId = computed(() => new Map(opts.value.map((o) => [o.id, o])));
const labelOf = (id: string | null) => (id ? byId.value.get(id)?.label ?? '' : '');

const text = ref(labelOf(props.value));
watch(() => [props.value, opts.value.length], () => { if (!open.value) text.value = labelOf(props.value); });
const open = ref(false);
const active = ref(-1);
const input = ref<HTMLInputElement | null>(null);

/** legacy bookingV2AgentDDWhen */
function when(at: string | undefined): string {
  const t = at ? Date.parse(at) : NaN; if (!Number.isFinite(t)) return '';
  const d = new Date(t), n = new Date();
  const ymd = (x: Date) => x.getFullYear() * 10000 + (x.getMonth() + 1) * 100 + x.getDate();
  const p2 = (x: number) => (x < 10 ? '0' : '') + x;
  if (ymd(d) === ymd(n)) return 'today ' + p2(d.getHours()) + ':' + p2(d.getMinutes());
  const y = new Date(n.getFullYear(), n.getMonth(), n.getDate() - 1);
  if (ymd(d) === ymd(y)) return 'yesterday';
  return d.getDate() + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()] + (d.getFullYear() !== n.getFullYear() ? ' ' + d.getFullYear() : '');
}
const recentAt = computed(() => new Map((props.ranking?.recent ?? []).map((r) => [r.agent_id, r.at])));
const recent = computed(() => (props.ranking?.recent ?? []).map((r) => r.agent_id));
const top = computed(() => new Map((props.ranking?.top ?? []).map((r) => [r.agent_id, r.count])));

interface Row { kind: 'head'; title: string; hint: string; count: number }
interface Item { kind: 'item'; o: Opt; meta: string; metaCol?: string }
interface Foot { kind: 'foot'; text: string }
const rows = computed<(Row | Item | Foot)[]>(() => {
  const q = text.value.trim().toLowerCase();
  const all = opts.value;
  if (q) {
    const rk = (id: string) => { const i = recent.value.indexOf(id); return i < 0 ? 999 : i; };
    const f = all.filter((o) => o.label.toLowerCase().includes(q) || o.code.toLowerCase().includes(q) || o.name.toLowerCase().includes(q) || o.market.toLowerCase().includes(q))
      .sort((a, b) => rk(a.id) - rk(b.id) || a.code.localeCompare(b.code));
    if (!f.length) return [];
    return [{ kind: 'head', title: 'Matches', hint: 'your recent ones first, then the rest A to Z', count: f.length } as Row,
      ...f.slice(0, 50).map((o): Item => recent.value.includes(o.id) ? { kind: 'item', o, meta: 'you booked ' + when(recentAt.value.get(o.id)), metaCol: '#0B5A43' }
        : top.value.has(o.id) ? { kind: 'item', o, meta: 'top · ' + top.value.get(o.id) + ' bookings' } : { kind: 'item', o, meta: '' }),
      ...(f.length > 50 ? [{ kind: 'foot', text: '+ ' + (f.length - 50) + ' more · keep typing to narrow' } as Foot] : [])];
  }
  const rec = recent.value.map((id) => byId.value.get(id)).filter((o): o is Opt => !!o);
  const tp = [...top.value.keys()].map((id) => byId.value.get(id)).filter((o): o is Opt => !!o);
  if (!all.length) return [];
  const out: (Row | Item | Foot)[] = [];
  if (rec.length) out.push({ kind: 'head', title: 'Recent', hint: 'agents you booked last, newest first', count: rec.length }, ...rec.map((o): Item => ({ kind: 'item', o, meta: when(recentAt.value.get(o.id)) })));
  if (tp.length) out.push({ kind: 'head', title: 'Top', hint: 'most bookings by the whole team, last 30 days', count: tp.length },
    ...tp.map((o): Item => { const c = top.value.get(o.id) ?? 0; return { kind: 'item', o, meta: c + ' booking' + (c === 1 ? '' : 's') }; }));
  out.push({ kind: 'head', title: 'All agents', hint: 'A to Z', count: all.length }, ...all.slice(0, 50).map((o): Item => ({ kind: 'item', o, meta: '' })));
  out.push({ kind: 'foot', text: (all.length > 50 ? '+ ' + (all.length - 50) + ' more · ' : '') + 'Arrows to move · Enter to choose · type to search all ' + all.length + ' agents' });
  return out;
});
const items = computed(() => rows.value.filter((r): r is Item => r.kind === 'item'));
const indexOf = (r: Item) => items.value.indexOf(r);

function show() { active.value = -1; open.value = true; }
function hide() { open.value = false; }
function pick(o: Opt) { text.value = o.label; hide(); emit('pick', o.id); }
function onInput() { active.value = -1; open.value = true; }
/** legacy bookingV2PickAgentByText: an exact label, "CODE · Name", code or name picks it; empty text clears the agent */
function pickByText() {
  const nz = (v: string) => v.replace(/\s+/g, ' ').trim().toLowerCase();
  const t = nz(text.value);
  if (!t) { if (props.value) emit('pick', null); return; }
  const o = opts.value.find((x) => nz(x.label) === t || nz(x.code + ' · ' + x.name) === t || nz(x.code) === t || nz(x.name) === t);
  if (o && o.id !== props.value) { text.value = o.label; emit('pick', o.id); }
  else if (!o) text.value = labelOf(props.value);
}
function onBlur() { setTimeout(() => { hide(); pickByText(); }, 150); }
function onKey(e: KeyboardEvent) {
  const n = items.value.length;
  if (e.key === 'ArrowDown') { e.preventDefault(); if (!open.value) show(); active.value = Math.min(active.value + 1, n - 1); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); active.value = Math.max(active.value - 1, 0); }
  else if (e.key === 'Enter') { e.preventDefault(); const it = items.value[active.value] || items.value[0]; if (it) pick(it.o); }
  else if (e.key === 'Escape') hide();
}
function clear() { text.value = ''; input.value?.focus(); show(); }
</script>

<template>
  <div class="bkv2-nb-ddwrap">
    <input id="bkv2-agent-input" ref="input" v-model="text" class="bkv2-nb-input" type="text" placeholder="Type code, name, or market..." autocomplete="off"
      style="text-overflow:ellipsis" @input="onInput" @focus="show" @keydown="onKey" @blur="onBlur">
    <div id="bkv2-agent-dd" class="bkv2-nb-dd" :class="{ open }">
      <div v-if="open && !items.length" class="bkv2-nb-dd-empty">no agent matches</div>
      <template v-for="(r, i) in rows" :key="i">
        <div v-if="r.kind === 'head'" style="display:flex;align-items:baseline;gap:8px;padding:9px 14px 5px;background:#F7F7F5;border-top:1px solid #ECEBE6;pointer-events:none;user-select:none">
          <span style="font-size:10px;font-weight:700;letter-spacing:.10em;text-transform:uppercase;color:#3E4658">{{ r.title }}</span><span style="font-size:12px;color:#5B6170">{{ r.hint }}</span><span style="margin-left:auto;font-family:'DM Mono',monospace;font-size:11.5px;color:#5B6170">{{ r.count }}</span>
        </div>
        <div v-else-if="r.kind === 'foot'" style="padding:8px 14px;background:#F7F7F5;border-top:1px solid #ECEBE6;font-size:12px;color:#5B6170;pointer-events:none">{{ r.text }}</div>
        <div v-else class="bkv2-nb-dd-item" :class="{ active: indexOf(r) === active }" :data-label="r.o.label" style="display:flex;align-items:center;gap:10px;min-height:38px;padding:0 14px;border-radius:0;border-top:1px solid #F1F0EC"
          @mousedown.prevent="pick(r.o)">
          <span style="flex:none;width:92px;font-family:'DM Mono',monospace;font-size:11.5px;color:#5B6170;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">{{ r.o.code }}</span>
          <span style="flex:1;min-width:0;font-size:13.5px;font-weight:600;color:#0F1B3D;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{{ r.o.name }}</span>
          <span v-if="r.o.market" style="flex:none;padding:1px 7px;border-radius:5px;background:#F1F0EC;color:#3E4658;font-size:11px;font-weight:600;white-space:nowrap">{{ r.o.market }}</span>
          <span :style="{ flex: 'none', width: '132px', textAlign: 'right', fontSize: '12px', color: r.metaCol || '#5B6170', whiteSpace: 'nowrap' }">{{ r.meta }}</span>
        </div>
      </template>
    </div>
    <button id="bkv2-agent-clear" type="button" title="Clear and pick another agent" aria-label="Clear agent" @mousedown.prevent @click="clear">&times;</button>
  </div>
</template>
