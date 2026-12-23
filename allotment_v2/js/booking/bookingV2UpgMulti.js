/* §upgMulti (2026-12-23) · owner: "ขอเพิ่ม การอัพเกรดได้หลายๆรายการ"
   ติ๊กหลายแถวในโหมดจัดเรือ → ปุ่ม Upgrade บนแถบล่าง → หน้าต่าง Upgrade ตัวเดิม ตอบครั้งเดียวใช้กับทุกใบที่ติ๊ก
   _bkUpg.ids = ใบที่จะย้าย (มีค่า = โหมดหลายใบ) · _bkUpg.skip = ใบที่ติ๊กไว้แต่ย้ายไม่ได้ พร้อมเหตุผล
   ตอนยืนยัน เรียก bookingV2UpgApply ของเดิมทีละใบตามลำดับ · กติกา ข้อมูล และประวัติจึงเหมือนกดทีละใบทุกอย่าง
   ใบที่เซิร์ฟเวอร์ไม่ให้ย้ายจะอยู่ที่เดิมและยังติ๊กค้างไว้ */
function bookingV2BoatUpgradeSelected(date, routeId){
  if(typeof window.laGuardEdit==='function' && !window.laGuardEdit('operations')) return;
  var sel=window._bkV2BoatSel||{}, ids=[], skip=[];
  (SB_BOOKINGS||[]).forEach(function(b){
    if(!b || !sel[b.id] || ['cancelled','rejected','cancelled_weather'].indexOf(b.status)>=0) return;
    var on=(b.trips||[]).filter(function(t){ return t && (t.date||'')===date && t.routeId===routeId; });
    if(!on.length) return;                                    /* ติ๊กค้างจากโปรแกรมอื่น */
    var t=bkUpgTripOn(b, date, routeId), why='';
    if(!t) why=laT('เหมาลำ');
    else if(bkUpgActive(t)) why=laT('Upgrade อยู่แล้ว');
    else if(t.ovnLeg || t.ovn) why=laT('ทริปค้างคืน');
    else if((Number(t.lockUse)||0)>0 || (t.seatSource && Number(t.seatSource.locked)>0)) why=laT('ดึงที่นั่งจาก seat lock');
    if(why) skip.push({ id:b.id, why:why }); else ids.push(b.id);
  });
  if(!ids.length){
    alert(skip.length?('None of the ticked bookings can be upgraded:\n'+skip.map(function(x){ return bkUpgWho(x.id)+' - '+x.why; }).join('\n')):'Tick at least one row first.');
    return;
  }
  _bkUpg={ bkId:ids[0], ids:ids, skip:skip, date:date, from:routeId, to:'', reason:'', charge:'', kind:'', boat:'', chargeOn:false };
  bookingV2UpgModal();
}
function bkUpgWho(id){ var b=(SB_BOOKINGS||[]).find(function(x){ return x.id===id; }); return (b&&(b.leadPax||b.customerName||b.voucherRef))||id; }
/* จำนวนคนที่หน้าต่าง Upgrade กำลังจะย้าย · หลายใบ = รวมทุกใบ */
function bkUpgPaxOf(id, U){
  var b=(SB_BOOKINGS||[]).find(function(x){ return x.id===id; }), t=bkUpgTripOn(b, U.date, U.from);
  return (typeof bookingV2PaxAllTot==='function')?bookingV2PaxAllTot((t&&t.pax)||{}):0;
}
function bkUpgPax(U){ return (U.ids||[U.bkId]).reduce(function(s,id){ return s+bkUpgPaxOf(id,U); },0); }
/* รายชื่อในหัวหน้าต่าง · ใบที่จะย้าย และใบที่ข้าม */
function bkUpgMultiListHtml(U){
  var e=function(x){ return String(x==null?'':x).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };
  return '<div data-upg-list="1" style="display:flex;flex-wrap:wrap;gap:5px;max-height:88px;overflow:auto">'
      +U.ids.map(function(id){ return '<span data-upg-one="'+e(id)+'" style="display:inline-flex;align-items:center;gap:6px;border:1px solid #E4E2DA;background:#fff;border-radius:8px;padding:3px 9px;font-size:12.5px;font-weight:700;color:#14233F">'+e(bkUpgWho(id))+'<span style="font-weight:500;color:#5B6472">'+bkUpgPaxOf(id,U)+' pax</span></span>'; }).join('')+'</div>'
    +((U.skip&&U.skip.length)?('<div data-upg-skip="'+U.skip.length+'" style="background:#FFF6E5;border:1px solid #F0D9A8;border-radius:10px;padding:7px 11px;font-size:12px;color:#6B4500;line-height:1.5"><b>'+e(laT('ย้ายไม่ได้'))+' '+U.skip.length+' '+e(laT('ใบ'))+' · '+e(laT('จะข้ามไป'))+'</b><br>'
      +U.skip.map(function(x){ return e(bkUpgWho(x.id))+' · '+e(x.why); }).join('<br>')+'</div>'):'');
}
function bookingV2UpgMultiApply(){
  var U=_bkUpg; if(!U || !U.ids) return null;
  /* ตรวจของรวมก่อนย้ายใบแรก · จะได้ไม่ย้ายไปครึ่งเดียวแล้วค่อยบอกว่าไม่พอ */
  if(!U.to){ alert('Pick the destination programme.'); return null; }
  if(!U.kind){ alert('Choose who asked for the move (step 2).'); return null; }
  if(U.kind==='promise' && !U.boat){ alert('Pick the boat promised to the customer.'); return null; }
  if(!String(U.reason||'').trim()){ alert('Enter a reason.'); var r0=document.getElementById('bkupg-reason'); if(r0) r0.focus(); return null; }
  var pax=bkUpgPax(U), al=(typeof getAllotment==='function')?getAllotment(U.to, U.date, null):null;
  if(al && al.hasAllotment && pax>al.seatsAvailable){ alert('Not enough free seats on '+bkUpgRouteName(U.to)+' ('+U.date+').\nNeeds '+pax+', free '+al.seatsAvailable+'.'); return null; }
  if(U.kind==='promise' && !_bkUpgRoomBoats(U).some(function(x){ return x.boatId===U.boat; })){ alert('Not enough room on '+bkUpgBoatNm(U.boat)+' for all '+pax+' pax.'); return null; }
  var ids=U.ids.slice(), n=ids.length, left=[], sel=window._bkV2BoatSel||{};
  bookingV2UpgModalClose();
  /* ฉากกั้นระหว่างย้าย · กันกดซ้ำหรือเปิดหน้าต่างอื่นตอนยังย้ายไม่ครบ */
  var ov=document.createElement('div'); ov.id='bkv2-upgm-busy';
  ov.style.cssText='position:fixed;inset:0;z-index:9000;background:rgba(20,24,22,.32);display:flex;align-items:center;justify-content:center';
  var box=document.createElement('div'); box.setAttribute('role','status');
  box.style.cssText='background:#fff;border-radius:14px;padding:18px 26px;font-size:14px;font-weight:700;color:#14233F;box-shadow:0 18px 50px rgba(0,0,0,.28);max-width:90vw';
  ov.appendChild(box); document.body.appendChild(ov);
  var moved=function(id){ var b=SB_BOOKINGS.find(function(x){ return x.id===id; }), t=bkUpgTripOn(b, U.date, U.to); return !!(t && bkUpgActive(t)); };
  var chain=Promise.resolve();
  ids.forEach(function(id, i){
    chain=chain.then(function(){
      box.textContent='⤴ '+laT('กำลังย้าย')+' '+(i+1)+'/'+n+' · '+bkUpgWho(id);
      _bkUpg=Object.assign({}, U, { bkId:id, ids:null, skip:null });
      return bookingV2UpgApply(true);
    }).catch(function(er){ console.warn('upgMulti', id, er); }).then(function(){
      _bkUpg=null;
      if(moved(id)) delete sel[id]; else left.push(id);
    });
  });
  return chain.then(function(){
    ov.remove();
    if(typeof bookingV2RenderKeep==='function') bookingV2RenderKeep();
    if(left.length) alert('Upgraded '+(n-left.length)+' of '+n+' booking(s) to '+bkUpgRouteName(U.to)+'.\nNot moved (still ticked): '+left.map(bkUpgWho).join(', '));
    else if(window.laOps && typeof window.laOps.toast==='function') window.laOps.toast({ kind:'success', title:'Upgraded '+n+' bookings · '+bkUpgRouteName(U.to), status:'SAVED', dur:5000 });
    return { done:n-left.length, left:left };
  });
}
