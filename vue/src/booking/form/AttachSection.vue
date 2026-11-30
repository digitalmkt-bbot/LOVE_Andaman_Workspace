<!-- §vue6b · Documents (legacy bookingV2RenderAttachSection + bookingV2Attach*): upload a file (PDF / image) or paste a screenshot while the
     form is open; each goes to the server first (POST /v1/attachments, legacy's JSON body) and the draft then names it. Screen capture and
     the thumbnails (the file needs the login's token) are not in Vue yet a tile shows the name and size. -->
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
onMounted(() => document.addEventListener('paste', onPaste));
onBeforeUnmount(() => document.removeEventListener('paste', onPaste));
const kindLbl = (k: string) => (k === 'capture' ? '🖥' : k === 'paste' ? '📋' : '📎');
</script>

<template>
  <div v-if="d.agentId" id="bkv2-attach-sec" class="bkv2-nb-sec bkvue-attach">
    <div class="bkv2-nb-sec-hd"><span class="bkv2-nb-sec-dot"></span><span class="bkv2-nb-sec-ttl">Documents</span><span style="font-size:10px;font-weight:700;color:#185FA5;background:#EAF3FB;padding:2px 8px;border-radius:10px">B2B</span></div>
    <div style="display:flex;gap:8px;align-items:center;margin-bottom:8px">
      <label title="อัปโหลดไฟล์ (PDF / รูป)" style="display:inline-flex;align-items:center;justify-content:center;gap:6px;flex:1;background:var(--bk-navy);color:#fff;border-radius:10px;height:38px;font-size:12.5px;font-weight:600;cursor:pointer;white-space:nowrap">📎 Upload file<input type="file" class="bkvue-attach-input" accept="image/*,application/pdf" multiple style="display:none" @change="fromInput"></label>
    </div>
    <div style="font-size:10.5px;color:var(--ink-soft);line-height:1.5;margin-bottom:10px">📋 ถ่ายหน้าจอ ({{ shot }}) แล้วกด <b style="color:var(--ink)">{{ paste }}</b> วางตรงนี้ได้เลย</div>
    <div id="bkv2-attach-list">
      <div v-if="!d.attachments.length && !f.uploading" style="font-size:12px;color:var(--ink-soft);padding:12px;border:1px dashed var(--border);border-radius:10px;text-align:center">ยังไม่มีเอกสารแนบ — อัปโหลด / วางรูป ({{ paste }})</div>
      <div v-else style="display:flex;flex-wrap:wrap;gap:10px">
        <div v-for="a in d.attachments" :key="a.id" class="bkvue-attach-tile" style="width:120px;border:1px solid var(--border);border-radius:10px;overflow:hidden;background:#fff">
          <div style="width:100%;height:84px;display:flex;align-items:center;justify-content:center;background:#F4F2EC;font-size:26px">{{ /^image\//.test(a.mime) ? '🖼' : '📄' }}</div>
          <div style="padding:5px 7px">
            <div style="font-size:10px;color:var(--ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap" :title="a.name">{{ kindLbl(a.kind) }} {{ a.name || 'file' }}</div>
            <div style="display:flex;align-items:center;justify-content:space-between;margin-top:3px">
              <span style="font-size:9px;color:var(--ink-soft)">{{ a.size ? Math.round(a.size / 1024) + 'KB' : '' }}</span>
              <button type="button" title="ลบ" style="border:none;background:transparent;color:#C0392B;font-size:11px;font-weight:600;cursor:pointer" @click="f.detach(a.id)">ลบ</button>
            </div>
          </div>
        </div>
        <div v-if="f.uploading" style="width:120px;height:84px;display:flex;align-items:center;justify-content:center;font-size:11px;color:var(--ink-soft);border:1px dashed var(--border);border-radius:10px">Uploading…</div>
      </div>
    </div>
  </div>
</template>
