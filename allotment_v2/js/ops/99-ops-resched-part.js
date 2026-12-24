/* ══════════════════════════════════════════════════════════════════════════
   §rsPart (2026-12-22) · move only some guests of a booking to another day
   ──────────────────────────────────────────────────────────────────────────
   Owner: part of a booking travels today and the rest ask for another day; Reschedule moved everybody. The Reschedule dialog now
   asks who moves. "ทั้งใบ" is the dialog as it was, untouched. "เฉพาะบางคน" keeps the booking on its day with fewer guests and
   opens a linked booking for the ones who move; the server divides the price and takes their no-show off the original.

   POST /v1/bookings/{id}/reschedule-part/preview  → both bookings as they would be, saves nothing
   POST /v1/bookings/{id}/reschedule-part          → does it
   GET  /v1/bookings/{id}/splits                   → the chips on the booking page that link the two

   Wraps bookingV2RescheduleModal and bookingV2RenderBookingDetail. Off unless laOps.enabled(). Load order: after
   ops/40 (bookings), whose wrapper reads a booking not on screen yet. Classic script.
   ══════════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  var O = window.laOps; if(!O) return;
  var TYPES = [['ad','ผู้ใหญ่','ผญ.'],['chd','เด็ก','ด.'],['inf','ทารก','ทารก']], RES = [['_fr',' · FR'],['_th',' · TH'],['','']];
  var KEYS = []; TYPES.forEach(function(t){ RES.forEach(function(r){ KEYS.push({ key: t[0] + r[0], cat: t[0], label: t[1], res: r[1] }); }); });
  var WARN = {
    no_price: 'คนกลุ่มที่เลื่อนไม่มีราคาของตัวเอง ใบใหม่จะเป็น ฿0',
    add_ons_stay: 'Add-on ที่คิดเงินอยู่ที่ใบเดิมทั้งหมด',
    cot_stays: 'ยอดเก็บเงินหน้างาน (COT) อยู่ที่ใบเดิมทั้งหมด เช็คว่าใครจ่าย',
    meals_stay: 'อาหารพิเศษอยู่ที่ใบเดิมทั้งหมด',
    boat_split_cleared: 'ใบเดิมเคยแบ่งลงหลายลำ ต้องจัดเรือใหม่'
  };
  var MON = ['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];

  function on(){ try{ return !!(O.enabled && O.enabled()); }catch(_){ return false; } }
  function esc(s){ return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
  function baht(n){ return '฿' + (Math.round((+n || 0) * 100) / 100).toLocaleString(); }
  function day(d){ var p = String(d || '').split('-'); return p.length === 3 ? (+p[2]) + ' ' + (MON[+p[1] - 1] || '') : String(d || ''); }
  function el(id){ return document.getElementById(id); }
  function find(id){ return (typeof SB_BOOKINGS !== 'undefined' && Array.isArray(SB_BOOKINGS) ? SB_BOOKINGS : []).find(function(b){ return b && (b.id === id || b.opsId === id); }) || null; }
  function codeOf(bk){ return /^booking_/.test(bk.id) && bk.opsCode ? bk.opsCode : (typeof bookingV2DisplayCode === 'function' ? bookingV2DisplayCode(bk) : '') || bk.code || bk.id; }
  function sum(pax){ return Object.keys(pax || {}).reduce(function(a, k){ return a + (+pax[k] || 0); }, 0); }
  function paxText(pax){
    return TYPES.map(function(t){ var n = RES.reduce(function(a, r){ return a + (+(pax || {})[t[0] + r[0]] || 0); }, 0); return n ? t[2] + ' ' + n : ''; }).filter(Boolean).join(' · ');
  }

  /* Why this booking can't be divided, for what the screen already knows; the server checks the rest (invoice, typed price, web booking). */
  function blocked(bk){
    var trips = (bk.trips || []).filter(function(t){ return t && t.date; });
    if(bk.status !== 'confirmed') return 'ใช้ได้เฉพาะใบที่ confirmed แล้ว';
    if(bk.bookingType === 'transfer_only') return 'ใช้กับใบรถรับส่งอย่างเดียวไม่ได้';
    if(trips.length !== 1) return 'ใช้ได้เฉพาะใบที่มีทริปเดียว';
    if(trips[0].bookingMode === 'charter') return 'ใช้กับใบเหมาลำไม่ได้';
    if(sum(trips[0].pax) < 2) return 'ใบนี้มีคนเดียว';
    return '';
  }
  /* The guests already marked no-show are the likely ones to move: filled in, still editable. */
  function lostPax(trip){
    var lost = trip.aboard && (!trip.aboardDate || trip.aboardDate === trip.date) ? trip.aboard.lost : null, out = {}, left;
    if(!lost || !(+lost.total > 0) || +lost.total >= sum(trip.pax)) return null;
    TYPES.forEach(function(t){
      left = +lost[t[0]] || 0;
      RES.forEach(function(r){ var k = t[0] + r[0], n = Math.min(left, +(trip.pax || {})[k] || 0); if(n > 0){ out[k] = n; left -= n; } });
    });
    return { pax: out, total: +lost.total, named: sum(out) };
  }

  var S = null;      // the open dialog: { bk, trip, part, pax, lost, seq, plan, busy }

  function css(){
    if(el('rsp-css')) return;
    var s = document.createElement('style'); s.id = 'rsp-css';
    s.textContent = '.rsp-l{font-size:12px;font-weight:700;color:var(--fd-ink-soft,#5b6675);margin:0 0 7px}'
      + '.rsp-seg{display:flex;background:#EEF2F7;border-radius:11px;padding:4px;gap:4px;margin-bottom:14px}'
      + '.rsp-seg button{flex:1;border:0;background:transparent;font-family:inherit;font-size:13px;font-weight:600;color:#5B6675;padding:9px;border-radius:8px;cursor:pointer}'
      + '.rsp-seg button.on{background:#185FA5;color:#fff}.rsp-seg button:disabled{color:#A9B3BF;cursor:not-allowed}'
      + '.rsp-why{font-size:11.5px;color:var(--fd-ink-soft,#6b7685);margin:-8px 0 14px}'
      + '.rsp-hint{font-size:12px;color:#8A5B00;background:#FDF6E6;border:1px solid #EBD9A6;border-radius:9px;padding:8px 12px;margin-bottom:10px;line-height:1.5}'
      + '.rsp-err{color:#A32D2D;background:#FCEBEB;border-color:#F0C4C4}'
      + '.rsp-p{display:grid;grid-template-columns:1fr 70px 124px;align-items:center;padding:7px 0;border-bottom:1px solid #EDF0F4;font-size:13.5px}'
      + '.rsp-p.hd{font-size:11.5px;color:#6B7685;padding:0 0 4px}.rsp-p>:nth-child(2){text-align:center}.rsp-p>:nth-child(3){justify-self:end}'
      + '.rsp-st{display:flex;align-items:center;border:1px solid #9DBCE0;border-radius:9px;overflow:hidden}'
      + '.rsp-st button{width:34px;height:32px;border:0;background:#F4F8FC;color:#185FA5;font-weight:700;font-size:15px;cursor:pointer;font-family:inherit}.rsp-st button:disabled{color:#B8C6D6;cursor:default}'
      + '.rsp-st b{width:40px;text-align:center;font-variant-numeric:tabular-nums}'
      + '.rsp-in{width:100%;box-sizing:border-box;font-size:13px;font-family:inherit;border:1px solid var(--fd-line,#cfd7e1);border-radius:9px;padding:9px 11px;background:#fff;color:inherit}'
      + '.rsp-two{display:grid;grid-template-columns:1fr 1fr;gap:12px}.rsp-s{margin-top:16px}'
      + '.rsp-c{border:1px solid #DFE5EC;border-radius:12px;padding:11px 14px;font-size:12.5px;line-height:1.6}.rsp-c.n{border-color:#9DBCE0;background:#F4F8FC}'
      + '.rsp-c h4{margin:0;font-size:13.5px}.rsp-c.n h4{color:#185FA5}.rsp-c .t{font-size:19px;font-weight:700;font-variant-numeric:tabular-nums}'
      + '.rsp-sum{text-align:right;font-size:12px;color:#0F6E56;font-weight:600;margin-top:7px}'
      + '.rsp-f{display:flex;justify-content:flex-end;gap:8px;margin-top:18px}#rsp-part .rsp-f{position:sticky;bottom:0;background:#fff;margin:14px -20px -16px;padding:12px 20px;border-top:1px solid var(--fd-line,#e4e8ee)}'
      + '.rsp-b{border-radius:9px;padding:10px 16px;font-size:13px;font-weight:600;border:1px solid var(--fd-line,#cfd7e1);background:#fff;font-family:inherit;cursor:pointer;color:inherit}'
      + '.rsp-b.g{background:#185FA5;color:#fff;border-color:#185FA5}.rsp-b.g:disabled{background:#A9BFD6;border-color:#A9BFD6;cursor:not-allowed}'
      + '.rsp-nm{display:flex;align-items:center;gap:9px;padding:7px 0;border-bottom:1px solid #EDF0F4;font-size:13.5px;cursor:pointer}.rsp-nm input{accent-color:#185FA5;width:16px;height:16px}'
      + '.rsp-chip{display:inline-block;font-size:12.5px;font-weight:600;border:0;border-radius:8px;padding:6px 11px;margin:0 8px 10px 0;background:#E8F1FA;color:#185FA5;cursor:pointer;font-family:inherit}'
      + '@media(max-width:560px){.rsp-two{grid-template-columns:1fr}}';
    document.head.appendChild(s);
  }

  /* ── the dialog ── */
  function decorate(bk){
    var date = el('bkr-newdate'); if(!date || !bk || !bk.opsId) return;
    var trip = (bk.trips || []).find(function(t){ return t && t.date; }); if(!trip) return;
    css();
    var why = blocked(bk), lost = why ? null : lostPax(trip);
    S = { bk: bk, trip: trip, part: false, pax: lost ? lost.pax : {}, lost: lost, seq: 0, plan: null, busy: false, names: null, ticks: {}, leadTyped: false };
    var dateRow = date.parentNode.parentNode, body = dateRow.parentNode;
    var seat = document.createElement('span'); seat.id = 'rsp-seat'; seat.style.cssText = 'align-self:flex-end;padding-bottom:7px;font-size:12.5px;font-weight:600'; dateRow.appendChild(seat);
    var who = document.createElement('div'); who.id = 'rsp-who';
    who.innerHTML = '<p class="rsp-l">ใครเลื่อนบ้าง</p><div class="rsp-seg"><button type="button" id="rsp-all">ทั้งใบ ' + sum(trip.pax) + ' คน</button>'
      + '<button type="button" id="rsp-some"' + (why ? ' disabled' : '') + '>เฉพาะบางคน</button></div>' + (why ? '<div class="rsp-why">เฉพาะบางคน: ' + esc(why) + '</div>' : '');
    body.insertBefore(who, dateRow.nextSibling);
    var whole = document.createElement('div'); whole.id = 'rsp-whole';
    while(who.nextSibling) whole.appendChild(who.nextSibling);          // the dialog's own fields and buttons, shown for "ทั้งใบ"
    body.appendChild(whole);
    var part = document.createElement('div'); part.id = 'rsp-part'; part.style.display = 'none'; part.innerHTML = partHtml(); body.appendChild(part);
    el('rsp-all').onclick = function(){ mode(false); }; el('rsp-some').onclick = function(){ mode(true); };
    date.addEventListener('change', function(){ if(S && S.part) preview(); });
    part.addEventListener('click', function(e){
      var b = e.target.closest ? e.target.closest('button[data-k]') : null; if(!b || !S || S.busy) return;
      var k = b.getAttribute('data-k'), max = +(S.trip.pax || {})[k] || 0;
      S.pax[k] = Math.max(0, Math.min(max, (+S.pax[k] || 0) + (+b.getAttribute('data-d')))); counts(); preview();
    });
    el('rsp-fee').onchange = fee; el('rsp-back').onclick = function(){ acctModalClose(); }; el('rsp-go').onclick = submit;
    el('rsp-lead').addEventListener('input', function(){ S.leadTyped = true; });
    ['rsp-reason', 'rsp-amt'].forEach(function(id){ el(id).addEventListener('input', button); });
    counts(); mode(!!lost);
  }
  function partHtml(){
    var rows = KEYS.filter(function(k){ return +(S.trip.pax || {})[k.key] > 0; });
    var mixed = {}; rows.forEach(function(k){ mixed[k.cat] = (mixed[k.cat] || 0) + 1; });
    var foc = sum(S.trip.pax) - rows.reduce(function(a, k){ return a + (+S.trip.pax[k.key] || 0); }, 0);
    return (S.lost ? '<div class="rsp-hint">' + (S.lost.named ? 'ใส่ให้ตาม No-show ' + S.lost.named + ' คนที่บันทึกไว้แล้ว แก้จำนวนได้' : 'มี No-show ' + S.lost.total + ' คน เลือกว่าเป็นใครบ้าง') + '</div>' : '')
      + '<div class="rsp-p hd"><span>ประเภท</span><span>ในใบ</span><span>เลื่อน</span></div>'
      + rows.map(function(k){
        return '<div class="rsp-p"><span>' + k.label + (mixed[k.cat] > 1 ? k.res : '') + '</span><span>' + (+S.trip.pax[k.key]) + '</span><span class="rsp-st">'
          + '<button type="button" data-k="' + k.key + '" data-d="-1" aria-label="ลด ' + k.label + '">−</button><b id="rsp-n-' + k.key + '">0</b>'
          + '<button type="button" data-k="' + k.key + '" data-d="1" aria-label="เพิ่ม ' + k.label + '">+</button></span></div>';
      }).join('')
      + (foc > 0 ? '<div class="rsp-why" style="margin:7px 0 0">FOC ' + foc + ' คน อยู่ใบเดิม เลื่อนแบบนี้ไม่ได้</div>' : '')
      + '<div id="rsp-names" class="rsp-s" style="display:none"></div>'
      + '<div class="rsp-s"><p class="rsp-l">ชื่อผู้จองของใบใหม่</p><input id="rsp-lead" class="rsp-in" value="' + esc(S.bk.leadPax || '') + '"></div>'
      + '<div class="rsp-s"><p class="rsp-l">หลังแยกแล้ว</p><div id="rsp-plan"></div></div>'
      + '<div class="rsp-s rsp-two"><div><p class="rsp-l">ค่าเลื่อนวัน</p><select id="rsp-fee" class="rsp-in"><option value="none">ไม่คิดค่าเลื่อน</option><option value="partial">คิดบางส่วน</option><option value="full">คิดเต็มจำนวน</option></select>'
      + '<div id="rsp-feebox" style="display:none;margin-top:8px"><input id="rsp-amt" class="rsp-in" type="number" min="0" placeholder="จำนวนเงิน (บาท)" style="margin-bottom:8px">'
      + '<select id="rsp-collect" class="rsp-in"><option value="invoice">รวมในใบแจ้งหนี้ของใบใหม่</option><option value="separate">Cash on tour · เก็บเงินวันเดินทาง</option></select></div></div>'
      + '<div><p class="rsp-l">เหตุผล <span style="color:#A32D2D">*</span></p><input id="rsp-reason" class="rsp-in" placeholder="เช่น ลูกค้าไม่สบาย ขอเลื่อน"></div></div>'
      + '<div class="rsp-f"><button type="button" id="rsp-back" class="rsp-b">ยกเลิก</button><button type="button" id="rsp-go" class="rsp-b g" disabled>เลื่อน</button></div>';
  }
  function mode(some){
    S.part = some;
    el('rsp-all').className = some ? '' : 'on'; el('rsp-some').className = some ? 'on' : '';
    el('rsp-whole').style.display = some ? 'none' : ''; el('rsp-part').style.display = some ? '' : 'none';
    if(some) preview(); else el('rsp-seat').textContent = '';
  }
  /* The guests typed on the booking: ticked ones go with the new booking, the rest stay. Nobody is guessed from a no-show, which has no names. */
  function namesHtml(list){
    if(S.names) return ticked();
    S.names = list || []; var box = el('rsp-names'); if(!S.names.length) return;
    box.style.display = '';
    box.innerHTML = '<p class="rsp-l">ติ๊กชื่อคนที่เลื่อน <span id="rsp-nc" style="font-weight:600"></span></p>' + S.names.map(function(p){
      return '<label class="rsp-nm"><input type="checkbox" data-seq="' + (+p.seq) + '"><span>' + esc(p.name) + '</span></label>';
    }).join('');
    box.addEventListener('change', function(e){
      var q = e.target.getAttribute('data-seq'); if(q == null || !S) return;
      if(e.target.checked) S.ticks[q] = true; else delete S.ticks[q];
      var first = S.names.filter(function(p){ return S.ticks[p.seq]; })[0];
      if(!S.leadTyped) el('rsp-lead').value = first ? first.name : (S.bk.leadPax || '');       // follows the ticks until someone types a name
      ticked(); button();
    });
    ticked();
  }
  function tickN(){ return Object.keys(S.ticks).length; }
  function ticked(){
    var c = el('rsp-nc'); if(!c) return; var n = tickN(), m = sum(S.pax);
    c.textContent = n + ' / ' + m + ' คน' + (n > m ? ' · ติ๊กเกินจำนวนที่เลื่อน' : n < m ? ' · ชื่อที่ไม่ติ๊กอยู่ใบเดิม' : ''); c.style.color = n > m ? '#A32D2D' : '';
  }
  function fee(){
    var v = el('rsp-fee').value;
    el('rsp-feebox').style.display = v === 'none' ? 'none' : ''; el('rsp-amt').style.display = v === 'partial' ? '' : 'none';
    button();
  }
  function picked(){ var out = {}; Object.keys(S.pax).forEach(function(k){ if(S.pax[k] > 0) out[k] = S.pax[k]; }); return out; }
  function counts(){
    KEYS.forEach(function(k){
      var b = el('rsp-n-' + k.key); if(!b) return;
      var n = +S.pax[k.key] || 0, st = b.parentNode.querySelectorAll('button');
      b.textContent = n; st[0].disabled = n <= 0; st[1].disabled = n >= (+S.trip.pax[k.key] || 0);
    });
    button();
  }
  function button(){
    var go = el('rsp-go'); if(!go || !S) return;
    var n = sum(S.pax), to = el('bkr-newdate').value, feeOk = el('rsp-fee').value !== 'partial' || +el('rsp-amt').value > 0;
    go.textContent = S.busy ? 'กำลังบันทึก…' : 'เลื่อน ' + (n ? n + ' คน' : '') + (to ? 'ไป ' + day(to) : '');
    if(!S.busy && S.plan && feeOk && !el('rsp-reason').value.trim()) go.textContent = 'ใส่เหตุผลก่อน';
    if(!S.busy && S.plan && !feeOk) go.textContent = 'ใส่ค่าเลื่อนก่อน';
    var over = tickN() > n; if(!S.busy && S.plan && over) go.textContent = 'ติ๊กชื่อเกินจำนวน';
    go.disabled = S.busy || over || !S.plan || !feeOk || !el('rsp-reason').value.trim();
  }
  function note(text, err){ S.plan = null; el('rsp-seat').textContent = ''; el('rsp-plan').innerHTML = '<div class="rsp-hint' + (err ? ' rsp-err' : '') + '" style="margin:0">' + esc(text) + '</div>'; button(); }
  function preview(){
    var s = S, to = el('bkr-newdate').value, n = sum(s.pax), mine = ++s.seq;
    clearTimeout(s.timer);
    if(!n) return note('เลือกจำนวนคนที่เลื่อนก่อน');
    if(n >= sum(s.trip.pax)) return note('เลือกครบทุกคนแล้ว ให้ใช้ "ทั้งใบ" แทน', true);
    if(!to) return note('เลือกวันใหม่ก่อน แล้วจะแสดงราคาของทั้งสองใบ');
    if(to === s.trip.date) return note('วันใหม่ตรงกับวันเดิม', true);
    s.plan = null; button();
    s.timer = setTimeout(function(){
      O.post('/v1/bookings/' + encodeURIComponent(s.bk.opsId) + '/reschedule-part/preview', { from_date: s.trip.date, to_date: to, pax: picked() }).then(function(j){
        if(S !== s || mine !== s.seq || !el('rsp-plan')) return;
        s.plan = j; planHtml(j); namesHtml(j.passengers); button();
      }, function(e){
        if(S !== s || mine !== s.seq || !el('rsp-plan')) return;
        note((e && e.message) || 'คำนวณไม่ได้ ลองใหม่อีกครั้ง', true);
      });
    }, 200);
  }
  function planHtml(j){
    var a = j.stays, b = j.moves, seat = el('rsp-seat'), free = j.available_seats;
    seat.textContent = free == null ? '' : 'ว่าง ' + free + ' ที่'; seat.style.color = free != null && free < b.pax_total ? '#A32D2D' : '#0F6E56';
    var lines = (j.warnings || []).map(function(w){ return WARN[w.code] || w.message; });
    if(free != null && free < b.pax_total) lines.unshift('ที่นั่งวันใหม่ไม่พอ ใบใหม่อาจต้องรออนุมัติหรือบันทึกไม่ได้');
    el('rsp-plan').innerHTML = '<div class="rsp-two">' + card('ใบเดิม', a, '') + card('ใบใหม่', b, ' n') + '</div>'
      + '<div class="rsp-sum">รวม ' + baht(j.total) + ' เท่าเดิม</div>'
      + (lines.length ? '<div class="rsp-hint" style="margin:8px 0 0">' + lines.map(esc).join('<br>') + '</div>' : '');
  }
  function card(title, x, cls, more){
    return '<div class="rsp-c' + cls + '"><h4>' + title + ' · ' + day(x.service_date) + '</h4>' + x.pax_total + ' คน (' + paxText(x.pax) + ')<div class="t">' + baht(x.total) + '</div>' + (more || '') + '</div>';
  }
  function submit(){
    var s = S; if(!s || s.busy || !s.plan) return;
    var plan = s.plan, ct = el('rsp-fee').value, to = el('bkr-newdate').value;
    var body = { from_date: s.trip.date, to_date: to, pax: picked(), reason: el('rsp-reason').value.trim(), charge_type: ct, charge_amount: ct === 'partial' ? +el('rsp-amt').value : 0, collect: el('rsp-collect').value };
    var lead = el('rsp-lead').value.trim(); if(lead) body.lead_pax = lead;
    var seqs = Object.keys(s.ticks).map(Number); if(seqs.length) body.passenger_seqs = seqs;
    s.busy = true; button();
    window.laOpsBookingAction(s.bk.id, 'reschedule-part', body, function(){}, 'เลื่อนเฉพาะบางคน', true).then(function(j){
      s.busy = false;
      if(!j || !j.created_booking){ if(S === s && el('rsp-go')) preview(); return null; }          // refused: the toast says why, nothing changed
      delete splits[s.bk.opsId];
      return Promise.resolve(O.openBooking ? O.openBooking(j.created_booking.id) : null).catch(function(){ return null; }).then(function(){
        if(typeof laSaveToast === 'function') laSaveToast({ kind: 'neutral', title: 'เลื่อน ' + plan.moves.pax_total + ' คนไป ' + day(to) + ' แล้ว', id: s.bk.id, status: 'SPLIT', sub: 'ใบใหม่ ' + (j.created_booking.code || '') });
        if(S === s && el('rsp-go')) done(s, plan, j.created_booking);
        if(typeof bookingV2Render === 'function') bookingV2Render();
      });
    });
  }
  function done(s, plan, made){
    var wait = made.status === 'pending_approval' ? '<div style="color:#8A5B00;font-weight:600">รออนุมัติ</div>' : '';
    var cot = +made.cash_on_tour_amount > 0 ? '<div style="color:#0F6E56;font-weight:700">Cash on tour ' + baht(made.cash_on_tour_amount) + ' · เก็บวันเดินทาง</div>' : '';      // §rsCot: the fee the guest pays
    acctModal('<div style="padding:16px 20px;border-bottom:1px solid var(--fd-line);font-size:15px;font-weight:700;color:#185FA5">แยกเป็นสองใบแล้ว</div><div style="padding:16px 20px"><div class="rsp-two">'
      + card('ใบเดิม', plan.stays, '', '<div>' + esc(codeOf(s.bk)) + '</div>') + card('ใบใหม่', { service_date: plan.moves.service_date, pax: plan.moves.pax, pax_total: plan.moves.pax_total, total: made.total }, ' n', '<div>' + esc(made.code || '') + '</div>' + cot + wait)
      + '</div><div class="rsp-hint" style="margin:12px 0 0">ใบใหม่ยังไม่ได้จัดรถและเรือของวันที่ ' + day(plan.moves.service_date) + '</div>'
      + '<div class="rsp-f"><button type="button" id="rsp-close" class="rsp-b">ปิด</button><button type="button" id="rsp-open" class="rsp-b g">เปิดใบใหม่</button></div></div>');
    el('rsp-close').onclick = function(){ acctModalClose(); };
    el('rsp-open').onclick = function(){ acctModalClose(); window.laOpsSplitOpen(made.id); };
  }

  var modal = window.bookingV2RescheduleModal;
  if(typeof modal === 'function' && !modal.__rsPart){
    var w = function(id){
      S = null;
      var ret = modal.apply(this, arguments); if(!on()) return ret;
      if(ret && typeof ret.then === 'function') return ret.then(function(v){ decorate(find(id)); return v; });
      decorate(find(id)); return ret;
    };
    Object.keys(modal).forEach(function(k){ w[k] = modal[k]; });
    w.__rsPart = true; window.bookingV2RescheduleModal = w;
  }

  /* ── the chips on the booking page ── */
  var splits = {}, asking = {};     // server id → { at, rows }
  function chips(rows){
    return (rows || []).map(function(r){
      var other = esc(r.code || r.booking_id);
      return '<button type="button" class="rsp-chip" data-open="' + esc(r.booking_id) + '" onclick="laOpsSplitOpen(this.dataset.open)">'
        + (r.direction === 'to' ? 'เลื่อน ' + (+r.count) + ' คนไป ' + day(r.to_date) + ' · ' + other + ' · เปิดใบใหม่ ›' : 'แยกมาจาก ' + other + ' (' + day(r.from_date) + ') · เปิดใบเดิม ›') + '</button>';
    }).join('');
  }
  function ask(sid){
    if(asking[sid]) return; asking[sid] = true;
    O.get('/v1/bookings/' + encodeURIComponent(sid) + '/splits').then(function(j){
      splits[sid] = { at: Date.now(), rows: (j && j.splits) || [] };
      var h = document.querySelector('[data-rsp="' + sid + '"]'); if(h){ css(); h.innerHTML = chips(splits[sid].rows); }
    }).catch(function(){ splits[sid] = { at: Date.now(), rows: (splits[sid] || {}).rows || [] }; }).then(function(){ delete asking[sid]; });
  }
  window.laOpsSplitOpen = function(sid){
    var bk = find(sid), go = function(b){ if(b && typeof bookingV2OpenDetail === 'function') bookingV2OpenDetail(b.id); };
    if(bk || !O.openBooking) return go(bk);
    return O.openBooking(sid).then(go, function(e){ O.fail('Could not open booking', e); });
  };
  var detail = window.bookingV2RenderBookingDetail;
  if(typeof detail === 'function' && !detail.__rsPart){
    var d = function(){
      var html = detail.apply(this, arguments); if(!on() || typeof html !== 'string') return html;
      var bk = typeof _bkV2 !== 'undefined' && _bkV2 ? find(_bkV2.detailId) : null; if(!bk || !bk.opsId) return html;
      var c = splits[bk.opsId]; if(!c || Date.now() - c.at > 60000) ask(bk.opsId);
      if(c && c.rows.length) css();
      return html.replace('<div class="bkvc2-grid">', function(m){ return '<div data-rsp="' + esc(bk.opsId) + '">' + chips(c && c.rows) + '</div>' + m; });
    };
    Object.keys(detail).forEach(function(k){ d[k] = detail[k]; });
    d.__rsPart = true; window.bookingV2RenderBookingDetail = d;
  }
})();
