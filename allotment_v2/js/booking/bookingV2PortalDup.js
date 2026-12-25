/* §portalDup (2026-12-23) · owner: "อันนี้ทำยังไง User ก็ลง ระบบก็มา" · a booking keyed by staff arrives again from the Agent Portal
   (AS-PKB-2026-120044: staff 16:30, portal copy 16:52, the copy held 4 more seats and only offered Approve).
   bookingV2PortalDup(b)       the live bookings this waiting portal booking repeats (the server's own `duplicates`): same voucher on the
                               same day, whatever the programme (staff may have upgraded it: AS-ADE-2026-120016, r5 -> r4), or same lead
                               name on the same day and programme. One voucher on another day is another trip, not a repeat.
   bookingV2PortalDupOpen(id)  the two bookings side by side, differences marked · "ปิดใบซ้ำ" = POST /reject of the portal copy with the
                               kept booking's code as the reason (seats go back; Restore brings it back) · "ไม่ซ้ำ" goes on to Approve.
   §portalDupFill (2026-12-25) · owner: "มันมีบ้างข้อมูลที่ขาด สามารถเติมได้ไหม" · what the kept booking has blank (room, phone, …) is
   a box on this sheet, filled in from the agent's copy, and saved into the kept booking before the copy is closed. Only blanks are ever
   written; "-", "Pick up time 08.20", a broken e-mail are not taken over. Trip, pax and price are never filled.
   Every Approve on a repeated portal booking opens this sheet first (bookingV2ApprAsk, bookingV2ApproveBooking). */
var _BKPD_GONE = ['cancelled', 'cancelled_weather', 'rejected'];
function bookingV2PortalDup(b){
  if(!b || b.status !== 'pending_approval') return [];
  var ap = b.approval || {}, why = ap.reason || ((typeof bookingV2PendReason === 'function') ? bookingV2PendReason(b) : '');
  if(why !== 'agent_portal') return [];
  var all = (typeof SB_BOOKINGS !== 'undefined' && SB_BOOKINGS) || [];
  var mine = {}; (b.trips || []).forEach(function(t){ if(t && t.date){ mine[t.date] = 1; if(t.routeId) mine[t.date + '|' + t.routeId] = 1; } });
  var vk = function(v){ return String(v == null ? '' : v).trim().toLowerCase().replace(/\s+/g, ' '); }, myV = vk(b.voucherRef);
  var hit = function(date, route, vc){ return !!mine[date + '|' + route] || !!(myV && vk(vc) === myV && mine[date]); };
  var hitBk = function(bk, vc){ return !!bk && (bk.trips || []).some(function(t){ return t && hit(t.date, t.routeId, vc || bk.voucherRef); }); };
  var local = function(id){ return all.find(function(x){ return x && (x.opsId === id || x.id === id); }) || null; };
  var out = [], seen = {};
  var add = function(id, code, bk, same){
    if(!id || seen[id] || !same || id === b.id || id === b.opsId) return;
    if(bk && _BKPD_GONE.indexOf(bk.status) >= 0) return;
    /* two portal copies of one booking: only the later one is offered for closing, never both */
    if(bk && bk.status === 'pending_approval' && !(String(bk.createdAt || '') < String(b.createdAt || ''))) return;
    seen[id] = 1; out.push({ id: id, code: code || (bk && (bk.opsCode || bk.id)) || id });
  };
  var srv = b.srvList && Array.isArray(b.srvList.duplicates) ? b.srvList.duplicates : [];
  srv.forEach(function(x){
    var bk = local(x.booking_id);
    add(x.booking_id, x.code, bk, hit(x.service_date, x.route_id, x.voucher_ref) || hitBk(bk, x.voucher_ref));
  });
  if(!out.length && typeof bookingV2FindDuplicateBookings === 'function'){
    try{ bookingV2FindDuplicateBookings(b, b.id).forEach(function(x){
      add(x.bk.opsId || x.bk.id, x.bk.opsCode || x.bk.id, x.bk, hitBk(x.bk));
    }); }catch(_){}
  }
  return out;
}
/* what each box may take: the value to save, or '' when it is no real value */
var _BKPD_FIELDS = {
  lead_nationality: function(v){ return (typeof insNatCode === 'function') ? insNatCode(v) : v; },
  hotel_name: function(v){ return /pick\s*-?\s*up\s*time|^\d{1,2}[.:]\d{2}/i.test(v) ? '' : v; },
  room_number: function(v){ return v; },
  lead_phone: function(v){ return v.replace(/\D/g, '').length >= 7 ? v : ''; },
  lead_email: function(v){ return /^[^\s@]+@[^\s@]+\.[^\s@.]+$/.test(v) ? v : ''; },
  notes: function(v){ return v.split('\n').filter(function(l){ return /[^\s\-.]/.test(l) && !/^\s*pickup location\s*:/i.test(l); }).join('\n').trim(); }
};
function bookingV2PortalDupVal(f, v){
  v = String(v == null ? '' : v).trim();
  return /^([-–—_.]*|n\/?a|tb[ac]|none)$/i.test(v) ? '' : _BKPD_FIELDS[f](v);
}
function bookingV2PortalDupOpen(id){
  var O = window.laOps, b = ((typeof SB_BOOKINGS !== 'undefined' && SB_BOOKINGS) || []).find(function(x){ return x && x.id === id; });
  var dups = bookingV2PortalDup(b); if(!dups.length) return false;
  var esc = function(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };
  var may = (typeof bookingV2ApprMay === 'function') ? bookingV2ApprMay('portal') : true;
  var D = dups[0], myCode = b.opsCode || b.id;
  if(!document.getElementById('bkpd-css')){ var st = document.createElement('style'); st.id = 'bkpd-css'; st.textContent =
    '#apk-ov.bkpd{position:fixed;inset:0;z-index:9800;background:rgba(0,15,76,.42);display:flex;padding:18px;overflow:auto;font-family:Inter,"Noto Sans Thai",system-ui,sans-serif}'
   +'.bkpd .pd{margin:auto;background:#fff;border-radius:16px;width:760px;max-width:100%;box-shadow:0 24px 60px rgba(0,15,76,.3);color:#000F4C;overflow:hidden}'
   +'.bkpd .pd-h{padding:18px 24px 14px;border-bottom:2px solid #000F4C}.bkpd .pd-h b{display:block;font-size:21px;font-weight:800;line-height:1.3}.bkpd .pd-h span{display:block;font-size:13.5px;color:#475569;margin-top:3px}'
   +'.bkpd table{width:100%;border-collapse:collapse;table-layout:fixed;font-size:13.5px}.bkpd td,.bkpd th{padding:8px 14px;text-align:left;vertical-align:top;border-bottom:1px solid #EEF1F6;overflow-wrap:anywhere}'
   +'.bkpd th:first-child,.bkpd td:first-child{width:116px;padding-left:24px;color:#64748B;font-size:12.5px;font-weight:600}'
   +'.bkpd thead th{padding-top:14px;text-transform:none;letter-spacing:0;font-size:14.5px;font-weight:800}.bkpd thead small{display:block;font-size:12px;font-weight:600;color:#64748B;margin-top:1px}'
   +'.bkpd .k{background:#F0FAF5}.bkpd thead .k{color:#0C6B4A}.bkpd thead .p{color:#B42318}'
   +'.bkpd td b{font-weight:700;color:#0F172A}.bkpd tr.d td b{background:#FFE9B8;border-radius:4px;padding:1px 6px;margin-left:-6px;box-decoration-break:clone;-webkit-box-decoration-break:clone}'
   +'.bkpd td i{font-style:normal;color:#94A3B8}'
   +'.bkpd td input,.bkpd td textarea{box-sizing:border-box;width:100%;margin:-3px 0;padding:6px 9px;border:1.5px dashed #94A3B8;border-radius:8px;background:#fff;font:inherit;font-weight:700;color:#0F172A;resize:vertical}'
   +'.bkpd td input::placeholder{font-weight:500;color:#94A3B8}.bkpd td .on{border:1.5px solid #12805C;color:#0C6B4A}.bkpd td .bad{border:1.5px solid #B42318;color:#B42318}'
   +'.bkpd .pd-n.g{color:#0C6B4A}'
   +'.bkpd .pd-n{margin:14px 24px 0;font-size:13px;line-height:1.5;color:#7A4A00}.bkpd .pd-n.r{color:#B42318;font-weight:700}'
   +'.bkpd .pd-w{padding:28px 24px;color:#64748B;font-size:14px}'
   +'.bkpd .pd-x{display:flex;align-items:center;gap:8px;padding:16px 24px 20px}.bkpd .pd-x small{flex:1;font-size:12px;line-height:1.45;color:#64748B}'
   +'.bkpd button{border-radius:10px;padding:10px 16px;font:inherit;font-size:13.5px;font-weight:800;cursor:pointer;border:1px solid #CBD5E1;background:#fff;color:#000F4C;white-space:nowrap}'
   +'.bkpd button.go{background:#B42318;border-color:#B42318;color:#fff}.bkpd button[disabled]{opacity:.45;cursor:not-allowed}'
   +'@media(max-width:640px){#apk-ov.bkpd{padding:8px}.bkpd td,.bkpd th{padding:7px 8px}.bkpd th:first-child,.bkpd td:first-child{width:78px;padding-left:12px}.bkpd .pd-x{flex-wrap:wrap}.bkpd .pd-x small{flex:1 1 100%}.bkpd .pd-x button{flex:1}}';
    document.head.appendChild(st); }
  var old = document.getElementById('apk-ov'); if(old) old.remove();
  var ov = document.createElement('div'); ov.id = 'apk-ov'; ov.className = 'bkpd';
  ov.innerHTML = '<div class="pd" role="dialog" aria-modal="true"><div class="pd-h"><b>ใบนี้ซ้ำกับใบที่มีอยู่แล้ว</b><span>' + esc(b.leadPax || '—') + ' · Voucher ' + esc(b.voucherRef || '—') + '</span></div>'
    + '<div id="bkpd-b"><div class="pd-w">กำลังโหลดทั้งสองใบ…</div></div>'
    + '<div class="pd-x"><small>' + (may ? 'ปิดแล้วที่นั่งของใบซ้ำจะคืนเข้าทริป · กู้ใบคืนได้ด้วย Restore' : '&#128274; บัญชีนี้ไม่มีสิทธิ์อนุมัติหรือปิดใบจาก Agent') + '</small>'
    + '<button type="button" id="bkpd-c">ยังไม่ทำ</button><button type="button" id="bkpd-a"' + (may ? '' : ' disabled') + '>ไม่ซ้ำ · อนุมัติ</button>'
    + '<button type="button" class="go" id="bkpd-go" disabled>ปิดใบซ้ำ</button></div></div>';
  var close = function(){ document.removeEventListener('keydown', key, true); ov.remove(); };
  var key = function(e){ if(e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); close(); } };
  document.addEventListener('keydown', key, true);
  ov.addEventListener('mousedown', function(e){ if(e.target === ov) close(); });
  document.body.appendChild(ov);
  var $ = function(i){ return document.getElementById(i); };
  $('bkpd-c').onclick = close;
  $('bkpd-a').onclick = function(){ close(); bookingV2ApprAsk(id, 'approve', true); };

  var rName = function(r){ var x = (typeof getRoute === 'function') ? getRoute(r) : null; return (x && x.name) || r || '—'; };
  var when = function(iso){ var t = new Date(iso || ''); return isNaN(t) ? '—' : t.toLocaleString('en-GB', { timeZone: 'Asia/Bangkok', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); };
  var trip = function(r){ return (r.trips || [])[0] || {}; };
  var pax = function(r){ var s = { AD: 0, CHD: 0, INF: 0, FOC: 0 }, p = trip(r).pax || {};
    Object.keys(p).forEach(function(k){ s[/^foc/.test(k) ? 'FOC' : /^ch/.test(k) ? 'CHD' : /^inf/.test(k) ? 'INF' : 'AD'] += (+p[k] || 0); });
    return Object.keys(s).filter(function(k){ return s[k]; }).map(function(k){ return s[k] + ' ' + k; }).join(' · ') || '—'; };
  var nat = function(r){ var v = r.lead_nationality || ''; try{ return (typeof insNatCode === 'function' && insNatCode(v)) || v; }catch(_){ return v; } };
  var ready = function(r){ var o = trip(r).operations || {}, a = [];
    if((o.van_parts || []).some(function(v){ return v && v.group; })) a.push('จัดรถแล้ว'); if(o.boat_id || (o.boat_splits || []).length) a.push('จัดเรือแล้ว');
    if(r.reconfirm && r.reconfirm.status === 'done') a.push('Re-confirm แล้ว'); return a.join(' · ') || 'ยังไม่จัด'; };
  var tight = function(v){ return String(v == null ? '' : v).toLowerCase().replace(/[^a-z0-9฀-๿]/g, ''); };
  var get = function(x){ return (O && O.enabled && O.enabled()) ? O.get('/v1/bookings/' + encodeURIComponent(x)) : Promise.reject(new Error('offline')); };
  var gone = function(k){ return !k || _BKPD_GONE.indexOf(k.status) >= 0; };
  var says = function(cls, t){ return '<div class="pd-n ' + cls + '">' + t + '</div>'; };

  Promise.all([get(D.id), get(b.opsId || b.id)]).then(function(R){
    if(!ov.isConnected) return;
    var k = R[0], p = R[1];
    if(gone(k)){ $('bkpd-b').innerHTML = says('r', 'ใบ ' + esc(D.code) + ' ถูกยกเลิกไปแล้ว ใบนี้จึงไม่ซ้ำ'); return; }
    var edit = may && (typeof laCanEditArea !== 'function' || laCanEditArea('operations') || laCanEditArea('sales'));
    var paxDiff = pax(k) !== pax(p), nd = 0;
    var line = function(label, a, c, cmp){ var d = cmp && c !== '—' && c !== '' && tight(a) !== tight(c); if(d) nd++;
      return '<tr' + (d ? ' class="d"' : '') + '><td>' + label + '</td><td class="k"><b>' + esc(a || '—') + '</b></td><td><b>' + esc(c || '—') + '</b></td></tr>'; };
    /* a detail: blank in the kept booking = a box, already holding the agent's value when that is a real one */
    var det = function(label, f){
      var a = String(k[f] == null ? '' : k[f]).trim(), c = String(p[f] == null ? '' : p[f]).trim(), v = bookingV2PortalDupVal(f, c);
      if(f === 'lead_nationality'){ a = nat(k); c = nat(p); }
      if(!edit || bookingV2PortalDupVal(f, a)) return line(label, a, v ? c : '', true).replace('<td><b>—</b></td>', '<td>' + (c ? '<i>' + esc(c) + '</i>' : '<b>—</b>') + '</td>');
      var at = ' data-f="' + f + '" aria-label="' + label + '" placeholder="ยังไม่มี พิมพ์เติมได้"';
      return '<tr><td>' + label + '</td><td class="k">' + (f === 'notes' ? '<textarea rows="2"' + at + '>' + esc(v) + '</textarea>' : '<input' + at + ' value="' + esc(v) + '">')
        + '</td><td>' + (v ? '<b>' + esc(c) + '</b>' : c ? '<i>' + esc(c) + '</i>' : '<b>—</b>') + '</td></tr>'; };
    var tt = function(r){ var t = trip(r); return rName(t.route_id) + ' · ' + when(t.service_date + 'T12:00:00+07:00').split(',')[0]; };
    var body = line('ทริป', tt(k), tt(p), true) + line('จำนวน', pax(k), pax(p), true) + det('สัญชาติ', 'lead_nationality')
      + det('โรงแรม', 'hotel_name') + det('ห้อง', 'room_number') + det('เบอร์โทร', 'lead_phone') + det('อีเมล', 'lead_email')
      + (bookingV2PortalDupVal('notes', p.notes) ? det('หมายเหตุ', 'notes') : '')
      + line('ยอดเงิน', '฿' + (+k.total || 0).toLocaleString(), '฿' + (+p.total || 0).toLocaleString(), +p.total > 0)
      + line('งานที่ทำแล้ว', ready(k), ready(p));
    $('bkpd-b').innerHTML = '<table><thead><tr><th></th><th class="k">ใบที่เก็บไว้<small>' + esc(k.code) + ' · ลง ' + esc(when(k.created_at)) + '</small></th>'
      + '<th class="p">ใบซ้ำจาก Agent<small>' + esc(p.code) + ' · เข้ามา ' + esc(when(p.created_at)) + '</small></th></tr></thead><tbody>' + body + '</tbody></table>'
      + (paxDiff ? says('r', 'จำนวนคนไม่ตรงกัน เช็คกับ Agent ก่อนปิด') : nd ? says('', 'ช่องสีเหลืองคือข้อมูลที่ไม่ตรงกัน ถ้าใบจาก Agent ถูกกว่า ให้แก้ในใบที่เก็บไว้') : '')
      + '<div id="bkpd-f"></div>';
    ov.querySelectorAll('[data-f]').forEach(function(x){ x.oninput = look; });
    look();
  }, function(e){ if(ov.isConnected) $('bkpd-b').innerHTML = says('r', 'โหลดใบไม่ได้ ลองเปิดใหม่อีกครั้ง') + says('', esc(e && e.message)); });

  /* what the boxes hold now: the button and the line under the table say what will be saved */
  var boxes = function(){ var o = { send: {}, names: [], bad: [] };
    ov.querySelectorAll('[data-f]').forEach(function(x){ var f = x.dataset.f, raw = x.value.trim(), v = bookingV2PortalDupVal(f, raw), n = x.getAttribute('aria-label');
      x.className = !raw ? '' : v ? 'on' : 'bad';
      if(v){ o.send[f] = v; o.names.push(n); } else if(raw) o.bad.push(n); });
    return o; };
  var look = function(){ var o = boxes(), g = $('bkpd-go');
    g.textContent = o.names.length ? 'เติมแล้วปิดใบซ้ำ' : 'ปิดใบซ้ำ'; g.disabled = !may || !!o.bad.length;
    $('bkpd-f').innerHTML = (o.bad.length ? says('r', esc(o.bad.join(', ')) + ' ไม่ถูกรูปแบบ แก้หรือลบออกก่อน') : '')
      + (o.names.length ? says('g', 'จะเติม ' + esc(o.names.join(', ')) + ' ลงใบ ' + esc(D.code) + ' · ไม่ต้องการช่องไหน ลบออกได้') : ''); };

  $('bkpd-go').onclick = function(){
    var btn = this, want = boxes(), filled = []; if(want.bad.length) return;
    btn.disabled = true;
    /* the kept booking is read once more: a copy is never closed when the other one is already gone */
    get(D.id).then(function(k){
      if(!ov.isConnected) return;
      if(gone(k)){ $('bkpd-b').innerHTML = says('r', 'ใบ ' + esc(D.code) + ' เพิ่งถูกยกเลิก จึงยังไม่ปิดใบนี้'); return; }
      /* only what is still blank is written; a refused save closes nothing */
      var send = {}; Object.keys(want.send).forEach(function(f, i){ if(!bookingV2PortalDupVal(f, k[f])){ send[f] = want.send[f]; filled.push(want.names[i]); } });
      if(!filled.length) return k;
      btn.textContent = 'กำลังเติม…'; ov.querySelectorAll('[data-f],#bkpd-a').forEach(function(x){ x.disabled = true; });
      var kept = ((typeof SB_BOOKINGS !== 'undefined' && SB_BOOKINGS) || []).find(function(x){ return x && (x.opsId === k.id || x.id === k.id); });
      return O.queue(function(){ return O.bookingWrite('PATCH', '/v1/bookings/' + encodeURIComponent(k.id), { id: kept ? kept.id : k.id, opsId: k.id, opsVersion: k.version }, send); })
        .then(function(j){ if(j && j.id) O.bookings.upsert(j); return k; });
    }).then(function(k){
      if(!k) return;
      close();
      bookingV2RejectBooking(id, { ok: true, note: 'Duplicate of ' + k.code });
      if(typeof bookingV2ApprToast === 'function') bookingV2ApprToast({ ok: true, title: 'ปิดใบซ้ำแล้ว', code: myCode, sub: 'เก็บใบ ' + k.code + ' ไว้' + (filled.length ? ' · เติม ' + filled.join(', ') + ' แล้ว' : '') });
    }).catch(function(e){ ov.querySelectorAll('[data-f],#bkpd-a').forEach(function(x){ x.disabled = false; }); if(ov.isConnected && $('bkpd-f')) look(); if(O && O.fail) O.fail('Duplicate not closed', e); });
  };
  return true;
}
