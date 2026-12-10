function bookingV2EditDiffHtml(){
  try{
    if(!_bkV2 || !_bkV2.editingId || !_bkV2.newBooking) return '';
    var sn=_bkV2.editSnap; if(!sn || sn.id!==_bkV2.editingId) return '';
    var L=bookingV2EditDiff(sn.bk, _bkV2.newBooking);
    if(!L.length) return '<div style="display:flex;align-items:center;gap:8px;background:#F7F7F5;border:1px solid #ECEBE6;border-radius:10px;padding:9px 12px;margin-bottom:10px;font-size:12px;color:#7C8091"><span style="width:7px;height:7px;border-radius:50%;background:#B8BDC7;flex:none"></span>ยังไม่มีการแก้ไข</div>';
    return '<div style="background:#FFFBF2;border:1.5px solid #F2B248;border-radius:12px;padding:12px 14px 8px;margin-bottom:10px">'
      +bookingV2EditDiffHead(L.length)+bookingV2EditDiffRows(L,_bkV2.newBooking)+bookingV2EditDiffMoney(L)+'</div>';
  }catch(err){ console.warn('nbDiff', err); return ''; }
}
/* §nbDiffChip · ป้ายบนหัวฟอร์ม ข้าง "Editing" · เห็นทันทีว่าแก้ไปกี่ช่อง ไม่ต้องเลื่อนไปดูท้ายแผงขวา · กดแล้วเลื่อนไปที่รายการ */
function bookingV2EditDiffChip(){
  try{
    if(!_bkV2 || !_bkV2.editingId || !_bkV2.newBooking) return '';
    var sn=_bkV2.editSnap; if(!sn || sn.id!==_bkV2.editingId) return '';
    var n=bookingV2EditDiff(sn.bk, _bkV2.newBooking).length; if(!n) return '';
    return '<span onclick="bookingV2EditDiffGo()" title="แก้แล้วยังไม่บันทึก · กดดูว่าแก้อะไรไปบ้าง" style="cursor:pointer;display:inline-flex;align-items:center;gap:6px;background:#FFF1D6;color:#8A4B00;border:1px solid #F2B248;font-size:11.5px;font-weight:700;border-radius:12px;padding:2px 10px;margin-left:6px;white-space:nowrap">&#9888; แก้ '+n+' รายการ</span>';
  }catch(_){ return ''; }
}
function bookingV2EditDiffGo(){ try{ var el=document.querySelector('#nbf-diff-slot > div'); if(el){ el.scrollIntoView({behavior:'smooth',block:'center'}); el.style.boxShadow='0 0 0 3px #F2B248'; setTimeout(function(){ el.style.boxShadow=''; },1400); } }catch(_){} }
