// Cash-on-Tour chip for the Pay column · from structured cashOnTour OR a "cash on tour ..." line in notes
// §opsCot · a booking mapped from operation-backend (_fromOpsBackend) is structured-only: the server's
// cash_on_tour_* fields are the answer, so a "cot" word in free-text notes never makes a chip there.
// The note parse stays as the legacy-mode fallback (bookings that did not come from the server).
function bookingV2CotChip(bk, noteTxt){
  let amt=null, cur='THB', found=false, cleaned=noteTxt||'';
  if(bk.cashOnTour && (bk.cashOnTour.amount||0)>0){ amt=bk.cashOnTour.amount; cur=bk.cashOnTour.currency||'THB'; found=true; }
  else if(!bk._fromOpsBackend && noteTxt && /cash\s*on\s*tour|(^|\s)cot(\s|$|\b)/i.test(noteTxt)){
    found=true;
    const parts=String(noteTxt).split(/\s*(?:·|\n|;|\|)\s*/).filter(Boolean);
    const keep=[]; let cotPart='';
    parts.forEach(p=>{ if(/cash\s*on\s*tour|(^|\s)cot(\s|$|\b)/i.test(p)) cotPart=p; else keep.push(p); });
    cleaned=keep.join(' · ');
    const mm=(cotPart.match(/([\d,]+(?:\.\d+)?)/)||[])[1]; if(mm) amt=parseFloat(mm.replace(/,/g,''));
  }
  if(!found) return {chip:'', note:noteTxt||''};
  const sym = (cur==='THB'||cur==='฿') ? '฿' : (cur+' ');
  const label = (amt!=null) ? `COT ${sym}${Number(amt).toLocaleString()}` : 'COT';
  /* §cotPaidChip (2026-12-18) · owner (BK-26124242-Y4CK Walk-in COT ฿3,600, customer transferred, office issued a bill and recorded
     the payment): PAY turned Paid but this chip still read "COT ฿3,600" → "COT มันก็น่าจะหายไปไหม" · picked "ขีดฆ่า สีเขียว ✓ จ่ายแล้ว".
     Same rule as §cotBill on Pier Check-in: COT-term agent + a non-void bill holding only this booking whose payments cover the COT. */
  const paid=bookingV2CotPaidBill(bk, amt);
  if(paid){
    return {chip:`<span class="t2-cot" style="background:#E1F5EE;color:#0F6E56;border-color:#9FE1CB" title="${('COT '+sym+Number(amt).toLocaleString()+' ชำระผ่านบิล '+(paid.no||'')+' แล้ว · หน้าท่าไม่ต้องเก็บ').replace(/"/g,'&quot;')}"><s style="text-decoration-thickness:1.5px">${label}</s> &#10003; จ่ายแล้ว</span>`, note:cleaned};
  }
  return {chip:`<span class="t2-cot" title="Cash on tour · เก็บเงินสดวันเดินทาง">${label}</span>`, note:cleaned};
}

/* §cotPaidChip · {no} when the COT of this booking was paid through its own bill, else null */
function bookingV2CotPaidBill(bk, amt){
  try{
    if(!(+amt>0) || typeof acctBookingInvoice!=='function') return null;
    const a=(typeof sbGetAgentFor==='function')?sbGetAgentFor(bk):null;
    if(!a || a.payType!=='cot') return null;
    const iv=acctBookingInvoice(bk.id);
    if(!iv || iv.status==='void' || (iv.bookingIds||[]).length!==1) return null;
    const p=(typeof acctInvoicePaid==='function')?(+acctInvoicePaid(iv)||0):0;
    return (p>=+amt) ? {no:iv.number||''} : null;
  }catch(_){ return null; }
}
