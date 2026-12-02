<!-- §vue7l · the Pay window's 📎 สลิป: legacy's slip manager (08-app.js pfmSlipsRender, its markup, inline styles and words) over the server's
     lists (slips.ts). A file's preview needs the login's token: the element carries data-la-attachment-id, as legacy laOpsAttachments.viewUrl
     writes it, and js/ops/38-ops-attachments.js fills it with the file through laOpsFetch (Vue never fetches it). แนบไฟล์ / แคปจอ / a pasted
     image and ลบ emit to the tab, which sends them as ops/38 does. -->
<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue';
import { viewUrl, type SlipsVM } from './slips';

defineProps<{ vm: SlipsVM }>();
const emit = defineEmits<{ (e: 'close'): void; (e: 'add', files: File[]): void; (e: 'del', id: string): void }>();
function pick(ev: Event): void { const inp = ev.target as HTMLInputElement; const fs = Array.from(inp.files || []); inp.value = ''; if (fs.length) emit('add', fs); }
/** legacy pfmSlipsCapture: one frame of the shared screen as a JPEG */
function capture(): void {
  const md = navigator.mediaDevices as MediaDevices | undefined;
  if (!(md && md.getDisplayMedia)) { window.alert('เบราว์เซอร์นี้ไม่รองรับ Capture · ใช้ แนบไฟล์ หรือ วางรูป (Ctrl/Cmd+V) แทน'); return; }
  md.getDisplayMedia({ video: true }).then((stream) => {
    const v = document.createElement('video'); v.srcObject = stream; v.muted = true; void v.play();
    setTimeout(() => {
      try {
        const c = document.createElement('canvas'); c.width = v.videoWidth || 1280; c.height = v.videoHeight || 720;
        c.getContext('2d')?.drawImage(v, 0, 0, c.width, c.height);
        stream.getTracks().forEach((t) => t.stop());
        c.toBlob((bl) => { if (bl) emit('add', [new File([bl], 'slip-' + Date.now() + '.jpg', { type: 'image/jpeg' })]); }, 'image/jpeg', 0.9);
      } catch { try { stream.getTracks().forEach((t) => t.stop()); } catch { /* none */ } }
    }, 350);
  }).catch(() => { /* cancelled */ });
}
/** legacy's paste listener while the window is open: a pasted image is attached */
function onPaste(ev: ClipboardEvent): void {
  try {
    const items = (ev.clipboardData && ev.clipboardData.items) || [];
    for (let i = 0; i < items.length; i++) { const it = items[i]; if (it.type && it.type.indexOf('image') === 0) { const f = it.getAsFile(); if (f) { ev.preventDefault(); emit('add', [f]); } } }
  } catch { /* none */ }
}
onMounted(() => document.addEventListener('paste', onPaste));
onBeforeUnmount(() => document.removeEventListener('paste', onPaste));
let down = false;
function onDown(ev: MouseEvent): void { down = ev.target === ev.currentTarget; }
function onClick(ev: MouseEvent): void { if (ev.target === ev.currentTarget && down) emit('close'); }
const H = (one: boolean): string => (one ? '66vh' : '42vh');
</script>

<template>
  <div id="bkvue-slips" data-vue-slips="1" style="position:fixed;inset:0;z-index:100001;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;font-family:'DM Sans',sans-serif"
    @mousedown="onDown" @click="onClick">
    <div :style="{ background: '#fff', borderRadius: '14px', width: vm.one ? '760px' : '1040px', maxWidth: '95vw', maxHeight: '92vh', overflow: 'auto', padding: '18px 20px' }" @click.stop>
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:14px;margin-bottom:12px">
        <div><div style="font-size:15px;font-weight:800;color:#15396B">{{ vm.title }}</div>
          <div style="font-size:11.5px;color:#8b9a94;margin-top:2px">{{ vm.sub }}</div></div>
        <div style="display:flex;gap:7px;align-items:center">
          <label title="แนบไฟล์ · รูป / PDF / Excel / Word — ไฟล์อะไรก็ได้ (สูงสุด 6MB ต่อไฟล์)" style="display:inline-flex;align-items:center;gap:6px;background:#163d2b;color:#eafbe0;border-radius:8px;padding:7px 13px;font-size:12px;font-weight:700;cursor:pointer">&#128206; แนบไฟล์<input type="file" multiple style="display:none" @change="pick"></label>
          <button type="button" title="แคปหน้าจอแล้วแนบเลย" style="display:inline-flex;align-items:center;gap:6px;background:#fff;color:#163d2b;border:0.5px solid #cfcabf;border-radius:8px;padding:7px 13px;font-size:12px;font-weight:700;cursor:pointer;font-family:inherit" @click="capture">&#128421; แคปจอ</button>
          <button style="border:0;background:#eee;color:#444;border-radius:8px;padding:7px 13px;font-size:12px;cursor:pointer;font-family:inherit" @click="emit('close')">ปิด</button>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(330px,1fr));gap:12px">
        <div v-if="!vm.cards.length" style="grid-column:1/-1;border:1px dashed #d7dbe2;border-radius:12px;padding:34px 18px;text-align:center;color:#a8a69d">
          <div style="font-size:30px;margin-bottom:6px">&#129534;</div>
          <div style="font-size:13px;font-weight:600;color:#8b9a94">ยังไม่มีสลิปแนบ</div>
          <div style="font-size:11.5px;margin-top:4px">กด <b style="color:#163d2b">แนบไฟล์</b> · <b style="color:#163d2b">แคปจอ</b> · หรือถ่ายหน้าจอ ({{ vm.shot }}) แล้วกด <b style="color:#163d2b">{{ vm.paste }}</b> วางตรงนี้</div>
        </div>
        <div v-for="s in vm.cards" :key="s.id" data-slip-card="1" :data-slip-id="s.id" style="border:1px solid #e3e6e1;border-radius:10px;overflow:hidden;background:#faf9f6">
          <a v-if="s.prev === 'img'" :href="viewUrl(s.id)" :data-la-attachment-id="s.id" target="_blank" rel="noopener" title="คลิกเพื่อเปิดเต็มจอ"><img :src="viewUrl(s.id)" :data-la-attachment-id="s.id" :style="{ width: '100%', height: H(vm.one), minHeight: '260px', objectFit: 'contain', background: '#f1efe9', display: 'block', cursor: 'zoom-in' }"></a>
          <iframe v-else-if="s.prev === 'pdf'" :src="viewUrl(s.id)" :data-la-attachment-id="s.id" :title="s.name" :style="{ width: '100%', height: H(vm.one), minHeight: '260px', border: '0', background: '#f1efe9', display: 'block' }"></iframe>
          <div v-else :style="{ height: H(vm.one), minHeight: '260px', background: '#f1efe9', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '8px', color: '#8a938d' }"><div style="font-size:34px">&#128196;</div><div style="font-size:11px;font-weight:700;letter-spacing:.06em;background:#e2e0d8;color:#5F5E5A;border-radius:6px;padding:3px 9px">{{ s.ext }}</div></div>
          <div style="padding:8px 10px">
            <div style="font-size:11.5px;color:#3F4654;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" :title="s.name">{{ s.name }}</div>
            <div style="font-size:10.5px;color:#8b9a94;margin-top:2px"><template v-if="s.amount">{{ s.amount }}</template><span v-else style="color:#9a988f">แนบเพิ่มภายหลัง</span><template v-for="(m, i) in s.meta" :key="i"> · {{ m }}</template></div>
            <div style="display:flex;gap:5px;margin-top:7px">
              <a :href="viewUrl(s.id)" :data-la-attachment-id="s.id" target="_blank" rel="noopener" style="flex:1;text-align:center;border:0.5px solid #cfcabf;border-radius:7px;padding:4px;font-size:11px;color:#185FA5;text-decoration:none">เปิดเต็ม &#8599;</a>
              <a :href="viewUrl(s.id)" :data-la-attachment-id="s.id" :download="s.name" style="flex:1;text-align:center;border:0.5px solid #cfcabf;border-radius:7px;padding:4px;font-size:11px;color:#3F4654;text-decoration:none">ดาวน์โหลด</a>
              <button title="ลบสลิปนี้ทิ้ง (แนบผิด)" style="flex:none;border:0.5px solid #E6C9C3;background:#fff;color:#A32D2D;border-radius:7px;padding:4px 10px;font-size:11px;font-weight:700;cursor:pointer;font-family:inherit" @click="emit('del', s.id)">ลบ</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
