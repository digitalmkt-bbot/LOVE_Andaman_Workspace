<!-- §vue6b · Documents (legacy bookingV2RenderAttachSection + bookingV2Attach*): upload a file (PDF / image) or paste a screenshot while the
     form is open; each goes to the server first (POST /v1/attachments, legacy's JSON body) and the draft then names it.
     §vue6e · legacy's "🖥 Capture screen" (bookingV2AttachCapture: one frame of a shared screen, JPEG), the thumbnails and "เปิดดูเต็ม" link
     (the file needs the login's token: the element carries data-la-attachment-id, as legacy laOpsAttachments.viewAttr writes it, and
     js/ops/38-ops-attachments.js fills it with the file through laOpsFetch — Vue never fetches it), and ลบ removes the file on the server
     (legacy bookingV2AttachRemove: DELETE /v1/attachments/{id}; on a saved booking first DELETE /v1/bookings/{id}/attachments/{id}). -->
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted } from 'vue';
import { useBookingForm } from '../stores/useBookingForm';

const f = useBookingForm();
const d = computed(() => f.draft!);
const mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || '');
const shot = mac ? 'Cmd+Shift+4' : 'Win+Shift+S', paste = mac ? 'Cmd+V' : 'Ctrl+V';
function fromInput(e: Event) {
  const inp = e.target as HTMLInputElement;
  for (const file of Array.from(inp.files || [])) void f.attach(file, 'upload');
  inp.value = '';
}
/** legacy: a pasted image while the Documents box is on screen */
function onPaste(e: ClipboardEvent) {
  if (!f.draft || !document.getElementById('bkv2-attach-sec')) return;
  for (const it of Array.from(e.clipboardData?.items || [])) {
    if (it.type && it.type.indexOf('image') === 0) { const file = it.getAsFile(); if (file) { e.preventDefault(); void f.attach(file, 'paste'); } }
  }
}
/** legacy bookingV2AttachCapture: one frame of the screen the person shares, as a JPEG upload */
function capture() {
  const md = navigator.mediaDevices as MediaDevices & { getDisplayMedia?: (o: unknown) => Promise<MediaStream> };
  if (!md || !md.getDisplayMedia) { window.alert('เบราว์เซอร์นี้ไม่รองรับ Capture · ใช้ อัปโหลด หรือ วางรูป (' + paste + ') แทน'); return; }
  md.getDisplayMedia({ video: { width: { ideal: 3840 }, height: { ideal: 2160 } } }).then((stream) => {
    const v = document.createElement('video'); v.srcObject = stream; v.muted = true; void v.play();
    setTimeout(() => {
      try {
        const c = document.createElement('canvas'); c.width = v.videoWidth || 1280; c.height = v.videoHeight || 720;
        const cx = c.getContext('2d'); if (cx) { cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high'; cx.drawImage(v, 0, 0, c.width, c.height); }
        stream.getTracks().forEach((t) => t.stop());
        c.toBlob((b) => { if (b) void f.attach(new File([b], 'capture-' + Date.now() + '.jpg', { type: 'image/jpeg' }), 'capture'); }, 'image/jpeg', 0.95);
      } catch { try { stream.getTracks().forEach((t) => t.stop()); } catch { /* none */ } }
    }, 350);
  }, () => { /* the person did not share */ });
}
onMounted(() => document.addEventListener('paste', onPaste));
onBeforeUnmount(() => document.removeEventListener('paste', onPaste));
const kindLbl = (k: string) => (k === 'capture' ? '🖥' : k === 'paste' ? '📋' : '📎');
/** legacy laOpsAttachments.viewUrl: a placeholder ops/38 replaces with the file (the token goes with laOpsFetch, never in a URL) */
const viewUrl = (id: string) => 'about:blank#la-attachment-' + encodeURIComponent(id);
</script>

<template>
  <div v-if="d.agentId" id="bkv2-attach-sec" class="bkv2-nb-sec bkvue-attach">
    <div class="bkv2-nb-sec-hd"><span class="bkv2-nb-sec-dot"></span><span class="bkv2-nb-sec-ttl">Documents</span><span style="font-size:10px;font-weight:700;color:#185FA5;background:#EAF3FB;padding:2px 8px;border-radius:10px">B2B</span></div>
    <div style="display:flex;gap:8px;align-items:center;margin-bottom:8px">
      <label title="อัปโหลดไฟล์ (PDF / รูป)" style="display:inline-flex;align-items:center;justify-content:center;gap:6px;flex:1;background:var(--bk-navy);color:#fff;border-radius:10px;height:38px;font-size:12.5px;font-weight:600;cursor:pointer;white-space:nowrap">📎 Upload file<input type="file" class="bkvue-attach-input" accept="image/*,application/pdf" multiple style="display:none" @change="fromInput"></label>
      <button type="button" class="bkvue-attach-capture" title="Capture หน้าจอ" style="display:inline-flex;align-items:center;justify-content:center;gap:6px;flex:1;background:#fff;color:var(--bk-navy);border:1px solid #CFCFC8;border-radius:10px;height:38px;font-size:12.5px;font-weight:600;font-family:inherit;cursor:pointer;white-space:nowrap" @click="capture">🖥 Capture screen</button>
    </div>
    <div style="font-size:10.5px;color:var(--ink-soft);line-height:1.5;margin-bottom:10px">📋 ถ่ายหน้าจอ ({{ shot }}) แล้วกด <b style="color:var(--ink)">{{ paste }}</b> วางตรงนี้ได้เลย</div>
    <div id="bkv2-attach-list">
      <div v-if="!d.attachments.length && !f.uploading" style="font-size:12px;color:var(--ink-soft);padding:12px;border:1px dashed var(--border);border-radius:10px;text-align:center">ยังไม่มีเอกสารแนบ — อัปโหลด / Capture หน้าจอ / วางรูป ({{ paste }})</div>
      <div v-else style="display:flex;flex-wrap:wrap;gap:10px">
        <div v-for="a in d.attachments" :key="a.id" class="bkvue-attach-tile" :data-att="a.id" style="width:120px;border:1px solid var(--border);border-radius:10px;overflow:hidden;background:#fff">
          <a :href="viewUrl(a.id)" :data-la-attachment-id="a.id" target="_blank" rel="noopener" title="เปิดดูเต็ม">
            <img v-if="/^image\//.test(a.mime)" class="bkvue-attach-thumb" :src="viewUrl(a.id)" :data-la-attachment-id="a.id" loading="lazy" style="width:100%;height:84px;object-fit:cover;display:block">
            <div v-else style="width:100%;height:84px;display:flex;align-items:center;justify-content:center;background:#F4F2EC;font-size:26px">📄</div>
          </a>
          <div style="padding:5px 7px">
            <div style="font-size:10px;color:var(--ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap" :title="a.name">{{ kindLbl(a.kind) }} {{ a.name || 'file' }}</div>
            <div style="display:flex;align-items:center;justify-content:space-between;margin-top:3px">
              <span style="font-size:9px;color:var(--ink-soft)">{{ a.size ? Math.round(a.size / 1024) + 'KB' : '' }}</span>
              <button type="button" class="bkvue-attach-rm" title="ลบ" style="border:none;background:transparent;color:#C0392B;font-size:11px;font-weight:600;cursor:pointer" @click="f.removeAttachment(a.id)">ลบ</button>
            </div>
          </div>
        </div>
        <div v-if="f.uploading" style="width:120px;height:84px;display:flex;align-items:center;justify-content:center;font-size:11px;color:var(--ink-soft);border:1px dashed var(--border);border-radius:10px">Uploading…</div>
      </div>
    </div>
  </div>
</template>
