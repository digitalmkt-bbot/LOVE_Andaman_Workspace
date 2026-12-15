/* Editable AI import rows. Client facts only: every selected row uses the ordinary
   booking check/create API for price, permissions, completeness and capacity.
   Stable external IDs use the backend's durable unique external_id, not local storage. */
(function(){
  'use strict';
  var esc = function(v){ return String(v == null ? '' : v).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };
  function agents(){ return (typeof SB_AGENTS === 'undefined' ? [] : SB_AGENTS).filter(function(a){ return a && a.active !== false; }); }
  function routes(){ return (typeof ROUTES === 'undefined' ? [] : ROUTES).filter(function(r){ return r && r.active !== false; }); }
  function areas(){ return (typeof SB_PICKUP_AREAS === 'undefined' ? [] : SB_PICKUP_AREAS).filter(function(a){ return a && a.active !== false; }); }
  function boatList(){ return typeof boats === 'undefined' ? [] : boats; }
  function options(rows, value, empty){
    return '<option value="">'+esc(empty || 'กรุณาเลือก')+'</option>'+rows.map(function(r){
      return '<option value="'+esc(r.id)+'"'+(String(r.id) === String(value) ? ' selected' : '')+'>'+esc(r.name || r.id)+'</option>';
    }).join('');
  }
  function createRows(bookings, agentId){
    return bookings.map(function(b){
      var others = b.passengers.map(function(p){ return { name:p.name || '', nationality:p.nationality || '', type:p.type || '' }; });
      var leadAt = others.findIndex(function(p){ return p.name && p.name === b.lead_name; });
      var lead = leadAt >= 0 ? others.splice(leadAt,1)[0] : null;
      var cot = b.cash_on_tour || {}, luggage = b.luggage || {};
      return {
        key:'ai_import_'+crypto.randomUUID(), selected:false, status:'draft', error:'', saved:null, duplicateAck:false,
        duplicateHits:b.duplicates || [], original:b,
        facts:{
          agent_id:agentId || (b.agent_suggestions || [])[0]?.id || '', voucher_ref:b.voucher_ref || '', lead_pax:b.lead_name || '',
          lead_nationality:lead ? lead.nationality : '', lead_type:lead ? lead.type : '', lead_foc:!!(lead && lead.type === 'FOC'),
          lead_phone:b.phone || '', lead_email:b.email || '', hotel_name:(b.hotel_suggestions || [])[0]?.name || b.hotel || '', room_number:b.room || '',
          pickup_area_id:'', pickup_self:false, dropoff_same:true,
          guide_english:false, guide_russian:false, guide_chinese:false, guide_other_lang:'',
          foc_reason:'', price_mode:'rate', manual_total:'', company_purpose:'',
          cash_on_tour_amount:cot.amount == null ? '' : cot.amount, cash_on_tour_currency:cot.currency || '',
          cash_on_tour_handling:'', cash_on_tour_note:cot.reason || '', cash_on_tour_confirmed:false,
          large_luggage:luggage.large == null ? '' : luggage.large,
          small_luggage:luggage.small == null ? '' : luggage.small,
          backpacks:luggage.backpacks == null ? '' : luggage.backpacks,
          special_request:b.special_request || '', boat_restriction:b.boat_restriction || '',
          notes:[b.notes, b.pickup_text ? 'Pickup from source: '+b.pickup_text : null,
            cot.source_text ? 'COT from source: '+cot.source_text : null,
            luggage.source_text ? 'Luggage from source: '+luggage.source_text : null].filter(Boolean).join('\n'),
          passengers:others,
          trips:b.trips.map(function(t){ return { route_id:t.route_id || '', service_date:t.date || t.date_suggestion || '', zone:'',
            pickup_time:t.pickup_time || '', pickup_time_end:t.pickup_time_end || '',
            booking_mode:t.booking_mode || 'seat', charter_boat_id:'', pax:Object.assign({},t.pax) }; }),
        },
      };
    });
  }
  var PAX = ['ad_fr','ad_th','chd_fr','chd_th','inf_fr','inf_th','foc_fr','foc_th'];
  function validateReview(row){
    var f = row.facts, amount = f.cash_on_tour_amount;
    ['large_luggage','small_luggage','backpacks'].forEach(function(key){
      if(f[key] !== '' && f[key] != null && (!Number.isInteger(Number(f[key])) || Number(f[key]) < 0)){
        throw new Error('กรุณาระบุจำนวนกระเป๋าเป็นจำนวนเต็มตั้งแต่ 0 ขึ้นไป');
      }
    });
    if(amount !== '' && amount != null && (!Number.isFinite(Number(amount)) || Number(amount) < 0)){
      throw new Error('กรุณาตรวจสอบยอด Cash on tour');
    }
    if(Number(amount) > 0 && (!f.cash_on_tour_confirmed || !f.cash_on_tour_currency || !f.cash_on_tour_handling)){
      throw new Error('กรุณายืนยันยอด Cash on tour จากต้นฉบับ เลือกสกุลเงินและวิธีจัดการเงินก่อนดำเนินการ');
    }
  }
  function bookingNotes(f){
    var luggage = [['large',f.large_luggage],['small',f.small_luggage],['backpacks',f.backpacks]]
      .filter(function(p){ return p[1] !== '' && p[1] != null; }).map(function(p){ return p[0]+': '+p[1]; }).join(', ');
    return [f.notes, f.special_request ? 'Special request: '+f.special_request : '',
      f.boat_restriction ? 'Boat restriction (manual assignment): '+f.boat_restriction : '',
      luggage ? 'Luggage: '+luggage : ''].filter(Boolean).join('\n');
  }
  function payload(row){
    var f = row.facts;
    validateReview(row);
    // This editor has no website-owned price/order fields. Never submit a B2C
    // order with an omitted price (the normal API correctly trusts B2C's price).
    if(f.agent_id === 'a_b2c') throw new Error('รายการ B2C ต้องใช้ฟอร์มจองปกติเพื่อตรวจสอบราคาและข้อมูลคำสั่งซื้อ ไม่รองรับการสร้างจากชุดนี้');
    // Only whitelisted facts; never forward source warnings, AI prices or approval flags.
    var out = { external_id:row.key, intent:'confirm', agent_id:f.agent_id || null,
      voucher_ref:f.voucher_ref, lead_pax:f.lead_pax, lead_nationality:f.lead_nationality,
      lead_foc:!!f.lead_foc, lead_phone:f.lead_phone, lead_email:f.lead_email,
      hotel_name:f.hotel_name, room_number:f.room_number, pickup_self:!!f.pickup_self,
      dropoff_same:true, guide_english:!!f.guide_english, guide_russian:!!f.guide_russian,
      guide_chinese:!!f.guide_chinese, guide_other_lang:f.guide_other_lang,
      foc_reason:f.foc_reason, price_mode:f.price_mode, company_purpose:f.company_purpose, notes:bookingNotes(f),
      passengers:f.passengers.filter(function(p){ return p.name.trim(); }).map(function(p){
        var value = { name:p.name, nationality:p.nationality };
        if(p.type) value.type = p.type;
        return value;
      }),
      trips:f.trips.map(function(t){
        var pax = {}; PAX.forEach(function(k){ pax[k] = t.pax[k] === '' ? 0 : Number(t.pax[k] == null ? 0 : t.pax[k]); });
        var value = { route_id:t.route_id, service_date:t.service_date, booking_mode:t.booking_mode, pax:pax };
        if(t.zone) value.zone = t.zone;
        if(t.charter_boat_id) value.charter_boat_id = t.charter_boat_id;
        if(t.pickup_time) value.pickup_time = t.pickup_time;
        if(t.pickup_time_end) value.pickup_time_end = t.pickup_time_end;
        return value;
      }),
    };
    if(f.pickup_area_id) out.pickup_area_id = f.pickup_area_id;
    if(f.large_luggage !== '' && f.large_luggage != null) out.large_luggage = Number(f.large_luggage);
    if(f.cash_on_tour_amount !== '' && f.cash_on_tour_amount != null){
      out.cash_on_tour_amount = Number(f.cash_on_tour_amount);
      out.cash_on_tour_currency = f.cash_on_tour_currency;
      out.cash_on_tour_handling = f.cash_on_tour_handling;
      out.cash_on_tour_note = f.cash_on_tour_note;
    }
    if(f.price_mode === 'manual') out.manual_total = f.manual_total === '' ? null : Number(f.manual_total);
    return out;
  }
  function toExtraction(row){
    var f = row.facts, b = row.original;
    return Object.assign({},b,{
      voucher_ref:f.voucher_ref, lead_name:f.lead_pax, phone:f.lead_phone, email:f.lead_email,
      hotel:f.hotel_name, room:f.room_number, notes:bookingNotes(f), pickup_text:null,
      cash_on_tour:{ amount:f.cash_on_tour_amount === '' ? null : Number(f.cash_on_tour_amount),
        currency:f.cash_on_tour_currency, reason:f.cash_on_tour_note },
      luggage:{ large:f.large_luggage === '' ? null : Number(f.large_luggage),
        small:f.small_luggage === '' ? null : Number(f.small_luggage), backpacks:f.backpacks === '' ? null : Number(f.backpacks) },
      passengers:[{ name:f.lead_pax, nationality:f.lead_nationality, type:f.lead_foc ? 'FOC' : f.lead_type || null }].concat(f.passengers),
      trips:f.trips.map(function(t,i){
        return Object.assign({},b.trips[i] || {},{ route_id:t.route_id, date:t.service_date, booking_mode:t.booking_mode,
          pickup_time:t.pickup_time, pickup_time_end:t.pickup_time_end, pax:Object.assign({},t.pax) });
      }),
    });
  }
  function field(label, name, value, type, extra){
    return '<label class="bkimp-batch-field"><span>'+esc(label)+'</span><input data-field="'+name+'" type="'+(type || 'text')+'" value="'+esc(value)+'"'+(extra || '')+'></label>';
  }
  function select(label, name, values, value, attrs){
    return '<label class="bkimp-batch-field"><span>'+esc(label)+'</span><select data-field="'+name+'"'+(attrs || '')+'>'+options(values,value)+'</select></label>';
  }
  function tick(label,name,checked){
    return '<label class="bkimp-batch-check"><input type="checkbox" data-field="'+name+'"'+(checked ? ' checked' : '')+'> '+esc(label)+'</label>';
  }
  function syncSuggestions(container, kind, value){
    container.querySelectorAll('[data-suggest="'+kind+'"]').forEach(function(btn){
      var selected = btn.dataset.suggestionValue === String(value);
      btn.classList.toggle('is-selected',selected);
      btn.setAttribute('aria-pressed',String(selected));
      btn.querySelector('[data-suggestion-state]').textContent = selected ? 'เลือกแล้ว' : 'เลือก';
    });
  }
  function suggestions(label, list, kind, ti, value){
    if(!list || !list.length) return '';
    var route = kind === 'route';
    return '<div class="bkimp-batch-source'+(route ? ' bkimp-batch-route-suggestions' : '')+'">'
      +(route ? '<span>'+esc(label)+'</span><div class="bkimp-batch-suggestion-buttons">' : esc(label)+' ')+list.map(function(s,i){
      var suggestionValue = kind === 'hotel' ? s.name : s.id;
      var selected = String(suggestionValue) === String(value);
      return '<button type="button" data-suggest="'+kind+'" data-suggestion="'+i+'"'+(ti == null ? '' : ' data-suggestion-trip="'+ti+'"')
        +' data-suggestion-value="'+esc(suggestionValue)+'" aria-pressed="'+selected+'"'+(selected ? ' class="is-selected"' : '')+'>'
        +esc(s.name)+(s.reason === 'approved_alias' ? ' (ชื่อเทียบที่อนุมัติไว้)' : '')
        +' · <span data-suggestion-state>'+(selected ? 'เลือกแล้ว' : 'เลือก')+'</span></button>';
    }).join(' ')+(route ? '</div>' : '')+'<small> '+(route ? 'กรุณาตรวจสอบก่อนเลือก ไม่มีการเลือกให้อัตโนมัติ' : 'กรุณาตรวจสอบรายการที่เลือกก่อนบันทึก สามารถเปลี่ยนได้')+'</small></div>';
  }
  function render(host, rows, config){
    var modal = host.closest('dialog'), scroll = modal ? modal.scrollTop : 0;
    function refresh(){ render(host,rows,config); }
    var count = rows.filter(function(r){ return r.selected && r.status !== 'created'; }).length;
    host.innerHTML = '<div class="bkimp-batch-toolbar"><strong>แก้ไขและสร้างหลายการจอง</strong>'
      +'<label><input type="checkbox" data-select-all'+(count && rows.every(function(r){ return r.status === 'created' || r.selected; }) ? ' checked' : '')+'> เลือกทั้งหมด</label>'
      +'<button type="button" data-create-selected>สร้างรายการที่เลือก ('+count+')</button>'
      +'<p>เลือกรายการหลังตรวจสอบข้อมูลและคำเตือน ระบบจะบันทึกทีละรายการ: รายการที่ถูกต้องสร้างได้ ส่วนรายการที่ผิดจะคงไว้ให้แก้ไข ไม่ข้ามกฎราคา ที่นั่ง หรือสิทธิ์การใช้งาน</p>'
      +'<p>รายการที่ซับซ้อน เช่น Add-on, เรือเหมาลำหลายเงื่อนไข หรือสิทธิ์พนักงาน สามารถเปิดฟอร์มจองปกติเพื่อตรวจสอบเพิ่มเติมได้</p></div>'
      +rows.map(function(row,i){
        var f = row.facts, b = row.original, saved = row.status === 'created';
        var zones = [...new Set(areas().map(function(a){ return a.zone; }).filter(Boolean))].map(function(z){ return { id:z,name:z }; });
        return '<section class="bkimp-batch-card" data-batch-row="'+i+'">'
          +'<header><label><input type="checkbox" data-select-row'+(row.selected && !saved ? ' checked' : '')+(saved ? ' disabled' : '')+'> เลือกสร้างรายการนี้ (ตรวจสอบแล้ว)</label>'
          +'<strong>การจอง '+(i+1)+' · '+esc(b.voucher_ref || 'ไม่พบเลข Voucher')+'</strong></header>'
          +'<div class="bkimp-batch-source">'+esc(b.source || 'ไม่พบตำแหน่งในเอกสาร')+(b.document_agent ? ' · ผู้ออกเอกสาร: '+esc(b.document_agent) : '')+'</div>'
          +'<div data-row-status role="status" class="bkimp-batch-row-status">'+rowStatus(row)+'</div>'
          +'<details open><summary>คำเตือนจากเอกสาร (ก่อนแก้ไข)</summary><ul class="bkimp-batch-warnings">'
          +(config.warnings ? config.warnings(b) : b.warnings || []).map(function(w){ return '<li>'+esc(w)+'</li>'; }).join('')+'</ul></details>'
          +'<fieldset'+(saved || row.status === 'uncertain' ? ' disabled' : '')+'>'
          +suggestions('เอเยนต์ที่อาจตรง:',b.agent_suggestions,'agent',null,f.agent_id)
          +suggestions('โรงแรมที่อาจตรง:',b.hotel_suggestions,'hotel',null,f.hotel_name)
          +'<div class="bkimp-batch-grid">'
          +select('เอเยนต์','agent_id',agents(),f.agent_id)
          +field('เลข Voucher','voucher_ref',f.voucher_ref)
          +field('ผู้โดยสารหลัก','lead_pax',f.lead_pax)
          +field('สัญชาติผู้โดยสารหลัก (รหัส 2 ตัว เช่น TH)','lead_nationality',f.lead_nationality,'text',' maxlength="2"')
          +field('โทรศัพท์','lead_phone',f.lead_phone,'tel')
          +field('อีเมล','lead_email',f.lead_email,'email')
          +field('โรงแรม / สถานที่รับ','hotel_name',f.hotel_name)
          +field('ห้อง','room_number',f.room_number)
          +select('พื้นที่รับ (ไม่เลือกอัตโนมัติ)','pickup_area_id',areas(),f.pickup_area_id)
          +field('ภาษาไกด์อื่น ๆ','guide_other_lang',f.guide_other_lang)
          +'</div><div class="bkimp-batch-ticks">'
          +tick('ไกด์ภาษาอังกฤษ','guide_english',f.guide_english)+tick('ไกด์ภาษารัสเซีย','guide_russian',f.guide_russian)+tick('ไกด์ภาษาจีน','guide_chinese',f.guide_chinese)
          +tick('ลูกค้ามาท่าเรือเอง (ไม่เปลี่ยนราคา)','pickup_self',f.pickup_self)+tick('ผู้โดยสารหลักเป็น FOC','lead_foc',f.lead_foc)+'</div>'
          +'<details open><summary>Cash on tour / กระเป๋า / คำขอพิเศษ</summary><div class="bkimp-batch-grid">'
          +field('ยอด Cash on tour (ไม่ใช่ยอดที่เก็บแล้ว)','cash_on_tour_amount',f.cash_on_tour_amount,'number',' min="0" step="0.01"')
          +field('สกุลเงิน COT เช่น THB','cash_on_tour_currency',f.cash_on_tour_currency,'text',' maxlength="3"')
          +select('จัดการเงิน COT (เลือกเอง)','cash_on_tour_handling',[{id:'deduct',name:'หักจากยอดเอเยนต์'},{id:'separate',name:'เก็บแยกจากยอดเอเยนต์'}],f.cash_on_tour_handling)
          +field('เหตุผล / หมายเหตุ COT','cash_on_tour_note',f.cash_on_tour_note)
          +field('กระเป๋าใหญ่','large_luggage',f.large_luggage,'number',' min="0" step="1"')
          +field('กระเป๋าเล็ก (เก็บในหมายเหตุ)','small_luggage',f.small_luggage,'number',' min="0" step="1"')
          +field('เป้สะพายหลัง (เก็บในหมายเหตุ)','backpacks',f.backpacks,'number',' min="0" step="1"')
          +field('คำขอพิเศษ','special_request',f.special_request)
          +field('ข้อจำกัดเรือ (ต้องจัดเรือเอง)','boat_restriction',f.boat_restriction)
          +'</div>'+tick('ฉันตรวจสอบยอด COT และสกุลเงินกับต้นฉบับแล้ว','cash_on_tour_confirmed',f.cash_on_tour_confirmed)+'</details>'
          +'<details><summary>ราคาและหมายเหตุเพิ่มเติม</summary><div class="bkimp-batch-grid">'
          +select('รูปแบบราคา','price_mode',[{id:'rate',name:'ราคาตามเอเยนต์ (เซิร์ฟเวอร์คำนวณ)'},{id:'manual',name:'ราคาเอง (เฉพาะบัญชีที่มีสิทธิ์)'}],f.price_mode)
          +field('ยอดราคาเอง','manual_total',f.manual_total,'number',' min="0" step="0.01"')
          +field('เหตุผล FOC','foc_reason',f.foc_reason)+field('เหตุผลใบบริษัท','company_purpose',f.company_purpose)
          +'</div></details>'
          +f.trips.map(function(t,ti){
            var candidates = (b.trips[ti] || {}).route_suggestions;
            return '<div class="bkimp-batch-trip" data-trip="'+ti+'"><strong>ทริป '+(ti+1)+'</strong><div class="bkimp-batch-grid">'
              +(candidates && candidates.length ? '<div class="bkimp-batch-program">' : '')+select('โปรแกรม','route_id',routes(),t.route_id)
              +suggestions('โปรแกรมที่อาจตรง:',candidates,'route',ti,t.route_id)+(candidates && candidates.length ? '</div>' : '')
              +field('วันเดินทาง','service_date',t.service_date,'date')
              +select('โซนราคา (เลือกเอง หรือให้เซิร์ฟเวอร์อิงพื้นที่รับ)','zone',zones,t.zone)
              +select('รูปแบบการจอง','booking_mode',[{id:'seat',name:'จองที่นั่ง'},{id:'charter',name:'เหมาลำ'}],t.booking_mode)
              +select('เรือเหมาลำ (ถ้ามี)','charter_boat_id',boatList(),t.charter_boat_id)
              +field('เวลารับเริ่ม','pickup_time',t.pickup_time,'time')
              +field('เวลารับสิ้นสุด','pickup_time_end',t.pickup_time_end,'time')+'</div>'
              +((b.trips[ti] || {}).date_text ? '<p class="bkimp-batch-source" data-date-source>วันที่ในต้นฉบับ: '+esc(b.trips[ti].date_text)
                +(b.trips[ti].date_suggestion ? ' · วันที่แนะนำ: '+esc(b.trips[ti].date_suggestion) : '')
                +(b.trips[ti].date_uncertain ? ' · กรุณายืนยันวันเดินทางกับต้นฉบับก่อนบันทึก' : '')+'</p>' : '')
              +'<div class="bkimp-batch-pax">'+PAX.map(function(k){
                var label = { ad_fr:'ผู้ใหญ่ต่างชาติ',ad_th:'ผู้ใหญ่ไทย',chd_fr:'เด็กต่างชาติ',chd_th:'เด็กไทย',inf_fr:'ทารกต่างชาติ',inf_th:'ทารกไทย',foc_fr:'FOC ต่างชาติ',foc_th:'FOC ไทย' }[k];
                return field(label,k,t.pax[k] == null ? 0 : t.pax[k],'number',' data-pax min="0" step="1"');
              }).join('')+'</div></div>';
          }).join('')
          +'<details><summary>รายชื่อผู้โดยสารเพิ่มเติม ('+f.passengers.length+')</summary>'
          +f.passengers.map(function(p,pi){
            return '<div class="bkimp-batch-passenger" data-passenger="'+pi+'">'
              +field('ชื่อ','name',p.name)+field('สัญชาติ (2 ตัว)','nationality',p.nationality,'text',' maxlength="2"')
              +select('ประเภท','type',[{id:'AD',name:'ผู้ใหญ่'},{id:'CHD',name:'เด็ก'},{id:'INF',name:'ทารก'},{id:'FOC',name:'FOC'}],p.type)
              +'<button type="button" data-remove-passenger="'+pi+'">ลบชื่อ</button></div>';
          }).join('')+'<button type="button" data-add-passenger>เพิ่มรายชื่อ</button></details>'
          +'<label class="bkimp-batch-field"><span>หมายเหตุ</span><textarea data-field="notes" rows="3">'+esc(f.notes)+'</textarea></label>'
          +(row.duplicateHits.length ? '<p class="bkimp-batch-warnings">อาจซ้ำกับการจองเดิม: '+row.duplicateHits.map(function(d){ return esc(d.code || d.voucher_ref || d.booking_id || 'รายการเดิม'); }).join(', ')+'</p>' : '')
          +'<label class="bkimp-batch-check"><input type="checkbox" data-duplicate-ack'+(row.duplicateAck ? ' checked' : '')+'> หากพบการจองซ้ำ ฉันตรวจสอบแล้วและยืนยันสร้างรายการนี้ใหม่</label>'
          +'<label class="bkimp-batch-check"><input type="checkbox" data-reviewed="'+i+'"> ฉันจะตรวจสอบข้อมูลและคำเตือนเหล่านี้ในฟอร์มจองก่อนบันทึก</label>'
          +'<button type="button" data-open="'+i+'">ตรวจสอบในฟอร์มจอง</button></fieldset></section>';
      }).join('');
    host.oninput = host.onchange = function(event){
      var el = event.target;
      if(el.matches('[data-select-all]')){
        rows.forEach(function(r){ if(r.status !== 'created') r.selected = el.checked; }); refresh(); return;
      }
      var card = el.closest('[data-batch-row]'); if(!card) return;
      var row = rows[Number(card.dataset.batchRow)]; if(row.status === 'created') return;
      if(el.matches('[data-select-row]')){ row.selected = el.checked; updateCount(); return; }
      if(row.status === 'uncertain') return;
      if(el.matches('[data-duplicate-ack]')){ row.duplicateAck = el.checked; return; }
      if(!el.dataset.field) return;
      var value = el.type === 'checkbox' ? el.checked : el.value;
      var trip = el.closest('[data-trip]'), passenger = el.closest('[data-passenger]');
      var target = trip ? row.facts.trips[Number(trip.dataset.trip)] : passenger ? row.facts.passengers[Number(passenger.dataset.passenger)] : row.facts;
      if(el.hasAttribute('data-pax')) target = target.pax;
      target[el.dataset.field] = value;
      if(el.dataset.field === 'route_id' && trip) syncSuggestions(trip,'route',value);
      if(el.dataset.field === 'agent_id') syncSuggestions(card,'agent',value);
      if(el.dataset.field === 'hotel_name') syncSuggestions(card,'hotel',value);
      if(['cash_on_tour_amount','cash_on_tour_currency'].indexOf(el.dataset.field) >= 0){
        row.facts.cash_on_tour_confirmed = false;
        card.querySelector('[data-field="cash_on_tour_confirmed"]').checked = false;
      }
      if(['agent_id','voucher_ref','lead_pax','route_id','service_date'].indexOf(el.dataset.field) >= 0){
        row.duplicateAck = false;
        card.querySelector('[data-duplicate-ack]').checked = false;
      }
    };
    host.onclick = function(event){
      var btn = event.target.closest('button'); if(!btn) return;
      if(btn.hasAttribute('data-create-selected')){ createSelected(host,rows,config); return; }
      var card = btn.closest('[data-batch-row]'); if(!card) return;
      var index = Number(card.dataset.batchRow), row = rows[index];
      if(row.status === 'created' || row.status === 'uncertain') return;
      if(btn.hasAttribute('data-suggest')){
        var kind = btn.dataset.suggest, ti = Number(btn.dataset.suggestionTrip), at = Number(btn.dataset.suggestion);
        var list = kind === 'route' ? row.original.trips[ti].route_suggestions : row.original[kind+'_suggestions'];
        var candidate = list && list[at]; if(!candidate) return;
        if(kind === 'agent') row.facts.agent_id = candidate.id;
        else if(kind === 'hotel') row.facts.hotel_name = candidate.name;
        else row.facts.trips[ti].route_id = candidate.id;
        row.duplicateAck = false; refresh(); return;
      }
      if(btn.hasAttribute('data-open')){ config.open(index); return; }
      if(btn.hasAttribute('data-add-passenger')){ row.facts.passengers.push({name:'',nationality:'',type:''}); refresh(); }
      if(btn.hasAttribute('data-remove-passenger')){ row.facts.passengers.splice(Number(btn.dataset.removePassenger),1); refresh(); }
    };
    function updateCount(){
      var n = rows.filter(function(r){ return r.selected && r.status !== 'created'; }).length;
      host.querySelector('[data-create-selected]').textContent = 'สร้างรายการที่เลือก ('+n+')';
      host.querySelector('[data-select-all]').checked = n > 0 && rows.every(function(r){ return r.status === 'created' || r.selected; });
    }
    if(modal) modal.scrollTop = scroll;
  }
  function rowStatus(row){
    if(row.status === 'created'){
      var notices = (row.saved.warnings || []).concat(row.saved.price_warnings || []);
      var label = { confirmed:'ยืนยันแล้ว',pending_approval:'รออนุมัติ',pending_foc:'รออนุมัติ FOC',draft:'ฉบับร่าง',quote:'ใบเสนอราคา' }[row.saved.status] || row.saved.status || '';
      return '<span class="bkimp-batch-saved">สร้างแล้ว · '+esc(row.saved.code || row.saved.id)+' · '+esc(label)+' · ฿'+esc(row.saved.total == null ? '—' : row.saved.total)+(row.replayed ? ' · พบรายการที่บันทึกไว้จากรอบก่อน ไม่ได้สร้างซ้ำ หากต้องการแก้ไขให้เปิดการจองเดิม' : '')+(row.refreshWarning ? ' · สร้างสำเร็จแล้ว กรุณารีเฟรชหน้าเพื่อโหลดข้อมูลล่าสุด' : '')+'</span>'
        +(notices.length ? '<ul class="bkimp-batch-warnings">'+notices.map(function(w){ return '<li>คำเตือนจากระบบ: '+esc(w.message || w.code || w)+'</li>'; }).join('')+'</ul>' : '');
    }
    if(row.status === 'saving') return '<span class="bkimp-ai-spinner" aria-hidden="true"></span> กำลังตรวจสอบและสร้างการจอง…';
    if(row.error) return '<span class="bkimp-batch-warnings">'+esc(row.error)+'</span>';
    return 'ยังไม่ได้สร้างการจอง';
  }
  async function existing(O,key){
    try { return await O.get('/v1/bookings/'+encodeURIComponent(key)); }
    catch(e){ if(e && e.status === 404) return null; throw e; }
  }
  async function createSelected(host,rows,config){
    if(config.isBusy() || !config.allowed()) return;
    var selected = rows.filter(function(r){ return r.selected && r.status !== 'created'; });
    if(!selected.length){ config.status('กรุณาเลือกรายการที่ต้องการสร้าง',true); return; }
    if(!confirm('ยืนยันว่าตรวจสอบข้อมูลและคำเตือนของ '+selected.length+' รายการแล้ว และต้องการสร้างการจองที่เลือก?\nรายการที่ถูกต้องจะสร้างทันที ส่วนรายการที่ผิดจะคงไว้ให้แก้ไข')) return;
    config.setBusy(true);
    var dlg = host.closest('dialog'), O = window.laOps, done = 0;
    var controls = Array.from(dlg.querySelectorAll('button,input,select,textarea,fieldset'));
    var disabled = controls.map(function(el){ return el.disabled; });
    controls.forEach(function(el){ el.disabled = true; });
    dlg.setAttribute('aria-busy','true');
    try{
      for(var i=0;i<selected.length;i++){
        var row = selected[i], index = rows.indexOf(row), wasUncertain = row.status === 'uncertain', stop = false;
        row.status = 'saving'; row.error = ''; row.attempted = false;
        host.querySelector('[data-batch-row="'+index+'"] [data-row-status]').innerHTML = rowStatus(row);
        config.status('กำลังสร้างรายการ '+(i+1)+' / '+selected.length+' กรุณาอย่าปิดหน้าต่าง',false,true);
        try{
          // Queue each row separately, never nest queue(). Before retrying any row,
          // reconcile its durable external ID; a lost response cannot create twice.
          var saved = await O.queue(async function(){
            var found = await existing(O,row.key);
            if(found){ row.replayed = true; return found; }
            var body = payload(row);
            var checked = await O.post('/v1/bookings/check',body);
            var duplicates = (checked.warnings || []).filter(function(w){ return w.code === 'possible_duplicate'; });
            if(duplicates.length){
              row.duplicateHits = duplicates.flatMap(function(w){ return w.duplicates || [w]; });
              if(!row.duplicateAck) throw new Error('พบการจองที่อาจซ้ำ กรุณาตรวจสอบและทำเครื่องหมายยืนยันการสร้างซ้ำในรายการนี้');
            }
            try {
              row.attempted = true;
              var result = await O.post('/v1/bookings',body);
              if(!result || !result.id) throw new Error('ยังยืนยันผลบันทึกไม่ได้ กรุณาลองใหม่อีกครั้ง ระบบจะตรวจสอบรายการเดิมก่อน');
              return result;
            } catch(e){
              if(e && e.status >= 400 && e.status < 500 && e.code !== 'duplicate_external_id') throw e;
              // The POST may have committed before a connection/response failed.
              var recovery = await existing(O,row.key);
              if(recovery){ row.replayed = true; return recovery; }
              throw e;
            }
          });
          row.saved = saved; row.status = 'created'; row.selected = false; done++;
          try{
            if(O.bookings && O.bookings.upsert) O.bookings.upsert(saved);
            if(O.wrote) O.wrote('booking');
          } catch(refreshError){ row.refreshWarning = true; }
        } catch(e){
          row.status = wasUncertain || (row.attempted && (!e || !e.status || e.status >= 500)) ? 'uncertain' : 'error';
          row.error = row.status === 'uncertain'
            ? 'ผลการบันทึกยังไม่ชัดเจน กรุณาลองใหม่เพื่อตรวจสอบรายการเดิมก่อนแก้ไข ระบบจะไม่สร้างซ้ำ'
            : 'ไม่สามารถสร้างรายการนี้ได้ กรุณาตรวจสอบและลองใหม่อีกครั้ง';
          if(e && e.message) row.error += ' · '+e.message;
          if(e && e.status === 401) stop = true;
        }
        host.querySelector('[data-batch-row="'+index+'"] [data-row-status]').innerHTML = rowStatus(row);
        if(stop) break;
      }
      config.status('สร้างสำเร็จ '+done+' / '+selected.length+' รายการ'+(done < selected.length ? ' · รายการที่ไม่สำเร็จยังแก้ไขและลองใหม่ได้ รายการที่สร้างแล้วจะไม่ถูกส่งซ้ำ' : ''),done < selected.length);
      if(done && config.afterBatch) config.afterBatch();
    } finally {
      config.setBusy(false);
      controls.forEach(function(el,i){ el.disabled = disabled[i]; });
      dlg.setAttribute('aria-busy','false');
      render(host,rows,config);
    }
  }
  window.laBookingImportBatch = { createRows:createRows, render:render, payload:payload, toExtraction:toExtraction, validateReview:validateReview };
})();
