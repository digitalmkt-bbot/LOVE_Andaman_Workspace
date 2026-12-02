<!-- §vue7i · Choose result… on a closed trip (legacy tcxDlgOpen / tcxDlgBulk → ops/27's tcxDlgRender in acctModal's frame): its markup, inline
     styles and words. Move program lists the server's programmes (GET …/move-targets), → Partner is legacy's tcxPtBody with ops/27's email line.
     Apply emits to the tab, which sends what ops/27 sends (weather.ts); a refusal keeps the dialog as it is. -->
<script setup lang="ts">
import { computed, ref } from 'vue';
import { mailRow, ptMoney, ptMsg, type Company, type DlgVM, type PtForm, type UsedName, type WxBk, type WxDlg } from './weather';

const props = defineProps<{ D: WxDlg; vm: DlgVM; bks: WxBk[]; routeName: string; pierName: (p: string) => string; names: UsedName[]; companies: Company[] | null; busy: boolean }>();
const emit = defineEmits<{
  (e: 'close'): void; (e: 'set', k: 'out' | 'toDs' | 'all' | 'nr' | 'rsDs', v: string | boolean): void;
  (e: 'pt', pt: PtForm): void; (e: 'pick', name: string): void; (e: 'partners', arg: string): void; (e: 'apply'): void;
}>();
const P = computed(() => props.D.pt);
const pax = computed(() => props.bks.reduce((s, b) => s + b.pax, 0));
const rev = computed(() => props.bks.reduce((s, b) => s + b.rev, 0));
const money = computed(() => ptMoney(rev.value, pax.value, P.value.ppx));
const msg = computed(() => ptMsg(P.value, props.D.rid, props.D.ds, props.routeName, props.bks));
const mail = computed(() => mailRow(props.companies, P.value));
const anyOurs = computed(() => props.bks.some((b) => (P.value.van[b.id] || 'ours') === 'ours'));
function ptSet(k: keyof PtForm, v: string | boolean): void { emit('pt', { ...P.value, [k]: v } as PtForm); }
function ptVan(id: string, k: 'ours' | 'partner'): void { emit('pt', { ...P.value, van: { ...P.value.van, [id]: k } }); }
const copied = ref(false);
/** legacy tcxPtCopy */
function copy(): void {
  const done = () => { copied.value = true; setTimeout(() => { copied.value = false; }, 1400); };
  try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(msg.value).then(done, done); return; } } catch { /* none */ }
  done();
}
const val = (e: Event): string => (e.target as HTMLInputElement).value;
const INP = 'height:34px;border:1.5px solid #D5DAE5;border-radius:9px;padding:0 10px;font-family:inherit;font-size:13px;width:100%;box-sizing:border-box;background:#fff;color:#0F1B3D';
const LAB = 'font-size:11px;font-weight:700;color:#6B7489;margin-bottom:4px';
const DATE = 'height:32px;border:1px solid #D5DAE5;border-radius:8px;padding:0 8px;font-family:inherit;font-size:12.5px;margin-left:4px';
const MAILBTN = 'height:24px;border:1px solid #D5DAE5;border-radius:7px;background:#fff;font-family:inherit;font-size:11px;font-weight:700;padding:0 9px;cursor:pointer;margin-left:auto';
</script>

<template>
  <div id="bkvue-wx" data-vue-wx="1" style="position:fixed;inset:0;z-index:9999;background:rgba(15,20,25,.45);display:flex;align-items:center;justify-content:center;padding:24px" @click.self="emit('close')">
    <div style="background:#fff;border-radius:14px;max-width:560px;width:100%;max-height:88vh;overflow:auto;box-shadow:0 20px 60px rgba(0,0,0,.3)">
      <div style="padding:14px 18px;border-bottom:1px solid var(--fd-line);display:flex;align-items:flex-start;gap:10px"><div><div :style="'font-size:10.5px;font-weight:800;letter-spacing:.08em;color:' + vm.r.fg">{{ vm.head }}</div>
        <div style="font-size:15px;font-weight:700;color:#0F1B3D;margin-top:2px">{{ vm.title }}</div></div><button style="margin-left:auto;background:none;border:none;font-size:20px;cursor:pointer;color:var(--fd-ink-soft)" @click="emit('close')">&times;</button></div>
      <div style="padding:14px 18px;width:620px;max-width:100%;box-sizing:border-box">
        <div style="display:flex;gap:4px;padding:4px;background:#F2F4F8;border-radius:11px;margin-bottom:12px">
          <button v-for="o in vm.seg" :key="o.k" :data-wxo="o.k" :disabled="o.dis" :style="'flex:1;border:0;border-radius:8px;padding:7px 6px;font-family:inherit;font-size:12px;font-weight:700;cursor:' + (o.dis ? 'default' : 'pointer') + ';background:' + o.bg + ';color:' + o.fg" @click="emit('set', 'out', o.k)">{{ o.label }}</button>
        </div>
        <template v-if="D.out === 'move'">
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px;flex-wrap:wrap">
            <label style="font-size:11px;font-weight:700;color:#6B7489">Date <input type="date" :value="D.toDs" :style="DATE" @change="(e) => emit('set', 'toDs', val(e))"></label>
            <span v-if="vm.dateChange" style="font-size:11px;font-weight:700;background:#FBF1DF;color:#7A4300;border-radius:8px;padding:2px 8px">date changes · {{ D.ds }} → {{ D.toDs }}</span>
            <div style="margin-left:auto;display:flex;gap:3px;padding:3px;background:#F2F4F8;border-radius:9px">
              <button :style="'border:0;border-radius:7px;padding:5px 10px;font-family:inherit;font-size:11.5px;font-weight:700;cursor:pointer;background:' + (!D.all ? '#fff' : 'transparent') + ';color:#0F1B3D'" @click="emit('set', 'all', false)">This pier</button>
              <button :style="'border:0;border-radius:7px;padding:5px 10px;font-family:inherit;font-size:11.5px;font-weight:700;cursor:pointer;background:' + (D.all ? '#fff' : 'transparent') + ';color:#0F1B3D'" @click="emit('set', 'all', true)">All piers</button></div></div>
          <div style="border:1px solid #E6E8EE;border-radius:12px;max-height:300px;overflow:auto">
            <div v-if="!vm.targets" style="padding:18px;text-align:center;color:#8A8F9C;font-size:12.5px">Loading programs…</div>
            <template v-else-if="vm.targets.length">
              <label v-for="t in vm.targets" :key="t.id" :style="'display:grid;grid-template-columns:20px 54px 1fr auto auto;gap:8px;align-items:center;padding:8px 12px;border-bottom:1px solid #F0F1F4;cursor:pointer;background:' + (vm.nr === t.id ? '#F4F1FD' : '#fff')">
                <input type="radio" name="tcxd-nr-vue" :checked="vm.nr === t.id" @change="emit('set', 'nr', t.id)">
                <span style="font-family:'DM Mono',monospace;font-size:12px;color:#3E4658">{{ t.time || '—' }}</span>
                <b style="font-size:12.5px">{{ t.name }}<template v-if="t.id === D.rid"> <span style="font-weight:600;color:#8A8F9C">(same program)</span></template></b>
                <span style="font-size:11px;color:#6B7489">{{ pierName(t.pier) || t.pier || '—' }}</span>
                <span :style="'font-size:11.5px;font-weight:700;border-radius:8px;padding:2px 8px;background:' + (!t.fits ? '#FBE3E0' : '#E1F5EA') + ';color:' + (!t.fits ? '#A32D2D' : '#136C3A')">free {{ t.free == null ? '—' : t.free }}</span></label>
            </template>
            <div v-else style="padding:18px;text-align:center;color:#8A8F9C;font-size:12.5px">No program with a boat on {{ D.toDs }}{{ D.all ? '' : ' at this pier' }}. Try another date or All piers.</div>
          </div><div style="font-size:11px;color:#8A8F9C;margin-top:6px">Price stays the same · boat/van of the cancelled trip are cleared · pickup time is read again for the new program</div>
        </template>
        <label v-else-if="D.out === 'reschedule'" style="font-size:11px;font-weight:700;color:#6B7489">New date (same program) <input type="date" :value="D.rsDs" :style="DATE" @change="(e) => emit('set', 'rsDs', val(e))"></label>
        <template v-else-if="D.out === 'partner'">
          <datalist id="tcxp-names-vue"><option v-for="n in names" :key="n.name" :value="n.name">{{ n.ppx ? '฿' + n.ppx.toLocaleString('en-US') + '/head · used ' + n.n + '×' : 'used ' + n.n + '×' }}</option></datalist>
          <div style="display:grid;grid-template-columns:1.4fr .7fr .45fr;gap:10px">
            <div><div :style="LAB">Partner company</div><input id="tcxp-name" list="tcxp-names-vue" :value="P.name" placeholder="Type or pick a partner" autocomplete="off" :style="INP" @input="(e) => ptSet('name', val(e))" @change="(e) => emit('pick', val(e))"></div>
            <div><div :style="LAB">Partner price / head (฿)</div><input id="tcxp-ppx" type="number" min="0" step="1" :value="P.ppx" :style="INP + ';font-family:\'DM Mono\',monospace'" @input="(e) => ptSet('ppx', val(e))"></div>
            <div><div :style="LAB">Pax</div><div :style="INP + ';display:flex;align-items:center;background:#F6F7FA;font-family:\'DM Mono\',monospace'">{{ pax }}</div></div></div>
          <div style="margin-top:8px"><div :style="LAB">Partner ref / contact (optional)</div><input :value="P.ref" placeholder="confirmation no. · contact · phone" :style="INP" @input="(e) => ptSet('ref', val(e))"></div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:12px">
            <div v-for="m in money" :key="m.k" :style="'border:1px solid ' + m.bd + ';border-radius:11px;padding:8px 11px;background:' + m.bg"><div style="font-size:10.5px;font-weight:800;letter-spacing:.06em;color:#8A8F9C;text-transform:uppercase">{{ m.k }}</div><div :style="'font-family:\'DM Mono\',monospace;font-size:19px;font-weight:700;color:' + m.col">{{ m.v }}</div><div style="font-size:10.5px;color:#6B7489">{{ m.sub }}</div></div></div>
          <div :style="LAB + ';margin-top:14px'">Transfer · choose per booking</div>
          <div style="border:1px solid #E6E8EE;border-radius:11px;overflow:hidden;max-height:210px;overflow-y:auto">
            <div v-for="b in bks" :key="b.id" style="display:flex;align-items:center;gap:10px;padding:8px 12px;border-bottom:1px solid #F0F1F4;font-size:12.5px"><b>{{ b.ref }}</b><span style="color:#6B7489;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0">{{ b.hotel || 'no pickup' }} · {{ b.pax }} pax</span>
              <span style="margin-left:auto;flex:none;display:inline-flex;gap:2px;padding:3px;background:#F2F4F8;border-radius:9px">
                <button v-for="k in (['ours', 'partner'] as const)" :key="k" :data-ptvan="k" :style="'border:0;border-radius:7px;padding:5px 10px;font-family:inherit;font-size:11.5px;font-weight:700;cursor:pointer;background:' + ((P.van[b.id] || 'ours') === k ? '#fff' : 'transparent') + ';color:' + ((P.van[b.id] || 'ours') === k ? '#0F6E56' : '#6B7489') + ';box-shadow:' + ((P.van[b.id] || 'ours') === k ? '0 1px 2px rgba(0,0,0,.12)' : 'none')" @click="ptVan(b.id, k)">{{ k === 'ours' ? 'We transfer' : 'Partner picks up' }}</button></span></div></div>
          <div v-if="anyOurs" style="display:grid;grid-template-columns:1.4fr .6fr;gap:8px;margin-top:8px"><div><div :style="LAB">Drop-off point (our van)</div><input :value="P.drop" placeholder="e.g. Rassada Pier" :style="INP" @input="(e) => ptSet('drop', val(e))"></div>
            <div><div :style="LAB">Arrive by</div><input type="time" :value="P.time" :style="INP" @input="(e) => ptSet('time', val(e))"></div></div>
          <div style="display:flex;align-items:center;gap:8px;margin-top:14px"><div :style="LAB + ';margin:0'">Message for the partner</div><button style="height:24px;border:1px solid #D5DAE5;border-radius:7px;background:#fff;font-family:inherit;font-size:11px;font-weight:700;padding:0 9px;cursor:pointer" @click="copy">{{ copied ? '✓ Copied' : '⧉ Copy' }}</button></div>
          <textarea id="tcxp-msg" readonly :value="msg" style="width:100%;box-sizing:border-box;height:112px;margin-top:4px;border:1px solid #E6E8EE;border-radius:9px;background:#FAFBFC;font-family:'DM Mono',monospace;font-size:11.5px;padding:8px 10px;color:#3B4A66;resize:vertical"></textarea>
          <div style="font-size:11px;color:#8A8F9C;margin-top:6px">Booking stays confirmed · agent invoice unchanged · not counted on our boat · partner cost goes to Executive Board</div>
          <!-- ops/27 mailRowHtml: who gets the guest list -->
          <div id="tcxp-mail" style="margin-top:10px;padding:8px 10px;border:1px solid #E6E8EE;border-radius:9px;background:#FAFBFD"><div style="display:flex;align-items:center;gap:8px;font-size:12px">
            <template v-if="mail.kind === 'mail'"><label style="display:flex;align-items:center;gap:7px;cursor:pointer"><input type="checkbox" :checked="!P.noEmail" @change="(e) => ptSet('noEmail', !(e.target as HTMLInputElement).checked)"><span>Email the guest list to <b>{{ mail.email }}</b></span></label></template>
            <span v-else-if="mail.kind === 'noemail'" style="color:#7A4A00">No email for {{ mail.name }} in the partner list: nothing will be emailed</span>
            <span v-else-if="mail.kind === 'notlisted'" style="color:#7A4A00">Not in the partner list: nothing will be emailed</span>
            <span v-else style="color:#8A8F9C">Pick a partner from the list to email them the guest list</span>
            <button data-wx="partners" :style="MAILBTN" @click="emit('partners', mail.arg)">{{ mail.btn }}</button></div></div>
        </template>
        <div v-else style="font-size:12.5px;line-height:1.6;color:#3E4658">{{ vm.text }}</div>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px"><button style="background:#fff;border:1px solid var(--fd-line);color:var(--fd-ink);font-family:inherit;font-size:12px;padding:9px 15px;border-radius:9px;cursor:pointer" @click="emit('close')">Back</button>
          <button data-wx="apply" :disabled="busy" style="background:#A32D2D;color:#fff;border:none;font-family:inherit;font-size:12px;font-weight:700;padding:9px 18px;border-radius:9px;cursor:pointer" @click="emit('apply')">{{ vm.apply }}</button></div>
      </div>
    </div>
  </div>
</template>
