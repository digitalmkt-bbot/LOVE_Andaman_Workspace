/* ══════════════════════════════════════════════════════════════════════════
   §rsFeeEdit (2026-12-11) · แก้ค่าเลื่อนวันที่บันทึกไปแล้ว
   ──────────────────────────────────────────────────────────────────────────
   Owner (BK-26122494-5327, voucher 2932599): a reschedule was charged 1,000/pax, then a medical
   certificate came in, so the charge must change. Nothing on screen could change a reschedule fee
   once saved. Owner: "อยากให้ user เข้าไปแก้ไขเอง เพราะ User ทำผิดจะได้ระวัง" → staff change it here.

   Opened from the "For staff only" card (bkVcStaffCard, 08-app.js) → "✎ แก้ค่าเลื่อนวัน".
   Saves through operation-backend POST /v1/bookings/:id/reschedule-fee {index, amount, reason}
   (If-Match like every booking write; refused while the booking is on a live invoice). The server
   changes the reschedule record and its fee line together and writes a history line
   "Reschedule fee <from → to> changed ฿A → ฿B · <reason>" with who did it.
   An optional file (medical certificate, slip) is linked to the booking as a booking slip
   (laOpsAttachBookingSlip, 38-ops-attachments.js), so Travel Summary's 📎 chip shows it.
   ══════════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  var NAVY = '#000F4C', CYAN = '#00BCDF', MUT = '#64748B', LINE = '#E2E8F0', RED = '#A32D2D';
  function esc(v){ return String(v == null ? '' : v).replace(/[&<>"']/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function thb(v){ return '฿' + Math.round(+v || 0).toLocaleString('en-US'); }
  function bkOf(id){ return (typeof SB_BOOKINGS !== 'undefined' && Array.isArray(SB_BOOKINGS) ? SB_BOOKINGS : []).filter(function(b){ return b && b.id === id; })[0] || null; }
  function dd(ymd){ try{ return new Date(String(ymd) + 'T12:00:00').toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }); }catch(_){ return ymd || ''; } }
  function chargeText(r){ return (+r.chargeAmount || 0) > 0 ? thb(r.chargeAmount) + (r.collect === 'separate' ? ' · เก็บแยก' : ' · บน invoice') : 'ไม่ชาร์จ'; }
  function liveInvoice(bk){
    try{ var inv = typeof window.acctBookingInvoice === 'function' ? window.acctBookingInvoice(bk.id) : null; return inv && !inv.voided && !inv.voidedAt ? inv : null; }catch(_){ return null; }
  }
  /* the record to start on: the latest one that charged something, else the latest */
  function pickDefault(list){ for(var i = list.length - 1; i >= 0; i--) if((+list[i].chargeAmount || 0) > 0) return i; return list.length - 1; }

  var st = null;   // { bkId, idx, file }

  function css(){
    if(document.getElementById('rsfee-css')) return;
    var s = document.createElement('style'); s.id = 'rsfee-css';
    s.textContent = '#rsfee-ov{position:fixed;inset:0;background:rgba(0,15,76,.38);z-index:10050;display:flex;align-items:center;justify-content:center;padding:16px;font-family:Inter,system-ui,sans-serif}'
      + '#rsfee-ov .rf-card{background:#fff;border-radius:16px;width:min(520px,100%);max-height:calc(100vh - 32px);overflow:auto;box-shadow:0 20px 60px rgba(0,15,76,.25)}'
      + '#rsfee-ov .rf-hd{padding:18px 22px 12px;border-bottom:1px solid ' + LINE + '}'
      + '#rsfee-ov .rf-k{font-size:10.5px;font-weight:700;letter-spacing:.16em;color:' + MUT + '}'
      + '#rsfee-ov .rf-t{font-size:18px;font-weight:800;color:' + NAVY + ';margin-top:2px}'
      + '#rsfee-ov .rf-u{width:34px;height:3px;background:' + CYAN + ';border-radius:2px;margin-top:8px}'
      + '#rsfee-ov .rf-bd{padding:14px 22px 6px}'
      + '#rsfee-ov .rf-l{font-size:11.5px;font-weight:700;color:' + MUT + ';margin:12px 0 6px;letter-spacing:.04em}'
      + '#rsfee-ov .rf-rec{display:flex;justify-content:space-between;gap:10px;align-items:center;border:1.5px solid ' + LINE + ';border-radius:10px;padding:9px 12px;margin-bottom:6px;cursor:pointer;font-size:13px;color:' + NAVY + '}'
      + '#rsfee-ov .rf-rec.on{border-color:' + CYAN + ';background:#F0FBFE}'
      + '#rsfee-ov .rf-rec small{display:block;color:' + MUT + ';font-size:11.5px;margin-top:2px}'
      + '#rsfee-ov input[type=number],#rsfee-ov textarea{width:100%;box-sizing:border-box;border:1.5px solid ' + LINE + ';border-radius:10px;padding:9px 12px;font:inherit;font-size:14px;color:' + NAVY + '}'
      + '#rsfee-ov input[type=number]{font-size:20px;font-weight:700;font-family:"JetBrains Mono",ui-monospace,monospace}'
      + '#rsfee-ov input:focus,#rsfee-ov textarea:focus{outline:none;border-color:' + CYAN + '}'
      + '#rsfee-ov .rf-q{display:flex;flex-wrap:wrap;gap:6px;margin-top:7px}'
      + '#rsfee-ov .rf-q button{border:1px solid ' + LINE + ';background:#F6F8FB;border-radius:999px;padding:4px 11px;font-size:12px;color:' + NAVY + ';cursor:pointer}'
      + '#rsfee-ov .rf-cmp{margin-top:12px;background:#F6F8FB;border-radius:10px;padding:10px 12px;font-size:13px;color:' + NAVY + ';display:flex;justify-content:space-between;gap:8px}'
      + '#rsfee-ov .rf-cmp b{font-family:"JetBrains Mono",ui-monospace,monospace}'
      + '#rsfee-ov .rf-file{display:flex;align-items:center;gap:10px;border:1.5px dashed #CBD5E1;border-radius:10px;padding:9px 12px;font-size:12.5px;color:' + MUT + ';cursor:pointer}'
      + '#rsfee-ov .rf-warn{margin-top:10px;background:#FDF2F2;color:' + RED + ';border-radius:10px;padding:9px 12px;font-size:12.5px}'
      + '#rsfee-ov .rf-ft{display:flex;justify-content:flex-end;gap:8px;padding:14px 22px 18px}'
      + '#rsfee-ov .rf-ft button{border-radius:10px;padding:9px 18px;font-size:13.5px;font-weight:700;cursor:pointer;border:1px solid ' + LINE + ';background:#fff;color:' + NAVY + '}'
      + '#rsfee-ov .rf-ft .go{background:' + NAVY + ';border-color:' + NAVY + ';color:#fff}'
      + '#rsfee-ov .rf-ft .go[disabled]{opacity:.45;cursor:not-allowed}';
    document.head.appendChild(s);
  }

  function draw(){
    var bk = bkOf(st.bkId); if(!bk){ close(); return; }
    var list = bk.reschedules || [], r = list[st.idx] || {};
    var inv = liveInvoice(bk);
    var amtEl = document.getElementById('rsfee-amt'), why = document.getElementById('rsfee-why');
    var amt = amtEl ? amtEl.value : String(Math.round(+r.chargeAmount || 0));
    var reason = why ? why.value : '';
    var pax = 0; (bk.trips || []).forEach(function(t){ var p = t && t.pax; if(p && typeof p === 'object') Object.keys(p).forEach(function(k){ if(!/^(inf|foc)/.test(k)) pax = Math.max(pax, 0) + (+p[k] || 0); }); });
    if(!pax){ try{ pax = (typeof bookingV2PaxTot === 'function') ? +bookingV2PaxTot(bk) || 0 : 0; }catch(_){ } }
    if((bk.trips || []).length > 1) pax = 0;   // per-head suggestions only on a one-trip booking
    var recs = list.map(function(x, i){
      return '<div class="rf-rec' + (i === st.idx ? ' on' : '') + '" data-rsfee-rec="' + i + '" onclick="bkRsFeePick(' + i + ')"><div>'
        + esc(dd(x.fromDate)) + ' → ' + esc(dd(x.toDate)) + '<small>' + esc(x.reason || '—') + (x.by ? ' · ' + esc(x.by) : '') + '</small></div>'
        + '<div style="font-weight:700;white-space:nowrap">' + esc(chargeText(x)) + '</div></div>';
    }).join('');
    var q = [0];
    if(pax > 0) [500, 1000].forEach(function(p){ q.push(p * pax); });
    var quick = q.filter(function(v, i){ return q.indexOf(v) === i; }).map(function(v){
      return '<button type="button" onclick="bkRsFeeSet(' + v + ')">' + (v === 0 ? 'ไม่ชาร์จ (0)' : thb(v) + (pax ? ' (' + thb(v / pax) + '/ท่าน)' : '')) + '</button>';
    }).join('');
    var html = '<div class="rf-card" role="dialog" aria-label="Edit reschedule fee">'
      + '<div class="rf-hd"><div class="rf-k">' + esc(bk.code || bk.id) + (String(bk.voucherRef || '').trim() ? ' · ' + esc(String(bk.voucherRef).trim()) : '') + '</div>'
      + '<div class="rf-t">แก้ค่าเลื่อนวัน</div><div class="rf-u"></div></div>'
      + '<div class="rf-bd">'
      + (list.length > 1 ? '<div class="rf-l">การเลื่อนวันที่จะแก้</div>' + recs : '<div class="rf-l">การเลื่อนวัน</div>' + recs)
      + '<div class="rf-l">ยอดชาร์จใหม่ (บาท · ทั้งใบ)</div>'
      + '<input id="rsfee-amt" type="number" min="0" step="1" inputmode="numeric" value="' + esc(amt) + '" oninput="bkRsFeeCmp()">'
      + '<div class="rf-q">' + quick + '</div>'
      + '<div class="rf-cmp" id="rsfee-cmp"></div>'
      + '<div class="rf-l">เหตุผลที่แก้ <span style="color:' + RED + '">*</span></div>'
      + '<textarea id="rsfee-why" rows="2" placeholder="เช่น ลูกค้ามีใบรับรองแพทย์ · ยกเว้นค่าเลื่อนวัน" oninput="bkRsFeeCmp()">' + esc(reason) + '</textarea>'
      + '<div class="rf-l">แนบไฟล์ (ใบรับรองแพทย์ / สลิป) · ไม่บังคับ</div>'
      + '<label class="rf-file"><span style="font-size:18px">📎</span><span id="rsfee-fname">' + (st.file ? esc(st.file.name) : 'เลือกไฟล์ รูป หรือ PDF') + '</span>'
      + '<input id="rsfee-file" type="file" accept="image/*,application/pdf" style="display:none" onchange="bkRsFeeFile(this)"></label>'
      + (inv ? '<div class="rf-warn">ใบนี้อยู่ใน invoice ' + esc(inv.number || inv.id || '') + ' แล้ว · ระบบจะไม่ให้แก้ค่าเลื่อนวันจนกว่าจะแก้หรือ void invoice ก่อน</div>' : '')
      + '<div style="font-size:11.5px;color:' + MUT + ';margin-top:10px">ระบบจะบันทึกในประวัติบุคกิ้งว่าใครแก้ เมื่อไหร่ จากยอดเท่าไหร่เป็นเท่าไหร่</div>'
      + '</div>'
      + '<div class="rf-ft"><button type="button" onclick="bkRsFeeClose()">ยกเลิก</button><button type="button" class="go" id="rsfee-go" onclick="bkRsFeeSave()">บันทึก</button></div>'
      + '</div>';
    var ov = document.getElementById('rsfee-ov');
    ov.innerHTML = html;
    cmp();
  }
  function cmp(){
    var bk = bkOf(st.bkId); if(!bk) return;
    var r = (bk.reschedules || [])[st.idx] || {};
    var a = document.getElementById('rsfee-amt'), w = document.getElementById('rsfee-why'), go = document.getElementById('rsfee-go'), box = document.getElementById('rsfee-cmp');
    var raw = a ? String(a.value).trim() : '', v = raw === '' ? NaN : Math.round(+raw);
    var was = Math.round(+r.chargeAmount || 0);
    var total = (typeof acctBookingTotal === 'function') ? acctBookingTotal(bk) : 0;
    var feeNow = (bk.feeItems || []).filter(function(f){ return f.type === 'reschedule'; }).length && r.collect === 'invoice' ? was : 0;
    var after = isNaN(v) ? null : total - feeNow + (r.collect === 'separate' ? 0 : Math.max(0, v));
    if(box) box.innerHTML = '<span>ค่าเลื่อนวัน <b>' + thb(was) + '</b> → <b>' + (isNaN(v) ? '—' : thb(v)) + '</b></span>'
      + '<span>ยอดรวมใบ <b>' + thb(total) + '</b> → <b>' + (after == null ? '—' : thb(after)) + '</b></span>';
    var ok = !isNaN(v) && v >= 0 && v !== was && !!(w && w.value.trim()) && !liveInvoice(bk);
    if(go) go.disabled = !ok;
  }
  function close(){ var ov = document.getElementById('rsfee-ov'); if(ov) ov.remove(); st = null; }

  window.bkRsFeeOpen = function(bkId){
    var bk = bkOf(bkId);
    if(!bk || !(bk.reschedules || []).length){ alert('This booking has no reschedule to edit.'); return; }
    css(); close();
    st = { bkId: bkId, idx: pickDefault(bk.reschedules), file: null };
    var ov = document.createElement('div'); ov.id = 'rsfee-ov';
    ov.addEventListener('mousedown', function(e){ if(e.target === ov) close(); });
    document.body.appendChild(ov);
    draw();
    setTimeout(function(){ var a = document.getElementById('rsfee-amt'); if(a){ a.focus(); a.select(); } }, 30);
  };
  window.bkRsFeePick = function(i){ if(!st) return; st.idx = i; var a = document.getElementById('rsfee-amt'); var bk = bkOf(st.bkId);
    if(a && bk) a.value = String(Math.round(+((bk.reschedules || [])[i] || {}).chargeAmount || 0)); draw(); };
  window.bkRsFeeSet = function(v){ var a = document.getElementById('rsfee-amt'); if(a){ a.value = String(v); cmp(); } };
  window.bkRsFeeCmp = cmp;
  window.bkRsFeeFile = function(inp){ if(!st) return; var f = inp && inp.files && inp.files[0];
    if(f && f.size > 6 * 1024 * 1024){ alert('File is over 6MB'); inp.value = ''; return; }
    st.file = f || null; var n = document.getElementById('rsfee-fname'); if(n) n.textContent = f ? f.name : 'เลือกไฟล์ รูป หรือ PDF'; };
  window.bkRsFeeClose = close;
  window.bkRsFeeSave = function(){
    if(!st) return;
    var bk = bkOf(st.bkId); if(!bk) return close();
    var idx = st.idx, file = st.file, r = (bk.reschedules || [])[idx];
    var amount = Math.max(0, Math.round(+document.getElementById('rsfee-amt').value || 0));
    var reason = document.getElementById('rsfee-why').value.trim();
    if(!r || !reason) return;
    var go = document.getElementById('rsfee-go'); if(go){ go.disabled = true; go.textContent = 'กำลังบันทึก…'; }
    /* without the server (offline / legacy mode) the same change is made on the local copy */
    var applyLocal = function(){
      var label = 'Reschedule fee · ' + r.fromDate + ' → ' + r.toDate + ' · ' + reason;
      var was = (bk.feeItems || []).filter(function(f){ return f.type === 'reschedule'; });
      var fi = (bk.feeItems || []).indexOf(was.filter(function(f){ return f.at === r.at; })[0] || was[0]);
      var collect = amount > 0 ? (r.collect === 'separate' ? 'separate' : 'invoice') : 'none';
      bk.reschedules[idx] = Object.assign({}, r, { chargeType: amount > 0 ? 'partial' : 'none', chargeAmount: amount, collect: collect });
      bk.feeItems = bk.feeItems || [];
      if(collect === 'invoice'){ if(fi >= 0) bk.feeItems[fi] = Object.assign({}, bk.feeItems[fi], { amount: amount, label: label }); else bk.feeItems.push({ type: 'reschedule', label: label, amount: amount, at: r.at }); }
      else if(fi >= 0) bk.feeItems.splice(fi, 1);
      bk.reschedule = bk.reschedules[bk.reschedules.length - 1];
    };
    var run = typeof window.laOpsBookingAction === 'function'
      ? window.laOpsBookingAction(bk.id, 'reschedule-fee', { index: idx, amount: amount, reason: reason }, applyLocal, 'แก้ค่าเลื่อนวัน', true)   /* §rsCotTake · full: the fee's Cash on tour changes with it */
      : Promise.resolve(applyLocal());
    Promise.resolve(run).then(function(j){
      var saved = j || !(window.laOps && window.laOps.enabled && window.laOps.enabled() && bk.opsId);
      if(!saved){ if(go){ go.disabled = false; go.textContent = 'บันทึก'; } return; }   // refused: the red toast said why; the dialog stays
      if(file && typeof window.laOpsAttachBookingSlip === 'function') window.laOpsAttachBookingSlip(bk.id, file);
      close();
      if(typeof window.laSaveToast === 'function') window.laSaveToast({ kind: 'ok', title: 'แก้ค่าเลื่อนวันแล้ว', id: bk.code || bk.id, status: 'SAVED', sub: thb(r.chargeAmount) + ' → ' + thb(amount) + ' · ' + reason });
      try{ if(typeof bookingV2Render === 'function' && typeof _bkV2 !== 'undefined' && _bkV2.detailId === bk.id) bookingV2Render(); else if(typeof render === 'function') render(); }catch(_){ }
    });
  };
})();
