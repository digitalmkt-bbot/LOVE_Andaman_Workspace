function bookingV2RescheduleConfirm(bookingId){
  const from=(document.getElementById('bkr-from')||{}).value||'';
  const nd=(document.getElementById('bkr-newdate')||{}).value||'';
  const reason=((document.getElementById('bkr-reason')||{}).value||'').trim();
  const ct=(document.querySelector('input[name=bkr-charge]:checked')||{}).value||'none';
  const amt=(document.getElementById('bkr-amt')||{}).value||0;
  const collect=(document.querySelector('input[name=bkr-collect]:checked')||{}).value||'invoice';
  if(!nd){ alert('Please pick the new date'); return; }
  if(nd===from){ alert('New date is the same as the current date'); return; }
  if(!reason){ alert('Please enter a reschedule reason'); return; }
  if(ct==='partial' && !(Number(amt)>0)){ alert('Please enter the partial charge amount'); return; }
  const editPickup=!!(document.getElementById('bkr-editpickup')||{}).checked;
  acctModalClose();
  /* §opsAction · server first · the new day is capacity-checked there before anything moves here */
  let _done=false;
  const _apply=function(){
    _done=true;
    bookingV2RescheduleBooking(bookingId, { fromDate:from, newDate:nd, chargeType:ct, chargeAmount:amt, collect, reason });
    if(typeof laSaveToast==='function') laSaveToast({kind:'neutral', title:'เลื่อนวันเดินทางแล้ว', id:bookingId, status:'RESCHEDULED',
      sub:from+' → '+nd+(ct==='none'?'':(' · ค่าปรับ '+(ct==='full'?'เต็มจำนวน':'บางส่วน')))});
    if(!editPickup && typeof bookingV2Render==='function') bookingV2Render();
  };
  /* §rsCotTake (2026-12-30, BK-26127305-7XLJ) · the edit form copies the booking when it opens, so it opens only once the server's whole
     answer is in (full = true): the fee is now Cash on tour there (§rsCot), and a form opened before it saved "none" over the amount */
  const _edit=function(){ if(_done && editPickup && typeof bookingV2EditBooking==='function') bookingV2EditBooking(bookingId); };
  if(typeof laOpsBookingAction==='function')
    laOpsBookingAction(bookingId, 'reschedule', { from_date:from, to_date:nd, reason, charge_type:ct, charge_amount:Number(amt)||0, collect }, _apply, 'Reschedule', true).then(_edit);
  else { _apply(); _edit(); }
}
