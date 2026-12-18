function bookingV2CancelConfirm(bookingId){
  const category=(document.getElementById('bkc-cat')||{}).value||'';
  if(!category){ alert('กรุณาเลือกประเภทการยกเลิก'); return; }
  const note=((document.getElementById('bkc-reason')||{}).value||'').trim();
  if(category==='other' && !note){ alert('กรุณาระบุรายละเอียดสำหรับ "อื่นๆ"'); return; }
  const ct=(document.querySelector('input[name=bkc-charge]:checked')||{}).value||'none';
  const amt=(document.getElementById('bkc-amt')||{}).value||0;
  if(ct==='partial' && !(Number(amt)>0)){ alert('Please enter the partial charge amount'); return; }
  /* §cxRefund · what happens to what was paid (only when the booking's own bills were paid) */
  const refund=(typeof bookingV2CancelRefundBody==='function')?bookingV2CancelRefundBody():undefined;
  if(refund && refund.error){ alert(refund.error); return; }
  acctModalClose();
  /* §opsAction · server first · the cancel happens here only after operation-backend accepted it */
  const _apply=function(){
    /* §cxRefund · with operation-backend on, the server's cancel has voided the invoices: the local step only reads them back */
    const _bk=(typeof SB_BOOKINGS!=='undefined'?SB_BOOKINGS:[]).find(b=>b.id===bookingId);
    window._laOpsCancelVoided=!!(typeof laOpsBookingAction==='function' && window.laOps && laOps.enabled && laOps.enabled() && _bk && _bk.opsId);
    try{ bookingV2CancelBooking(bookingId, { category, note, reason:note, chargeType:ct, chargeAmount:amt }); }
    finally{ window._laOpsCancelVoided=false; }
    if(typeof bookingV2Render==='function') bookingV2Render();
    if(typeof laSaveToast==='function') laSaveToast({kind:'error', title:'ยกเลิก booking แล้ว', id:bookingId, status:'CANCELLED',
      sub:(ct==='none'?'ไม่คิดค่าใช้จ่าย':(ct==='full'?'คิดค่าปรับเต็มจำนวน':'คิดค่าปรับบางส่วน'))+(note?(' · '+note):'')});
  };
  if(typeof laOpsBookingAction==='function'){
    const body={ category, note, charge_type:ct, charge_amount:Number(amt)||0 };
    if(refund) body.refund=refund;
    const p=laOpsBookingAction(bookingId, 'cancel', body, _apply, 'Cancel');
    if(refund && p && typeof p.then==='function') p.then(function(j){ if(j && typeof bookingV2CancelRefundAfter==='function') bookingV2CancelRefundAfter(bookingId, refund); });
  }
  else _apply();
}
