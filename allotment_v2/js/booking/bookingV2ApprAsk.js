// ── Approve / Reject sheet of the Pending approval tab · §apprAsk (2026-12-12) ──
//   owner (screenshot of the browser's own "ops.loveandaman.com says · Approve 27 FOC pax…" box): "ปรับ UI ให้เข้า และดูว่าทำไม Approve มันถึงช้า"
//   - the app's own sheet in the deck look instead of the browser's confirm / prompt: what is being decided, for whom, which trip, why
//   - one click decides: no approver-name prompt (the server records the login), reason typed in the sheet
//   - the sheet opens at once; the seat check of an over-capacity booking is read into it while it is open
//   - on confirm the sheet closes and the row leaves the list before the server answers (a refusal puts it back, 40-ops-bookings tx)
//   The legacy functions keep their browser dialogs when called without {ok:true} (booking detail page, UI tests).
function bookingV2ApprAsk(id, kind, notDup, saved){   // saved: §portalSaveAppr · opened right after an edit of an agent's own booking was saved
  if(kind==='approve' && !notDup && typeof bookingV2PortalDupOpen==='function' && bookingV2PortalDupOpen(id)) return;   // §portalDup · a repeated portal booking is compared first
  var b=(typeof SB_BOOKINGS!=='undefined'?SB_BOOKINGS:[]).find(function(x){ return x && x.id===id; }); if(!b) return;
  var esc=function(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };
  var type=(typeof bookingV2ApprType==='function')?bookingV2ApprType(b):'cap', foc=type==='foc', rej=kind==='reject';
  var TN={portal:'Agent online', cap:'Over capacity', disc:'Discount', foc:'FOC', other:'Hold'}[type]||'Approval';
  var code=(String(b.id).indexOf('booking_')===0 && b.opsCode)?b.opsCode:b.id;
  var trips=(b.trips||[]).filter(function(t){ return t&&t.date; });
  var rName=function(rid){ var r=(typeof ROUTES!=='undefined'?ROUTES:[]).find(function(x){ return x.id===rid; }); return r?r.name:(rid||'—'); };
  var MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'], DOW=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  var dTxt=function(iso){ var m=String(iso||'').match(/^(\d{4})-(\d{2})-(\d{2})/); if(!m) return '—'; var d=new Date(+m[1],+m[2]-1,+m[3]); return DOW[d.getDay()]+' '+(+m[3])+' '+MON[+m[2]-1]+' '+m[1]; };
  var left=function(iso){ var m=String(iso||'').match(/^(\d{4})-(\d{2})-(\d{2})/); if(!m) return ''; var t=new Date(); var n=Math.round((new Date(+m[1],+m[2]-1,+m[3])-new Date(t.getFullYear(),t.getMonth(),t.getDate()))/86400000);
    return n<0?'<i class="a">travelled '+(-n)+' day'+(n===-1?'':'s')+' ago</i>':n===0?'<i class="r">travels today</i>':n===1?'<i class="r">tomorrow</i>':n<=3?'<i class="r">'+n+' days left</i>':n<=7?'<i class="a">'+n+' days left</i>':'<i>'+n+' days left</i>'; };
  var pax=0; trips.slice(0,1).forEach(function(t){ Object.keys(t.pax||{}).forEach(function(k){ pax+=(+t.pax[k]||0); }); });
  var ag=(typeof SB_AGENTS!=='undefined'?SB_AGENTS:[]).find(function(a){ return a.id===b.agentId; });
  var ap=b.approval||{}, fa=b.focApproval||{};
  var focReason=String(fa.reason||b.focReason||'').trim(), needReason=foc && !rej && !focReason;
  // §apprAsk2 (owner 22:05: "ตัวหลักคือ เหตุผล หรือใบนี้ทำอะไร ต้องเห็นชัด") · what this booking asks for and why is the biggest thing in the sheet
  var FT={pr:'Influencer / Blogger / PR', insp:'Inspection', staff:'Staff / Welfare', fam:'FAM trip', guide:'Guide', tl:'Tour leader'};
  var focType=String(fa.type||b.focType||'').trim(), focTypeName=((typeof focTypeLabel==='function'&&focTypeLabel(focType))||FT[focType.toLowerCase()]||focType);
  var tot=+b.total||0, dsc=+ap.discount||0;
  var what = foc ? ((+fa.count||0)+' FOC pax &middot; free of charge')
    : type==='disc' ? ('Discount &#3647;'+dsc.toLocaleString()+((tot+dsc)>0?' &middot; '+Math.round(dsc*100/(tot+dsc))+'%':''))
    : type==='portal' ? 'Agent booked this online'
    : ((+ap.totOver||0)>0?'+'+(+ap.totOver)+' seats over the company quota':'Over the company quota');
  var why = foc ? (focReason ? esc(focReason)+(focTypeName && focReason.toLowerCase().indexOf(focTypeName.toLowerCase())<0?' <small>&middot; '+esc(focTypeName)+'</small>':'') : '<span class="miss">No reason entered'+(rej?'':' &middot; type one below')+'</span>')
    : type==='disc' ? ('&#3647;'+(tot+dsc).toLocaleString()+' &rarr; <b>&#3647;'+tot.toLocaleString()+'</b>'+(ap.saleName?' <small>&middot; sales '+esc(ap.saleName)+'</small>':''))
    : type==='portal' ? (saved ? 'บันทึกการแก้ไขแล้ว &middot; ใบนี้ยังไม่ Confirmed จนกว่าจะกด Approve' : 'Not checked by staff yet &middot; approving confirms the booking')
    : ((ap.over||[]).map(function(o){ return esc(o.name||'')+' '+esc(o.date||'')+' &middot; asks '+(+o.need||0)+(o.licFree!=null?' &middot; real seats left '+(+o.licFree):''); }).join('<br>')||'Approving sells past the allotment');
  var hero='<div class="apk-hero '+type+'"><small>'+(rej?'You are rejecting':'You are approving')+'</small><b>'+what+'</b><p>'+(foc?'<em>Reason</em>':'')+why+'</p></div>';
  var row=function(l,v){ return '<div class="apk-r"><span>'+l+'</span><div>'+v+'</div></div>'; };
  var tripsHTML=trips.map(function(t){ return '<div class="apk-t"><b>'+esc(rName(t.routeId))+'</b><em>'+dTxt(t.date)+'</em>'+left(t.date)+'</div>'; }).join('')||'—';
  var old=document.getElementById('apk-ov'); if(old) old.remove();
  if(!document.getElementById('apk-css')){ var st=document.createElement('style'); st.id='apk-css'; st.textContent=
    '#apk-ov{position:fixed;inset:0;z-index:9800;background:rgba(0,15,76,.38);display:flex;align-items:center;justify-content:center;padding:18px;font-family:Inter,system-ui,sans-serif}'
   +'#apk-ov .apk{background:#fff;border-radius:16px;width:520px;max-width:100%;max-height:calc(100vh - 36px);overflow:auto;box-shadow:0 24px 60px rgba(0,15,76,.28);color:#000F4C}'
   +'#apk-ov .apk-h{padding:18px 22px 12px;border-bottom:2px solid #000F4C}'
   +'#apk-ov .apk-h small{display:block;font-size:10.5px;font-weight:800;letter-spacing:.16em;color:#64748B;text-transform:uppercase}'
   +'#apk-ov .apk-h small u{text-decoration:none;color:#00A9CC}#apk-ov .apk-h small u.no{color:#B42318}'
   +'#apk-ov .apk-h b{display:block;font-size:21px;font-weight:800;margin-top:3px;letter-spacing:.01em}'
   +'#apk-ov .apk-h span{display:block;font-size:13px;color:#334155;margin-top:2px}'
   +'#apk-ov .apk-b{padding:6px 22px 4px}'
   +'#apk-ov .apk-hero{margin:16px 22px 6px;padding:4px 0 4px 16px;border-left:5px solid #00BCDF}#apk-ov .apk-hero.foc{border-color:#3B3FB6}#apk-ov .apk-hero.cap,#apk-ov .apk-hero.other{border-color:#B42318}#apk-ov .apk-hero.disc{border-color:#C2660A}'
   +'#apk-ov .apk-hero small{display:block;font-size:10.5px;font-weight:800;letter-spacing:.14em;color:#64748B;text-transform:uppercase}'
   +'#apk-ov .apk-hero>b{display:block;font-size:24px;line-height:1.2;font-weight:800;margin-top:4px;color:#00809B}#apk-ov .apk-hero.foc>b{color:#3B3FB6}#apk-ov .apk-hero.cap>b,#apk-ov .apk-hero.other>b{color:#B42318}#apk-ov .apk-hero.disc>b{color:#A15C00}'
   +'#apk-ov .apk-hero p{margin:7px 0 0;font-size:17px;line-height:1.35;font-weight:700;color:#0F172A}#apk-ov .apk-hero p em{display:block;font-style:normal;font-size:10.5px;font-weight:800;letter-spacing:.14em;color:#64748B;text-transform:uppercase;margin-bottom:1px}'
   +'#apk-ov .apk-hero p small{font-size:12.5px;font-weight:600;color:#64748B;letter-spacing:0;text-transform:none;display:inline}#apk-ov .apk-hero p .miss{color:#B42318}#apk-ov .apk-hero p b{color:#0C8A5B}'
   +'#apk-ov .apk-r{display:flex;gap:14px;padding:9px 0;border-bottom:1px solid #EEF1F6;font-size:13px}'
   +'#apk-ov .apk-r>span{flex:none;width:104px;font-size:10.5px;font-weight:800;letter-spacing:.1em;color:#64748B;text-transform:uppercase;padding-top:2px}'
   +'#apk-ov .apk-r>div{flex:1;min-width:0;color:#0F172A}#apk-ov .apk-r>div b{color:#000F4C}'
   +'#apk-ov .apk-t{margin-bottom:3px}#apk-ov .apk-t b{font-size:14px}#apk-ov .apk-t em{font-style:normal;font-weight:700;margin-left:8px}'
   +'#apk-ov .apk-t i{white-space:nowrap;display:inline-block;font-style:normal;font-size:11px;font-weight:800;border-radius:99px;padding:1px 8px;margin-left:8px;background:#EEF1F6;color:#475569}#apk-ov .apk-t i.r{background:#FDECEA;color:#B42318}#apk-ov .apk-t i.a{background:#FFF3DC;color:#A15C00}'
   +'#apk-ov .apk-ag{display:inline-block;border-radius:6px;padding:2px 9px;font-weight:800;font-size:12px}'
   +'#apk-ov .apk-w{color:#00809B}#apk-ov .apk-w.foc b{color:#3B3FB6}#apk-ov .apk-w.cap b{color:#B42318}#apk-ov .apk-w.disc b{color:#A15C00}#apk-ov .apk-w.portal b{color:#00809B}'
   +'#apk-ov .apk-s div{font-size:12.5px;margin-bottom:3px}#apk-ov .apk-s .bad{color:#B42318;font-weight:700}#apk-ov .apk-s .warn{color:#A15C00;font-weight:700}#apk-ov .apk-s .good{color:#0C8A5B;font-weight:700}#apk-ov .apk-s small{color:#64748B}'
   +'#apk-ov .apk-f{padding:10px 0 4px}#apk-ov .apk-f label{display:block;font-size:10.5px;font-weight:800;letter-spacing:.1em;color:#64748B;text-transform:uppercase;margin-bottom:5px}'
   +'#apk-ov .apk-f textarea{width:100%;box-sizing:border-box;border:1px solid #CBD5E1;border-radius:10px;padding:9px 11px;font:inherit;font-size:13px;color:#0F172A;min-height:62px;resize:vertical;background:#fff}'
   +'#apk-ov .apk-f textarea:focus{outline:none;border-color:#00BCDF;box-shadow:0 0 0 3px rgba(0,188,223,.18)}#apk-ov .apk-f textarea.miss{border-color:#B42318}'
   +'#apk-ov .apk-x{display:flex;justify-content:flex-end;gap:8px;padding:12px 22px 18px}'
   +'#apk-ov .apk-x button{border-radius:10px;padding:9px 18px;font:inherit;font-size:13px;font-weight:800;cursor:pointer;border:1px solid #CBD5E1;background:#fff;color:#000F4C}'
   +'#apk-ov .apk-x button.ok{background:#0C6B4A;border-color:#0C6B4A;color:#fff;min-width:150px}#apk-ov .apk-x button.no{background:#B42318;border-color:#B42318;color:#fff;min-width:150px}'
   +'#apk-ov .apk-x button[disabled]{opacity:.45;cursor:not-allowed}'
   +'#apk-ov .apk-x small{flex:1;align-self:center;font-size:11px;color:#64748B}';
    document.head.appendChild(st); }
  var agHTML=ag ? (function(){ var c=(typeof bookingV2AgentColor==='function'&&bookingV2AgentColor(ag.id))||ag.color||'#E2E8F0', ink=(typeof bookingV2ContrastInk==='function')?bookingV2ContrastInk(c):'#0F172A';
    return '<span class="apk-ag" style="background:'+esc(c)+';color:'+esc(ink)+'">'+esc(ag.name||ag.id)+'</span>'+(b.voucherRef?' <small style="color:#64748B">'+esc(b.voucherRef)+'</small>':''); })() : esc(b.agentId||'—');
  var seats=(!foc && !rej) ? row('Seats','<div class="apk-s" id="apk-seats"></div>') : '';
  var fill = (!rej && type==='portal' && typeof bookingV2PortalFill==='function') ? bookingV2PortalFill(b) : null;   // §portalFill · area, price and time the agent did not send
  var field = rej ? '<div class="apk-f"><label>Reason for rejecting (optional)</label><textarea id="apk-note" placeholder="Shown in the booking history"></textarea></div>'
    : needReason ? '<div class="apk-f"><label>FOC reason (required)</label><textarea id="apk-note" placeholder="Why are these passengers free of charge?"></textarea></div>' : '';
  var ov=document.createElement('div'); ov.id='apk-ov';
  ov.innerHTML='<div class="apk" role="dialog" aria-modal="true">'
    +'<div class="apk-h"><small><u class="'+(rej?'no':'')+'">'+(rej?'Reject':'Approve')+'</u> &middot; '+TN+'</small><b>'+esc(code)+'</b><span>'+esc(b.leadPax||'—')+(b.leadPhone?' &middot; '+esc(b.leadPhone):'')+'</span></div>'
    +hero
    +'<div class="apk-b">'
      +row('Programme',tripsHTML)
      +row('Agent',agHTML)
      +(fill?row('Hotel','<b>'+esc(b.hotelName||'—')+'</b>'+(b.roomNumber?' &middot; room '+esc(b.roomNumber):'')):'')
      +row(fill?'Pax':'Pax &middot; amount','<b>'+pax+' pax</b>'+(fill?'':' &middot; &#3647;'+(+b.total||0).toLocaleString())+(ap.requestedBy||fa.requestedBy?' <small style="color:#64748B">&middot; asked by '+esc(ap.requestedBy||fa.requestedBy)+'</small>':''))
      +(fill?fill.html:'')+seats+field
    +'</div>'
    +'<div class="apk-x"><small>'+(rej?'The booking becomes Rejected.':'The booking becomes Confirmed.')+'</small><button type="button" id="apk-c">'+(saved?'ไว้ทีหลัง':'Cancel')+'</button><button type="button" id="apk-go" class="'+(rej?'no':'ok')+'">'+(rej?'Reject':'&#10003; Approve')+'</button></div>'
  +'</div>';
  var close=function(){ document.removeEventListener('keydown',key,true); ov.remove(); };
  var filled=false;
  var go=function(){
    var ta=document.getElementById('apk-note'), note=ta?String(ta.value||'').trim():'';
    if(needReason && !note){ ta.classList.add('miss'); ta.focus(); return; }
    if(fill && !filled){   // §portalFill · the sheet stays open until the area and price are saved, then approves
      var bt=document.getElementById('apk-go'); if(bt.disabled) return;
      bt.disabled=true; bt.textContent='Saving…';
      fill.save().then(function(){ filled=true; if(ov.isConnected) go(); }, function(e){
        if(ov.isConnected){ bt.disabled=false; bt.innerHTML='&#10003; Approve'; }
        if(window.laOps && window.laOps.fail) window.laOps.fail('Not approved: area and price were not saved', e); });
      return;
    }
    close();
    var fn = foc ? (rej?'bookingV2FocReject':'bookingV2FocApprove') : (rej?'bookingV2RejectBooking':'bookingV2ApproveBooking');
    if(typeof window[fn]!=='function') return;
    window[fn](id, rej ? {ok:true, note:note} : {ok:true, reason:note});
    var t0=trips[0]||{}, dm=String(t0.date||'').match(/^(\d{4})-(\d{2})-(\d{2})/);
    bookingV2ApprToast({ok:!rej, title:(foc?'FOC ':TN+' ')+(rej?'rejected':'approved'), code:code, goId:rej?'':b.id,
      sub:[foc?(+fa.count||0)+' FOC pax':pax+' pax', t0.routeId?rName(t0.routeId):'', dm?(+dm[3])+' '+MON[+dm[2]-1]:''].filter(Boolean).join(' \u00b7 ')});
  };
  var key=function(e){
    if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); close(); }
    else if(e.key==='Enter' && !(e.target && e.target.tagName==='TEXTAREA' && !(e.metaKey||e.ctrlKey))){ e.preventDefault(); e.stopPropagation(); go(); }
  };
  ov.addEventListener('mousedown',function(e){ if(e.target===ov) close(); });
  document.body.appendChild(ov);
  document.getElementById('apk-c').onclick=close; document.getElementById('apk-go').onclick=go;
  document.addEventListener('keydown',key,true);
  if(fill) fill.mount(ov, function(ok){ document.getElementById('apk-go').disabled=!ok; });
  var ta0=document.getElementById('apk-note'); if(ta0 && (needReason||rej)) ta0.focus(); else document.getElementById('apk-go').focus();
  // seats after approval: the browser's own figures at once, the server's when they arrive (sheet still open on this booking)
  var seatsDraw=function(imp, src){
    var el=document.getElementById('apk-seats'); if(!el) return;
    el.innerHTML=(imp&&imp.length) ? imp.map(function(o){
      return o.overLic>0 ? '<div class="bad">&#9888; '+esc(o.name)+' '+esc(o.date)+' &middot; needs '+o.need+' &middot; '+o.overLic+' past the boats\' registered seats <small>(no real seat: add a boat before the trip)</small></div>'
        : o.overCap>0 ? '<div class="warn">&#9888; '+esc(o.name)+' '+esc(o.date)+' &middot; needs '+o.need+' &middot; '+o.overCap+' over the company quota <small>(still within registered seats)</small></div>'
        : '<div class="good">&#10003; '+esc(o.name)+' '+esc(o.date)+' &middot; needs '+o.need+' &middot; '+(o.sellable-o.need)+' left after</div>'; }).join('') : '<small>'+(src==='wait'?'Checking seats…':'No seat figures for this booking')+'</small>';
  };
  if(!foc && !rej){
    var local=[]; try{ local=(typeof bookingV2ApprovalImpact==='function')?bookingV2ApprovalImpact(b):[]; }catch(_){}
    if(!local.length && ap.over && ap.over.length){ var el0=null; setTimeout(function(){ el0=document.getElementById('apk-seats'); if(el0 && !el0.querySelector('div')) el0.innerHTML=ap.over.map(function(o){ return '<div class="warn">&#9888; '+esc(o.name||'')+' '+esc(o.date||'')+' &middot; asks '+(+o.need||0)+' &middot; '+(+o.overBy||0)+' over the company quota'+(o.licFree!=null?' <small>(real seats left '+(+o.licFree)+')</small>':'')+'</div>'; }).join(''); },0); }
    var O=window.laOps, live=!!(O && O.enabled && O.enabled() && b.opsId && O.get);
    seatsDraw(local, live && !local.length ? 'wait' : '');
    if(live) O.get('/v1/bookings/'+encodeURIComponent(b.opsId)+'/approval-impact').then(function(r){
      if(!document.getElementById('apk-ov') || !ov.isConnected) return;
      seatsDraw(((r&&r.impact)||[]).map(function(x){ return {name:x.route_name||x.route_id, date:x.service_date, need:x.need, sellable:x.sellable, overCap:x.over_cap, overLic:x.over_licence}; }), '');
    }, function(){});
  }
}

/* §apprToast (2026-12-12) · owner (screenshot of the green "FOC approved" card lying over the next rows' Approve / Reject buttons): "ปรับตัว Popup นี้หน่อย"
   One slim line at the bottom centre in the deck look, never over the action column, clicks pass through it, a newer one replaces the older.
   §apprGo (2026-12-23) · owner: "ตอนกด Approve เสร็จ น่าจะต้องมีแบบ ไปหน้าวันที่บุคกิ้งนั้นลงด้วย ซึ่ง User สามารถไป ไม่ไปหน้านั้นได้"
   o.goId = the booking just approved → the notice also carries "Go to <travel date>" (one per travel date, up to 3) and "Stay here".
   Nothing moves unless the person presses Go: the bar stays 10 s (longer while the pointer is on it), then leaves on its own.
   It also leaves when the server refuses the approval (the booking is waiting again) or a booking form is opened. */
function bookingV2ApprToast(o){
  o=o||{};
  var esc=function(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };
  if(!document.getElementById('apt-css')){ var st=document.createElement('style'); st.id='apt-css'; st.textContent=
    '@keyframes aptIn{from{opacity:0;transform:translate(-50%,10px)}to{opacity:1;transform:translate(-50%,0)}}@keyframes aptIn2{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}'
   +'#la-savetoast-mid>#apt{position:static;transform:none;animation-name:aptIn2;flex-shrink:0;max-width:min(720px,100%)}'
   +'#apt{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:100002;pointer-events:none;display:flex;box-sizing:border-box;align-items:center;gap:12px;max-width:min(720px,calc(100vw - 32px));'
     +'background:#fff;border:1px solid #DCE3EC;border-bottom:3px solid #0C8A5B;border-radius:12px;box-shadow:0 12px 32px rgba(0,15,76,.16);padding:10px 18px 9px 12px;font-family:Inter,system-ui,sans-serif;color:#000F4C;animation:aptIn .22s ease-out;transition:opacity .3s}'
   +'#apt.no{border-bottom-color:#B42318}'
   +'#apt i{flex:none;width:24px;height:24px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:13px;font-weight:800;color:#0C8A5B;border:1.5px solid #0C8A5B}#apt.no i{color:#B42318;border-color:#B42318}'
   +'#apt small{font-size:10.5px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:#0C8A5B;white-space:nowrap}#apt.no small{color:#B42318}'
   +'#apt b{font-size:14px;font-weight:800;letter-spacing:.01em;white-space:nowrap}'
   +'#apt span{font-size:12.5px;color:#475569;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}'
   +'#la-savetoast-mid>#apt.go,#apt.go{max-width:min(980px,calc(100vw - 28px));padding:10px 12px 9px 12px}'
   +'#apt .apt-x{flex:none;display:flex;gap:8px;margin-left:6px;pointer-events:auto}'
   +'#apt .apt-x button{border-radius:9px;padding:8px 14px;font:inherit;font-size:12.5px;font-weight:800;line-height:1.2;cursor:pointer;white-space:nowrap;border:1px solid #CBD5E1;background:#fff;color:#475569}'
   +'#apt .apt-x button.g{background:#000F4C;border-color:#000F4C;color:#fff}#apt .apt-x button.g:hover{background:#0B2279}#apt .apt-x button:focus-visible{outline:3px solid rgba(0,188,223,.45);outline-offset:1px}'
   /* a must-acknowledge popup lies over the page: going to a date behind it would show nothing */
   +'body:has(#agol-ov) #apt .apt-x,body:has(#tdun-ov) #apt .apt-x{display:none}'
   +'@media(max-width:760px){#apt.go{flex-wrap:wrap;row-gap:6px}#apt.go .apt-x{width:100%;margin-left:0}#apt.go .apt-x button{flex:1}}';
    document.head.appendChild(st); }
  var old=document.getElementById('apt'); if(old) old.remove();
  var bk=function(){ return o.goId ? (typeof SB_BOOKINGS!=='undefined'?SB_BOOKINGS:[]).find(function(x){ return x && x.id===o.goId; }) : null; };
  var b=bk(), days=[], waiting=function(x){ return /^pending/.test(String(x&&x.status||'')); };
  if(b && !waiting(b)) (b.trips||[]).forEach(function(t){ if(t && /^\d{4}-\d{2}-\d{2}/.test(String(t.date||'')) && !days.some(function(d){ return d.date===t.date; })) days.push({date:t.date, rid:t.routeId||''}); });
  days.sort(function(x,y){ return x.date<y.date?-1:1; }); days=days.slice(0,3);
  var dTxt=function(iso){ var d=new Date(+iso.slice(0,4), +iso.slice(5,7)-1, +iso.slice(8,10));
    return (days.length>1?'':['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][d.getDay()]+' ')+d.getDate()+' '+['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][d.getMonth()]; };
  var el=document.createElement('div'); el.id='apt'; el.className=(o.ok===false?'no':'')+(days.length?' go':''); el.setAttribute('role','status');
  el.innerHTML='<i>'+(o.ok===false?'&#10005;':'&#10003;')+'</i><small>'+esc(o.title||'Saved')+'</small><b>'+esc(o.code||'')+'</b>'+(o.sub?'<span>'+esc(o.sub)+'</span>':'')
    +(days.length?'<div class="apt-x">'+days.map(function(d,n){ return '<button type="button" class="g" data-n="'+n+'">Go to '+dTxt(d.date)+' &rarr;</button>'; }).join('')+'<button type="button" data-stay="1">Stay here</button></div>':'');
  (typeof laToastMid==='function' ? laToastMid() : document.body).appendChild(el);   // §toastMid · same lane as the save cards, so the two never lie on each other
  var hide=function(){ if(!el.isConnected) return; el.style.opacity='0'; setTimeout(function(){ el.remove(); }, 320); };
  if(!days.length){ setTimeout(hide, o.dur||3200); return; }
  var over=false, left=o.dur||10000;
  el.addEventListener('mouseenter',function(){ over=true; }); el.addEventListener('mouseleave',function(){ over=false; });
  el.addEventListener('click',function(e){ var t=e.target.closest && e.target.closest('button'); if(!t) return;
    var d=days[+t.getAttribute('data-n')]; el.remove(); if(!t.getAttribute('data-stay') && d) bookingV2ApprGo(o.goId, d.date, d.rid); });
  (function tick(){
    if(!el.isConnected) return;
    var x=bk(); if((x && waiting(x)) || (typeof _bkV2!=='undefined' && _bkV2 && _bkV2.newBooking)){ el.remove(); return; }
    if(left<=0){ hide(); return; }
    if(!over) left-=250;
    setTimeout(tick, 250);
  })();
}

/* §apprGo · By trip on that travel date, on the booking's programme, its row centred + flashed (bookingV2GoBooking, as after a new booking is saved).
   Opens the Booking page that holds the route first: marine or Transfer / City Tour, also from another page (the agent-online popup approves anywhere). */
function bookingV2ApprGo(id, date, rid){
  /* §apprGoWait (2026-12-23) · owner: "กดอนุมัติ แล้วมีให้เลือกไปหน้านั้น มันไม่ไป มันไปหน้า Dash board แทน" · the Dashboard does not load seat
     locks, so opening Booking from there (approve in the agent-online popup) waits for them; the redraw that follows the approval's save
     cancelled that opening. Wait here first (as laOpenBooking does), then open the page and look for the row. */
  var O=window.laOps, L=O && O.enabled && O.enabled() && O.locks;
  if(L && L.ensureReady && L.isReady && !L.isReady()){
    var scr=window.laOpsBootScreen; if(scr) scr.show('Loading seat locks…');
    L.ensureReady().then(function(){ if(scr) scr.hide(); bookingV2ApprGo(id, date, rid); }, function(e){ if(scr) scr.hide(); if(O.fail) O.fail('Seat locks did not load', e); });
    return;
  }
  var land=!!(rid && typeof laIsLandRoute==='function' && laIsLandRoute(rid));
  try{ _bkV2.tab='bytrip'; _bkV2.detailId=null; _bkV2.filterDate=date; }catch(_){}
  if(land && String(id).indexOf('b2c_')!==0) window._btOtherShowAll=true;   // that page folds away bookings not made on the web · unfold, or the row is not there to show
  var vw=document.getElementById('view-booking'), here=!!(vw && vw.classList.contains('active'));
  if(!here || (typeof _bkV2CityTourOnly!=='undefined' && land!==!!_bkV2CityTourOnly)){
    var n=document.querySelector(land?'.nav-item[data-view="booking"][data-citytour="1"]':'.nav-item[data-view="booking"]:not([data-citytour])');
    if(land && (!n || n.style.display==='none' || (typeof window.laLimited==='function' && window.laLimited('lim-bkct')))){   // this login has no Transfer / City Tour page · show the booking itself
      if(typeof bookingV2OpenDetail==='function') bookingV2OpenDetail(id); return; }
    if(n && typeof nav==='function') nav(n);
    try{ _bkV2.tab='bytrip'; }catch(_){}
  }
  if(typeof bookingV2GoBooking==='function') bookingV2GoBooking(date, id, {rid:rid, tries:60});
}

/* §apprView (2026-12-13) · owner: "กด View เป็น Popup เด้ง VC มาให้ดูก็พอ" · View on the Pending approval tab shows the booking's voucher
   (the same document as the booking page, bkVcDoc) in a sheet over the list instead of leaving the list; Approve / Reject and
   "Open booking" are on the sheet. Ops mode: the booking is read again while the sheet is open, so the voucher is the server's copy. */
function bookingV2ApprView(id){
  var find=function(){ return (typeof SB_BOOKINGS!=='undefined'?SB_BOOKINGS:[]).find(function(x){ return x && x.id===id; }); };
  var b=find(); if(!b) return;
  if(typeof bkVcDoc!=='function'){ if(typeof bookingV2OpenDetail==='function') bookingV2OpenDetail(id); return; }
  var esc=function(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };
  var type=(typeof bookingV2ApprType==='function')?bookingV2ApprType(b):'cap', may=(typeof bookingV2ApprMay==='function')?bookingV2ApprMay(type):true;
  var TN={portal:'Agent online', cap:'Over capacity', disc:'Discount', foc:'FOC', other:'Hold'}[type]||'Approval';
  var code=(String(b.id).indexOf('booking_')===0 && b.opsCode)?b.opsCode:((typeof bookingV2DisplayCode==='function'&&bookingV2DisplayCode(b))||b.id);
  if(!document.getElementById('apv-css')){ var st=document.createElement('style'); st.id='apv-css'; st.textContent=
    '#apv-ov{position:fixed;inset:0;z-index:9700;background:rgba(0,15,76,.38);display:flex;padding:18px;overflow:auto;font-family:Inter,system-ui,sans-serif}'
   +'#apv-ov .apv{margin:auto;flex:none;background:#F6F8FB;border-radius:16px;width:932px;max-width:100%;box-shadow:0 24px 60px rgba(0,15,76,.28);color:#000F4C;overflow:hidden}'
   +'#apv-ov .apv-h{display:flex;align-items:center;gap:10px;padding:14px 18px 12px;background:#fff;border-bottom:2px solid #000F4C;position:sticky;top:0;z-index:2}'
   +'#apv-ov .apv-h div{flex:1;min-width:0}#apv-ov .apv-h small{display:block;font-size:10.5px;font-weight:800;letter-spacing:.16em;color:#64748B;text-transform:uppercase}#apv-ov .apv-h small u{text-decoration:none;color:#00A9CC}'
   +'#apv-ov .apv-h b{display:block;font-size:19px;font-weight:800;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
   +'#apv-ov .apv-h button{flex:none;border-radius:10px;padding:8px 14px;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer;border:1px solid #CBD5E1;background:#fff;color:#000F4C;white-space:nowrap}'
   +'#apv-ov .apv-h button.ok{background:#0C6B4A;border-color:#0C6B4A;color:#fff}#apv-ov .apv-h button.no{color:#B42318;border-color:#F0C4BE}#apv-ov .apv-h button[disabled]{opacity:.45;cursor:not-allowed}'
   +'#apv-ov .apv-h button.x{border:0;font-size:20px;line-height:1;padding:4px 8px;color:#64748B}'
   +'#apv-ov .apv-b{padding:16px}#apv-ov .apv-doc{background:#fff;border-radius:14px;overflow:hidden;box-shadow:0 1px 2px rgba(11,30,91,.08),0 14px 36px rgba(11,30,91,.08)}';
    document.head.appendChild(st); }
  var old=document.getElementById('apv-ov'); if(old) old.remove();
  var ov=document.createElement('div'); ov.id='apv-ov';
  var lock=may?'':' disabled title="You may not approve this type"';
  ov.innerHTML='<div class="apv" role="dialog" aria-modal="true">'
    +'<div class="apv-h"><div><small><u>Voucher</u> &middot; waiting for '+TN+'</small><b>'+esc(code)+' &middot; '+esc(b.leadPax||'—')+'</b></div>'
      +'<button type="button" class="ok" id="apv-ok"'+lock+'>&#10003; Approve</button><button type="button" class="no" id="apv-no"'+lock+'>Reject</button>'
      +'<button type="button" id="apv-open">Open booking</button><button type="button" class="x" id="apv-x" aria-label="close">&times;</button></div>'
    +'<div class="apv-b"><div class="apv-doc" id="apv-doc"></div></div></div>';
  var draw=function(){ var bk=find(), host=document.getElementById('apv-doc'); if(!bk||!host) return;
    try{ host.innerHTML=bkVcDoc(bk, 'agent'); }catch(e){ host.innerHTML='<div style="padding:24px;color:#B42318">Could not draw the voucher: '+esc(e&&e.message)+'</div>'; }
    var d=host.querySelector('.bkvc2-doc'), w=host.clientWidth; if(d) d.style.zoom=(w>0 && w<900)?(w/900):''; };
  var close=function(){ document.removeEventListener('keydown',key,true); window.removeEventListener('resize',draw); ov.remove(); };
  var key=function(e){ if(e.key==='Escape' && !document.getElementById('apk-ov')){ e.preventDefault(); e.stopPropagation(); close(); } };
  ov.addEventListener('mousedown',function(e){ if(e.target===ov) close(); });
  document.body.appendChild(ov);
  document.getElementById('apv-x').onclick=close;
  document.getElementById('apv-open').onclick=function(){ close(); if(typeof bookingV2OpenDetail==='function') bookingV2OpenDetail(id); };
  document.getElementById('apv-ok').onclick=function(){ close(); bookingV2ApprAsk(id,'approve'); };
  document.getElementById('apv-no').onclick=function(){ close(); bookingV2ApprAsk(id,'reject'); };
  document.addEventListener('keydown',key,true); window.addEventListener('resize',draw);
  draw();
  try{ var B=window.laOps && window.laOps.bookings; if(B && B.reload && window.laOps.enabled && window.laOps.enabled() && b.opsId){ var p=B.reload(id); if(p && p.then) p.then(function(){ if(ov.isConnected) draw(); }, function(){}); } }catch(_){}
}
