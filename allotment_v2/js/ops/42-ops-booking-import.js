/* AI import Alpha: documents -> server extraction -> explicit review -> existing New booking.
   No provider key, direct fetch, automatic save, or persistent passenger/file cache. */
(function(){
  'use strict';
  var state = null;
  var MAX_BYTES = 5 * 1024 * 1024;
  var esc = function(v){ return String(v == null ? '' : v).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };
  function allowed(){
    if(typeof bkLimProg === 'function' && bkLimProg()) return false;
    return !(typeof window.laGuardEdit === 'function' && !window.laGuardEdit('operations'));
  }
  function status(text, error, loading){
    var el = document.getElementById('bkimp-ai-status');
    if(el){
      el.innerHTML = (loading ? '<span class="bkimp-ai-spinner" aria-hidden="true"></span>' : '')+'<span>'+esc(text)+'</span>';
      el.classList.toggle('is-loading', !!loading);
      el.setAttribute('aria-busy', loading ? 'true' : 'false');
      el.style.color = error ? '#A32D2D' : '#6B7489';
    }
  }
  function dispose(){
    if(state && state.url) URL.revokeObjectURL(state.url);
  }
  function close(){
    var dlg = document.getElementById('bkimp-ai');
    if(dlg) dlg.close();
  }
  function warnings(b){
    var rows = (state.result.warnings || []).concat(b.warnings || []);
    if(b.pickup_text) rows.push('กรุณาตรวจสอบจุดรับในฟอร์มจอง: ' + b.pickup_text);
    return rows;
  }
  function duplicate(b){
    if(b.duplicates && b.duplicates.length) return b.duplicates[0];
    return b.voucher_ref && typeof bkImpExists === 'function' ? bkImpExists(b.voucher_ref) : null;
  }
  function sourceHTML(){
    if(state.url) return '<a href="'+esc(state.url)+'" target="_blank" rel="noopener">Open original document</a>';
    return '<details><summary>Original spreadsheet cells</summary><pre style="white-space:pre-wrap;max-height:240px;overflow:auto">'+esc(state.sheetText || '')+'</pre></details>';
  }
  function renderPreview(){
    var host = document.getElementById('bkimp-ai-preview');
    if(!host) return;
    var media;
    if(state.url && /^image\//.test(state.mime || '')){
      media = '<img src="'+esc(state.url)+'" alt="Uploaded voucher: '+esc(state.filename)+'">';
    } else if(state.url && state.mime === 'application/pdf'){
      media = '<iframe src="'+esc(state.url)+'" title="Uploaded PDF: '+esc(state.filename)+'"></iframe>';
    } else {
      media = '<pre>'+esc(state.sheetText || '')+'</pre>';
    }
    host.innerHTML = '<div class="bkimp-ai-preview-head"><strong>เอกสารต้นฉบับ</strong>'+(state.url ? sourceHTML() : '<span>Excel / CSV</span>')+'</div>'
      +'<p class="bkimp-ai-preview-name">'+esc(state.filename)+'</p>'
      +'<div class="bkimp-ai-preview-media">'+media+'</div>';
  }
  window.bkImpAIStart = function(){
    if(!allowed()) return;
    if(!window.laOps || !window.laOps.enabled()){ alert('Sign in to operation-backend to use AI booking import.'); return; }
    if(document.getElementById('bkimp-ai')) return;
    if(!state) state = { busy:false, result:null, url:null, filename:'', sheetText:'' };
    var dlg = document.createElement('dialog');
    dlg.id = 'bkimp-ai';
    dlg.setAttribute('aria-labelledby','bkimp-ai-title');
    dlg.style.cssText = 'position:fixed;inset:0;margin:auto;width:1500px;max-width:calc(100vw - 32px);max-height:calc(100vh - 32px);box-sizing:border-box;overflow:auto;padding:24px;border:1px solid #E6E8EE;border-radius:16px;color:#0F1B3D;font-family:inherit';
    var agents = (typeof SB_AGENTS !== 'undefined' ? SB_AGENTS : []).filter(function(a){ return a && a.active !== false; });
    dlg.innerHTML = '<div style="display:flex;gap:12px;align-items:center"><h2 id="bkimp-ai-title" style="margin:0">AI booking import <small style="color:#1683C7">Alpha</small></h2>'
      +'<button type="button" data-close aria-label="Close AI import" style="margin-left:auto;font-size:24px;border:0;background:none;cursor:pointer">&times;</button></div>'
      +'<div class="bkimp-ai-layout"><div class="bkimp-ai-form">'
      +'<p style="font-size:13px;color:#6B7489">Upload a PDF, image or spreadsheet. Selecting an agent is optional; you can choose it later in the booking form. Extraction creates no bookings.</p>'
      +'<label style="display:block;margin:12px 0">Agent (optional) <select id="bkimp-ai-agent" style="display:block;width:100%;padding:9px;font:inherit"><option value="">Skip — choose agent later</option>'
      +agents.map(function(a){ return '<option value="'+esc(a.id)+'">'+esc((a.code ? a.code+' · ' : '')+a.name)+'</option>'; }).join('')+'</select></label>'
      +'<label style="display:block;margin:12px 0">AI reader <select id="bkimp-ai-reader" style="display:block;width:100%;padding:9px;font:inherit"><option value="default">Current default</option><option value="mistral">Mistral Medium 3.5 — try for handwriting</option></select></label>'
      +'<p style="font-size:12px;color:#6B7489">Handwriting may still be misread. Check names, dates and passenger counts against the original.</p>'
      +'<label style="display:block;margin:12px 0">Document (maximum 5 MB)<input id="bkimp-ai-file" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,.xlsx,.xls,.csv" style="display:block;margin-top:6px"></label>'
      +'<label style="display:block;font-size:13px;margin:12px 0"><input id="bkimp-ai-consent" type="checkbox"> I am authorized to send this document to OpenRouter and its model provider for AI extraction.</label>'
      +'<p style="font-size:12px;color:#6B7489">The app does not retain the upload after this import session. Provider retention is governed by your organization’s provider settings. Alpha limits: 10 PDF pages, 12 spreadsheet sheets, 12,000 cells, and up to 30 bookings per request.</p>'
      +'<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:12px"><button type="button" data-extract>อ่านเอกสาร</button><button type="button" data-clear>ล้างการนำเข้า</button></div>'
      +'<p id="bkimp-ai-status" role="status" aria-live="polite"></p><div id="bkimp-ai-results"></div></div>'
      +'<aside id="bkimp-ai-preview" class="bkimp-ai-preview" aria-label="Original uploaded document"><strong>เอกสารต้นฉบับ</strong>'
      +'<p class="bkimp-ai-preview-empty">รูปเอกสารจะแสดงที่นี่หลังอ่านข้อมูล เพื่อเทียบกับฟอร์มด้านซ้าย</p></aside></div>';
    var opener = document.activeElement;
    dlg.addEventListener('close',function(){ dlg.remove(); if(opener && opener.isConnected) opener.focus(); });
    dlg.addEventListener('cancel',function(e){ if(state.busy) e.preventDefault(); });
    dlg.querySelector('[data-close]').onclick = function(){ if(!state.busy) close(); };
    dlg.querySelector('[data-extract]').onclick = extract;
    dlg.querySelector('[data-clear]').onclick = function(){
      if(state.busy || !confirm('Clear this import session? Any open booking form will remain unchanged.')) return;
      close(); dispose(); state = null;
      var bar = document.getElementById('bkimp-ai-bar'); if(bar) bar.remove();
    };
    dlg.querySelector('#bkimp-ai-agent').value = state.agentId || '';
    dlg.querySelector('#bkimp-ai-reader').value = state.readerModel || 'default';
    document.body.appendChild(dlg);
    dlg.showModal();
    if(state.result) renderResults();
  };
  async function spreadsheet(file){
    if(typeof XLSX === 'undefined') throw new Error('Excel reader is not loaded. Reload and try again.');
    var wb = XLSX.read(await file.arrayBuffer(), { type:'array', cellDates:false, cellFormula:false, cellHTML:false });
    var sheets = [], cells = 0;
    if(wb.SheetNames.length > 12) throw new Error('Split this spreadsheet: maximum 12 sheets per import.');
    wb.SheetNames.forEach(function(name){
      var ws = wb.Sheets[name], out = [];
      // Cell addresses and merge ranges preserve relationships without flattening columns.
      Object.keys(ws).filter(function(key){ return key.charAt(0) !== '!'; }).forEach(function(key){
        var cell = ws[key];
        if(cell && cell.v != null && cell.v !== ''){
          if(++cells > 12000) throw new Error('Split this spreadsheet: maximum 12,000 populated cells.');
          out.push([key, cell.w != null ? cell.w : String(cell.v)]);
        }
      });
      sheets.push({ sheet:name, cells:out, merges:ws['!merges'] || [] });
    });
    var text = JSON.stringify(sheets);
    if(!cells) throw new Error('This spreadsheet contains no readable cells.');
    if(text.length > 180000) throw new Error('Split this spreadsheet: extracted cells exceed the Alpha text limit.');
    return text;
  }
  function asData(file){
    return new Promise(function(resolve,reject){
      var reader = new FileReader();
      reader.onload = function(){ resolve(String(reader.result).split(',')[1]); };
      reader.onerror = function(){ reject(new Error('Cannot read this file.')); };
      reader.readAsDataURL(file);
    });
  }
  async function extract(){
    if(!allowed() || state.busy) return;
    var dlg = document.getElementById('bkimp-ai');
    var agentId = dlg.querySelector('#bkimp-ai-agent').value;
    var readerModel = dlg.querySelector('#bkimp-ai-reader').value;
    var file = dlg.querySelector('#bkimp-ai-file').files[0];
    if(!file){ status('กรุณาเลือกเอกสารก่อน',true); return; }
    if(!dlg.querySelector('#bkimp-ai-consent').checked){ status('กรุณายืนยันสิทธิ์ในการส่งเอกสารให้ AI อ่านข้อมูล',true); return; }
    if(!file.size || file.size > MAX_BYTES){ status('กรุณาเลือกไฟล์ที่มีข้อมูลและมีขนาดไม่เกิน 5 MB',true); return; }
    var ext = file.name.split('.').pop().toLowerCase();
    var mime = { pdf:'application/pdf', jpg:'image/jpeg', jpeg:'image/jpeg', png:'image/png', webp:'image/webp' }[ext];
    if(!mime && !/^(xlsx|xls|csv)$/.test(ext)){ status('ไม่รองรับไฟล์ประเภทนี้ กรุณาเลือก PDF รูปภาพ หรือไฟล์ Excel/CSV',true); return; }
    if(state.result && !confirm('Replace the current extracted draft list? Any booking form already opened will remain unchanged.')) return;
    state.busy = true;
    var lockedControls = Array.from(dlg.querySelectorAll('button,input,select,textarea,fieldset'));
    var wasDisabled = lockedControls.map(function(el){ return el.disabled; });
    lockedControls.forEach(function(el){ el.disabled = true; });
    dlg.setAttribute('aria-busy','true');
    dlg.querySelector('[data-extract]').textContent = 'กำลังอ่านเอกสาร…';
    status('กำลังอ่านเอกสาร กรุณารอสักครู่ อาจใช้เวลาถึง 45 วินาที ยังไม่มีการบันทึกการจอง',false,true);
    try{
      var doc = { filename:file.name, mime:mime || 'application/x-booking-spreadsheet' };
      var sheetText = '';
      if(mime) doc.data_b64 = await asData(file);
      else { sheetText = await spreadsheet(file); doc.spreadsheet = sheetText; }
      var result = await window.laOps.post('/v1/booking-import/extract', { agent_id:agentId || null, reader_model:readerModel, document:doc });
      if(!result || !Array.isArray(result.bookings)) throw new Error('Server returned an invalid extraction.');
      dispose();
      state.agentId = agentId || null; state.readerModel = readerModel; state.filename = file.name; state.sheetText = sheetText;
      state.mime = mime || 'application/x-booking-spreadsheet';
      state.url = mime ? URL.createObjectURL(new Blob([file],{type:mime})) : null;
      state.result = result;
      state.rows = window.laBookingImportBatch.createRows(result.bookings,state.agentId);
      var oldBar = document.getElementById('bkimp-ai-bar'); if(oldBar) oldBar.remove();
      renderResults();
      status('อ่านข้อมูลได้ '+result.bookings.length+' รายการ กรุณาตรวจสอบก่อนบันทึก ยังไม่มีการสร้างการจอง'
        +(result.model ? ' · Model: '+result.model : '')
        +(typeof result.cost_usd === 'number' ? ' · ค่าใช้บริการ AI: $'+result.cost_usd.toFixed(4) : ''));
    } catch(e){
      status('กรุณาลองใหม่อีกครั้ง',true);
      var errorStatus = document.getElementById('bkimp-ai-status');
      if(errorStatus) errorStatus.insertAdjacentHTML('beforeend','<details class="bkimp-ai-error-details"><summary>รายละเอียดข้อผิดพลาด (ยังไม่มีการบันทึกการจอง)</summary><p>'+esc((e && e.message) || 'Extraction failed.')+'</p></details>');
    } finally {
      state.busy = false;
      dlg.setAttribute('aria-busy','false');
      dlg.querySelector('[data-extract]').textContent = 'อ่านเอกสาร';
      lockedControls.forEach(function(el,i){ el.disabled = wasDisabled[i]; });
    }
  }
  function renderResults(){
    var host = document.getElementById('bkimp-ai-results');
    if(!host || !state.result) return;
    var agent = state.agentId ? sbGetAgent(state.agentId) : null;
    host.innerHTML = '<hr><h3>'+esc(state.filename)+'</h3><p>เอเยนต์เริ่มต้นตอนอ่านเอกสาร: <strong>'+esc(agent ? agent.name : state.agentId || 'ยังไม่ได้เลือก — กรุณาเลือกในฟอร์มจอง')+'</strong></p>'+sourceHTML()
      +'<p style="font-size:13px">ข้อมูลจาก AI อาจคลาดเคลื่อน กรุณาตรวจสอบทุกช่องก่อนบันทึก โปรแกรมหรือวันที่ที่จับคู่ไม่ได้จะเว้นว่าง ระบบจะตรวจสอบการจองซ้ำอีกครั้งเมื่อบันทึก</p>'
      +(state.result.warnings || []).map(function(w){ return '<p style="color:#A32D2D">'+esc(w)+'</p>'; }).join('')
      +'<div id="bkimp-ai-batch"></div>';
    if(!state.rows) state.rows = window.laBookingImportBatch.createRows(state.result.bookings,state.agentId);
    window.laBookingImportBatch.render(document.getElementById('bkimp-ai-batch'),state.rows,{
      open:openDraft, warnings:warnings, status:status,
      allowed:function(){
        if(!allowed()) return false;
        if(_bkV2.newBooking || _bkV2.editingId){
          status('กรุณาบันทึกหรือปิดฟอร์มจองที่เปิดอยู่ก่อนสร้างหลายรายการ เพื่อป้องกันการสร้างซ้ำกับฟอร์มเดิม',true); return false;
        }
        if(typeof _bkImp !== 'undefined' && _bkImp && _bkImp.active){
          status('กรุณาจบการนำเข้าแบบ Classic ก่อนสร้างหลายรายการจาก AI',true); return false;
        }
        return true;
      },
      isBusy:function(){ return state.busy; }, setBusy:function(value){ state.busy = value; },
      afterBatch:function(){ if(typeof bookingV2Render === 'function') bookingV2Render(); },
    });
    renderPreview();
  }
  function openDraft(index){
    if(!allowed()) return;
    var dlg = document.getElementById('bkimp-ai');
    if(!dlg.querySelector('[data-reviewed="'+index+'"]').checked){ status('กรุณายืนยันว่าจะตรวจสอบข้อมูลก่อนเปิดฟอร์มจอง',true); return; }
    var row = state.rows[index];
    if(row.status === 'created') return;
    try { window.laBookingImportBatch.validateReview(row); }
    catch(e){ status(e.message,true); return; }
    var b = window.laBookingImportBatch.toExtraction(row);
    if(duplicate(b) && !confirm('Voucher นี้อาจมีการจองอยู่แล้ว ต้องการเปิดฟอร์มจองใหม่ต่อหรือไม่?')) return;
    if((_bkV2.newBooking || _bkV2.editingId) && !confirm('ต้องการละทิ้งฟอร์มจองที่เปิดอยู่ และเปิดข้อมูลจาก AI แทนหรือไม่?')) return;
    if(typeof _bkImp !== 'undefined' && _bkImp && _bkImp.active && !confirm('ต้องการหยุดการนำเข้าแบบ Classic แล้วเปิดข้อมูลจาก AI หรือไม่?')) return;
    if(typeof bkImpStop === 'function') bkImpStop();
    close();
    _bkV2.newBooking = null; _bkV2.editingId = null;
    bookingV2NewBooking();
    var d = _bkV2.newBooking;
    if(!d) return;
    d.agentId = row.facts.agent_id || null;
    bookingV2ApplyAgentRules(d.agentId ? sbGetAgent(d.agentId) : null);
    d.voucherRef = b.voucher_ref || '';
    d.leadPax = b.lead_name || '';
    d.leadPhone = b.phone || ''; d.leadEmail = b.email || '';
    d.hotelName = b.hotel || ''; d.roomNumber = b.room || '';
    // Never use Classic's name-based nationality or historical hotel/area guesses.
    d.leadNationality = '';
    d.notes = [b.notes, b.pickup_text ? 'Pickup from source: '+b.pickup_text : null].filter(Boolean).join('\n');
    d.largeLuggage = b.luggage && b.luggage.large != null ? b.luggage.large : 0;
    d.cashOnTour = b.cash_on_tour && b.cash_on_tour.amount > 0 ? {
      amount:b.cash_on_tour.amount, currency:b.cash_on_tour.currency,
      handling:row.facts.cash_on_tour_handling, note:b.cash_on_tour.reason || ''
    } : null;
    d.trips = b.trips.map(function(t,i){
      var trip = bookingV2NewTrip();
      trip.routeId = t.route_id || ''; trip.date = t.date || '';
      trip.bookingMode = t.booking_mode || 'seat';
      trip.pax = Object.assign({}, t.pax);
      trip.pickupTime = (t.pickup_time || '')+(t.pickup_time_end ? '-'+t.pickup_time_end : '');
      trip.charterBoatId = row.facts.trips[i].charter_boat_id || null;
      if(row.facts.trips[i].zone) trip.zone = row.facts.trips[i].zone;
      return trip;
    });
    d.guides = { english:row.facts.guide_english, russian:row.facts.guide_russian, chinese:row.facts.guide_chinese, otherLang:row.facts.guide_other_lang };
    d.pickupAreaId = row.facts.pickup_area_id || null; d.pickupSelf = row.facts.pickup_self;
    d.focReason = row.facts.foc_reason; d.companyPurpose = row.facts.company_purpose;
    d.priceMode = row.facts.price_mode; d.manualTotal = Number(row.facts.manual_total) || 0;
    var remaining = b.passengers.slice();
    var leadIndex = remaining.findIndex(function(p){ return p.name && p.name === d.leadPax; });
    var lead = leadIndex >= 0 ? remaining.splice(leadIndex,1)[0] : null;
    if(lead && lead.type === 'FOC') d.leadFoc = true;
    bookingV2SyncPassengers();
    if(lead){
      d.leadNationality = lead.nationality || '';
    }
    var unmapped = [];
    (d.passengers || []).forEach(function(p){
      var at = remaining.findIndex(function(x){ return x.type === p.type; });
      if(at >= 0){ var x = remaining.splice(at,1)[0]; p.name = x.name || ''; p.nationality = x.nationality || ''; }
    });
    remaining.forEach(function(p){ if(p.name) unmapped.push(p.name+(p.type ? ' ('+p.type+')' : '')+(p.nationality ? ' ['+p.nationality+']' : '')); });
    if(unmapped.length) d.notes += '\nPassengers needing manual placement: '+unmapped.join('; ');
    state.currentWarnings = warnings(b);
    if(lead && lead.type && lead.type !== d.leadType) state.currentWarnings.push('ประเภทผู้โดยสารหลักจากเอกสารไม่ตรงกับการจัดประเภทในฟอร์ม กรุณาตรวจสอบก่อนบันทึก');
    if(unmapped.length) state.currentWarnings.push('ไม่สามารถจัดรายชื่อผู้โดยสารบางคนลงช่องได้ กรุณาตรวจสอบรายชื่อในหมายเหตุการจอง');
    bookingV2Render();
    renderBar();
    window.scrollTo(0,0);
  }
  function renderBar(){
    var bar = document.getElementById('bkimp-ai-bar');
    if(!bar){ bar = document.createElement('div'); bar.id = 'bkimp-ai-bar'; document.body.appendChild(bar); }
    bar.style.cssText = 'position:fixed;bottom:12px;left:16px;right:16px;z-index:8500;padding:12px 16px;background:#fff;border:2px solid #1683C7;border-radius:12px;box-shadow:0 8px 24px #0002;max-height:30vh;overflow:auto;font:13px "DM Sans",sans-serif';
    bar.innerHTML = '<strong>AI import · Alpha — กรุณาตรวจสอบก่อนบันทึก</strong> · '+sourceHTML()
      +'<details><summary>คำเตือน '+state.currentWarnings.length+' รายการ</summary><ul>'+state.currentWarnings.map(function(w){ return '<li>'+esc(w)+'</li>'; }).join('')+'</ul></details>'
      +'<button type="button" data-list>รายการจอง / ต้นฉบับ</button> <button type="button" data-stop>จบการนำเข้า</button>';
    bar.querySelector('[data-list]').onclick = window.bkImpAIStart;
    bar.querySelector('[data-stop]').onclick = function(){
      if(!confirm('Clear the extracted list and original document from this session? The open booking form will remain.')) return;
      dispose(); state = null; bar.remove();
    };
  }
})();
