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
  function status(text, error){
    var el = document.getElementById('bkimp-ai-status');
    if(el){ el.textContent = text; el.style.color = error ? '#A32D2D' : '#6B7489'; }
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
    if(b.pickup_text) rows.push('Confirm pickup manually: ' + b.pickup_text);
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
  window.bkImpAIStart = function(){
    if(!allowed()) return;
    if(!window.laOps || !window.laOps.enabled()){ alert('Sign in to operation-backend to use AI booking import.'); return; }
    if(document.getElementById('bkimp-ai')) return;
    if(!state) state = { busy:false, result:null, url:null, filename:'', sheetText:'' };
    var dlg = document.createElement('dialog');
    dlg.id = 'bkimp-ai';
    dlg.setAttribute('aria-labelledby','bkimp-ai-title');
    dlg.style.cssText = 'position:fixed;inset:0;margin:auto;width:900px;max-width:calc(100vw - 32px);max-height:calc(100vh - 32px);box-sizing:border-box;overflow:auto;padding:24px;border:1px solid #E6E8EE;border-radius:16px;color:#0F1B3D;font-family:inherit';
    var agents = (typeof SB_AGENTS !== 'undefined' ? SB_AGENTS : []).filter(function(a){ return a && a.active !== false; });
    dlg.innerHTML = '<div style="display:flex;gap:12px;align-items:center"><h2 id="bkimp-ai-title" style="margin:0">AI booking import <small style="color:#1683C7">Alpha</small></h2>'
      +'<button type="button" data-close aria-label="Close AI import" style="margin-left:auto;font-size:24px;border:0;background:none;cursor:pointer">&times;</button></div>'
      +'<p style="font-size:13px;color:#6B7489">Upload a PDF, image or spreadsheet. Selecting an agent is optional; you can choose it later in the booking form. Extraction creates no bookings.</p>'
      +'<label style="display:block;margin:12px 0">Agent (optional) <select id="bkimp-ai-agent" style="display:block;width:100%;padding:9px;font:inherit"><option value="">Skip — choose agent later</option>'
      +agents.map(function(a){ return '<option value="'+esc(a.id)+'">'+esc((a.code ? a.code+' · ' : '')+a.name)+'</option>'; }).join('')+'</select></label>'
      +'<label style="display:block;margin:12px 0">Document (maximum 5 MB)<input id="bkimp-ai-file" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,.xlsx,.xls,.csv" style="display:block;margin-top:6px"></label>'
      +'<label style="display:block;font-size:13px;margin:12px 0"><input id="bkimp-ai-consent" type="checkbox"> I am authorized to send this document to OpenRouter and its model provider for AI extraction.</label>'
      +'<p style="font-size:12px;color:#6B7489">The app does not retain the upload after this import session. Provider retention is governed by your organization’s provider settings. Alpha limits: 10 PDF pages, 12 spreadsheet sheets, 12,000 cells, and up to 30 bookings per request.</p>'
      +'<button type="button" data-extract class="bkv2-newbtn2">Read document</button> <button type="button" data-clear>Clear import session</button>'
      +'<p id="bkimp-ai-status" role="status" aria-live="polite"></p><div id="bkimp-ai-results"></div>';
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
    var file = dlg.querySelector('#bkimp-ai-file').files[0];
    if(!file){ status('Choose a document first.',true); return; }
    if(!dlg.querySelector('#bkimp-ai-consent').checked){ status('Confirm that you are authorized to send the document for extraction.',true); return; }
    if(!file.size || file.size > MAX_BYTES){ status('Use a non-empty document no larger than 5 MB.',true); return; }
    var ext = file.name.split('.').pop().toLowerCase();
    var mime = { pdf:'application/pdf', jpg:'image/jpeg', jpeg:'image/jpeg', png:'image/png', webp:'image/webp' }[ext];
    if(!mime && !/^(xlsx|xls|csv)$/.test(ext)){ status('Unsupported file type.',true); return; }
    if(state.result && !confirm('Replace the current extracted draft list? Any booking form already opened will remain unchanged.')) return;
    state.busy = true;
    Array.from(dlg.querySelectorAll('button,input,select')).forEach(function(el){ el.disabled = true; });
    status('Reading document… This may take up to 45 seconds. Nothing is being saved.');
    try{
      var doc = { filename:file.name, mime:mime || 'application/x-booking-spreadsheet' };
      var sheetText = '';
      if(mime) doc.data_b64 = await asData(file);
      else { sheetText = await spreadsheet(file); doc.spreadsheet = sheetText; }
      var result = await window.laOps.post('/v1/booking-import/extract', { agent_id:agentId || null, document:doc });
      if(!result || !Array.isArray(result.bookings)) throw new Error('Server returned an invalid extraction.');
      dispose();
      state.agentId = agentId || null; state.filename = file.name; state.sheetText = sheetText;
      state.url = mime ? URL.createObjectURL(new Blob([file],{type:mime})) : null;
      state.result = result;
      var oldBar = document.getElementById('bkimp-ai-bar'); if(oldBar) oldBar.remove();
      renderResults();
      status(result.bookings.length+' booking draft(s) extracted. No bookings have been saved.'
        +(typeof result.cost_usd === 'number' ? ' Provider cost: $'+result.cost_usd.toFixed(4) : ''));
    } catch(e){
      status((e && e.message) || 'Extraction failed. No bookings were created.',true);
    } finally {
      state.busy = false;
      Array.from(dlg.querySelectorAll('button,input,select')).forEach(function(el){ el.disabled = false; });
    }
  }
  function renderResults(){
    var host = document.getElementById('bkimp-ai-results');
    if(!host || !state.result) return;
    var agent = state.agentId ? sbGetAgent(state.agentId) : null;
    host.innerHTML = '<hr><h3>'+esc(state.filename)+'</h3><p>Agent: <strong>'+esc(agent ? agent.name : state.agentId || 'Not selected — choose in the booking form')+'</strong></p>'+sourceHTML()
      +'<p style="font-size:13px">These are suggestions, not verified facts. Unmatched programs/dates stay blank. Duplicate warnings are also checked by the normal booking save flow.</p>'
      +(state.result.warnings || []).map(function(w){ return '<p style="color:#A32D2D">'+esc(w)+'</p>'; }).join('')
      +state.result.bookings.map(function(b,i){
        var dup = duplicate(b);
        return '<section style="border:1px solid #E6E8EE;border-radius:12px;padding:16px;margin:12px 0">'
          +'<strong>'+esc(b.voucher_ref || 'No voucher reference')+' · '+esc(b.lead_name || 'No lead name')+'</strong>'
          +'<div style="font-size:12px;color:#6B7489">'+esc(b.source || 'Source not identified')+'</div>'
          +(b.document_agent ? '<div>Document issuer: '+esc(b.document_agent)+' (verify before selecting an agent)</div>' : '')
          +b.trips.map(function(t){ return '<p>'+esc(t.date || 'Date missing')+' · '+esc(t.route_text || 'Program missing')+' · AD '+esc(t.adults == null ? '?' : t.adults)+' / CHD '+esc(t.children == null ? '?' : t.children)+' / INF '+esc(t.infants == null ? '?' : t.infants)+' / FOC '+esc(t.foc == null ? '?' : t.foc)+'</p>'; }).join('')
          +'<div>'+esc(b.hotel || 'Hotel not specified')+(b.room ? ' · Room '+esc(b.room) : '')+'</div>'
          +(dup ? '<p style="color:#A32D2D">Possible existing booking: '+esc(dup.code || dup.voucher_ref || dup.booking_id || dup.id)+'. Check it before creating another.</p>' : '')
          +'<ul style="color:#B45309;font-size:13px">'+warnings(b).map(function(w){ return '<li>'+esc(w)+'</li>'; }).join('')+'</ul>'
          +'<label style="display:block;font-size:13px;margin:10px 0"><input type="checkbox" data-reviewed="'+i+'"> I will verify these extracted details and warnings in the booking form.</label>'
          +'<button type="button" data-open="'+i+'" class="bkv2-newbtn2">Review in booking form</button></section>';
      }).join('');
    host.querySelectorAll('[data-open]').forEach(function(btn){ btn.onclick = function(){ openDraft(Number(btn.getAttribute('data-open'))); }; });
  }
  function openDraft(index){
    if(!allowed()) return;
    var dlg = document.getElementById('bkimp-ai');
    if(!dlg.querySelector('[data-reviewed="'+index+'"]').checked){ status('Acknowledge the review reminder before opening this draft.',true); return; }
    var b = state.result.bookings[index];
    if(duplicate(b) && !confirm('This voucher may already exist. Open a NEW draft anyway?')) return;
    if((_bkV2.newBooking || _bkV2.editingId) && !confirm('Discard the open booking form and open this extracted draft?')) return;
    if(typeof _bkImp !== 'undefined' && _bkImp && _bkImp.active && !confirm('Stop the Classic import session and open this AI draft?')) return;
    if(typeof bkImpStop === 'function') bkImpStop();
    close();
    _bkV2.newBooking = null; _bkV2.editingId = null;
    bookingV2NewBooking();
    var d = _bkV2.newBooking;
    if(!d) return;
    d.agentId = state.agentId;
    bookingV2ApplyAgentRules(state.agentId ? sbGetAgent(state.agentId) : null);
    d.voucherRef = b.voucher_ref || '';
    d.leadPax = b.lead_name || '';
    d.leadPhone = b.phone || ''; d.leadEmail = b.email || '';
    d.hotelName = b.hotel || ''; d.roomNumber = b.room || '';
    // Never use Classic's name-based nationality or historical hotel/area guesses.
    d.leadNationality = '';
    d.notes = [b.notes, b.pickup_text ? 'Pickup from source: '+b.pickup_text : null].filter(Boolean).join('\n');
    d.trips = b.trips.map(function(t){
      var trip = bookingV2NewTrip();
      trip.routeId = t.route_id || ''; trip.date = t.date || '';
      trip.bookingMode = t.booking_mode || 'seat';
      trip.pax = Object.assign({}, t.pax);
      return trip;
    });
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
    if(lead && lead.type && lead.type !== d.leadType) state.currentWarnings.push('Extracted lead passenger type differs from the form allocation. Verify passenger types before saving.');
    if(unmapped.length) state.currentWarnings.push('Some passenger names could not be safely assigned; see booking notes.');
    bookingV2Render();
    renderBar();
    window.scrollTo(0,0);
  }
  function renderBar(){
    var bar = document.getElementById('bkimp-ai-bar');
    if(!bar){ bar = document.createElement('div'); bar.id = 'bkimp-ai-bar'; document.body.appendChild(bar); }
    bar.style.cssText = 'position:fixed;bottom:12px;left:16px;right:16px;z-index:8500;padding:12px 16px;background:#fff;border:2px solid #1683C7;border-radius:12px;box-shadow:0 8px 24px #0002;max-height:30vh;overflow:auto;font:13px "DM Sans",sans-serif';
    bar.innerHTML = '<strong>AI import · Alpha — Review before saving</strong> · '+sourceHTML()
      +'<details><summary>'+state.currentWarnings.length+' warning(s)</summary><ul>'+state.currentWarnings.map(function(w){ return '<li>'+esc(w)+'</li>'; }).join('')+'</ul></details>'
      +'<button type="button" data-list>Draft list / original</button> <button type="button" data-stop>End import session</button>';
    bar.querySelector('[data-list]').onclick = window.bkImpAIStart;
    bar.querySelector('[data-stop]').onclick = function(){
      if(!confirm('Clear the extracted list and original document from this session? The open booking form will remain.')) return;
      dispose(); state = null; bar.remove();
    };
  }
})();
